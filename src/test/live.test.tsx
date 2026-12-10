import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { I18nProvider } from '../lib/i18n'
import { ToastProvider } from '../components/ui/feedback'
import { SessionProvider } from '../live/session'
import { LiveRoutes } from '../live/LiveApp'
import { readMode } from '../live/config'
import { createApi } from '../live/api'
import { runUpload } from '../live/upload'
import { refreshAll, useResource } from '../live/useResource'
import { notificationTarget } from '../live/pages/notifications'
import { API, CODE, FakeBackend } from './live/fakeBackend'

const OWNER = '+999100000001'
const COACH = '+999100000002'
const GUARDIAN = '+999200000001'
const OTHER_GUARDIAN = '+999200000002'

let backend: FakeBackend

function renderLive(path: string, opts: { token?: string; lang?: 'ar' | 'en' } = {}) {
  sessionStorage.clear()
  if (opts.token) sessionStorage.setItem('mohibino.live.token', opts.token)
  localStorage.setItem('mohibino.lang', opts.lang ?? 'en')
  return render(
    <MemoryRouter initialEntries={[path]}>
      <I18nProvider>
        <ToastProvider>
          <SessionProvider apiUrl={API}>
            <LiveRoutes />
          </SessionProvider>
        </ToastProvider>
      </I18nProvider>
    </MemoryRouter>,
  )
}

/** A small fake video: 10 bytes with a 4-byte part size = 3 parts. */
const video = (name = 'drill.mp4') => new File([new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])], name, { type: 'video/mp4', lastModified: 1 })

async function uploadVia(user: ReturnType<typeof userEvent.setup>, file = video()) {
  await user.upload(screen.getByLabelText('Choose a video'), file)
  await user.click(screen.getByRole('checkbox', { name: /I read the instructions/ }))
  await user.click(screen.getByRole('button', { name: 'Upload' }))
}

function world() {
  const academy = backend.academy('Fictional Academy', OWNER, COACH)
  const { player, link } = backend.player(academy.id, 'Kid One', GUARDIAN, { linked: true, consent: true })
  return { academy, player, link }
}

beforeEach(() => {
  backend = new FakeBackend()
  vi.stubGlobal('fetch', backend.fetch)
  // crypto.subtle is available in jsdom on Node 24; nothing to stub.
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  sessionStorage.clear()
  localStorage.clear()
})

describe('build-time mode', () => {
  it('defaults to the demo and refuses an unusable live configuration', () => {
    expect(readMode({}).mode).toBe('demo')
    expect(readMode({ VITE_APP_MODE: 'live' }).problem).toMatch(/not set/)
    expect(readMode({ VITE_APP_MODE: 'live', VITE_API_URL: 'http://api.example.com' }).problem).toMatch(/HTTPS/)
    expect(readMode({ VITE_APP_MODE: 'live', VITE_API_URL: 'http://localhost:3000/' })).toEqual({ mode: 'live', apiUrl: 'http://localhost:3000', problem: null })
  })
})

describe('live mode never shows fictional data', () => {
  it('shows the real error and no seed when /me fails', async () => {
    world()
    backend.fail.set('/me', { status: 500, code: 'internal' })
    renderLive('/', { token: backend.tokenFor(COACH) })
    expect(await screen.findByText(/internal/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Try again|Retry/ })).toBeInTheDocument()
    // Names from the demo seed never appear in live mode.
    expect(document.body.textContent).not.toMatch(/Youssef|Omar|Al Ahly|Nile Stars/)
  })

  it('shows an empty state, not demo players, for a new academy', async () => {
    backend.academy('Empty Academy', OWNER)
    renderLive(`/academy/${backend.academies[0].id}`, { token: backend.tokenFor(OWNER) })
    expect(await screen.findByText('No players yet')).toBeInTheDocument()
  })

  it('a failing list shows its error with a retry', async () => {
    const { academy } = world()
    backend.fail.set(`/academies/${academy.id}/players`, { status: 503, code: 'unavailable' })
    renderLive(`/academy/${academy.id}`, { token: backend.tokenFor(COACH) })
    expect(await screen.findByText(/unavailable/)).toBeInTheDocument()
    backend.fail.clear()
    fireEvent.click(screen.getByRole('button', { name: /Try again|Retry/ }))
    expect(await screen.findByText('Kid One')).toBeInTheDocument()
  })
})

describe('journey: invite → OTP → consent → reel', () => {
  it('a guardian accepts the invite, logs in, consents and sees the approved clip', async () => {
    const user = userEvent.setup()
    const academy = backend.academy('Fictional Academy', OWNER, COACH)
    const { player, link } = backend.player(academy.id, 'Kid Two', OTHER_GUARDIAN)
    backend.approvedClip(player.id, 'First touch drill')

    renderLive(`/invite/${link.token}`)
    expect(await screen.findByText(/Fictional Academy/)).toBeInTheDocument()
    expect(document.body.textContent).not.toContain('Kid Two') // the public preview has no child data
    await user.click(screen.getByRole('button', { name: /Log in/ }))

    await user.type(await screen.findByLabelText(/^Mobile number/), OTHER_GUARDIAN)
    await user.click(screen.getByRole('checkbox', { name: /receive the login code on Telegram/ }))
    await user.click(screen.getByRole('button', { name: 'Send code' }))
    const first = await screen.findByLabelText('Login code 1')
    await user.click(first)
    await user.keyboard(CODE)
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    await user.click(await screen.findByRole('button', { name: /Accept/ }))
    expect(await screen.findByText('Draft consent text for the pilot.')).toBeInTheDocument()
    expect(screen.getByText(/not been reviewed by a lawyer/)).toBeInTheDocument()
    const agree = screen.getByRole('button', { name: 'I agree' })
    expect(agree).toBeDisabled()
    await user.click(screen.getByRole('checkbox', { name: /I am this child’s guardian/ }))
    await user.click(agree)

    // The child page opens on the card; the clip is under Highlights.
    await user.click(await screen.findByRole('tab', { name: 'Highlights' }))
    expect(await screen.findByText('First touch drill')).toBeInTheDocument()
    expect(sessionStorage.getItem('mohibino.live.token')).toBeTruthy()
    expect(localStorage.getItem('mohibino.live.token')).toBeNull()
  })

  it('the wrong phone cannot accept an invite', async () => {
    const user = userEvent.setup()
    const academy = backend.academy('Fictional Academy', OWNER)
    const { link } = backend.player(academy.id, 'Kid Three', OTHER_GUARDIAN)
    renderLive(`/invite/${link.token}`, { token: backend.tokenFor(GUARDIAN) })
    await user.click(await screen.findByRole('button', { name: /Accept/ }))
    expect(await screen.findByText(/This invitation is for another number/)).toBeInTheDocument()
  })
})

describe('journey: assignment → upload → review', () => {
  it('coach assigns, guardian uploads the video, coach reviews with a note the family sees', async () => {
    const user = userEvent.setup()
    const { academy, player } = world()

    // Coach assigns
    let view = renderLive(`/academy/${academy.id}/players/${player.id}?tab=exercises`, { token: backend.tokenFor(COACH) })
    await screen.findByRole('option', { name: 'Ball juggling' }) // the library loads after the form
    await user.selectOptions(screen.getByRole('combobox', { name: /^Exercise/ }), 'ex-1')
    await user.click(screen.getByRole('button', { name: 'Assign' }))
    expect(await screen.findByText('Waiting for the video')).toBeInTheDocument()
    view.unmount()

    // Guardian uploads
    view = renderLive(`/child/${player.id}?tab=exercises`, { token: backend.tokenFor(GUARDIAN) })
    await user.click(await screen.findByRole('button', { name: 'Upload the video' }))
    await uploadVia(user)
    expect(await screen.findByText('Waiting for the coach')).toBeInTheDocument()
    expect([...backend.uploads.values()][0].parts.size).toBe(3)
    view.unmount()

    // Coach reviews
    view = renderLive(`/academy/${academy.id}/submissions`, { token: backend.tokenFor(COACH) })
    const done = await screen.findByRole('button', { name: 'Done' })
    expect(done).toBeDisabled() // a note is required
    await user.type(screen.getByLabelText(/Your note for the family/), 'Great control, keep the ball lower.')
    await user.click(done)
    expect(await screen.findByText('No videos to review')).toBeInTheDocument()
    view.unmount()

    renderLive(`/child/${player.id}?tab=exercises`, { token: backend.tokenFor(GUARDIAN) })
    expect(await screen.findByText('Great control, keep the ball lower.')).toBeInTheDocument()
  })

  it('coach upload goes to review and approval needs the other-children check', async () => {
    const user = userEvent.setup()
    const { academy, player } = world()
    let view = renderLive(`/academy/${academy.id}/players/${player.id}`, { token: backend.tokenFor(COACH) })
    await screen.findByText('Upload a training clip')
    await uploadVia(user)
    expect(await screen.findByText('Waiting for review')).toBeInTheDocument()
    view.unmount()

    view = renderLive(`/academy/${academy.id}/review`, { token: backend.tokenFor(COACH) })
    const approve = await screen.findByRole('button', { name: 'Approve' })
    expect(approve).toBeDisabled()
    await user.click(screen.getByRole('radio', { name: /A child without permission is visible/ }))
    expect(approve).toBeDisabled()
    await user.click(screen.getByRole('radio', { name: /No other child clearly visible/ }))
    await user.click(approve)
    expect(await screen.findByText('Nothing waiting for review')).toBeInTheDocument()
    view.unmount()

    renderLive(`/child/${player.id}?tab=reel`, { token: backend.tokenFor(GUARDIAN) })
    expect(await screen.findAllByLabelText('Training clip')).toHaveLength(1)
  })
})

describe('journey: report → notification → read', () => {
  it('coach sends the report, the guardian gets a notification, reads it, the coach sees the receipt', async () => {
    const user = userEvent.setup()
    const { academy, player } = world()
    backend.user(GUARDIAN).name = 'Parent Fictional'

    let view = renderLive(`/academy/${academy.id}/players/${player.id}?tab=reports`, { token: backend.tokenFor(COACH) })
    await user.click(await screen.findByRole('button', { name: /Prepare the/ }))
    const send = await screen.findByRole('button', { name: 'Send to the family' })
    expect(send).toBeDisabled()
    await user.type(screen.getByLabelText(/^Summary/), 'A steady month.')
    await user.click(send)
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Send' }))
    expect(await screen.findByText(/Not read yet/)).toBeInTheDocument()
    const reportId = backend.reports[0].id
    view.unmount()

    view = renderLive('/notifications', { token: backend.tokenFor(GUARDIAN) })
    const item = await screen.findByRole('button', { name: /The monthly report has arrived/ })
    expect(await screen.findByRole('button', { name: /Notifications/ })).toHaveTextContent('1')
    item.focus()
    await user.keyboard('{Enter}')
    expect(await screen.findByText('A steady month.')).toBeInTheDocument()
    expect(backend.notifs[0].readAt).not.toBeNull()
    view.unmount()

    renderLive(`/academy/${academy.id}/reports/${reportId}`, { token: backend.tokenFor(COACH) })
    expect(await screen.findByText(/Read by: Parent Fictional/)).toBeInTheDocument()
  })

  it('routes every notification kind to its screen', () => {
    const base = { id: 'n', academyId: 'a', playerId: 'p', entityType: 'x', entityId: 'e', count: 1, data: {}, readAt: null, createdAt: '', updatedAt: '' }
    expect(notificationTarget({ ...base, kind: 'report_sent' })).toBe('/child/p/reports/e')
    expect(notificationTarget({ ...base, kind: 'clips_approved' })).toBe('/child/p?tab=reel')
    expect(notificationTarget({ ...base, kind: 'exercise_submitted' })).toBe('/academy/a/submissions')
    expect(notificationTarget({ ...base, kind: 'note_shared' })).toBe('/child/p?tab=notes')
  })
})

describe('401, 403, revoked and withdrawn', () => {
  it('an expired token returns to login with the reason, and the token is cleared', async () => {
    world()
    const token = backend.tokenFor(COACH)
    backend.expiredTokens.add(token)
    renderLive('/', { token })
    expect(await screen.findByText('Your session expired. Log in again.')).toBeInTheDocument()
    expect(sessionStorage.getItem('mohibino.live.token')).toBeNull()
  })

  it('log out everywhere invalidates the token on the server', async () => {
    const user = userEvent.setup()
    const { academy } = world()
    const token = backend.tokenFor(COACH)
    renderLive(`/academy/${academy.id}`, { token })
    await screen.findByText('Kid One')
    await user.click(screen.getByText('Account'))
    await user.click(screen.getByRole('button', { name: 'Log out everywhere' }))
    expect(await screen.findByText('You were logged out on every device.')).toBeInTheDocument()
    expect(backend.tokens.has(token)).toBe(false)
  })

  it('a coach of another academy is refused, without a request for its data', async () => {
    const { academy } = world()
    backend.academy('Other Academy', '+999100000009')
    renderLive(`/academy/${academy.id}`, { token: backend.tokenFor('+999100000009') })
    expect(await screen.findByText('You don’t have access to this academy')).toBeInTheDocument()
    expect(backend.calls.some((c) => c.path.startsWith(`/academies/${academy.id}`))).toBe(false)
  })

  it('a revoked guardian no longer sees the child', async () => {
    const { player, link } = world()
    link.status = 'revoked'
    renderLive(`/child/${player.id}`, { token: backend.tokenFor(GUARDIAN) })
    expect(await screen.findByText('This child is not linked to your account')).toBeInTheDocument()
  })

  it('a 403 from the API is shown as such', async () => {
    const { player } = world()
    backend.fail.set(`/players/${player.id}/consent`, { status: 403, code: 'forbidden' })
    renderLive(`/child/${player.id}`, { token: backend.tokenFor(GUARDIAN) })
    expect(await screen.findByText('You are not allowed to do this.')).toBeInTheDocument()
  })

  it('withdrawing consent hides everything and blocks the coach', async () => {
    const user = userEvent.setup()
    const { academy, player } = world()
    backend.approvedClip(player.id, 'Old clip')
    let view = renderLive(`/child/${player.id}/consent`, { token: backend.tokenFor(GUARDIAN) })
    await user.click(await screen.findByRole('button', { name: 'Withdraw consent' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Withdraw consent' }))
    expect(await screen.findByRole('button', { name: 'I agree' })).toBeInTheDocument()
    view.unmount()

    view = renderLive(`/child/${player.id}`, { token: backend.tokenFor(GUARDIAN) })
    expect(await screen.findByText('Your consent is needed first')).toBeInTheDocument()
    expect(screen.queryByText('Old clip')).toBeNull()
    view.unmount()

    renderLive(`/academy/${academy.id}/players/${player.id}`, { token: backend.tokenFor(COACH) })
    expect(await screen.findByText(/Nothing can be uploaded or added for this child/)).toBeInTheDocument()
    expect(screen.queryByText('Upload a training clip')).toBeNull()
  })
})

describe('found in the browser run against the real API', () => {
  it('an already-open page shows new content when a notification is opened (refreshAll)', async () => {
    const { player } = world()
    renderLive(`/child/${player.id}?tab=reel`, { token: backend.tokenFor(GUARDIAN) })
    expect(await screen.findByText('No clips yet')).toBeInTheDocument()
    backend.approvedClip(player.id, 'Fresh clip')
    await act(async () => refreshAll())
    expect(await screen.findByText('Fresh clip')).toBeInTheDocument()
  })

  it('the report shows the videos-sent count from facts.exercises.videosSubmitted', async () => {
    const { academy, player } = world()
    backend.reports.push({ id: 'rep-x', playerId: player.id, year: 2026, month: 12, version: 1, status: 'draft', summary: null, strengths: null, nextStep: null, sentAt: null, reads: [] })
    const a = { id: 'asg-x', playerId: player.id, exerciseId: 'ex-1', status: 'reviewed' as const, dueOn: '2026-12-15', coachNote: null, attemptCount: 1 }
    backend.assignments.push(a)
    backend.subs.push({ id: 'sub-x', assignmentId: a.id, attemptNo: 1, status: 'reviewed', outcome: 'done', reviewNote: 'ok', submittedAt: '2026-12-08T10:00:00Z' })
    renderLive(`/academy/${academy.id}/reports/rep-x`, { token: backend.tokenFor(COACH) })
    const label = await screen.findByText('Videos sent')
    expect(label.nextElementSibling).toHaveTextContent('1')
  })

  it('a failed upload is not listed as waiting for review', async () => {
    const { academy, player } = world()
    backend.assets.push({ id: 'asset-bad', playerId: player.id, caption: 'Broken file', reviewStatus: 'pending_review', createdAt: new Date().toISOString(), quarantined: false, status: 'failed' })
    renderLive(`/academy/${academy.id}/players/${player.id}`, { token: backend.tokenFor(COACH) })
    expect(await screen.findByText('Upload failed: invalid file')).toBeInTheDocument()
    expect(screen.queryByText('Waiting for review')).toBeNull()
  })

  it('a withdrawn consent is shown as withdrawn to staff', async () => {
    const { academy, player } = world()
    backend.consent.set(player.id, { granted: false, at: new Date().toISOString() })
    renderLive(`/academy/${academy.id}`, { token: backend.tokenFor(COACH) })
    expect(await screen.findByText('Consent withdrawn')).toBeInTheDocument()
  })
})

describe('switching child mid-request', () => {
  it('useResource drops a late response for the previous key', async () => {
    let resolveA!: (v: string) => void
    const loads: Record<string, () => Promise<string>> = {
      a: () => new Promise((r) => (resolveA = r)),
      b: () => Promise.resolve('data of B'),
    }
    const { result, rerender } = renderHook(({ k }) => useResource(k, () => loads[k]()), { initialProps: { k: 'a' } })
    expect(result.current.loading).toBe(true)
    rerender({ k: 'b' })
    await waitFor(() => expect(result.current.data).toBe('data of B'))
    await act(async () => resolveA('data of A'))
    expect(result.current.data).toBe('data of B')
  })

  it('a slow reel for child A never appears on child B’s page', async () => {
    const user = userEvent.setup()
    const { academy, player: a } = world()
    const { player: b } = backend.player(academy.id, 'Kid Four', GUARDIAN, { linked: true, consent: true })
    backend.approvedClip(a.id, 'Clip of A')
    backend.approvedClip(b.id, 'Clip of B')
    const release = backend.hold(`/players/${a.id}/reel`)
    renderLive(`/child/${a.id}?tab=reel`, { token: backend.tokenFor(GUARDIAN) })
    await waitFor(() => expect(backend.calls.some((c) => c.path === `/players/${a.id}/reel`)).toBe(true))
    // Switch through the picker while A's reel is still loading.
    await user.click(screen.getByRole('link', { name: 'Switch' }))
    await user.click(await screen.findByRole('button', { name: /Kid Four/ }))
    await user.click(await screen.findByRole('tab', { name: 'Highlights' }))
    expect(await screen.findByText('Clip of B')).toBeInTheDocument()
    await act(async () => release())
    expect(screen.queryByText('Clip of A')).toBeNull()
  })
})

describe('player card', () => {
  it('the coach rates a month and the family sees the card first, with sharing and scouts marked coming soon', async () => {
    const user = userEvent.setup()
    const { academy, player } = world()
    let view = renderLive(`/academy/${academy.id}/players/${player.id}?tab=card`, { token: backend.tokenFor(COACH) })
    expect(await screen.findByText(/Not rated by the coach yet/)).toBeInTheDocument()
    const save = screen.getByRole('button', { name: 'Save the rating' })
    expect(save).toBeDisabled()
    for (const [label, v] of [['Speed', '70'], ['Passing', '80'], ['Shooting', '60'], ['Dribbling', '70'], ['Fitness', '74'], ['Discipline', '80']] as const) await user.type(screen.getByLabelText(label), v)
    await user.click(save)
    await waitFor(() => expect(backend.calls.some((c) => c.method === 'PUT' && c.path === `/players/${player.id}/ratings`)).toBe(true))
    expect(backend.ratings).toHaveLength(1)
    expect(await screen.findAllByText('72')).not.toHaveLength(0)
    view.unmount()

    view = renderLive(`/child/${player.id}`, { token: backend.tokenFor(GUARDIAN) })
    expect(await screen.findByRole('tab', { name: 'Card and journey' })).toHaveAttribute('aria-selected', 'true')
    expect(await screen.findByText('Rated by the coach')).toBeInTheDocument()
    expect(screen.getByText('72')).toBeInTheDocument()
    expect(screen.getByText(/children are never ranked/)).toBeInTheDocument()
    expect(screen.getAllByText('Coming soon')).toHaveLength(2)
    expect(screen.queryByRole('button', { name: /Share/ })).toBeNull()
    view.unmount()
  })

  it('a guardian without consent gets no card request answered', async () => {
    const { academy } = world()
    const { player } = backend.player(academy.id, 'Kid Five', GUARDIAN, { linked: true, consent: false })
    renderLive(`/child/${player.id}`, { token: backend.tokenFor(GUARDIAN) })
    expect(await screen.findByText('Your consent is needed first')).toBeInTheDocument()
    expect(backend.calls.some((c) => c.path === `/players/${player.id}/progress`)).toBe(false)
  })
})

describe('language, RTL and keyboard', () => {
  it('Arabic is RTL by default and the toggle switches to English', async () => {
    const user = userEvent.setup()
    world()
    renderLive('/login', { lang: 'ar' })
    expect(await screen.findByRole('heading', { name: 'تسجيل الدخول' })).toBeInTheDocument()
    expect(document.documentElement.dir).toBe('rtl')
    await user.click(screen.getByRole('button', { name: 'English' }))
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(document.documentElement.dir).toBe('ltr')
  })

  it('player tabs work with the arrow keys and point at their panel', async () => {
    const user = userEvent.setup()
    const { academy, player } = world()
    renderLive(`/academy/${academy.id}/players/${player.id}`, { token: backend.tokenFor(COACH) })
    const clips = await screen.findByRole('tab', { name: 'Training clips' })
    expect(clips).toHaveAttribute('aria-selected', 'true')
    clips.focus()
    await user.keyboard('{ArrowRight}')
    const exercises = screen.getByRole('tab', { name: 'Exercises' })
    expect(exercises).toHaveAttribute('aria-selected', 'true')
    expect(exercises).toHaveFocus()
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', exercises.id)
  })

  it('the OTP input keeps each digit in its box', async () => {
    const user = userEvent.setup()
    renderLive('/login')
    await user.type(await screen.findByLabelText(/^Mobile number/), '01001234567')
    await user.click(screen.getByRole('checkbox', { name: /receive the login code/ }))
    await user.click(screen.getByRole('button', { name: 'Send code' }))
    await user.type(await screen.findByLabelText('Login code 3'), '7')
    expect(screen.getByLabelText('Login code 3')).toHaveValue('7')
    expect(screen.getByLabelText('Login code 1')).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Log in' })).toBeDisabled()
  })
})

describe('interrupted uploads', () => {
  const fakeSession = () => ({ uploadId: 'up-x', mediaAssetId: 'asset-x', status: 'active' as const, partSize: 4, partCount: 3, sizeBytes: 10, expiresAt: '' })

  function fakeApi(completed: { partNumber: number; size: number }[]) {
    const put: number[] = []
    const api = {
      ...createApi({ baseUrl: API, getToken: () => 't', onUnauthorized: () => undefined }),
      uploadStatus: async () => ({ upload: fakeSession(), completedParts: completed }),
      partUrls: async (_id: string, nums: number[]) => ({ parts: nums.map((n) => ({ partNumber: n, url: `http://storage.test/${n}` })) }),
      completeUpload: async () => ({ upload: fakeSession(), asset: { id: 'asset-x', status: 'ready' } }),
    }
    return { api, put }
  }

  it('resumes: only the parts the server does not have are sent again', async () => {
    const { api } = fakeApi([{ partNumber: 1, size: 4 }, { partNumber: 2, size: 1 } /* truncated */])
    const sent: string[] = []
    const fetchImpl = (async (url: string) => {
      sent.push(url)
      return new Response(null, { status: 200 })
    }) as unknown as typeof fetch
    await runUpload({ api, file: video(), start: async () => ({ upload: fakeSession() }), fetchImpl })
    expect(sent).toEqual(['http://storage.test/2', 'http://storage.test/3'])
  })

  it('asks for a new URL when a part URL expired', async () => {
    const { api } = fakeApi([])
    let first = true
    const sent: string[] = []
    const fetchImpl = (async (url: string) => {
      sent.push(url)
      if (first) {
        first = false
        return new Response(null, { status: 403 })
      }
      return new Response(null, { status: 200 })
    }) as unknown as typeof fetch
    await runUpload({ api, file: video(), start: async () => ({ upload: fakeSession() }), fetchImpl })
    expect(sent).toEqual(['http://storage.test/1', 'http://storage.test/2', 'http://storage.test/3', 'http://storage.test/1'])
  })

  it('pausing aborts without an error and the same file resumes the same upload', async () => {
    const user = userEvent.setup()
    const { academy, player } = world()
    const release = backend.hold('/uploads/')
    renderLive(`/academy/${academy.id}/players/${player.id}`, { token: backend.tokenFor(COACH) })
    await screen.findByText('Upload a training clip')
    await uploadVia(user)
    await user.click(await screen.findByRole('button', { name: 'Pause' }))
    release()
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Pause' })).toBeNull())
    expect(screen.queryByText('The upload did not finish')).toBeNull()
    // The file and the acknowledgement are kept: one click resumes.
    await user.click(screen.getByRole('button', { name: 'Upload' }))
    expect(await screen.findByText('Waiting for review')).toBeInTheDocument()
    expect(backend.uploads.size).toBe(1) // resumed by fingerprint, not a second upload
  })
})
