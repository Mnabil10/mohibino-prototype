import { useCallback, useEffect, useRef, useState } from 'react'

type State<T> = { key: string; nonce: number; data?: T; error?: unknown }

const REFRESH_EVENT = 'mohibino:refresh'
/** Ask every mounted resource to load again (a notification was opened, new notifications arrived). */
export const refreshAll = () => window.dispatchEvent(new Event(REFRESH_EVENT))

/**
 * Loads data for a key (e.g. `reel:<playerId>`). Guarantees:
 * - a response that arrives after the key changed (another child, another academy) is dropped,
 *   and the request is aborted;
 * - data is never returned for a key other than the current one, so a page cannot show the
 *   previous child's data while the next one loads;
 * - no fallback data: errors are returned as errors.
 * `reload()` loads again and keeps showing the current data meanwhile (`refreshing`). Resources
 * also reload when the app becomes visible again and on `refreshAll()`.
 */
export function useResource<T>(key: string | null, load: (signal: AbortSignal) => Promise<T>) {
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })
  const [nonce, setNonce] = useState(0)
  const [state, setState] = useState<State<T> | null>(null)

  useEffect(() => {
    if (!key) return
    const controller = new AbortController()
    loadRef
      .current(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ key, nonce, data })
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setState({ key, nonce, error })
      })
    return () => controller.abort()
  }, [key, nonce])

  const reload = useCallback(() => setNonce((n) => n + 1), [])
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') reload()
    }
    window.addEventListener(REFRESH_EVENT, reload)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener(REFRESH_EVENT, reload)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [reload])

  const mine = state && state.key === key ? state : null
  const settled = !!mine && mine.nonce === nonce
  return {
    data: mine?.data,
    error: settled ? mine.error : undefined,
    /** True until there is data for this key (or while retrying after an error). */
    loading: !key ? false : !settled && mine?.data === undefined,
    refreshing: !!key && !settled,
    reload,
  }
}
