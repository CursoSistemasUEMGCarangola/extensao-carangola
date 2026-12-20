import { createClient } from '@/lib/supabase/server';
import { requirePageAuth } from '@/lib/auth/rbac';
import { POLICY_AXIS_LABELS, USER_ROLE_LABELS } from '@/lib/constants';
import type { DisseminationPost, Event, PolicyAxisType } from '@/types/database.types';
import { PaexOperationsClient, type PaexMetricsSummary } from './PaexOperationsClient';
import { Megaphone } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminPaexCompliancePage() {
  const profile = await requirePageAuth(['admin_extensao', 'apoio_extensao', 'docente']);
  const supabase = await createClient();

  const [eventsRes, regsRes, certsRes, postsRes] = await Promise.all([
    (supabase.from('events') as any)
      .select(
        'id, title, external_registry_id, workload_hours, status, policy_axes, paex_ack, created_at'
      )
      .in('status', ['aprovado', 'em_andamento', 'encerrado'])
      .order('created_at', { ascending: false }),
    (supabase.from('registrations') as any).select('id, attended'),
    (supabase.from('certificates') as any).select('id, is_revoked'),
    (supabase.from('dissemination_posts') as any)
      .select('*')
      .order('published_at', { ascending: false })
      .limit(50),
  ]);

  const homologatedEvents = (eventsRes.data || []) as Event[];
  const registrations = (regsRes.data || []) as { id: string; attended: boolean }[];
  const certificates = (certsRes.data || []) as { id: string; is_revoked: boolean }[];
  const posts = (postsRes.data || []) as DisseminationPost[];

  const axesBreakdown = (Object.keys(POLICY_AXIS_LABELS) as PolicyAxisType[]).reduce(
    (acc, key) => {
      acc[key] = 0;
      return acc;
    },
    {} as Record<PolicyAxisType, number>
  );

  for (const ev of homologatedEvents) {
    const axes = ev.policy_axes && ev.policy_axes.length > 0 ? ev.policy_axes : ['extensao'];
    for (const ax of axes) {
      if (axesBreakdown[ax as PolicyAxisType] !== undefined) {
        axesBreakdown[ax as PolicyAxisType] += 1;
      }
    }
  }

  for (const p of posts) {
    const axes = p.policy_axes && p.policy_axes.length > 0 ? p.policy_axes : ['extensao'];
    for (const ax of axes) {
      if (axesBreakdown[ax as PolicyAxisType] !== undefined) {
        axesBreakdown[ax as PolicyAxisType] += 1;
      }
    }
  }

  const now = new Date();
  const currentYearMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const currentMonthPosts = posts.filter((p) =>
    (p.published_at || '').startsWith(currentYearMonth)
  ).length;

  const metrics: PaexMetricsSummary = {
    totalHomologatedEvents: homologatedEvents.length,
    totalWorkloadHours: homologatedEvents.reduce((sum, e) => sum + (e.workload_hours || 0), 0),
    totalRegistrations: registrations.length,
    totalAttended: registrations.filter((r) => r.attended).length,
    totalCertificatesIssued: certificates.filter((c) => !c.is_revoked).length,
    totalPaexAckEvents: homologatedEvents.filter((e) => e.paex_ack).length,
    totalDisseminationPosts: posts.length,
    currentMonthPosts,
    axesBreakdown,
  };

  const weekNow = new Date();
  const utcDay = weekNow.getUTCDay() || 7;
  const thursday = new Date(Date.UTC(weekNow.getUTCFullYear(), weekNow.getUTCMonth(), weekNow.getUTCDate() + 4 - utcDay));
  const yearStart = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((thursday.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const currentWeekKey = `${thursday.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;

  const { data: checklistRow } = await (supabase.from('paex_weekly_checklists') as any)
    .select('completed_tasks')
    .eq('week_key', currentWeekKey)
    .eq('operator_id', profile.id)
    .maybeSingle();

  const initialCompletedTasks: string[] = checklistRow?.completed_tasks || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-uemg-blue-50 text-uemg-blue-800 text-xs font-bold mb-2">
          <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
          Governança Edital PAEx nº 12/2026 • Processo SEI 2350.01.0019774/2026-86
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-uemg-blue-900 tracking-tight">
          Central de Divulgação Científica, Métricas & Plano PAEx/UEMG
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-3xl">
          Painel operacional para curadoria editorial, acompanhamento das 20h semanais do bolsista, articulação intersetorial e consolidação anônima/LGPD de indicadores para a PROEX.
        </p>
      </div>

      <PaexOperationsClient
        operatorName={profile.full_name}
        operatorMasp={profile.masp}
        operatorRole={USER_ROLE_LABELS[profile.role] || profile.role}
        metrics={metrics}
        approvedEvents={homologatedEvents.map((e) => ({
          id: e.id,
          title: e.title,
          external_registry_id: e.external_registry_id,
        }))}
        recentPosts={posts}
        isAdminExtensao={profile.role === 'admin_extensao' || profile.role === 'apoio_extensao'}
        initialWeekKey={currentWeekKey}
        initialCompletedTasks={initialCompletedTasks}
      />
    </div>
  );
}
