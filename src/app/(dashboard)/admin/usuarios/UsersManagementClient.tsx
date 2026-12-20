'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createUserByAdminAction, updateUserRoleAction } from '@/app/actions/users';
import { USER_ROLE_LABELS } from '@/lib/constants';
import { formatCPF, formatDisplayDate } from '@/lib/utils';
import type { UserRole } from '@/types/database.types';
import { StatusAlert } from '@/components/ui/StatusAlert';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { Search, Shield, UserPlus, Users } from 'lucide-react';

export interface MaskedUserRow {
  id: string;
  full_name: string;
  email: string;
  cpf_masked: string;
  masp: string | null;
  role: UserRole;
  created_at: string;
}

interface UsersManagementClientProps {
  currentAdminId: string;
  users: MaskedUserRow[];
}

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'docente', label: 'Professor / Docente / Organizador de Evento' },
  { value: 'monitor', label: 'Discente Monitor de Auditório (Check-in)' },
  { value: 'admin_extensao', label: 'Coordenação de Extensão (Administrador)' },
  { value: 'participante', label: 'Participante / Ouvinte' },
];

export function UsersManagementClient({
  currentAdminId,
  users,
}: UsersManagementClientProps) {
  const router = useRouter();
  const [isCreating, startCreateTransition] = useTransition();
  const [isUpdating, startUpdateTransition] = useTransition();
  const [cpfValue, setCpfValue] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('todos');
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(
    null
  );

  const handleCreateUser = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);
    const form = e.currentTarget;
    const formData = new FormData(form);
    formData.set('cpf', cpfValue);

    startCreateTransition(async () => {
      const res = await createUserByAdminAction(formData);
      if (!res.success) {
        setStatus({
          type: 'error',
          message: res.error || 'Não foi possível cadastrar o usuário.',
        });
        return;
      }

      setStatus({
        type: 'success',
        message: 'Usuário cadastrado e perfil ativado com sucesso!',
      });
      form.reset();
      setCpfValue('');
      router.refresh();
    });
  };

  const handleRoleChange = (userId: string, nextRole: UserRole) => {
    setStatus(null);
    const formData = new FormData();
    formData.set('userId', userId);
    formData.set('role', nextRole);

    startUpdateTransition(async () => {
      const res = await updateUserRoleAction(formData);
      if (!res.success) {
        setStatus({
          type: 'error',
          message: res.error || 'Falha ao atualizar perfil.',
        });
        return;
      }
      setStatus({
        type: 'success',
        message: 'Papel institucional atualizado com sucesso!',
      });
      router.refresh();
    });
  };

  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'todos' && u.role !== roleFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const hay = `${u.full_name} ${u.email} ${u.masp || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-8">
      {status && (
        <StatusAlert
          variant={status.type}
          message={status.message}
          onClose={() => setStatus(null)}
        />
      )}

      {/* Formulário de Cadastro de Novo Usuário */}
      <section
        aria-labelledby="cadastro-usuario-heading"
        className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center gap-2 border-b border-slate-200 pb-4">
          <UserPlus className="w-5 h-5 text-uemg-blue-700" aria-hidden="true" />
          <div>
            <h2 id="cadastro-usuario-heading" className="text-lg font-bold text-slate-900">
              Cadastrar Docente, Organizador, Monitor ou Administrador
            </h2>
            <p className="text-xs text-slate-500">
              Cria a conta de acesso imediato no portal e atribui o perfil institucional correspondente.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2">
            <label
              htmlFor="full_name"
              className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
            >
              Nome Completo
            </label>
            <input
              id="full_name"
              name="full_name"
              type="text"
              required
              placeholder="Ex: Prof. Dr. João da Silva / Maria Oliveira"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
            >
              E-mail Institucional / Acesso
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              placeholder="nome.sobrenome@uemg.br"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="cpf"
              className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
            >
              CPF
            </label>
            <input
              id="cpf"
              name="cpf"
              type="text"
              required
              inputMode="numeric"
              maxLength={14}
              value={cpfValue}
              onChange={(e) => setCpfValue(formatCPF(e.target.value))}
              placeholder="000.000.000-00"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 font-mono focus:ring-2 focus:ring-uemg-blue-600 outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="role"
              className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
            >
              Papel / Perfil Institucional
            </label>
            <select
              id="role"
              name="role"
              defaultValue="docente"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:ring-2 focus:ring-uemg-blue-600 outline-none"
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="masp"
              className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
            >
              MASP (Opcional — Docentes / Servidores)
            </label>
            <input
              id="masp"
              name="masp"
              type="text"
              placeholder="Ex: 1.234.567-8"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 font-mono focus:ring-2 focus:ring-uemg-blue-600 outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
            >
              Senha Inicial (Mínimo 8 caracteres)
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              placeholder="Defina uma senha temporária segura"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
            />
          </div>

          <div className="sm:col-span-2 pt-1">
            <LoadingButton
              type="submit"
              isLoading={isCreating}
              loadingText="Cadastrando Usuário..."
              icon={<UserPlus className="w-4 h-4" />}
            >
              Cadastrar Usuário e Atribuir Perfil
            </LoadingButton>
          </div>
        </form>
      </section>

      {/* Listagem e Gestão de Papéis Existentes */}
      <section
        aria-labelledby="lista-usuarios-heading"
        className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden"
      >
        <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-uemg-blue-700" aria-hidden="true" />
            <h2 id="lista-usuarios-heading" className="text-lg font-bold text-slate-900">
              Usuários Cadastrados ({filteredUsers.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Buscar usuário por nome, e-mail ou MASP"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar nome, e-mail ou MASP..."
                className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
              />
            </div>

            <select
              aria-label="Filtrar usuários por papel"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white focus:ring-2 focus:ring-uemg-blue-600 outline-none"
            >
              <option value="todos">Todos os papéis</option>
              {(Object.keys(USER_ROLE_LABELS) as UserRole[]).map((role) => (
                <option key={role} value={role}>
                  {USER_ROLE_LABELS[role]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredUsers.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {filteredUsers.map((u) => {
              const isSelf = u.id === currentAdminId;
              return (
                <div
                  key={u.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-slate-900">{u.full_name}</span>
                      {isSelf && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-uemg-blue-100 text-uemg-blue-900">
                          <Shield className="w-3 h-3" aria-hidden="true" />
                          Você
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">
                      {u.email} • CPF: <span className="font-mono">{u.cpf_masked}</span>
                      {u.masp ? ` • MASP: ${u.masp}` : ''}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Cadastrado em: {formatDisplayDate(u.created_at)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label htmlFor={`role_${u.id}`} className="sr-only">
                      Papel de {u.full_name}
                    </label>
                    <select
                      id={`role_${u.id}`}
                      value={u.role}
                      disabled={isUpdating || isSelf}
                      onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900 bg-white disabled:bg-slate-100 disabled:text-slate-500 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
                    >
                      {(Object.keys(USER_ROLE_LABELS) as UserRole[]).map((role) => (
                        <option key={role} value={role}>
                          {USER_ROLE_LABELS[role]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-10 text-center text-xs text-slate-500">
            Nenhum usuário encontrado para o filtro selecionado.
          </div>
        )}
      </section>
    </div>
  );
}
