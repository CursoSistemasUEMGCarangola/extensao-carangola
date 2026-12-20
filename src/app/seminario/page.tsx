import type { Metadata } from 'next';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  PAEX_MANDATORY_CITATION,
  SEMINARIO_PWA_URL,
  SEMINARIO_REPO_URL,
} from '@/lib/constants';
import { SeminarioPosterControls } from './SeminarioPosterControls';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Code2,
  Download,
  ExternalLink,
  QrCode,
  Share2,
  Smartphone,
  Sparkles,
  WifiOff,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Seminário de Pesquisa e Extensão (PWA) | UEMG Carangola',
  description:
    'Acesso oficial, QR Code para murais físicos e guia de instalação offline-first do aplicativo PWA do Seminário de Pesquisa e Extensão da UEMG Unidade Carangola.',
  openGraph: {
    title: 'Seminário de Pesquisa e Extensão — Cronograma PWA | UEMG Carangola',
    description:
      'Consulte salas, horários e apresentações do Seminário de Pesquisa e Extensão da UEMG Carangola mesmo sem conexão de internet.',
    images: [
      {
        url: '/assets/images/fachada-diurna.jpg',
        width: 1200,
        height: 630,
        alt: 'Fachada Diurna da UEMG Unidade Carangola',
      },
    ],
    type: 'website',
  },
};

export default function SeminarioPwaPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Navegação de retorno (oculta na impressão do cartaz de mural) */}
        <div className="flex items-center justify-between gap-4 no-print">
          <Link
            href="/eventos"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-uemg-blue-700 hover:underline focus-visible:ring-2 focus-visible:ring-uemg-blue-600 rounded px-1"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Voltar à Vitrine de Divulgação Científica
          </Link>

          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-uemg-blue-900 text-uemg-gold">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Apoio Institucional: {PAEX_MANDATORY_CITATION}
          </span>
        </div>

        {/* Cartão Principal / Cartaz Imprimível A4 para Murais do Campus */}
        <section
          aria-labelledby="seminario-pwa-heading"
          className="bg-white rounded-3xl border border-slate-200 shadow-elevation overflow-hidden print:shadow-none print:border-2 print:border-slate-900"
        >
          <div className="bg-uemg-blue-900 text-white p-8 sm:p-10 print:bg-white print:text-slate-950 print:border-b-2 print:border-slate-900">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-uemg-gold print:bg-slate-100 print:text-slate-900 text-xs font-bold uppercase tracking-wider">
                <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                Aplicativo Web Progressivo • Offline-First
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 print:bg-slate-100 print:text-slate-800 text-xs font-bold">
                UEMG Unidade Carangola • NUPEX
              </span>
            </div>

            <h1
              id="seminario-pwa-heading"
              className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight"
            >
              Seminário de Pesquisa e Extensão — Cronograma Interativo (PWA)
            </h1>
            <p className="text-sm sm:text-base text-slate-200 print:text-slate-700 mt-3 max-w-3xl leading-relaxed">
              Acesse a programação completa de comunicações orais, rodas de conversa, salas, horários e resumos do Seminário diretamente no seu smartphone, com funcionamento garantido mesmo em auditórios sem sinal Wi-Fi ou 4G.
            </p>
          </div>

          <div className="p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Coluna Esquerda: Chamada para Ação e Destaques */}
            <div className="lg:col-span-7 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 text-uemg-blue-800 font-bold text-sm">
                    <Calendar className="w-4 h-4" aria-hidden="true" />
                    Programação em Tempo Real
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Filtro rápido por curso, eixo temático, data, turno, sala e autores dos trabalhos de Pesquisa e Extensão.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 text-uemg-blue-800 font-bold text-sm">
                    <WifiOff className="w-4 h-4" aria-hidden="true" />
                    Consulta 100% Offline
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Após o primeiro acesso, o Service Worker mantém todo o cronograma salvo localmente no aparelho, sem consumir franquia de dados.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-uemg-blue-50/70 border border-uemg-blue-200 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-uemg-blue-900">
                  Endereço Oficial de Acesso Direto (HTTPS)
                </p>
                <p className="font-mono text-sm sm:text-base font-bold text-uemg-blue-950 break-all">
                  {SEMINARIO_PWA_URL}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 no-print">
                <a
                  href={SEMINARIO_PWA_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-uemg-gold hover:bg-yellow-400 text-slate-950 font-extrabold text-sm shadow-md transition-colors focus-visible:ring-2 focus-visible:ring-uemg-blue-700"
                >
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                  Abrir Aplicativo do Seminário Agora
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>

                <a
                  href={SEMINARIO_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-semibold text-xs transition-colors focus-visible:ring-2 focus-visible:ring-uemg-blue-700"
                >
                  <Code2 className="w-4 h-4 text-uemg-blue-700" aria-hidden="true" />
                  Repositório Público Institucional
                </a>
              </div>

              <SeminarioPosterControls pwaUrl={SEMINARIO_PWA_URL} />
            </div>

            {/* Coluna Direita: Bloco QR Code Oficial para Leitura e Impressão em Murais */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 sm:p-8 rounded-2xl bg-slate-50 border-2 border-dashed border-uemg-blue-300 text-center space-y-4">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-uemg-blue-900">
                <QrCode className="w-4 h-4" aria-hidden="true" />
                Aponte a Câmera do Celular
              </div>

              <div
                className="p-4 bg-white rounded-2xl shadow-sm border border-slate-200"
                role="img"
                aria-label={`QR Code de acesso direto ao aplicativo PWA do Seminário em ${SEMINARIO_PWA_URL}`}
              >
                <QRCodeSVG
                  value={SEMINARIO_PWA_URL}
                  size={210}
                  level="H"
                  includeMargin={false}
                />
              </div>

              <div className="space-y-1 max-w-xs">
                <p className="text-sm font-bold text-slate-900">
                  Acesso Rápido nos Murais do Campus
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Escaneie este código nas portarias, corredores e salas da UEMG Carangola para carregar a programação no celular.
                </p>
              </div>

              <p className="text-[11px] font-semibold text-slate-500 pt-1 border-t border-slate-200 w-full">
                Ação apoiada pelo programa <strong>{PAEX_MANDATORY_CITATION}</strong>
              </p>
            </div>
          </div>
        </section>

        {/* Instruções Curtas de Instalação ("Adicionar à Tela de Início") */}
        <section aria-labelledby="instalacao-pwa-heading" className="space-y-6">
          <div className="border-b border-slate-200 pb-3">
            <h2 id="instalacao-pwa-heading" className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Como Instalar na Tela de Início do Celular (Modo Offline)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Não é necessário acessar lojas de aplicativos nem ocupar memória com instaladores pesados. Siga 3 passos simples:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Guia Android */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Android (Google Chrome / Edge)
                </span>
              </div>

              <ol className="space-y-3 text-xs sm:text-sm text-slate-700 list-decimal list-inside leading-relaxed">
                <li>
                  Abra <strong className="font-mono text-slate-900">{SEMINARIO_PWA_URL}</strong> no navegador Chrome.
                </li>
                <li>
                  Toque no menu de <strong>três pontos (⋮)</strong> no canto superior direito ou no banner inferior <strong>&ldquo;Instalar aplicativo&rdquo;</strong>.
                </li>
                <li>
                  Selecione <strong>&ldquo;Adicionar à tela inicial&rdquo;</strong> / <strong>&ldquo;Instalar aplicativo&rdquo;</strong> e confirme. O ícone ficará disponível offline!
                </li>
              </ol>
            </div>

            {/* Guia iOS */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-uemg-blue-50 text-uemg-blue-900 border border-uemg-blue-200 text-xs font-bold">
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  iPhone / iPad (Safari iOS)
                </span>
              </div>

              <ol className="space-y-3 text-xs sm:text-sm text-slate-700 list-decimal list-inside leading-relaxed">
                <li>
                  Abra <strong className="font-mono text-slate-900">{SEMINARIO_PWA_URL}</strong> usando o navegador <strong>Safari</strong>.
                </li>
                <li>
                  Toque no botão <strong>Compartilhar</strong> (ícone de quadrado com seta para cima na barra inferior).
                </li>
                <li>
                  Role as opções, toque em <strong>&ldquo;Adicionar à Tela de Início&rdquo;</strong> e confirme em <strong>&ldquo;Adicionar&rdquo;</strong>.
                </li>
              </ol>
            </div>
          </div>

          {/* Nota Arquitetural de Governança (Acoplamento Zero & Custo Zero) */}
          <div className="bg-slate-900 text-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 no-print">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs leading-relaxed space-y-1">
                <p className="font-bold text-white text-sm">
                  Arquitetura Independente de Custo Zero e Acoplamento Zero
                </p>
                <p className="text-slate-300">
                  O PWA do Seminário opera de forma autônoma e estática para máxima velocidade nos dias de evento, enquanto a inscrição em ações extensionistas e a emissão de certidões com chancela eletrônica SEI-MG permanecem protegidas neste Portal de Extensão.
                </p>
              </div>
            </div>
            <Link
              href="/validar"
              className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-uemg-gold"
            >
              Validar Certidões Emitidas
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
