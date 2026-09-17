# QA Agent — Memory

> Memoria persistente do agente QA. Atualizar conforme padroes sao confirmados.

## Estado do projeto (confirmado em auditorias)

- **Sem infra de testes**: nenhum Vitest/Playwright/RTL/jest configurado (verificar package.json a cada auditoria — pode mudar).
- **`next build` pode falhar por causa de `*.stories.tsx`** dentro de `src/components/ui/`: o tsconfig raiz inclui `**/*.tsx` sem excluir stories, entao erros de tipo em stories (ex: Storybook CSF3 exigindo `args`, hooks chamados dentro de `render()`) quebram o build de producao. Ver `testing-patterns.md`.
- **Auth usa `getUser()` corretamente** em `src/lib/supabase/{server,client,middleware}.ts` e `src/middleware.ts` — nunca `getSession()`. Nao repetir esse achado como novidade, so confirmar que continua assim.
- **Queries Supabase usam `select()` seletivo** (`src/lib/supabase/queries/profiles.ts`) — nunca `select('*')`. Confirmar que continua.
- **Server Actions de auth (`login`/`signup` em `src/app/auth/actions.ts`) NAO validam input com Zod** — apesar de `zod` estar instalado como dependencia. Repetir esse achado ate ser corrigido.
- **`next.config.ts` nao tem headers de seguranca** (CSP, X-Frame-Options, HSTS, etc). Repetir ate ser corrigido.
- **`src/app/layout.tsx` tem `<html lang="en">`** mas todo o conteudo visivel (login/signup/dashboard) e em pt-BR. Deveria ser `lang="pt-BR"`.
- **RLS nao pode ser verificado neste ambiente**: nao ha pasta de migrations no repo (gerenciado via Supabase dashboard/MCP) e as tools disponiveis para o QA agent (Read/Write/Edit/Bash) nao incluem MCP do Supabase. Quando o MCP do Supabase estiver disponivel na sessao, rodar `list_tables` + verificar `rls_enabled` e policies diretamente.
- **Tokens de cor do DS tem contraste solido**: `--primary` (#77C5D5) vs `--primary-foreground` (#101010) ≈ 9.7:1; `--muted-foreground` (#5E5E5E) vs branco ≈ 6.5:1. Ambos passam AA. Nao re-auditar contraste dos tokens base a cada sessao, só de combinacoes novas.

## Regras de execucao confirmadas

- `npm audit` no projeto retorna so vulnerabilidades **low**, todas via devDependency `@storybook/nextjs` → `node-polyfill-webpack-plugin` → `crypto-browserify` → `elliptic`. Nao afeta runtime de producao (Storybook e dev-only). Nao é bloqueante, mas monitorar se vira high/critical.
- Rodar auditoria de qualidade com: `npx tsc --noEmit`, `npx eslint .`, `npx next build`, `npm audit --json`. Nenhum desses precisa de permissao especial no sandbox.
- Erros de lint/type em `src/components/ui/` (incluindo `*.stories.tsx`) NAO devem ser corrigidos pelo QA (regra inviolavel — governanca do DesignOps). Reportar e rotear para o agente DesignOps/Frontend.

## Arquivos de detalhe

- `testing-patterns.md` — detalhes do problema de build com stories.tsx e sugestao de correcao.
