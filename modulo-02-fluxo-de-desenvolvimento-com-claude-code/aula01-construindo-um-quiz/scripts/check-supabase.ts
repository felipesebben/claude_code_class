/**
 * npm run check:supabase: runs the PRD 12.5 security checklist against the real project.
 *
 * Talks to the API with the PUBLIC key, exactly like the browser, as two separate
 * anonymous users. At the end it deletes those two test users with the secret key
 * (cascading to their rounds, answers and leaderboard entries), so the checks leave
 * no trace in the ranking or the statistics.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { requireEnv } from './env'

const url = requireEnv('VITE_SUPABASE_URL')
const publicKey = requireEnv('VITE_SUPABASE_ANON_KEY')
const secretKey = requireEnv('SUPABASE_SERVICE_ROLE_KEY')

const TABLES = ['questions', 'rounds', 'answers', 'leaderboard'] as const
const options = { auth: { persistSession: false, autoRefreshToken: false } }

let failures = 0
function check(ok: boolean, label: string, detail = '') {
  if (!ok) failures++
  console.log(`${ok ? '✓' : '✗'} ${label}${!ok && detail ? ` (${detail})` : ''}`)
}

type Result = { data: unknown; error: { message: string; code?: string } | null }
const call = (client: SupabaseClient, fn: string, args: Record<string, unknown> = {}) =>
  client.rpc(fn, args) as unknown as Promise<Result>

async function anonymousUser(): Promise<{ client: SupabaseClient; id: string }> {
  const client = createClient(url, publicKey, options)
  const { data, error } = await client.auth.signInAnonymously()
  if (error || !data.user) throw new Error(`Sign-in anônimo falhou: ${error?.message}`)
  return { client, id: data.user.id }
}

async function tablesAreClosed(client: SupabaseClient, who: string) {
  for (const table of TABLES) {
    const { data, error } = await client.from(table).select('*').limit(1)
    check(
      Boolean(error) || (data?.length ?? 0) === 0,
      `${who}: select direto em ${table} não devolve dados`,
    )
  }
  for (const schema of ['public', 'private']) {
    const { data, error } = await client.schema(schema).from('question_stats').select('*').limit(1)
    check(Boolean(error) && !data, `${who}: question_stats (${schema}) volta erro`)
  }
}

async function main() {
  const admin = createClient(url, secretKey, options)
  const testUsers: string[] = []

  try {
    const anon = createClient(url, publicKey, options)
    await tablesAreClosed(anon, 'sem sessão')
    const noSession = await call(anon, 'start_round', { p_mode: 'beginner' })
    check(Boolean(noSession.error), 'sem sessão: start_round é negado')

    const a = await anonymousUser()
    const b = await anonymousUser()
    testUsers.push(a.id, b.id)
    await tablesAreClosed(a.client, 'sessão anônima')

    const started = await call(a.client, 'start_round', { p_mode: 'beginner' })
    if (started.error?.message.includes('perguntas suficientes')) {
      check(true, 'start_round sem perguntas suficientes falha com erro claro')
      console.log(
        '\nO banco ainda não tem perguntas: rode `npm run seed` e depois este check de novo.',
      )
      return
    }
    check(!started.error, 'start_round funciona', started.error?.message)
    if (started.error) return

    const round = started.data as { round_id: string; questions: Array<Record<string, unknown>> }
    const ids = round.questions.map((q) => q.id as string)
    check(
      ids.length === 10 && new Set(ids).size === 10,
      'start_round devolve 10 perguntas distintas',
    )
    check(
      round.questions.every((q) => q.level === 'beginner'),
      'modo Iniciante só tem perguntas iniciantes',
    )
    check(
      round.questions.every((q) => !('answer' in q) && !('explanation' in q)),
      'start_round não devolve answer nem explanation',
    )

    const early = await call(a.client, 'publish_score', {
      p_round_id: round.round_id,
      p_nickname: 'Teste',
    })
    check(Boolean(early.error), 'publish_score com rodada não finalizada falha')

    const other = await call(b.client, 'submit_answer', {
      p_round_id: round.round_id,
      p_question_id: ids[0],
      p_answer: true,
    })
    check(Boolean(other.error), 'submit_answer na rodada de outro usuário falha')

    const first = await call(a.client, 'submit_answer', {
      p_round_id: round.round_id,
      p_question_id: ids[0],
      p_answer: true,
    })
    const again = await call(a.client, 'submit_answer', {
      p_round_id: round.round_id,
      p_question_id: ids[0],
      p_answer: false,
    })
    check(
      !first.error && JSON.stringify(first.data) === JSON.stringify(again.data),
      'repetir submit_answer devolve o mesmo feedback',
      first.error?.message ?? again.error?.message,
    )

    const unfinished = await call(a.client, 'finish_round', { p_round_id: round.round_id })
    check(Boolean(unfinished.error), 'finish_round com perguntas sem resposta falha')

    for (const id of ids.slice(1)) {
      await call(a.client, 'submit_answer', {
        p_round_id: round.round_id,
        p_question_id: id,
        p_answer: true,
      })
    }
    const finished = await call(a.client, 'finish_round', { p_round_id: round.round_id })
    const summary = finished.data as {
      score: number
      items: Array<{ id: string; user_answer: boolean }>
    }
    check(
      !finished.error && summary.items.length === 10,
      'finish_round devolve o resumo',
      finished.error?.message,
    )
    check(
      summary.items.find((i) => i.id === ids[0])?.user_answer === true,
      'a resposta gravada é a primeira, não a repetida',
    )
    const twice = await call(a.client, 'finish_round', { p_round_id: round.round_id })
    check((twice.data as { score: number })?.score === summary.score, 'finish_round é idempotente')

    const foreign = await call(b.client, 'get_round', { p_round_id: round.round_id })
    check(Boolean(foreign.error), 'get_round de outro usuário falha')
    const history = await call(a.client, 'get_history', {})
    check(
      (history.data as Array<{ round_id: string }>).some((h) => h.round_id === round.round_id),
      'get_history lista a rodada',
    )

    const badName = await call(a.client, 'publish_score', {
      p_round_id: round.round_id,
      p_nickname: 'ab',
    })
    check(Boolean(badName.error), 'apelido curto demais é recusado')
    const blocked = await call(a.client, 'publish_score', {
      p_round_id: round.round_id,
      p_nickname: 'p.u.t.a',
    })
    check(Boolean(blocked.error), 'apelido da lista de bloqueio é recusado')
    const published = await call(a.client, 'publish_score', {
      p_round_id: round.round_id,
      p_nickname: 'Verificação Ação',
    })
    check(!published.error, 'apelido com acentos é aceito e publicado', published.error?.message)

    const boardA = await call(a.client, 'get_leaderboard', { p_mode: 'beginner' })
    const boardB = await call(b.client, 'get_leaderboard', { p_mode: 'beginner' })
    type Entry = { nickname: string; is_me: boolean; user_id?: string }
    const mine = (boardA.data as Entry[]).find((e) => e.nickname === 'Verificação Ação')
    const seenByB = (boardB.data as Entry[]).find((e) => e.nickname === 'Verificação Ação')
    check(
      mine?.is_me === true && seenByB?.is_me === false,
      'get_leaderboard marca is_me só para o dono',
    )
    check(
      (boardA.data as Entry[]).every((e) => !('user_id' in e)),
      'get_leaderboard não expõe user_id',
    )

    const mixed = await call(b.client, 'start_round', { p_mode: 'mixed' })
    const levels = (mixed.data as { questions: Array<{ level: string }> }).questions.map(
      (q) => q.level,
    )
    const count = (level: string) => levels.filter((l) => l === level).length
    check(
      count('beginner') === 3 && count('intermediate') === 4 && count('advanced') === 3,
      'modo Misto sorteia 3/4/3',
    )
  } finally {
    for (const id of testUsers) {
      const { error } = await admin.auth.admin.deleteUser(id)
      if (error) console.log(`! não consegui apagar o usuário de teste ${id}: ${error.message}`)
    }
    if (testUsers.length > 0) console.log(`\n${testUsers.length} usuários de teste apagados.`)
  }

  console.log(failures === 0 ? '\nTudo certo.' : `\n${failures} verificação(ões) falharam.`)
  if (failures > 0) process.exitCode = 1
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
