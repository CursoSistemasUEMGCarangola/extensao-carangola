/**
 * Script idempotente de bootstrap do primeiro Coordenador de Extensão (admin_extensao)
 * para ambientes recém-provisionados sem usuários em auth.users / public.profiles.
 *
 * Uso: npx tsx scripts/bootstrap_initial_admin.ts
 */
import { createClient } from '@supabase/supabase-js';
import { randomBytes } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf-8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = val;
  }
}

async function main() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error('NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY ausente em .env.local.');
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { count, error: countError } = await supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('role', 'admin_extensao');

  if (countError) {
    console.error('Erro ao consultar perfis:', countError.message);
    process.exit(1);
  }

  if ((count ?? 0) > 0) {
    console.log('Já existe ao menos um admin_extensao provisionado. Nenhuma alteração necessária.');
    process.exit(0);
  }

  const email = process.env.BOOTSTRAP_ADMIN_EMAIL || 'extensao.carangola@uemg.br';
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD || `Uemg@${randomBytes(6).toString('hex')}!`;
  const fullName = process.env.BOOTSTRAP_ADMIN_NAME || 'Coordenação de Extensão UEMG Carangola';
  const cpf = process.env.BOOTSTRAP_ADMIN_CPF || '000.000.000-01';
  const masp = process.env.BOOTSTRAP_ADMIN_MASP || '1.000.000-1';

  const { data: created, error: createError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, cpf },
  });

  if (createError || !created.user) {
    console.error('Falha ao criar usuário no Auth:', createError?.message);
    process.exit(1);
  }

  const { error: profileError } = await supabase.from('profiles').upsert({
    id: created.user.id,
    email,
    full_name: fullName,
    cpf,
    masp,
    role: 'admin_extensao',
  });

  if (profileError) {
    console.error('Falha ao promover perfil para admin_extensao:', profileError.message);
    process.exit(1);
  }

  console.log('Bootstrap admin_extensao concluído com sucesso:');
  console.log(`  Email: ${email}`);
  console.log(`  Senha inicial: ${password}`);
  console.log('  Recomendação: altere ou crie novos usuários em /admin/usuarios após o primeiro login.');
}

main();
