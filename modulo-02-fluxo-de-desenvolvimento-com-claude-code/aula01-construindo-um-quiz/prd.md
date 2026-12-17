# PRD — Quiz Claude Code: Verdadeiro ou Falso

| Campo | Valor |
|---|---|
| Status | Pronto para desenvolvimento (v1.0) |
| Data | 2026-12-15 |
| Responsável | Felipe Sebben |
| Contexto | Trilha Claude Code — Módulo 02, Aula 01 |
| Pasta do projeto | `modulo-02-fluxo-de-desenvolvimento-com-claude-code/aula01-construindo-um-quiz/` |
| Branch | `modulo-02/aula01-quiz` |

---

## 0. Como usar este documento (para o Claude Code)

Este PRD é a especificação que o Claude Code vai consumir para construir o projeto.

- Implemente **uma fase por vez** (seção 13), na ordem. Cada fase termina com seus critérios de pronto passando.
- As decisões da seção 6 já foram tomadas no brainstorm: não reabra sem perguntar. Pontos ainda abertos estão na seção 16. Na dúvida, pergunte em vez de supor.
- **Conteúdo das perguntas**: o Claude Code muda rápido. Toda pergunta precisa ser conferida na documentação oficial **no momento em que for escrita** (seção 9.4), nunca só de memória.
- Prioridades: **P0** = MVP obrigatório; **P1** = importante, logo após o MVP; **P2** = desejável.
- Convenção de idioma: código (arquivos, variáveis, tipos, colunas, enums) em **inglês**; interface e conteúdo em **PT-BR**.

---

## 1. Resumo

Web app de quiz de **verdadeiro ou falso** sobre o Claude Code, em português, para um público misto: de pessoas de negócio que querem entender a ferramenta até devs avançados.

A pessoa escolhe um nível, responde 10 afirmações e, a cada resposta, vê se acertou, por quê e onde ler mais na documentação oficial. No fim, vê o placar por tema, revisa os erros, pode publicar a nota num ranking global com um apelido e consulta o histórico das rodadas anteriores. Tudo isso sem criar conta.

**Stack**: React + Vite + TypeScript no front-end, hospedado na Vercel; Supabase (Postgres + autenticação anônima) para correção no servidor, histórico, ranking e estatísticas das respostas.

---

## 2. Contexto e problema

- O Claude Code tem muitas camadas: do conceito ("o que é uma ferramenta agêntica?") até hooks, MCP, subagents e automação em CI. Quem começa não sabe o que não sabe; quem já usa raramente confere se o próprio modelo mental está certo.
- A documentação é extensa e feita para consulta, não para fixação. Um quiz curto com feedback imediato é uma forma rápida de testar e corrigir o entendimento.
- Verdadeiro ou falso é o formato de menor atrito: uma afirmação, duas opções, resposta em segundos. Serve ao público de negócio e, bem escrito, testa equívocos comuns em nível avançado.
- Para o autor, é também o projeto da aula: exercitar o fluxo de desenvolvimento com Claude Code (PRD → plano → implementação por fases → testes → deploy).

---

## 3. Objetivos e não-objetivos

### Objetivos

1. **Ensinar**: cada resposta vem com explicação e link para a fonte oficial. O quiz é ferramenta de aprendizado, não prova.
2. **Cobrir do básico ao avançado**: três níveis (Iniciante, Intermediário, Avançado) mais o modo Misto, em quatro temas.
3. **Mostrar onde estudar**: placar por tema e revisão dos erros ao fim de cada rodada.
4. **Dar motivo para voltar**: histórico pessoal e ranking global, sem exigir cadastro.
5. **Melhorar o conteúdo com dados**: registrar respostas de forma anônima para encontrar perguntas confusas ou óbvias demais.

### Não-objetivos

- Não é certificação nem avaliação formal.
- Não tem login, contas nem sincronização entre dispositivos (no MVP).
- Não gera perguntas com IA em tempo de execução: o banco é curado e versionado no git.
- Não é bilíngue: só PT-BR.

---

## 4. Público e personas

Público misto. As personas guiam o tom e a dificuldade de cada nível:

| Persona | Perfil | Nível típico | O que precisa |
|---|---|---|---|
| **Negócio / gestão** | Não técnico; avalia adotar Claude Code no time | Iniciante | Entender o que a ferramenta faz, onde roda, como se paga em alto nível, riscos e segurança |
| **Aluno(a) da Trilha** | Fazendo o curso; já instalou e usou o básico | Iniciante → Intermediário | Revisar o conteúdo das aulas e fixar conceitos |
| **Dev no dia a dia** | Usa Claude Code para programar | Intermediário | Confirmar como funcionam `CLAUDE.md`, permissões, plan mode, slash commands, git |
| **Tech lead / power user** | Customiza e automatiza | Avançado | Testar o modelo mental de hooks, MCP, skills, subagents, headless e CI |

---

## 5. Métricas de sucesso

Fonte: tabelas `rounds` e `answers` no Supabase (seção 11).

| Métrica | Meta inicial | Por quê |
|---|---|---|
| Taxa de conclusão (rodadas finalizadas ÷ iniciadas) | ≥ 70% | Rodada curta e sem atrito deve ser concluída |
| Rodadas por sessão anônima | ≥ 1,5 em média | Sinal de que vale jogar de novo ou outro nível |
| Acerto médio por nível | Iniciante 70–85%; Intermediário 60–75%; Avançado 50–65% | Calibra se cada nível está na dificuldade certa |
| Perguntas fora da curva | Nenhuma com < 25% ou > 95% de acerto após 30 respostas | < 25% sugere pergunta ambígua ou errada; > 95%, óbvia demais |
| Publicação no ranking | ≥ 20% das rodadas finalizadas | Engajamento com o ranking |

---

## 6. Decisões do brainstorm

| Tema | Decisão |
|---|---|
| Público | Misto (negócio → dev avançado) |
| Objetivo | Aprender: feedback imediato com explicação + link da documentação |
| Idioma | PT-BR; termos técnicos ficam em inglês (hooks, MCP, slash commands) |
| Temas | Fundamentos e negócio; Uso diário; Extensibilidade; Automação avançada |
| Níveis | A pessoa escolhe: Iniciante, Intermediário, Avançado ou Misto |
| Rodada | 10 perguntas sorteadas, sem timer |
| Fim da rodada | Placar por tema, revisão dos erros, histórico |
| Banco | 60 perguntas (20 por nível). Fonte da verdade: `data/questions.json` no repo, enviado ao Supabase por um script de seed |
| Stack | React + Vite + TypeScript |
| Hospedagem | Vercel (front-end) + Supabase (dados) |
| Dados no Supabase | Perguntas, respostas anônimas, histórico, ranking global |
| Login | Nenhum. O app cria uma sessão anônima do Supabase automaticamente; o histórico fica preso àquele navegador |
| Visual | Limpo, segue o tema claro/escuro do sistema |
| Testes | Vitest + Testing Library (unidade e componentes) e Playwright (ponta a ponta) |

---

## 7. Experiência do usuário

### 7.1 Fluxo

```
Início ──escolhe modo──▶ Pergunta 1..10 ──────────────▶ Resultado ──▶ Jogar de novo / Outro nível
  │                      (responde → feedback → próxima)     │
  ├──▶ Histórico ──▶ Resultado antigo                        └──▶ Publicar no ranking ──▶ Ranking
  └──▶ Ranking
```

### 7.2 Telas

**Início (`/`)**

- Título e uma frase sobre o quiz ("10 afirmações, verdadeiro ou falso, com explicação a cada resposta").
- Quatro cartões de modo: Iniciante, Intermediário, Avançado, Misto. Cada um com uma linha dizendo para quem é e quais temas cobre.
- Links para Histórico e Ranking.
- Rodapé: aviso de projeto não oficial (10.5) e nota de privacidade ("suas respostas são registradas de forma anônima para melhorar as perguntas").

**Pergunta (`/quiz/:mode`)**

- Progresso "Pergunta 3 de 10" com barra.
- Selos do tema e do nível.
- A afirmação em destaque.
- Dois botões grandes: **Verdadeiro** e **Falso**. Atalhos de teclado: `V` e `F`, ativos só enquanto o foco está no cartão da pergunta (ver 10.1).
- Depois de responder, os botões travam e aparece o feedback:
  - "Você acertou" / "Você errou", com ícone e cor (nunca só cor);
  - "A afirmação é **verdadeira**/**falsa**";
  - a explicação (1 a 3 frases);
  - o link "Ler na documentação ↗" (abre em nova aba);
  - o botão **Próxima** (ou **Ver resultado** na 10ª pergunta). Atalho: `Enter`, só quando o foco está no feedback ou no próprio botão; com o foco em outro link ou botão (ex.: "Ler na documentação"), o `Enter` faz só a ação daquele elemento.
- Não dá para mudar a resposta nem pular a pergunta.
- Sair no meio (voltar ao início) pede confirmação; a rodada fica como não finalizada.

**Resultado (`/resultado/:roundId`)**

- Nota "7 de 10" com uma mensagem por faixa:
  - 0–4: "Bom começo! Os temas abaixo mostram onde estudar."
  - 5–7: "Mandou bem! Revise os erros para fechar as lacunas."
  - 8–9: "Excelente! Que tal tentar o próximo nível?"
  - 10: "Gabaritou!"
- Placar por tema: acertos/total de cada tema presente na rodada (barra horizontal + número).
- Revisão dos erros: cada pergunta errada com a afirmação, a resposta certa, a explicação e o link.
- Ações: **Jogar de novo** (mesmo modo), **Escolher outro nível**, **Publicar no ranking**.
- Se a nota for ≥ 8 e o modo for Iniciante ou Intermediário, sugere o próximo nível.

**Publicar no ranking (modal na tela de resultado)**

- Campo de apelido: 3 a 20 caracteres; letras (com acento), números, espaço, `_` e `-`. O app lembra o último apelido usado.
- Aviso: "Seu apelido e sua nota ficarão públicos."
- Uma entrada por pessoa (sessão anônima) por modo, com a melhor nota. Publicar uma nota menor ou igual não muda nada, e o app avisa isso.

**Histórico (`/historico`)**

- Melhor nota por modo.
- Últimas 20 rodadas finalizadas: data, modo e nota. Clicar abre o resultado (`/resultado/:roundId`).
- Aviso: "Seu histórico fica salvo neste navegador. Se você limpar os dados do navegador, ele se perde."

**Ranking (`/ranking`)**

- Abas por modo: Iniciante, Intermediário, Avançado, Misto.
- Top 20: posição, apelido, nota e data. Desempate: quem atingiu a nota primeiro.
- Destaque na entrada da própria pessoa, se ela estiver no top 20.

### 7.3 Regras do jogo

- Rodada = 10 perguntas ativas, sem repetição dentro da rodada, em ordem aleatória.
- Modo de nível: sorteia 10 das 20 perguntas daquele nível.
- Modo Misto: 3 Iniciante + 4 Intermediário + 3 Avançado, embaralhadas.
- Pontuação: 1 ponto por acerto, nota de 0 a 10, sem penalidade por erro.
- A correção acontece **no servidor**: o front-end só recebe a resposta certa e a explicação depois que a pessoa responde. A nota do ranking é sempre a calculada no servidor.
- P2: evitar repetir as perguntas da última rodada da mesma pessoa no mesmo modo, quando houver perguntas suficientes.

---

## 8. Requisitos funcionais

| ID | Requisito | Prioridade | Critérios de aceite |
|---|---|---|---|
| RF-01 | Escolher modo na tela inicial | P0 | Os 4 modos estão visíveis; clicar inicia uma rodada daquele modo |
| RF-02 | Iniciar rodada | P0 | Retorna 10 perguntas sem duplicata, com a distribuição do modo (7.3), sem `answer` nem `explanation` no payload |
| RF-03 | Responder pergunta | P0 | Botões e atalhos V/F; a resposta é registrada uma única vez; os botões travam |
| RF-04 | Feedback imediato | P0 | Mostra acerto/erro, resposta certa, explicação e link; `aria-live` anuncia o resultado |
| RF-05 | Resultado da rodada | P0 | Nota, mensagem da faixa, placar por tema, revisão só das erradas |
| RF-06 | Jogar de novo / outro nível | P0 | Cada rodada faz um sorteio novo |
| RF-07 | Sessão anônima automática | P0 | Na primeira visita cria a sessão sem nenhuma tela; nas visitas seguintes reaproveita a mesma |
| RF-08 | Histórico | P0 | Lista as rodadas finalizadas da sessão; melhor nota por modo; abre um resultado antigo |
| RF-09 | Publicar no ranking | P0 | Valida o apelido; uma entrada por sessão e modo; só substitui por nota maior |
| RF-10 | Ver ranking | P0 | Top 20 por modo, desempate por data, destaque "você" |
| RF-11 | Registrar respostas anônimas | P0 | Toda resposta é gravada em `answers`; nenhum dado pessoal |
| RF-12 | Modo de dados local | P0 | Com `VITE_DATA_SOURCE=local` o app funciona sem Supabase (lê o JSON; histórico e ranking no `localStorage`). Usado em dev e nos testes |
| RF-13 | Estatísticas para o autor | P1 | View `question_stats` (% de acerto por pergunta) consultável no dashboard do Supabase, sem acesso público |
| RF-14 | Confirmar saída no meio da rodada | P1 | Diálogo de confirmação ao sair |
| RF-15 | Sugerir o próximo nível | P1 | Nota ≥ 8 em Iniciante/Intermediário mostra a sugestão |
| RF-16 | Evitar repetir a rodada anterior | P2 | O sorteio prioriza perguntas que a pessoa não viu na última rodada do modo |

---

## 9. Conteúdo: o banco de perguntas

### 9.1 Formato (`data/questions.json`)

Um array de objetos:

```json
{
  "id": "fun-002",
  "level": "beginner",
  "topic": "fundamentals",
  "statement": "Claude Code só pode ser usado dentro do VS Code.",
  "answer": false,
  "explanation": "Ele roda no terminal, no app desktop e na web, e também tem extensões para VS Code e JetBrains.",
  "sourceUrl": "https://code.claude.com/docs/en/overview",
  "verifiedAt": "2026-12-15"
}
```

| Campo | Tipo | Regra |
|---|---|---|
| `id` | string | Único, estável e nunca reutilizado. Formato `<prefixo>-<NNN>`, com prefixo pelo tema: `fun`, `day`, `ext`, `aut` |
| `level` | `"beginner" \| "intermediate" \| "advanced"` | |
| `topic` | `"fundamentals" \| "daily-use" \| "extensibility" \| "automation"` | |
| `statement` | string | 20–220 caracteres; uma única afirmação; pode ter código entre crases |
| `answer` | boolean | `true` = a afirmação é verdadeira |
| `explanation` | string | 40–400 caracteres; explica o porquê; nas falsas, diz o que é verdade |
| `sourceUrl` | string | `https://` em domínio oficial (lista em 9.4) |
| `verifiedAt` | string `YYYY-MM-DD` | Data em que foi conferida na fonte; não pode ser futura |

Rótulos na interface:

| Valor | Rótulo |
|---|---|
| `beginner` / `intermediate` / `advanced` / `mixed` | Iniciante / Intermediário / Avançado / Misto |
| `fundamentals` | Fundamentos e negócio |
| `daily-use` | Uso diário |
| `extensibility` | Extensibilidade |
| `automation` | Automação avançada |

Perguntas nunca são apagadas do banco de dados: tirar uma pergunta do JSON faz o seed marcá-la como `active = false`, o que preserva as respostas e o histórico antigos.

### 9.2 Distribuição (60 perguntas)

| Nível \ Tema | Fundamentos e negócio | Uso diário | Extensibilidade | Automação avançada | Total |
|---|---|---|---|---|---|
| Iniciante | 12 | 8 | 0 | 0 | 20 |
| Intermediário | 2 | 10 | 6 | 2 | 20 |
| Avançado | 0 | 2 | 10 | 8 | 20 |
| **Total** | **14** | **20** | **16** | **10** | **60** |

- Em cada nível, entre 40% e 60% das afirmações são verdadeiras (de 8 a 12 em 20).
- O teste de validação (12.2) checa esta matriz exatamente.

### 9.3 O que cada tema cobre

- **Fundamentos e negócio**: o que é o Claude Code e o que é um agente de código; onde ele roda (terminal, app desktop, web, IDEs); como se tem acesso (assinatura × cobrança por uso via API), em termos conceituais; casos de uso; o que ele faz sozinho e o que pede permissão; privacidade e segurança em alto nível; limites (pode errar, precisa de revisão humana).
- **Uso diário**: CLI e app desktop; slash commands comuns (`/init`, `/clear`, `/compact`, `/help`…); `CLAUDE.md` e memória; janela de contexto; modos de permissão e plan mode; menções com `@`; fluxo com git (branches, commits, PRs); retomar conversas.
- **Extensibilidade**: `settings.json` e seus escopos (usuário, projeto, local); hooks e seus eventos; MCP servers; skills; subagents; plugins; slash commands personalizados.
- **Automação avançada**: modo não interativo (`claude -p`) e formatos de saída; Agent SDK; GitHub Actions e CI; git worktrees e sessões em paralelo; execução em segundo plano.

### 9.4 Diretrizes de redação

1. **Uma ideia por afirmação**, verificável na documentação. Nada de juntar dois fatos com "e"/"ou" (fica meio verdadeiro, meio falso).
2. **Falsas plausíveis**: baseadas em equívocos comuns (ex.: "hooks são sugestões que o modelo pode ignorar"), não em detalhes trocados de propósito (uma letra errada num comando, um número alterado).
3. **Sem pegadinha de palavra**: nada de dupla negação. "Sempre", "nunca" e "apenas" podem aparecer, mas tanto em verdadeiras quanto em falsas, para não virarem pista.
4. **Evitar fatos voláteis**: preços, limites numéricos, versões e nomes de modelos ou de planos mudam. No tema de negócio, pergunte o conceito ("dá para usar com uma assinatura"), não o valor.
5. **Linguagem por nível**: Iniciante sem jargão (ou com o jargão explicado na explicação); Avançado pode usar termos técnicos livremente.
6. **A explicação ensina**: 1 a 3 frases; diz por que é verdadeira ou falsa e, nas falsas, qual é o comportamento real.
7. **Fonte oficial obrigatória**, em um destes domínios: `code.claude.com`, `docs.claude.com`, `docs.anthropic.com`, `support.claude.com`, `www.anthropic.com`, `modelcontextprotocol.io`. Prefira a página mais específica (com âncora, quando houver).
8. **Conferir antes de escrever**: ao gerar cada pergunta, o Claude Code abre a página da fonte, confirma a afirmação e registra a data em `verifiedAt`. Afirmação que não se confirma na fonte não entra.
9. **Revisão humana**: o responsável revisa o JSON antes do seed em produção.
10. Comandos, arquivos e flags vão entre crases (`CLAUDE.md`, `/init`, `claude -p`); a interface renderiza esses trechos como `<code>`.

Exemplos de formato e tom estão no Apêndice A.

---

## 10. Requisitos não funcionais

### 10.1 Acessibilidade (P0)

- WCAG 2.2 nível AA: contraste, foco visível, ordem de tabulação lógica.
- Jogável só com teclado (`V`, `F`, `Enter`, `Tab`).
- Atalhos de uma letra (`V`, `F`) atendem ao critério 2.1.4 (Character Key Shortcuts): funcionam só enquanto o foco está no cartão da pergunta, nunca de forma global, para que digitação ou entrada por voz não respondam por acidente.
- Feedback anunciado em região `aria-live="polite"`. O foco vai para o feedback depois da resposta e para a nova afirmação ao avançar.
- Acerto e erro indicados por texto + ícone, não só por cor.
- Respeitar `prefers-reduced-motion`.

### 10.2 Responsivo e visual (P0)

- Mobile-first; funciona de 360 px de largura até desktop. Botões V/F com área de toque ≥ 44 px.
- Tema claro/escuro via `prefers-color-scheme`, com variáveis CSS. Sem alternador manual no MVP.
- Visual limpo: cartão central, fonte do sistema, uma cor de destaque, verde e vermelho acessíveis para acerto e erro.
- Sem logos nem identidade visual da Anthropic.

### 10.3 Performance (P1)

- Lighthouse (mobile) ≥ 90 em Performance, Accessibility e Best Practices.
- JS inicial ≤ 200 KB gzip.
- `submit_answer` mostra estado de carregamento no botão; meta p95 < 500 ms.

### 10.4 Privacidade (P0)

- Nenhum dado pessoal coletado: sem e-mail, sem nome, sem rastreadores de terceiros (nada de Google Analytics ou similares).
- A sessão anônima é identificada só por um UUID aleatório.
- O apelido do ranking é opcional e público, com aviso explícito antes de publicar.
- Nota de privacidade curta no rodapé da tela inicial.

### 10.5 Marca e aviso legal (P0)

- Rodapé em todas as telas: "Projeto de estudo independente, sem afiliação com a Anthropic. Claude e Claude Code são marcas da Anthropic."
- Nome do app: "Quiz Claude Code — Verdadeiro ou Falso" (ajustável, ver 16).

### 10.6 Segurança (P0)

- O front-end usa só a chave pública (anon/publishable) do Supabase. A chave `service_role`/secret existe só para o script de seed, lida de um `.env` local; nunca é commitada, nunca tem prefixo `VITE_` e nunca vai para a Vercel.
- RLS ativado em todas as tabelas; o front-end acessa dados só por funções RPC (11.5).
- Apelido validado no servidor (tamanho, caracteres permitidos, lista simples de palavras bloqueadas).
- Texto renderizado sem `dangerouslySetInnerHTML`: trechos entre crases viram elementos React.

---

## 11. Arquitetura técnica

### 11.1 Stack

| Camada | Escolha |
|---|---|
| Linguagem | TypeScript (`strict`) |
| UI | React |
| Build e dev server | Vite |
| Rotas | React Router (SPA) |
| Estilo | CSS com variáveis (custom properties) + CSS Modules; sem framework de UI |
| Estado | `useReducer` para a máquina de estados da rodada; sem biblioteca global de estado |
| Validação | Zod (schema das perguntas, usado nos testes e no seed) |
| Backend | Supabase: Postgres, Auth anônima, funções RPC em SQL |
| Cliente | `@supabase/supabase-js` |
| Testes | Vitest, Testing Library, Playwright |
| Qualidade | oxlint (padrão do template Vite) + Prettier |
| Runtime | Node.js LTS atual (≥ 22) |
| Deploy | Vercel (front-end) e Supabase Cloud (dados) |

Use as versões estáveis mais recentes no momento do scaffold (`npm create vite@latest` com o template `react-ts`).

### 11.2 Estrutura de pastas

O app fica na própria pasta da aula:

```
aula01-construindo-um-quiz/
├── prd.md
├── README.md                    # como rodar, testar, fazer seed e deploy
├── package.json
├── index.html
├── vite.config.ts
├── tsconfig.json
├── playwright.config.ts
├── vercel.json                  # rewrite SPA → /index.html
├── .env.example
├── data/
│   └── questions.json           # fonte da verdade das perguntas
├── scripts/
│   └── seed-questions.ts        # valida o JSON e envia ao Supabase
├── supabase/
│   ├── config.jsonc             # gerado pela Supabase CLI (antes config.toml)
│   └── migrations/
│       └── <timestamp>_init.sql # tabelas, RLS, funções, view de estatísticas
├── src/
│   ├── main.tsx
│   ├── App.tsx                  # rotas
│   ├── domain/                  # regras puras: sem React e sem Supabase
│   │   ├── types.ts
│   │   ├── questionSchema.ts    # Zod
│   │   ├── sampling.ts          # sorteio por modo
│   │   ├── scoring.ts           # nota, placar por tema, lista de erros
│   │   ├── nickname.ts          # validação do apelido
│   │   └── labels.ts            # rótulos PT-BR de níveis e temas
│   ├── data/
│   │   ├── QuizRepository.ts    # interface
│   │   ├── localRepository.ts   # JSON + localStorage (dev e testes)
│   │   ├── supabaseRepository.ts
│   │   ├── supabaseClient.ts
│   │   └── index.ts             # escolhe a implementação por VITE_DATA_SOURCE
│   ├── features/
│   │   ├── home/
│   │   ├── quiz/                # tela de pergunta + useQuizRound (reducer)
│   │   ├── result/
│   │   ├── history/
│   │   └── leaderboard/
│   ├── components/              # Button, Card, ProgressBar, InlineCode, Footer…
│   └── styles/                  # tokens.css (cores claro/escuro), global.css
└── e2e/
    └── *.spec.ts                # Playwright
```

Testes de unidade e de componentes ficam ao lado do código (`*.test.ts` / `*.test.tsx`).

### 11.3 Camada de dados

A interface nunca fala com o Supabase diretamente; usa um repositório:

```ts
type Level = 'beginner' | 'intermediate' | 'advanced';
type Mode = Level | 'mixed';
type Topic = 'fundamentals' | 'daily-use' | 'extensibility' | 'automation';

interface PublicQuestion {
  id: string;
  level: Level;
  topic: Topic;
  statement: string;
}

interface AnswerFeedback {
  correct: boolean;
  answer: boolean;
  explanation: string;
  sourceUrl: string;
}

interface RoundSummary {
  roundId: string;
  mode: Mode;
  score: number; // 0–10
  finishedAt: string;
  items: Array<PublicQuestion & AnswerFeedback & { userAnswer: boolean }>;
}

interface HistoryItem {
  roundId: string;
  mode: Mode;
  score: number;
  finishedAt: string;
}

interface LeaderboardEntry {
  position: number;
  nickname: string;
  score: number;
  achievedAt: string;
  isMe: boolean;
}

interface QuizRepository {
  startRound(mode: Mode): Promise<{ roundId: string; questions: PublicQuestion[] }>;
  submitAnswer(roundId: string, questionId: string, answer: boolean): Promise<AnswerFeedback>;
  finishRound(roundId: string): Promise<RoundSummary>;
  getRound(roundId: string): Promise<RoundSummary>;
  listHistory(limit?: number): Promise<HistoryItem[]>;
  publishScore(roundId: string, nickname: string): Promise<{ updated: boolean; bestScore: number }>;
  getLeaderboard(mode: Mode, limit?: number): Promise<LeaderboardEntry[]>;
}
```

- `localRepository`: implementa tudo em memória + `localStorage`, usando `domain/`. É o padrão em desenvolvimento e o usado pelo Playwright, para que os testes não dependam de rede.
- `supabaseRepository`: chama as funções RPC (11.5) e garante a sessão anônima antes da primeira chamada.
- O placar por tema e a lista de erros são calculados no cliente a partir do `RoundSummary` (`domain/scoring.ts`), nas duas implementações.

### 11.4 Supabase: tabelas

Esboço; o SQL final fica na migration.

```sql
create table public.questions (
  id          text primary key,
  level       text not null check (level in ('beginner','intermediate','advanced')),
  topic       text not null check (topic in ('fundamentals','daily-use','extensibility','automation')),
  statement   text not null,
  answer      boolean not null,
  explanation text not null,
  source_url  text not null,
  verified_at date not null,
  active      boolean not null default true,
  updated_at  timestamptz not null default now()
);

create table public.rounds (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  mode         text not null check (mode in ('beginner','intermediate','advanced','mixed')),
  question_ids text[] not null,
  started_at   timestamptz not null default now(),
  finished_at  timestamptz,
  score        smallint check (score between 0 and 10)
);

create table public.answers (
  round_id    uuid not null references public.rounds(id) on delete cascade,
  question_id text not null references public.questions(id),
  user_answer boolean not null,
  is_correct  boolean not null,
  answered_at timestamptz not null default now(),
  primary key (round_id, question_id)
);

create table public.leaderboard (
  user_id     uuid not null references auth.users(id) on delete cascade,
  mode        text not null check (mode in ('beginner','intermediate','advanced','mixed')),
  nickname    text not null check (char_length(nickname) between 3 and 20),
  best_score  smallint not null check (best_score between 0 and 10),
  round_id    uuid not null references public.rounds(id) on delete cascade,
  achieved_at timestamptz not null,
  primary key (user_id, mode)
);
```

Índices: `rounds (user_id, finished_at desc)`, `leaderboard (mode, best_score desc, achieved_at asc)`, `answers (question_id)`.

### 11.5 Supabase: funções RPC e segurança

- RLS **ativado em todas as tabelas, sem policies** para `anon` e `authenticated`: ninguém lê nem grava tabelas diretamente pelo front-end.
- Todo acesso passa por funções `security definer` com `set search_path = ''`, que checam `auth.uid() is not null` e a posse dos dados. `execute` é concedido só ao papel `authenticated` (as sessões anônimas usam esse papel) e revogado de `public` e `anon`.

| Função | O que faz | Regras |
|---|---|---|
| `start_round(p_mode text)` | Sorteia as perguntas ativas do modo (7.3), cria a linha em `rounds` e retorna `{ round_id, questions: [{ id, level, topic, statement }] }` | Nunca retorna `answer` nem `explanation`. Se não houver perguntas ativas suficientes para preencher a distribuição do modo, falha com erro claro em vez de criar uma rodada incompleta. P1: no máximo 30 rodadas por hora por usuário |
| `submit_answer(p_round_id uuid, p_question_id text, p_answer boolean)` | Grava em `answers` e retorna `{ correct, answer, explanation, source_url }` | A rodada é do `auth.uid()` e não está finalizada; a pergunta pertence à rodada; uma resposta por pergunta. Idempotente: repetir a chamada para uma pergunta já respondida não grava nada e devolve o feedback da resposta registrada (a primeira resposta vale), para que uma resposta perdida na rede possa ser recuperada |
| `finish_round(p_round_id uuid)` | Calcula `score`, define `finished_at` e retorna o resumo | Exige resposta para cada id de `rounds.question_ids`; idempotente |
| `get_round(p_round_id uuid)` | Resumo de uma rodada finalizada, com explicações | Só do próprio usuário |
| `get_history(p_limit int default 20)` | Rodadas finalizadas do usuário, mais recentes primeiro | Só do próprio usuário |
| `publish_score(p_round_id uuid, p_nickname text)` | Upsert em `leaderboard` se a nota da rodada for maior que a atual; retorna `{ updated, best_score }` | Rodada finalizada e do usuário; apelido validado (regex + lista de bloqueio) |
| `get_leaderboard(p_mode text, p_limit int default 20)` | Top N do modo: posição, apelido, nota, data e `is_me` | Nunca expõe `user_id` |

- View `question_stats` (id, nível, tema, nº de respostas, % de acerto): só o dono consulta, pelo SQL Editor do dashboard. "Não dar grant" não basta: os privilégios padrão do Supabase concedem acesso a `anon` e `authenticated` em tudo o que é criado no schema `public`, e uma view roda com os direitos do dono, ignorando o RLS das tabelas. Por isso a view fica num schema que a API não expõe (ex.: `private`), com `security_invoker = true` e `revoke all ... from anon, authenticated` explícito.

### 11.6 Autenticação anônima

- Habilitar "Anonymous sign-ins" nas configurações de Auth do projeto Supabase.
- Ao carregar o app (modo `supabase`): `supabase.auth.getSession()`; se não houver sessão, `supabase.auth.signInAnonymously()`. O `supabase-js` guarda a sessão no `localStorage`.
- Sem tela de login e sem e-mail. Limpar os dados do navegador gera uma nova identidade (o histórico anterior fica inacessível; a tela de Histórico avisa isso).
- P1, antes de divulgar o link publicamente: CAPTCHA invisível (Cloudflare Turnstile) no sign-in anônimo, como o Supabase recomenda para evitar abuso, e revisão dos limites de taxa de sign-in do projeto.
- P2: rotina que apaga usuários anônimos sem atividade há mais de 180 dias.

### 11.7 Seed das perguntas

`npm run seed` executa `scripts/seed-questions.ts` (com `tsx`):

1. Lê `data/questions.json` e valida com o mesmo schema Zod do app; se for inválido, para sem gravar nada.
2. Faz upsert de todas as perguntas em `questions` (chave `id`), com `active = true`.
3. Marca como `active = false` as perguntas do banco que saíram do JSON (não apaga).
4. Imprime um resumo: inseridas, atualizadas, desativadas.

Usa `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` do `.env` local. Roda manualmente depois que mudanças no JSON forem aprovadas e estiverem no `main`. P2: uma GitHub Action que roda o seed no merge.

### 11.8 Variáveis de ambiente

`.env.example` (commitado; o `.env` real fica fora do git):

```bash
# Front-end (vão para o bundle: só valores públicos)
VITE_DATA_SOURCE=local            # local | supabase
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=           # chave anon/publishable

# Só para scripts locais (NUNCA no front-end nem na Vercel)
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=        # chave service_role/secret
```

- Se `VITE_DATA_SOURCE=supabase` e faltar a URL ou a chave, o app mostra uma tela clara de erro de configuração.
- Na Vercel (Production e Preview): `VITE_DATA_SOURCE=supabase`, `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.

### 11.9 Deploy

- **Supabase**: um projeto no plano gratuito. Migrations em `supabase/migrations/`, aplicadas com a Supabase CLI (`supabase link` e `supabase db push`). O Supabase local (`supabase start`) é opcional e exige Docker Desktop no Windows.
- **Vercel**: importar o repositório do GitHub com *Root Directory* = `modulo-02-fluxo-de-desenvolvimento-com-claude-code/aula01-construindo-um-quiz`, preset Vite, build `npm run build`, saída `dist`. Branch de produção: `main`; os branches de aula geram previews.
- `vercel.json` com rewrite de todas as rotas para `/index.html` (SPA).
- P2: "Ignored Build Step" para só gerar build quando esta pasta mudar (o repo tem outras aulas).

### 11.10 Comandos (`package.json`)

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | `tsc -b` + `vite build` |
| `npm run preview` | Serve o build |
| `npm run lint` | oxlint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest (unidade, componentes e validação do banco) |
| `npm run test:e2e` | Playwright contra o build com `VITE_DATA_SOURCE=local` |
| `npm run validate:questions` | Só a validação do `questions.json` |
| `npm run seed` | Envia as perguntas ao Supabase |

---

## 12. Testes e qualidade

### 12.1 Unidade (Vitest)

- `sampling`: 10 itens, sem duplicatas, só ativas, distribuição 3/4/3 no Misto; determinístico com gerador aleatório injetado.
- `scoring`: nota, placar por tema, lista de erros.
- `nickname`: limites de tamanho, caracteres permitidos, lista de bloqueio.
- Renderização de código entre crases (`InlineCode`).
- `localRepository`: rodada completa; histórico e ranking no `localStorage`; resposta repetida devolve o feedback da primeira sem alterá-la; rodada sem perguntas suficientes falha.

### 12.2 Validação do banco (Vitest, `npm run validate:questions`)

- Schema Zod em cada item; exatamente 60 perguntas.
- Matriz da seção 9.2 exata; 40–60% de verdadeiras em cada nível.
- `id` e `statement` únicos; prefixo do `id` coerente com o tema.
- `sourceUrl` em domínio permitido (9.4); `verifiedAt` válida e não futura.
- P2: script à parte que confere se cada `sourceUrl` responde 200 (fora do CI, porque depende de rede).

### 12.3 Componentes (Testing Library)

- Tela de pergunta: botões travam após a resposta; feedback com o texto certo; atalhos `V`/`F`/`Enter` funcionam.
- Tela de resultado: nota, mensagem da faixa, placar por tema, só as erradas na revisão.
- Modal do ranking: valida o apelido e mostra o erro.

### 12.4 Ponta a ponta (Playwright, `VITE_DATA_SOURCE=local`)

1. Jogar uma rodada Iniciante inteira só com teclado → resultado com 10 respostas e placar por tema.
2. Publicar no ranking → a entrada aparece no Ranking com destaque "você".
3. O Histórico mostra a rodada; clicar abre o resultado.
4. Smoke test em viewport mobile (375 × 812).

### 12.5 Supabase (P1)

Checklist manual (P2: automatizar com pgTAP via `supabase test db`):

- Com a chave anon, `select` direto em `questions`, `answers`, `rounds` e `leaderboard` volta vazio ou com erro.
- O retorno de `start_round` não contém `answer`.
- `submit_answer` numa rodada de outro usuário falha.
- `publish_score` com rodada não finalizada falha.
- Com a chave anon, `GET /rest/v1/question_stats` (e a view em qualquer schema) volta erro, nunca dados.
- Repetir `submit_answer` para a mesma pergunta devolve o mesmo feedback e não altera a resposta gravada.
- `start_round` com perguntas ativas insuficientes falha com erro claro.

### 12.6 CI (P1)

GitHub Action em PRs que alteram esta pasta: `npm ci`, `lint`, `typecheck`, `test`, `build`, `test:e2e`.

---

## 13. Plano de entrega por fases

Todo o trabalho acontece no branch da aula (`modulo-02/aula01-quiz`), com pelo menos um commit por fase, e é mergeado no `main` ao final (regra do repositório: commits direto no `main` são bloqueados).

**Fase 0 — Scaffold (P0)**

- Vite `react-ts`, oxlint, Prettier, Vitest + Testing Library, Playwright, React Router, a estrutura de pastas da 11.2, `.env.example`, `vercel.json`, README inicial.
- Pronto quando: `npm run lint`, `npm run typecheck`, `npm test` e `npm run build` passam com uma tela inicial simples.

**Fase 1 — Domínio e conteúdo (P0)**

- `src/domain/` completo, com testes; schema Zod.
- `data/questions.json` com as 60 perguntas, seguindo 9.2 e 9.4, cada uma conferida na fonte.
- Pronto quando: `npm test` passa (incluindo a validação do banco) e o responsável revisou o JSON.

**Fase 2 — App jogável local (P0)**

- `localRepository`; telas Início, Pergunta, Resultado, Histórico e Ranking; tema claro/escuro; acessibilidade da 10.1; rodapé com o aviso.
- Pronto quando: os testes de componentes e E2E (12.3, 12.4) passam e uma rodada completa funciona em desktop e mobile.

**Fase 3 — Supabase (P0)**

- Migration (tabelas, RLS, funções, view), autenticação anônima, seed, `supabaseRepository`.
- Pronto quando: com `VITE_DATA_SOURCE=supabase` o fluxo completo funciona contra o projeto real e o checklist 12.5 passa.

**Fase 4 — Deploy e acabamento (P0, com itens P1)**

- Projeto na Vercel, variáveis de ambiente, URL de produção funcionando; README com todos os comandos; atualizar o `CLAUDE.md` da raiz do repositório com os comandos de rodar e testar deste projeto (regra do repo).
- P1 desta fase: CI, Turnstile, limite de rodadas por hora, Lighthouse ≥ 90.

---

## 14. Riscos e mitigações

| Risco | Impacto | Mitigação |
|---|---|---|
| Conteúdo desatualizado (o Claude Code muda rápido) | O quiz ensina errado | `sourceUrl` + `verifiedAt`; evitar fatos voláteis (9.4); revisão trimestral começando pelas perguntas com `verifiedAt` mais antigo; `question_stats` aponta perguntas suspeitas |
| Pergunta ambígua | Frustração e aprendizado errado | Diretrizes 9.4; revisão humana; métrica de acerto fora da curva |
| Gabarito público (o repo é público) | Dá para "colar" no ranking | Aceito: o ranking é diversão. A correção no servidor impede notas forjadas pela API, não a consulta ao gabarito |
| Abuso do sign-in anônimo e do ranking (bots, spam) | Banco inchado, ranking poluído | Validação nas RPCs, limite de rodadas, Turnstile (P1), lista de bloqueio de apelidos, remoção manual pelo dashboard |
| Projeto gratuito do Supabase pausado por inatividade | App fora do ar | Monitorar; reativar pelo dashboard; avaliar plano pago se o uso crescer |
| Vazamento da chave `service_role` | Acesso total ao banco | Só no `.env` local, nunca com prefixo `VITE_`; `.env` no `.gitignore`; rotacionar a chave se vazar |
| Acúmulo de usuários anônimos | `auth.users` cresce sem parar | Limpeza periódica (P2) |

---

## 15. Fora do escopo (ideias para depois)

- Login com GitHub/Google e sincronização do histórico entre dispositivos (vinculando a sessão anônima a uma conta).
- Outros formatos (múltipla escolha) e timer / modo desafio.
- Versão em inglês.
- Compartilhar o resultado (texto ou imagem do placar).
- Painel admin para editar perguntas (hoje o fluxo é JSON → revisão → seed).
- Certificados, badges, PWA offline.

---

## 16. Questões em aberto

1. Nome final e domínio do app (hoje: "Quiz Claude Code — Verdadeiro ou Falso" na URL padrão da Vercel).
2. Os previews da Vercel usam o mesmo projeto Supabase da produção ou um projeto separado de desenvolvimento?
3. Lista de palavras bloqueadas para apelidos: lista própria curta ou uma biblioteca?
4. Frequência de revisão do conteúdo (proposta: trimestral).

---

## Apêndice A — Exemplos de perguntas

Exemplos para mostrar formato, tom e dificuldade. Podem ser aproveitados no banco, mas **cada um precisa ser conferido na fonte antes** (9.4, item 8): preencha `verifiedAt` e confirme que o link ainda leva à página certa.

Todos foram conferidos em 2026-12-16 e entraram no banco, alguns com outro `id` ou com texto ajustado. A versão que vale é a de `data/questions.json`. A conferência corrigiu a explicação do plan mode: ele não é só de leitura, porque comandos de shell rodados durante o planejamento podem alterar arquivos.

```json
[
  {
    "id": "fun-001",
    "level": "beginner",
    "topic": "fundamentals",
    "statement": "Claude Code é uma ferramenta de programação agêntica: ele pode ler arquivos, editar código e executar comandos no seu projeto.",
    "answer": true,
    "explanation": "Diferente de um chat comum, o Claude Code age no projeto: lê e edita arquivos e roda comandos, pedindo permissão para as ações sensíveis.",
    "sourceUrl": "https://code.claude.com/docs/en/overview",
    "verifiedAt": "AAAA-MM-DD"
  },
  {
    "id": "fun-002",
    "level": "beginner",
    "topic": "fundamentals",
    "statement": "Claude Code só pode ser usado dentro do VS Code.",
    "answer": false,
    "explanation": "Ele roda no terminal, no app desktop e na web, e também tem extensões para VS Code e JetBrains.",
    "sourceUrl": "https://code.claude.com/docs/en/overview",
    "verifiedAt": "AAAA-MM-DD"
  },
  {
    "id": "fun-003",
    "level": "beginner",
    "topic": "fundamentals",
    "statement": "Para usar o Claude Code é obrigatório ter uma chave de API; não dá para usá-lo com uma assinatura do Claude.",
    "answer": false,
    "explanation": "Dá para entrar com uma conta de assinatura paga do Claude ou usar cobrança por uso via API, opção comum em empresas e automações.",
    "sourceUrl": "https://code.claude.com/docs/en/setup",
    "verifiedAt": "AAAA-MM-DD"
  },
  {
    "id": "day-001",
    "level": "beginner",
    "topic": "daily-use",
    "statement": "O arquivo `CLAUDE.md` na raiz do projeto é carregado automaticamente no contexto quando uma sessão começa.",
    "answer": true,
    "explanation": "Por isso ele é o lugar para convenções, comandos e regras do projeto que o Claude deve seguir em toda sessão.",
    "sourceUrl": "https://code.claude.com/docs/en/memory",
    "verifiedAt": "AAAA-MM-DD"
  },
  {
    "id": "day-002",
    "level": "intermediate",
    "topic": "daily-use",
    "statement": "No plan mode, o Claude Code já vai editando os arquivos enquanto monta o plano.",
    "answer": false,
    "explanation": "No plan mode ele pesquisa e escreve um plano. As edições pelas ferramentas de arquivo ficam bloqueadas até você aprovar, mas um comando de shell rodado durante o planejamento ainda pode alterar arquivos.",
    "sourceUrl": "https://code.claude.com/docs/en/common-workflows",
    "verifiedAt": "AAAA-MM-DD"
  },
  {
    "id": "day-003",
    "level": "intermediate",
    "topic": "daily-use",
    "statement": "O comando `/compact` resume a conversa para liberar espaço na janela de contexto.",
    "answer": true,
    "explanation": "Ele troca o histórico por um resumo, útil em sessões longas. Já o `/clear` descarta a conversa e começa do zero.",
    "sourceUrl": "https://code.claude.com/docs/en/slash-commands",
    "verifiedAt": "AAAA-MM-DD"
  },
  {
    "id": "ext-001",
    "level": "intermediate",
    "topic": "extensibility",
    "statement": "MCP (Model Context Protocol) é um padrão aberto que permite conectar o Claude Code a ferramentas e fontes de dados externas.",
    "answer": true,
    "explanation": "Com servidores MCP, o Claude Code passa a usar ferramentas de outros sistemas, como bancos de dados, issue trackers e APIs.",
    "sourceUrl": "https://code.claude.com/docs/en/mcp",
    "verifiedAt": "AAAA-MM-DD"
  },
  {
    "id": "ext-002",
    "level": "advanced",
    "topic": "extensibility",
    "statement": "Hooks são sugestões que o modelo pode decidir ignorar, assim como as instruções do `CLAUDE.md`.",
    "answer": false,
    "explanation": "Hooks são comandos que o próprio Claude Code executa em eventos definidos (como antes de usar uma ferramenta). Rodam sempre, sem depender da decisão do modelo.",
    "sourceUrl": "https://code.claude.com/docs/en/hooks",
    "verifiedAt": "AAAA-MM-DD"
  },
  {
    "id": "ext-003",
    "level": "advanced",
    "topic": "extensibility",
    "statement": "Cada subagent trabalha em uma janela de contexto própria, separada da conversa principal.",
    "answer": true,
    "explanation": "Por isso subagents servem para tarefas que leem muito material: só o resultado final volta para a conversa principal.",
    "sourceUrl": "https://code.claude.com/docs/en/sub-agents",
    "verifiedAt": "AAAA-MM-DD"
  },
  {
    "id": "ext-004",
    "level": "advanced",
    "topic": "extensibility",
    "statement": "O conteúdo completo de todas as skills instaladas é carregado no contexto no início de cada sessão.",
    "answer": false,
    "explanation": "No início entram só o nome e a descrição de cada skill; o conteúdo completo é carregado quando a skill é usada.",
    "sourceUrl": "https://code.claude.com/docs/en/skills",
    "verifiedAt": "AAAA-MM-DD"
  },
  {
    "id": "aut-001",
    "level": "advanced",
    "topic": "automation",
    "statement": "`claude -p \"...\"` executa o Claude Code de forma não interativa, o que permite usá-lo em scripts e pipelines de CI.",
    "answer": true,
    "explanation": "No modo não interativo ele recebe o prompt, executa e imprime o resultado, sem abrir a interface de conversa.",
    "sourceUrl": "https://code.claude.com/docs/en/headless",
    "verifiedAt": "AAAA-MM-DD"
  },
  {
    "id": "aut-002",
    "level": "advanced",
    "topic": "automation",
    "statement": "Com git worktrees, dá para rodar várias sessões do Claude Code em paralelo, cada uma no seu próprio diretório e branch.",
    "answer": true,
    "explanation": "Cada worktree é uma cópia de trabalho separada do mesmo repositório, então as sessões não sobrescrevem os arquivos umas das outras.",
    "sourceUrl": "https://code.claude.com/docs/en/common-workflows",
    "verifiedAt": "AAAA-MM-DD"
  }
]
```
