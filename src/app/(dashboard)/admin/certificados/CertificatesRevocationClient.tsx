'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { revokeCertificateAction } from '@/app/actions/certificates';
import { formatDisplayDate } from '@/lib/utils';
import { StatusAlert } from '@/components/ui/StatusAlert';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { Ban, CheckCircle2, ExternalLink, Search, ShieldAlert } from 'lucide-react';

export interface AdminCertificateItem {
  id: string;
  validation_code: string;
  issued_at: string;
  is_revoked: boolean;
  revocation_reason: string | null;
  participant_name: string;
  participant_cpf_masked: string;
  event_title: string;
  external_registry_id: string;
  workload_hours: number;
}

interface CertificatesRevocationClientProps {
  certificates: AdminCertificateItem[];
}

export function CertificatesRevocationClient({ certificates }: CertificatesRevocationClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCert, setSelectedCert] = useState<AdminCertificateItem | null>(null);
  const [reason, setReason] = useState('');
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  const filteredCertificates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return certificates;
    return certificates.filter(
      (c) =>
        c.validation_code.toLowerCase().includes(q) ||
        c.participant_name.toLowerCase().includes(q) ||
        c.event_title.toLowerCase().includes(q) ||
        c.external_registry_id.toLowerCase().includes(q)
    );
  }, [certificates, searchTerm]);

  const handleRevoke = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCert) return;
    setStatus(null);

    const formData = new FormData();
    formData.set('certificateId', selectedCert.id);
    formData.set('reason', reason);

    startTransition(async () => {
      const res = await revokeCertificateAction(formData);
      if (!res.success) {
        setStatus({ type: 'error', message: res.error || 'Falha ao revogar certidão.' });
        return;
      }
      setStatus({
        type: 'success',
        message: `Certidão ${selectedCert.validation_code} revogada formalmente. A tarja de invalidade já está ativa na validação pública.`,
      });
      setSelectedCert(null);
      setReason('');
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      {status && (
        <StatusAlert
          variant={status.type}
          message={status.message}
          onClose={() => setStatus(null)}
        />
      )}

      {/* Barra de Busca */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-soft">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filtrar por código verificador (CAR-...), nome do participante, evento ou registro..."
            aria-label="Filtrar certidões expedidas"
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
          />
        </div>
        <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">
          {filteredCertificates.length} certidão(ões) listada(s)
        </span>
      </div>

      {/* Tabela de Certidões */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
              <tr>
                <th className="p-3.5">Código Verificador</th>
                <th className="p-3.5">Titular (LGPD)</th>
                <th className="p-3.5">Ação Extensionista</th>
                <th className="p-3.5">Emissão</th>
                <th className="p-3.5">Situação</th>
                <th className="p-3.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCertificates.length > 0 ? (
                filteredCertificates.map((cert) => (
                  <tr key={cert.id} className="hover:bg-slate-50">
                    <td className="p-3.5 font-mono font-bold text-uemg-blue-800 whitespace-nowrap">
                      {cert.validation_code}
                    </td>
                    <td className="p-3.5">
                      <p className="font-semibold text-slate-900">{cert.participant_name}</p>
                      <p className="text-[11px] font-mono text-slate-500">
                        CPF: {cert.participant_cpf_masked}
                      </p>
                    </td>
                    <td className="p-3.5 max-w-xs">
                      <p className="font-medium text-slate-800 truncate" title={cert.event_title}>
                        {cert.event_title}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Reg: {cert.external_registry_id} • {cert.workload_hours}h
                      </p>
                    </td>
                    <td className="p-3.5 text-slate-600 whitespace-nowrap">
                      {formatDisplayDate(cert.issued_at)}
                    </td>
                    <td className="p-3.5 whitespace-nowrap">
                      {cert.is_revoked ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-100 text-red-800 font-bold text-[11px]">
                          <Ban className="w-3 h-3" aria-hidden="true" />
                          Revogada
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          Válida
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                      <Link
                        href={`/validar/${cert.validation_code}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition-colors"
                      >
                        Validar
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </Link>
                      {!cert.is_revoked && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCert(cert);
                            setReason('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-semibold transition-colors"
                        >
                          <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                          Revogar
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    Nenhuma certidão encontrada para o filtro informado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Revogação Justificada */}
      {selectedCert && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleRevoke}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-5"
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-red-800 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                  Revogar Certidão Oficial
                </h2>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  Código: {selectedCert.validation_code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCert(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg px-2"
                aria-label="Fechar janela"
              >
                ✕
              </button>
            </div>

            <div className="text-xs bg-red-50 border border-red-200 rounded-xl p-3.5 text-red-900 space-y-1">
              <p>
                <strong>Titular:</strong> {selectedCert.participant_name}
              </p>
              <p>
                <strong>Ação:</strong> {selectedCert.event_title}
              </p>
              <p className="pt-1 text-red-700">
                Esta operação é irreversível e exibirá imediatamente a tarja de certidão revogada na consulta pública.
              </p>
            </div>

            <div>
              <label
                htmlFor="revocation_reason"
                className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1"
              >
                Justificativa Administrativa Obrigatória
              </label>
              <textarea
                id="revocation_reason"
                required
                minLength={5}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ex: Retificação cadastral por erro material na carga horária ou duplicidade de registro..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-xs text-slate-900 focus:ring-2 focus:ring-red-600 outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setSelectedCert(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
              >
                Cancelar
              </button>
              <LoadingButton
                type="submit"
                variant="danger"
                loading={isPending}
                loadingText="Revogando..."
                className="text-xs"
              >
                Confirmar Revogação
              </LoadingButton>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
