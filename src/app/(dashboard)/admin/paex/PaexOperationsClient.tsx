'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  createDisseminationPostAction,
  deleteDisseminationPostAction,
  saveWeeklyChecklistAction,
  toggleDisseminationPostVisibilityAction,
} from '@/app/actions/paex';
import {
  DISSEMINATION_CHANNEL_LABELS,
  PAEX_MANDATORY_CITATION,
  POLICY_AXIS_LABELS,
  SEMINARIO_PWA_URL,
} from '@/lib/constants';
import { formatDisplayDate, sanitizeCsvCell } from '@/lib/utils';
import { StatusAlert } from '@/components/ui/StatusAlert';
import { LoadingButton } from '@/components/ui/LoadingButton';
import type {
  DisseminationChannelType,
  DisseminationPost,
  PolicyAxisType,
} from '@/types/database.types';
import {
  BarChart3,
  CheckSquare,
  Download,
  ExternalLink,
  EyeOff,
  Eye,
  Megaphone,
  PlusCircle,
  Printer,
  QrCode,
  Sparkles,
  Trash2,
} from 'lucide-react';

export interface PaexMetricsSummary {
  totalHomologatedEvents: number;
  totalWorkloadHours: number;
  totalRegistrations: number;
  totalAttended: number;
  totalCertificatesIssued: number;
  totalPaexAckEvents: number;
  totalDisseminationPosts: number;
  currentMonthPosts: number;
  axesBreakdown: Record<PolicyAxisType, number>;
}

interface PaexOperationsClientProps {
  operatorName: string;
  operatorMasp: string | null;
  operatorRole: string;
  metrics: PaexMetricsSummary;
  approvedEvents: { id: string; title: string; external_registry_id: string }[];
  recentPosts: DisseminationPost[];
  isAdminExtensao: boolean;
  initialWeekKey: string;
  initialCompletedTasks: string[];
}

const WEEKLY_WORKPLAN_20H = [
  {
    id: 'frente-1',
    hours: '6h / semana',
    title: 'Curadoria e Publicação de Divulgação Científica',
    detail:
      'Redigir e publicar de 2 a 4 peças mensais em linguagem acessível articulando Extensão, Pesquisa, NAE, NIT, AICI e Periódicos, sempre com a citação PAEx/UEMG.',
  },
  {
    id: 'frente-2',
    hours: '6h / semana',
    title: 'Operação do Portal e Revisão de Acessibilidade (WCAG 2.1 AA / eMAG)',
    detail:
      'Checar integridade de links HTTPS, contraste visual (4.5:1), navegação por teclado, resumos públicos das ações e atendimento às dúvidas de estudantes e docentes.',
  },
  {
    id: 'frente-3',
    hours: '4h / semana',
    title: 'Apoio ao Seminário P&E (Pesquisa e Extensão)',
    detail:
      'Higienizar planilhas CSV de programação do Seminário P&E e apoiar a divulgação do acesso via QR Code (/seminario) na Unidade Carangola.',
  },
  {
    id: 'frente-4',
    hours: '4h / semana',
    title: 'Coleta de Métricas, Frequência SEI (até dia 15) e Relatório PROEX',
    detail:
      'Consolidar indicadores agregados (sem PII/LGPD), organizar declaração mensal de frequência via SEI até o dia 15 e subsidiar o Relatório Final (editais.proex@uemg.br).',
  },
];

export function PaexOperationsClient({
  operatorName,
  operatorMasp,
  operatorRole,
  metrics,
  approvedEvents,
  recentPosts,
  isAdminExtensao,
  initialWeekKey,
  initialCompletedTasks,
}: PaexOperationsClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [anonymousMode, setAnonymousMode] = useState(false);
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    for (const id of initialCompletedTasks) {
      map[id] = true;
    }
    return map;
  });
  const [selectedAxes, setSelectedAxes] = useState<PolicyAxisType[]>(['extensao']);
  const [paexAck, setPaexAck] = useState(true);
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(
    null
  );

  const toggleAxis = (axis: PolicyAxisType) => {
    setSelectedAxes((prev) => {
      if (prev.includes(axis)) {
        return prev.length > 1 ? prev.filter((a) => a !== axis) : prev;
      }
      return [...prev, axis];
    });
  };

  const handleCreatePost = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);
    const formEl = e.currentTarget;
    const formData = new FormData(formEl);
    formData.delete('policy_axes');
    selectedAxes.forEach((axis) => formData.append('policy_axes', axis));
    formData.set('paex_ack', paexAck ? 'true' : 'false');

    startTransition(async () => {
      const res = await createDisseminationPostAction(formData);
      if (!res.success) {
        setStatus({
          type: 'error',
          message: res.error || 'Não foi possível publicar a peça de divulgação.',
        });
      } else {
        setStatus({
          type: 'success',
          message:
            'Peça de divulgação científica publicada com sucesso na Vitrine Editorial (/eventos)!',
        });
        formEl.reset();
        setSelectedAxes(['extensao']);
        setPaexAck(true);
        router.refresh();
      }
    });
  };

  const handleExportAggregatedCsv = () => {
    const rows = [
      ['Indicador_Institucional_PAEx_12_2026', 'Valor_Consolidado', 'Unidade'],
      ['Unidade_Academica', 'UEMG Unidade Carangola', 'Texto'],
      ['Acoes_Homologadas_Socializadas', String(metrics.totalHomologatedEvents), 'Acoes'],
      ['Acoes_Com_Citacao_PAEx_UEMG', String(metrics.totalPaexAckEvents), 'Acoes'],
      ['Carga_Horaria_Extensionista_Ofertada', String(metrics.totalWorkloadHours), 'Horas'],
      ['Inscricoes_Publicas_Acumuladas_Sem_PII', String(metrics.totalRegistrations), 'Inscricoes'],
      ['Participantes_Credenciados_Auditados', String(metrics.totalAttended), 'Presencas'],
      ['Certidoes_Oficiais_Expedidas', String(metrics.totalCertificatesIssued), 'Certidoes'],
      ['Pecas_Divulgacao_Cientifica_Publicadas', String(metrics.totalDisseminationPosts), 'Pecas'],
      ['Pecas_Publicadas_Mes_Corrente', String(metrics.currentMonthPosts), 'Pecas_Mes'],
      ...(Object.keys(POLICY_AXIS_LABELS) as PolicyAxisType[]).map((axis) => [
        `Articulacao_Eixo_${axis}`,
        String(metrics.axesBreakdown[axis] || 0),
        'Iniciativas',
      ]),
    ];

    const csvContent = rows
      .map((r) => r.map((cell) => sanitizeCsvCell(cell)).join(';'))
      .join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `indicadores_paex_12_2026_uemg_carangola.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-10">
      {/* Barra Superior de Operação, Anonimato (Item 7.5.1) e Exportação */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="text-xs text-slate-600 space-y-0.5">
          {anonymousMode ? (
            <p className="font-bold text-emerald-800 flex items-center gap-1.5">
              <EyeOff className="w-4 h-4" aria-hidden="true" />
              Modo Anônimo Ativo (Item 7.5.1 do Edital PAEx nº 12/2026) — Identificação pessoal ocultada; mantida apenas UEMG Unidade Carangola (Item 7.5.1.1).
            </p>
          ) : (
            <p>
              Operador autenticado: <strong className="text-slate-900">{operatorName}</strong> ({operatorRole})
              {operatorMasp ? ` • MASP ${operatorMasp}` : ''}
            </p>
          )}
          <p className="text-slate-500">
            Todos os indicadores abaixo são agregados na origem (Zero PII / Conformidade LGPD) e prontos para prestação de contas PROEX.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={() => setAnonymousMode((v) => !v)}
            aria-pressed={anonymousMode}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors focus-visible:ring-2 focus-visible:ring-uemg-blue-600 ${
              anonymousMode
                ? 'bg-emerald-700 text-white border-emerald-800'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
            }`}
          >
            {anonymousMode ? (
              <>
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                Desativar Modo Anônimo
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                Modo Anônimo (Submissão Item 7.5.1)
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportAggregatedCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-uemg-blue-800 border border-uemg-blue-300 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:ring-uemg-blue-600"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Exportar CSV (Sem PII)
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-uemg-blue-700 hover:bg-uemg-blue-800 text-white text-xs font-bold shadow-sm transition-colors focus-visible:ring-2 focus-visible:ring-uemg-blue-600"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Imprimir Relatório PROEX
          </button>
        </div>
      </div>

      {/* Bloco 1: Indicadores de Impacto e Alcance (Barema 100 pts) */}
      <section aria-labelledby="indicadores-paex-heading" className="space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-uemg-blue-700" aria-hidden="true" />
          <h2 id="indicadores-paex-heading" className="text-lg font-extrabold text-slate-900">
            1. Indicadores Consolidados de Extensão, Divulgação Científica e Impacto
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-soft">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Ações Homologadas
            </span>
            <p className="text-3xl font-extrabold text-uemg-blue-900 mt-1">
              {metrics.totalHomologatedEvents}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              {metrics.totalWorkloadHours}h ofertadas • {metrics.totalPaexAckEvents} com selo{' '}
              <strong>{PAEX_MANDATORY_CITATION}</strong>
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-soft">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Peças de Divulgação Científica
            </span>
            <p className="text-3xl font-extrabold text-uemg-blue-900 mt-1">
              {metrics.totalDisseminationPosts}
            </p>
            <p className="text-xs text-emerald-700 font-semibold mt-1">
              {metrics.currentMonthPosts} neste mês (Meta Edital: 2 a 4 peças/mês)
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-soft">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Comunidade Inscrita & Presente
            </span>
            <p className="text-3xl font-extrabold text-uemg-blue-900 mt-1">
              {metrics.totalRegistrations}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              {metrics.totalAttended} presenças auditadas via QR Code Ed25519
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-soft">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Certidões Sob Demanda (R$ 0,00)
            </span>
            <p className="text-3xl font-extrabold text-uemg-blue-900 mt-1">
              {metrics.totalCertificatesIssued}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Zero PDFs salvos no servidor • Chancela SEI-MG
            </p>
          </div>
        </div>

        {/* Distribuição por Eixos Intersetoriais (Barema 1.1 — 20 pts) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-soft space-y-4">
          <h3 className="text-sm font-bold text-slate-900">
            Articulação Intersetorial Registrada (Ações + Peças de Divulgação por Política Institucional)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(Object.keys(POLICY_AXIS_LABELS) as PolicyAxisType[]).map((axis) => {
              const meta = POLICY_AXIS_LABELS[axis];
              const count = metrics.axesBreakdown[axis] || 0;
              return (
                <div
                  key={axis}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3"
                >
                  <span className="text-xs font-semibold text-slate-800">{meta.label}</span>
                  <span
                    className={`text-xs font-extrabold px-2.5 py-1 rounded-full border ${meta.color}`}
                  >
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bloco 2: Rotina Guiada de 20h/semana do Bolsista & Seminário PWA */}
      <section aria-labelledby="rotina-bolsista-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-uemg-blue-700" aria-hidden="true" />
            <h2 id="rotina-bolsista-heading" className="text-lg font-extrabold text-slate-900">
              2. Plano Operacional Guiado do Bolsista (20h Semanais • Vigência 01/04/2027 a 31/03/2028)
            </h2>
          </div>

          <div className="flex items-center gap-3 text-xs no-print">
            <Link
              href="/seminario"
              className="inline-flex items-center gap-1 font-bold text-uemg-blue-700 hover:underline"
            >
              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
              QR Code Seminário P&amp;E
            </Link>
            <a
              href={SEMINARIO_PWA_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-uemg-blue-700 hover:underline"
            >
              Aplicativo Seminário P&amp;E
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {WEEKLY_WORKPLAN_20H.map((item) => {
            const done = !!checkedTasks[item.id];
            return (
              <label
                key={item.id}
                className={`p-5 rounded-2xl border transition-colors cursor-pointer flex items-start gap-3.5 focus-within:ring-2 focus-within:ring-uemg-blue-600 ${
                  done
                    ? 'bg-emerald-50/70 border-emerald-300'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={done}
                  onChange={(e) => {
                    const nextMap = { ...checkedTasks, [item.id]: e.target.checked };
                    setCheckedTasks(nextMap);
                    const nextCompleted = Object.entries(nextMap)
                      .filter(([, val]) => val)
                      .map(([key]) => key);
                    startTransition(async () => {
                      await saveWeeklyChecklistAction(initialWeekKey, nextCompleted);
                    });
                  }}
                  className="mt-1 w-4 h-4 rounded text-emerald-700 focus:ring-emerald-600 border-slate-300 no-print"
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-uemg-blue-900 text-uemg-gold">
                      {item.hours}
                    </span>
                    <span className="text-sm font-bold text-slate-900">{item.title}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* Bloco 3: Publicador Editorial de Divulgação Científica (Oculto na impressão de relatório) */}
      <section aria-labelledby="publicador-paex-heading" className="space-y-4 no-print">
        <div className="flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-uemg-blue-700" aria-hidden="true" />
          <h2 id="publicador-paex-heading" className="text-lg font-extrabold text-slate-900">
            3. Publicar Nova Peça de Divulgação Científica na Vitrine Pública
          </h2>
        </div>

        {status && (
          <StatusAlert
            type={status.type}
            message={status.message}
            onClose={() => setStatus(null)}
          />
        )}

        <form
          onSubmit={handleCreatePost}
          className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 sm:p-8 space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label
                htmlFor="post_title"
                className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
              >
                Título Acessível da Peça de Divulgação
              </label>
              <input
                id="post_title"
                name="title"
                type="text"
                required
                minLength={5}
                maxLength={180}
                placeholder="Ex: Pesquisa e Extensão da UEMG Carangola apoiam produtores familiares da região"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="post_channel"
                className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
              >
                Canal Principal de Circulação
              </label>
              <select
                id="post_channel"
                name="channel"
                defaultValue="portal"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:ring-2 focus:ring-uemg-blue-600 outline-none"
              >
                {(Object.keys(DISSEMINATION_CHANNEL_LABELS) as DisseminationChannelType[]).map(
                  (ch) => (
                    <option key={ch} value={ch}>
                      {DISSEMINATION_CHANNEL_LABELS[ch]}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="post_event_id"
                className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
              >
                Vincular a Ação Homologada (Opcional)
              </label>
              <select
                id="post_event_id"
                name="event_id"
                defaultValue=""
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:ring-2 focus:ring-uemg-blue-600 outline-none"
              >
                <option value="">Sem vínculo específico (Comunicação Geral da Unidade)</option>
                {approvedEvents.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    [{ev.external_registry_id}] {ev.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="post_summary"
                className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
              >
                Texto de Popularização Científica (Linguagem Clara e Acessível)
              </label>
              <textarea
                id="post_summary"
                name="summary"
                rows={4}
                required
                minLength={20}
                maxLength={1500}
                placeholder="Apresente os objetivos, resultados alcançados ou convite à comunidade sem jargão excessivamente técnico..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="post_external_url"
                className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
              >
                Link Externo Multiplataforma (HTTPS Opcional — Instagram, Periódico, Anais ou Seminário P&amp;E)
              </label>
              <input
                id="post_external_url"
                name="external_url"
                type="url"
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
              />
            </div>
          </div>

          <fieldset>
            <legend className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              Eixos Intersetoriais Articulados
            </legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(POLICY_AXIS_LABELS) as PolicyAxisType[]).map((axis) => {
                const checked = selectedAxes.includes(axis);
                return (
                  <label
                    key={axis}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'bg-uemg-blue-50 border-uemg-blue-600 text-uemg-blue-950 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAxis(axis)}
                      className="w-3.5 h-3.5 rounded text-uemg-blue-700 focus:ring-uemg-blue-600"
                    />
                    <span>{POLICY_AXIS_LABELS[axis].shortLabel}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-100">
            <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={paexAck}
                onChange={(e) => setPaexAck(e.target.checked)}
                className="w-4 h-4 rounded text-uemg-blue-700 focus:ring-uemg-blue-600"
              />
              <span>
                Incluir citação obrigatória de fomento: <strong>{PAEX_MANDATORY_CITATION}</strong> (Item 11.1)
              </span>
            </label>

            <LoadingButton
              type="submit"
              loading={isPending}
              loadingText="Publicando na Vitrine..."
              className="px-6 py-2.5 bg-uemg-blue-700 hover:bg-uemg-blue-800 text-xs font-bold shadow-sm"
            >
              <PlusCircle className="w-4 h-4 mr-2" aria-hidden="true" />
              Publicar Peça de Divulgação
            </LoadingButton>
          </div>
        </form>
      </section>

      {/* Bloco 4: Histórico Recente de Peças Publicadas */}
      <section aria-labelledby="historico-pecas-heading" className="space-y-4">
        <h2 id="historico-pecas-heading" className="text-lg font-extrabold text-slate-900">
          4. Registro Auditável de Peças de Divulgação Científica ({recentPosts.length})
        </h2>

        {recentPosts.length > 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-soft">
            {recentPosts.map((post) => (
              <div
                key={post.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {DISSEMINATION_CHANNEL_LABELS[post.channel as DisseminationChannelType] ||
                        post.channel}
                    </span>
                    {post.paex_ack && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-uemg-blue-900 text-uemg-gold">
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        {PAEX_MANDATORY_CITATION}
                      </span>
                    )}
                    <span className="text-xs text-slate-500">
                      {formatDisplayDate(post.published_at)}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{post.title}</p>
                  <p className="text-xs text-slate-600 line-clamp-2">{post.summary}</p>
                </div>

                <div className="flex items-center gap-3 flex-wrap no-print">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      startTransition(async () => {
                        const res = await toggleDisseminationPostVisibilityAction(
                          post.id,
                          !post.is_published
                        );
                        if (!res.success) {
                          setStatus({ type: 'error', message: res.error || 'Erro ao alterar visibilidade.' });
                        } else {
                          router.refresh();
                        }
                      });
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-uemg-blue-800"
                  >
                    {post.is_published ? 'Ocultar' : 'Publicar'}
                  </button>

                  {isAdminExtensao && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => {
                        if (!window.confirm('Excluir permanentemente esta peça de divulgação?')) return;
                        startTransition(async () => {
                          const res = await deleteDisseminationPostAction(post.id);
                          if (!res.success) {
                            setStatus({ type: 'error', message: res.error || 'Erro ao excluir peça.' });
                          } else {
                            router.refresh();
                          }
                        });
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:text-red-800"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Excluir
                    </button>
                  )}

                  {post.external_url && (
                    <a
                      href={post.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-uemg-blue-700 hover:underline whitespace-nowrap"
                    >
                      Abrir link
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            Nenhuma peça editorial registrada ainda neste ciclo. Utilize o formulário acima para iniciar a série mensal de 2 a 4 publicações.
          </div>
        )}
      </section>
    </div>
  );
}
