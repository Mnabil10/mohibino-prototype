/**
 * Navigation layer — Command Bar, Command Search (Ctrl/⌘ K), priority
 * notifications tray and the mobile Action Dock.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { ArrowRight, Bell, BellRing, ClipboardPen, Compass, CornerDownLeft, Menu, MoreHorizontal, Plus, Search, ShieldCheck, Swords, Target, UserPlus, type LucideIcon } from 'lucide-react'
import { l, useI18n, type L } from '../../lib/i18n'
import { JOURNEY_PLAYER_ID, sel, useStore } from '../../lib/store'
import { ROLES, type RoleId } from '../../lib/roles'
import { playerMissions } from '../../lib/experience'
import { navFor, screensFor, useShowLater } from '../../lib/mvp'
import { Avatar, IconButton, Logo, cn } from '../ui/primitives'

/* ---------------- Role primary actions & current objective ---------------- */

export const ROLE_PRIMARY: Record<RoleId, { label: L; to: string; icon: LucideIcon }> = {
  academy_owner: { label: l('ادعُ موهبة', 'Invite talent'), to: '/academy/invitations', icon: UserPlus },
  ops_manager: { label: l('ادعُ موهبة', 'Invite talent'), to: '/academy/invitations', icon: UserPlus },
  coach: { label: l('تقييم سريع', 'Quick feedback'), to: '/coach/notes', icon: ClipboardPen },
  media_manager: { label: l('أضف لحظة', 'Add a moment'), to: '/media/upload', icon: Plus },
  player: { label: l('أضف لحظة', 'Add a moment'), to: '/player/videos', icon: Plus },
  guardian: { label: l('القرارات', 'Decisions'), to: '/guardian/consent', icon: ShieldCheck },
  scout: { label: l('اكتشف', 'Discover'), to: '/scout/search', icon: Compass },
  organizer: { label: l('المباريات', 'Fixtures'), to: '/tournament/fixtures', icon: Swords },
  platform_admin: { label: l('التحقق', 'Verify'), to: '/admin/organizations', icon: ShieldCheck },
  support: { label: l('البلاغات', 'Reports'), to: '/admin/support', icon: ShieldCheck },
}

/** One line telling each role what matters most right now. */
export function useCurrentObjective(): { label: string; to: string } | null {
  const { state } = useStore()
  const { t, tl } = useI18n()
  switch (state.role) {
    case 'player': {
      const p = sel.player(state, JOURNEY_PLAYER_ID)
      const m = p && playerMissions(state, p)[0]
      return m ? { label: tl(m.title), to: m.cta?.to ?? '/player' } : null
    }
    case 'guardian': {
      const pending = state.consentRequests.filter((c) => c.status === 'pending' && c.guardianId === 'g-abdullah').length
      return pending ? { label: t(`${pending} قرار موافقة بانتظارك`, `${pending} consent decision${pending > 1 ? 's' : ''} waiting`), to: '/guardian/consent' } : { label: t('كل القرارات محسومة', 'All decisions are up to date'), to: '/guardian/privacy' }
    }
    case 'coach': {
      const toReview = state.clips.filter((c) => c.status === 'suggested').length
      return { label: toReview ? t(`${toReview} لقطة تنتظر اعتمادك`, `${toReview} clips await your review`) : t('قائمة التقييم فارغة', 'Evaluation queue is clear'), to: '/coach/clips' }
    }
    case 'scout':
      return { label: t('٣ مواهب جديدة تطابق بحثك المحفوظ', '3 new prospects match your saved search'), to: '/scout/search' }
    case 'academy_owner':
    case 'ops_manager': {
      const pending = state.invitations.filter((i) => i.status === 'sent' || i.status === 'opened').length
      return { label: t(`${pending} أسرة لم تحسم الموافقة بعد`, `${pending} ${pending === 1 ? "family" : "families"} still to decide on consent`), to: '/academy/invitations' }
    }
    case 'media_manager':
      return { label: t('ملخص مباراة بانتظار النشر', 'A match highlight is waiting to publish'), to: '/media' }
    default:
      return null
  }
}

/* ---------------- Command search ---------------- */

type Cmd = { id: string; group: string; label: string; hint?: string; to: string }

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useStore()
  const { t, tl } = useI18n()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const listId = useId()
  const role = ROLES[state.role]
  const showLater = useShowLater()

  const all = useMemo<Cmd[]>(() => {
    const primary = ROLE_PRIMARY[state.role]
    const actions: Cmd[] = [{ id: 'a-primary', group: t('إجراءات سريعة', 'Quick actions'), label: tl(primary.label), to: primary.to }]
    const nav: Cmd[] = navFor(role, showLater).map((n) => ({ id: `n-${n.to}`, group: t('تنقّل', 'Go to'), label: tl(n.label), to: n.to }))
    const screens: Cmd[] = screensFor(showLater).filter((s) => !s.path.includes(':') || s.sample).map((s) => ({ id: `s-${s.n}`, group: t('كل الشاشات', 'All screens'), label: tl(s.title), hint: s.sample, to: s.sample }))
    const academyRole = role.areas.includes('academy')
    // Public profiles are a later feature: in the MVP, staff open the internal profile or the coach's report.
    const playerLink = (id: string) => (academyRole ? `/academy/players/${id}` : state.role === 'coach' ? `/coach/players/${id}/report` : showLater ? `/p/${id}` : null)
    const players: Cmd[] = state.players.flatMap((p) => { const to = playerLink(p.id); return to ? [{ id: `p-${p.id}`, group: t('لاعبون', 'Players'), label: tl(p.name), hint: tl(p.city), to }] : [] })
    return [...actions, ...nav, ...players, ...screens]
  }, [state.role, state.players, role, showLater, t, tl])

  const results = useMemo(() => {
    const s = q.trim().toLowerCase()
    const r = s ? all.filter((c) => c.label.toLowerCase().includes(s) || c.hint?.toLowerCase().includes(s)) : all.filter((c) => c.group !== t('كل الشاشات', 'All screens') && c.group !== t('لاعبون', 'Players'))
    return r.slice(0, 12)
  }, [q, all, t])

  useEffect(() => { if (open) requestAnimationFrame(() => input.current?.focus()) }, [open])

  if (!open) return null
  const go = (c?: Cmd) => { if (!c) return; onClose(); navigate(c.to) }

  return (
    <div role="presentation" className="fixed inset-0 z-[80] flex items-start justify-center bg-night/80 p-4 pt-[12vh] backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={t('البحث والتنقل', 'Search and go to')} className="w-full max-w-xl overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-[var(--shadow-pop)] animate-[depth-in_0.25s_var(--ease-out)_both]">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-5 text-ink-3" aria-hidden />
          <input
            ref={input}
            value={q}
            onChange={(e) => { setQ(e.target.value); setI(0) }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(results.length - 1, x + 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)) }
              if (e.key === 'Enter') { e.preventDefault(); go(results[i]) }
              if (e.key === 'Escape') { e.preventDefault(); onClose() }
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={results[i] ? `${listId}-${i}` : undefined}
            aria-label={t('ابحث عن لاعب أو شاشة أو إجراء', 'Search a player, screen or action')}
            placeholder={t('ابحث عن لاعب، شاشة، أو إجراء…', 'Search a player, screen or action…')}
            className="h-14 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-3 focus:outline-none"
          />
          <button type="button" onClick={onClose} className="rounded-lg border border-line px-2 py-1 text-[11px] font-bold text-ink-3" aria-label={t('إغلاق', 'Close')}>Esc</button>
        </div>
        <div id={listId} role="listbox" aria-label={t('النتائج', 'Results')} className="max-h-[50vh] overflow-y-auto p-2 scrollbar-thin">
          {results.length === 0 && <p className="px-3 py-8 text-center text-[13px] text-ink-2">{t('لا نتائج. جرّب اسم لاعب أو «تقييم» أو «مقارنة».', 'No results. Try a player name, “assessment” or “compare”.')}</p>}
          {results.map((c, idx) => (
            <div key={c.id}>
              {(idx === 0 || results[idx - 1].group !== c.group) && <p className="px-3 pb-1 pt-2 text-[11px] font-extrabold text-ink-3" aria-hidden>{c.group}</p>}
              <div
                id={`${listId}-${idx}`}
                role="option"
                tabIndex={-1}
                aria-selected={idx === i}
                onMouseEnter={() => setI(idx)}
                onClick={() => go(c)}
                onKeyDown={(e) => e.key === 'Enter' && go(c)}
                className={cn('flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-start', idx === i ? 'bg-surface-3' : '')}
              >
                <span className="min-w-0 flex-1 truncate text-[14px] font-bold">{c.label}</span>
                {c.hint && <span className="truncate text-[11.5px] text-ink-3" dir="auto">{c.hint}</span>}
                {idx === i && <CornerDownLeft className="size-4 text-ink-3 rtl:-scale-x-100" aria-hidden />}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------------- Priority notifications ---------------- */

function NotificationTray({ onClose }: { onClose: () => void }) {
  const { state, actions } = useStore()
  const { t, tl } = useI18n()
  const mine = sel.myNotifications(state)
  const needsAction = mine.filter((x) => !x.read && x.tone === 'warn')
  const updates = mine.filter((x) => !needsAction.includes(x)).slice(0, 5)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && onClose()
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown) }
  }, [onClose])
  const Row = ({ n: item, urgent }: { n: (typeof mine)[number]; urgent?: boolean }) => (
    <li>
      <Link to={item.link} onClick={() => { actions.markRead(item.id); onClose() }} className={cn('flex items-start gap-3 rounded-xl p-2.5 hover:bg-surface-3', !item.read && 'bg-surface-2')}>
        <span className={cn('mt-1 size-2 shrink-0 rounded-full', urgent ? 'bg-warning' : item.read ? 'bg-line-strong' : 'bg-cyan')} aria-hidden />
        <span className="min-w-0">
          <span className="block text-[13px] font-extrabold leading-snug">{tl(item.title)}</span>
          <span className="block line-clamp-2 text-[12px] text-ink-2">{tl(item.body)}</span>
        </span>
      </Link>
    </li>
  )
  return (
    <div ref={ref} role="dialog" aria-label={t('الإشعارات حسب الأولوية', 'Notifications by priority')} className="absolute end-0 top-12 z-50 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-[var(--shadow-pop)] animate-[rise_0.2s_var(--ease-out)_both]">
      <div className="max-h-[70vh] overflow-y-auto p-3 scrollbar-thin">
        <p className="flex items-center gap-1.5 px-1 text-[11.5px] font-extrabold text-warning-ink"><BellRing className="size-3.5" aria-hidden />{t('يحتاج قرارك', 'Needs your action')}</p>
        <ul className="mt-1 space-y-1">{needsAction.length ? needsAction.map((x) => <Row key={x.id} n={x} urgent />) : <li className="px-2 py-3 text-[12.5px] text-ink-2">{t('لا شيء ينتظرك الآن.', 'Nothing is waiting on you.')}</li>}</ul>
        <p className="mt-3 px-1 text-[11.5px] font-extrabold text-ink-3">{t('آخر المستجدات', 'Latest updates')}</p>
        <ul className="mt-1 space-y-1">{updates.map((x) => <Row key={x.id} n={x} />)}</ul>
      </div>
      <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[12.5px] font-bold">
        <button type="button" onClick={() => actions.markAllRead()} className="text-ink-2 hover:text-ink">{t('تعليم الكل كمقروء', 'Mark all read')}</button>
        <Link to="/notifications" onClick={onClose} className="text-cyan-ink hover:underline">{t('كل الإشعارات', 'All notifications')}</Link>
      </div>
    </div>
  )
}

/* ---------------- Command Bar ---------------- */

export function CommandBar({ onMenu }: { onMenu: () => void }) {
  const { state } = useStore()
  const { t, tl } = useI18n()
  const [search, setSearch] = useState(false)
  const [tray, setTray] = useState(false)
  const role = ROLES[state.role]
  const objective = useCurrentObjective()
  const unread = sel.myNotifications(state).filter((x) => !x.read).length
  const urgent = sel.myNotifications(state).filter((x) => !x.read && x.tone === 'warn').length
  const loc = useLocation()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true) }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <header className="sticky top-[var(--tb)] z-40 border-b border-line bg-canvas/85 backdrop-blur-md">
      <div className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-6">
        <IconButton className="lg:hidden" label={t('فتح القائمة', 'Open menu')} icon={Menu} onClick={onMenu} />
        <Link to={role.home} className="lg:hidden" aria-label={t('الرئيسية', 'Home')}><Logo compact /></Link>

        {objective && loc.pathname !== role.home && (
          <Link to={objective.to} className="group hidden min-w-0 max-w-[46%] items-center gap-2.5 rounded-xl border border-line bg-surface/70 py-1.5 pe-3 ps-1.5 transition-colors hover:border-[var(--role-a)]/60 md:flex">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--role-a)] text-navy"><Target className="size-4" aria-hidden /></span>
            <span className="min-w-0">
              <span className="block text-[10.5px] font-extrabold text-[var(--role-ink)]">{t('خطوتك التالية', 'Your next step')}</span>
              <span className="block truncate text-[13px] font-bold leading-tight">{objective.label}</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" aria-hidden />
          </Link>
        )}

        <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
          <button type="button" onClick={() => setSearch(true)} className="flex h-10 items-center gap-2 rounded-xl border border-line bg-surface/70 px-3 text-[13px] text-ink-2 hover:border-line-strong" aria-label={t('بحث وتنقّل (Ctrl K)', 'Search and go to (Ctrl K)')} aria-keyshortcuts="Control+K Meta+K">
            <Search className="size-4" aria-hidden />
            <span className="hidden lg:inline">{t('ابحث أو انتقل…', 'Search or jump to…')}</span>
            <kbd className="hidden rounded-md border border-line px-1.5 text-[10.5px] font-bold text-ink-3 lg:inline" dir="ltr">Ctrl K</kbd>
          </button>
          <div className="relative">
            <button type="button" onClick={() => setTray((v) => !v)} aria-expanded={tray} aria-haspopup="dialog" aria-label={t(`الإشعارات: ${urgent} تحتاج قرارك، ${unread} غير مقروءة`, `Notifications: ${urgent} need action, ${unread} unread`)} className="relative grid size-10 place-items-center rounded-xl text-ink hover:bg-ink/[0.06]">
              <Bell className="size-[18px]" aria-hidden />
              {unread > 0 && <span className={cn('absolute -top-0.5 -end-0.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold num', urgent ? 'bg-warning text-navy' : 'bg-cyan text-navy')}>{unread}</span>}
            </button>
            {tray && <NotificationTray onClose={() => setTray(false)} />}
          </div>
          <Link to="/auth/role" className="flex items-center gap-2 rounded-xl p-1 hover:bg-ink/[0.06]" title={t('تبديل الدور (محاكاة)', 'Switch role (simulated)')} aria-label={t(`${role.persona.ar} — ${role.label.ar}. تبديل الدور`, `${role.persona.en} — ${role.label.en}. Switch role`)}>
            <Avatar name={role.persona.en} hue={(state.role.length * 47) % 360} size={34} />
            <span className="hidden min-w-0 xl:block">
              <span className="block truncate text-[13px] font-bold leading-tight">{tl(role.persona)}</span>
              <span className="block truncate text-[11.5px] text-ink-2">{tl(role.label)}</span>
            </span>
          </Link>
        </div>
      </div>
      {search && <CommandPalette open onClose={() => setSearch(false)} />}
    </header>
  )
}

/* ---------------- Action Dock (mobile) ---------------- */

/** Short dock labels so tab names never truncate at 390 px. */
const DOCK_SHORT: Record<string, L> = {
  '/academy': l('القيادة', 'Command'), '/academy/branches': l('الفروع', 'Branches'), '/academy/teams': l('الفرق', 'Teams'), '/academy/players': l('اللاعبون', 'Players'),
  '/coach': l('التدريب', 'Training'), '/coach/performance': l('الفريق', 'Team'), '/coach/players/p-salman/report': l('التطور', 'Report'), '/coach/clips': l('التقييم', 'Queue'),
  '/media': l('الاستوديو', 'Studio'), '/media/upload': l('مباراة', 'Add match'), '/media/library': l('المكتبة', 'Library'), '/media/published': l('المنشورات', 'Published'),
  '/player': l('مسيرتي', 'Career'), '/player/profile': l('الجواز', 'Passport'), '/player/videos': l('لقطاتي', 'Reel'), '/player/achievements': l('تطوري', 'Growth'),
  '/guardian': l('الرئيسية', 'Home'), '/guardian/consent': l('القرارات', 'Decisions'), '/guardian/privacy': l('الخصوصية', 'Privacy'), '/guardian/activity': l('النشاط', 'Activity'),
  '/scout': l('العدسة', 'Lens'), '/scout/search': l('اكتشاف', 'Discover'), '/scout/compare': l('المقارنة', 'Compare'), '/scout/shortlists': l('القوائم', 'Lists'),
  '/tournament': l('البطولات', 'Events'), '/tournament/setup': l('إنشاء', 'Set up'), '/tournament/fixtures': l('المباريات', 'Fixtures'), '/tournament/media': l('الإعلام', 'Media'),
  '/admin': l('التحكم', 'Control'), '/admin/organizations': l('المنظمات', 'Orgs'), '/admin/plans': l('الباقات', 'Plans'), '/admin/safeguarding': l('الحماية', 'Safety'), '/admin/support': l('الدعم', 'Support'),
}

export function ActionDock({ onMore }: { onMore: () => void }) {
  const { state } = useStore()
  const { t, tl } = useI18n()
  const role = ROLES[state.role]
  const primary = ROLE_PRIMARY[state.role]
  const showLater = useShowLater()
  // The raised primary action never repeats as a tab.
  const items = navFor(role, showLater).filter((it) => it.to !== primary.to).map((it) => ({ ...it, label: DOCK_SHORT[it.to] ?? it.label }))
  const left = items.slice(0, 2)
  const right = items.slice(2, 3)
  const Item = ({ to, label, icon: Icon, end }: { to: string; label: L; icon: LucideIcon; end?: boolean }) => (
    <li className="min-w-0 flex-1">
      <NavLink to={to} end={end} className={({ isActive }) => cn('flex flex-col items-center gap-1 px-1 pb-1.5 pt-2 text-[10.5px] font-bold', isActive ? 'text-[var(--role-ink)]' : 'text-ink-2')}>
        {({ isActive }) => (
          <>
            <span className={cn('grid h-7 w-12 place-items-center rounded-full transition-colors', isActive && 'bg-[rgb(var(--role-a-rgb)/0.16)]')}><Icon className="size-[19px]" aria-hidden /></span>
            <span className="w-full truncate text-center">{tl(label)}</span>
          </>
        )}
      </NavLink>
    </li>
  )
  return (
    <nav aria-label={t('شريط الإجراءات', 'Action dock')} className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
      <div className="mx-2 mb-[max(0.5rem,env(safe-area-inset-bottom))] rounded-[22px] border border-line-strong bg-surface/95 shadow-[var(--shadow-pop)] backdrop-blur-md">
        <ul className="flex items-end">
          {left.map((it) => <Item key={it.to} {...it} />)}
          <li className="flex-1">
            <Link to={primary.to} className="mx-auto -mt-6 flex w-max flex-col items-center gap-1 pb-1.5 text-[10.5px] font-extrabold text-ink">
              <span className="grid size-14 place-items-center rounded-2xl bg-[var(--role-a)] text-navy shadow-[0_10px_30px_rgb(var(--role-a-rgb)/0.45)] ring-4 ring-canvas">
                <primary.icon className="size-6" aria-hidden />
              </span>
              <span className="max-w-[84px] truncate">{tl(primary.label)}</span>
            </Link>
          </li>
          {right.map((it) => <Item key={it.to} {...it} />)}
          <li className="min-w-0 flex-1">
            <button type="button" onClick={onMore} className="flex w-full flex-col items-center gap-1 px-1 pb-1.5 pt-2 text-[10.5px] font-bold text-ink-2">
              <span className="grid h-7 w-12 place-items-center rounded-full"><MoreHorizontal className="size-[19px]" aria-hidden /></span>
              {t('المزيد', 'More')}
            </button>
          </li>
        </ul>
      </div>
    </nav>
  )
}

