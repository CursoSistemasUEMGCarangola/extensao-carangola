'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  createUserByAdminAction,
  deleteUserByAdminAction,
  updateUserByAdminAction,
  updateUserRoleAction,
} from '@/app/actions/users';
import { USER_ROLE_LABELS } from '@/lib/constants';
import { formatCPF, formatDisplayDate } from '@/lib/utils';
import type { UserRole } from '@/types/database.types';
import { StatusAlert } from '@/components/ui/StatusAlert';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { Pencil, Search, Shield, Trash2, UserPlus, Users } from 'lucide-react';

export interface MaskedUserRow {
  id: string;
  full_name: string;
  email: string;
  personal_email: string;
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
  { value: 'apoio_extensao', label: 'Apoio à Extensão (NUPEX)' },
  { value: 'monitor', label: 'Discente Monitor de Auditório (Check-in)' },
  { value: 'admin_extensao', label: 'Coordenação de Extensão (Administrador)' },
  { value: 'participante', label: 'Participante / Ouvinte' },
  { value: 'desativado', label: 'Desativado (Aguardando Ativação)' },
];

export function UsersManagementClient({
  currentAdminId,
  users,
}: UsersManagementClientProps) {
  const router = useRouter();
  const [isCreating, startCreateTransition] = useTransition();
  const [isUpdating, startUpdateTransition] = useTransition();
  const [editingUser, setEditingUser] = useState<MaskedUserRow | null>(null);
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
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
            >
              E-mail Institucional (@uemg.br)
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              pattern="^[^@\s]+@uemg\.br$"
              title="Informe um e-mail institucional terminado em @uemg.br"
              placeholder="nome.sobrenome@uemg.br"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Único e-mail utilizado para fazer login na área administrativa.
            </p>
          </div>

          <div>
            <label
              htmlFor="personal_email"
              className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
            >
              E-mail Pessoal (Gmail, Outlook, Hotmail, etc.)
            </label>
            <input
              id="personal_email"
              name="personal_email"
              type="email"
              required
              placeholder="nome@gmail.com"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Utilizado para comunicações, recuperação de senha e mensagens automáticas do Portal.
            </p>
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
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 font-mono focus:ring-2 focus:ring-uemg-blue-600 outline-none"
            />
          </div>

          <div>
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

                  <div className="flex items-center gap-2 flex-wrap">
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

                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => setEditingUser(u)}
                      aria-label={`Editar ${u.full_name}`}
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      Editar
                    </button>

                    {!isSelf && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => {
                          if (!window.confirm(`Excluir permanentemente o usuário ${u.full_name}?`)) return;
                          setStatus(null);
                          startUpdateTransition(async () => {
                            const res = await deleteUserByAdminAction(u.id);
                            if (!res.success) {
                              setStatus({ type: 'error', message: res.error || 'Erro ao excluir usuário.' });
                            } else {
                              setStatus({ type: 'success', message: `Usuário ${u.full_name} excluído.` });
                              router.refresh();
                            }
                          });
                        }}
                        aria-label={`Excluir ${u.full_name}`}
                        className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Excluir
                      </button>
                    )}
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

      {/* Modal de Edição Completa de Usuário (CRUD - Update) */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setStatus(null);
              const formData = new FormData(e.currentTarget);
              formData.set('userId', editingUser.id);
              startUpdateTransition(async () => {
                const res = await updateUserByAdminAction(formData);
                if (!res.success) {
                  setStatus({ type: 'error', message: res.error || 'Erro ao atualizar usuário.' });
                } else {
                  setStatus({ type: 'success', message: 'Dados do usuário atualizados com sucesso!' });
                  setEditingUser(null);
                  router.refresh();
                }
              });
            }}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900">Editar Cadastro de Usuário</h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-slate-600 font-bold px-2"
                aria-label="Fechar janela"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Nome Completo</label>
                <input
                  name="full_name"
                  type="text"
                  required
                  defaultValue={editingUser.full_name}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-uemg-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">E-mail Institucional (@uemg.br)</label>
                <input
                  name="email"
                  type="email"
                  required
                  defaultValue={editingUser.email}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-uemg-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">E-mail Pessoal</label>
                <input
                  name="personal_email"
                  type="email"
                  required
                  defaultValue={editingUser.personal_email}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-uemg-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">MASP</label>
                  <input
                    name="masp"
                    type="text"
                    defaultValue={editingUser.masp || ''}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 outline-none focus:ring-2 focus:ring-uemg-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Perfil</label>
                  <select
                    name="role"
                    defaultValue={editingUser.role}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white outline-none focus:ring-2 focus:ring-uemg-blue-600"
                  >
                    {(Object.keys(USER_ROLE_LABELS) as UserRole[]).map((role) => (
                      <option key={role} value={role}>
                        {USER_ROLE_LABELS[role]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
              >
                Cancelar
              </button>
              <LoadingButton type="submit" isLoading={isUpdating} loadingText="Salvando..." className="text-xs">
                Salvar Alterações
              </LoadingButton>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
