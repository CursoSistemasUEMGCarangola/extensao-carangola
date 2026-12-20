-- ==============================================================================
-- MIGRATION 0006: E-MAIL PESSOAL PARA COMUNICAÇÕES AUTOMÁTICAS E MASP NA TRIGGER
-- Portal de Extensão Universitária - UEMG Unidade Carangola
-- ==============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS personal_email TEXT;

COMMENT ON COLUMN public.profiles.personal_email IS 'E-mail pessoal (Gmail/Outlook/etc.) utilizado para confirmação de cadastro, recuperação de senha e comunicações automáticas.';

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
    'participante' -- Regra Zero Trust: Ninguém se auto-cadastra como admin ou docente
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

NOTIFY pgrst, 'reload schema';
