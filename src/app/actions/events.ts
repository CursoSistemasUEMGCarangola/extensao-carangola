'use server';

// Lógica de Segurança Zero Trust: Cadastro de Ações Extensionistas e O Gate de Auditoria
import { createClient } from '@/lib/supabase/server';
import { requireRole, requireAuth } from '@/lib/auth/rbac';
import { type ActionResponse } from '@/types/actions';
import { sanitizeDatabaseError } from '@/lib/utils';
import { getClientIp, validateAndHashPdf } from '@/lib/server-utils';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import type { AcademicSystemType, ModalityType, PolicyAxisType } from '@/types/database.types';

const PolicyAxisEnum = z.enum([
  'extensao',
  'pesquisa',
  'nae_inclusao',
  'nit_inovacao',
  'aici_internacionalizacao',
  'periodicos',
]);

const CreateEventSchema = z.object({
  title: z.string().min(5, 'O título da ação deve conter ao menos 5 caracteres.').trim(),
  registry_system: z.enum(['siga', 'suap', 'sigaa', 'outro'], {
    message: 'Selecione um sistema institucional de registro válido.',
  }),
  external_registry_id: z.string().min(1, 'Código ou número de registro institucional é obrigatório.').trim(),
  modality: z.enum(['presencial', 'remoto', 'hibrido'], {
    message: 'Modalidade inválida.',
  }),
  location: z.string().min(2, 'Informe o local ou link da ação.').trim(),
  workload_hours: z.coerce.number().min(1, 'A carga horária deve ser de no mínimo 1 hora.'),
  description: z.string().optional(),
  public_summary: z.string().max(1200, 'O resumo de divulgação científica deve ter no máximo 1200 caracteres.').optional(),
  dissemination_url: z
    .string()
    .trim()
    .refine((val) => val === '' || /^https:\/\/.+/i.test(val), {
      message: 'O link de divulgação multiplataforma deve iniciar obrigatoriamente com https://',
    })
    .optional(),
  policy_axes: z.array(PolicyAxisEnum).min(1, 'Selecione ao menos um eixo institucional.').max(6),
  paex_ack: z.boolean().default(false),
  legal_responsibility_accepted: z.literal(true, {
    message: 'É obrigatório declarar a aceitação do Termo de Responsabilidade (Art. 299).',
  }),
});

const SessionItemSchema = z.object({
  title: z.string().optional(),
  start_time: z.string(),
  end_time: z.string(),
  workload: z.coerce.number().optional(),
});

const AuditEventSchema = z.object({
  eventId: z.string().uuid('ID de evento inválido.'),
  decision: z.enum(['aprovar', 'rejeitar']),
  justification: z.string().optional(),
});

const MirrorUrlSchema = z.object({
  filePath: z
    .string()
    .min(1, 'Caminho do arquivo obrigatório.')
    .max(500)
    .refine((val) => !val.includes('..'), {
      message: 'Caminho de arquivo inválido.',
    }),
});

/**
 * Submete uma nova proposta de ação extensionista acompanhada do comprovante oficial.
 * Apenas 'docente' ou 'admin_extensao' têm permissão.
 */
export async function createEventAction(formData: FormData): Promise<ActionResponse<{ id: string }>> {
  // 1. Verificação Zero Trust de RBAC
  let profile;
  try {
    profile = await requireRole(['docente', 'apoio_extensao', 'admin_extensao']);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  // 2. Validação Esquematizada dos Campos de Texto
  const rawAxes = formData.getAll('policy_axes').map((v) => String(v));
  const rawFields = {
    title: formData.get('title'),
    registry_system: formData.get('registry_system'),
    external_registry_id: formData.get('external_registry_id'),
    modality: formData.get('modality'),
    location: formData.get('location'),
    workload_hours: formData.get('workload_hours'),
    description: formData.get('description') ? String(formData.get('description')) : undefined,
    public_summary: formData.get('public_summary') ? String(formData.get('public_summary')).trim() : undefined,
    dissemination_url: formData.get('dissemination_url') ? String(formData.get('dissemination_url')).trim() : '',
    policy_axes: rawAxes.length > 0 ? rawAxes : ['extensao'],
    paex_ack: formData.get('paex_ack') === 'true',
    legal_responsibility_accepted: formData.get('legal_responsibility_accepted') === 'true',
  };

  const validation = CreateEventSchema.safeParse(rawFields);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0]?.message || 'Dados inválidos.',
    };
  }

  // 3. Validação do Arquivo PDF do Espelho Oficial (The Hard Box)
  const file = formData.get('mirror_pdf') as File | null;
  const pdfResult = await validateAndHashPdf(file);
  if (!pdfResult.ok) {
    return { success: false, error: pdfResult.error };
  }

  // 4. Captura de IP e Metadados Legais
  const clientIp = await getClientIp();
  const nowIso = new Date().toISOString();

  const supabase = await createClient();
  const filePath = `${profile.id}/${Date.now()}_espelho_${validation.data.registry_system}.pdf`;

  // 5. Upload Seguro no Storage Privado
  const { error: uploadError } = await supabase.storage
    .from('event-mirrors')
    .upload(filePath, pdfResult.buffer, {
      contentType: 'application/pdf',
      upsert: false,
    });

  if (uploadError) {
    console.error('[Storage Upload Error]:', uploadError.message);
    return { success: false, error: 'Falha ao salvar o espelho oficial no storage de segurança.' };
  }

  // 6. Inserção Transacional do Evento no Banco com status 'submetido'
  const { data: eventData, error: eventError } = await (supabase.from('events') as any)
    .insert({
      title: validation.data.title,
      registry_system: validation.data.registry_system as AcademicSystemType,
      external_registry_id: validation.data.external_registry_id,
      siga_id: validation.data.external_registry_id, // Compatibilidade retroativa
      modality: validation.data.modality as ModalityType,
      location: validation.data.location,
      workload_hours: validation.data.workload_hours,
      description: validation.data.description || null,
      public_summary: validation.data.public_summary || null,
      dissemination_url: validation.data.dissemination_url || null,
      policy_axes: validation.data.policy_axes as PolicyAxisType[],
      paex_ack: validation.data.paex_ack,
      status: 'submetido', // Regra Inviolável: Nasce submetido aguardando auditoria
      coordinator_id: profile.id,
      external_mirror_pdf_url: filePath,
      external_mirror_sha256: pdfResult.sha256,
      siga_mirror_pdf_url: filePath,
      siga_mirror_sha256: pdfResult.sha256,
      legal_responsibility_accepted: true,
      legal_accepted_at: nowIso,
      legal_accepted_ip: clientIp,
    })
    .select('id')
    .single();

  if (eventError || !eventData) {
    console.error('[Event Insert Error]:', eventError?.message);
    return { success: false, error: sanitizeDatabaseError(eventError) };
  }

  // 7. Registro de Sessões Iniciais com Validação Zod
  const sessionsRaw = formData.get('sessions_json');
  if (sessionsRaw && typeof sessionsRaw === 'string') {
    try {
      const parsedSessions = JSON.parse(sessionsRaw);
      const parsedResult = z.array(SessionItemSchema).max(50).safeParse(parsedSessions);
      if (parsedResult.success && parsedResult.data.length > 0) {
        const sessionInserts = parsedResult.data.map((s) => ({
          event_id: eventData.id,
          title: s.title || 'Sessão Geral',
          start_time: s.start_time,
          end_time: s.end_time,
          workload_session_hours: Number(s.workload) || validation.data.workload_hours,
        }));
        await (supabase.from('event_sessions') as any).insert(sessionInserts);
      }
    } catch (e) {
      console.warn('[Sessions Parse Warning]:', e);
    }
  }

  revalidatePath('/');
  revalidatePath('/eventos');
  revalidatePath('/docente');
  revalidatePath('/auditoria');
  revalidatePath('/admin/paex');
  return { success: true, data: { id: eventData.id } };
}

/**
 * Homologa ou rejeita formalmente uma ação extensionista no Gate de Auditoria.
 * Apenas 'admin_extensao' (Coordenação) tem permissão.
 */
export async function auditEventAction(formData: FormData): Promise<ActionResponse> {
  let profile;
  try {
    profile = await requireRole(['admin_extensao']);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  const rawFields = {
    eventId: formData.get('eventId'),
    decision: formData.get('decision'),
    justification: formData.get('justification') || undefined,
  };

  const validation = AuditEventSchema.safeParse(rawFields);
  if (!validation.success) {
    return { success: false, error: validation.error.issues[0]?.message || 'Dados inválidos.' };
  }

  const { eventId, decision, justification } = validation.data;
  if (decision === 'rejeitar' && (!justification || justification.trim().length < 5)) {
    return { success: false, error: 'A justificativa técnica de recusa é obrigatória (mínimo 5 caracteres).' };
  }

  const supabase = await createClient();

  // Consulta do status atual do evento
  const { data: currentEvent, error: fetchError } = await (supabase.from('events') as any)
    .select('id, status, title')
    .eq('id', eventId)
    .single();

  if (fetchError || !currentEvent) {
    return { success: false, error: 'Ação extensionista não encontrada.' };
  }

  const newStatus = decision === 'aprovar' ? 'aprovado' : 'rascunho';
  const clientIp = await getClientIp();

  // 1. Atualização do status do evento
  const { error: updateError } = await (supabase.from('events') as any)
    .update({ status: newStatus })
    .eq('id', eventId);

  if (updateError) {
    console.error('[Audit Event Error]:', updateError.message);
    return { success: false, error: sanitizeDatabaseError(updateError) };
  }

  // 2. Registro de Log Imutável de Auditoria (The Hard Box)
  await (supabase.from('event_audit_logs') as any).insert({
    event_id: eventId,
    auditor_id: profile.id,
    previous_status: currentEvent.status,
    new_status: newStatus,
    justification: justification || 'Homologação de conformidade institucional confirmada.',
    ip_address: clientIp,
  });

  revalidatePath('/');
  revalidatePath('/eventos');
  revalidatePath('/docente');
  revalidatePath('/auditoria');
  revalidatePath('/admin/paex');
  return { success: true };
}

/**
 * Gera URL assinada temporária (60 segundos) para visualização do espelho em PDF.
 * Acesso exclusivo ao autor ou à coordenação.
 */
export async function getSignedMirrorUrlAction(filePath: string): Promise<ActionResponse<string>> {
  try {
    await requireAuth();
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  const pathValidation = MirrorUrlSchema.safeParse({ filePath });
  if (!pathValidation.success) {
    return { success: false, error: 'Identificador de documento inválido.' };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from('event-mirrors')
    .createSignedUrl(pathValidation.data.filePath, 60);

  if (error || !data) {
    return { success: false, error: 'Não foi possível gerar link seguro para o documento.' };
  }

  return { success: true, data: data.signedUrl };
}

const ConcludeEventSchema = z.object({
  eventId: z.string().uuid('ID de evento inválido.'),
});

/**
 * Encerra o evento após sua conclusão e libera a emissão de certificados aos participantes presentes.
 * Responsabilidade da Organização do Evento (docente coordenador) ou da Coordenação de Extensão.
 */
export async function concludeEventAction(eventId: string): Promise<ActionResponse> {
  let profile;
  try {
    profile = await requireRole(['docente', 'apoio_extensao', 'admin_extensao']);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  const parsed = ConcludeEventSchema.safeParse({ eventId });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Identificador de ação inválido.',
    };
  }

  const supabase = await createClient();
  const { data: currentEvent, error: fetchError } = await (supabase.from('events') as any)
    .select('id, status, coordinator_id')
    .eq('id', parsed.data.eventId)
    .single();

  if (fetchError || !currentEvent) {
    return { success: false, error: 'Ação extensionista não encontrada.' };
  }

  // Proteção Anti-IDOR: Docente só pode encerrar eventos cadastrados sob sua própria coordenação
  if (profile.role === 'docente' && currentEvent.coordinator_id !== profile.id) {
    return {
      success: false,
      error: 'Acesso negado: apenas a Organização do Evento ou a Coordenação de Extensão pode encerrar esta ação.',
    };
  }

  if (currentEvent.status === 'encerrado') {
    return { success: true };
  }

  if (!['aprovado', 'em_andamento'].includes(currentEvent.status)) {
    return {
      success: false,
      error: 'Somente ações homologadas e aprovadas pelo NUPEX podem ser encerradas para liberação de certificados.',
    };
  }

  const { error: updateError } = await (supabase.from('events') as any)
    .update({ status: 'encerrado' })
    .eq('id', parsed.data.eventId);

  if (updateError) {
    return { success: false, error: sanitizeDatabaseError(updateError) };
  }

  const clientIp = await getClientIp();
  await (supabase.from('event_audit_logs') as any).insert({
    event_id: parsed.data.eventId,
    auditor_id: profile.id,
    previous_status: currentEvent.status,
    new_status: 'encerrado',
    justification: 'Encerramento e homologação final do evento pela Organização do Evento com liberação de certificados.',
    ip_address: clientIp,
  });

  revalidatePath('/');
  revalidatePath('/eventos');
  revalidatePath(`/eventos/${parsed.data.eventId}`);
  revalidatePath('/docente');
  revalidatePath('/auditoria');
  revalidatePath('/admin/paex');
  return { success: true };
}

/**
 * Retifica e ressubmete uma ação devolvida ('rascunho' ou 'rejeitado') pelo docente autor.
 */
export async function updateAndResubmitEventAction(
  eventId: string,
  formData: FormData
): Promise<ActionResponse> {
  let profile;
  try {
    profile = await requireRole(['docente', 'apoio_extensao', 'admin_extensao']);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  const idCheck = z.string().uuid('ID de ação inválido.').safeParse(eventId);
  if (!idCheck.success) {
    return { success: false, error: 'Identificador de ação inválido.' };
  }

  const rawAxes = formData.getAll('policy_axes').map((v) => String(v));
  const rawFields = {
    title: formData.get('title'),
    registry_system: formData.get('registry_system'),
    external_registry_id: formData.get('external_registry_id'),
    modality: formData.get('modality'),
    location: formData.get('location'),
    workload_hours: formData.get('workload_hours'),
    description: formData.get('description') ? String(formData.get('description')) : undefined,
    public_summary: formData.get('public_summary') ? String(formData.get('public_summary')).trim() : undefined,
    dissemination_url: formData.get('dissemination_url') ? String(formData.get('dissemination_url')).trim() : '',
    policy_axes: rawAxes.length > 0 ? rawAxes : ['extensao'],
    paex_ack: formData.get('paex_ack') === 'true',
    legal_responsibility_accepted: formData.get('legal_responsibility_accepted') === 'true',
  };

  const validation = CreateEventSchema.safeParse(rawFields);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0]?.message || 'Dados inválidos.',
    };
  }

  const supabase = await createClient();
  const { data: existing, error: fetchError } = await (supabase.from('events') as any)
    .select('id, status, coordinator_id, external_mirror_pdf_url, external_mirror_sha256')
    .eq('id', idCheck.data)
    .single();

  if (fetchError || !existing) {
    return { success: false, error: 'Ação extensionista não encontrada.' };
  }

  if (profile.role === 'docente' && existing.coordinator_id !== profile.id) {
    return { success: false, error: 'Acesso negado: você só pode retificar suas próprias ações.' };
  }

  if (!['rascunho', 'rejeitado'].includes(existing.status)) {
    return {
      success: false,
      error: 'Somente ações em rascunho ou devolvidas para retificação podem ser editadas.',
    };
  }

  let filePath = existing.external_mirror_pdf_url;
  let fileSha256 = existing.external_mirror_sha256;

  const maybeFile = formData.get('mirror_pdf') as File | null;
  if (maybeFile && maybeFile.size > 0) {
    const pdfResult = await validateAndHashPdf(maybeFile);
    if (!pdfResult.ok) {
      return { success: false, error: pdfResult.error };
    }
    const newPath = `${profile.id}/${Date.now()}_espelho_${validation.data.registry_system}.pdf`;
    const { error: uploadError } = await supabase.storage
      .from('event-mirrors')
      .upload(newPath, pdfResult.buffer, {
        contentType: 'application/pdf',
        upsert: false,
      });

    if (uploadError) {
      return { success: false, error: 'Falha ao enviar o novo espelho em PDF.' };
    }
    filePath = newPath;
    fileSha256 = pdfResult.sha256;
  }

  const clientIp = await getClientIp();
  const nowIso = new Date().toISOString();

  const { error: updateError } = await (supabase.from('events') as any)
    .update({
      title: validation.data.title,
      registry_system: validation.data.registry_system as AcademicSystemType,
      external_registry_id: validation.data.external_registry_id,
      siga_id: validation.data.external_registry_id,
      modality: validation.data.modality as ModalityType,
      location: validation.data.location,
      workload_hours: validation.data.workload_hours,
      description: validation.data.description || null,
      public_summary: validation.data.public_summary || null,
      dissemination_url: validation.data.dissemination_url || null,
      policy_axes: validation.data.policy_axes as PolicyAxisType[],
      paex_ack: validation.data.paex_ack,
      status: 'submetido',
      external_mirror_pdf_url: filePath,
      external_mirror_sha256: fileSha256,
      siga_mirror_pdf_url: filePath,
      siga_mirror_sha256: fileSha256,
      legal_responsibility_accepted: true,
      legal_accepted_at: nowIso,
      legal_accepted_ip: clientIp,
    })
    .eq('id', idCheck.data);

  if (updateError) {
    return { success: false, error: sanitizeDatabaseError(updateError) };
  }

  await (supabase.from('event_audit_logs') as any).insert({
    event_id: idCheck.data,
    auditor_id: profile.id,
    previous_status: existing.status,
    new_status: 'submetido',
    justification: 'Proposta retificada e ressubmetida pelo docente para nova auditoria.',
    ip_address: clientIp,
  });

  revalidatePath('/docente');
  revalidatePath(`/docente/editar/${idCheck.data}`);
  revalidatePath('/auditoria');
  return { success: true };
}
