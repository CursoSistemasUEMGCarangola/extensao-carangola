-- ==============================================================================
-- MIGRATION 0005: INCLUSÃO DE VICE-DIREÇÃO NA GESTÃO DE MANDATOS
-- Portal de Extensão Universitária - UEMG Unidade Carangola
-- ==============================================================================

ALTER TYPE public.mandate_role ADD VALUE IF NOT EXISTS 'vice_diretor_unidade';

NOTIFY pgrst, 'reload schema';
