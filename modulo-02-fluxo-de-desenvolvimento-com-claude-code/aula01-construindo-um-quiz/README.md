# Quiz Claude Code — Verdadeiro ou Falso

Quiz de verdadeiro ou falso sobre o Claude Code, em PT-BR. A especificação completa está em [`prd.md`](./prd.md).

**Status:** Fases 0 a 3 concluídas: o app roda em modo local (`VITE_DATA_SOURCE=local`) ou contra o Supabase (`VITE_DATA_SOURCE=supabase`). Próxima: Fase 4, deploy na Vercel.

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

npm run db:push       # aplica as migrations no projeto Supabase vinculado
npm run seed          # envia data/questions.json ao Supabase
npm run check:supabase  # checklist de segurança (PRD 12.5) contra o projeto real
```

## Variáveis de ambiente

Copie `.env.example` para `.env`. Em desenvolvimento, `VITE_DATA_SOURCE=local` dispensa o Supabase.
A chave `SUPABASE_SERVICE_ROLE_KEY` (secret) é só para os scripts locais: nunca use o prefixo `VITE_` nela e nunca a envie para a Vercel.

## Supabase

Pré-requisitos: um projeto no plano gratuito, com **Allow anonymous sign-ins** ligado (Authentication → Sign In / Providers), e o `.env` preenchido.

Na primeira vez, num terminal próprio (os comandos pedem login e a senha do banco):

```bash
npx supabase login
npx supabase link --project-ref <ref>   # o <ref> é o começo da URL: https://<ref>.supabase.co
```

Depois:

```bash
npm run db:push         # migrations em supabase/migrations/
npm run seed            # idempotente: insere, atualiza e desativa (nunca apaga)
npm run check:supabase  # cria 2 usuários anônimos de teste e os apaga no fim
```

- O front-end nunca lê tabelas: o RLS está ligado sem policies e todo acesso passa por funções RPC `security definer` (veja os comentários na migration `init`).
- Estatísticas por pergunta: no SQL Editor do dashboard, `select * from private.question_stats order by pct_correct;`.
- Esta versão da CLI mira o Supabase local por padrão; os comandos contra o projeto real precisam de `--remote` (o `npm run db:push` já passa).
