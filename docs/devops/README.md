# Governança DevOps — Portal de Extensão UEMG Carangola

A arquitetura do portal opera sob o princípio **Custo Zero** (Vercel Hobby + Supabase Free Tier), sem serviços pagos ou rotinas de *keepalive* artificiais.

## Procedimentos Operacionais
- **Migrações SQL:** Localizadas em `supabase/migrations/` (`0000` a `0004`), seguindo estritamente o Bloco Quádruplo DDL (`CREATE/ALTER` → `ENABLE RLS` → `GRANT` → `POLICY`).
- **Bootstrap Inicial:** Em ambientes recém-provisionados, execute `npx tsx scripts/bootstrap_initial_admin.ts` para criar o primeiro usuário `admin_extensao`.
- **Backup & Reidratação:** `/api/system/backup` (`GET` para exportação JSON + SHA-256; `POST` para reidratação transacional autenticada).
