'use server';

// Lógica Zero Trust: Curadoria de Divulgação Científica (Meta 2–4 peças/mês — Edital PAEx nº 12/2026)
import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/rbac';
import { type ActionResponse } from '@/types/actions';
import { sanitizeDatabaseError } from '@/lib/utils';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import type { DisseminationChannelType, PolicyAxisType } from '@/types/database.types';

const PolicyAxisEnum = z.enum([
  'extensao',
  'pesquisa',
  'nae_inclusao',
  'nit_inovacao',
  'aici_internacionalizacao',
  'periodicos',
]);

const CreateDisseminationPostSchema = z.object({
  title: z
    .string()
    .min(5, 'O título da peça de divulgação deve ter pelo menos 5 caracteres.')
    .max(180, 'O título deve ter no máximo 180 caracteres.')
    .trim(),
  summary: z
    .string()
    .min(20, 'O resumo em linguagem acessível deve ter ao menos 20 caracteres.')
    .max(1500, 'O resumo deve ter no máximo 1500 caracteres.')
    .trim(),
  channel: z.enum([
    'portal',
    'redes_sociais',
    'mural_qrcode',
    'seminario_pwa',
    'boletim_institucional',
    'periodico_cientifico',
  ]),
  policy_axes: z
    .array(PolicyAxisEnum)
    .min(1, 'Selecione pelo menos um eixo intersetorial de articulação.')
    .max(6),
  event_id: z
    .string()
    .uuid('Ação vinculada inválida.')
    .optional()
    .or(z.literal('')),
  external_url: z
    .string()
    .trim()
    .refine((val) => val === '' || /^https:\/\/.+/i.test(val), {
      message: 'O link externo de divulgação deve iniciar obrigatoriamente com https://',
    })
    .optional(),
  paex_ack: z.boolean(),
});

export async function createDisseminationPostAction(
  formData: FormData
): Promise<ActionResponse<{ id: string }>> {
  let profile;
  try {
    profile = await requireRole(['admin_extensao', 'apoio_extensao', 'docente']);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  const rawAxes = formData.getAll('policy_axes').map((v) => String(v));
  const rawFields = {
    title: String(formData.get('title') || ''),
    summary: String(formData.get('summary') || ''),
    channel: String(formData.get('channel') || 'portal'),
    policy_axes: rawAxes.length > 0 ? rawAxes : ['extensao'],
    event_id: String(formData.get('event_id') || ''),
    external_url: String(formData.get('external_url') || ''),
    paex_ack: formData.get('paex_ack') !== 'false',
  };

  const parsed = CreateDisseminationPostSchema.safeParse(rawFields);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Dados inválidos na peça de divulgação.',
    };
  }

  const supabase = await createClient();
  const { data, error } = await (supabase.from('dissemination_posts') as any)
    .insert({
      title: parsed.data.title,
      summary: parsed.data.summary,
      channel: parsed.data.channel as DisseminationChannelType,
      policy_axes: parsed.data.policy_axes as PolicyAxisType[],
      event_id: parsed.data.event_id || null,
      external_url: parsed.data.external_url || null,
      paex_ack: parsed.data.paex_ack,
      is_published: true,
      author_id: profile.id,
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[Create Dissemination Post Error]:', error?.message);
    return { success: false, error: sanitizeDatabaseError(error) };
  }

  revalidatePath('/');
  revalidatePath('/eventos');
  revalidatePath('/admin/paex');
  return { success: true, data: { id: data.id } };
}

/**
 * Alterna visibilidade (publicada / oculta) de uma peça de divulgação científica.
 */
export async function toggleDisseminationPostVisibilityAction(
  postId: string,
  nextPublished: boolean
): Promise<ActionResponse> {
  try {
    await requireRole(['admin_extensao', 'apoio_extensao', 'docente']);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  const parsedId = z.string().uuid('ID da peça inválido.').safeParse(postId);
  if (!parsedId.success) {
    return { success: false, error: 'Identificador de peça inválido.' };
  }

  const supabase = await createClient();
  const { error } = await (supabase.from('dissemination_posts') as any)
    .update({ is_published: nextPublished, updated_at: new Date().toISOString() })
    .eq('id', parsedId.data);

  if (error) {
    return { success: false, error: sanitizeDatabaseError(error) };
  }

  revalidatePath('/');
  revalidatePath('/eventos');
  revalidatePath('/admin/paex');
  return { success: true };
}

/**
 * Remove uma peça de divulgação científica (exclusivo para Coordenação de Extensão).
 */
export async function deleteDisseminationPostAction(postId: string): Promise<ActionResponse> {
  try {
    await requireRole(['admin_extensao', 'apoio_extensao']);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  const parsedId = z.string().uuid('ID da peça inválido.').safeParse(postId);
  if (!parsedId.success) {
    return { success: false, error: 'Identificador de peça inválido.' };
  }

  const supabase = await createClient();
  const { error } = await (supabase.from('dissemination_posts') as any)
    .delete()
    .eq('id', parsedId.data);

  if (error) {
    return { success: false, error: sanitizeDatabaseError(error) };
  }

  revalidatePath('/');
  revalidatePath('/eventos');
  revalidatePath('/admin/paex');
  return { success: true };
}

/**
 * Persiste o checklist semanal (20h/semana) do plano de trabalho PAEx nº 12/2026.
 */
export async function saveWeeklyChecklistAction(
  weekKey: string,
  completedTasks: string[]
): Promise<ActionResponse> {
  let profile;
  try {
    profile = await requireRole(['admin_extensao', 'apoio_extensao', 'docente']);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  const parsed = z
    .object({
      weekKey: z.string().regex(/^\d{4}-W\d{2}$/, 'Semana ISO inválida.'),
      completedTasks: z.array(z.string().max(40)).max(20),
    })
    .safeParse({ weekKey, completedTasks });

  if (!parsed.success) {
    return { success: false, error: 'Dados do checklist inválidos.' };
  }

  const supabase = await createClient();
  const { error } = await (supabase.from('paex_weekly_checklists') as any).upsert(
    {
      week_key: parsed.data.weekKey,
      operator_id: profile.id,
      completed_tasks: parsed.data.completedTasks,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'week_key,operator_id' }
  );

  if (error) {
    return { success: false, error: sanitizeDatabaseError(error) };
  }

  revalidatePath('/admin/paex');
  return { success: true };
}
