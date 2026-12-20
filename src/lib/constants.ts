import type {
  MandateRole,
  UserRole,
  AcademicSystemType,
  EventStatus,
  PolicyAxisType,
  DisseminationChannelType,
} from '@/types/database.types';

/**
 * Mapeamentos Institucionais O(1) para Rótulos Visuais
 * Elimina complexidade ciclomática e ternários em cascata no JSX.
 */
export const MANDATE_ROLE_LABELS: Record<MandateRole, string> = {
  coordenador_extensao: 'Coordenador de Extensão (NUPEX)',
  diretor_unidade: 'Diretor da Unidade Carangola',
  vice_diretor_unidade: 'Vice-Diretor da Unidade Carangola',
};

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  desativado: 'Desativado (Aguardando Ativação)',
  participante: 'Participante / Ouvinte',
  monitor: 'Monitor de Auditório',
  docente: 'Professor / Docente Proponente',
  apoio_extensao: 'Apoio à Extensão (NUPEX)',
  admin_extensao: 'Coordenação de Extensão',
};

export const ACADEMIC_SYSTEM_LABELS: Record<AcademicSystemType, string> = {
  siga: 'SIGA (Sistema Integrado de Gestão Acadêmica)',
  suap: 'SUAP (Sistema Unificado de Administração Pública)',
  sigaa: 'SIGAA (Sistema Integrado de Gestão de Atividades Acadêmicas)',
  outro: 'Outro Sistema Institucional Homologado',
};

export const EVENT_STATUS_LABELS: Record<EventStatus, { label: string; color: string }> = {
  rascunho: { label: 'Rascunho', color: 'bg-slate-100 text-slate-700' },
  submetido: { label: 'Aguardando Homologação', color: 'bg-amber-100 text-amber-800' },
  aprovado: { label: 'Homologado', color: 'bg-emerald-100 text-emerald-800' },
  em_andamento: { label: 'Em Andamento', color: 'bg-blue-100 text-blue-800' },
  encerrado: { label: 'Encerrado', color: 'bg-purple-100 text-purple-800' },
  rejeitado: { label: 'Retificação Necessária', color: 'bg-red-100 text-red-800' },
};

/**
 * Eixos Intersetoriais do Edital PAEx nº 12/2026 (Itens 2.3 a 2.7 e Barema 1.1)
 */
export const POLICY_AXIS_LABELS: Record<
  PolicyAxisType,
  { label: string; shortLabel: string; color: string }
> = {
  extensao: {
    label: 'Extensão Universitária & Cultura',
    shortLabel: 'Extensão',
    color: 'bg-uemg-blue-50 text-uemg-blue-800 border-uemg-blue-200',
  },
  pesquisa: {
    label: 'Pesquisa & Iniciação Científica',
    shortLabel: 'Pesquisa',
    color: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  nae_inclusao: {
    label: 'NAE — Assistência Estudantil, Inclusão & Ações Afirmativas',
    shortLabel: 'NAE / Inclusão',
    color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  nit_inovacao: {
    label: 'NIT — Inovação Tecnológica & Transferência de Tecnologia',
    shortLabel: 'NIT / Inovação',
    color: 'bg-amber-50 text-amber-900 border-amber-200',
  },
  aici_internacionalizacao: {
    label: 'AICI — Internacionalização & Cooperação Interinstitucional',
    shortLabel: 'AICI / Internacional',
    color: 'bg-cyan-50 text-cyan-900 border-cyan-200',
  },
  periodicos: {
    label: 'Periódicos Científicos & Produção Editorial',
    shortLabel: 'Periódicos',
    color: 'bg-purple-50 text-purple-800 border-purple-200',
  },
};

export const DISSEMINATION_CHANNEL_LABELS: Record<DisseminationChannelType, string> = {
  portal: 'Vitrine Editorial do Portal',
  redes_sociais: 'Redes Sociais Institucionais',
  mural_qrcode: 'Mural Físico / Cartaz QR Code',
  seminario_pwa: 'Seminário P&E (Aplicativo Oficial)',
  boletim_institucional: 'Boletim / Comunicado da Unidade',
  periodico_cientifico: 'Periódico Científico / Anais',
};

/**
 * Constantes de Conformidade Institucional — Edital PAEx nº 12/2026
 * Item 11.1: Citação obrigatória "PAEx/UEMG"
 * Regra de Acoplamento Zero: Integração exclusivamente por link HTTPS / QR Code
 */
export const PAEX_MANDATORY_CITATION = 'PAEx/UEMG';
export const SEMINARIO_PWA_URL =
  process.env.NEXT_PUBLIC_SEMINARIO_PWA_URL || 'https://seminario-uemg-carangola.vercel.app/';
export const SEMINARIO_REPO_URL =
  process.env.NEXT_PUBLIC_SEMINARIO_REPO_URL ||
  'https://github.com/CursoSistemasUEMGCarangola/seminario-uemg-carangola';

/**
 * Calcula dinamicamente a edição do Seminário de Pesquisa e Extensão da UEMG Carangola.
 * Referência histórica oficial: 2026 = 28ª edição (year - 1998).
 */
export function getSeminarioEdition(year: number = new Date().getUTCFullYear()): number {
  return year - 1998;
}
