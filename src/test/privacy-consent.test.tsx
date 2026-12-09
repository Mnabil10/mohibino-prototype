import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { I18nProvider } from '../lib/i18n'
import { sel, StoreProvider, useStore } from '../lib/store'
import { createSeed } from '../lib/seed'
import { ToastProvider } from '../components/ui/feedback'
import { DeviceProvider } from '../components/layout/prototype'
import { AppRoutes } from '../App'
import type { RoleId } from '../lib/roles'
import type { AppState } from '../lib/types'

function seedState(role: RoleId, mutate?: (s: AppState) => void): AppState {
  const seed = { ...createSeed(), role }
  mutate?.(seed)
  return seed
}

function renderAt(path: string, role: RoleId, mutate?: (s: AppState) => void) {
  localStorage.setItem('mohibino.state.v1', JSON.stringify(seedState(role, mutate)))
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

const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider>
    <StoreProvider>{children}</StoreProvider>
  </I18nProvider>
)

const PRIVATE = /This profile is private/
const PREVIEW = /Preview — this profile is not public/
const TEASER = /Full sporting evidence is for verified scouts only/
const FULL = /Skills evolution/

beforeEach(() => {
  localStorage.clear()
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(cleanup)

/* ---------------- R20: the player's circle ---------------- */

describe('R20 — Talent Passport circle is the player’s own family and academy', () => {
  it('sel.inCircle only admits the child’s guardian, the player himself and staff of his academy', () => {
    const base = createSeed()
    const rayan = sel.player(base, 'p-rayan')! // a-nokhba, guardian g-abdullah (the guardian persona)
    const sultan = sel.player(base, 'p-sultan')! // a-suqoor, another family
    const nawaf = sel.player(base, 'p-nawaf')! // a-sahel
    expect(sel.inCircle({ ...base, role: 'guardian' }, rayan)).toBe(true)
    expect(sel.inCircle({ ...base, role: 'guardian' }, sultan)).toBe(false)
    expect(sel.inCircle({ ...base, role: 'player' }, sel.player(base, 'p-salman'))).toBe(true)
    expect(sel.inCircle({ ...base, role: 'player' }, rayan)).toBe(false)
    expect(sel.inCircle({ ...base, role: 'coach', orgId: 'a-nokhba' }, rayan)).toBe(true)
    expect(sel.inCircle({ ...base, role: 'coach', orgId: 'a-nokhba' }, nawaf)).toBe(false)
    expect(sel.inCircle({ ...base, role: 'media_manager', orgId: 'a-sahel' }, nawaf)).toBe(true)
    expect(sel.inCircle({ ...base, role: 'scout' }, nawaf)).toBe(false)
  })

  it('a guardian opening another family’s private child gets the sealed passport', async () => {
    renderAt('/p/p-sultan', 'guardian')
    expect(await screen.findByText(PRIVATE, {}, { timeout: 8000 })).toBeInTheDocument()
    expect(screen.queryByText(PREVIEW)).toBeNull()
    expect(screen.queryByText(FULL)).toBeNull()
  })

  it('a coach from another academy gets the teaser, not the full passport', async () => {
    renderAt('/p/p-nawaf', 'coach')
    expect(await screen.findByText(TEASER, {}, { timeout: 8000 })).toBeInTheDocument()
    expect(screen.queryByText(FULL)).toBeNull()
  })

  it('a coach from another academy cannot preview a private player', async () => {
    renderAt('/p/p-rayan', 'coach', (s) => {
      s.orgId = 'a-sahel'
    })
    expect(await screen.findByText(PRIVATE, {}, { timeout: 8000 })).toBeInTheDocument()
  })

  it('the child’s own guardian sees the preview of a private profile', async () => {
    renderAt('/p/p-rayan', 'guardian')
    expect(await screen.findByText(PREVIEW, {}, { timeout: 8000 })).toBeInTheDocument()
    expect(screen.getByText(FULL)).toBeInTheDocument()
  })

  it('a coach of the player’s own academy sees the preview of a private profile', async () => {
    renderAt('/p/p-rayan', 'coach')
    expect(await screen.findByText(PREVIEW, {}, { timeout: 8000 })).toBeInTheDocument()
    expect(screen.getByText(FULL)).toBeInTheDocument()
  })
})

/* ---------------- R21: Scout Lens respects consent ---------------- */

describe('R21 — compare and tray follow current scout-visibility consent', () => {
  it('withdrawing scout visibility prunes the player from the lens', () => {
    const { result } = renderHook(() => useStore(), { wrapper })
    expect(result.current.state.compare).toContain('p-yousef')
    act(() => result.current.actions.updatePrivacy('p-yousef', { consent: { scoutVisibility: false } }))
    expect(result.current.state.compare).not.toContain('p-yousef')
    expect(sel.comparePlayers(result.current.state).map((p) => p.id)).toEqual(['p-ziyad'])
    // and he cannot be put back while consent is withdrawn
    act(() => result.current.actions.toggleCompare('p-yousef'))
    expect(result.current.state.compare).not.toContain('p-yousef')
  })

  const staleLens = (s: AppState) => {
    // Simulates persisted state from before the withdrawal: still in `compare`, consent now off.
    s.players.find((p) => p.id === 'p-yousef')!.consent.scoutVisibility = false
  }

  it('the compare page hides a withdrawn player even if he is still stored in the lens', async () => {
    renderAt('/scout/compare', 'scout', staleLens)
    expect((await screen.findAllByText('Ziad Ashraf', {}, { timeout: 8000 })).length).toBeGreaterThan(0)
    expect(screen.queryByText('Youssef Hassan')).toBeNull()
  })

  it('the compare tray hides a withdrawn player', async () => {
    renderAt('/scout/search', 'scout', staleLens)
    const tray = await screen.findByRole('region', { name: 'Comparison lens' }, { timeout: 8000 })
    expect(within(tray).getByText(/Under the lens · 1 of 3/)).toBeInTheDocument()
    expect(tray.textContent).toContain('Ziad Ashraf')
    expect(tray.textContent).not.toContain('Youssef Hassan')
  })
})

/* ---------------- R22: publishing consent gate and withdrawal ---------------- */

/** A ready v-friendly highlight whose first clip features p-salman, who has no publishing consent in the seed. */
const readyFriendly = (s: AppState) => {
  const v = s.videos.find((x) => x.id === 'v-friendly')!
  const clips = s.clips.filter((c) => c.videoId === 'v-friendly')
  clips.forEach((c) => (c.status = 'approved'))
  clips[0].playerIds = ['p-salman']
  v.status = 'ready'
  v.highlightClipIds = clips.map((c) => c.id)
  v.highlightTitle = { ar: 'ملخص الودية', en: 'Friendly highlight' }
}

describe('R22 — publishing requires consent and withdrawal hides published highlights', () => {
  it('publishVideo refuses while the highlight features a player without publishing consent', () => {
    localStorage.setItem('mohibino.state.v1', JSON.stringify(seedState('media_manager', readyFriendly)))
    const { result } = renderHook(() => useStore(), { wrapper })
    const s = () => result.current.state
    expect(sel.publishBlockers(s(), 'v-friendly').map((p) => p.id)).toEqual(['p-salman'])
    act(() => result.current.actions.publishVideo('v-friendly', { visibility: 'public', attachPlayerIds: ['p-faisal', 'p-salman'], channel: 'official' }))
    expect(sel.video(s(), 'v-friendly')?.status).toBe('ready')
    // Removing his clips clears the gate; only consented players are attached.
    act(() => result.current.actions.removeHighlightPlayers('v-friendly', ['p-salman']))
    expect(sel.publishBlockers(s(), 'v-friendly')).toEqual([])
    act(() => result.current.actions.publishVideo('v-friendly', { visibility: 'public', attachPlayerIds: ['p-faisal', 'p-salman'], channel: 'official' }))
    expect(sel.video(s(), 'v-friendly')?.status).toBe('published')
    expect(sel.video(s(), 'v-friendly')?.attachedPlayerIds).toEqual(['p-faisal'])
  })

  it('the publish page disables publishing until the blocked clips are removed', async () => {
    renderAt('/media/publish/v-friendly', 'media_manager', readyFriendly)
    const publish = await screen.findByRole('button', { name: 'Publish highlight' }, { timeout: 8000 })
    expect(publish).toBeDisabled()
    expect(screen.getByText(/Can’t publish: 1 player\(s\) without publishing consent/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Remove their clips from the highlight' }))
    expect(screen.getByRole('button', { name: 'Publish highlight' })).toBeEnabled()
    expect(screen.queryByText(/Can’t publish/)).toBeNull()
  })

  it('withdrawing publishing consent hides published highlights from public selectors', () => {
    const { result } = renderHook(() => useStore(), { wrapper })
    const finale = () => sel.video(result.current.state, 'v-final')!
    expect(sel.videoPublishable(result.current.state, finale())).toBe(true)
    act(() => result.current.actions.updatePrivacy('p-faisal', { consent: { publishing: false } }))
    expect(sel.videoPublishable(result.current.state, finale())).toBe(false)
    expect(sel.publicVideos(result.current.state).map((v) => v.id)).not.toContain('v-final')
    expect(result.current.state.audit[0].category).toBe('publish')
  })

  it('the public player page drops a highlight once publishing consent is withdrawn', async () => {
    renderAt('/p/p-faisal', 'scout')
    expect((await screen.findAllByText('Final highlights — goals and key moments', {}, { timeout: 8000 })).length).toBeGreaterThan(0)
    cleanup()
    localStorage.clear()
    renderAt('/p/p-faisal', 'scout', (s) => {
      s.players.find((p) => p.id === 'p-faisal')!.consent.publishing = false
    })
    expect(await screen.findByRole('heading', { level: 1, name: 'Fares Adel' }, { timeout: 8000 })).toBeInTheDocument()
    expect(screen.queryByText('Final highlights — goals and key moments')).toBeNull()
    expect(screen.queryByText('Best moments from the skills session')).toBeNull()
  })
})

/* ---------------- A highlight built before one of its clips was rejected ---------------- */

/** v-friendly ready to publish, every featured player consented, then its second clip rejected. */
const staleFriendly = (s: AppState) => {
  readyFriendly(s)
  const clips = s.clips.filter((c) => c.videoId === 'v-friendly')
  clips[0].playerIds = ['p-faisal']
  clips[1].status = 'rejected'
}

describe('a stale highlight cannot be published or stay public', () => {
  it('publishVideo refuses while a highlight clip is no longer approved, until it is removed', () => {
    localStorage.setItem('mohibino.state.v1', JSON.stringify(seedState('media_manager', staleFriendly)))
    const { result } = renderHook(() => useStore(), { wrapper })
    const s = () => result.current.state
    expect(sel.publishBlockers(s(), 'v-friendly')).toEqual([])
    expect(sel.staleHighlightClips(s(), 'v-friendly')).toHaveLength(1)
    act(() => result.current.actions.publishVideo('v-friendly', { visibility: 'public', attachPlayerIds: ['p-faisal'], channel: 'official' }))
    expect(sel.video(s(), 'v-friendly')?.status).toBe('ready')
    act(() => result.current.actions.removeStaleHighlightClips('v-friendly'))
    expect(sel.staleHighlightClips(s(), 'v-friendly')).toEqual([])
    act(() => result.current.actions.publishVideo('v-friendly', { visibility: 'public', attachPlayerIds: ['p-faisal'], channel: 'official' }))
    expect(sel.video(s(), 'v-friendly')?.status).toBe('published')
  })

  it('rejecting a clip of a published highlight takes the highlight off public pages', () => {
    const { result } = renderHook(() => useStore(), { wrapper })
    const finale = () => sel.video(result.current.state, 'v-final')!
    expect(sel.videoPublishable(result.current.state, finale())).toBe(true)
    act(() => result.current.actions.reviewClip(finale().highlightClipIds[0], 'rejected'))
    expect(sel.videoPublishable(result.current.state, finale())).toBe(false)
    expect(sel.publicVideos(result.current.state).map((v) => v.id)).not.toContain('v-final')
  })

  it('the publish page disables publishing and offers to remove the stale clips', async () => {
    renderAt('/media/publish/v-friendly', 'media_manager', staleFriendly)
    const publish = await screen.findByRole('button', { name: 'Publish highlight' }, { timeout: 8000 })
    expect(publish).toBeDisabled()
    expect(screen.getByText(/Can’t publish: 1 clip\(s\) no longer approved/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Remove them from the highlight' }))
    expect(screen.getByRole('button', { name: 'Publish highlight' })).toBeEnabled()
  })
})
