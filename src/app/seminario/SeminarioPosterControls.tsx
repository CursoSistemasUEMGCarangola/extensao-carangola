'use client';

import { useState } from 'react';
import { Check, Copy, Printer } from 'lucide-react';

interface SeminarioPosterControlsProps {
  pwaUrl: string;
}

export function SeminarioPosterControls({ pwaUrl }: SeminarioPosterControlsProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(pwaUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handlePrintPoster = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 no-print">
      <button
        type="button"
        onClick={handlePrintPoster}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-uemg-blue-700 hover:bg-uemg-blue-800 text-white font-bold text-xs shadow-sm transition-colors focus-visible:ring-2 focus-visible:ring-uemg-blue-600"
      >
        <Printer className="w-4 h-4" aria-hidden="true" />
        Imprimir Cartaz QR Code para Mural (A4)
      </button>

      <button
        type="button"
        onClick={handleCopy}
        aria-live="polite"
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs border border-slate-300 transition-colors focus-visible:ring-2 focus-visible:ring-uemg-blue-600"
      >
        {copied ? (
          <>
            <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            Link Copiado!
          </>
        ) : (
          <>
            <Copy className="w-4 h-4" aria-hidden="true" />
            Copiar Link do PWA
          </>
        )}
      </button>
    </div>
  );
}
