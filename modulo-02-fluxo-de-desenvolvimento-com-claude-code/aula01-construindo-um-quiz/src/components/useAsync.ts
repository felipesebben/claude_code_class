import { useCallback, useEffect, useRef, useState } from 'react'

export type AsyncState<T> =
  { status: 'loading' } | { status: 'error'; error: Error } | { status: 'success'; data: T }

type Settled<T> = Exclude<AsyncState<T>, { status: 'loading' }>

/**
 * Runs an async loader on mount and whenever `key` changes. The loader lives in a ref so
 * callers can pass an inline function without causing a refetch loop. "Loading" is derived
 * (the stored result belongs to another key or run), so no state is set synchronously in
 * the effect, and results that arrive for a stale key are dropped.
 */
export function useAsync<T>(loader: () => Promise<T>, key: unknown) {
  const [run, setRun] = useState(0)
  const [settled, setSettled] = useState<{ key: unknown; run: number; result: Settled<T> } | null>(
    null,
  )
  const loaderRef = useRef(loader)
  useEffect(() => {
    loaderRef.current = loader
  })

  useEffect(() => {
    let cancelled = false
    loaderRef.current().then(
      (data) => {
        if (!cancelled) setSettled({ key, run, result: { status: 'success', data } })
      },
      (error: unknown) => {
        if (cancelled) return
        const err = error instanceof Error ? error : new Error(String(error))
        setSettled({ key, run, result: { status: 'error', error: err } })
      },
    )
    return () => {
      cancelled = true
    }
  }, [key, run])

  const reload = useCallback(() => setRun((n) => n + 1), [])
  const state: AsyncState<T> =
    settled && Object.is(settled.key, key) && settled.run === run
      ? settled.result
      : { status: 'loading' }

  return { state, reload }
}
