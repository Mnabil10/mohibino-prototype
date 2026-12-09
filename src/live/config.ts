/**
 * Demo or live is decided at build time, never inside a session:
 *   VITE_APP_MODE=demo (default) -> the prototype with fictional seed data, unchanged.
 *   VITE_APP_MODE=live           -> the pilot app talking to the API at VITE_API_URL. No seed, no
 *                                    role switcher, no fallback to fictional data when a request fails.
 * Only public values belong in VITE_* variables: the API URL. Never a secret.
 */
export type AppMode = 'demo' | 'live'

export function readMode(env: Record<string, string | undefined> = import.meta.env): { mode: AppMode; apiUrl: string | null; problem: string | null } {
  const mode: AppMode = env.VITE_APP_MODE === 'live' ? 'live' : 'demo'
  if (mode === 'demo') return { mode, apiUrl: null, problem: null }
  const raw = (env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')
  if (!raw) return { mode, apiUrl: null, problem: 'VITE_API_URL is not set' }
  try {
    const url = new URL(raw)
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
    if (url.protocol !== 'https:' && !local) return { mode, apiUrl: null, problem: 'VITE_API_URL must use HTTPS' }
  } catch {
    return { mode, apiUrl: null, problem: 'VITE_API_URL is not a valid URL' }
  }
  return { mode, apiUrl: raw, problem: null }
}
