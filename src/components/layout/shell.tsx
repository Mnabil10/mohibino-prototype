import { useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { Bell, ChevronLeft, Home, LogOut, Map, Menu, MoreHorizontal, Palette } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { ROLES, rolesForArea, type Area } from '../../lib/roles'
import { Avatar, Badge, IconButton, LinkButton, Logo, cn } from '../ui/primitives'
import { Drawer, PermissionDenied } from '../ui/feedback'
import { useSwitchRole } from './prototype'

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
              <Link to={c.to} className="font-semibold hover:text-navy hover:underline">{c.label}</Link>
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

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const { state } = useStore()
  const { tl, t } = useI18n()
  const role = ROLES[state.role]
  return (
    <nav aria-label={t('القائمة الرئيسية', 'Main navigation')} className="flex flex-col gap-1">
      {role.nav.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-bold transition-colors', isActive ? 'bg-emerald text-navy' : 'text-white/80 hover:bg-white/10 hover:text-white')}
        >
          <item.icon className="size-[18px] shrink-0" aria-hidden />
          <span className="truncate">{tl(item.label)}</span>
        </NavLink>
      ))}
      <div className="my-3 h-px bg-white/10" />
      <NavLink to="/notifications" onClick={onNavigate} className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-bold', isActive ? 'bg-emerald text-navy' : 'text-white/80 hover:bg-white/10')}>
        <Bell className="size-[18px]" aria-hidden /> {t('الإشعارات', 'Notifications')}
      </NavLink>
      <NavLink to="/journeys" onClick={onNavigate} className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-bold', isActive ? 'bg-emerald text-navy' : 'text-white/80 hover:bg-white/10')}>
        <Map className="size-[18px]" aria-hidden /> {t('خريطة الرحلات', 'Journey map')}
      </NavLink>
      <NavLink to="/design-system" onClick={onNavigate} className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-bold', isActive ? 'bg-emerald text-navy' : 'text-white/80 hover:bg-white/10')}>
        <Palette className="size-[18px]" aria-hidden /> {t('نظام التصميم', 'Design system')}
      </NavLink>
      <Link to="/" onClick={onNavigate} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-bold text-white/80 hover:bg-white/10">
        <Home className="size-[18px]" aria-hidden /> {t('الموقع العام', 'Public website')}
      </Link>
    </nav>
  )
}

function OrgBadge() {
  const { state } = useStore()
  const { tl, t } = useI18n()
  const role = ROLES[state.role]
  const academy = sel.academy(state, state.orgId)
  const org = state.organizations.find((o) => o.id === state.orgId)
  const name = academy ? tl(academy.name) : org ? tl(org.name) : role.orgKind === 'platform' ? t('منصة موهبينو', 'MOHIBINO Platform') : t('حساب عائلي', 'Family account')
  return (
    <div className="rounded-2xl bg-white/5 p-3 border border-white/10">
      <p className="text-[11px] font-bold text-white/50">{t('المنظمة', 'Organization')}</p>
      <p className="mt-0.5 truncate text-[13.5px] font-bold text-white">{name}</p>
    </div>
  )
}

function UserChip() {
  const { state } = useStore()
  const { tl } = useI18n()
  const role = ROLES[state.role]
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <Avatar name={role.persona.en} hue={(state.role.length * 47) % 360} size={36} />
      <div className="min-w-0 hidden sm:block">
        <p className="truncate text-[13.5px] font-bold text-ink leading-tight">{tl(role.persona)}</p>
        <p className="truncate text-[12px] text-ink-2">{tl(role.label)}</p>
      </div>
    </div>
  )
}

export function AppShell({ area }: { area: Area }) {
  const { state } = useStore()
  const { t, tl } = useI18n()
  const [menu, setMenu] = useState(false)
  const switchRole = useSwitchRole()
  const loc = useLocation()
  const role = ROLES[state.role]
  const allowed = role.areas.includes(area)
  const unread = sel.myNotifications(state).filter((n) => !n.read).length
  const bottom = role.nav.slice(0, 4)

  return (
    <div className="lg:grid lg:grid-cols-[264px_1fr] min-h-[calc(100vh-var(--tb))]">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex flex-col gap-5 bg-navy px-4 py-5 sticky top-[var(--tb)] h-[calc(100vh-var(--tb))] overflow-y-auto scrollbar-thin">
        <Link to="/" className="px-2" aria-label="MOHIBINO">
          <Logo inverted />
        </Link>
        <OrgBadge />
        <SideNav />
      </aside>

      <div className="min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="sticky top-[var(--tb)] z-40 flex h-16 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6">
          <IconButton className="lg:hidden" label={t('فتح القائمة', 'Open menu')} icon={Menu} onClick={() => setMenu(true)} />
          <Link to="/" className="lg:hidden" aria-label="MOHIBINO">
            <Logo compact />
          </Link>
          <div className="hidden lg:block min-w-0">
            <Badge tone="emerald">{tl(role.label)}</Badge>
          </div>
          <div className="ms-auto flex items-center gap-2">
            <Link to="/notifications" aria-label={t(`الإشعارات (${unread} غير مقروءة)`, `Notifications (${unread} unread)`)} className="relative grid size-10 place-items-center rounded-xl text-navy hover:bg-navy/5">
              <Bell className="size-[18px]" aria-hidden />
              {unread > 0 && <span className="absolute -top-0.5 -end-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-error px-1 text-[11px] font-bold text-white num">{unread}</span>}
            </Link>
            <UserChip />
            <Link to="/auth/role" className="hidden sm:grid size-10 place-items-center rounded-xl text-ink-2 hover:bg-navy/5" aria-label={t('تسجيل الخروج والتبديل', 'Sign out and switch role')} title={t('تسجيل الخروج (محاكاة)', 'Sign out (simulated)')}>
              <LogOut className="size-[18px] rtl:-scale-x-100" aria-hidden />
            </Link>
          </div>
        </header>

        <main id="main" tabIndex={-1} className="outline-none flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:pb-10 max-w-[1400px] w-full mx-auto">
          {allowed ? (
            <Outlet />
          ) : (
            <div className="rounded-[var(--radius-card)] border border-line bg-surface">
              <PermissionDenied requiredRoles={rolesForArea(area)} onSwitch={(r) => switchRole(r, loc.pathname)} />
            </div>
          )}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav aria-label={t('التنقل السفلي', 'Bottom navigation')} className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        <ul className="grid grid-cols-5">
          {bottom.map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} end={item.end} className={({ isActive }) => cn('flex flex-col items-center gap-0.5 px-1 py-2 text-[10.5px] font-bold', isActive ? 'text-emerald-ink' : 'text-ink-2')}>
                {({ isActive }) => (
                  <>
                    <span className={cn('grid h-7 w-12 place-items-center rounded-full', isActive && 'bg-emerald-soft')}>
                      <item.icon className="size-[18px]" aria-hidden />
                    </span>
                    <span className="w-full truncate text-center">{tl(item.label)}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
          <li>
            <button type="button" onClick={() => setMenu(true)} className="flex w-full flex-col items-center gap-0.5 px-1 py-2 text-[10.5px] font-bold text-ink-2">
              <span className="grid h-7 w-12 place-items-center rounded-full"><MoreHorizontal className="size-[18px]" aria-hidden /></span>
              {t('المزيد', 'More')}
            </button>
          </li>
        </ul>
      </nav>

      <Drawer open={menu} onClose={() => setMenu(false)} title={t('القائمة', 'Menu')}>
        <div className="-mx-5 -my-4 min-h-full space-y-4 bg-navy p-4">
          <OrgBadge />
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
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 text-[15px] font-bold hover:bg-canvas">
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
