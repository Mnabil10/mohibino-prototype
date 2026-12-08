import { describe, expect, it, beforeEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { I18nProvider } from '../lib/i18n'
import { JOURNEY_PLAYER_ID, sel, StoreProvider, useStore } from '../lib/store'
import { createSeed } from '../lib/seed'
import { childDataExport } from '../lib/exportData'
import { PRICING, activePlayerCount, monthlyPrice } from '../lib/pricing'
import { REPORT_MONTH, monthLabel } from '../lib/month'

const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider>
    <StoreProvider>{children}</StoreProvider>
  </I18nProvider>
)

beforeEach(() => localStorage.clear())

function setup() {
  const { result } = renderHook(() => useStore(), { wrapper })
  return { s: () => result.current.state, a: () => result.current.actions }
}

describe('monthly family report', () => {
  it('summarises the month from the reel, drills and coach notes', () => {
    const s = createSeed()
    expect(REPORT_MONTH).toBe('2026-11')
    expect(monthLabel('2026-11')).toEqual({ ar: 'نوفمبر', en: 'November' })
    const m = sel.monthSummary(s, 'p-rayan', '2026-11')
    expect(m.consented).toBe(true)
    expect(m.clips.length).toBeGreaterThan(0)
    expect(m.drills.map((d) => d.id).sort()).toEqual(['da-4', 'da-5'])
    expect(m.done).toBe(1)
    expect(m.avgStars).toBe(5)
    expect(m.notes.map((n) => n.id)).toEqual(['cn-rayan'])
    // Nothing is gathered for a child without profile consent.
    const locked = sel.monthSummary(s, JOURNEY_PLAYER_ID, '2026-11')
    expect(locked).toMatchObject({ consented: false, clips: [], drills: [], notes: [] })
  })

  it('lets the coach send and re-send a report, notifies the guardian, and records reading', () => {
    const { s, a } = setup()
    let id: string | null = null
    act(() => {
      id = a().sendFamilyReport('p-faisal', '2026-11', '  شهر ممتاز يا فارس  ')
    })
    expect(id).toBe('fr-p-faisal-2026-11')
    const r = s().familyReports.find((x) => x.id === id)!
    expect(r.message).toBe('شهر ممتاز يا فارس')
    expect(s().notifications[0]).toMatchObject({ roles: ['guardian'], link: '/guardian/reports/fr-p-faisal-2026-11' })
    expect(s().audit[0].category).toBe('development')

    act(() => {
      a().sendFamilyReport('p-faisal', '2026-11', 'رسالة محدّثة')
    })
    expect(s().familyReports.filter((x) => x.playerId === 'p-faisal')).toHaveLength(1)
    expect(s().familyReports.find((x) => x.id === id)?.message).toBe('رسالة محدّثة')

    act(() => a().markReportRead(id!))
    expect(s().familyReports.find((x) => x.id === id)?.readAt).toBeTruthy()
  })

  it('refuses a report for a child without consent, and deletes reports when consent is withdrawn', () => {
    const { s, a } = setup()
    let id: string | null = 'x'
    act(() => {
      id = a().sendFamilyReport(JOURNEY_PLAYER_ID, '2026-11', 'لا يجب أن يُرسل')
    })
    expect(id).toBeNull()
    expect(sel.reportsOf(s(), JOURNEY_PLAYER_ID)).toHaveLength(0)

    expect(sel.reportsOf(s(), 'p-rayan')).toHaveLength(1)
    act(() => a().updatePrivacy('p-rayan', { visibility: 'private', consent: { profile: false, publishing: false, scoutVisibility: false } }))
    expect(sel.reportsOf(s(), 'p-rayan')).toHaveLength(0)
    expect(sel.monthSummary(s(), 'p-rayan', '2026-11').clips).toHaveLength(0)
  })
})

describe('the profile belongs to the family', () => {
  it('exports the child’s own data without naming other children', () => {
    const s = createSeed()
    const data = childDataExport(s, 'p-rayan', '2026-11-29T00:00:00Z')!
    expect(data.format).toBe('mohibino.child-export.v1')
    expect(data.player.id).toBe('p-rayan')
    expect(data.consent.profile).toBe(true)
    expect(data.drills).toHaveLength(2)
    expect(data.familyReel.length).toBeGreaterThan(0)
    expect(data.familyReports).toHaveLength(1)
    expect(data.coachNotes).toHaveLength(1)
    const json = JSON.stringify(data)
    for (const other of s.players.filter((p) => p.id !== 'p-rayan')) expect(json).not.toContain(other.id)
    expect(childDataExport(s, 'nobody')).toBeNull()
  })
})

describe('one simple plan', () => {
  it('prices per active, consented player', () => {
    const s = createSeed()
    const active = activePlayerCount(s, 'a-nokhba')
    expect(active).toBe(s.players.filter((p) => p.academyId === 'a-nokhba' && p.status === 'active' && p.consent.profile).length)
    expect(monthlyPrice(active)).toBe(active * PRICING.perActivePlayer)
    expect(s.academies.every((x) => x.plan === 'pilot' || x.plan === 'academy')).toBe(true)
  })
})
