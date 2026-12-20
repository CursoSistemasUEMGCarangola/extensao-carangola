import Link from 'next/link';
import { requirePageAuth } from '@/lib/auth/rbac';
import { createAdminClient } from '@/lib/supabase/server';
import { logoutAction } from '@/app/actions/auth';
import { USER_ROLE_LABELS } from '@/lib/constants';
import type { UserRole } from '@/types/database.types';
import {
  Award,
  BookOpen,
  Database,
  LogOut,
  Megaphone,
  PlusCircle,
  QrCode,
  ShieldCheck,
  Users,
} from 'lucide-react';

interface NavItem {
  href: string;
  label: string;
  roles: UserRole[];
  icon: React.ReactNode;
}

const DASHBOARD_NAV_ITEMS: NavItem[] = [
  {
    href: '/auditoria',
    label: 'Auditoria & SEI',
    roles: ['admin_extensao'],
    icon: <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    href: '/docente',
    label: 'Ações & Eventos',
    roles: ['admin_extensao', 'apoio_extensao', 'docente'],
    icon: <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    href: '/docente/nova-acao',
    label: 'Cadastrar Evento',
    roles: ['admin_extensao', 'apoio_extensao', 'docente'],
    icon: <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    href: '/admin/usuarios',
    label: 'Usuários & Perfis',
    roles: ['admin_extensao'],
    icon: <Users className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    href: '/admin/mandatos',
    label: 'Mandatos',
    roles: ['admin_extensao'],
    icon: <Award className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    href: '/admin/certificados',
    label: 'Certificados',
    roles: ['admin_extensao', 'apoio_extensao'],
    icon: <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    href: '/admin/paex',
    label: 'Central PAEx',
    roles: ['admin_extensao', 'apoio_extensao', 'docente'],
    icon: <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    href: '/admin/dados',
    label: 'Dados & Backup',
    roles: ['admin_extensao'],
    icon: <Database className="w-3.5 h-3.5" aria-hidden="true" />,
  },
  {
    href: '/monitor/checkin',
    label: 'Check-in Auditório',
    roles: ['admin_extensao', 'apoio_extensao', 'docente', 'monitor'],
    icon: <QrCode className="w-3.5 h-3.5" aria-hidden="true" />,
  },
];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requirePageAuth(['admin_extensao', 'apoio_extensao', 'docente', 'monitor']);
  const visibleItems = DASHBOARD_NAV_ITEMS.filter((item) => item.roles.includes(profile.role));

  let pendingUsersCount = 0;
  if (profile.role === 'admin_extensao') {
    const adminDb = createAdminClient();
    const { count } = await (adminDb.from('profiles') as any)
      .select('id', { count: 'exact', head: true })
      .eq('role', 'desativado');
    pendingUsersCount = count ?? 0;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-slate-900 text-slate-100 border-b border-slate-800 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <nav
            aria-label="Menu da área restrita"
            className="flex flex-wrap items-center gap-1.5"
          >
            {visibleItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-800 transition-colors focus-visible:ring-2 focus-visible:ring-uemg-gold"
              >
                {item.icon}
                <span>{item.label}</span>
                {item.href === '/admin/usuarios' && pendingUsersCount > 0 && (
                  <span
                    aria-label={`${pendingUsersCount} usuário(s) aguardando ativação`}
                    title={`${pendingUsersCount} usuário(s) aguardando ativação`}
                    className="ml-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold leading-none shadow-sm"
                  >
                    {pendingUsersCount}
                  </span>
                )}
              </Link>
            ))}
          </nav>

          <div className="flex items-center justify-between lg:justify-end gap-3 text-xs border-t border-slate-800 pt-2 lg:border-t-0 lg:pt-0">
            <div className="text-slate-300 truncate max-w-[260px]">
              <span className="font-semibold text-white">{profile.full_name}</span>
              <span className="text-slate-400 ml-1.5">
                ({USER_ROLE_LABELS[profile.role] || profile.role})
              </span>
            </div>

            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-red-900/70 text-slate-200 hover:text-white border border-slate-700 font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-uemg-gold"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Sair
              </button>
            </form>
          </div>
        </div>
      </div>

      {children}
    </div>
  );
}
