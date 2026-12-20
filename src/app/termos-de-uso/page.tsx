import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, FileText, Scale } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Termos de Uso | Extensão UEMG Unidade Carangola',
  description:
    'Termos de Uso, responsabilidades administrativas e regras de certificação do Portal de Extensão da UEMG Unidade Carangola.',
};

export default function TermosDeUsoPage() {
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

          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-uemg-blue-50 text-uemg-blue-900 border border-uemg-blue-200">
            <Scale className="w-3.5 h-3.5" aria-hidden="true" />
            Normas Institucionais UEMG Carangola
          </span>
        </div>

        <article className="bg-white rounded-3xl border border-slate-200 shadow-soft overflow-hidden">
          <header className="bg-uemg-blue-900 text-white p-8 sm:p-10 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-uemg-gold">
              <FileText className="w-4 h-4" aria-hidden="true" />
              Regras de Utilização e Responsabilidade
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Termos de Uso
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed max-w-2xl">
              Condições gerais de acesso e uso do Portal de Extensão Universitária da UEMG Unidade Carangola por participantes, docentes, monitores e gestores.
            </p>
          </header>

          <div className="p-8 sm:p-10 space-y-7 text-sm text-slate-700 leading-relaxed">
            <section aria-labelledby="termos-objeto" className="space-y-2">
              <h2 id="termos-objeto" className="text-lg font-bold text-uemg-blue-900">
                1. Objeto e Aceitação
              </h2>
              <p>
                Ao acessar a vitrine pública, inscrever-se em ações extensionistas, validar certidões ou autenticar-se nas áreas restritas deste Portal, o usuário concorda integralmente com estes Termos de Uso, com a{' '}
                <Link href="/privacidade" className="font-semibold text-uemg-blue-700 underline">
                  Política de Privacidade
                </Link>{' '}
                e com os regulamentos acadêmicos da Universidade do Estado de Minas Gerais (UEMG).
              </p>
            </section>

            <section aria-labelledby="termos-participantes" className="space-y-2">
              <h2 id="termos-participantes" className="text-lg font-bold text-uemg-blue-900">
                2. Inscrição, Credenciamento e Liberação de Certificados
              </h2>
              <ul className="list-disc list-inside space-y-2">
                <li>
                  <strong>Veracidade dos Dados:</strong> O participante é responsável pela exatidão de seu nome completo, e-mail e CPF informados na inscrição, dados sobre os quais será emitida a eventual certidão.
                </li>
                <li>
                  <strong>Credencial Pessoal:</strong> O QR Code da credencial virtual é individual, intransferível e assinado criptograficamente (<code>Ed25519</code>), devendo ser apresentado na portaria do evento para registro de frequência.
                </li>
                <li>
                  <strong>Condição para Emissão do Certificado:</strong> O registro de presença na entrada confirma o comparecimento inicial, mas a emissão da certidão oficial fica disponível <strong>somente após o encerramento e a homologação final do evento pela Organização do Evento</strong>.
                </li>
                <li>
                  <strong>Revogação Administrativa:</strong> Certidões emitidas com erro material, inconsistência cadastral ou fraude constatada poderão ser revogadas motivadamente pela Coordenação de Extensão, exibindo tarja pública de ineficácia na consulta <code>/validar</code>.
                </li>
              </ul>
            </section>

            <section aria-labelledby="termos-organizacao" className="space-y-2">
              <h2 id="termos-organizacao" className="text-lg font-bold text-uemg-blue-900">
                3. Responsabilidades da Organização do Evento, Docentes e Monitores
              </h2>
              <ul className="list-disc list-inside space-y-2">
                <li>
                  <strong>Registro Corporativo Prévio:</strong> Nenhuma ação pode receber inscrições ou certificar participantes sem cadastro prévio aprovado em sistema oficial da UEMG (SIGA, SUAP, SIGAA ou equivalente), comprovado por espelho PDF auditado pelo NUPEX.
                </li>
                <li>
                  <strong>Falsidade Ideológica (Art. 299 do Código Penal):</strong> O proponente responde administrativa, civil e penalmente pela veracidade do espelho e dos dados declarados no ato de submissão da proposta.
                </li>
                <li>
                  <strong>Encerramento Responsável:</strong> Cabe à Organização do Evento encerrar a ação no sistema apenas após sua efetiva conclusão, liberando assim a expedição de certificados aos participantes presentes.
                </li>
                <li>
                  <strong>Uso da Conta Institucional:</strong> As credenciais de acesso restrito de docentes, monitores e coordenadores são pessoais e intransferíveis, sendo vedado o compartilhamento de senhas ou tentativas de contornar travas de permissão.
                </li>
              </ul>
            </section>

            <section aria-labelledby="termos-competencia" className="space-y-2">
              <h2 id="termos-competencia" className="text-lg font-bold text-uemg-blue-900">
                4. Autenticidade Eletrônica e Limites de Competência
              </h2>
              <p>
                As certidões emitidas utilizam a <strong>Chancela Tipográfica de Autenticação Eletrônica</strong> amparada no Decreto Estadual nº 47.222/2017 e na Lei Federal nº 14.063/2020, sendo verificáveis publicamente a qualquer tempo em{' '}
                <Link href="/validar" className="font-semibold text-uemg-blue-700 underline">
                  /validar
                </Link>
                .
              </p>
              <p>
                Este portal não substitui os sistemas centrais da Universidade para certificação de bolsistas ou coordenadores de projetos fomentados por editais da Reitoria (como PAEx/PROEX), cuja competência é exclusiva da Pró-Reitoria de Extensão central.
              </p>
            </section>

            <section aria-labelledby="termos-disponibilidade" className="space-y-2">
              <h2 id="termos-disponibilidade" className="text-lg font-bold text-uemg-blue-900">
                5. Disponibilidade e Disposições Gerais
              </h2>
              <p>
                A UEMG Unidade Carangola envida esforços contínuos para manter a disponibilidade, a acessibilidade (WCAG 2.1 AA / eMAG) e a integridade do Portal e de seus links externos (incluindo o espaço desacoplado do Seminário PWA). Casos omissos serão dirimidos pela Coordenação de Extensão (NUPEX) e pela Direção da Unidade Carangola.
              </p>
            </section>

            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex flex-wrap gap-4">
                <Link href="/sobre" className="font-bold text-uemg-blue-700 hover:underline">
                  Sobre o Portal
                </Link>
                <Link href="/privacidade" className="font-bold text-uemg-blue-700 hover:underline">
                  Política de Privacidade
                </Link>
              </div>
              <span className="text-slate-500">UEMG Unidade Carangola • Dezembro de 2026</span>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
