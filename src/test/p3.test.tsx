import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import { act, cleanup, render, renderHook, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { ReactNode } from 'react'
import { I18nProvider } from '../lib/i18n'
import { StoreProvider, useStore } from '../lib/store'
import { createSeed } from '../lib/seed'
import { ROLES, type RoleId } from '../lib/roles'
import { SCREENS } from '../lib/routes'
import { LATER_ROLES, LATER_SCREENS, isLaterPath, navFor, rolesFor, screenFor, screensFor } from '../lib/mvp'
import { familyMonth, matchdayFor, monthlyFunnel, playerMissions } from '../lib/experience'
import { ToastProvider } from '../components/ui/feedback'
import { DeviceProvider, LaterBanner } from '../components/layout/prototype'
import { AppRoutes } from '../App'
import type { AppState } from '../lib/types'

vi.setConfig({ testTimeout: 20000 })

beforeEach(() => {
  localStorage.clear()
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(cleanup)

const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider>
    <StoreProvider>{children}</StoreProvider>
  </I18nProvider>
)

function renderAt(path: string, role: RoleId, mutate?: (s: AppState) => void, withBanner = false) {
  const seed = { ...createSeed(), role, orgId: role === 'guardian' || role === 'player' ? 'family' : role === 'scout' ? 'c-madar' : 'a-nokhba' }
  mutate?.(seed)
  localStorage.setItem('mohibino.state.v1', JSON.stringify(seed))
  localStorage.setItem('mohibino.lang', 'en')
  return render(
    <MemoryRouter initialEntries={[path]}>
      <I18nProvider>
        <StoreProvider>
          <ToastProvider>
            <DeviceProvider>
              {withBanner && <LaterBanner />}
              <AppRoutes />
            </DeviceProvider>
          </ToastProvider>
        </StoreProvider>
      </I18nProvider>
    </MemoryRouter>,
  )
}
const later = (s: AppState) => {
  s.showLater = true
}
const h1 = async () => (await screen.findAllByRole('heading', { level: 1 }, { timeout: 8000 }))[0]

describe('MVP scope', () => {
  it('matches URLs to screens, including params and optional segments', () => {
    expect(screenFor('/coach/players/p-yousef/report')?.n).toBe(23)
    expect(screenFor('/coach/clips')?.n).toBe(24)
    expect(screenFor('/coach/clips/v-final')?.n).toBe(24)
    expect(screenFor('/search?position=W')?.n).toBe(3)
    expect(screenFor('/')?.n).toBe(1)
    expect(screenFor('/nowhere')).toBeUndefined()
  })

  it('defers discovery, tournaments, the media studio and admin, and keeps the monthly loop', () => {
    for (const to of ['/scout', '/scout/search', '/t/tr-cup', '/media/editor/v-final', '/admin/plans', '/p/p-yousef', '/academy/requests', '/coach/performance', '/player/achievements']) {
      expect(isLaterPath(to), to).toBe(true)
    }
    for (const to of ['/academy', '/academy/invitations', '/coach/upload', '/coach/clips/v-final', '/coach/drills', '/coach/players/p-salman/report', '/player', '/player/drills/da-1', '/player/videos', '/guardian', '/guardian/consent/cr-x', '/guardian/privacy', '/guardian/reports', '/journeys']) {
      expect(isLaterPath(to), to).toBe(false)
    }
    // Every deferred number is a real screen, and the MVP is well under half of the prototype.
    expect([...LATER_SCREENS].every((n) => SCREENS.some((s) => s.n === n))).toBe(true)
    expect(screensFor(false).length).toBe(SCREENS.length - LATER_SCREENS.size)
    expect(screensFor(false).length).toBeLessThanOrEqual(32)
    expect(screensFor(true)).toBe(SCREENS)
  })

  it('trims navigation and role pickers unless later features are on', () => {
    const coach = navFor(ROLES.coach, false).map((i) => i.to)
    expect(coach).not.toContain('/coach/performance')
    expect(coach).toEqual(expect.arrayContaining(['/coach', '/coach/upload', '/coach/clips', '/coach/drills', '/coach/notes']))
    expect(navFor(ROLES.coach, true)).toBe(ROLES.coach.nav)
    expect(navFor(ROLES.academy_owner, false).map((i) => i.to)).not.toEqual(expect.arrayContaining(['/academy/branches']))
    expect(navFor(ROLES.academy_owner, false).map((i) => i.to)).not.toContain('/academy/requests')
    expect(navFor(ROLES.player, false).map((i) => i.to)).toEqual(['/player', '/player/videos'])
    expect(navFor(ROLES.guardian, false).find((i) => i.to === '/guardian/activity')?.label.en).toBe('Activity')
    expect(navFor(ROLES.guardian, true).find((i) => i.to === '/guardian/activity')?.label.en).toBe('Activity & scout requests')

    expect(rolesFor(false).map((r) => r.id)).toEqual(['academy_owner', 'ops_manager', 'coach', 'player', 'guardian'])
    expect(rolesFor(false, 'scout').map((r) => r.id)).toContain('scout')
    expect(rolesFor(true).length).toBe(5 + LATER_ROLES.length)
  })

  it('stores the switch and keeps it across a data reset', () => {
    const { result } = renderHook(() => useStore(), { wrapper })
    expect(result.current.state.showLater).toBeFalsy()
    act(() => result.current.actions.setShowLater(true))
    expect(result.current.state.showLater).toBe(true)
    act(() => result.current.actions.reset())
    expect(result.current.state.showLater).toBe(true)
  })
})

describe('player schedule and missions in the MVP', () => {
  it('never link to deferred screens, and the cup deadline only shows with later features', () => {
    const mvp = createSeed()
    const salman = mvp.players.find((p) => p.id === 'p-salman')!
    const week = matchdayFor(mvp, salman.teamId)
    expect(week.some((i) => i.id === 'md-5')).toBe(false)
    expect(week.filter((i) => i.to && isLaterPath(i.to))).toEqual([])
    expect(playerMissions(mvp, salman).filter((m) => m.cta && isLaterPath(m.cta.to))).toEqual([])

    const later: AppState = { ...mvp, showLater: true }
    expect(matchdayFor(later, salman.teamId).some((i) => i.id === 'md-5')).toBe(true)
    expect(playerMissions(later, salman).some((m) => m.cta?.to === '/player/achievements')).toBe(true)
  })
})

describe('family month replaces scouting readiness and potential', () => {
  it('scores what reached the family this month', () => {
    const s = createSeed()
    const rayan = s.players.find((p) => p.id === 'p-rayan')!
    const m = familyMonth(s, rayan)
    expect(m.items.map((i) => i.id)).toEqual(['consent', 'clips', 'note', 'drill', 'drill-done', 'report'])
    expect(m.items.reduce((a, i) => a + i.weight, 0)).toBe(100)
    expect(m.score).toBe(m.items.filter((i) => i.done).reduce((a, i) => a + i.weight, 0))
    expect(m.items.find((i) => i.id === 'report')?.done).toBe(true)
    // Nothing is gathered for a child without consent.
    expect(familyMonth(s, s.players.find((p) => p.id === 'p-salman')!).score).toBe(0)
  })

  it('counts the monthly loop across the academy, never above registered players', () => {
    const f = monthlyFunnel(createSeed(), 'a-nokhba')
    expect(f.map((x) => x.id)).toEqual(['registered', 'consented', 'clips', 'drill', 'done', 'report'])
    expect(f.every((x) => x.value <= f[0].value)).toBe(true)
    expect(f.find((x) => x.id === 'report')!.value).toBeGreaterThan(0)
  })

  it('shows the family’s month, not scouting readiness, in the academy directory', async () => {
    renderAt('/academy/players', 'academy_owner')
    await h1()
    expect(screen.getAllByText('Family’s month').length).toBeGreaterThan(0)
    expect(screen.queryByText('Scouting readiness')).toBeNull()
    expect(screen.queryByText('Scouting ready')).toBeNull()
  })

  it('drops estimated potential from the coach’s report', async () => {
    renderAt('/coach/players/p-rayan/report', 'coach')
    await h1()
    expect(screen.queryByText('Estimated potential')).toBeNull()
    expect(screen.getAllByText('Home drills').length).toBeGreaterThan(0)
  })
})

describe('MVP screens', () => {
  it('follows the monthly loop on the academy dashboard; discovery returns with later features', async () => {
    renderAt('/academy', 'academy_owner')
    expect(await screen.findByText('From registration to the monthly report', undefined, { timeout: 8000 })).toBeTruthy()
    expect(screen.queryByText('Scout interest in your talent')).toBeNull()
    expect(screen.queryByRole('link', { name: /Public page/ })).toBeNull()
    cleanup()
    renderAt('/academy', 'academy_owner', later)
    expect(await screen.findByText('From registration to discovery', undefined, { timeout: 8000 })).toBeTruthy()
    expect(screen.getByText('Scout interest in your talent')).toBeTruthy()
  })

  it('hides scout requests from the guardian activity page', async () => {
    renderAt('/guardian/activity', 'guardian')
    expect((await h1()).textContent).toBe('Activity')
    expect(screen.queryByRole('tab', { name: /Contact requests/ })).toBeNull()
    cleanup()
    renderAt('/guardian/activity', 'guardian', later)
    expect((await h1()).textContent).toBe('Activity & scout requests')
    expect(screen.getByRole('tab', { name: /Contact requests/ })).toBeTruthy()
  })

  it('hides club sharing and the scout view log on the privacy page', async () => {
    renderAt('/guardian/privacy', 'guardian')
    await h1()
    expect(screen.queryByText('Share the profile with one club for a set time')).toBeNull()
    expect(screen.getByText('Visible to scouts — later and optional')).toBeTruthy()
  })

  it('walks the MVP journey and lists only MVP screens', async () => {
    renderAt('/journeys', 'academy_owner')
    await h1()
    expect(screen.getByText('Coach films the match on a phone and uploads it')).toBeTruthy()
    expect(screen.queryByText('Scout discovers the player via search')).toBeNull()
    expect(screen.getByText(/MVP screens only/)).toBeTruthy()
    expect(screen.queryByText('Scout dashboard')).toBeNull()
  })

  it('opens a deferred screen with a later-feature note that can switch later features on', async () => {
    renderAt('/scout', 'scout', undefined, true)
    await h1()
    const note = screen.getByRole('note')
    expect(note.textContent).toContain('Later feature — outside the MVP')
    act(() => (screen.getByRole('button', { name: 'Show later features' }) as HTMLButtonElement).click())
    expect(screen.queryByRole('note')).toBeNull()
  })

  it('shows no later-feature note on MVP screens', async () => {
    renderAt('/coach/drills', 'coach', undefined, true)
    await h1()
    expect(screen.queryByRole('note')).toBeNull()
  })
})
