import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, EyeOff, Lock, ShieldCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Política de Privacidade (LGPD) | Extensão UEMG Carangola',
  description:
    'Política de Privacidade e proteção de dados pessoais (Lei nº 13.709/2018 — LGPD) do Portal de Extensão da UEMG Unidade Carangola.',
};

export default function PrivacidadePage() {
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

          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-900">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            Conformidade LGPD • Lei nº 13.709/2018
          </span>
        </div>

        <article className="bg-white rounded-3xl border border-slate-200 shadow-soft overflow-hidden">
          <header className="bg-uemg-blue-900 text-white p-8 sm:p-10 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-uemg-gold">
              <Lock className="w-4 h-4" aria-hidden="true" />
              Privacidade desde a Concepção (Privacy-by-Design)
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Política de Privacidade
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed max-w-2xl">
              Diretrizes de coleta, tratamento, segurança e proteção de dados pessoais no Portal de Extensão da UEMG Unidade Carangola.
            </p>
          </header>

          <div className="p-8 sm:p-10 space-y-7 text-sm text-slate-700 leading-relaxed">
            <section aria-labelledby="priv-base" className="space-y-2">
              <h2 id="priv-base" className="text-lg font-bold text-uemg-blue-900">
                1. Controlador e Base Legal
              </h2>
              <p>
                O tratamento de dados pessoais realizado neste Portal atende à finalidade pública e acadêmica da <strong>Universidade do Estado de Minas Gerais (UEMG) — Unidade Acadêmica de Carangola</strong> (Núcleo de Pesquisa e Extensão — NUPEX), em estrita observância à <strong>Lei Geral de Proteção de Dados Pessoais (Lei Federal nº 13.709/2018 — LGPD)</strong>, à <strong>Lei de Acesso à Informação (Lei nº 12.527/2011)</strong>, ao <strong>Decreto Estadual nº 47.222/2017</strong> e à <strong>Lei Federal nº 14.063/2020</strong>.
              </p>
            </section>

            <section aria-labelledby="priv-dados" className="space-y-2">
              <h2 id="priv-dados" className="text-lg font-bold text-uemg-blue-900">
                2. Dados Pessoais Coletados e Finalidade
              </h2>
              <ul className="list-disc list-inside space-y-2 text-slate-700">
                <li>
                  <strong>Participantes e Ouvintes:</strong> Nome completo, endereço de e-mail e número de CPF coletados no formulário de inscrição de cada ação extensionista mediante consentimento expresso, utilizados exclusivamente para identificação na portaria do evento, controle de presença e emissão da certidão universitária com fé pública.
                </li>
                <li>
                  <strong>Docentes, Monitores e Coordenação:</strong> Nome institucional, e-mail, CPF, número do MASP, portarias de mandato e registros de auditoria (incluindo timestamp UTC e endereço IP no aceite do Termo de Responsabilidade do art. 299 do Código Penal e na homologação de ações).
                </li>
              </ul>
              <p>
                Nenhum dado pessoal coletado é utilizado para fins comerciais, publicitários ou compartilhado com terceiros estranhos às finalidades acadêmicas e de controle público da UEMG.
              </p>
            </section>

            <section aria-labelledby="priv-mascaramento" className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <h2 id="priv-mascaramento" className="text-base font-bold text-slate-900 flex items-center gap-2">
                <EyeOff className="w-4 h-4 text-uemg-blue-700" aria-hidden="true" />
                3. Mascaramento Compulsório em Consultas Públicas e Relatórios
              </h2>
              <ul className="list-disc list-inside space-y-1.5 text-xs sm:text-sm text-slate-700">
                <li>
                  <strong>Validação Pública e Credenciais:</strong> Nas páginas abertas de conferência de autenticidade (<code>/validar</code>), no QR Code da credencial virtual e nos relatórios nominais destinados ao SEI-MG, o CPF é obrigatoriamente ofuscado no formato <code>***.456.789-**</code> e o e-mail no formato <code>u***o@uemg.br</code>.
                </li>
                <li>
                  <strong>Indicadores Estatísticos (Zero PII):</strong> Relatórios gerenciais e exportações de alcance da Unidade operam exclusivamente com números consolidados, sem exposição de dados identificáveis de participantes.
                </li>
                <li>
                  <strong>Operação Offline em Auditórios:</strong> Os registros de check-in armazenados temporariamente em <code>IndexedDB</code> no aplicativo do monitor contêm apenas o identificador da inscrição, nome e CPF mascarado, sendo sincronizados de forma criptografada (HTTPS) e auditada com o servidor.
                </li>
              </ul>
            </section>

            <section aria-labelledby="priv-seguranca" className="space-y-2">
              <h2 id="priv-seguranca" className="text-lg font-bold text-uemg-blue-900">
                4. Segurança, Armazenamento e Retenção
              </h2>
              <p>
                O banco de dados aplica controle de acesso em nível de linha (<em>Row Level Security</em> — RLS), autenticação verificada no servidor (<em>Zero Trust</em>) e assinatura criptográfica assimétrica <strong>Ed25519</strong> nas credenciais de acesso. Os espelhos oficiais de aprovação submetidos pelos docentes são mantidos em bucket privado restrito à Coordenação e ao proponente. Nenhum arquivo PDF de certificado gerado é persistido em storage.
              </p>
              <p>
                Os registros de certidões emitidas permanecem preservados em caráter histórico para garantia da fé pública acadêmica e conferência permanente de autenticidade por instituições externas e órgãos de controle.
              </p>
            </section>

            <section aria-labelledby="priv-direitos" className="space-y-2">
              <h2 id="priv-direitos" className="text-lg font-bold text-uemg-blue-900">
                5. Direitos do Titular e Canal de Atendimento
              </h2>
              <p>
                Nos termos do art. 18 da LGPD, o titular pode solicitar confirmação de tratamento, retificação de dados cadastrais incorretos ou esclarecimentos sobre seus registros diretamente junto ao <strong>Núcleo de Pesquisa e Extensão (NUPEX) / Coordenação de Extensão da UEMG Unidade Carangola</strong>, na Praça dos Estudantes, 23 — Santa Emília, Carangola - MG, CEP 36800-000.
              </p>
            </section>

            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex flex-wrap gap-4">
                <Link href="/sobre" className="font-bold text-uemg-blue-700 hover:underline">
                  Sobre o Portal
                </Link>
                <Link href="/termos-de-uso" className="font-bold text-uemg-blue-700 hover:underline">
                  Termos de Uso
                </Link>
              </div>
              <span className="text-slate-500">Última atualização: Dezembro de 2026</span>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
