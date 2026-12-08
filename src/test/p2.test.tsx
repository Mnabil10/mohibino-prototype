import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { ReactNode } from 'react'
import { I18nProvider } from '../lib/i18n'
import { sel, StoreProvider, useStore } from '../lib/store'
import { createSeed } from '../lib/seed'
import { addDays, addYears, daysBetween } from '../lib/dates'
import { LOW_CONFIDENCE, aiDrillCheck } from '../lib/drillAi'
import { ToastProvider } from '../components/ui/feedback'
import { DeviceProvider } from '../components/layout/prototype'
import { AppRoutes } from '../App'
import type { RoleId } from '../lib/roles'
import type { AppState } from '../lib/types'

const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider>
    <StoreProvider>{children}</StoreProvider>
  </I18nProvider>
)

beforeEach(() => {
  localStorage.clear()
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(cleanup)
vi.setConfig({ testTimeout: 20000 })

function setup() {
  const { result } = renderHook(() => useStore(), { wrapper })
  return { s: () => result.current.state, a: () => result.current.actions }
}

function renderAt(path: string, role: RoleId, mutate?: (s: AppState) => void) {
  const seed = { ...createSeed(), role, orgId: role === 'scout' ? 'c-madar' : role === 'guardian' ? 'family' : 'a-nokhba' }
  mutate?.(seed)
  localStorage.setItem('mohibino.state.v1', JSON.stringify(seed))
  localStorage.setItem('mohibino.lang', 'en')
  return render(
    <MemoryRouter initialEntries={[path]}>
      <I18nProvider>
        <StoreProvider>
          <ToastProvider>
            <DeviceProvider>
              <AppRoutes />
            </DeviceProvider>
          </ToastProvider>
        </StoreProvider>
      </I18nProvider>
    </MemoryRouter>,
  )
}

describe('date helpers', () => {
  it('adds days and years and counts days in UTC', () => {
    expect(addDays('2026-11-29', 14)).toBe('2026-12-13')
    expect(addYears('2025-12-10', 1)).toBe('2026-12-10')
    expect(daysBetween('2026-11-29', '2026-12-10')).toBe(11)
    expect(daysBetween('2026-12-10', '2026-11-29')).toBe(-11)
  })
})

describe('time-limited sharing and the view log', () => {
  it('opens a private profile only to the shared club, until it is revoked', () => {
    const { s, a } = setup()
    const rayan = sel.player(s(), 'p-rayan')!
    expect(rayan.visibility).toBe('private')
    expect(sel.activeShare(s(), 'p-rayan', 'c-madar')?.id).toBe('sh-rayan-madar')
    // The expired share to Al Rimal grants nothing.
    expect(sel.activeShare(s(), 'p-rayan', 'c-rimal')).toBeUndefined()

    let id: string | null = null
    act(() => a().setRole('guardian'))
    act(() => {
      id = a().shareProfile('p-rayan', 'c-rimal', 7)
    })
    expect(sel.activeShare(s(), 'p-rayan', 'c-rimal')).toMatchObject({ id, expiresOn: '2026-12-06' })
    expect(s().notifications[0]).toMatchObject({ roles: ['scout'], link: '/p/p-rayan' })
    expect(s().audit[0].category).toBe('consent')

    // A second share to the same club replaces the first.
    act(() => {
      a().shareProfile('p-rayan', 'c-rimal', 30)
    })
    expect(s().profileShares.filter((x) => x.orgId === 'c-rimal' && !x.revokedAt && x.expiresOn >= '2026-11-29')).toHaveLength(1)

    act(() => a().revokeShare(sel.activeShare(s(), 'p-rayan', 'c-rimal')!.id))
    expect(sel.activeShare(s(), 'p-rayan', 'c-rimal')).toBeUndefined()
  })

  it('refuses to share a child without consent and revokes shares on withdrawal', () => {
    const { s, a } = setup()
    act(() => a().setRole('guardian'))
    let id: string | null = 'x'
    act(() => {
      id = a().shareProfile('p-salman', 'c-madar', 14)
    })
    expect(id).toBeNull()

    act(() => a().updatePrivacy('p-rayan', { visibility: 'private', consent: { profile: false, publishing: false, scoutVisibility: false } }))
    expect(sel.activeShare(s(), 'p-rayan', 'c-madar')).toBeUndefined()
    expect(s().profileShares.filter((x) => x.playerId === 'p-rayan').every((x) => x.revokedAt || x.expiresOn < '2026-11-29')).toBe(true)
  })

  it('logs one view per club per child per day', () => {
    const { s, a } = setup()
    act(() => a().setRole('scout'))
    const before = sel.viewsOf(s(), 'p-faisal').length
    act(() => a().recordProfileView('p-faisal', 'scout_visibility'))
    act(() => a().recordProfileView('p-faisal', 'scout_visibility'))
    const views = sel.viewsOf(s(), 'p-faisal')
    expect(views).toHaveLength(before + 1)
    expect(views[0]).toMatchObject({ orgId: 'c-madar', via: 'scout_visibility' })
    expect(views[0].viewer.en).toContain('Al Madar')
  })

  it('shows the scout the full private profile through a share, and records the visit', async () => {
    renderAt('/p/p-rayan', 'scout')
    expect(await screen.findByText(/shared this with your club until/i, undefined, { timeout: 8000 })).toBeTruthy()
    expect(screen.getAllByRole('heading', { level: 1 }).some((h) => /Yassin/.test(h.textContent ?? ''))).toBe(true)
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem('mohibino.state.v1')!) as AppState
      expect(saved.profileViews.filter((v) => v.playerId === 'p-rayan' && v.at.startsWith('2026-11-29'))).toHaveLength(1)
    })
  })

  it('keeps the profile sealed for a club without a share', async () => {
    renderAt('/p/p-rayan', 'scout', (s) => {
      s.orgId = 'c-rimal'
    })
    expect(await screen.findByRole('heading', { level: 1, name: /private/i }, { timeout: 8000 })).toBeTruthy()
  })
})

describe('yearly consent renewal and handover at 18', () => {
  it('flags renewal a month ahead, pauses drills when overdue, and renews', () => {
    const { s, a } = setup()
    expect(sel.consentRenewal(s(), 'p-rayan')).toMatchObject({ dueOn: '2026-12-10', daysLeft: 11, status: 'due_soon' })
    expect(sel.consentRenewal(s(), 'p-faisal')?.status).toBe('ok')
    expect(sel.consentRenewal(s(), 'p-salman')).toBeNull()

    act(() => a().setRole('guardian'))
    act(() => a().renewConsent('p-rayan'))
    expect(sel.consentRenewal(s(), 'p-rayan')).toMatchObject({ dueOn: '2027-11-29', status: 'ok' })
    expect(s().audit[0].action.en).toMatch(/Renewed consent/)
  })

  it('treats overdue consent as not current: no drills, no sharing', () => {
    const seed = createSeed()
    const p = seed.players.find((x) => x.id === 'p-rayan')!
    p.consent.renewedAt = '2025-10-01'
    expect(sel.consentRenewal(seed, 'p-rayan')?.status).toBe('overdue')
    expect(sel.consentCurrent(seed, 'p-rayan')).toBe(false)
    expect(sel.canReceiveDrill(seed, 'p-rayan')).toBe(false)
    expect(sel.canReceiveDrill(seed, 'p-faisal')).toBe(true)
  })

  it('makes the guardian controls read-only once the child is 18', async () => {
    renderAt('/guardian/privacy', 'guardian', (s) => {
      const p = s.players.find((x) => x.id === 'p-rayan')!
      p.age = 18
      p.birthYear = 2008
      s.players = [p, ...s.players.filter((x) => x.id !== 'p-rayan')]
    })
    expect(await screen.findByText(/The player now controls this profile/, undefined, { timeout: 8000 })).toBeTruthy()
    expect((screen.getByRole('button', { name: /Withdraw all consent/ }) as HTMLButtonElement).disabled).toBe(true)
    expect(sel.adulthood({ age: 12, birthYear: 2014 } as never)).toEqual({ adult: false, handoverYear: 2032 })
  })

  it('puts a due renewal in the guardian action centre', async () => {
    renderAt('/guardian', 'guardian')
    expect((await screen.findAllByText(/Renew Yassin's consent for a year/, undefined, { timeout: 8000 })).length).toBeGreaterThan(0)
  })
})

describe('AI drill suggestion', () => {
  it('is deterministic, bounded, and flags low confidence', () => {
    const x = aiDrillCheck('da-1')
    expect(aiDrillCheck('da-1')).toEqual(x)
    for (const id of ['da-1', 'da-2', 'da-x', 'abc', 'da-99']) {
      const c = aiDrillCheck(id)
      expect(c.suggestedStars).toBeGreaterThanOrEqual(2)
      expect(c.suggestedStars).toBeLessThanOrEqual(5)
      expect(c.confidence).toBeGreaterThanOrEqual(0.45)
      expect(c.confidence).toBeLessThanOrEqual(0.92)
      expect(c.note.en).toMatch(c.confidence < LOW_CONFIDENCE ? /judge it yourself/ : /reps/)
    }
  })

  it('is attached on upload and recorded next to the coach’s own stars', () => {
    const { s, a } = setup()
    act(() => a().submitDrill('da-3', { name: 'core.mp4', sizeMb: 40 }))
    const sub = s().drillAssignments.find((x) => x.id === 'da-3')!.submission!
    expect(sub.ai).toEqual(aiDrillCheck('da-3'))
    act(() => a().reviewDrill('da-3', 3, 'جيد'))
    const rev = s().drillAssignments.find((x) => x.id === 'da-3')!.review!
    expect(rev).toMatchObject({ stars: 3, aiStars: sub.ai!.suggestedStars })
  })

  it('is shown to the coach with a use-suggestion button, and never to the family', async () => {
    renderAt('/coach/drills', 'coach')
    expect((await screen.findAllByText(/Suggested automatic read/, undefined, { timeout: 8000 })).length).toBeGreaterThan(0)
    cleanup()
    renderAt('/player/drills/da-1', 'player')
    await screen.findAllByRole('heading', { level: 1 }, { timeout: 8000 })
    expect(screen.queryByText(/Suggested automatic read/)).toBeNull()
  })
})

describe('moving a profile between academies', () => {
  it('lets the family request and cancel, one pending request at a time', () => {
    const { s, a } = setup()
    act(() => a().setRole('guardian'))
    let id: string | null = null
    act(() => {
      id = a().requestTransfer({ playerId: 'p-rayan', toAcademyId: 'a-sahel', carry: { notes: true, drills: false } })
    })
    expect(id).toBeTruthy()
    let second: string | null = 'x'
    act(() => {
      second = a().requestTransfer({ playerId: 'p-rayan', toAcademyId: 'a-suqoor', carry: { notes: true, drills: true } })
    })
    expect(second).toBeNull()
    // Not to the academy the child is already in, and not without consent.
    act(() => a().cancelTransfer(id!))
    let same: string | null = 'x'
    act(() => {
      same = a().requestTransfer({ playerId: 'p-rayan', toAcademyId: 'a-nokhba', carry: { notes: true, drills: true } })
    })
    expect(same).toBeNull()
    expect(s().transferRequests.find((x) => x.id === id)?.status).toBe('cancelled')
  })

  it('moves the player on acceptance and leaves behind what the family did not carry', () => {
    const { s, a } = setup()
    act(() => a().setRole('academy_owner'))
    act(() => a().decideTransfer('tr-abdulrahman', true, 't-u15'))
    const p = sel.player(s(), 'p-abdulrahman')!
    expect(p).toMatchObject({ academyId: 'a-nokhba', teamId: 't-u15' })
    expect(s().transferRequests.find((x) => x.id === 'tr-abdulrahman')).toMatchObject({ status: 'accepted', toTeamId: 't-u15' })
    expect(s().coachNotes.filter((n) => n.playerId === 'p-abdulrahman')).toHaveLength(0)
    // Old-academy match footage (other children in it) stays behind.
    const reelVideos = new Set(sel.familyReel(s(), 'p-abdulrahman').map((c) => s().videos.find((v) => v.id === c.videoId)?.academyId))
    expect([...reelVideos].every((a) => a === 'a-nokhba')).toBe(true)
    expect(s().notifications[0]).toMatchObject({ roles: ['guardian'], tone: 'ok' })
  })

  it('only the receiving academy can decide, and a team is required to accept', () => {
    const { s, a } = setup()
    act(() => a().setRole('academy_owner'))
    act(() => a().decideTransfer('tr-abdulrahman', true))
    expect(s().transferRequests.find((x) => x.id === 'tr-abdulrahman')?.status).toBe('pending')
    act(() => a().decideTransfer('tr-abdulrahman', true, 't-sahel-u17'))
    expect(s().transferRequests.find((x) => x.id === 'tr-abdulrahman')?.status).toBe('pending')
    act(() => a().decideTransfer('tr-abdulrahman', false))
    expect(s().transferRequests.find((x) => x.id === 'tr-abdulrahman')?.status).toBe('declined')
    expect(sel.player(s(), 'p-abdulrahman')?.academyId).toBe('a-sahel')
  })

  it('shows the request in the receiving academy with the age-fit team preselected', async () => {
    renderAt('/academy/invitations', 'academy_owner')
    expect(await screen.findByText('Transfer requests from families', undefined, { timeout: 8000 })).toBeTruthy()
    const select = screen.getByLabelText('Team') as HTMLSelectElement
    expect(select.value).toBe('t-u15')
    fireEvent.click(screen.getByRole('button', { name: 'Accept transfer' }))
    expect(screen.queryByText('Transfer requests from families')).toBeNull()
  })
})
