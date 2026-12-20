'use client';

import { useState, useTransition } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { KeyRound, Lock } from 'lucide-react';
import { updatePasswordAction } from '@/app/actions/auth';
import { StatusAlert } from '@/components/ui/StatusAlert';
import { LoadingButton } from '@/components/ui/LoadingButton';

export default function RedefinirSenhaPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updatePasswordAction(formData);
      if (!res.success) {
        setStatus({ type: 'error', message: res.error || 'Não foi possível redefinir a senha.' });
        return;
      }
      setStatus({
        type: 'success',
        message: 'Senha redefinida com sucesso! Redirecionando para o acesso institucional...',
      });
      setTimeout(() => {
        router.push('/login');
        router.refresh();
      }, 1500);
    });
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white rounded-xl border border-slate-200 shadow-elevation p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <Image
              src="/assets/logos/extensao-logo.png"
              alt="Logo Extensão UEMG"
              width={140}
              height={45}
              priority
              className="h-12 w-auto object-contain"
            />
          </div>
          <h1 className="text-xl font-bold text-uemg-blue-900">
            Redefinição de Senha
          </h1>
          <p className="text-xs text-slate-600">
            Escolha uma nova senha com no mínimo 8 caracteres para acessar o Portal de Extensão.
          </p>
        </div>

        {status && (
          <StatusAlert variant={status.type} message={status.message} onClose={() => setStatus(null)} />
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
            >
              Nova Senha
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Mínimo 8 caracteres"
                className="w-full px-3 py-2.5 pl-10 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
            >
              Confirmar Nova Senha
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Repita a nova senha"
                className="w-full px-3 py-2.5 pl-10 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>
          </div>

          <LoadingButton
            type="submit"
            isLoading={isPending}
            loadingText="Salvando Nova Senha..."
            icon={<KeyRound className="w-4 h-4" />}
            className="w-full"
          >
            Salvar Nova Senha
          </LoadingButton>
        </form>

        <div className="text-center">
          <Link href="/login" className="text-xs font-semibold text-uemg-blue-700 hover:underline">
            Voltar para o Acesso Institucional
          </Link>
        </div>
      </div>
    </div>
  );
}
