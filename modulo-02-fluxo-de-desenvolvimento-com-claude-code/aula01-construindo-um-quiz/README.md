# Quiz Claude Code — Verdadeiro ou Falso

Quiz de verdadeiro ou falso sobre o Claude Code, em PT-BR. A especificação completa está em [`prd.md`](./prd.md).

**Status:** Fase 1 (domínio e banco de perguntas) implementada; falta a revisão humana do `data/questions.json`. Próxima: Fase 2, app jogável local.

## Requisitos

- Node.js ≥ 22

## Comandos

```bash
npm install                     # dependências
npx playwright install chromium # navegador dos testes E2E (só na primeira vez)

npm run dev           # servidor de desenvolvimento
npm run build         # tsc -b + vite build
npm run preview       # serve o build
npm run lint          # oxlint
npm run typecheck     # tsc -b
npm run format        # prettier --write
npm test              # Vitest (unidade, componentes e validação do banco)
npm run validate:questions  # só a validação do data/questions.json
npm run test:e2e      # Playwright contra o build, com VITE_DATA_SOURCE=local
```

## Variáveis de ambiente

Copie `.env.example` para `.env`. Em desenvolvimento, `VITE_DATA_SOURCE=local` dispensa o Supabase.
A chave `SUPABASE_SERVICE_ROLE_KEY` é só para o script de seed: nunca use o prefixo `VITE_` nela e nunca a envie para a Vercel.
