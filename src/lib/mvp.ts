import { ROLE_LIST, type NavItem, type RoleDef, type RoleId } from './roles'
import { SCREENS, type ScreenDef } from './routes'
import { useStore } from './store'

/**
 * The paid-academy MVP: "every parent sees their child improve every month — clips from matches,
 * drills from the coach, and the family decides who sees it".
 * Everything else stays in the prototype but is hidden from navigation and the demo journey
 * until "Show later features" is switched on in the prototype toolbar.
 */

/** Roles outside the MVP: media studio (folded into the coach), scouts, tournaments, platform admin. */
export const LATER_ROLES: RoleId[] = ['media_manager', 'scout', 'organizer', 'platform_admin', 'support']

/** Screen numbers (see SCREENS) deferred until after the first pilots. */
export const LATER_SCREENS = new Set<number>([
  2, 3, 4, 5, 6, // public discovery, search, public profile, academy and tournament pages
  14, // branches — the first academy has one branch
  22, // team performance — folded into the coach dashboard
  26, 27, 28, 29, 30, // media studio, editor, YouTube publishing — the coach uploads and the reel builds itself
  32, 34, // player profile editor and achievements — folded into the player dashboard
  39, 40, 41, 42, 43, 44, 54, 55, // scouts and contact requests
  45, 46, 47, 48, // tournaments
  49, 50, 51, 52, 53, // platform admin
  59, // player onboarding showcase
])

/** Turn a route pattern like "/coach/players/:playerId/report" or "/coach/clips/:videoId?" into a matcher. */
function pattern(path: string): RegExp {
  const body = path
    .split('/')
    .filter(Boolean)
    .map((seg) => (seg.startsWith(':') ? (seg.endsWith('?') ? '(?:/[^/]+)?' : '/[^/]+') : `/${seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`))
    .join('')
  return new RegExp(`^${body || '/'}/?$`)
}
const MATCHERS = SCREENS.map((s) => ({ screen: s, re: pattern(s.path) }))

/** The screen a URL opens (query and hash ignored). */
export function screenFor(to: string): ScreenDef | undefined {
  const path = to.split(/[?#]/)[0] || '/'
  return MATCHERS.find((m) => m.re.test(path))?.screen
}

export const isLaterPath = (to: string) => {
  const s = screenFor(to)
  return !!s && LATER_SCREENS.has(s.n)
}
export const isLaterRole = (r: RoleId) => LATER_ROLES.includes(r)

/** The nav a role sees: later screens hidden and MVP labels used unless later features are on. */
export function navFor(role: RoleDef, showLater: boolean): NavItem[] {
  if (showLater) return role.nav
  return role.nav.filter((i) => !isLaterPath(i.to)).map((i) => (i.mvpLabel ? { ...i, label: i.mvpLabel } : i))
}

/** Roles offered in role pickers; the current role always stays selectable. */
export function rolesFor(showLater: boolean, current?: RoleId) {
  return showLater ? ROLE_LIST : ROLE_LIST.filter((r) => !isLaterRole(r.id) || r.id === current)
}

export function screensFor(showLater: boolean) {
  return showLater ? SCREENS : SCREENS.filter((s) => !LATER_SCREENS.has(s.n))
}

/** Whether the prototype currently shows features deferred from the MVP. */
export function useShowLater() {
  return !!useStore().state.showLater
}
