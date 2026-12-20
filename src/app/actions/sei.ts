'use server';

// Lógica de Segurança Zero Trust: Desacoplamento SEI-MG e Rastreabilidade Processual
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/rbac';
import { formatDisplayDate, sanitizeDatabaseError, maskCPF, maskEmail } from '@/lib/utils';
import { resolveEventDateRange, resolveMandateAuthorities } from '@/lib/domain-mappers';
import { getClientIp } from '@/lib/server-utils';
import type { ActionResponse } from '@/types/actions';

const eventIdSchema = z.string().uuid('ID do evento inválido.');

const updateSeiSchema = z.object({
  eventId: z.string().uuid('ID do evento inválido.'),
  seiProcessNumber: z
    .string()
    .trim()
    .min(5, 'Informe o número do processo SEI-MG autuado.')
    .max(64),
  seiDocumentId: z.string().trim().max(64).optional().nullable(),
});

export interface SeiConcluinte {
  registrationId: string;
  fullName: string;
  cpfMasked: string;
  emailMasked: string;
  validationCode: string | null;
  sha256Hash: string | null;
}

export interface SeiPackageData {
  event: {
    id: string;
    title: string;
    sigaId: string;
    systemType: string;
    workloadHours: number;
    startDate: string;
    endDate: string;
    location: string;
    seiProcessNumber: string | null;
    seiDocumentId: string | null;
  };
  authorities: {
    coordinatorName: string;
    coordinatorMasp: string;
    directorName: string;
    directorMasp: string;
  };
  concluintes: SeiConcluinte[];
  standardDispatchText: string;
}

/**
 * Obtém o pacote consolidado para autuação e despacho no SEI-MG (Air-Gapped)
 */
export async function getSeiPackageDataAction(
  eventId: string
): Promise<ActionResponse<SeiPackageData>> {
  const parsedEventId = eventIdSchema.safeParse(eventId);
  if (!parsedEventId.success) {
    return { success: false, error: 'Identificador de ação inválido.' };
  }

  let profile;
  try {
    profile = await requireRole(['admin_extensao', 'docente']);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  try {
    const supabase = await createClient();

    // 1. Busca dados do evento e suas sessões (incluindo coordinator_id para checagem anti-IDOR)
    const { data: event, error: eventErr } = await (supabase.from('events') as any)
      .select(`
        id,
        title,
        siga_id,
        registry_system,
        external_registry_id,
        workload_hours,
        location,
        coordinator_id,
        sei_process_number,
        sei_document_id,
        created_at,
        event_sessions (
          start_time,
          end_time
        )
      `)
      .eq('id', parsedEventId.data)
      .single();

    if (eventErr || !event) {
      return { success: false, error: 'Ação extensionista não encontrada.' };
    }

    // Proteção Anti-IDOR: Docente só acessa pacote SEI de ação sob sua própria coordenação
    if (profile.role === 'docente' && event.coordinator_id !== profile.id) {
      return {
        success: false,
        error: 'Acesso negado: você só pode consultar pacotes SEI de ações sob sua coordenação.',
      };
    }

    const { startDate, endDate } = resolveEventDateRange(
      event.event_sessions,
      event.created_at
    );

    // 2. Busca mandatos vigentes e concluintes em paralelo
    const [{ data: mandates }, { data: registrations }] = await Promise.all([
      (supabase.from('mandates') as any)
        .select('role, authority_name, masp, official_act')
        .eq('is_active', true),
      (supabase.from('registrations') as any)
        .select(`
          id,
          participant_name,
          participant_cpf,
          participant_email,
          attended,
          certificates (
            validation_code,
            sha256_hash
          )
        `)
        .eq('event_id', event.id)
        .eq('attended', true)
        .order('participant_name', { ascending: true }),
    ]);

    const resolvedAuthorities = resolveMandateAuthorities(mandates);

    // 3. Mascaramento LGPD compulsório de CPF e E-mail na relação nominal
    const concluintes: SeiConcluinte[] = (registrations || []).map((r: any) => {
      const cert = Array.isArray(r.certificates) ? r.certificates[0] : r.certificates;
      return {
        registrationId: r.id,
        fullName: r.participant_name,
        cpfMasked: maskCPF(r.participant_cpf),
        emailMasked: maskEmail(r.participant_email),
        validationCode: cert?.validation_code || null,
        sha256Hash: cert?.sha256_hash || null,
      };
    });

    const systemLabel = (event.registry_system || 'SIGA').toUpperCase();
    const externalId = event.external_registry_id || event.siga_id;
    const todayStr = formatDisplayDate(new Date().toISOString());

    // 4. Compilação da Minuta Padrão de Despacho SEI-MG
    const standardDispatchText = [
      `UNIVERSIDADE DO ESTADO DE MINAS GERAIS — UEMG`,
      `UNIDADE ACADÊMICA DE CARANGOLA`,
      `NÚCLEO DE PESQUISA E EXTENSÃO — NUPEX`,
      ``,
      `DESPACHO DE ENCAMINHAMENTO E CERTIFICAÇÃO INSTITUCIONAL`,
      ``,
      `À Pró-Reitoria de Extensão / Secretaria Acadêmica Central,`,
      ``,
      `1. Encaminhamos para registro e juntada processual os autos referentes à conclusão da Ação Extensionista:`,
      `   • Título: "${event.title}"`,
      `   • Registro Corporativo: ${systemLabel} nº ${externalId}`,
      `   • Carga Horária: ${event.workload_hours} horas`,
      `   • Período de Realização: ${formatDisplayDate(startDate)} a ${formatDisplayDate(endDate)}`,
      `   • Local: ${event.location || 'UEMG Unidade Carangola'}`,
      ``,
      `2. Declaramos, sob as penas da lei e em estrita conformidade com o Decreto Estadual nº 47.222/2017 e a Lei Federal nº 14.063/2020, que o credenciamento de frequência foi auditado e consolidado pelo Portal de Extensão.`,
      `   Total de participantes concluintes certificados: ${concluintes.length}.`,
      ``,
      `3. Todas as certidões possuem carimbo criptográfico SHA-256 e podem ser verificadas a qualquer tempo no endereço público:`,
      `   https://extensao.carangola.uemg.br/validar`,
      ``,
      `Carangola, ${todayStr}.`,
      ``,
      `_____________________________________________`,
      `${resolvedAuthorities.coordinator.name}`,
      `Coordenador de Extensão — NUPEX / Carangola (MASP: ${resolvedAuthorities.coordinator.masp})`,
      ``,
      `_____________________________________________`,
      `${resolvedAuthorities.director.name}`,
      `Diretor da Unidade Carangola — UEMG (MASP: ${resolvedAuthorities.director.masp})`,
    ].join('\n');

    return {
      success: true,
      data: {
        event: {
          id: event.id,
          title: event.title,
          sigaId: externalId,
          systemType: systemLabel,
          workloadHours: event.workload_hours,
          startDate,
          endDate,
          location: event.location || 'UEMG Carangola',
          seiProcessNumber: event.sei_process_number,
          seiDocumentId: event.sei_document_id,
        },
        authorities: {
          coordinatorName: resolvedAuthorities.coordinator.name,
          coordinatorMasp: resolvedAuthorities.coordinator.masp,
          directorName: resolvedAuthorities.director.name,
          directorMasp: resolvedAuthorities.director.masp,
        },
        concluintes,
        standardDispatchText,
      },
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: sanitizeDatabaseError(err),
    };
  }
}

/**
 * Registra o número do processo SEI-MG e documento autuado na ação extensionista
 */
export async function updateEventSeiInfoAction(
  formData: FormData
): Promise<ActionResponse<{ success: boolean }>> {
  let profile;
  try {
    profile = await requireRole(['admin_extensao']);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  const parsed = updateSeiSchema.safeParse({
    eventId: String(formData.get('eventId') || ''),
    seiProcessNumber: String(formData.get('seiProcessNumber') || ''),
    seiDocumentId: String(formData.get('seiDocumentId') || '').trim() || null,
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Dados do processo SEI inválidos.',
    };
  }

  try {
    const supabase = await createClient();

    const { data: currentEvent, error: fetchErr } = await (supabase.from('events') as any)
      .select('id, status')
      .eq('id', parsed.data.eventId)
      .single();

    if (fetchErr || !currentEvent) {
      return { success: false, error: 'Ação extensionista não encontrada.' };
    }

    const { error: updateErr } = await (supabase.from('events') as any)
      .update({
        sei_process_number: parsed.data.seiProcessNumber,
        sei_document_id: parsed.data.seiDocumentId,
      })
      .eq('id', parsed.data.eventId);

    if (updateErr) {
      return { success: false, error: sanitizeDatabaseError(updateErr) };
    }

    // Grava log na trilha de auditoria usando as colunas reais do schema PostgreSQL (auditor_id)
    await (supabase.from('event_audit_logs') as any).insert({
      event_id: parsed.data.eventId,
      auditor_id: profile.id,
      previous_status: currentEvent.status,
      new_status: currentEvent.status,
      justification: `Vinculação ao Processo SEI-MG nº ${parsed.data.seiProcessNumber}${
        parsed.data.seiDocumentId ? ` (Documento SEI nº ${parsed.data.seiDocumentId})` : ''
      }`,
      ip_address: await getClientIp(),
    });

    revalidatePath('/auditoria');
    return { success: true, data: { success: true } };
  } catch (err: unknown) {
    return {
      success: false,
      error: sanitizeDatabaseError(err),
    };
  }
}
