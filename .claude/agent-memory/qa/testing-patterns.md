# Testing / Build Patterns — Vanguarda

## Build quebrado por *.stories.tsx (achado recorrente ate ser corrigido)

`tsconfig.json` na raiz inclui `**/*.tsx` sem excluir arquivos `*.stories.tsx`. O Next.js
(`next build`) roda type-check sobre todo o include do tsconfig, entao erros de tipo dentro de
`src/components/ui/*.stories.tsx` quebram o build de producao (`next build` falha com
"Failed to type check"), mesmo que o app em si (`src/app/**`) compile sem problemas.

Arquivos afetados (setup Storybook 10 / CSF3 com `satisfies Meta<typeof X>` ausente ou incompleto):
- `src/components/ui/input-otp.stories.tsx`
- `src/components/ui/resizable.stories.tsx` (prop `direction` nao existe no tipo `HTMLAttributes<HTMLDivElement>` usado no render)
- `src/components/ui/toggle-group.stories.tsx`
- `src/components/ui/form.stories.tsx`
- Hooks chamados dentro de `render: () => {...}` (nao e um componente/hook valido) disparam
  `react-hooks/rules-of-hooks` no ESLint em `calendar.stories.tsx`, `checkbox.stories.tsx`,
  `combobox.stories.tsx`, `command.stories.tsx`, `context-menu.stories.tsx`,
  `dropdown-menu.stories.tsx`, `slider.stories.tsx`.

`src/components/ui/sidebar.tsx` (primitivo, nao story) tem erro real de lint
`react-hooks/purity`: `Math.random()` chamado dentro de `useMemo` é considerado impuro pela
nova regra do React Compiler/eslint-plugin-react-hooks.

### Correcao sugerida (nao aplicar sem via DesignOps, pois mexe em `ui/`)
1. Excluir `**/*.stories.tsx` do `tsconfig.json` raiz (`"exclude": ["node_modules", "**/*.stories.tsx"]`)
   e criar um `tsconfig.storybook.json` proprio (extends do raiz, sem o exclude) apontado pelo
   `.storybook/main.ts`, para que o build de producao do Next.js pare de type-checkar stories.
2. Corrigir os stories para o formato CSF3 correto do Storybook 10 (`args` obrigatorio quando o
   tipo do componente exige, ou tipar o `Meta`/`StoryObj` com genericos abertos) e mover chamadas
   de hooks para dentro de um componente React nomeado (ex.: `function Demo() { ...hooks... }`)
   em vez de dentro da funcao `render` inline.
3. Trocar `Math.random()` em `sidebar.tsx` por um valor estavel (ex. `useId()` + hash, ou mover a
   geracao aleatoria para fora do render/memo, calculada uma vez no modulo ou via seed fixa).

## Ausencia de infraestrutura de testes

Nenhum Vitest/Playwright/RTL configurado a partir da auditoria de 2026-09-17. `package.json` nao
tem scripts `test`/`test:e2e`, nem devDependencies de teste. Cobertura efetiva: 0% (nao
mensuravel). Caminhos criticos sem cobertura: login, signup, logout, protecao de rotas
(middleware), upload de avatar, RLS de `profiles`.
