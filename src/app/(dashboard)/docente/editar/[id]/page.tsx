import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { requirePageAuth } from '@/lib/auth/rbac';
import { EditEventForm } from './EditEventForm';
import type { Event } from '@/types/database.types';
import { ArrowLeft, BookOpen } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function EditarAcaoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requirePageAuth(['docente', 'apoio_extensao', 'admin_extensao']);

  const supabase = await createClient();
  const { data: eventData } = await (supabase.from('events') as any)
    .select('*')
    .eq('id', id)
    .maybeSingle();

  const event = eventData as Event | null;
  if (!event) {
    notFound();
  }

  if (profile.role === 'docente' && event.coordinator_id !== profile.id) {
    notFound();
  }

  const { data: logs } = await (supabase.from('event_audit_logs') as any)
    .select('justification')
    .eq('event_id', event.id)
    .order('created_at', { ascending: false })
    .limit(1);

  const latestJustification = (logs as any[])?.[0]?.justification || null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <Link
        href="/docente"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-uemg-blue-700 hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        Voltar para Minhas Ações
      </Link>

      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-uemg-blue-700 uppercase tracking-wider mb-1">
          <BookOpen className="w-4 h-4" />
          Retificação de Proposta • NUPEX Carangola
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-uemg-blue-900 tracking-tight">
          Retificar e Ressubmeter Ação Extensionista
        </h1>
      </div>

      {latestJustification && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          <p className="font-bold uppercase tracking-wider mb-1">Último Parecer da Coordenação:</p>
          <p>{latestJustification}</p>
        </div>
      )}

      <EditEventForm event={event} />
    </div>
  );
}
