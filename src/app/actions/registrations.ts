'use server';

// Lógica de Segurança: Inscrição pública em ações homologadas com geração de credencial Ed25519
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/server';
import { getCurrentProfile } from '@/lib/auth/rbac';
import { validateCPF, maskCPF, sanitizeDatabaseError } from '@/lib/utils';
import { type SignedCredential } from '@/lib/crypto/ed25519';
import { signCredential } from '@/lib/crypto/ed25519.server';
import type { ActionResponse } from '@/types/actions';

const registrationSchema = z.object({
  eventId: z.string().uuid('ID do evento inválido.'),
  participantName: z
    .string()
    .trim()
    .min(3, 'O nome deve ter ao menos 3 caracteres.')
    .max(150, 'Nome muito extenso.'),
  participantEmail: z
    .string()
    .trim()
    .email('E-mail institucional ou pessoal inválido.')
    .toLowerCase(),
  participantCpf: z.string().refine((val) => validateCPF(val), {
    message: 'CPF inválido. Verifique os dígitos digitados.',
  }),
  lgpdAccepted: z.literal(true, {
    message: 'Você deve aceitar a política de tratamento de dados LGPD.',
  }),
});

const credentialQuerySchema = z.object({
  registrationId: z.string().uuid('Identificador de credencial inválido.'),
  expectedEventId: z.string().uuid('Identificador do evento inválido.').optional(),
});

export interface RegistrationResult {
  registrationId: string;
  eventId: string;
  attended: boolean;
  signedCredential: SignedCredential;
}

export async function registerParticipantAction(
  formData: FormData
): Promise<ActionResponse<RegistrationResult>> {
  const rawCpf = String(formData.get('participantCpf') || '').replace(/\D/g, '');
  const parsed = registrationSchema.safeParse({
    eventId: String(formData.get('eventId') || ''),
    participantName: String(formData.get('participantName') || ''),
    participantEmail: String(formData.get('participantEmail') || ''),
    participantCpf: rawCpf,
    lgpdAccepted: formData.get('lgpdAccepted') === 'true',
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Dados de inscrição inválidos.',
    };
  }

  try {
    const [adminDb, viewerProfile] = await Promise.all([
      Promise.resolve(createAdminClient()),
      getCurrentProfile(),
    ]);

    // 1. Confere se a ação extensionista está homologada e apta a receber inscrições
    const { data: event, error: eventErr } = await (adminDb.from('events') as any)
      .select('id, title, status')
      .eq('id', parsed.data.eventId)
      .single();

    if (eventErr || !event) {
      return { success: false, error: 'Ação extensionista não localizada no sistema.' };
    }

    if (!['aprovado', 'em_andamento'].includes(event.status)) {
      return {
        success: false,
        error: 'Esta ação extensionista não está aberta para inscrições públicas no momento.',
      };
    }

    // 2. Insere a inscrição (mantendo SELECT público de registrations fechado na Data API)
    const { data: newReg, error: insertErr } = await (adminDb.from('registrations') as any)
      .insert({
        event_id: parsed.data.eventId,
        profile_id: viewerProfile?.id || null,
        participant_name: parsed.data.participantName,
        participant_email: parsed.data.participantEmail,
        participant_cpf: parsed.data.participantCpf,
        attended: false,
      })
      .select('id, created_at')
      .single();

    if (insertErr || !newReg) {
      return { success: false, error: sanitizeDatabaseError(insertErr) };
    }

    // 3. Emissão da credencial com assinatura assimétrica Ed25519 (CPF sempre mascarado no payload!)
    const timestamp = Math.floor(new Date(newReg.created_at).getTime() / 1000);
    const signedCred = signCredential({
      reg_id: newReg.id,
      event_id: parsed.data.eventId,
      name: parsed.data.participantName,
      cpf_masked: maskCPF(parsed.data.participantCpf),
      ts: timestamp,
    });

    revalidatePath('/admin/paex');
    return {
      success: true,
      data: {
        registrationId: newReg.id,
        eventId: parsed.data.eventId,
        attended: false,
        signedCredential: signedCred,
      },
    };
  } catch (err: unknown) {
    return { success: false, error: sanitizeDatabaseError(err) };
  }
}

/**
 * Consulta a credencial emitida para renderização pública, com checagem anti-IDOR do evento e mascaramento LGPD.
 */
export async function getRegistrationCredentialAction(
  registrationId: string,
  expectedEventId?: string
): Promise<ActionResponse<RegistrationResult>> {
  const parsed = credentialQuerySchema.safeParse({ registrationId, expectedEventId });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Credencial inválida.',
    };
  }

  try {
    const adminDb = createAdminClient();

    let query = (adminDb.from('registrations') as any)
      .select('id, event_id, participant_name, participant_cpf, attended, created_at')
      .eq('id', parsed.data.registrationId);

    if (parsed.data.expectedEventId) {
      query = query.eq('event_id', parsed.data.expectedEventId);
    }

    const { data: reg, error: regErr } = await query.single();

    if (regErr || !reg) {
      return { success: false, error: 'Credencial não encontrada ou inválida.' };
    }

    const timestamp = Math.floor(new Date(reg.created_at).getTime() / 1000);
    const signedCred = signCredential({
      reg_id: reg.id,
      event_id: reg.event_id,
      name: reg.participant_name,
      cpf_masked: maskCPF(reg.participant_cpf),
      ts: timestamp,
    });

    return {
      success: true,
      data: {
        registrationId: reg.id,
        eventId: reg.event_id,
        attended: Boolean(reg.attended),
        signedCredential: signedCred,
      },
    };
  } catch (err: unknown) {
    return { success: false, error: sanitizeDatabaseError(err) };
  }
}
