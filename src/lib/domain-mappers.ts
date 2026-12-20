/**
 * Funções puras de mapeamento de domínio compartilhadas (DRY)
 * Centraliza resolução de períodos de sessões e snapshots de mandatos ativos.
 */

export interface SessionTimeSlice {
  start_time: string;
  end_time: string;
}

export interface RawMandateRecord {
  role: string;
  authority_name: string;
  masp: string;
  official_act?: string | null;
}

export interface ResolvedMandateSnapshot {
  coordinator: {
    name: string;
    roleTitle: string;
    masp: string;
    officialAct: string;
  };
  director: {
    name: string;
    roleTitle: string;
    masp: string;
    officialAct: string;
  };
}

/**
 * Determina de forma pura a menor data de início e a maior data de término a partir das sessões do evento.
 */
export function resolveEventDateRange(
  sessions: SessionTimeSlice[] | null | undefined,
  fallbackIso: string
): { startDate: string; endDate: string } {
  if (!Array.isArray(sessions) || sessions.length === 0) {
    return { startDate: fallbackIso, endDate: fallbackIso };
  }

  const starts = sessions
    .map((s) => s.start_time)
    .filter(Boolean)
    .sort();
  const ends = sessions
    .map((s) => s.end_time)
    .filter(Boolean)
    .sort();

  return {
    startDate: starts[0] || fallbackIso,
    endDate: ends[ends.length - 1] || starts[starts.length - 1] || fallbackIso,
  };
}

/**
 * Monta o snapshot temporal padronizado das autoridades vigentes com fallback institucional seguro.
 */
export function resolveMandateAuthorities(
  activeMandates: RawMandateRecord[] | null | undefined
): ResolvedMandateSnapshot {
  const list = Array.isArray(activeMandates) ? activeMandates : [];
  const coordinator = list.find((m) => m.role === 'coordenador_extensao');
  const director = list.find((m) => m.role === 'diretor_unidade');

  return {
    coordinator: {
      name: coordinator?.authority_name || 'Prof. Coordenador de Extensão',
      roleTitle: 'Coordenador de Extensão (NUPEX)',
      masp: coordinator?.masp || '1.234.567-8',
      officialAct: coordinator?.official_act || 'Portaria UEMG Carangola nº 01/2026',
    },
    director: {
      name: director?.authority_name || 'Prof. Diretor da Unidade Carangola',
      roleTitle: 'Diretor da Unidade Acadêmica',
      masp: director?.masp || '8.765.432-1',
      officialAct: director?.official_act || 'Resolução CONUN/UEMG nº 123/2025',
    },
  };
}
