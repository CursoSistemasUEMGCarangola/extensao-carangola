'use server';

// Lógica de Segurança Zero Trust: Cadastro e Gestão de Perfis Institucionais pela Coordenação
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/rbac';
import { formatCPF, formatMASP, sanitizeDatabaseError, validateCPF } from '@/lib/utils';
import type { ActionResponse } from '@/types/actions';
import type { UserRole } from '@/types/database.types';

const UserRoleEnum = z.enum(['desativado', 'participante', 'monitor', 'docente', 'apoio_extensao', 'admin_extensao'], {
  message: 'Papel institucional inválido.',
});

const CreateUserSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(3, 'O nome completo deve ter no mínimo 3 caracteres.')
    .max(150, 'Nome muito extenso.'),
  email: z
    .string()
    .trim()
    .email('Informe um e-mail institucional válido.')
    .toLowerCase()
    .refine((val) => val.endsWith('@uemg.br'), {
      message: 'O e-mail institucional deve pertencer ao domínio @uemg.br.',
    }),
  personal_email: z
    .string()
    .trim()
    .email('Informe um e-mail pessoal válido.')
    .toLowerCase()
    .refine((val) => !val.endsWith('@uemg.br'), {
      message: 'Informe um e-mail pessoal (Gmail, Outlook, Hotmail, etc.) diferente do @uemg.br.',
    }),
  cpf: z.string().refine((val) => validateCPF(val), {
    message: 'CPF inválido. Verifique os dígitos verificadores.',
  }),
  masp: z.string().trim().max(20).optional(),
  password: z
    .string()
    .min(8, 'A senha inicial deve conter no mínimo 8 caracteres.')
    .max(72, 'A senha deve conter no máximo 72 caracteres.'),
  role: UserRoleEnum,
});

const UpdateUserRoleSchema = z.object({
  userId: z.string().uuid('Identificador de usuário inválido.'),
  role: UserRoleEnum,
  masp: z.string().trim().max(20).optional(),
});

/**
 * Cadastra um novo usuário institucional (Docente/Organizador, Discente Monitor, Coordenador ou Participante)
 * diretamente pelo painel administrativo sem expor auto-cadastro público.
 */
export async function createUserByAdminAction(
  formData: FormData
): Promise<ActionResponse<{ id: string }>> {
  try {
    await requireRole(['admin_extensao']);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  const rawCpf = String(formData.get('cpf') || '').replace(/\D/g, '');
  const parsed = CreateUserSchema.safeParse({
    full_name: String(formData.get('full_name') || ''),
    email: String(formData.get('email') || ''),
    personal_email: String(formData.get('personal_email') || ''),
    cpf: rawCpf,
    masp: String(formData.get('masp') || '').trim() || undefined,
    password: String(formData.get('password') || ''),
    role: String(formData.get('role') || 'docente'),
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Dados inválidos para cadastro.',
    };
  }

  const formattedCpf = formatCPF(parsed.data.cpf);
  const formattedMasp = parsed.data.masp ? formatMASP(parsed.data.masp) : null;

  try {
    const adminDb = createAdminClient();

    // 1. Verifica previamente se já existe perfil com o mesmo CPF
    const { data: existingCpf } = await (adminDb.from('profiles') as any)
      .select('id')
      .eq('cpf', formattedCpf)
      .maybeSingle();

    if (existingCpf) {
      return { success: false, error: 'Já existe um usuário cadastrado com este CPF.' };
    }

    // 2. Cria o usuário no Supabase Auth com e-mail pessoal já confirmado para comunicações e recuperação de senha
    const { data: createdAuth, error: authErr } = await adminDb.auth.admin.createUser({
      email: parsed.data.personal_email,
      password: parsed.data.password,
      email_confirm: true,
      user_metadata: {
        full_name: parsed.data.full_name,
        cpf: formattedCpf,
        masp: formattedMasp,
        institutional_email: parsed.data.email,
        personal_email: parsed.data.personal_email,
      },
    });

    if (authErr || !createdAuth.user) {
      const msg = authErr?.message || '';
      if (msg.toLowerCase().includes('already') || msg.toLowerCase().includes('registered')) {
        return { success: false, error: 'Já existe uma conta cadastrada com este e-mail.' };
      }
      return { success: false, error: 'Não foi possível criar a conta no serviço de autenticação.' };
    }

    const newUserId = createdAuth.user.id;

    // 3. Atualiza/garante o perfil institucional com papel, CPF e MASP atribuídos pela Coordenação
    const { error: profileErr } = await (adminDb.from('profiles') as any).upsert(
      {
        id: newUserId,
        email: parsed.data.email,
        personal_email: parsed.data.personal_email,
        full_name: parsed.data.full_name,
        cpf: formattedCpf,
        masp: formattedMasp,
        role: parsed.data.role as UserRole,
      },
      { onConflict: 'id' }
    );

    if (profileErr) {
      // Rollback no Auth para não deixar usuário órfão sem perfil consistente
      await adminDb.auth.admin.deleteUser(newUserId);
      return { success: false, error: sanitizeDatabaseError(profileErr) };
    }

    revalidatePath('/admin/usuarios');
    return { success: true, data: { id: newUserId } };
  } catch (err: unknown) {
    return { success: false, error: sanitizeDatabaseError(err) };
  }
}

/**
 * Atualiza o papel institucional (RBAC) e/ou MASP de um usuário já cadastrado.
 */
export async function updateUserRoleAction(formData: FormData): Promise<ActionResponse> {
  let adminProfile;
  try {
    adminProfile = await requireRole(['admin_extensao']);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  const parsed = UpdateUserRoleSchema.safeParse({
    userId: String(formData.get('userId') || ''),
    role: String(formData.get('role') || ''),
    masp: String(formData.get('masp') || '').trim() || undefined,
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Dados inválidos.',
    };
  }

  // Trava Zero Trust: impede que o coordenador logado rebaixe a si mesmo acidentalmente
  if (parsed.data.userId === adminProfile.id && parsed.data.role !== 'admin_extensao') {
    return {
      success: false,
      error: 'Por segurança, você não pode remover seu próprio privilégio de Coordenação de Extensão.',
    };
  }

  try {
    const adminDb = createAdminClient();
    const updatePayload: { role: UserRole; masp?: string | null } = {
      role: parsed.data.role as UserRole,
    };

    if (parsed.data.masp !== undefined) {
      updatePayload.masp = parsed.data.masp ? formatMASP(parsed.data.masp) : null;
    }

    const { error } = await (adminDb.from('profiles') as any)
      .update(updatePayload)
      .eq('id', parsed.data.userId);

    if (error) {
      return { success: false, error: sanitizeDatabaseError(error) };
    }

    revalidatePath('/admin/usuarios');
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: sanitizeDatabaseError(err) };
  }
}

const UpdateUserFullSchema = z.object({
  userId: z.string().uuid('Identificador de usuário inválido.'),
  full_name: z.string().trim().min(3, 'Nome completo deve ter ao menos 3 caracteres.').max(150),
  email: z
    .string()
    .trim()
    .email('E-mail institucional inválido.')
    .toLowerCase()
    .refine((val) => val.endsWith('@uemg.br'), {
      message: 'O e-mail institucional deve pertencer ao domínio @uemg.br.',
    }),
  personal_email: z
    .string()
    .trim()
    .email('E-mail pessoal inválido.')
    .toLowerCase()
    .refine((val) => !val.endsWith('@uemg.br'), {
      message: 'Informe um e-mail pessoal diferente de @uemg.br.',
    }),
  masp: z.string().trim().max(20).optional(),
  role: UserRoleEnum,
});

/**
 * Atualiza os dados cadastrais completos de um usuário (CRUD - Update).
 * Exclusivo para admin_extensao.
 */
export async function updateUserByAdminAction(formData: FormData): Promise<ActionResponse> {
  let adminProfile;
  try {
    adminProfile = await requireRole(['admin_extensao']);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  const parsed = UpdateUserFullSchema.safeParse({
    userId: String(formData.get('userId') || ''),
    full_name: String(formData.get('full_name') || ''),
    email: String(formData.get('email') || ''),
    personal_email: String(formData.get('personal_email') || ''),
    masp: String(formData.get('masp') || '').trim() || undefined,
    role: String(formData.get('role') || 'participante'),
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Dados inválidos para atualização.',
    };
  }

  if (parsed.data.userId === adminProfile.id && parsed.data.role !== 'admin_extensao') {
    return {
      success: false,
      error: 'Por segurança, você não pode remover seu próprio privilégio de Coordenação de Extensão.',
    };
  }

  try {
    const adminDb = createAdminClient();
    const formattedMasp = parsed.data.masp ? formatMASP(parsed.data.masp) : null;

    await adminDb.auth.admin.updateUserById(parsed.data.userId, {
      email: parsed.data.personal_email,
      user_metadata: {
        full_name: parsed.data.full_name,
        masp: formattedMasp,
        institutional_email: parsed.data.email,
        personal_email: parsed.data.personal_email,
      },
    });

    const { error } = await (adminDb.from('profiles') as any)
      .update({
        full_name: parsed.data.full_name,
        email: parsed.data.email,
        personal_email: parsed.data.personal_email,
        masp: formattedMasp,
        role: parsed.data.role as UserRole,
        updated_at: new Date().toISOString(),
      })
      .eq('id', parsed.data.userId);

    if (error) {
      return { success: false, error: sanitizeDatabaseError(error) };
    }

    revalidatePath('/admin/usuarios');
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: sanitizeDatabaseError(err) };
  }
}

/**
 * Exclui um usuário do sistema (CRUD - Delete).
 * Exclusivo para admin_extensao, com trava contra auto-exclusão.
 */
export async function deleteUserByAdminAction(userId: string): Promise<ActionResponse> {
  let adminProfile;
  try {
    adminProfile = await requireRole(['admin_extensao']);
  } catch (err: any) {
    return { success: false, error: err.message };
  }

  const idCheck = z.string().uuid('Identificador de usuário inválido.').safeParse(userId);
  if (!idCheck.success) {
    return { success: false, error: 'Identificador de usuário inválido.' };
  }

  if (idCheck.data === adminProfile.id) {
    return {
      success: false,
      error: 'Por segurança, você não pode excluir sua própria conta de Coordenação.',
    };
  }

  try {
    const adminDb = createAdminClient();
    await (adminDb.from('profiles') as any).delete().eq('id', idCheck.data);
    const { error: authErr } = await adminDb.auth.admin.deleteUser(idCheck.data);

    if (authErr) {
      return { success: false, error: sanitizeDatabaseError(authErr) };
    }

    revalidatePath('/admin/usuarios');
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: sanitizeDatabaseError(err) };
  }
}
