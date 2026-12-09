import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createApi, type Api } from './api'
import type { Me } from './types'

/**
 * Session storage model (see docs/LIVE_MODE.md):
 * - The API token lives in memory and is mirrored to `sessionStorage` so a reload of the same tab
 *   keeps you signed in. It is NOT written to localStorage or a cookie: it is gone when the tab
 *   closes, other tabs do not share it, and nothing is sent automatically with cross-site requests.
 * - Trade-off: script injection on this origin could read it while the tab is open (true of any
 *   token a page can use). The token expires (`JWT_EXPIRES_IN`), and "log out everywhere"
 *   invalidates every token at once on the server.
 * - Any 401 from the API clears the session and sends you back to the login screen.
 */
const TOKEN_KEY = 'mohibino.live.token'
const CONTEXT_KEY = 'mohibino.live.context'

export type LiveContext = { kind: 'academy'; academyId: string } | { kind: 'child'; playerId: string }

type SessionValue = {
  api: Api
  token: string | null
  me: Me | null
  /** Loading /me after sign-in or reload. */
  loadingMe: boolean
  /** Why /me could not be loaded (network, server error); null when it loaded or is loading. */
  meError: unknown
  /** Why the last session ended (expired, revoked...), shown once on the login screen. */
  endedBecause: string | null
  context: LiveContext | null
  setContext: (c: LiveContext | null) => void
  signIn: (token: string) => Promise<void>
  signOut: () => void
  logoutEverywhere: () => Promise<void>
  refreshMe: () => Promise<void>
}

const SessionContext = createContext<SessionValue | null>(null)

const readStored = (key: string) => {
  try {
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}
const writeStored = (key: string, value: string | null) => {
  try {
    if (value === null) sessionStorage.removeItem(key)
    else sessionStorage.setItem(key, value)
  } catch {
    /* storage unavailable: memory only */
  }
}

export function SessionProvider({ apiUrl, children, fetchImpl }: { apiUrl: string; children: ReactNode; fetchImpl?: typeof fetch }) {
  const [token, setToken] = useState<string | null>(() => readStored(TOKEN_KEY))
  const tokenRef = useRef(token)
  const [me, setMe] = useState<Me | null>(null)
  const [loadingMe, setLoadingMe] = useState(!!token)
  const [meError, setMeError] = useState<unknown>(null)
  const [endedBecause, setEndedBecause] = useState<string | null>(null)
  const [context, setContextState] = useState<LiveContext | null>(() => {
    try {
      return JSON.parse(readStored(CONTEXT_KEY) ?? 'null') as LiveContext | null
    } catch {
      return null
    }
  })

  const clear = useCallback((reason: string | null) => {
    tokenRef.current = null
    writeStored(TOKEN_KEY, null)
    writeStored(CONTEXT_KEY, null)
    setToken(null)
    setMe(null)
    setMeError(null)
    setContextState(null)
    setLoadingMe(false)
    setEndedBecause(reason)
  }, [])

  const api = useMemo(
    // oxlint-disable-next-line react/refs -- getToken reads the ref when a request is sent, never during render
    () => createApi({ baseUrl: apiUrl, getToken: () => tokenRef.current, onUnauthorized: (code) => clear(code), fetchImpl }),
    [apiUrl, clear, fetchImpl],
  )

  const loadMe = useCallback(async () => {
    if (!tokenRef.current) return
    setLoadingMe(true)
    setMeError(null)
    try {
      setMe(await api.me())
    } catch (error) {
      // A 401 already cleared the session; other errors are shown with a retry, never replaced by data.
      if (tokenRef.current) setMeError(error)
    } finally {
      setLoadingMe(false)
    }
  }, [api])

  // Load /me once per token (after a reload; signIn loads it itself).
  const loadedFor = useRef<string | null>(null)
  useEffect(() => {
    if (token && loadedFor.current !== token) {
      loadedFor.current = token
      void loadMe()
    }
  }, [token, loadMe])

  const value = useMemo<SessionValue>(
    () => ({
      api,
      token,
      me,
      loadingMe,
      meError,
      endedBecause,
      context,
      setContext: (c) => {
        writeStored(CONTEXT_KEY, c ? JSON.stringify(c) : null)
        setContextState(c)
      },
      signIn: async (t) => {
        tokenRef.current = t
        loadedFor.current = t
        writeStored(TOKEN_KEY, t)
        setEndedBecause(null)
        setToken(t)
        await loadMe()
      },
      signOut: () => clear(null),
      logoutEverywhere: async () => {
        try {
          await api.logoutAll()
        } finally {
          clear('logged_out_everywhere')
        }
      },
      refreshMe: loadMe,
    }),
    [api, token, me, loadingMe, meError, endedBecause, context, loadMe, clear],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  const v = useContext(SessionContext)
  if (!v) throw new Error('useSession outside SessionProvider')
  return v
}

/** Is this context still allowed for the signed-in user (server roles, not a guess)? */
export function contextAllowed(me: Me | null, c: LiveContext | null): boolean {
  if (!me || !c) return false
  return c.kind === 'academy' ? me.academies.some((a) => a.id === c.academyId) : me.children.some((ch) => ch.id === c.playerId)
}
