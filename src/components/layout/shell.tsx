import { useLayoutEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { Bell, ChevronLeft, Home, LogOut, Map, Menu, Palette } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { ROLES, rolesForArea, themeForRole, type Area, type RoleId, type Theme } from '../../lib/roles'
import { Avatar, IconButton, LinkButton, Logo, cn } from '../ui/primitives'
import { ActionDock, CommandBar } from './command'
import { Drawer, PermissionDenied } from '../ui/feedback'
import { useSwitchRole } from './prototype'

/* ---------------- Theme ---------------- */

/** Sets the hybrid theme (and role light) on <html> so portals — modals, drawers — follow it too. */
export function useDocumentTheme(theme: Theme, role?: RoleId) {
  useLayoutEffect(() => {
    const el = document.documentElement
    el.dataset.theme = theme
    if (role) el.dataset.role = role
    else delete el.dataset.role
  }, [theme, role])
}

/* ---------------- Page header & breadcrumbs ---------------- */

export type Crumb = { label: string; to?: string }

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const { t } = useI18n()
  return (
    <nav aria-label={t('مسار التنقل', 'Breadcrumb')}>
      <ol className="flex flex-wrap items-center gap-1 text-[12.5px] text-ink-2">
        {items.map((c, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronLeft className="size-3.5 ltr:rotate-180" aria-hidden />}
            {c.to && i < items.length - 1 ? (
              <Link to={c.to} className="font-semibold hover:text-ink hover:underline">{c.label}</Link>
            ) : (
              <span aria-current={i === items.length - 1 ? 'page' : undefined} className="font-semibold text-ink">{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function PageHeader({ title, subtitle, crumbs, actions, badge }: { title: ReactNode; subtitle?: ReactNode; crumbs?: Crumb[]; actions?: ReactNode; badge?: ReactNode }) {
  return (
    <header className="mb-6">
      {crumbs && crumbs.length > 0 && <div className="mb-2"><Breadcrumbs items={crumbs} /></div>}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-2 text-[22px] sm:text-[26px] font-extrabold leading-tight text-ink">
            {title} {badge}
          </h1>
          {subtitle && <p className="mt-1 max-w-3xl text-[14px] text-ink-2">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  )
}

/* ---------------- App shell (role areas) ---------------- */

function RailLink({ to, end, icon: Icon, children, onNavigate }: { to: string; end?: boolean; icon: typeof Home; children: ReactNode; onNavigate?: () => void }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-bold transition-colors',
          isActive ? 'bg-[rgb(var(--role-a-rgb)/0.14)] text-white' : 'text-ink-2 hover:bg-ink/[0.06] hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          <span className={cn('absolute inset-y-2 start-0 w-[3px] rounded-e-full transition-opacity', isActive ? 'bg-[var(--role-a)] opacity-100' : 'opacity-0')} aria-hidden />
          <Icon className={cn('size-[18px] shrink-0', isActive && 'text-[var(--role-ink)]')} aria-hidden />
          <span className="truncate">{children}</span>
        </>
      )}
    </NavLink>
  )
}

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const { state } = useStore()
  const { tl, t } = useI18n()
  const role = ROLES[state.role]
  return (
    <div className="flex flex-1 flex-col gap-1">
      <nav aria-label={t('القائمة الرئيسية', 'Main navigation')} className="flex flex-col gap-1">
        {role.nav.map((item) => (
          <RailLink key={item.to} to={item.to} end={item.end} icon={item.icon} onNavigate={onNavigate}>{tl(item.label)}</RailLink>
        ))}
        <RailLink to="/notifications" icon={Bell} onNavigate={onNavigate}>{t('الإشعارات', 'Notifications')}</RailLink>
      </nav>
      <nav aria-label={t('مرجع النموذج الأولي', 'Prototype reference')} className="mt-auto flex flex-col gap-1 border-t border-line pt-3">
        <p className="px-3 pb-1 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-3">{t('مرجع النموذج', 'Prototype')}</p>
        <RailLink to="/journeys" icon={Map} onNavigate={onNavigate}>{t('خريطة الرحلات', 'Journey map')}</RailLink>
        <RailLink to="/design-system" icon={Palette} onNavigate={onNavigate}>{t('نظام التجربة', 'Experience system')}</RailLink>
        <Link to="/" onClick={onNavigate} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-bold text-ink-2 hover:bg-ink/[0.06] hover:text-ink">
          <Home className="size-[18px]" aria-hidden /> {t('الموقع العام', 'Public website')}
        </Link>
        <Link to="/auth/role" onClick={onNavigate} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-bold text-ink-2 hover:bg-ink/[0.06] hover:text-ink">
          <LogOut className="size-[18px] rtl:-scale-x-100" aria-hidden /> {t('تبديل الدور', 'Switch role')}
        </Link>
      </nav>
    </div>
  )
}

/** Role identity card — each role gets its own light while staying one product. */
function RoleCard() {
  const { state } = useStore()
  const { tl, t } = useI18n()
  const role = ROLES[state.role]
  const academy = sel.academy(state, state.orgId)
  const org = state.organizations.find((o) => o.id === state.orgId)
  const orgName = academy ? tl(academy.name) : org ? tl(org.name) : role.orgKind === 'platform' ? t('منصة موهبينو', 'MOHIBINO Platform') : t('حساب عائلي', 'Family account')
  return (
    <div className="relative shrink-0 overflow-hidden rounded-2xl border border-line bg-surface p-3">
      <div className="pointer-events-none absolute -top-10 start-1/2 h-24 w-40 -translate-x-1/2 rounded-full bg-[rgb(var(--role-a-rgb)/0.25)] blur-2xl" aria-hidden />
      <div className="relative flex items-center gap-2.5">
        <Avatar name={role.persona.en} hue={(state.role.length * 47) % 360} size={38} />
        <div className="min-w-0">
          <p className="truncate text-[13.5px] font-extrabold leading-tight">{tl(role.persona)}</p>
          <p className="truncate text-[11.5px] font-bold text-[var(--role-ink)]">{tl(role.label)}</p>
        </div>
      </div>
      <p className="relative mt-2 truncate border-t border-line pt-2 text-[11.5px] text-ink-2">{orgName}</p>
    </div>
  )
}

export function AppShell({ area }: { area: Area }) {
  const { state } = useStore()
  const { t } = useI18n()
  const [menu, setMenu] = useState(false)
  const switchRole = useSwitchRole()
  const loc = useLocation()
  const role = ROLES[state.role]
  const allowed = role.areas.includes(area)
  useDocumentTheme(themeForRole(state.role), state.role)

  return (
    <div data-role={state.role} className="min-h-[calc(100vh-var(--tb))] bg-canvas lg:grid lg:grid-cols-[256px_1fr]">
      {/* Stadium rail (desktop) */}
      <aside data-theme="night" data-role={state.role} className="sticky top-[var(--tb)] hidden h-[calc(100vh-var(--tb))] flex-col gap-4 overflow-y-auto border-e border-line bg-night px-3 py-5 scrollbar-thin lg:flex">
        <Link to={role.home} className="shrink-0 px-2" aria-label={t('موهبينو — الرئيسية', 'MOHIBINO — home')}>
          <Logo inverted />
        </Link>
        <RoleCard />
        <SideNav />
      </aside>

      <div className="flex min-w-0 flex-col">
        <CommandBar onMenu={() => setMenu(true)} />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 pb-32 outline-none sm:px-6 lg:px-8 lg:pb-10">
          {allowed ? (
            <Outlet />
          ) : (
            <div className="panel">
              <PermissionDenied requiredRoles={rolesForArea(area)} onSwitch={(r) => switchRole(r, loc.pathname)} />
            </div>
          )}
        </main>
      </div>

      <ActionDock onMore={() => setMenu(true)} />

      <Drawer open={menu} onClose={() => setMenu(false)} title={t('القائمة', 'Menu')}>
        <div data-theme="night" data-role={state.role} className="-mx-5 -my-4 flex min-h-full flex-col gap-4 bg-night p-4">
          <RoleCard />
          <SideNav onNavigate={() => setMenu(false)} />
        </div>
      </Drawer>
    </div>
  )
}

/* ---------------- Public site ---------------- */

export function PublicHeader() {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const links = [
    { to: '/discover', label: t('اكتشف المواهب', 'Discover talent') },
    { to: '/search', label: t('اللاعبون', 'Players') },
    { to: '/a/a-nokhba', label: t('الأكاديميات', 'Academies') },
    { to: '/t/tr-cup', label: t('البطولات', 'Tournaments') },
    { to: '/journeys', label: t('كيف تعمل المنصة', 'How it works') },
  ]
  return (
    <header className="sticky top-[var(--tb)] z-40 border-b border-white/10 bg-navy/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link to="/" aria-label={t('الصفحة الرئيسية', 'Home')}>
          <Logo inverted />
        </Link>
        <nav aria-label={t('روابط الموقع', 'Site links')} className="hidden lg:flex items-center gap-1">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => cn('rounded-lg px-3 py-2 text-[14px] font-bold transition-colors', isActive ? 'text-emerald' : 'text-white/80 hover:text-white')}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="ms-auto hidden sm:flex items-center gap-2">
          <LinkButton to="/auth/sign-in" variant="outline-light" size="sm">{t('تسجيل الدخول', 'Sign in')}</LinkButton>
          <LinkButton to="/auth/role" size="sm">{t('ابدأ الآن', 'Get started')}</LinkButton>
        </div>
        <IconButton className="ms-auto sm:ms-0 lg:hidden text-white hover:bg-white/10" label={t('فتح القائمة', 'Open menu')} icon={Menu} onClick={() => setOpen(true)} />
      </div>
      <Drawer open={open} onClose={() => setOpen(false)} title={t('القائمة', 'Menu')}>
        <nav className="flex flex-col gap-1" aria-label={t('روابط الموقع', 'Site links')}>
          {links.map((l) => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 text-[15px] font-bold hover:bg-surface-2">
              {l.label}
            </Link>
          ))}
          <div className="mt-4 grid gap-2">
            <LinkButton to="/auth/sign-in" variant="secondary" onClick={() => setOpen(false)}>{t('تسجيل الدخول', 'Sign in')}</LinkButton>
            <LinkButton to="/auth/role" onClick={() => setOpen(false)}>{t('ابدأ الآن', 'Get started')}</LinkButton>
          </div>
        </nav>
      </Drawer>
    </header>
  )
}

export function PublicFooter() {
  const { t } = useI18n()
  return (
    <footer className="bg-navy text-white/75">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo inverted />
          <p className="mt-4 max-w-sm text-[14px]">{t('كل موهبة تستحق فرصة للظهور. منصة اكتشاف وتطوير المواهب الرياضية — تبدأ بكرة القدم.', 'Every talent deserves a stage. A sports talent discovery and development network — starting with football.')}</p>
          <p className="mt-4 text-[12px] text-white/50">{t('نموذج أولي تفاعلي — جميع البيانات وهمية لأغراض العرض.', 'Interactive prototype — all data is fictional for demonstration.')}</p>
        </div>
        <div>
          <h2 className="text-[13px] font-extrabold text-white">{t('المنصة', 'Platform')}</h2>
          <ul className="mt-3 space-y-2 text-[14px]">
            <li><Link className="hover:text-white" to="/discover">{t('اكتشف المواهب', 'Discover talent')}</Link></li>
            <li><Link className="hover:text-white" to="/onboarding/academy">{t('سجّل أكاديميتك', 'Register your academy')}</Link></li>
            <li><Link className="hover:text-white" to="/t/tr-cup">{t('البطولات', 'Tournaments')}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-[13px] font-extrabold text-white">{t('للمراجعين', 'For reviewers')}</h2>
          <ul className="mt-3 space-y-2 text-[14px]">
            <li><Link className="hover:text-white" to="/journeys">{t('خريطة الرحلات', 'Journey map')}</Link></li>
            <li><Link className="hover:text-white" to="/design-system">{t('نظام التصميم', 'Design system')}</Link></li>
            <li><Link className="hover:text-white" to="/auth/role">{t('اختيار الدور', 'Choose a role')}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-[12px] text-white/50">© 2026 MOHIBINO · {t('موهبينو', 'Sports Talent Network')}</div>
    </footer>
  )
}

export function PublicLayout() {
  useDocumentTheme('night')
  return (
    <div className="flex min-h-[calc(100vh-var(--tb))] flex-col">
      <PublicHeader />
      <main id="main" tabIndex={-1} className="outline-none flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  )
}

/* ---------------- Auth layout ---------------- */

export function AuthLayout() {
  const { t } = useI18n()
  useDocumentTheme('day')
  return (
    <div className="grid min-h-[calc(100vh-var(--tb))] lg:grid-cols-[1fr_minmax(0,1.1fr)]">
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden pitch-bg p-10 text-white">
        <Link to="/" aria-label="MOHIBINO"><Logo inverted /></Link>
        <div>
          <p className="text-[34px] font-extrabold leading-tight">{t('كل موهبة تستحق فرصة للظهور', 'Every Talent Deserves a Stage')}</p>
          <p className="mt-3 max-w-md text-white/70">{t('أكاديميات، أولياء أمور، مدربون وكشّافون على منصة واحدة آمنة تضع موافقة الأسرة أولًا.', 'Academies, guardians, coaches and scouts on one safe platform that puts family consent first.')}</p>
        </div>
        <p className="text-[12px] text-white/50">{t('نموذج أولي — لا تُطلب بيانات دخول حقيقية', 'Prototype — no real credentials are required')}</p>
      </aside>
      <main id="main" tabIndex={-1} className="outline-none flex items-start justify-center px-4 py-8 sm:py-12 lg:items-center">
        <div className="w-full max-w-lg">
          <div className="mb-6 lg:hidden"><Link to="/" aria-label="MOHIBINO"><Logo /></Link></div>
          <Outlet />
        </div>
      </main>
    </div>
  )
}

/** Full-width layout for internal reference routes (journeys, design system, notifications). */
export function ReferenceLayout() {
  const { t } = useI18n()
  const { state } = useStore()
  const { tl } = useI18n()
  const { pathname } = useLocation()
  // Forms (academy onboarding) and day roles' notifications use the calm theme.
  useDocumentTheme(pathname.startsWith('/onboarding') || (pathname === '/notifications' && themeForRole(state.role) === 'day') ? 'day' : 'night', state.role)
  return (
    <div className="min-h-[calc(100vh-var(--tb))]">
      <header className="sticky top-[var(--tb)] z-40 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Link to="/" aria-label="MOHIBINO"><Logo compact /></Link>
          <span className="hidden sm:block h-6 w-px bg-line" />
          <span className="hidden sm:block text-[13px] font-bold text-ink-2">{t('مرجع النموذج الأولي', 'Prototype reference')}</span>
          <div className="ms-auto flex gap-2">
            <LinkButton to={ROLES[state.role].home} size="sm" variant="secondary">{t('لوحة', 'Open')} {tl(ROLES[state.role].label)}</LinkButton>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="outline-none mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
