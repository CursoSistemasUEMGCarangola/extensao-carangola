import { notFound } from 'next/navigation';
import Image from 'next/image';
import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { formatDisplayDate } from '@/lib/utils';
import {
  ACADEMIC_SYSTEM_LABELS,
  PAEX_MANDATORY_CITATION,
  POLICY_AXIS_LABELS,
} from '@/lib/constants';
import type { Event, EventSession, PolicyAxisType } from '@/types/database.types';
import { RegistrationForm } from './RegistrationForm';
import {
  Calendar,
  Clock,
  MapPin,
  Building,
  CheckCircle2,
  Award,
  Megaphone,
  ExternalLink,
  Sparkles,
} from 'lucide-react';

interface EventPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: EventPageProps): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data: event } = await (supabase.from('events') as any)
    .select('title, description, public_summary, workload_hours')
    .eq('id', id)
    .single();

  if (!event) {
    return {
      title: 'Ação Extensionista | UEMG Carangola',
    };
  }

  const accessibleSummary =
    event.public_summary ||
    event.description ||
    `Participe da ação extensionista "${event.title}" na UEMG Unidade Carangola. Carga horária: ${event.workload_hours}h.`;

  return {
    title: `${event.title} | Extensão UEMG Carangola`,
    description: accessibleSummary,
    openGraph: {
      title: `${event.title} | UEMG Carangola`,
      description: accessibleSummary,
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
}

export default async function PublicEventPage({ params }: EventPageProps) {
  const { id } = await params;
  const supabase = await createClient();

  // 1. Busca os dados da ação extensionista
  const { data: event } = await (supabase.from('events') as any)
    .select('*')
    .eq('id', id)
    .single();

  if (!event || !['aprovado', 'em_andamento', 'encerrado'].includes(event.status)) {
    notFound();
  }

  const typedEvent = event as Event;

  // 2. Busca a programação das sessões
  const { data: sessions } = await (supabase.from('event_sessions') as any)
    .select('*')
    .eq('event_id', typedEvent.id)
    .order('start_time', { ascending: true });

  const typedSessions = (sessions || []) as EventSession[];
  const isEventOpen = ['aprovado', 'em_andamento'].includes(typedEvent.status);

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Banner Institucional Superior */}
        <div className="relative rounded-3xl overflow-hidden shadow-elevation border border-slate-200 bg-uemg-blue-900 text-white">
          <div className="absolute inset-0 opacity-20">
            <Image
              src="/assets/images/fachada-diurna.jpg"
              alt="Fachada Diurna da UEMG Unidade Carangola"
              fill
              className="object-cover"
              priority
            />
          </div>
          <div className="relative z-10 p-6 sm:p-12 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold uppercase tracking-wider text-uemg-yellow-400 border border-white/10">
                <Building className="w-3.5 h-3.5" aria-hidden="true" />
                Universidade do Estado de Minas Gerais • Unidade Carangola
              </div>
              {typedEvent.paex_ack && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-uemg-gold text-slate-950 text-xs font-extrabold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Apoio: {PAEX_MANDATORY_CITATION}
                </div>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              {typedEvent.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs sm:text-sm text-slate-200 pt-2">
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-uemg-yellow-400" />
                {typedEvent.workload_hours} horas de extensão
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-uemg-yellow-400" />
                {typedEvent.location || 'UEMG Carangola'}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5 capitalize">
                <Award className="w-4 h-4 text-uemg-yellow-400" />
                Modalidade {typedEvent.modality}
              </span>
              <span>•</span>
              <span className="font-mono text-[11px] bg-black/20 px-2 py-0.5 rounded">
                Registro {ACADEMIC_SYSTEM_LABELS[typedEvent.registry_system] || typedEvent.registry_system}:{' '}
                <strong>{typedEvent.external_registry_id}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Grade de Conteúdo & Formulário de Inscrição */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Coluna da Esquerda: Detalhes, Ementa & Sessões */}
          <div className="lg:col-span-7 space-y-6">
            {/* Bloco de Divulgação Científica em Linguagem Acessível & Eixos */}
            {(typedEvent.public_summary ||
              typedEvent.dissemination_url ||
              (typedEvent.policy_axes && typedEvent.policy_axes.length > 0)) && (
              <div className="bg-white rounded-2xl border border-uemg-blue-200 shadow-soft p-6 sm:p-8 space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Megaphone className="w-5 h-5 text-uemg-blue-700" aria-hidden="true" />
                    <h2 className="text-lg font-bold text-slate-900">
                      Divulgação Científica & Articulação Institucional
                    </h2>
                  </div>
                  {typedEvent.paex_ack && (
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-uemg-blue-50 text-uemg-blue-900 border border-uemg-blue-200">
                      Apoio Institucional: {PAEX_MANDATORY_CITATION}
                    </span>
                  )}
                </div>

                {typedEvent.public_summary && (
                  <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                    {typedEvent.public_summary}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  {(typedEvent.policy_axes && typedEvent.policy_axes.length > 0
                    ? typedEvent.policy_axes
                    : (['extensao'] as PolicyAxisType[])
                  ).map((axis) => {
                    const meta = POLICY_AXIS_LABELS[axis] || POLICY_AXIS_LABELS.extensao;
                    return (
                      <span
                        key={axis}
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${meta.color}`}
                      >
                        {meta.label}
                      </span>
                    );
                  })}
                </div>

                {typedEvent.dissemination_url && (
                  <div className="pt-2">
                    <a
                      href={typedEvent.dissemination_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs font-bold text-uemg-blue-700 hover:text-uemg-blue-900 underline focus-visible:ring-2 focus-visible:ring-uemg-blue-600 rounded px-1"
                    >
                      Acessar material complementar / publicação multiplataforma
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Ementa e Descrição */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 sm:p-8 space-y-4">
              <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
                Sobre a Ação Extensionista
              </h2>
              <div className="text-sm text-slate-700 leading-relaxed space-y-3 whitespace-pre-line">
                {typedEvent.description ||
                  'Esta ação extensionista integra o calendário acadêmico da UEMG Unidade Carangola, proporcionando integração entre comunidade acadêmica e sociedade com certificação universitária com fé pública.'}
              </div>

              <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-4 text-xs">
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <span className="text-slate-500 block mb-0.5">Certificação</span>
                  <span className="font-semibold text-slate-900">Digital com Chancela Oficial</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <span className="text-slate-500 block mb-0.5">Custódia</span>
                  <span className="font-semibold text-slate-900">UEMG NUPEX Carangola</span>
                </div>
              </div>
            </div>

            {/* Programação das Sessões */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Calendar className="w-5 h-5 text-uemg-blue-700" />
                <h2 className="text-lg font-bold text-slate-900">
                  Programação & Credenciamento
                </h2>
              </div>

              {typedSessions && typedSessions.length > 0 ? (
                <div className="space-y-3">
                  {typedSessions.map((session, idx) => (
                    <div
                      key={session.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <span className="text-xs font-bold text-uemg-blue-700 uppercase tracking-wider">
                          Sessão {idx + 1}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900">{session.title}</h3>
                        <p className="text-xs text-slate-500">
                          Data: {formatDisplayDate(session.start_time)} • Carga:{' '}
                          {session.workload_session_hours}h
                        </p>
                      </div>
                      <div className="text-xs font-semibold px-3 py-1 rounded bg-uemg-blue-50 text-uemg-blue-800 self-start sm:self-center">
                        Credenciamento por QR Code
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  A programação detalhada das sessões será divulgada pela coordenação da ação.
                </p>
              )}
            </div>
          </div>

          {/* Coluna da Direita: Formulário de Inscrição */}
          <div className="lg:col-span-5">
            {isEventOpen ? (
              <RegistrationForm eventId={typedEvent.id} eventTitle={typedEvent.title} />
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-soft p-8 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-slate-400 mx-auto" />
                <h3 className="text-base font-bold text-slate-900">Inscrições Encerradas</h3>
                <p className="text-xs text-slate-500">
                  O período de inscrições online para esta ação extensionista foi concluído.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
