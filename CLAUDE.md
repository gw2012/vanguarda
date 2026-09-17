# CLAUDE.md — Contexto do projeto Vanguarda

Este arquivo serve como fonte de verdade para o Claude Code sobre o projeto.

## Sobre o projeto

Vanguarda e uma aplicacao web fullstack moderna em fase inicial (greenfield).

## Stack definida

- **Framework:** Next.js com App Router
- **Linguagem:** TypeScript
- **UI:** React
- **Estilizacao:** Tailwind CSS
- **Auth:** Supabase Auth
- **Banco de dados:** Supabase (PostgreSQL)
- **Storage:** Supabase Storage
- **Runtime:** Node.js v25.6.0 / npm 11.8.0

## Comandos essenciais

```bash
npm run dev                 # Servidor de dev (http://localhost:3000)
npm run build                # Build de producao
npm run start                 # Serve o build de producao
npm run lint                   # ESLint (eslint-config-next core-web-vitals + typescript)
npm run typecheck               # tsc --noEmit sobre o app (exclui stories/testes/e2e)
npm run typecheck:test            # tsc --noEmit sobre testes/e2e/config
npm run typecheck:storybook         # tsc --noEmit sobre o setup do Storybook
npm test                              # Vitest (roda uma vez)
npm run test:watch                      # Vitest em watch mode
npm run test:coverage                     # Vitest com cobertura (v8) -> ./coverage
npm run test:e2e                            # Playwright (sobe `npm run dev` automaticamente)
npm run storybook                             # Storybook dev (porta 6006)
npm run build-storybook                         # Build estatico do Storybook
```

Rodar um unico teste:

```bash
npx vitest run src/app/auth/actions.test.ts     # um arquivo
npx vitest run -t "nome do teste"               # por nome
npx playwright test e2e/login.spec.ts           # um arquivo e2e
npx playwright test -g "nome do teste"          # por nome
```

**Cobertura (Vitest) e allowlist, nao "tudo em src/"** — `vitest.config.ts` lista explicitamente os arquivos instrumentados em `coverage.include` (hoje: actions de auth/dashboard, paginas login/signup, `storage.ts` e os middlewares). Um arquivo novo com teste so aparece no relatorio de cobertura se for adicionado a essa lista (ver `.claude/agent-memory/qa/testing-patterns.md`).

## Decisoes tecnicas tomadas

1. App Router (e nao Pages Router) — padrao moderno do Next.js
2. TypeScript — tipagem estatica para seguranca e DX
3. Tailwind CSS — estilizacao utilitaria
4. Supabase como BaaS unico (auth + db + storage) — simplifica infraestrutura
5. shadcn/ui como Design System base (new-york style, Radix UI, Tailwind CSS 4)
6. Separacao governanca/criacao do DS via agents DesignOps e Frontend
7. Componentes de negocio organizados em subpastas tematicas por dominio

## Convencoes

- Documentar decisoes aqui antes de implementar
- Manter `TASKS.md` atualizado a cada etapa concluida
- Variaveis de ambiente sensiveis nunca no repositorio (usar `.env.local`)
- Commits em portugues ou ingles (a definir com o usuario)

## Arquitetura de codigo

- **3 Supabase clients, um por contexto de execucao — nunca misturar:**
  - `src/lib/supabase/client.ts` — browser, para Client Components
  - `src/lib/supabase/server.ts` — Server Components/Server Actions, usa `cookies()` do `next/headers`
  - `src/lib/supabase/middleware.ts` — `updateSession()`, chamado por `src/middleware.ts` apenas para refresh de sessao
  - Todos tipados com `Database` (`src/lib/supabase/database.types.ts`); regenerar tipos ao alterar o schema (agente `devops` / skill `/db-migration`)

- **Protecao de rotas** em `src/middleware.ts`: roda `updateSession()`, depois checa auth so para prefixos em `protectedRoutes` (hoje so `/dashboard`) e redireciona para `/login?next=<path>` se nao houver usuario. Nova rota protegida = adicionar o prefixo a essa lista.

- **Server Actions concentram mutacoes** (`"use server"`, ex.: `src/app/auth/actions.ts`, `src/app/dashboard/actions.ts`): validar `FormData` com `zod` antes de chamar o Supabase; em erro, usar `redirect()` com mensagem via query string (nao lancar excecao para o form).

- **Acesso a dados** em `src/lib/supabase/queries/<dominio>.ts` (ex.: `profiles.ts`) e `src/lib/supabase/storage.ts`: sempre SELECT explicito de colunas, erros propagados com `throw error`.

- **RLS obrigatoria** em toda tabela/bucket novo, com policies por `auth.uid()` (ver migrations `create_profiles_table_with_rls`, `create_avatars_bucket_and_policies` como referencia). Migrations via skill `/db-migration`.

- **Security headers** globais (CSP, X-Frame-Options, HSTS etc.) definidos em `next.config.ts` — atualizar a CSP ao adicionar um dominio externo novo (fonts, imagens, APIs).

- **Alias de import:** `@/*` -> `src/*` (`tsconfig.json`).

- **Testes:**
  - Unit/integration: Vitest + Testing Library + jsdom, arquivos `*.test.ts(x)` colocados junto do codigo (`src/**/*.test.{ts,tsx}`)
  - E2E: Playwright em `e2e/`, sobe `npm run dev` automaticamente via `webServer`
  - Componentes: Storybook, `*.stories.tsx` junto de cada componente em `src/components/ui/`

- **Nota Next.js 16:** `middleware` esta deprecado em favor de `proxy`; `src/middleware.ts` ainda usa a API antiga (migrar quando decidido — ver `TASKS.md`).

## Performance Web

- Server Components como padrao (Client Components apenas com interatividade)
- `next/image` para imagens, `next/font` para fontes
- Minimizar bundle JS do client
- Queries Supabase com SELECT seletivo (nao `select('*')`)

### Core Web Vitals (alvos)

| Metrica | Alvo    |
|---------|---------|
| LCP     | < 2.5s  |
| CLS     | < 0.1   |
| INP     | < 200ms |

## Design System

### Arquitetura

O DS segue separacao de **governanca** (DesignOps) e **criacao** (Frontend):

```
GOVERNANCA (DesignOps)               CRIACAO (Frontend)
├── src/app/globals.css (tokens)     ├── src/components/<dominio>/*.tsx
├── src/components/ui/ (primitivos)  ├── src/app/**/page.tsx
├── ds-foundations (skill)           ├── src/app/**/layout.tsx
└── ds-components (skill)           └── Consome primitivos, nunca edita
```

### Stack do DS

- **Base:** shadcn/ui (new-york style) + Radix UI + Tailwind CSS 4
- **Tokens:** CSS variables em `globals.css` (hex + oklch para destructive)
- **Helper:** `cn()` em `src/lib/utils.ts` (clsx + tailwind-merge)
- **Fontes:** Outfit (display, uppercase) + Inter (body) + JetBrains Mono via next/font
- **Primary:** atmos (#77C5D5) — brand color principal
- **Icones:** lucide-react
- **Config:** `components.json` na raiz

### Estrutura de componentes

```
src/components/
├── ui/                    # Primitivos shadcn (GOVERNANCA — nao editar)
├── dashboard/             # Componentes do dominio dashboard
├── auth/                  # Componentes do dominio auth
├── shared/                # Componentes reutilizaveis entre dominios
└── ...                    # Novos dominios conforme necessidade
```

### Regras do DS

- Primitivos em `ui/` sao instalados via CLI (`npx shadcn@latest add`) — nunca editados manualmente
- Componentes de negocio ficam em subpastas tematicas por dominio
- Frontend nunca toca em `ui/` nem em tokens — usa `/ds-manage` para solicitar
- Tokens alterados apenas via DesignOps
- Skills `ds-foundations` e `ds-components` sao a documentacao viva do DS

### Comandos do DS

- `/ds-manage add <componente>` — instala primitivo shadcn via DesignOps
- `/ds-manage audit` — audita compliance do DS
- `/ds-manage update-tokens` — atualiza tokens
- `/new-component <Nome>` — cria componente de negocio via Frontend
- `/new-page <rota>` — cria pagina via Frontend

## Backlog — Fonte de verdade

O arquivo `docs/BACKLOG.md` e a **fonte de verdade** do projeto para desenvolvimento. Ele contem:

- **Epicos** (herdados do PRD) com status e prioridade
- **User Stories** no formato "Como [persona], quero [acao] para [beneficio]"
- **Tasks tecnicas** granulares por story, com estimativas em story points
- **Dependencias** entre stories
- **Sprints** organizadas com status de progresso

### Hierarquia de documentos

```
docs/BRIEFING.md   → Visao e requisitos brutos (input do PM)
docs/PRD.md        → Requisitos estruturados e epicos (input do SM)
docs/BACKLOG.md    → Stories e tasks prontas para execucao (FONTE DE VERDADE)
TASKS.md           → Tracking rapido de fases e marcos do projeto
```

### Regras de uso

1. **Inicio de sessao:** leia `docs/BACKLOG.md` para saber o que desenvolver a seguir
2. **Consulte `TASKS.md`** para contexto de fases e marcos ja concluidos
3. **Ao concluir uma story/task:** atualize o status no `BACKLOG.md` (e `TASKS.md` se relevante)
4. **Se o BACKLOG.md nao existir:** o workflow de planejamento ainda nao foi executado — use `/briefing` → `/prd` → `/backlog` → `/qa-gate`

### Workflows documentados

- **Planejamento:** `docs/WORKFLOW-PLANNING.md` — da ideia ao backlog
- **Desenvolvimento:** `docs/WORKFLOW-DEVELOPMENT.md` — do backlog ao deploy

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
