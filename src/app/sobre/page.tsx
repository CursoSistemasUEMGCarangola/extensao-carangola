import type { Metadata } from 'next';
import Link from 'next/link';
import { getSeminarioEdition, PAEX_MANDATORY_CITATION, SEMINARIO_PWA_URL } from '@/lib/constants';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Cpu,
  FileCheck2,
  Globe,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Sobre o Portal | Extensão UEMG Unidade Carangola',
  description:
    'Conheça os objetivos, a arquitetura de custo zero, a acessibilidade e a governança do Portal de Extensão e Divulgação Científica da UEMG Unidade Carangola.',
};

export default function SobrePage() {
  const edition = getSeminarioEdition();
  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-uemg-blue-700 hover:underline rounded px-1 focus-visible:ring-2 focus-visible:ring-uemg-blue-600"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Voltar à Página Inicial
          </Link>

          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-uemg-blue-900 text-uemg-gold">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Apoio: {PAEX_MANDATORY_CITATION}
          </span>
        </div>

        <article className="bg-white rounded-3xl border border-slate-200 shadow-soft overflow-hidden">
          <header className="bg-uemg-blue-900 text-white p-8 sm:p-10 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-uemg-gold">
              <Building2 className="w-4 h-4" aria-hidden="true" />
              UEMG Unidade Carangola • NUPEX
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Sobre o Portal de Extensão e Divulgação Científica
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed max-w-2xl">
              Plataforma institucional de custo financeiro zero concebida para conectar a produção acadêmica, científica e extensionista da UEMG Carangola à comunidade regional com transparência e fé pública.
            </p>
          </header>

          <div className="p-8 sm:p-10 space-y-8 text-sm text-slate-700 leading-relaxed">
            <section aria-labelledby="sobre-missao" className="space-y-2">
              <h2 id="sobre-missao" className="text-lg font-bold text-uemg-blue-900">
                1. Missão e Propósito Institucional
              </h2>
              <p>
                O Portal de Extensão da Universidade do Estado de Minas Gerais — Unidade Acadêmica de Carangola substitui fluxos manuais e o armazenamento disperso de arquivos estáticos por uma esteira digital única, acessível e auditável. O sistema integra a divulgação pública de ações extensionistas, a popularização científica em linguagem cidadã, as inscrições gratuitas, o credenciamento presencial em auditórios e a expedição sob demanda de certidões de ouvintes.
              </p>
              <p>
                A plataforma articula iniciativas de <strong>Extensão Universitária</strong>, <strong>Pesquisa</strong>, <strong>Apoio ao Estudante e Inclusão (NAE)</strong>, <strong>Inovação Tecnológica (NIT)</strong>, <strong>Internacionalização (AICI)</strong> e <strong>Periódicos Científicos</strong>, contando com apoio institucional às ações de divulgação científica por meio do programa <strong>{PAEX_MANDATORY_CITATION}</strong>.
              </p>
            </section>

            <section aria-labelledby="sobre-pilares" className="space-y-4">
              <h2 id="sobre-pilares" className="text-lg font-bold text-uemg-blue-900">
                2. Pilares Tecnológicos e de Governança
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <Cpu className="w-4 h-4 text-uemg-blue-700" aria-hidden="true" />
                    Custo Zero & Zero-Storage de PDFs
                  </div>
                  <p className="text-xs text-slate-600">
                    Nenhum arquivo PDF de certificado gerado é armazenado em servidores. As certidões são renderizadas dinamicamente no navegador do participante em formato A4 vetorial.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <FileCheck2 className="w-4 h-4 text-uemg-blue-700" aria-hidden="true" />
                    Lastro Corporativo & Chancela SEI-MG
                  </div>
                  <p className="text-xs text-slate-600">
                    Toda ação depende de registro prévio homologado nos sistemas oficiais da UEMG (SIGA, SUAP ou SIGAA) e utiliza chancela tipográfica eletrônica com hash SHA-256 (Dec. Est. nº 47.222/2017 e Lei nº 14.063/2020).
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <Smartphone className="w-4 h-4 text-uemg-blue-700" aria-hidden="true" />
                    Credenciamento Offline (Ed25519 + CRDT)
                  </div>
                  <p className="text-xs text-slate-600">
                    Credenciais digitais assinadas criptograficamente permitem conferência de presença por QR Code nos auditórios mesmo sem sinal de internet, com sincronização monotônica em IndexedDB.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <Globe className="w-4 h-4 text-uemg-blue-700" aria-hidden="true" />
                    Acessibilidade Universal (WCAG 2.1 AA / eMAG)
                  </div>
                  <p className="text-xs text-slate-600">
                    Navegação integral por teclado, atalho de salto para o conteúdo principal, alto contraste e semântica compatível com leitores de tela.
                  </p>
                </div>
              </div>
            </section>

            <section aria-labelledby="sobre-seminario" className="space-y-2">
              <h2 id="sobre-seminario" className="text-lg font-bold text-uemg-blue-900">
                3. Integração Desacoplada com o Seminário de Pesquisa e Extensão
              </h2>
              <p>
                Para garantir máxima disponibilidade durante o {edition}º Seminário de Pesquisa e Extensão (Seminário P&amp;E) da Unidade Carangola, este Portal mantém integração desacoplada (via link HTTPS e QR Code em{' '}
                <Link href="/seminario" className="font-semibold text-uemg-blue-700 underline">
                  /seminario
                </Link>
                ) com o aplicativo oficial <em>offline-first</em> do evento em{' '}
                <a
                  href={SEMINARIO_PWA_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-uemg-blue-700 underline break-all"
                >
                  {SEMINARIO_PWA_URL}
                </a>
                .
              </p>
            </section>

            <section aria-labelledby="sobre-competencia" className="p-5 rounded-xl bg-uemg-blue-50 border border-uemg-blue-200 space-y-2">
              <h2 id="sobre-competencia" className="text-sm font-bold text-uemg-blue-950 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-uemg-blue-700" aria-hidden="true" />
                Limites de Competência Administrativa
              </h2>
              <p className="text-xs text-uemg-blue-900 leading-relaxed">
                Este portal expede certidões exclusivamente para participantes e ouvintes de ações homologadas pela Unidade Carangola após o encerramento oficial pela Organização do Evento. A certificação formal de bolsistas e coordenadores de programas com fomento central (como PAEx/PROEX) permanece competência privativa da Pró-Reitoria de Extensão (PROEX/Reitoria).
              </p>
            </section>

            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex flex-wrap gap-4">
                <Link href="/privacidade" className="font-bold text-uemg-blue-700 hover:underline">
                  Política de Privacidade
                </Link>
                <Link href="/termos-de-uso" className="font-bold text-uemg-blue-700 hover:underline">
                  Termos de Uso
                </Link>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href="/eventos"
                  className="inline-flex items-center gap-1.5 font-bold text-slate-700 hover:text-uemg-blue-700"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  Vitrine de Ações
                </Link>
                <Link
                  href="/validar"
                  className="inline-flex items-center gap-1.5 font-bold text-slate-700 hover:text-uemg-blue-700"
                >
                  <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                  Validar Certidão
                </Link>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
