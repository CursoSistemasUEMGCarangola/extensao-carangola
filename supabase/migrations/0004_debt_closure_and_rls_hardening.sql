-- ==============================================================================
-- MIGRATION 0004: FECHAMENTO DE DÉBITOS, CHECKLIST PAEX 20H & HARDENING RLS
-- Portal de Extensão Universitária - UEMG Unidade Carangola
-- Regra Inviolável: Bloco Quádruplo (CREATE/ALTER -> ENABLE RLS -> GRANTS -> POLICIES)
-- ==============================================================================

-- 1. REMOÇÃO DEFINITIVA DO KEEPALIVE (Decisão arquitetural do projeto)
DROP TABLE IF EXISTS public.keepalive CASCADE;

-- 2. NOVA TABELA: PAEX_WEEKLY_CHECKLISTS (Persistência do Plano Semanal de 20h)
CREATE TABLE IF NOT EXISTS public.paex_weekly_checklists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  week_key VARCHAR(16) NOT NULL,
  operator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  completed_tasks TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT unique_paex_week_operator UNIQUE (week_key, operator_id)
);

COMMENT ON TABLE public.paex_weekly_checklists IS 'Persistência semanal (ISO Week) do checklist operacional de 20h/semana do bolsista e coordenação PAEx 12/2026';

ALTER TABLE public.paex_weekly_checklists ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.paex_weekly_checklists TO authenticated;
GRANT ALL ON TABLE public.paex_weekly_checklists TO service_role;

DROP POLICY IF EXISTS "Operador gerencia seu proprio checklist semanal PAEx" ON public.paex_weekly_checklists;
CREATE POLICY "Operador gerencia seu proprio checklist semanal PAEx" ON public.paex_weekly_checklists
  FOR ALL TO authenticated
  USING (
    operator_id = auth.uid()
    OR public.current_user_has_role(ARRAY['admin_extensao']::public.user_role[])
  )
  WITH CHECK (
    operator_id = auth.uid()
    OR public.current_user_has_role(ARRAY['admin_extensao']::public.user_role[])
  );

-- 3. HARDENING RLS: REVOGAÇÃO DE CERTIFICADOS (admin_extensao)
DROP POLICY IF EXISTS "Apenas coordenacao revoga certificados" ON public.certificates;
CREATE POLICY "Apenas coordenacao revoga certificados" ON public.certificates
  FOR UPDATE TO authenticated
  USING (
    public.current_user_has_role(ARRAY['admin_extensao']::public.user_role[])
  )
  WITH CHECK (
    public.current_user_has_role(ARRAY['admin_extensao']::public.user_role[])
  );

-- 4. HARDENING RLS: LOGS DE AUDITORIA (INSERT para auditoria/retificação + SELECT para docente autor)
DROP POLICY IF EXISTS "Logs de auditoria visiveis por administradores" ON public.event_audit_logs;
DROP POLICY IF EXISTS "Logs de auditoria visiveis por admin ou docente autor" ON public.event_audit_logs;
CREATE POLICY "Logs de auditoria visiveis por admin ou docente autor" ON public.event_audit_logs
  FOR SELECT TO authenticated
  USING (
    public.current_user_has_role(ARRAY['admin_extensao']::public.user_role[])
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_audit_logs.event_id
        AND e.coordinator_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Equipe autorizada registra logs de auditoria" ON public.event_audit_logs;
CREATE POLICY "Equipe autorizada registra logs de auditoria" ON public.event_audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    auditor_id = auth.uid()
    AND public.current_user_has_role(ARRAY['admin_extensao', 'docente']::public.user_role[])
  );

-- 5. HARDENING RLS: IMPEDIR AUTO-APROVAÇÃO DE EVENTOS POR DOCENTE VIA POSTGREST
DROP POLICY IF EXISTS "Apenas coordenacao altera status de homologacao" ON public.events;
CREATE POLICY "Apenas coordenacao altera status de homologacao" ON public.events
  FOR UPDATE TO authenticated
  USING (
    coordinator_id = auth.uid()
    OR public.current_user_has_role(ARRAY['admin_extensao']::public.user_role[])
  )
  WITH CHECK (
    public.current_user_has_role(ARRAY['admin_extensao']::public.user_role[])
    OR (
      coordinator_id = auth.uid()
      AND status IN ('rascunho', 'submetido', 'encerrado')
    )
  );

NOTIFY pgrst, 'reload schema';
