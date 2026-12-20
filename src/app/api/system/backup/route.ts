import { NextResponse, type NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { getCurrentProfile } from '@/lib/auth/rbac';
import { calculateSHA256 } from '@/lib/crypto';
import { timingSafeEqual } from 'crypto';
import { z } from 'zod';

const RestorePayloadSchema = z.object({
  checksum_sha256: z.string().regex(/^[a-f0-9]{64}$/i, 'Checksum SHA-256 inválido.'),
  data: z.object({
    profiles: z.array(z.record(z.string(), z.any())).optional().default([]),
    mandates: z.array(z.record(z.string(), z.any())).optional().default([]),
    events: z.array(z.record(z.string(), z.any())).optional().default([]),
    event_sessions: z.array(z.record(z.string(), z.any())).optional().default([]),
    registrations: z.array(z.record(z.string(), z.any())).optional().default([]),
    certificates: z.array(z.record(z.string(), z.any())).optional().default([]),
    event_audit_logs: z.array(z.record(z.string(), z.any())).optional().default([]),
    dissemination_posts: z.array(z.record(z.string(), z.any())).optional().default([]),
    paex_weekly_checklists: z.array(z.record(z.string(), z.any())).optional().default([]),
  }),
});

export async function GET(request: NextRequest) {
  try {
    const authHeaderSecret = request.headers.get('x-backup-secret');
    const expectedSecret = process.env.SYSTEM_BACKUP_SECRET;

    // 1. Verificação Dupla: Sessão de Administrador OU Secret Token
    let isAuthorized = false;
    let authorId: string | null = null;

    if (expectedSecret && authHeaderSecret) {
      const bufExpected = Buffer.from(expectedSecret);
      const bufReceived = Buffer.from(authHeaderSecret);
      if (bufExpected.length === bufReceived.length && timingSafeEqual(bufExpected, bufReceived)) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      const profile = await getCurrentProfile();
      if (profile && profile.role === 'admin_extensao') {
        isAuthorized = true;
        authorId = profile.id;
      }
    }

    if (!isAuthorized) {
      return new NextResponse(
        JSON.stringify({ success: false, error: 'Acesso negado: Requer privilégios de admin_extensao ou secret token válido.' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const requestedType = request.nextUrl.searchParams.get('type');
    const backupType = authHeaderSecret
      ? 'automated_cron'
      : requestedType === 'mandate_transition'
        ? 'mandate_transition'
        : 'manual_coordinator';

    // 2. Extração Serializada Soberana de Todas as Tabelas (Service Role pós-autorização)
    const adminDb = createAdminClient();
    const [
      profilesRes,
      mandatesRes,
      eventsRes,
      sessionsRes,
      registrationsRes,
      certsRes,
      auditLogsRes,
      disseminationRes,
      checklistsRes,
    ] = await Promise.all([
      adminDb.from('profiles').select('*'),
      adminDb.from('mandates').select('*'),
      adminDb.from('events').select('*'),
      adminDb.from('event_sessions').select('*'),
      adminDb.from('registrations').select('*'),
      adminDb.from('certificates').select('*'),
      adminDb.from('event_audit_logs').select('*'),
      adminDb.from('dissemination_posts').select('*'),
      adminDb.from('paex_weekly_checklists').select('*'),
    ]);

    const backupData = {
      profiles: profilesRes.data || [],
      mandates: mandatesRes.data || [],
      events: eventsRes.data || [],
      event_sessions: sessionsRes.data || [],
      registrations: registrationsRes.data || [],
      certificates: certsRes.data || [],
      event_audit_logs: auditLogsRes.data || [],
      dissemination_posts: disseminationRes.data || [],
      paex_weekly_checklists: checklistsRes.data || [],
    };

    const totalRecords = Object.values(backupData).reduce((acc, curr) => acc + curr.length, 0);
    const nowIso = new Date().toISOString();

    // 3. Cálculo Determinístico do Checksum SHA-256 do Acervo
    const dataString = JSON.stringify(backupData);
    const checksum = calculateSHA256(Buffer.from(dataString));

    const payload = {
      system: 'Portal de Extensão Universitária — UEMG Unidade Carangola',
      unit: 'Núcleo de Pesquisa e Extensão (NUPEX)',
      schema_version: '2.2.0',
      backup_type: backupType,
      exported_at: nowIso,
      checksum_sha256: checksum,
      table_counts: {
        profiles: backupData.profiles.length,
        mandates: backupData.mandates.length,
        events: backupData.events.length,
        event_sessions: backupData.event_sessions.length,
        registrations: backupData.registrations.length,
        certificates: backupData.certificates.length,
        event_audit_logs: backupData.event_audit_logs.length,
        dissemination_posts: backupData.dissemination_posts.length,
        paex_weekly_checklists: backupData.paex_weekly_checklists.length,
        total: totalRecords,
      },
      data: backupData,
    };

    // 4. Grava na Tabela de Custódia e Histórico de Backups
    await (adminDb.from('system_backups') as any).insert({
      created_by: authorId,
      checksum_sha256: checksum,
      total_records: totalRecords,
      backup_type: backupType,
      metadata: {
        table_counts: payload.table_counts,
        schema_version: payload.schema_version,
      },
    });

    const prefix = backupType === 'mandate_transition' ? 'backup_transicao_mandato' : 'backup_extensao_carangola';
    const filename = `${prefix}_${nowIso.slice(0, 10)}_${checksum.slice(0, 8)}.json`;

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'X-Checksum-SHA256': checksum,
      },
    });
  } catch {
    return new NextResponse(
      JSON.stringify({ success: false, error: 'Erro ao gerar backup do sistema.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

/**
 * US 1.3.1: Reidratação Transacional de Backup JSON com checagem criptográfica SHA-256 server-side.
 * Exclusivo para admin_extensao.
 */
export async function POST(request: NextRequest) {
  try {
    const profile = await getCurrentProfile();
    if (!profile || profile.role !== 'admin_extensao') {
      return NextResponse.json(
        { success: false, error: 'Acesso negado: apenas o Coordenador de Extensão pode restaurar backups.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = RestorePayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Estrutura de backup inválida.' },
        { status: 400 }
      );
    }

    const { checksum_sha256, data } = parsed.data;

    // Verificação criptográfica determinística no servidor (timingSafeEqual)
    const calculatedChecksum = calculateSHA256(Buffer.from(JSON.stringify(data)));
    const expectedBuf = Buffer.from(checksum_sha256.toLowerCase(), 'utf-8');
    const actualBuf = Buffer.from(calculatedChecksum.toLowerCase(), 'utf-8');

    if (expectedBuf.length !== actualBuf.length || !timingSafeEqual(expectedBuf, actualBuf)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Integridade comprometida: o checksum SHA-256 não corresponde ao conteúdo do arquivo.',
        },
        { status: 422 }
      );
    }

    const adminDb = createAdminClient();
    const restoredCounts: Record<string, number> = {};

    // Ordem respeitando dependências de chave estrangeira e imutabilidade (Hard Box)
    const upsertBatch = async (
      table: string,
      rows: Record<string, any>[],
      options: { ignoreDuplicates?: boolean } = {}
    ) => {
      if (!rows || rows.length === 0) {
        restoredCounts[table] = 0;
        return;
      }
      const { error } = await (adminDb.from(table as any) as any).upsert(rows, {
        onConflict: 'id',
        ignoreDuplicates: options.ignoreDuplicates ?? false,
      });
      if (error) {
        throw new Error(`Falha ao reidratar tabela ${table}: ${error.message}`);
      }
      restoredCounts[table] = rows.length;
    };

    await upsertBatch('mandates', data.mandates);
    await upsertBatch('events', data.events);
    await upsertBatch('event_sessions', data.event_sessions);
    await upsertBatch('registrations', data.registrations);
    // Imutabilidade estrita (PROJECT_DNA Regra 3): nunca sobrescreve certidões/logs já existentes
    await upsertBatch('certificates', data.certificates, { ignoreDuplicates: true });
    await upsertBatch('event_audit_logs', data.event_audit_logs, { ignoreDuplicates: true });
    await upsertBatch('dissemination_posts', data.dissemination_posts);
    await upsertBatch('paex_weekly_checklists', data.paex_weekly_checklists);

    const totalRestored = Object.values(restoredCounts).reduce((acc, n) => acc + n, 0);

    await (adminDb.from('system_backups') as any).insert({
      created_by: profile.id,
      checksum_sha256: calculatedChecksum,
      total_records: totalRestored,
      backup_type: 'backup_restore',
      metadata: {
        restored_counts: restoredCounts,
      },
    });

    return NextResponse.json({
      success: true,
      totalRestored,
      restoredCounts,
    });
  } catch (err: any) {
    console.error('[Backup Restore Error]:', err?.message);
    return NextResponse.json(
      { success: false, error: err?.message || 'Erro interno ao restaurar backup.' },
      { status: 500 }
    );
  }
}
