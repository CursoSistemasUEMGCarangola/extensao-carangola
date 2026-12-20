-- ==============================================================================
-- MIGRATION 0007: ROLE 'desativado' PARA SOLICITAÇÕES DE ACESSO PENDENTES
-- Portal de Extensão Universitária - UEMG Unidade Carangola
-- ==============================================================================

ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'desativado';

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, cpf, full_name, email, personal_email, masp, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'cpf', '000.000.000-00'),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'institutional_email', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'personal_email', NEW.email),
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'masp', '')), ''),
    'desativado' -- Regra Zero Trust: Toda solicitação nasce desativada até confirmação via @uemg.br
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

NOTIFY pgrst, 'reload schema';
