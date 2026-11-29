import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { I18nProvider } from '../lib/i18n'
import { StoreProvider } from '../lib/store'
import { createSeed } from '../lib/seed'
import { ToastProvider } from '../components/ui/feedback'
import { DeviceProvider } from '../components/layout/prototype'
import { AppRoutes } from '../App'
import { SCREENS } from '../lib/routes'
import type { RoleId } from '../lib/roles'

function renderAt(path: string, role: RoleId = 'academy_owner', lang: 'ar' | 'en' = 'ar') {
  localStorage.setItem('mohibino.state.v1', JSON.stringify({ ...createSeed(), role }))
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
    expect(await screen.findByText(/لم نجد هذه الصفحة/)).toBeInTheDocument()
  })
})
