import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { I18nProvider } from '../lib/i18n'
import { StoreProvider } from '../lib/store'
import { createSeed } from '../lib/seed'
import { PermissionDenied, ToastProvider } from '../components/ui/feedback'
import { DeviceProvider } from '../components/layout/prototype'
import { AppRoutes } from '../App'
import { SCREENS } from '../lib/routes'
import type { RoleId } from '../lib/roles'
import type { AppState } from '../lib/types'

function renderAt(path: string, role: RoleId = 'academy_owner', lang: 'ar' | 'en' = 'ar', mutate?: (s: AppState) => void) {
  const seed = { ...createSeed(), role }
  mutate?.(seed)
  localStorage.setItem('mohibino.state.v1', JSON.stringify(seed))
  localStorage.setItem('mohibino.lang', lang)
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

beforeEach(() => {
  localStorage.clear()
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(cleanup)

describe('every screen renders with demo data', () => {
  it.each(SCREENS.map((s) => [s.n, s.sample, s.role] as const))('screen %i (%s) renders an h1 without errors', async (_n, sample, role) => {
    const errors: unknown[] = []
    const spy = vi.spyOn(console, 'error').mockImplementation((...args) => {
      errors.push(args)
    })
    renderAt(sample, role ?? 'academy_owner')
    const h1 = await screen.findAllByRole('heading', { level: 1 }, { timeout: 8000 })
    expect(h1.length).toBeGreaterThanOrEqual(1)
    // The design-system page intentionally showcases the permission-denied component.
    if (sample !== '/design-system') expect(screen.queryByText(/لا تملك صلاحية الوصول/)).toBeNull()
    spy.mockRestore()
    expect(errors).toEqual([])
  })
})

describe('permission and language', () => {
  it('shows the permission-denied state for a role without access', async () => {
    renderAt('/admin', 'guardian')
    expect(await screen.findByText(/لا تملك صلاحية الوصول/)).toBeInTheDocument()
  })
  it.each([
    ['ar', /لا تملك صلاحية الوصول/, /التبديل إلى/],
    ['en', /You don’t have access to this page/, /Switch to/],
  ] as const)('a denied %s route has exactly one h1 and accessible switch-role buttons', async (lang, title, switchLabel) => {
    renderAt('/admin', 'guardian', lang)
    const heading = await screen.findByRole('heading', { level: 1, name: title }, { timeout: 8000 })
    expect(heading.closest('main')).not.toBeNull()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    const buttons = screen.getAllByRole('button', { name: switchLabel })
    expect(buttons.length).toBeGreaterThan(0)
    for (const b of buttons) {
      expect(b).toBeEnabled()
      expect(b.tabIndex).toBe(0)
    }
    // Switching role from the denied state opens the page it was guarding.
    fireEvent.click(buttons[0])
    await waitFor(() => expect(screen.queryByRole('heading', { level: 1, name: title })).toBeNull(), { timeout: 8000 })
    expect(await screen.findAllByRole('heading', { level: 1 }, { timeout: 8000 })).toHaveLength(1)
  })
  it('keeps a lower heading level when the denied state is embedded in another surface', () => {
    render(
      <I18nProvider>
        <main>
          <h1>Host page</h1>
          <PermissionDenied requiredRoles={['academy_owner']} onSwitch={() => {}} />
          <PermissionDenied headingLevel={2} requiredRoles={['academy_owner']} />
        </main>
      </I18nProvider>,
    )
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 3, name: /لا تملك صلاحية الوصول/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /لا تملك صلاحية الوصول/ })).toBeInTheDocument()
  })
  it('sets document direction from the language', async () => {
    renderAt('/', 'academy_owner', 'en')
    await screen.findAllByRole('heading', { level: 1 }, { timeout: 8000 })
    expect(document.documentElement.dir).toBe('ltr')
    cleanup()
    renderAt('/', 'academy_owner', 'ar')
    await screen.findAllByRole('heading', { level: 1 }, { timeout: 8000 })
    expect(document.documentElement.dir).toBe('rtl')
  })
  it('renders the 404 page for unknown routes', async () => {
    renderAt('/does-not-exist')
    expect(await screen.findByText(/هذا الممر لا يؤدي إلى الملعب/)).toBeInTheDocument()
  })
})

describe('tiered Talent Passport privacy', () => {
  const PHONE = /\+\s?(20|966)/
  it('public visitors only see a sealed teaser', async () => {
    renderAt('/p/p-yousef', 'organizer', 'en')
    expect(await screen.findByText(/Full sporting evidence is for verified scouts only/)).toBeInTheDocument()
    expect(screen.queryByText(/Skills evolution/)).toBeNull()
    expect(document.body.textContent).not.toMatch(PHONE)
  })
  it('verified scouts see full sporting evidence when scout-visibility consent is active', async () => {
    renderAt('/p/p-yousef', 'scout', 'en')
    expect(await screen.findByText(/Skills evolution/)).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(PHONE)
  })
  it('scouts get a sealed passport when the guardian has not enabled scout visibility', async () => {
    renderAt('/p/p-yousef', 'scout', 'en', (s) => {
      const p = s.players.find((x) => x.id === 'p-yousef')!
      p.consent.scoutVisibility = false
    })
    expect(await screen.findByText(/hasn’t enabled scout visibility yet/)).toBeInTheDocument()
    expect(screen.queryByText(/Skills evolution/)).toBeNull()
  })
  it('private profiles stay sealed for scouts', async () => {
    renderAt('/p/p-salman', 'scout', 'en')
    expect(await screen.findByText(/This profile is private/)).toBeInTheDocument()
  })
})

describe('home drill pages', () => {
  const consentedSalman = (s: AppState) => {
    const p = s.players.find((x) => x.id === 'p-salman')!
    p.status = 'active'
    p.consent = { ...p.consent, profile: true }
    s.drillAssignments.unshift({ id: 'da-test', drillId: 'd-juggle', playerId: 'p-salman', assignedBy: { ar: 'ك. خالد', en: 'Coach Khaled' }, assignedAt: '2026-11-28T10:00:00', dueOn: '2026-12-05', reason: { ar: 'سبب', en: 'Because your first touch needs work' }, status: 'assigned' })
  }

  it('lets the player film the proof and send it to the coach', async () => {
    renderAt('/player/drills/da-test', 'player', 'en', consentedSalman)
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.getAllByText(/Because your first touch needs work/).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: /Use sample file/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Send to your coach/ }))
    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem('mohibino.state.v1')!) as AppState
      expect(stored.drillAssignments.find((x) => x.id === 'da-test')?.status).toBe('submitted')
    })
  })

  it('does not show another player’s drill', async () => {
    renderAt('/player/drills/da-1', 'player', 'en')
    expect(await screen.findByText(/Drill not found/)).toBeInTheDocument()
  })
})

describe('monthly family report pages', () => {
  it('shows the guardian the report and marks it read', async () => {
    renderAt('/guardian/reports/fr-rayan-2026-11', 'guardian', 'en')
    expect(await screen.findByRole('heading', { level: 1, name: /November report/ })).toBeInTheDocument()
    expect(screen.getAllByText(/Home drills/).length).toBeGreaterThan(0)
    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem('mohibino.state.v1')!) as AppState
      expect(stored.familyReports.find((r) => r.id === 'fr-rayan-2026-11')?.readAt).toBeTruthy()
    })
  })

  it('lets the coach write and send the report from the development report', async () => {
    renderAt('/coach/players/p-faisal/report', 'coach', 'en')
    const box = await screen.findByLabelText(/Your message to the family/)
    fireEvent.change(box, { target: { value: 'A strong month — keep scanning before passing.' } })
    fireEvent.click(screen.getByRole('button', { name: /Send the report to the family/ }))
    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem('mohibino.state.v1')!) as AppState
      expect(stored.familyReports.find((r) => r.playerId === 'p-faisal')?.message).toBe('A strong month — keep scanning before passing.')
    })
  })
})
