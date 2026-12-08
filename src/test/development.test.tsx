import { describe, expect, it, beforeEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { I18nProvider } from '../lib/i18n'
import { JOURNEY_PLAYER_ID, sel, StoreProvider, useStore } from '../lib/store'

const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider>
    <StoreProvider>{children}</StoreProvider>
  </I18nProvider>
)

beforeEach(() => localStorage.clear())

const reason = { ar: 'سبب', en: 'Reason' }

function setup() {
  const { result } = renderHook(() => useStore(), { wrapper })
  return { s: () => result.current.state, a: () => result.current.actions }
}

describe('home drills (coach-linked, no AI scoring)', () => {
  it('only reaches active players whose family consented to the profile', () => {
    const { s, a } = setup()
    expect(sel.canReceiveDrill(s(), JOURNEY_PLAYER_ID)).toBe(false) // draft, no consent
    expect(sel.canReceiveDrill(s(), 'p-rayan')).toBe(true)

    let count = -1
    act(() => {
      count = a().assignDrill({ drillId: 'd-juggle', playerIds: [JOURNEY_PLAYER_ID, 'p-rayan'], dueOn: '2026-12-06', reason })
    })
    expect(count).toBe(1)
    expect(sel.drillsOf(s(), JOURNEY_PLAYER_ID)).toHaveLength(0)
    const fresh = sel.drillsOf(s(), 'p-rayan')[0]
    expect(fresh.drillId).toBe('d-juggle')
    expect(fresh.status).toBe('assigned')
    expect(s().audit[0].category).toBe('development')
    expect(s().notifications[0].title.en).toBe('New drill from your coach')
  })

  it('assigns nothing when no selected player is eligible', () => {
    const { s, a } = setup()
    const before = s().drillAssignments.length
    let count = -1
    act(() => {
      count = a().assignDrill({ drillId: 'd-juggle', playerIds: [JOURNEY_PLAYER_ID], dueOn: '2026-12-06', reason })
    })
    expect(count).toBe(0)
    expect(s().drillAssignments).toHaveLength(before)
  })

  it('runs assigned → submitted → reviewed, clamping stars and notifying each side', () => {
    const { s, a } = setup()
    // Reviewing before a video exists does nothing.
    act(() => a().reviewDrill('da-5', 5, 'early'))
    expect(s().drillAssignments.find((x) => x.id === 'da-5')?.status).toBe('assigned')

    act(() => a().submitDrill('da-5', { name: 'cones.mp4', sizeMb: 12 }))
    let da = s().drillAssignments.find((x) => x.id === 'da-5')!
    expect(da.status).toBe('submitted')
    expect(da.submission?.fileName).toBe('cones.mp4')
    expect(s().notifications[0].link).toBe('/coach/drills')

    // A second submission is ignored.
    act(() => a().submitDrill('da-5', { name: 'again.mp4', sizeMb: 1 }))
    expect(s().drillAssignments.find((x) => x.id === 'da-5')?.submission?.fileName).toBe('cones.mp4')

    act(() => a().reviewDrill('da-5', 9, 'ممتاز'))
    da = s().drillAssignments.find((x) => x.id === 'da-5')!
    expect(da.status).toBe('reviewed')
    expect(da.review).toMatchObject({ stars: 5, comment: 'ممتاز' })
    expect(s().notifications[0].title.en).toBe('Your coach reviewed your drill')
  })
})

describe('family reel and real consent withdrawal', () => {
  it('fills the private family reel from approved clips and notifies the family when review finishes', () => {
    const { s, a } = setup()
    act(() => {
      a().invitePlayer({ playerId: JOURNEY_PLAYER_ID, teamId: 't-u15', channel: 'whatsapp' })
    })
    const req = s().consentRequests.find((r) => r.playerId === JOURNEY_PLAYER_ID && r.status === 'pending')!
    // Profile only — no public publishing consent.
    act(() => a().respondConsent(req.id, { profile: true, publishing: false, scoutVisibility: false }))
    expect(sel.familyReel(s(), JOURNEY_PLAYER_ID)).toHaveLength(0)

    let videoId = ''
    act(() => {
      videoId = a().uploadVideo({ title: { ar: 'مباراة', en: 'Match' }, kind: 'match', teamId: 't-u15', date: '2026-11-29', fileName: 'phone.mp4', sizeMb: 900, durationSec: 2700 })
    })
    act(() => a().completeProcessing(videoId))
    const mine = sel.clipsOf(s(), videoId).filter((c) => c.playerIds.includes(JOURNEY_PLAYER_ID))
    expect(mine.length).toBeGreaterThan(0)
    act(() => mine.forEach((c) => a().reviewClip(c.id, 'approved')))
    // Still in review: nothing reaches the family yet.
    expect(sel.familyReel(s(), JOURNEY_PLAYER_ID)).toHaveLength(0)

    act(() => a().finishReview(videoId))
    expect(sel.familyReel(s(), JOURNEY_PLAYER_ID).map((c) => c.id).sort()).toEqual(mine.map((c) => c.id).sort())
    expect(s().notifications.some((n) => n.title.en === 'New clips in the family reel')).toBe(true)
    // The family reel needs no publishing consent, and the video is not public.
    expect(sel.video(s(), videoId)?.status).toBe('editing')
  })

  it('removes clips, highlights and drill videos immediately when profile consent is withdrawn', () => {
    const { s, a } = setup()
    const reelBefore = sel.familyReel(s(), 'p-rayan')
    expect(reelBefore.length).toBeGreaterThan(0)
    expect(sel.drillsOf(s(), 'p-rayan').length).toBeGreaterThan(0)

    act(() => a().updatePrivacy('p-rayan', { visibility: 'private', consent: { profile: false, publishing: false, scoutVisibility: false } }))

    expect(sel.familyReel(s(), 'p-rayan')).toHaveLength(0)
    expect(sel.drillsOf(s(), 'p-rayan')).toHaveLength(0)
    const withdrawn = s().drillAssignments.filter((x) => x.playerId === 'p-rayan')
    expect(withdrawn.every((x) => x.status === 'withdrawn' && !x.submission)).toBe(true)
    // No clip still names the player, and no highlight still uses a clip that featured them.
    const ids = new Set(reelBefore.map((c) => c.id))
    expect(s().clips.some((c) => c.playerIds.includes('p-rayan'))).toBe(false)
    expect(s().videos.some((v) => v.highlightClipIds.some((id) => ids.has(id)))).toBe(false)
    expect(s().videos.some((v) => (v.attachedPlayerIds ?? []).includes('p-rayan'))).toBe(false)
    expect(sel.player(s(), 'p-rayan')?.videoIds).toHaveLength(0)
    expect(sel.canReceiveDrill(s(), 'p-rayan')).toBe(false)
    expect(s().audit[0].category).toBe('consent')
  })
})
