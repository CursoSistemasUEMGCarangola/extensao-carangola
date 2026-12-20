-- ==============================================================================
-- MIGRATION 0003: CONFORMIDADE EDITAL PAEx Nº 12/2026 (DIVULGAÇÃO CIENTÍFICA,
-- ARTICULAÇÃO INTERSETORIAL, CITAÇÃO OBRIGATÓRIA PAEx/UEMG & MÉTRICAS)
-- Portal de Extensão Universitária - UEMG Unidade Carangola
-- Regra Inviolável: Bloco Quádruplo (CREATE/ALTER -> ENABLE RLS -> GRANTS -> POLICIES)
-- ==============================================================================

-- 1. FUNÇÃO AUXILIAR SECURITY DEFINER PARA CHECAGEM SEGURA DE PERFIL NO RLS
CREATE OR REPLACE FUNCTION public.current_user_has_role(allowed_roles public.user_role[])
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = ANY(allowed_roles)
  );
$$;

GRANT EXECUTE ON FUNCTION public.current_user_has_role(public.user_role[]) TO anon, authenticated, service_role;

-- Prevenção de recursão infinita (42P17) em consultas administrativas de perfis
DROP POLICY IF EXISTS "Perfis visiveis pelo proprio usuario ou admin" ON public.profiles;
CREATE POLICY "Perfis visiveis pelo proprio usuario ou admin" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    auth.uid() = id
    OR public.current_user_has_role(ARRAY['admin_extensao']::public.user_role[])
  );

-- 2. EVOLUÇÃO RETROCOMPATÍVEL DA TABELA PUBLIC.EVENTS (Articulação & Divulgação)
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS policy_axes TEXT[] NOT NULL DEFAULT ARRAY['extensao']::TEXT[],
  ADD COLUMN IF NOT EXISTS public_summary TEXT,
  ADD COLUMN IF NOT EXISTS dissemination_url TEXT,
  ADD COLUMN IF NOT EXISTS paex_ack BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.events
  DROP CONSTRAINT IF EXISTS chk_events_policy_axes;

ALTER TABLE public.events
  ADD CONSTRAINT chk_events_policy_axes CHECK (
    cardinality(policy_axes) >= 1
    AND policy_axes <@ ARRAY[
      'extensao',
      'pesquisa',
      'nae_inclusao',
      'nit_inovacao',
      'aici_internacionalizacao',
      'periodicos'
    ]::TEXT[]
  );

ALTER TABLE public.events
  DROP CONSTRAINT IF EXISTS chk_events_dissemination_url_https;

ALTER TABLE public.events
  ADD CONSTRAINT chk_events_dissemination_url_https CHECK (
    dissemination_url IS NULL OR dissemination_url ~ '^https://'
  );

COMMENT ON COLUMN public.events.policy_axes IS 'Eixos de articulação intersetorial conforme Edital PAEx nº 12/2026 (Extensão, Pesquisa, NAE, NIT, AICI, Periódicos)';
COMMENT ON COLUMN public.events.public_summary IS 'Resumo de divulgação científica em linguagem cidadã acessível à comunidade externa (Item 2.6 PAEx 12/2026)';
COMMENT ON COLUMN public.events.dissemination_url IS 'URL HTTPS externa para material multiplataforma, anais, periódico ou peça de popularização da ciência';
COMMENT ON COLUMN public.events.paex_ack IS 'Indica ação/resultado apoiado com citação institucional obrigatória PAEx/UEMG (Item 11.1 do Edital, vedada certificação local de bolsa conforme Restrição nº 7 PROJECT_DNA)';

-- Reconfirmação do Bloco Quádruplo em public.events
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.events TO authenticated;
GRANT SELECT ON TABLE public.events TO anon;
GRANT ALL ON TABLE public.events TO service_role;

-- 3. NOVA TABELA: DISSEMINATION_POSTS (Curadoria de Peças de Divulgação Científica — Meta 2 a 4/mês)
-- Bloco Quádruplo Passo 1: CREATE TABLE
CREATE TABLE IF NOT EXISTS public.dissemination_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 5),
  summary TEXT NOT NULL CHECK (char_length(trim(summary)) >= 15),
  channel VARCHAR(32) NOT NULL DEFAULT 'portal' CHECK (
    channel IN (
      'portal',
      'redes_sociais',
      'mural_qrcode',
      'seminario_pwa',
      'boletim_institucional',
      'periodico_cientifico'
    )
  ),
  policy_axes TEXT[] NOT NULL DEFAULT ARRAY['extensao']::TEXT[] CHECK (
    cardinality(policy_axes) >= 1
    AND policy_axes <@ ARRAY[
      'extensao',
      'pesquisa',
      'nae_inclusao',
      'nit_inovacao',
      'aici_internacionalizacao',
      'periodicos'
    ]::TEXT[]
  ),
  external_url TEXT CHECK (external_url IS NULL OR external_url ~ '^https://'),
  paex_ack BOOLEAN NOT NULL DEFAULT true,
  is_published BOOLEAN NOT NULL DEFAULT true,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

COMMENT ON TABLE public.dissemination_posts IS 'Acervo de peças de divulgação científica e comunicação institucional (meta operacional de 2 a 4 peças/mês do plano de trabalho PAEx 12/2026)';

-- Bloco Quádruplo Passo 2: ENABLE ROW LEVEL SECURITY
ALTER TABLE public.dissemination_posts ENABLE ROW LEVEL SECURITY;

-- Bloco Quádruplo Passo 3: GRANT EXPLÍCITO (Pós-30 de Outubro)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.dissemination_posts TO authenticated;
GRANT SELECT ON TABLE public.dissemination_posts TO anon;
GRANT ALL ON TABLE public.dissemination_posts TO service_role;

-- Bloco Quádruplo Passo 4: POLÍTICAS DECLARATIVAS DE RLS
DROP POLICY IF EXISTS "Pecas publicadas visiveis publicamente" ON public.dissemination_posts;
CREATE POLICY "Pecas publicadas visiveis publicamente" ON public.dissemination_posts
  FOR SELECT TO public
  USING (is_published = true);

DROP POLICY IF EXISTS "Equipe interna visualiza todas as pecas" ON public.dissemination_posts;
CREATE POLICY "Equipe interna visualiza todas as pecas" ON public.dissemination_posts
  FOR SELECT TO authenticated
  USING (
    public.current_user_has_role(ARRAY['admin_extensao', 'docente', 'monitor']::public.user_role[])
  );

DROP POLICY IF EXISTS "Docentes e coordenacao publicam pecas de divulgacao" ON public.dissemination_posts;
CREATE POLICY "Docentes e coordenacao publicam pecas de divulgacao" ON public.dissemination_posts
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_has_role(ARRAY['admin_extensao', 'docente']::public.user_role[])
  );

DROP POLICY IF EXISTS "Autor ou coordenacao atualiza pecas de divulgacao" ON public.dissemination_posts;
CREATE POLICY "Autor ou coordenacao atualiza pecas de divulgacao" ON public.dissemination_posts
  FOR UPDATE TO authenticated
  USING (
    author_id = auth.uid()
    OR public.current_user_has_role(ARRAY['admin_extensao']::public.user_role[])
  )
  WITH CHECK (
    author_id = auth.uid()
    OR public.current_user_has_role(ARRAY['admin_extensao']::public.user_role[])
  );

DROP POLICY IF EXISTS "Apenas coordenacao remove pecas de divulgacao" ON public.dissemination_posts;
CREATE POLICY "Apenas coordenacao remove pecas de divulgacao" ON public.dissemination_posts
  FOR DELETE TO authenticated
  USING (
    public.current_user_has_role(ARRAY['admin_extensao']::public.user_role[])
  );

-- Notifica o PostgREST para recarregar o schema cache imediatamente
NOTIFY pgrst, 'reload schema';
