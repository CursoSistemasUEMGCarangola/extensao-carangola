'use server';

// Lógica de Segurança Zero Trust: Emissão sob Demanda e Validação de Certidões com Fé Pública
import { z } from 'zod';
import { randomBytes } from 'crypto';
import { revalidatePath } from 'next/cache';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { calculateSHA256 } from '@/lib/crypto';
import { maskCPF, maskEmail, formatCPF, sanitizeDatabaseError } from '@/lib/utils';
import {
  resolveEventDateRange,
  resolveMandateAuthorities,
  type SessionTimeSlice,
} from '@/lib/domain-mappers';
import { getCurrentProfile, requireRole } from '@/lib/auth/rbac';
import type { ActionResponse } from '@/types/actions';
import type { CertificateData } from '@/components/certificate/CertificateDocument';

const issueSchema = z.object({
  registrationId: z.string().uuid('ID de inscrição inválido.'),
});

const validationCodeSchema = z
  .string()
  .trim()
  .min(6, 'Código de validação inválido.')
  .max(40, 'Código de validação inválido.')
  .transform((v) => v.toUpperCase());

const revokeSchema = z.object({
  certificateId: z.string().uuid('ID de certificado inválido.'),
  reason: z.string().trim().min(5, 'A justificativa de revogação deve ter no mínimo 5 caracteres.'),
});

interface CertificateEntity {
  id: string;
  validation_code: string;
  sha256_hash: string;
  issued_at: string;
  mandate_snapshot: any;
  is_revoked: boolean;
  revocation_reason?: string | null;
}

interface ParticipantEntity {
  profile_id?: string | null;
  participant_name: string;
  participant_cpf: string;
  participant_email: string;
}

interface EventEntity {
  id: string;
  title: string;
  description?: string | null;
  workload_hours: number;
  location?: string | null;
  siga_id: string;
  registry_system?: string | null;
  external_registry_id?: string | null;
  created_at: string;
  event_sessions?: SessionTimeSlice[] | null;
}

const EVENT_CERT_SELECT = `
  id,
  title,
  description,
  workload_hours,
  location,
  status,
  siga_id,
  registry_system,
  external_registry_id,
  created_at,
  event_sessions (
    start_time,
    end_time
  )
`;

/**
 * Função pura de mapeamento institucional de certidões.
 * Aplica mascaramento LGPD compulsório quando isPublicMasked = true.
 */
function buildCertificateData(
  cert: CertificateEntity,
  participant: ParticipantEntity,
  event: EventEntity,
  options: { isPublicMasked?: boolean } = {}
): CertificateData {
  const isMasked = options.isPublicMasked ?? true;
  const { startDate, endDate } = resolveEventDateRange(
    event.event_sessions,
    event.created_at || cert.issued_at
  );
  const externalCode = event.external_registry_id || event.siga_id;
  const systemLabel = (event.registry_system || 'siga').toUpperCase();

  return {
    certificateId: cert.id,
    validationCode: cert.validation_code,
    sha256Hash: cert.sha256_hash,
    issuedAt: cert.issued_at,
    participant: {
      fullName: participant.participant_name,
      cpfFormatted: isMasked
        ? maskCPF(participant.participant_cpf)
        : formatCPF(participant.participant_cpf),
      email: isMasked ? maskEmail(participant.participant_email) : participant.participant_email,
    },
    event: {
      title: event.title,
      description: event.description,
      startDate,
      endDate,
      workloadHours: event.workload_hours,
      location: event.location || 'UEMG Unidade Carangola',
      sigaId: externalCode,
      systemType: systemLabel,
    },
    mandateSnapshot: cert.mandate_snapshot,
    isRevoked: cert.is_revoked,
    revocationReason: cert.revocation_reason || null,
  };
}

/**
 * Gera um código verificador único e legível para a certidão (Ex: CAR-2026-A1B2-C3D4)
 */
function generateValidationCode(): string {
  const year = new Date().getUTCFullYear();
  const hex1 = randomBytes(2).toString('hex').toUpperCase();
  const hex2 = randomBytes(2).toString('hex').toUpperCase();
  return `CAR-${year}-${hex1}-${hex2}`;
}

/**
 * Emite ou recupera a certidão de extensão sob demanda para o participante com presença confirmada.
 * Custo de Storage = R$ 0,00 (Salva apenas metadados e snapshot; renderização ocorre em memória).
 */
export async function issueCertificateAction(
  registrationId: string
): Promise<ActionResponse<CertificateData>> {
  const parsed = issueSchema.safeParse({ registrationId });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Parâmetro de inscrição inválido.',
    };
  }

  try {
    const [adminDb, viewerProfile] = await Promise.all([
      Promise.resolve(createAdminClient()),
      getCurrentProfile(),
    ]);

    // 1. Localiza a inscrição pelas colunas reais do schema PostgreSQL
    const { data: registration, error: regError } = await (adminDb.from('registrations') as any)
      .select(
        'id, event_id, profile_id, participant_name, participant_cpf, participant_email, attended, checkin_at'
      )
      .eq('id', parsed.data.registrationId)
      .single();

    if (regError || !registration) {
      return { success: false, error: 'Registro de inscrição não encontrado.' };
    }

    if (!registration.attended) {
      return {
        success: false,
        error:
          'Presença não registrada nesta ação extensionista. O certificado só é emitido para participantes com check-in homologado.',
      };
    }

    // 2. Localiza os dados reais da ação extensionista e suas sessões
    const { data: event, error: eventError } = await (adminDb.from('events') as any)
      .select(EVENT_CERT_SELECT)
      .eq('id', registration.event_id)
      .single();

    if (eventError || !event) {
      return { success: false, error: 'Ação extensionista não encontrada.' };
    }

    const externalCode = (event.external_registry_id || event.siga_id || '').trim();
    if (event.status !== 'encerrado') {
      const msg = ['aprovado', 'em_andamento'].includes(event.status)
        ? 'Presença registrada! O certificado ficará disponível somente após o encerramento e a homologação final do evento pela Organização do Evento.'
        : `O evento ainda não foi homologado e encerrado. Status atual: ${event.status}.`;
      return {
        success: false,
        error: msg,
      };
    }

    if (!externalCode) {
      return {
        success: false,
        error:
          'Violação de Fé Pública: A ação extensionista não possui código de registro institucional homologado.',
      };
    }

    // Proteção LGPD: Somente o próprio titular autenticado ou a Coordenação vê o CPF completo; acessos públicos por link mascaram PII
    const isAuthorizedUnmasked =
      Boolean(viewerProfile) &&
      (viewerProfile?.role === 'admin_extensao' ||
        (registration.profile_id && viewerProfile?.id === registration.profile_id));

    // 3. Verifica idempotência: retorna certidão já expedida se existir
    const { data: existingCert } = await (adminDb.from('certificates') as any)
      .select('*')
      .eq('registration_id', registration.id)
      .maybeSingle();

    if (existingCert) {
      return {
        success: true,
        data: buildCertificateData(existingCert, registration, event, {
          isPublicMasked: !isAuthorizedUnmasked,
        }),
      };
    }

    // 4. Obtém o snapshot temporal das autoridades signatárias vigentes (DRY)
    const { data: activeMandates } = await (adminDb.from('mandates') as any)
      .select('role, authority_name, masp, official_act')
      .eq('is_active', true);

    const mandateSnapshot = resolveMandateAuthorities(activeMandates);

    // 5. Gera código verificador e carimbo de integridade SHA-256
    const validationCode = generateValidationCode();
    const issuedAt = new Date().toISOString();
    const canonicalString = [
      `CODE:${validationCode}`,
      `REG:${registration.id}`,
      `EVENT:${event.id}`,
      `CPF:${registration.participant_cpf}`,
      `REGISTRY:${externalCode}`,
      `HOURS:${event.workload_hours}`,
      `ISSUED:${issuedAt}`,
    ].join('|');

    const sha256Hash = calculateSHA256(Buffer.from(canonicalString));

    // 6. Grava a certidão (a trigger trg_validate_certificate_compliance audita no PostgreSQL)
    const { data: newCert, error: insertError } = await (adminDb.from('certificates') as any)
      .insert({
        registration_id: registration.id,
        event_id: event.id,
        validation_code: validationCode,
        sha256_hash: sha256Hash,
        mandate_snapshot: mandateSnapshot,
        issued_at: issuedAt,
        is_revoked: false,
      })
      .select('*')
      .single();

    if (insertError || !newCert) {
      return {
        success: false,
        error: sanitizeDatabaseError(insertError),
      };
    }

    revalidatePath('/admin/paex');
    return {
      success: true,
      data: buildCertificateData(newCert, registration, event, {
        isPublicMasked: !isAuthorizedUnmasked,
      }),
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: sanitizeDatabaseError(err),
    };
  }
}

/**
 * Consulta/emite a certidão pelo ID de inscrição
 */
export async function getCertificateByRegistrationIdAction(
  registrationId: string
): Promise<ActionResponse<CertificateData>> {
  return issueCertificateAction(registrationId);
}

/**
 * Consulta pública de validação de autenticidade (Sem autenticação requerida)
 * Aplica mascaramento compulsório de PII em conformidade com a LGPD.
 */
export async function getCertificateByValidationCodeAction(
  validationCode: string
): Promise<ActionResponse<CertificateData>> {
  const parsedCode = validationCodeSchema.safeParse(validationCode);
  if (!parsedCode.success) {
    return {
      success: false,
      error: parsedCode.error.issues[0]?.message || 'Código de validação não informado.',
    };
  }

  try {
    const adminDb = createAdminClient();

    const { data: cert, error: certError } = await (adminDb.from('certificates') as any)
      .select(
        'id, registration_id, event_id, validation_code, sha256_hash, mandate_snapshot, issued_at, is_revoked, revocation_reason'
      )
      .eq('validation_code', parsedCode.data)
      .maybeSingle();

    if (certError || !cert) {
      return {
        success: false,
        error:
          'Certidão não localizada. Verifique o código alfanumérico digitado ou escaneie o QR Code novamente.',
      };
    }

    const [{ data: registration }, { data: event }] = await Promise.all([
      (adminDb.from('registrations') as any)
        .select('participant_name, participant_cpf, participant_email')
        .eq('id', cert.registration_id)
        .single(),
      (adminDb.from('events') as any).select(EVENT_CERT_SELECT).eq('id', cert.event_id).single(),
    ]);

    if (!registration || !event) {
      return { success: false, error: 'Dados da certidão corrompidos ou inconsistentes.' };
    }

    return {
      success: true,
      data: buildCertificateData(cert, registration, event, { isPublicMasked: true }),
    };
  } catch {
    return {
      success: false,
      error: 'Não foi possível validar a certidão no momento. Tente novamente mais tarde.',
    };
  }
}

/**
 * Revoga uma certidão emitida (Exclusivo para Coordenador de Extensão / Administrador)
 */
export async function revokeCertificateAction(
  formData: FormData
): Promise<ActionResponse<{ revoked: boolean }>> {
  try {
    await requireRole(['admin_extensao', 'apoio_extensao']);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  const validation = revokeSchema.safeParse({
    certificateId: formData.get('certificateId'),
    reason: formData.get('reason'),
  });

  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0]?.message || 'Justificativa inválida.',
    };
  }

  try {
    const supabase = await createClient();
    const { data: updated, error } = await (supabase.from('certificates') as any)
      .update({
        is_revoked: true,
        revocation_reason: validation.data.reason,
      })
      .eq('id', validation.data.certificateId)
      .select('validation_code, registration_id')
      .maybeSingle();

    if (error) {
      return { success: false, error: sanitizeDatabaseError(error) };
    }

    if (updated?.validation_code) {
      revalidatePath(`/validar/${updated.validation_code}`);
    }
    if (updated?.registration_id) {
      revalidatePath(`/certificados/${updated.registration_id}`);
    }
    revalidatePath('/admin/paex');
    return { success: true, data: { revoked: true } };
  } catch (err: unknown) {
    return {
      success: false,
      error: sanitizeDatabaseError(err),
    };
  }
}
