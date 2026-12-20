import { createAdminClient } from '@/lib/supabase/server';
import { requirePageAuth } from '@/lib/auth/rbac';
import { maskCPF } from '@/lib/utils';
import type { Profile } from '@/types/database.types';
import { UsersManagementClient, type MaskedUserRow } from './UsersManagementClient';
import { Users } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminUsuariosPage() {
  const currentProfile = await requirePageAuth(['admin_extensao']);
  const adminDb = createAdminClient();

  const { data } = await (adminDb.from('profiles') as any)
    .select('id, full_name, email, personal_email, cpf, masp, role, created_at')
    .order('created_at', { ascending: false });

  const maskedUsers: MaskedUserRow[] = ((data || []) as Profile[]).map((u) => ({
    id: u.id,
    full_name: u.full_name,
    email: u.email,
    personal_email: u.personal_email || '',
    cpf_masked: maskCPF(u.cpf),
    masp: u.masp,
    role: u.role,
    created_at: u.created_at,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-uemg-blue-50 text-uemg-blue-700 text-xs font-semibold mb-2">
          <Users className="w-3.5 h-3.5" aria-hidden="true" />
          Governança de Acesso (RBAC Zero Trust)
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-uemg-blue-900 tracking-tight">
          Cadastro e Gestão de Usuários Institucionais
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Cadastre docentes/organizadores de eventos, discentes monitores de auditório e administradores, ou gerencie permissões existentes.
        </p>
      </div>

      <UsersManagementClient currentAdminId={currentProfile.id} users={maskedUsers} />
    </div>
  );
}
