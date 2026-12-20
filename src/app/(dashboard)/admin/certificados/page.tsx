import { createAdminClient } from '@/lib/supabase/server';
import { requirePageAuth } from '@/lib/auth/rbac';
import { maskCPF } from '@/lib/utils';
import { CertificatesRevocationClient, type AdminCertificateItem } from './CertificatesRevocationClient';
import { ShieldAlert } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminCertificadosPage() {
  await requirePageAuth(['admin_extensao', 'apoio_extensao']);

  const adminDb = createAdminClient();
  const { data: rawCerts } = await (adminDb.from('certificates') as any)
    .select(
      `
      id,
      validation_code,
      issued_at,
      is_revoked,
      revocation_reason,
      registrations ( participant_name, participant_cpf ),
      events ( title, external_registry_id, workload_hours )
    `
    )
    .order('issued_at', { ascending: false })
    .limit(100);

  const certificates: AdminCertificateItem[] = ((rawCerts as any[]) || []).map((c) => ({
    id: c.id,
    validation_code: c.validation_code,
    issued_at: c.issued_at,
    is_revoked: Boolean(c.is_revoked),
    revocation_reason: c.revocation_reason || null,
    participant_name: c.registrations?.participant_name || 'Titular não identificado',
    participant_cpf_masked: maskCPF(c.registrations?.participant_cpf || ''),
    event_title: c.events?.title || 'Ação Extensionista',
    external_registry_id: c.events?.external_registry_id || 'N/A',
    workload_hours: Number(c.events?.workload_hours || 0),
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 text-red-800 text-xs font-semibold mb-2">
          <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
          Governança de Fé Pública (US 5.2.1)
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-uemg-blue-900 tracking-tight">
          Controle e Revogação de Certidões Expedidas
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Consulte certidões emitidas pelo portal e registre revogações formais com justificativa obrigatória. Certidões revogadas exibem tarja vermelha imediata em <code>/validar/[code]</code>.
        </p>
      </div>

      <CertificatesRevocationClient certificates={certificates} />
    </div>
  );
}
