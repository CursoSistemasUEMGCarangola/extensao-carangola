'use client';

import { useState, useTransition, Suspense } from 'react';
import Image from "next/image";
import { Lock, Mail, ArrowRight, User, CreditCard, UserPlus, KeyRound, Info, BadgeCheck, Copy, Check } from "lucide-react";
import { loginAction, registerAction, requestPasswordResetAction } from '@/app/actions/auth';
import { useRouter, useSearchParams } from 'next/navigation';
import { StatusAlert } from '@/components/ui/StatusAlert';
import { LoadingButton } from '@/components/ui/LoadingButton';

function DeniedAccessNotice() {
  const searchParams = useSearchParams();
  const denied = searchParams.get('denied');

  if (!denied) return null;

  return (
    <StatusAlert
      variant="warning"
      message="Sessão não identificada ou expirada. Efetue login institucional para acessar esta área restrita."
    />
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [accessRequestData, setAccessRequestData] = useState<{
    requestHash: string;
    emailTemplateText: string;
  } | null>(null);
  const [copiedMessage, setCopiedMessage] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const formEl = e.currentTarget;
    const formData = new FormData(formEl);

    startTransition(async () => {
      if (mode === 'login') {
        const result = await loginAction(formData);
        if (!result.success) {
          setErrorMessage(result.error || 'Falha ao autenticar.');
        } else {
          window.location.assign(result.data?.redirectTo || '/');
        }
        return;
      }

      if (mode === 'forgot') {
        const result = await requestPasswordResetAction(formData);
        if (!result.success) {
          setErrorMessage(result.error || 'Não foi possível enviar o e-mail de recuperação.');
        } else {
          setSuccessMessage(
            'Se o e-mail informado estiver cadastrado, você receberá um link para redefinir sua senha em instantes.'
          );
          formEl.reset();
          setMode('login');
        }
        return;
      }

      const result = await registerAction(formData);
      if (!result.success) {
        setErrorMessage(result.error || 'Não foi possível enviar a solicitação de acesso.');
      } else if (result.data) {
        setAccessRequestData(result.data);
        setCopiedMessage(false);
        formEl.reset();
      }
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
            Acesso Institucional ao Portal
          </h1>
          <p className="text-xs text-slate-600">
            Docentes Proponentes, Coordenação de Extensão e Monitores.
          </p>
        </div>

        <Suspense fallback={null}>
          <DeniedAccessNotice />
        </Suspense>

        <div role="tablist" aria-label="Modo de acesso" className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => {
              setMode('login');
              setErrorMessage(null);
            }}
            className={`py-2 text-xs font-bold rounded-md transition-colors ${
              mode === 'login'
                ? 'bg-white text-uemg-blue-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => {
              setMode('register');
              setErrorMessage(null);
              setSuccessMessage(null);
              setAccessRequestData(null);
            }}
            className={`py-2 text-xs font-bold rounded-md transition-colors ${
              mode === 'register'
                ? 'bg-white text-uemg-blue-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Solicitar Acesso
          </button>
        </div>

        {successMessage && (
          <StatusAlert
            variant="success"
            message={successMessage}
            onClose={() => setSuccessMessage(null)}
          />
        )}

        {errorMessage && (
          <StatusAlert
            variant="error"
            message={errorMessage}
            onClose={() => setErrorMessage(null)}
          />
        )}

        {accessRequestData && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-3 text-xs text-amber-950">
            <div className="space-y-1">
              <p className="font-bold text-sm text-uemg-blue-900">
                Solicitação Registrada ({accessRequestData.requestHash})
              </p>
              <p className="leading-relaxed">
                Seu cadastro inicial foi salvo como <strong>desativado</strong>. Para ativar seu acesso à área administrativa restrita, copie a mensagem abaixo, cole em um novo e-mail e envie <strong>a partir do seu e-mail institucional (@uemg.br)</strong> para{' '}
                <strong className="select-all">extensao.carangola@uemg.br</strong>.
              </p>
            </div>

            <pre className="p-3 rounded-lg bg-white border border-amber-200 text-[11px] font-mono text-slate-800 whitespace-pre-wrap break-words select-all">
              {accessRequestData.emailTemplateText}
            </pre>

            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(accessRequestData.emailTemplateText);
                setCopiedMessage(true);
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-uemg-blue-700 hover:bg-uemg-blue-800 text-white font-bold text-xs transition-colors focus-visible:ring-2 focus-visible:ring-uemg-blue-600"
            >
              {copiedMessage ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  Mensagem Copiada!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  Copiar Mensagem Completa
                </>
              )}
            </button>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          {mode === 'register' ? (
            <>
              <div>
                <label htmlFor="institutional_email" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  E-mail Institucional (@uemg.br)
                </label>
                <div className="relative">
                  <input
                    id="institutional_email"
                    name="institutional_email"
                    type="email"
                    required
                    pattern="^[^@\s]+@uemg\.br$"
                    title="Informe um e-mail institucional terminado em @uemg.br"
                    placeholder="seu.nome@uemg.br"
                    className="w-full px-3 py-2.5 pl-10 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 focus:border-uemg-blue-600 outline-none"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Utilizado para acesso à área administrativa. Aceita somente o domínio <strong>@uemg.br</strong>.
                </p>
              </div>

              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <label htmlFor="personal_email" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    E-mail Pessoal (Gmail, Outlook, Hotmail, etc.)
                  </label>
                  <span
                    tabIndex={0}
                    role="note"
                    aria-label="O e-mail pessoal será utilizado para o cadastro, recuperação de conta e outras comunicações automáticas, porque a conta institucional @uemg.br não permite isso."
                    title={"O e-mail pessoal será utilizado para o cadastro,\nrecuperação de conta e outras comunicações automáticas,\nporque a conta institucional @uemg.br não permite isso."}
                    className="inline-flex items-center justify-center text-uemg-blue-700 cursor-help focus:outline-none focus-visible:ring-2 focus-visible:ring-uemg-blue-600 rounded-full"
                  >
                    <Info className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
                <div className="relative">
                  <input
                    id="personal_email"
                    name="personal_email"
                    type="email"
                    required
                    placeholder="seu.email@gmail.com"
                    className="w-full px-3 py-2.5 pl-10 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 focus:border-uemg-blue-600 outline-none"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Utilizado para confirmação do cadastro, recuperação de conta e comunicações automáticas (o domínio @uemg.br não permite recebimento automatizado).
                </p>
              </div>

              <div>
                <label htmlFor="masp" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Número de MASP (Obrigatório)
                </label>
                <div className="relative">
                  <input
                    id="masp"
                    name="masp"
                    type="text"
                    required
                    minLength={3}
                    className="w-full px-3 py-2.5 pl-10 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 focus:border-uemg-blue-600 outline-none"
                  />
                  <BadgeCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  O cadastro de novas contas é restrito a servidores com MASP ativo.
                </p>
              </div>

              <div>
                <label htmlFor="full_name" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Nome Completo
                </label>
                <div className="relative">
                  <input
                    id="full_name"
                    name="full_name"
                    type="text"
                    required
                    minLength={3}
                    placeholder="Nome completo"
                    className="w-full px-3 py-2.5 pl-10 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 focus:border-uemg-blue-600 outline-none"
                  />
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                </div>
              </div>

              <div>
                <label htmlFor="cpf" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  CPF
                </label>
                <div className="relative">
                  <input
                    id="cpf"
                    name="cpf"
                    type="text"
                    required
                    className="w-full px-3 py-2.5 pl-10 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 focus:border-uemg-blue-600 outline-none"
                  />
                  <CreditCard className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                </div>
              </div>
            </>
          ) : (
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                E-mail Institucional
              </label>
              <div className="relative">
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="seu.nome@uemg.br"
                  className="w-full px-3 py-2.5 pl-10 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 focus:border-uemg-blue-600 outline-none"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              </div>
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="password" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Senha de Acesso
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setErrorMessage(null);
                      setSuccessMessage(null);
                    }}
                    className="text-xs font-semibold text-uemg-blue-700 hover:underline focus-visible:ring-2 focus-visible:ring-uemg-blue-600 rounded"
                  >
                    Esqueci minha senha
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="••••••••"
                  className="w-full px-3 py-2.5 pl-10 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 focus:border-uemg-blue-600 outline-none"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              </div>
            </div>
          )}

          <LoadingButton
            type="submit"
            isLoading={isPending}
            loadingText={
              mode === 'login'
                ? 'Autenticando...'
                : mode === 'register'
                  ? 'Enviando Solicitação...'
                  : 'Enviando Link...'
            }
            icon={
              mode === 'login' ? (
                <ArrowRight className="w-4 h-4" />
              ) : mode === 'register' ? (
                <UserPlus className="w-4 h-4" />
              ) : (
                <KeyRound className="w-4 h-4" />
              )
            }
            className="w-full"
          >
            {mode === 'login'
              ? 'Entrar no Portal'
              : mode === 'register'
                ? 'Solicitar Acesso'
                : 'Enviar Link de Recuperação'}
          </LoadingButton>
        </form>

        <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-center text-xs text-slate-600 space-y-1">
          <p className="font-semibold text-slate-700">Controle de Acesso Institucional</p>
          <p>Para primeiro acesso ou autorização docente/monitor, procure a Coordenação de Extensão.</p>
        </div>
      </div>
    </div>
  );
}
