'use server';

// Lógica de Segurança: Server Actions de Autenticação Segura
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';

import { type ActionResponse } from '@/types/actions';
import { formatCPF, formatMASP, isValidCPF, sanitizeDatabaseError } from '@/lib/utils';
import type { UserRole } from '@/types/database.types';

const ROLE_DEFAULT_ROUTES: Record<UserRole, string> = {
  admin_extensao: '/auditoria',
  docente: '/docente',
  monitor: '/monitor/checkin',
  participante: '/',
};

const LoginSchema = z.object({
  email: z.string().email('Por favor, insira um e-mail válido.').trim().toLowerCase(),
  password: z.string().min(6, 'A senha deve conter no mínimo 6 caracteres.'),
});

export async function loginAction(
  formData: FormData
): Promise<ActionResponse<{ redirectTo: string }>> {
  const rawEmail = formData.get('email');
  const rawPassword = formData.get('password');

  const validation = LoginSchema.safeParse({
    email: rawEmail,
    password: rawPassword,
  });

  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0]?.message || 'Credenciais inválidas.',
    };
  }

  const { email, password } = validation.data;
  const supabase = await createClient();

  let authEmail = email;
  if (email.endsWith('@uemg.br')) {
    const adminDb = createAdminClient();
    const { data: matchedProfile } = await (adminDb.from('profiles') as any)
      .select('personal_email')
      .eq('email', email)
      .maybeSingle();
    if (matchedProfile?.personal_email) {
      authEmail = matchedProfile.personal_email;
    }
  }

  const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({
    email: authEmail,
    password,
  });

  if (signInError || !authData.user) {
    console.error('[Auth Error - Login]:', signInError?.message);
    return {
      success: false,
      error: 'E-mail ou senha incorretos. Verifique suas credenciais.',
    };
  }

  const { data: profile } = await (supabase.from('profiles') as any)
    .select('role')
    .eq('id', authData.user.id)
    .maybeSingle();

  const role = (profile?.role as UserRole) || 'participante';
  const redirectTo = ROLE_DEFAULT_ROUTES[role] || '/';

  revalidatePath('/', 'layout');
  return { success: true, data: { redirectTo } };
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/login');
}

const RegisterSchema = z.object({
  institutional_email: z
    .string()
    .email('Por favor, insira um e-mail institucional válido.')
    .trim()
    .toLowerCase()
    .refine((val) => val.endsWith('@uemg.br'), {
      message: 'O e-mail institucional deve pertencer obrigatoriamente ao domínio @uemg.br.',
    }),
  personal_email: z
    .string()
    .email('Por favor, insira um e-mail pessoal válido.')
    .trim()
    .toLowerCase()
    .refine((val) => !val.endsWith('@uemg.br'), {
      message: 'Informe um e-mail pessoal (Gmail, Outlook, Hotmail, etc.) diferente do @uemg.br.',
    }),
  masp: z
    .string()
    .min(3, 'O número de MASP é obrigatório para criar uma conta.')
    .transform(formatMASP),
  full_name: z.string().min(3, 'Informe seu nome completo (mínimo 3 caracteres).').trim(),
  cpf: z
    .string()
    .transform(formatCPF)
    .refine(isValidCPF, 'CPF inválido. Verifique os dígitos informados.'),
  password: z.string().min(8, 'A senha deve conter no mínimo 8 caracteres.'),
});

/**
 * Auto-cadastro seguro de novos usuários com MASP no Portal.
 * O Supabase Auth recebe o e-mail pessoal para garantir entrega de confirmação e recuperação de senha,
 * enquanto o e-mail institucional @uemg.br e o MASP ficam persistidos em public.profiles.
 */
export async function registerAction(
  formData: FormData
): Promise<ActionResponse<{ requiresEmailConfirmation: boolean }>> {
  const validation = RegisterSchema.safeParse({
    institutional_email: formData.get('institutional_email'),
    personal_email: formData.get('personal_email'),
    masp: formData.get('masp'),
    full_name: formData.get('full_name'),
    cpf: formData.get('cpf'),
    password: formData.get('password'),
  });

  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0]?.message || 'Dados inválidos para criação de conta.',
    };
  }

  const { institutional_email, personal_email, masp, full_name, cpf, password } = validation.data;
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email: personal_email,
    password,
    options: {
      data: {
        full_name,
        cpf,
        masp,
        institutional_email,
        personal_email,
      },
    },
  });

  if (error) {
    console.error('[Auth Error - Register]:', error.message);
    return {
      success: false,
      error: sanitizeDatabaseError(error),
    };
  }

  const requiresEmailConfirmation = !data.session;
  revalidatePath('/', 'layout');
  return {
    success: true,
    data: { requiresEmailConfirmation },
  };
}

/**
 * Solicita o envio do link de recuperação de senha para o e-mail cadastrado.
 * Retorna sempre resposta neutra para evitar enumeração de contas.
 */
export async function requestPasswordResetAction(formData: FormData): Promise<ActionResponse> {
  const emailParsed = z
    .string()
    .email('Por favor, insira um e-mail válido.')
    .trim()
    .toLowerCase()
    .safeParse(formData.get('email'));

  if (!emailParsed.success) {
    return {
      success: false,
      error: emailParsed.error.issues[0]?.message || 'E-mail inválido.',
    };
  }

  const reqHeaders = await headers();
  const host = reqHeaders.get('x-forwarded-host') || reqHeaders.get('host') || 'localhost:3000';
  const proto = reqHeaders.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
  const redirectTo = `${proto}://${host}/redefinir-senha`;

  let targetEmail = emailParsed.data;
  if (targetEmail.endsWith('@uemg.br')) {
    const adminDb = createAdminClient();
    const { data: matchedProfile } = await (adminDb.from('profiles') as any)
      .select('personal_email')
      .eq('email', targetEmail)
      .maybeSingle();
    if (matchedProfile?.personal_email) {
      targetEmail = matchedProfile.personal_email;
    }
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, {
    redirectTo,
  });

  if (error) {
    console.error('[Auth Error - Reset Password]:', error.message);
  }

  return { success: true };
}

/**
 * Atualiza a senha do usuário autenticado via link de recuperação.
 */
export async function updatePasswordAction(formData: FormData): Promise<ActionResponse> {
  const parsed = z
    .object({
      password: z.string().min(8, 'A nova senha deve conter no mínimo 8 caracteres.'),
      confirmPassword: z.string(),
    })
    .refine((d) => d.password === d.confirmPassword, {
      message: 'As senhas informadas não coincidem.',
    })
    .safeParse({
      password: formData.get('password'),
      confirmPassword: formData.get('confirmPassword'),
    });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Senha inválida.',
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    console.error('[Auth Error - Update Password]:', error.message);
    return {
      success: false,
      error: 'Link de recuperação expirado ou inválido. Solicite um novo e-mail de recuperação.',
    };
  }

  revalidatePath('/', 'layout');
  return { success: true };
}
