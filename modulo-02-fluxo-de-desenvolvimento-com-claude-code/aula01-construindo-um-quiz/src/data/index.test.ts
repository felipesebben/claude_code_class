import { describe, expect, it } from 'vitest'
import { createRepository } from '.'

const env = (values: Partial<ImportMetaEnv>) => values as ImportMetaEnv

describe('createRepository', () => {
  it('defaults to local data', () => {
    expect(createRepository(env({}))).toMatchObject({ ok: true, source: 'local' })
  })

  it('builds the Supabase repository when URL and key are set', () => {
    const result = createRepository(
      env({
        VITE_DATA_SOURCE: 'supabase',
        VITE_SUPABASE_URL: 'https://example.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'sb_publishable_test',
      }),
    )
    expect(result).toMatchObject({ ok: true, source: 'supabase' })
  })

  it('reports a configuration error when the Supabase URL or key is missing', () => {
    const result = createRepository(
      env({ VITE_DATA_SOURCE: 'supabase', VITE_SUPABASE_URL: 'https://example.supabase.co' }),
    )
    expect(result).toMatchObject({
      ok: false,
      error: expect.stringMatching(/VITE_SUPABASE_ANON_KEY/),
    })
  })

  it('rejects an unknown data source', () => {
    expect(createRepository(env({ VITE_DATA_SOURCE: 'firebase' }))).toMatchObject({ ok: false })
  })
})
