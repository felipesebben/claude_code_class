/**
 * npm run seed (PRD 11.7): validates data/questions.json and syncs it to public.questions.
 * Uses the secret (service_role) key from the local .env, which bypasses RLS. Run it
 * by hand after question changes are approved and merged into main.
 */
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { questionBankSchema } from '../src/domain/questionSchema'
import { requireEnv } from './env'
import { planSeed, type QuestionRow } from './seedPlan'

async function main() {
  const parsed = questionBankSchema.safeParse(
    JSON.parse(readFileSync('data/questions.json', 'utf8')),
  )
  if (!parsed.success) {
    console.error('data/questions.json é inválido; nada foi gravado.')
    for (const issue of parsed.error.issues.slice(0, 10)) {
      console.error(`  [${issue.path.join('.')}] ${issue.message}`)
    }
    process.exit(1)
  }

  const supabase = createClient(
    requireEnv('SUPABASE_URL'),
    requireEnv('SUPABASE_SERVICE_ROLE_KEY'),
    {
      auth: { persistSession: false, autoRefreshToken: false },
    },
  )

  const { data: existing, error: readError } = await supabase
    .from('questions')
    .select('id, level, topic, statement, answer, explanation, source_url, verified_at, active')
  if (readError) throw new Error(`Falha ao ler questions: ${readError.message}`)

  const plan = planSeed(parsed.data, existing as QuestionRow[])
  const now = new Date().toISOString()

  const upserts = [...plan.inserts, ...plan.updates].map((row) => ({ ...row, updated_at: now }))
  if (upserts.length > 0) {
    const { error } = await supabase.from('questions').upsert(upserts, { onConflict: 'id' })
    if (error) throw new Error(`Falha no upsert: ${error.message}`)
  }

  if (plan.deactivate.length > 0) {
    const { error } = await supabase
      .from('questions')
      .update({ active: false, updated_at: now })
      .in('id', plan.deactivate)
    if (error) throw new Error(`Falha ao desativar: ${error.message}`)
  }

  console.log(
    `Seed concluído: ${plan.inserts.length} inseridas, ${plan.updates.length} atualizadas, ` +
      `${plan.deactivate.length} desativadas, ${plan.unchanged} sem mudança.`,
  )
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
