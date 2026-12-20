-- ==============================================================================
-- MIGRATION 0008: ROLE 'apoio_extensao' (APOIO OPERACIONAL À EXTENSÃO)
-- Portal de Extensão Universitária - UEMG Unidade Carangola
-- ==============================================================================

ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'apoio_extensao';

-- Atualiza policy de revogação de certificados para incluir apoio_extensao
DROP POLICY IF EXISTS "Apenas coordenacao revoga certificados" ON public.certificates;
CREATE POLICY "Apenas coordenacao revoga certificados" ON public.certificates
  FOR UPDATE TO authenticated
  USING (
    public.current_user_has_role(ARRAY['admin_extensao', 'apoio_extensao']::public.user_role[])
  )
  WITH CHECK (
    public.current_user_has_role(ARRAY['admin_extensao', 'apoio_extensao']::public.user_role[])
  );

-- Atualiza policy de exclusão de peças de divulgação para incluir apoio_extensao
DROP POLICY IF EXISTS "Apenas coordenacao remove pecas de divulgacao" ON public.dissemination_posts;
CREATE POLICY "Apenas coordenacao remove pecas de divulgacao" ON public.dissemination_posts
  FOR DELETE TO authenticated
  USING (
    public.current_user_has_role(ARRAY['admin_extensao', 'apoio_extensao']::public.user_role[])
  );

NOTIFY pgrst, 'reload schema';
