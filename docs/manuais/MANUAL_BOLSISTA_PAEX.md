# 📣 Manual Operacional — Bolsista PAEx/UEMG (20h Semanais)

> **Referência Institucional:** Edital PAEx nº 12/2026 (Processo SEI `2350.01.0019774/2026-86`)  
> **Vigência do Plano de Trabalho:** `01/04/2027` a `31/03/2028` (Relatório Final até `15/04/2028`)  
> **Carga Horária:** `20 horas semanais` sob supervisão da Coordenação de Extensão (NUPEX — UEMG Unidade Carangola)

Este manual orienta a atuação semanal do estudante bolsista vinculado ao **Programa Institucional de Apoio à Extensão (`PAEx/UEMG`)** na operação da Vitrine de Divulgação Científica, acessibilidade digital, apoio ao Seminário de Pesquisa e Extensão (PWA) e coleta de métricas institucionais.

---

## 🧭 Menu Dinâmico do Bolsista PAEx

- [1. Escopo Institucional e Regras de Ouro](#1-escopo-institucional-e-regras-de-ouro)
- [2. Distribuição das 20 Horas Semanais](#2-distribuição-das-20-horas-semanais)
- [3. Curadoria e Publicação na Vitrine de Divulgação Científica](#3-curadoria-e-publicação-na-vitrine-de-divulgação-científica)
- [4. Operação do Espaço do Seminário de Pesquisa e Extensão (PWA)](#4-operação-do-espaço-do-seminário-de-pesquisa-e-extensão-pwa)
- [5. Revisão de Acessibilidade (WCAG 2.1 AA / eMAG) e Privacidade (LGPD)](#5-revisão-de-acessibilidade-wcag-21-aa--emag-e-privacidade-lgpd)
- [6. Coleta de Métricas, Frequência Mensal (SEI) e Relatório Final](#6-coleta-de-métricas-frequência-mensal-sei-e-relatório-final)

---

## 1. Escopo Institucional e Regras de Ouro

1. **Citação Obrigatória (`Item 11.1 do Edital`):** Toda peça de divulgação científica, cartaz QR Code ou socialização de resultados apoiada pelo programa deve exibir obrigatoriamente a menção **`PAEx/UEMG`**.
2. **Competência de Certificação de Bolsas (`Restrição nº 7 do PROJECT_DNA`):** O Portal de Extensão da Unidade Carangola emite certificados sob demanda apenas para **participantes/ouvintes** credenciados em ações homologadas no SIGA/SUAP. A certificação da bolsa do estudante e da coordenação PAEx é competência exclusiva da **PROEX/Reitoria**.
3. **Acoplamento Zero com o Seminário PWA:** O aplicativo do Seminário (`https://seminario-uemg-carangola.vercel.app/`) opera de forma independente. A integração no Portal ocorre estritamente pela rota `/seminario` (link HTTPS, cartaz QR Code A4 e guia de instalação mobile).

---

## 2. Distribuição das 20 Horas Semanais

A rotina operacional na Central `/admin/paex` divide-se em quatro frentes fixas e auditáveis:

| Frente Semanal | Carga | Entregas Principais |
| :--- | :---: | :--- |
| **1. Divulgação Científica e Popularização** | **6h / sem** | Redação e publicação de **2 a 4 peças/mês** em linguagem acessível articulando Extensão, Pesquisa, NAE/Inclusão, NIT/Inovação, AICI e Periódicos. |
| **2. Operação do Portal e Acessibilidade** | **6h / sem** | Revisão dos resumos públicos em `/eventos`, verificação de links HTTPS externos, teste de foco por teclado (`Tab`) e contraste mínimo `4.5:1`. |
| **3. Apoio ao Seminário PWA & Murais** | **4h / sem** | Higienização das planilhas CSV do cronograma do Seminário PWA e impressão/fixação dos cartazes QR Code A4 (`/seminario`) nos murais do campus. |
| **4. Métricas, Frequência SEI e Relatórios** | **4h / sem** | Exportação mensal do CSV agregado sem PII em `/admin/paex`, organização da frequência mensal SEI (até o **dia 15**) e consolidação do Relatório Final. |

---

## 3. Curadoria e Publicação na Vitrine de Divulgação Científica

1. Junto ao professor orientador/coordenador, acesse a rota **`/admin/paex`**.
2. Na seção **"3. Publicar Nova Peça de Divulgação Científica"**, preencha:
   - **Título Acessível:** Direto, claro e compreensível pela comunidade externa.
   - **Canal Principal:** Vitrine do Portal, Redes Sociais, Mural QR Code, Seminário PWA, Boletim ou Periódico.
   - **Vínculo Opcional:** Associe a peça a uma ação homologada para criar link direto para `/eventos/[id]`.
   - **Texto de Popularização Científica:** Explique o problema abordado e o benefício social/regional em linguagem cidadã (sem jargões herméticos).
   - **Eixos Intersetoriais:** Marque todos os núcleos articulados (`Extensão`, `Pesquisa`, `NAE / Inclusão`, `NIT / Inovação`, `AICI / Internacional`, `Periódicos`).
   - **Citação `PAEx/UEMG`:** Mantenha marcado o selo obrigatório do Item 11.1.
3. Confira a publicação imediatamente na vitrine pública **`/eventos`**.

---

## 4. Operação do Espaço do Seminário de Pesquisa e Extensão (PWA)

1. Acesse **`/seminario`** no Portal de Extensão.
2. Teste o link direto para `https://seminario-uemg-carangola.vercel.app/` e confirme o funcionamento offline no celular.
3. Clique em **"Imprimir Cartaz QR Code para Mural (A4)"** para gerar o cartaz institucional limpo (sem menus de tela) e afixe nos quadros de aviso, portarias e auditórios da Unidade Carangola.
4. Oriente estudantes e visitantes a utilizarem as instruções de **"Adicionar à Tela de Início"** (Android e iOS) descritas na página.

---

## 5. Revisão de Acessibilidade (WCAG 2.1 AA / eMAG) e Privacidade (LGPD)

* **Teste de Teclado:** Navegue pelas páginas `/`, `/eventos` e `/seminario` usando apenas a tecla `Tab`. O botão **"Pular para o conteúdo principal"** deve aparecer no topo esquerdo no primeiro `Tab`.
* **Proteção LGPD:** Nunca publique CPFs, telefones pessoais ou listas nominais não mascaradas em textos de divulgação científica ou planilhas públicas.
* **Modo Anônimo (`Item 7.5.1`):** Sempre que for capturar telas de `/admin/paex` para documentos de avaliação cega de editais, ative o botão **"Modo Anônimo (Submissão Item 7.5.1)"**.

---

## 6. Coleta de Métricas, Frequência Mensal (SEI) e Relatório Final

1. **Até o dia 10 de cada mês:** Acesse `/admin/paex` e clique em **"Exportar CSV (Sem PII)"** e **"Imprimir Relatório PROEX"** para entregar o resumo mensal de entregas ao professor orientador.
2. **Até o dia 15 de cada mês:** O professor orientador encaminha a declaração mensal de frequência do bolsista via **SEI-MG** conforme cronograma oficial do Edital (Item 12.1).
3. **Até 15/04/2028:** Consolidação anual dos indicadores acumulados (ações por eixo, peças publicadas, público atendido e apoio ao Seminário) para envio do Relatório Final a `editais.proex@uemg.br`.
