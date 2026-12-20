import type { Metadata } from 'next';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import {
  ACADEMIC_SYSTEM_LABELS,
  DISSEMINATION_CHANNEL_LABELS,
  PAEX_MANDATORY_CITATION,
  POLICY_AXIS_LABELS,
} from '@/lib/constants';
import { formatDisplayDate } from '@/lib/utils';
import type {
  AcademicSystemType,
  DisseminationChannelType,
  DisseminationPost,
  Event,
  PolicyAxisType,
} from '@/types/database.types';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  ExternalLink,
  Filter,
  MapPin,
  Megaphone,
  QrCode,
  Search,
  Sparkles,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Vitrine de Divulgação Científica e Extensão | UEMG Carangola',
  description:
    'Catálogo público acessível de ações extensionistas, popularização da ciência, resultados socializados e comunicação intersetorial da UEMG Unidade Carangola.',
  openGraph: {
    title: 'Divulgação Científica e Ações Extensionistas | UEMG Carangola',
    description:
      'Explore cursos, eventos, projetos articulados e peças de divulgação científica em linguagem acessível da UEMG Unidade Carangola.',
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

interface EventosVitrinePageProps {
  searchParams?: Promise<{
    eixo?: string;
    fase?: string;
    q?: string;
  }>;
}

const VALID_AXES = Object.keys(POLICY_AXIS_LABELS) as PolicyAxisType[];

export default async function EventosVitrinePage({ searchParams }: EventosVitrinePageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const activeAxis = VALID_AXES.includes(resolvedSearchParams?.eixo as PolicyAxisType)
    ? (resolvedSearchParams?.eixo as PolicyAxisType)
    : undefined;
  const activePhase =
    resolvedSearchParams?.fase === 'abertas' || resolvedSearchParams?.fase === 'memoria'
      ? resolvedSearchParams.fase
      : 'todas';
  const queryText = (resolvedSearchParams?.q || '').trim().toLowerCase();

  const supabase = await createClient();

  const [eventsRes, postsRes] = await Promise.all([
    (supabase.from('events') as any)
      .select(
        'id, title, description, public_summary, dissemination_url, policy_axes, paex_ack, modality, workload_hours, location, status, registry_system, external_registry_id, created_at'
      )
      .in('status', ['aprovado', 'em_andamento', 'encerrado'])
      .order('created_at', { ascending: false }),
    (supabase.from('dissemination_posts') as any)
      .select('*')
      .eq('is_published', true)
      .order('published_at', { ascending: false })
      .limit(24),
  ]);

  const allEvents = ((eventsRes.data || []) as Event[]).filter((evt) => {
    const axes = evt.policy_axes && evt.policy_axes.length > 0 ? evt.policy_axes : ['extensao'];
    if (activeAxis && !axes.includes(activeAxis)) return false;
    if (activePhase === 'abertas' && !['aprovado', 'em_andamento'].includes(evt.status)) return false;
    if (activePhase === 'memoria' && evt.status !== 'encerrado') return false;
    if (queryText) {
      const hay = `${evt.title} ${evt.public_summary || ''} ${evt.description || ''} ${evt.location || ''}`.toLowerCase();
      if (!hay.includes(queryText)) return false;
    }
    return true;
  });

  const filteredPosts = ((postsRes.data || []) as DisseminationPost[]).filter((post) => {
    const axes = post.policy_axes && post.policy_axes.length > 0 ? post.policy_axes : ['extensao'];
    if (activeAxis && !axes.includes(activeAxis)) return false;
    if (queryText) {
      const hay = `${post.title} ${post.summary}`.toLowerCase();
      if (!hay.includes(queryText)) return false;
    }
    return true;
  });

  const buildFilterHref = (overrides: { eixo?: string; fase?: string; q?: string }) => {
    const params = new URLSearchParams();
    const nextAxis = overrides.eixo !== undefined ? overrides.eixo : activeAxis || '';
    const nextPhase = overrides.fase !== undefined ? overrides.fase : activePhase;
    const nextQ = overrides.q !== undefined ? overrides.q : resolvedSearchParams?.q || '';
    if (nextAxis) params.set('eixo', nextAxis);
    if (nextPhase && nextPhase !== 'todas') params.set('fase', nextPhase);
    if (nextQ) params.set('q', nextQ);
    const qs = params.toString();
    return qs ? `/eventos?${qs}` : '/eventos';
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Cabeçalho Institucional da Vitrine Editorial */}
      <section className="bg-uemg-blue-900 text-white border-b border-uemg-blue-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-uemg-blue-800 border border-uemg-blue-600 text-xs font-semibold uppercase tracking-wider text-uemg-gold">
                <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
                Divulgação Científica & Popularização da Ciência
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                Vitrine Pública de Extensão, Pesquisa e Impacto Regional
              </h1>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                Espaço aberto à comunidade externa e acadêmica para acompanhamento das ações, inscrições gratuitas e socialização em linguagem acessível do conhecimento produzido na UEMG Unidade Carangola.
              </p>
            </div>

            <Link
              href="/seminario"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-uemg-gold hover:bg-yellow-400 text-slate-950 font-bold text-xs sm:text-sm shadow-md transition-colors focus-visible:ring-2 focus-visible:ring-white self-start lg:self-auto"
            >
              <QrCode className="w-4 h-4" aria-hidden="true" />
              Acessar Seminário P&amp;E (Pesquisa e Extensão)
            </Link>
          </div>

          {/* Barra de Busca e Filtros Acessíveis */}
          <form
            method="GET"
            action="/eventos"
            role="search"
            aria-label="Filtrar ações e divulgações científicas"
            className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-4 sm:p-5 space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-6">
                <label htmlFor="q" className="sr-only">
                  Buscar por palavra-chave, tema ou local
                </label>
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="q"
                    name="q"
                    type="search"
                    defaultValue={resolvedSearchParams?.q || ''}
                    placeholder="Buscar por tema, palavra-chave ou local..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white text-slate-900 text-sm border border-slate-200 focus:outline-none focus:ring-2 focus:ring-uemg-gold"
                  />
                </div>
              </div>

              <div className="md:col-span-4">
                <label htmlFor="fase" className="sr-only">
                  Situação das ações
                </label>
                <select
                  id="fase"
                  name="fase"
                  defaultValue={activePhase}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white text-slate-900 text-sm border border-slate-200 focus:outline-none focus:ring-2 focus:ring-uemg-gold"
                >
                  <option value="todas">Todas as fases (Inscrições + Memória)</option>
                  <option value="abertas">Inscrições Abertas</option>
                  <option value="memoria">Memória & Resultados Socializados</option>
                </select>
              </div>

              {activeAxis && <input type="hidden" name="eixo" value={activeAxis} />}

              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-lg bg-uemg-gold hover:bg-yellow-400 text-slate-950 font-bold text-sm transition-colors focus-visible:ring-2 focus-visible:ring-white"
                >
                  Filtrar
                </button>
              </div>
            </div>

            {/* Navegação por Eixos Intersetoriais */}
            <div className="flex items-center gap-2 flex-wrap pt-1" role="navigation" aria-label="Filtro por eixo intersetorial">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-200 mr-1">
                <Filter className="w-3.5 h-3.5" aria-hidden="true" />
                Eixos:
              </span>
              <Link
                href={buildFilterHref({ eixo: '' })}
                aria-current={!activeAxis ? 'page' : undefined}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-uemg-gold ${
                  !activeAxis
                    ? 'bg-white text-uemg-blue-950 shadow-sm'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                Todos os Eixos
              </Link>
              {VALID_AXES.map((axis) => {
                const isSelected = activeAxis === axis;
                return (
                  <Link
                    key={axis}
                    href={buildFilterHref({ eixo: axis })}
                    aria-current={isSelected ? 'page' : undefined}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-uemg-gold ${
                      isSelected
                        ? 'bg-white text-uemg-blue-950 shadow-sm'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {POLICY_AXIS_LABELS[axis].shortLabel}
                  </Link>
                );
              })}
            </div>
          </form>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-14">
        {/* Bloco 1: Catálogo de Ações Extensionistas & Resultados */}
        <section aria-labelledby="catalogo-acoes-heading" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h2 id="catalogo-acoes-heading" className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Ações Extensionistas e Articulações Homologadas
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1" aria-live="polite">
                Exibindo <strong>{allEvents.length}</strong>{' '}
                {allEvents.length === 1 ? 'ação encontrada' : 'ações encontradas'}.
              </p>
            </div>
            {(activeAxis || activePhase !== 'todas' || queryText) && (
              <Link
                href="/eventos"
                className="text-xs font-bold text-uemg-blue-700 hover:underline focus-visible:ring-2 focus-visible:ring-uemg-blue-600 rounded px-1"
              >
                Limpar filtros ativos
              </Link>
            )}
          </div>

          {allEvents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {allEvents.map((evt) => {
                const isOpen = ['aprovado', 'em_andamento'].includes(evt.status);
                const axes =
                  evt.policy_axes && evt.policy_axes.length > 0
                    ? evt.policy_axes
                    : (['extensao'] as PolicyAxisType[]);

                return (
                  <article
                    key={evt.id}
                    className="bg-white rounded-2xl border border-slate-200 shadow-soft hover:shadow-elevation transition-all flex flex-col justify-between overflow-hidden"
                  >
                    <div className="p-6 space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span
                          className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                            isOpen
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-purple-100 text-purple-900'
                          }`}
                        >
                          {isOpen ? 'Inscrições Abertas' : 'Resultado Socializado'}
                        </span>

                        {evt.paex_ack && (
                          <span
                            title="Apoio institucional conforme Item 11.1 do Edital PAEx"
                            className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-uemg-blue-900 text-uemg-gold"
                          >
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                            Apoio: {PAEX_MANDATORY_CITATION}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {evt.title}
                      </h3>

                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                        {evt.public_summary ||
                          evt.description ||
                          'Ação universitária homologada voltada ao diálogo entre a UEMG Unidade Carangola e a comunidade regional.'}
                      </p>

                      {/* Eixos Intersetoriais */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {axes.map((axis) => {
                          const axisMeta = POLICY_AXIS_LABELS[axis] || POLICY_AXIS_LABELS.extensao;
                          return (
                            <span
                              key={axis}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded border ${axisMeta.color}`}
                            >
                              {axisMeta.shortLabel}
                            </span>
                          );
                        })}
                      </div>

                      <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-uemg-blue-700" aria-hidden="true" />
                          <span>{evt.workload_hours}h de carga horária</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-uemg-blue-700" aria-hidden="true" />
                          <span className="truncate">{evt.location || 'UEMG Carangola'}</span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {ACADEMIC_SYSTEM_LABELS[evt.registry_system as AcademicSystemType]
                            ? evt.registry_system.toUpperCase()
                            : evt.registry_system}
                          : <strong>{evt.external_registry_id}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                      {evt.dissemination_url ? (
                        <a
                          href={evt.dissemination_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-uemg-blue-700 hover:underline focus-visible:ring-2 focus-visible:ring-uemg-blue-600 rounded px-1"
                        >
                          Material Externo
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-xs capitalize font-semibold text-slate-500">
                          {evt.modality}
                        </span>
                      )}

                      <Link
                        href={`/eventos/${evt.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-uemg-blue-700 hover:bg-uemg-blue-800 text-white font-bold text-xs shadow-sm transition-colors focus-visible:ring-2 focus-visible:ring-uemg-blue-600"
                      >
                        {isOpen ? 'Ver & Inscrever-se' : 'Ver Memória da Ação'}
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
              <Calendar className="w-10 h-10 text-slate-400 mx-auto" aria-hidden="true" />
              <h3 className="text-base font-bold text-slate-800">
                Nenhuma ação encontrada para os critérios selecionados
              </h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Ajuste os filtros de eixo institucional ou volte em breve para acompanhar novas ações homologadas pelo NUPEX Carangola.
              </p>
            </div>
          )}
        </section>

        {/* Bloco 2: Mural Editorial de Peças de Divulgação Científica */}
        <section aria-labelledby="mural-divulgacao-heading" className="space-y-6">
          <div className="border-b border-slate-200 pb-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-uemg-blue-700 uppercase tracking-wider mb-1">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              Comunicação Institucional & Ciência Cidadã
            </div>
            <h2 id="mural-divulgacao-heading" className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Peças de Divulgação Científica e Socialização de Resultados
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Sínteses acessíveis produzidas para aproximar pesquisas, extensão, inclusão estudantil e inovação tecnológica da sociedade.
            </p>
          </div>

          {filteredPosts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredPosts.map((post) => {
                const axes =
                  post.policy_axes && post.policy_axes.length > 0
                    ? post.policy_axes
                    : (['extensao'] as PolicyAxisType[]);
                return (
                  <article
                    key={post.id}
                    className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 space-y-4 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {DISSEMINATION_CHANNEL_LABELS[post.channel as DisseminationChannelType] ||
                            post.channel}
                        </span>
                        <div className="flex items-center gap-2">
                          {post.paex_ack && (
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-uemg-blue-900 text-uemg-gold">
                              Apoio: {PAEX_MANDATORY_CITATION}
                            </span>
                          )}
                          <span className="text-xs text-slate-500">
                            {formatDisplayDate(post.published_at)}
                          </span>
                        </div>
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                        {post.title}
                      </h3>

                      <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                        {post.summary}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex flex-wrap gap-1.5">
                        {axes.map((axis) => {
                          const axisMeta = POLICY_AXIS_LABELS[axis] || POLICY_AXIS_LABELS.extensao;
                          return (
                            <span
                              key={axis}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded border ${axisMeta.color}`}
                            >
                              {axisMeta.shortLabel}
                            </span>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-3">
                        {post.event_id && (
                          <Link
                            href={`/eventos/${post.event_id}`}
                            className="text-xs font-bold text-uemg-blue-700 hover:underline focus-visible:ring-2 focus-visible:ring-uemg-blue-600 rounded px-1"
                          >
                            Ver ação vinculada
                          </Link>
                        )}
                        {post.external_url && (
                          <a
                            href={post.external_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-uemg-blue-700 hover:underline focus-visible:ring-2 focus-visible:ring-uemg-blue-600 rounded px-1"
                          >
                            Acessar conteúdo
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
              <Megaphone className="w-9 h-9 text-slate-400 mx-auto" aria-hidden="true" />
              <p className="text-sm font-bold text-slate-800">
                Acervo editorial de divulgação científica em atualização contínua
              </p>
              <p className="text-xs text-slate-600 max-w-lg mx-auto">
                As sínteses mensais de popularização científica produzidas junto aos Centros de Extensão, Pesquisa, NAE e NIT da Unidade Carangola são publicadas neste mural.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
