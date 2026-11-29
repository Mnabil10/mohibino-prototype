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

describe('primary journey (store level)', () => {
  it('runs invite → consent → video → review → publish → discovery → contact approval', () => {
    const { result } = renderHook(() => useStore(), { wrapper })
    const s = () => result.current.state
    const a = () => result.current.actions

    // Salman starts as a draft, invisible to scouts and the public.
    expect(sel.player(s(), JOURNEY_PLAYER_ID)?.status).toBe('draft')
    expect(sel.discoverable(s()).some((p) => p.id === JOURNEY_PLAYER_ID)).toBe(false)

    // 1–2: onboarding and team
    act(() => a().completeOnboarding({ nameAr: 'أكاديمية النخبة', nameEn: 'Al Nokhba', cityAr: 'الرياض', cityEn: 'Riyadh', aboutAr: 'نبذة', aboutEn: 'About' }))
    let teamId = ''
    act(() => {
      teamId = a().addTeam({ academyId: 'a-nokhba', name: { ar: 'تحت ١٦', en: 'U16' }, ageGroup: 'U16', branchId: 'b-north', coachName: { ar: 'م', en: 'C' }, season: '2026/27', trainingDays: { ar: '', en: '' } })
    })
    expect(s().onboardingDone).toBe(true)
    expect(sel.team(s(), teamId)).toBeDefined()

    // 3: invite
    act(() => {
      a().invitePlayer({ playerId: JOURNEY_PLAYER_ID, teamId: 't-u15', channel: 'whatsapp' })
    })
    const req = s().consentRequests.find((r) => r.playerId === JOURNEY_PLAYER_ID && r.status === 'pending')!
    expect(req).toBeDefined()
    expect(sel.player(s(), JOURNEY_PLAYER_ID)?.status).toBe('invited')

    // 4–5: guardian opens and consents to everything
    act(() => a().openInvitation(req.id))
    act(() => a().respondConsent(req.id, { profile: true, publishing: true, scoutVisibility: true }))
    const salman = sel.player(s(), JOURNEY_PLAYER_ID)!
    expect(salman.status).toBe('active')
    expect(salman.consent.publishing).toBe(true)
    expect(sel.discoverable(s()).some((p) => p.id === JOURNEY_PLAYER_ID)).toBe(true)

    // 6–8: upload and AI processing
    let videoId = ''
    act(() => {
      videoId = a().uploadVideo({ title: { ar: 'مباراة', en: 'Match' }, kind: 'match', teamId: 't-u15', date: '2026-11-29', fileName: 'm.mp4', sizeMb: 100, durationSec: 5400 })
    })
    expect(sel.video(s(), videoId)?.status).toBe('processing')
    act(() => a().completeProcessing(videoId))
    const clips = sel.clipsOf(s(), videoId)
    expect(clips.length).toBeGreaterThan(5)
    expect(clips.some((c) => c.playerIds.includes(JOURNEY_PLAYER_ID))).toBe(true)

    // 9: coach review
    act(() => clips.forEach((c, i) => a().reviewClip(c.id, i % 3 === 2 ? 'rejected' : 'approved', i === 0 ? 'ممتاز' : undefined)))
    act(() => a().finishReview(videoId))
    expect(sel.video(s(), videoId)?.status).toBe('editing')

    // 10–12: build, publish, attach
    const approved = sel.clipsOf(s(), videoId).filter((c) => c.status === 'approved').map((c) => c.id).reverse()
    act(() => a().setHighlight(videoId, approved, { ar: 'ملخص', en: 'Highlight' }))
    act(() => a().publishVideo(videoId, { visibility: 'public', attachPlayerIds: [JOURNEY_PLAYER_ID], channel: 'academy' }))
    expect(sel.video(s(), videoId)?.status).toBe('published')
    expect(sel.video(s(), videoId)?.youtubeId).toMatch(/^sim-/)
    expect(sel.player(s(), JOURNEY_PLAYER_ID)?.videoIds[0]).toBe(videoId)

    // 13–15: scout compare, shortlist and contact
    act(() => a().toggleCompare(JOURNEY_PLAYER_ID))
    act(() => a().toggleShortlist('sl-wingers', JOURNEY_PLAYER_ID))
    expect(s().compare).toContain(JOURNEY_PLAYER_ID)
    let reqId = ''
    act(() => {
      reqId = a().submitContactRequest({ playerId: JOURNEY_PLAYER_ID, purpose: 'trial', message: 'دعوة لاختبار' })
    })
    expect(s().contactRequests.find((r) => r.id === reqId)?.status).toBe('pending_academy')

    // 16–17: academy forwards, guardian approves; full audit trail
    act(() => a().decideContact(reqId, 'academy', true, ''))
    expect(s().contactRequests.find((r) => r.id === reqId)?.status).toBe('pending_guardian')
    act(() => a().decideContact(reqId, 'guardian', true, 'بحضوري'))
    const final = s().contactRequests.find((r) => r.id === reqId)!
    expect(final.status).toBe('approved')
    expect(final.history).toHaveLength(3)
    expect(s().audit.filter((e) => e.category === 'contact').length).toBeGreaterThanOrEqual(3)
  })

  it('declines a contact request and persists to localStorage', () => {
    const { result } = renderHook(() => useStore(), { wrapper })
    act(() => result.current.actions.decideContact('req-yousef', 'academy', false, 'not now'))
    expect(result.current.state.contactRequests.find((r) => r.id === 'req-yousef')?.status).toBe('declined')
    const saved = JSON.parse(localStorage.getItem('mohibino.state.v1')!)
    expect(saved.contactRequests.find((r: { id: string }) => r.id === 'req-yousef').status).toBe('declined')
  })

  it('excludes private or non-consented minors from scout discovery and the public web', () => {
    const { result } = renderHook(() => useStore(), { wrapper })
    const s = result.current.state
    expect(sel.discoverable(s).some((p) => p.id === 'p-sultan')).toBe(false) // private
    expect(sel.discoverable(s).some((p) => p.id === 'p-ibrahim')).toBe(false) // awaiting consent
    expect(sel.publicPlayers(s).every((p) => p.visibility === 'public' && p.consent.profile)).toBe(true)
  })

  it('reset restores the seed', () => {
    const { result } = renderHook(() => useStore(), { wrapper })
    act(() => result.current.actions.toggleCompare('p-hassan'))
    act(() => result.current.actions.reset())
    expect(result.current.state.compare).toEqual(['p-yousef', 'p-ziyad'])
  })
})
