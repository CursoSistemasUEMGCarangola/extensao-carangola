'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { concludeEventAction } from '@/app/actions/events';
import { Award, CheckCircle2 } from 'lucide-react';
import { LoadingButton } from '@/components/ui/LoadingButton';

interface ConcludeEventButtonProps {
  eventId: string;
  eventTitle: string;
}

export function ConcludeEventButton({ eventId, eventTitle }: ConcludeEventButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConfirm = () => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await concludeEventAction(eventId);
      if (!res.success) {
        setErrorMsg(res.error || 'Falha ao encerrar o evento.');
        setConfirming(false);
        return;
      }
      setConfirming(false);
      router.refresh();
    });
  };

  return (
    <div className="space-y-2">
      {errorMsg && (
        <p role="alert" className="text-xs text-red-700 font-semibold">
          {errorMsg}
        </p>
      )}

      {!confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs shadow-sm transition-colors focus-visible:ring-2 focus-visible:ring-emerald-600"
        >
          <Award className="w-3.5 h-3.5" aria-hidden="true" />
          Encerrar Evento e Liberar Certificados
        </button>
      ) : (
        <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
          <span className="text-xs text-emerald-950 font-medium">
            Confirmar encerramento de <strong>&ldquo;{eventTitle}&rdquo;</strong> e liberação dos certificados?
          </span>
          <div className="flex items-center gap-2">
            <LoadingButton
              type="button"
              isLoading={isPending}
              loadingText="Encerrando..."
              onClick={handleConfirm}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
              Confirmar
            </LoadingButton>
            <button
              type="button"
              disabled={isPending}
              onClick={() => setConfirming(false)}
              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
