'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, Check, Pencil, X } from 'lucide-react';
import { deactivateMandateAction, updateActiveMandateAction } from '@/app/actions/mandates';
import { MANDATE_ROLE_LABELS } from '@/lib/constants';
import { formatDisplayDate } from '@/lib/utils';
import type { Mandate, MandateRole } from '@/types/database.types';
import { StatusAlert } from '@/components/ui/StatusAlert';
import { LoadingButton } from '@/components/ui/LoadingButton';

interface ActiveMandateCardProps {
  role: MandateRole;
  mandate?: Mandate;
  emptyMessage: string;
}

export function ActiveMandateCard({ role, mandate, emptyMessage }: ActiveMandateCardProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!mandate) return;
    setStatus(null);

    const formData = new FormData(e.currentTarget);
    formData.set('mandateId', mandate.id);

    startTransition(async () => {
      const result = await updateActiveMandateAction(formData);
      if (!result.success) {
        setStatus({ type: 'error', message: result.error || 'Falha ao atualizar mandato.' });
        return;
      }
      setStatus({ type: 'success', message: 'Dados da autoridade atualizados com sucesso!' });
      setIsEditing(false);
      router.refresh();
    });
  };

  const handleDeactivate = () => {
    if (!mandate) return;
    if (!window.confirm(`Confirma o encerramento formal do mandato de ${mandate.authority_name}?`)) {
      return;
    }
    setStatus(null);
    startTransition(async () => {
      const result = await deactivateMandateAction(mandate.id);
      if (!result.success) {
        setStatus({ type: 'error', message: result.error || 'Falha ao encerrar mandato.' });
        return;
      }
      setStatus({ type: 'success', message: 'Mandato encerrado e arquivado no histórico.' });
      router.refresh();
    });
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-soft p-6 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-bold uppercase tracking-wider text-uemg-blue-700 bg-uemg-blue-50 px-2.5 py-1 rounded">
          {MANDATE_ROLE_LABELS[role]}
        </span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Titular Ativo
          </span>
          {mandate && !isEditing && (
            <button
              type="button"
              onClick={() => {
                setStatus(null);
                setIsEditing(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-uemg-blue-600"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              Editar Dados
            </button>
          )}
        </div>
      </div>

      {status && (
        <StatusAlert
          variant={status.type}
          message={status.message}
          onClose={() => setStatus(null)}
        />
      )}

      {!mandate ? (
        <p className="text-sm text-slate-500 italic">{emptyMessage}</p>
      ) : isEditing ? (
        <form onSubmit={handleSave} className="space-y-3 pt-1">
          <div>
            <label
              htmlFor={`authority_name_${role}`}
              className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1"
            >
              Nome Completo (com Titulação)
            </label>
            <input
              id={`authority_name_${role}`}
              name="authority_name"
              type="text"
              required
              defaultValue={mandate.authority_name}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`masp_${role}`}
                className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1"
              >
                MASP Institucional
              </label>
              <input
                id={`masp_${role}`}
                name="masp"
                type="text"
                required
                defaultValue={mandate.masp}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 font-mono focus:ring-2 focus:ring-uemg-blue-600 outline-none"
              />
            </div>

            <div>
              <label
                htmlFor={`start_date_${role}`}
                className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1"
              >
                Início da Vigência
              </label>
              <input
                id={`start_date_${role}`}
                name="start_date"
                type="date"
                required
                defaultValue={mandate.start_date.slice(0, 10)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`official_act_${role}`}
              className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1"
            >
              Ato Normativo de Designação
            </label>
            <input
              id={`official_act_${role}`}
              name="official_act"
              type="text"
              required
              defaultValue={mandate.official_act}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <LoadingButton
              type="submit"
              isLoading={isPending}
              loadingText="Salvando..."
              icon={<Check className="w-3.5 h-3.5" />}
              className="px-4 py-2 text-xs"
            >
              Salvar Alterações
            </LoadingButton>
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                setStatus(null);
                setIsEditing(false);
              }}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-2">
          <h3 className="text-lg font-bold text-slate-900">{mandate.authority_name}</h3>
          <p className="text-xs text-slate-600">
            <strong>MASP:</strong> {mandate.masp}
          </p>
          <p className="text-xs text-slate-600">
            <strong>Ato de Designação:</strong> {mandate.official_act}
          </p>
          <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-1">
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            Em exercício desde: {formatDisplayDate(mandate.start_date)}
          </p>
          <div className="pt-2">
            <button
              type="button"
              disabled={isPending}
              onClick={handleDeactivate}
              className="text-xs font-semibold text-red-700 hover:text-red-800 hover:underline disabled:opacity-50"
            >
              Encerrar mandato vigente
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
