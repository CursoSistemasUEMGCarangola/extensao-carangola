'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateAndResubmitEventAction } from '@/app/actions/events';
import { ACADEMIC_SYSTEM_LABELS, POLICY_AXIS_LABELS, PAEX_MANDATORY_CITATION } from '@/lib/constants';
import type { AcademicSystemType, Event, PolicyAxisType } from '@/types/database.types';
import { StatusAlert } from '@/components/ui/StatusAlert';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { FileCheck, Send, Upload } from 'lucide-react';

interface EditEventFormProps {
  event: Event;
}

export function EditEventForm({ event }: EditEventFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedAxes, setSelectedAxes] = useState<PolicyAxisType[]>(
    event.policy_axes && event.policy_axes.length > 0 ? event.policy_axes : ['extensao']
  );
  const [paexAck, setPaexAck] = useState<boolean>(Boolean(event.paex_ack));
  const [termAccepted, setTermAccepted] = useState(false);
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  const togglePolicyAxis = (axis: PolicyAxisType) => {
    setSelectedAxes((prev) => {
      if (prev.includes(axis)) {
        return prev.length > 1 ? prev.filter((item) => item !== axis) : prev;
      }
      return [...prev, axis];
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);

    const formData = new FormData(e.currentTarget);
    formData.delete('policy_axes');
    selectedAxes.forEach((ax) => formData.append('policy_axes', ax));
    formData.set('paex_ack', paexAck ? 'true' : 'false');
    formData.set('legal_responsibility_accepted', termAccepted ? 'true' : 'false');
    if (selectedFile) {
      formData.set('mirror_pdf', selectedFile);
    }

    startTransition(async () => {
      const res = await updateAndResubmitEventAction(event.id, formData);
      if (!res.success) {
        setStatus({ type: 'error', message: res.error || 'Falha ao ressubmeter ação.' });
        return;
      }
      setStatus({
        type: 'success',
        message: 'Ação retificada e reenviada para o Gate de Auditoria com sucesso!',
      });
      router.push('/docente');
      router.refresh();
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200 shadow-soft p-6 sm:p-8 space-y-6"
    >
      {status && (
        <StatusAlert variant={status.type} message={status.message} onClose={() => setStatus(null)} />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label htmlFor="title" className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            Título da Ação Extensionista
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            defaultValue={event.title}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
          />
        </div>

        <div>
          <label htmlFor="registry_system" className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            Sistema de Registro
          </label>
          <select
            id="registry_system"
            name="registry_system"
            defaultValue={event.registry_system}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:ring-2 focus:ring-uemg-blue-600 outline-none"
          >
            {(Object.keys(ACADEMIC_SYSTEM_LABELS) as AcademicSystemType[]).map((sys) => (
              <option key={sys} value={sys}>
                {ACADEMIC_SYSTEM_LABELS[sys]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="external_registry_id" className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            Código / Nº de Registro
          </label>
          <input
            id="external_registry_id"
            name="external_registry_id"
            type="text"
            required
            defaultValue={event.external_registry_id}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
          />
        </div>

        <div>
          <label htmlFor="modality" className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            Modalidade
          </label>
          <select
            id="modality"
            name="modality"
            defaultValue={event.modality}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:ring-2 focus:ring-uemg-blue-600 outline-none"
          >
            <option value="presencial">Presencial</option>
            <option value="remoto">Remoto</option>
            <option value="hibrido">Híbrido</option>
          </select>
        </div>

        <div>
          <label htmlFor="workload_hours" className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            Carga Horária Total (h)
          </label>
          <input
            id="workload_hours"
            name="workload_hours"
            type="number"
            min={1}
            required
            defaultValue={event.workload_hours}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="location" className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            Local ou Link Oficial
          </label>
          <input
            id="location"
            name="location"
            type="text"
            required
            defaultValue={event.location || ''}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="public_summary" className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            Resumo de Divulgação Científica (Acessível)
          </label>
          <textarea
            id="public_summary"
            name="public_summary"
            rows={3}
            defaultValue={event.public_summary || ''}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="dissemination_url" className="block text-xs font-semibold text-slate-700 uppercase mb-1">
            Link de Divulgação Multiplataforma (HTTPS Opcional)
          </label>
          <input
            id="dissemination_url"
            name="dissemination_url"
            type="url"
            defaultValue={event.dissemination_url || ''}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-uemg-blue-600 outline-none"
          />
        </div>
      </div>

      <fieldset>
        <legend className="block text-xs font-semibold text-slate-700 uppercase mb-2">
          Eixos Intersetoriais PAEx 12/2026
        </legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(POLICY_AXIS_LABELS) as PolicyAxisType[]).map((axis) => {
            const checked = selectedAxes.includes(axis);
            return (
              <label
                key={axis}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                  checked
                    ? 'bg-uemg-blue-50 border-uemg-blue-600 text-uemg-blue-950 font-bold'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => togglePolicyAxis(axis)}
                  className="w-3.5 h-3.5 rounded text-uemg-blue-700"
                />
                <span>{POLICY_AXIS_LABELS[axis].shortLabel}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
        <input
          type="checkbox"
          checked={paexAck}
          onChange={(e) => setPaexAck(e.target.checked)}
          className="w-4 h-4 rounded text-uemg-blue-700"
        />
        <span>Incluir citação obrigatória {PAEX_MANDATORY_CITATION} (Item 11.1)</span>
      </label>

      <div className="space-y-2">
        <label htmlFor="mirror_pdf" className="block text-xs font-semibold text-slate-700 uppercase">
          Substituir Espelho Oficial em PDF (Opcional — mantém o atual se vazio)
        </label>
        <label
          htmlFor="mirror_pdf"
          className="border-2 border-dashed border-slate-300 hover:border-uemg-blue-500 rounded-xl p-4 flex items-center gap-3 cursor-pointer bg-slate-50"
        >
          {selectedFile ? (
            <FileCheck className="w-5 h-5 text-emerald-600" />
          ) : (
            <Upload className="w-5 h-5 text-slate-400" />
          )}
          <span className="text-xs font-medium text-slate-700">
            {selectedFile ? selectedFile.name : 'Clique para enviar um novo espelho PDF (máx. 10 MB)'}
          </span>
          <input
            id="mirror_pdf"
            type="file"
            accept="application/pdf"
            className="sr-only"
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
          />
        </label>
      </div>

      <label className="flex items-start gap-2.5 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          required
          checked={termAccepted}
          onChange={(e) => setTermAccepted(e.target.checked)}
          className="mt-0.5 w-4 h-4 rounded text-uemg-blue-700"
        />
        <span>
          Reafirmo sob as penas do Art. 299 do Código Penal a veracidade das informações retificadas e do espelho oficial anexo.
        </span>
      </label>

      <div className="flex justify-end">
        <LoadingButton type="submit" loading={isPending} loadingText="Ressubmetendo...">
          <Send className="w-4 h-4 mr-2" aria-hidden="true" />
          Ressubmeter para Auditoria NUPEX
        </LoadingButton>
      </div>
    </form>
  );
}
