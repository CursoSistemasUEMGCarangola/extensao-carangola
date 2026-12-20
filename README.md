# 🏛️ Portal de Extensão e Divulgação Científica — UEMG Unidade Carangola

[![Next.js](https://img.shields.io/badge/Next.js-16.5.3-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-087ea4?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9_Strict-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%7C_RLS-3ecf8e?style=for-the-badge&logo=supabase)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38bdf8?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Acessibilidade](https://img.shields.io/badge/WCAG_2.1_AA-eMAG-15803d?style=for-the-badge)](https://www.w3.org/TR/WCAG21/)
[![PWA Offline-First](https://img.shields.io/badge/PWA-Offline--First-orange?style=for-the-badge&logo=pwa)](https://developer.mozilla.org/pt-BR/docs/Web/Progressive_web_apps)
[![PAEx/UEMG](https://img.shields.io/badge/Apoio-PAEx%2FUEMG_12%2F2026-003366?style=for-the-badge)](https://www.uemg.br/)

Plataforma institucional *mobile-first* e de **custo financeiro zero** voltada à **divulgação científica acessível**, **articulação intersetorial de políticas universitárias**, **apoio ao Seminário de Pesquisa e Extensão (PWA)**, **credenciamento óptico offline em auditórios** e **emissão sob demanda de certidões de ouvintes com chancela tipográfica eletrônica** na **Universidade do Estado de Minas Gerais — Unidade Acadêmica de Carangola**.

---

## 📑 Sumário

- [Visão Geral e Escopo Institucional](#-visão-geral-e-escopo-institucional)
- [Conformidade Legal, Acessibilidade e Edital PAEx nº 12/2026](#-conformidade-legal-acessibilidade-e-edital-paex-nº-122026)
- [Arquitetura e Módulos do Ecossistema](#-arquitetura-e-módulos-do-ecossistema)
  - [1. Vitrine Editorial de Divulgação Científica e Articulação Intersetorial (`/eventos`)](#1-vitrine-editorial-de-divulgação-científica-e-articulação-intersetorial-eventos)
  - [2. Espaço Dedicado ao Seminário de Pesquisa e Extensão (`/seminario` — Acoplamento Zero)](#2-espaço-dedicado-ao-seminário-de-pesquisa-e-extensão-seminario--acoplamento-zero)
  - [3. Gate de Auditoria Multissistema (*The Hard Box*)](#3-gate-de-auditoria-multissistema-the-hard-box)
  - [4. PWA Offline-First de Credenciamento (`Ed25519` + `IndexedDB` + CRDT `LEAST`)](#4-pwa-offline-first-de-credenciamento-ed25519--indexeddb--crdt-least)
  - [5. Motor de Certificados sob Demanda (R$ 0,00 de Storage) e Validação LGPD](#5-motor-de-certificados-sob-demanda-r-000-de-storage-e-validação-lgpd)
  - [6. Central Operacional PAEx (`/admin/paex`), Desacoplamento SEI-MG e Cold Ledger](#6-central-operacional-paex-adminpaex-desacoplamento-sei-mg-e-cold-ledger)
- [Controle de Acesso Baseado em Papéis (RBAC Zero Trust)](#-controle-de-acesso-baseado-em-papéis-rbac-zero-trust)
- [Estrutura Real do Repositório](#-estrutura-real-do-repositório)
- [Guia de Instalação e Execução Local](#-guia-de-instalação-e-execução-local)
- [Scripts de Verificação, Build e Testes](#-scripts-de-verificação-build-e-testes)
- [Manuais por Ator e Documentação de Contingência](#-manuais-por-ator-e-documentação-de-contingência)
- [Expediente Institucional](#-expediente-institucional)

---

## 🎯 Visão Geral e Escopo Institucional

O **Portal de Extensão e Divulgação Científica da UEMG Unidade Carangola** elimina a fragmentação operacional de planilhas isoladas e o armazenamento oneroso de milhares de PDFs estáticos, oferecendo à comunidade acadêmica e à população da Zona da Mata Mineira um canal público unificado, acessível e resiliente a falhas de conectividade.

Concebido para operar nas camadas gratuitas sustentáveis (*Free Tiers* da Vercel e do Supabase) e alinhado às diretrizes do **NUPEX / Centro de Extensão** e do **Edital PAEx nº 12/2026 (PROEX/UEMG)**, o sistema integra sete fluxos contínuos:

1. **Submissão Docente Multissistema (`/docente/nova-acao`):** Cadastro de ações vinculadas ao registro corporativo oficial (`SIGA`, `SUAP`, `SIGAA` ou equivalente), com upload do espelho PDF, aceite sob o art. 299 do Código Penal, classificação nos 6 eixos institucionais da UEMG e resumo em linguagem cidadã acessível.
2. **Gate de Auditoria NUPEX (`/auditoria`):** Conferência lado a lado com verificação de Magic Bytes (`%PDF-`), checksum SHA-256 e trilha imutável em `event_audit_logs`.
3. **Vitrine Pública Editorial (`/eventos`):** Catálogo acessível de ações abertas, memória de resultados socializados e mural mensal de peças de popularização da ciência com crédito obrigatório **`PAEx/UEMG`**.
4. **Integração com o Seminário de Pesquisa e Extensão (`/seminario`):** Ponte institucional em *Acoplamento Zero* para o aplicativo PWA *offline-first* do Seminário (https://seminario-uemg-carangola.vercel.app/), com gerador de cartazes QR Code A4 para murais físicos e guia de instalação Android/iOS.
5. **Credenciamento Mobile Offline (`/monitor/checkin`):** Validação matemática local de credenciais assinadas com **Ed25519** (< 10 ms sem internet), persistência em `IndexedDB` e reconciliação monotônica CRDT.
6. **Certificação de Ouvintes sob Demanda (`/certificados/[regId]` e `/validar`):** Renderização vetorial A4 em memória com Chancela Tipográfica Eletrônica SEI-MG e consulta pública com mascaramento LGPD.
7. **Governança PAEx, SEI-MG e Soberania de Dados (`/admin/paex` e `/admin/dados`):** Acompanhamento das 20h semanais do bolsista, exportação de métricas agregadas Zero PII (com Modo Anônimo), pacotes *air-gapped* para o SEI-MG, backups JSON assinados e Cold Ledger offline perpétuo.

---

## ⚖️ Conformidade Legal, Acessibilidade e Edital PAEx nº 12/2026

| Marco Normativo / Diretriz | Aplicação Técnica no Ecossistema |
| :--- | :--- |
| **Edital PAEx nº 12/2026 & Resolução CONUN/UEMG nº 676/2025** | Suporte aos 6 eixos de políticas institucionais, curadoria mensal (2 a 4 peças/mês), rotina guiada de 20h/sem do bolsista, Modo Anônimo (Item 7.5.1), citação obrigatória **`PAEx/UEMG` (Item 11.1)** e trava expressa preservando como competência exclusiva da PROEX central a certificação de bolsas. |
| **WCAG 2.1 Nível AA & eMAG (Governo Digital)** | Link global de salto por teclado (*"Pular para o conteúdo principal"*), anéis de foco visíveis (`focus-visible:ring-2`), contraste mínimo `4.5:1`, landmarks semânticos, `aria-live` e descrições alternativas em imagens e QR Codes. |
| **Decreto Estadual nº 47.222/2017 & Lei Federal nº 14.063/2020** | Abolição total de imagens escaneadas de assinaturas manuscritas em favor da **Chancela Tipográfica de Autenticação Eletrônica** com snapshot imutável de mandatos (Nome, Cargo, MASP, Portaria), código verificador e hash SHA-256. |
| **Lei Federal nº 13.709/2018 (LGPD) & Lei nº 12.527/2011 (LAI)** | Transparência pública ativa combinada com mascaramento compulsório de CPF (`***.456.789-**`) e e-mail (`u***o@uemg.br`) em rotas públicas/pacotes SEI e contadores estatísticos **Zero PII** nos relatórios do PAEx. |
| **Art. 299 do Código Penal Brasileiro** | Carimbo permanente de aceite, timestamp UTC e endereço IP no ato de submissão docente do espelho corporativo de aprovação. |

---

## 🔬 Arquitetura e Módulos do Ecossistema

```mermaid
flowchart TD
    A["Docente Proponente"] -->|"1. Submete Ação + Espelho PDF + Resumo Acessível"| B["Gate de Auditoria NUPEX (/auditoria)"]
    B -->|"2. Magic Bytes %PDF- + Hash SHA-256 + RLS"| C[("Supabase PostgreSQL")]
    C -->|"3A. Ações & Peças Editoriais"| D["Vitrine de Divulgação Científica (/eventos)"]
    D <-->|"Acoplamento Zero (HTTPS + Cartaz QR A4)"| S["Seminário de P&E PWA (/seminario)"]
    D -->|"4. Inscrição Acessível WCAG 2.1 AA"| E["Credencial Assinada Ed25519 (Server-Only)"]
    E -->|"5. Leitura Offline + IndexedDB + CRDT LEAST"| F["Scanner PWA de Auditório (/monitor/checkin)"]
    F --> C
    C -->|"6. Renderização CSS Print (R$ 0,00 Storage)"| G["Certidão Tipográfica SEI-MG (/certificados)"]
    G -->|"7. Conferência Criptográfica Mascarada"| H["Validador Público LGPD (/validar)"]
    C -->|"8. Indicadores Zero PII + Rotina 20h"| P["Central PAEx 12/2026 (/admin/paex)"]
    C -->|"9. Soberania & Tramitação"| I["Pacote SEI-MG + Backup SHA-256 + Cold Ledger"]
```

### 1. Vitrine Editorial de Divulgação Científica e Articulação Intersetorial (`/eventos`)
- Filtro público acessível pelos **6 eixos institucionais** (*Extensão, Pesquisa, NAE/Inclusão, NIT/Inovação, AICI/Internacionalização e Periódicos Científicos*), por fase (*Inscrições Abertas* vs. *Memória & Resultados Socializados*) e por busca textual.
- Camada dupla de comunicação: preserva a ementa técnica homologada e destaca o **Resumo de Divulgação Científica em Linguagem Acessível**, metadados *OpenGraph* validados e chancela de fomento **`PAEx/UEMG`**.

### 2. Espaço Dedicado ao Seminário de Pesquisa e Extensão (`/seminario` — Acoplamento Zero)
- Integração estritamente desacoplada (sem compartilhamento de banco de dados ou fusão de código) com o aplicativo *offline-first* oficial do Seminário: https://seminario-uemg-carangola.vercel.app/ (repositório institucional público: https://github.com/CursoSistemasUEMGCarangola/seminario-uemg-carangola).
- Gera sob demanda via CSS Print o **Cartaz Institucional A4 com QR Code vetorial (`level="H"`)** para fixação nos murais físicos do campus e apresenta tutorial passo a passo de instalação (*"Adicionar à Tela de Início"*) para Android e iOS.

### 3. Gate de Auditoria Multissistema (*The Hard Box*)
- Desacoplado de um único sistema legado: suporta registros provenientes do `SIGA`, `SUAP`, `SIGAA` ou futuras plataformas institucionais (`registry_system` + `external_registry_id`).
- Defesa em profundidade no PostgreSQL: a trigger `trg_validate_certificate_compliance` aborta transacionalmente qualquer emissão de certidão caso o evento não possua código corporativo homologado ou status `aprovado`/`encerrado`.

### 4. PWA Offline-First de Credenciamento (`Ed25519` + `IndexedDB` + CRDT `LEAST`)
- **Isolamento Criptográfico Estrito:** A chave privada e a função `signCredential` residem exclusivamente no servidor (`src/lib/crypto/ed25519.server.ts`), enquanto o bundle do PWA (`src/lib/crypto/ed25519.ts`) embarca apenas a chave pública e o verificador matemático `verifyCredential`.
- **Persistência Protegida e Monotonicidade:** Leituras offline são gravadas em `IndexedDB` (`navigator.storage.persist()`) com válvula de exportação JSON de emergência e reconciliadas via `resolveEarliestTimestamp` (`LEAST`), preservando sempre a primeira entrada cronológica sem duplicar presenças.

### 5. Motor de Certificados sob Demanda (R$ 0,00 de Storage) e Validação LGPD
- **Zero-Storage de PDFs Gerados:** Nenhum certificado, relatório ou cartaz compilado é salvo em disco ou bucket; a renderização ocorre sob demanda via CSS Print vetorial A4.
- **Imutabilidade Histórica:** A trigger `trg_protect_certificate_history` impede adulteração retroativa de hashes, códigos ou snapshots de mandatos (`mandate_snapshot` em `JSONB`), permitindo apenas revogação administrativa motivada com tarja vermelha pública em `/validar/[code]`.

### 6. Central Operacional PAEx (`/admin/paex`), Desacoplamento SEI-MG e Cold Ledger
- **Operação Guiada e Métricas Zero PII:** Painel dedicado à publicação mensal de peças de divulgação científica, checklist das 20h semanais do bolsista, **Modo Anônimo (Item 7.5.1)** e exportação de relatórios/planilhas `.CSV` protegidos contra *CSV Formula Injection* (`sanitizeCsvCell`).
- **Soberania Perpétua:** Geração em 1 clique do Pacote de Protocolo SEI-MG (*air-gapped*), backup completo JSON assinado com SHA-256 (`/api/system/backup` protegido por `crypto.timingSafeEqual`) e exportação do `validador_offline.html` autocontido (*Cold Ledger*).

---

## 👥 Controle de Acesso Baseado em Papéis (RBAC Zero Trust)

Todas as rotas restritas são protegidas em dupla camada pelo Edge Proxy (`src/proxy.ts` + `src/lib/supabase/middleware.ts`) e por validação local `auth.getUser()` (`requireRole` / `requirePageAuth`) aliada a políticas RLS sem recursão (`current_user_has_role` `SECURITY DEFINER`):

| Papel Institucional | Escopo de Acesso no Ecossistema |
| :--- | :--- |
| **Público / Comunidade (`anon`)** | Vitrine científica (`/eventos`), espaço e cartaz do Seminário PWA (`/seminario`), inscrição em ações abertas, credencial QR Code, certidão sob demanda e consulta pública mascarada (`/validar`). |
| **`participante`** | Todos os recursos públicos + vínculo autenticado às suas inscrições e emissão titular de certidões. |
| **`monitor`** | Operação do scanner PWA de credenciamento offline (`/monitor/checkin`), sincronização em lote e exportação de contingência. |
| **`docente`** | Submissão de ações com espelho PDF e eixos PAEx (`/docente/nova-acao`), emissão de Pacote SEI das ações sob sua própria coordenação (anti-IDOR) e publicação/métricas na Central PAEx (`/admin/paex`). |
| **`admin_extensao`** | Gate de Auditoria (`/auditoria`), gestão de mandatos (`/admin/mandatos`), Central PAEx (`/admin/paex`), revogação motivada de certidões, vinculação de processos SEI, backups assinados e Cold Ledger (`/admin/dados`). |

---

## 📂 Estrutura Real do Repositório

```text
extensao-carangola/
├── .github/workflows/             # Workflow ativo supabase-keepalive.yml no GitHub Actions
├── .keepalive/                    # Rotinas auxiliares de manutenção de atividade
├── docs/
│   ├── contingencia/              # Protocolo físico do Cofre de Contingência
│   ├── devops/                    # Documentação e workflow supabase-keepalive.yml
│   └── manuais/                   # 5 Manuais dinâmicos por ator + Hub RBAC (README.md)
├── public/
│   ├── assets/images/             # Fotografias institucionais auditadas (OpenGraph e banners)
│   ├── assets/logos/              # Brasões e marcas oficiais UEMG / Extensão
│   ├── manifest.json              # Manifesto Web App instalável
│   └── sw.js                      # Service Worker para App Shell offline
├── scripts/
│   ├── test_certificate_immutability.ts  # Teste automatizado da trigger de imutabilidade
│   └── test_crdt_concurrency.ts          # Teste de concorrência monotônica CRDT
├── src/
│   ├── proxy.ts                   # Guarda antecipada de prefixos restritos no Edge (Next.js 16)
│   ├── app/
│   │   ├── layout.tsx             # Skip-link eMAG, metadataBase OpenGraph e cabeçalho/rodapé
│   │   ├── page.tsx               # Home institucional, ações abertas e destaque do Seminário PWA
│   │   ├── login/                 # Autenticação institucional Supabase Auth
│   │   ├── eventos/               # Vitrine de divulgação científica (/eventos) e inscrição/credencial (/eventos/[id])
│   │   ├── privacidade/           # Política de Privacidade institucional (LGPD)
│   │   ├── seminario/             # Espaço dedicado ao Seminário PWA + Cartaz QR Code A4
│   │   ├── sobre/                 # Página institucional Sobre o Portal
│   │   ├── termos-de-uso/         # Termos de Uso e responsabilidades administrativas
│   │   ├── certificados/[regId]/  # Renderização sob demanda A4 paisagem
│   │   ├── validar/               # Validação pública LGPD por código ou QR Code (/validar e /validar/[code])
│   │   ├── (dashboard)/
│   │   │   ├── admin/dados/       # Backup soberano JSON SHA-256 e Cold Ledger offline
│   │   │   ├── admin/mandatos/    # Gestão temporal das autoridades signatárias
│   │   │   ├── admin/paex/        # Central PAEx 12/2026 (Publicador, rotina 20h, CSV Zero PII e Modo Anônimo)
│   │   │   ├── auditoria/         # Gate de homologação NUPEX e modal de Pacote SEI-MG
│   │   │   ├── docente/           # Painel docente e formulário /docente/nova-acao
│   │   │   └── monitor/checkin/   # Scanner óptico PWA offline-first
│   │   ├── actions/               # Server Actions Zero Trust (auth, certificates, events, mandates, paex, registrations, sei)
│   │   └── api/                   # Route Handlers (/api/checkin/batch-sync, /api/system/backup, /api/system/cold-ledger)
│   ├── components/                # CertificateDocument, ElectronicSignatureStamp, SeiProtocolPackageModal, pwa/, ui/
│   ├── hooks/                     # useNetworkStatus (auto-sync ao restabelecer conexão)
│   ├── lib/
│   │   ├── auth/rbac.ts           # Guardiões requireRole, requireAuth, requirePageAuth e getCurrentProfile
│   │   ├── crypto/ed25519.ts      # Verificador matemático client-safe (chave pública)
│   │   ├── crypto/ed25519.server.ts # Assinatura Ed25519 isolada exclusivamente no servidor
│   │   ├── offline/indexedDb.ts   # Fila local persistente do PWA de auditório
│   │   ├── supabase/              # Clientes SSR (server.ts, client.ts, middleware.ts)
│   │   ├── constants.ts           # Dicionários institucionais O(1) e constantes PAEx / Seminário
│   │   ├── domain-mappers.ts      # Mapeadores puros DRY de datas de sessões e snapshots de mandatos
│   │   ├── server-utils.ts        # Extração segura de IP e validação Magic Bytes %PDF- + SHA-256
│   │   └── utils.ts               # Mascaramento LGPD, datas determinísticas UTC, sanitizeDatabaseError e sanitizeCsvCell
│   └── types/                     # database.types.ts (Relationships: []) e actions.ts (ActionResponse<T>)
└── supabase/
    ├── migrations/                # Pipeline DDL 0000 a 0003 (Bloco Quádruplo Pós-30 de Outubro)
    ├── promote_admin.sql          # Promoção idempotente do primeiro Coordenador (admin_extensao)
    └── seed.sql                   # Carga inicial idempotente de mandatos institucionais
```

---

## 🛠️ Guia de Instalação e Execução Local

### Pré-requisitos

- **Node.js** v22.x ou v24.x LTS
- **npm** v10+ ou v11+
- Projeto ativo no **Supabase** (PostgreSQL 15+)

### 1. Instalar Dependências

```bash
npm install
```

### 2. Configurar Variáveis de Ambiente

Copie o modelo `.env.example` para `.env.local` e preencha as credenciais do seu ambiente:

```bash
cp .env.example .env.local
```

```env
# Credenciais Públicas Supabase (Client & Server)
NEXT_PUBLIC_SUPABASE_URL="https://seu-projeto.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="sua-anon-ou-publishable-key"

# Segredo Restrito Supabase (Server-Only — NUNCA expor no cliente)
SUPABASE_SERVICE_ROLE_KEY="sua-service-role-ou-secret-key"

# Conexões Diretas PostgreSQL (Poolers para migrações)
DATABASE_URL="postgresql://postgres.seu-projeto:senha@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.seu-projeto:senha@aws-0-us-east-1.pooler.supabase.com:5432/postgres"

# Integração Desacoplada (Acoplamento Zero) — Seminário de Pesquisa e Extensão PWA
NEXT_PUBLIC_SEMINARIO_PWA_URL="https://seminario-uemg-carangola.vercel.app/"
NEXT_PUBLIC_SEMINARIO_REPO_URL="https://github.com/CursoSistemasUEMGCarangola/seminario-uemg-carangola"

# URL Canônica para Metadados OpenGraph (Opcional)
NEXT_PUBLIC_SITE_URL="https://extensao.carangola.uemg.br"

# Chaves Assimétricas Ed25519 para Credenciais Offline (Opcionais em dev; obrigatórias em produção)
NEXT_PUBLIC_ED25519_PUBLIC_KEY_HEX="sua-chave-publica-ed25519-32-bytes-hex"
ED25519_SECRET_KEY_HEX="sua-chave-privada-ed25519-64-bytes-hex"

# Token Secreto para Rotina Automatizada de Backup Soberano
SYSTEM_BACKUP_SECRET="gere-um-segredo-aleatorio-forte"
```

### 3. Executar Migrações do Banco de Dados (Bloco Quádruplo Pós-30/10)

No **SQL Editor** do Supabase (ou via conexão direta `DIRECT_URL`), aplique os scripts na ordem exata:

1. `supabase/migrations/0000_initial_schema.sql` (Tabelas centrais, RLS, GRANTs e triggers de fé pública/imutabilidade)
2. `supabase/migrations/0001_multi_system_and_auth_rbac.sql` (Desacoplamento multissistema SIGA/SUAP e trigger Zero Trust `handle_new_user`)
3. `supabase/migrations/0002_event_attachments_storage.sql` (Bucket privado `event-mirrors` e políticas de leitura/upload)
4. `supabase/migrations/0002_sei_integration_and_backup.sql` (Rastreabilidade SEI-MG e tabela `system_backups`)
5. `supabase/migrations/0003_paex_12_2026_compliance.sql` (Eixos intersetoriais, resumo acessível, citação `PAEx/UEMG`, tabela `dissemination_posts` e função anti-recursão RLS)
6. `supabase/seed.sql` (Carga inicial idempotente de mandatos)
7. `supabase/promote_admin.sql` (Após criar o usuário do Coordenador no Auth, promove seu perfil para `admin_extensao`)

### 4. Iniciar o Ambiente de Desenvolvimento

```bash
npm run dev
```

Acesse em `http://localhost:3000`.

---

## 🧪 Scripts de Verificação, Build e Testes

```bash
# 1. Verificação estrita de tipos TypeScript (tsc --noEmit)
npm run type-check

# 2. Compilação completa de produção (Next.js App Router — 0 erros / 0 warnings)
npm run build

# 3. Simulação de concorrência offline multi-monitores (CRDT Monotônico LEAST)
npx tsx scripts/test_crdt_concurrency.ts

# 4. Auditoria da trigger PostgreSQL de imutabilidade de certidões emitidas
npx tsx scripts/test_certificate_immutability.ts
```

---

## 📖 Manuais por Ator e Documentação de Contingência

Toda funcionalidade do ecossistema possui documentação operacional navegável por perfil:

- 🧭 [Hub Geral de Manuais e Matriz RBAC](docs/manuais/README.md)
- 🏛️ [Manual do Coordenador de Extensão (Administrador)](docs/manuais/MANUAL_COORDENADOR.md)
- 👨‍🏫 [Manual do Professor / Docente Proponente](docs/manuais/MANUAL_DOCENTE.md)
- 🎓 [Manual do Estudante, Participante e Comunidade Externa](docs/manuais/MANUAL_ESTUDANTE.md)
- 📱 [Manual do Monitor de Auditório (Scanner PWA Offline)](docs/manuais/MANUAL_MONITOR.md)
- 📣 [Manual Operacional do Bolsista PAEx/UEMG (20h Semanais)](docs/manuais/MANUAL_BOLSISTA_PAEX.md)
- 🔐 [Protocolo Físico do Cofre de Contingência & Passagem de Bastão](docs/contingencia/COFRE_DE_CONTINGENCIA.md)
- ⚙️ [Instruções de Keepalive Antidesligamento e Automação DevOps](docs/devops/README.md)

---

## 🏛️ Expediente Institucional

**Universidade do Estado de Minas Gerais (UEMG)**  
**Unidade Acadêmica de Carangola**  
Praça dos Estudantes, 23 — Santa Emília, Carangola - MG, CEP 36800-000  
*Centro de Extensão / Núcleo de Pesquisa e Extensão (NUPEX)*  
*Apoio Institucional às Ações de Divulgação Científica: **PAEx/UEMG***

> *"A extensão universitária é o elo transformador entre a produção acadêmica e o desenvolvimento social, cultural e sustentável do território."*
