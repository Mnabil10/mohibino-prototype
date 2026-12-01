/**
 * MOHIBINO signature components — part 1 (stage & progress).
 * Spotlight Hero · Journey Rail · Momentum Ring · Mission Card ·
 * Matchday Timeline · Progress Story, plus the motion hooks and the shared
 * loading / empty / error frame every signature component uses.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { Link } from 'react-router'
import { AlertTriangle, ArrowRight, CalendarClock, Check, Clock3, Dumbbell, Flag, HeartPulse, Lock, MapPin, RefreshCw, Sparkles, Target, Trophy, type LucideIcon } from 'lucide-react'
import { useI18n, type L } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { DEMO_NOW_TIME, DEMO_TODAY, type MatchdayItem, type MatchdayKind, type Mission, type MomentumSegment, type ReadinessOwner } from '../../lib/experience'
import type { RoleId } from '../../lib/roles'
import { Button, cn } from '../ui/primitives'
import { PermissionDenied, Skeleton, type HeadingLevel } from '../ui/feedback'

/* ============================================================
   Motion hooks
   ============================================================ */

export function useReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)'
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches)
  useEffect(() => {
    const mq = window.matchMedia?.(query)
    if (!mq) return
    const on = () => setReduced(mq.matches)
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [])
  return reduced
}

/** Scoreboard count-up. Jumps straight to the value under reduced motion. */
export function useCountUp(target: number, duration = 900) {
  const reduced = useReducedMotion()
  const [v, setV] = useState(0)
  const animate = !reduced && typeof requestAnimationFrame !== 'undefined' && !(typeof document !== 'undefined' && (document.hidden || document.documentElement.classList.contains('reduce-motion')))
  useEffect(() => {
    if (!animate) return
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / duration)
      setV(target * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration, animate])
  return animate ? v : target
}

/** Starts motion only once an element scrolls into view. */
export function useInView<T extends Element>(): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    if (seen || !ref.current) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.2 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [seen])
  return [ref, seen]
}

/* ============================================================
   Shared states
   ============================================================ */

export type SigStatus = 'ready' | 'loading' | 'empty' | 'error'

/** Maps the prototype toolbar's demo state onto component-level states. */
export function useSigStatus(): SigStatus {
  const { state } = useStore()
  return state.demoState === 'loading' ? 'loading' : state.demoState === 'empty' ? 'empty' : state.demoState === 'error' ? 'error' : 'ready'
}

/**
 * Shows the permission-denied state when the toolbar asks for it; otherwise renders the stage.
 * StageGate wraps whole screens, so the denied state replaces the page and its title is the h1.
 */
export function StageGate({ requiredRoles, children, headingLevel = 1 }: { requiredRoles: RoleId[]; children: ReactNode; headingLevel?: HeadingLevel }) {
  const { state, actions } = useStore()
  if (state.demoState === 'denied') return <div className="panel"><PermissionDenied headingLevel={headingLevel} requiredRoles={requiredRoles} onSwitch={() => actions.setDemoState('normal')} /></div>
  return <>{children}</>
}

export function SigFrame({ status = 'ready', skeleton, empty, className, children, label }: {
  status?: SigStatus
  skeleton?: ReactNode
  empty?: { icon?: LucideIcon; title: ReactNode; body?: ReactNode; action?: ReactNode }
  className?: string
  children: ReactNode
  label?: string
}) {
  const { t } = useI18n()
  const { actions } = useStore()
  if (status === 'loading') return <div className={className} aria-busy="true" aria-label={label ?? t('جارٍ التحميل', 'Loading')}>{skeleton ?? <Skeleton className="h-40" />}</div>
  if (status === 'error')
    return (
      <div role="alert" className={cn('panel flex flex-col items-center gap-2 p-6 text-center', className)}>
        <AlertTriangle className="size-6 text-error-ink" aria-hidden />
        <p className="text-[14px] font-extrabold">{t('تعذّر تحميل هذا الجزء', 'This part didn’t load')}</p>
        <p className="max-w-xs text-[12.5px] text-ink-2">{t('بقية الصفحة تعمل. أعد المحاولة بعد لحظات (خطأ محاكى).', 'The rest of the page still works. Try again in a moment (simulated error).')}</p>
        <Button size="sm" variant="secondary" icon={RefreshCw} onClick={() => actions.setDemoState('normal')}>{t('إعادة المحاولة', 'Retry')}</Button>
      </div>
    )
  if (status === 'empty' && empty) {
    const Icon = empty.icon ?? Sparkles
    return (
      <div className={cn('flex flex-col items-center gap-2 rounded-[var(--radius-card)] border border-dashed border-line-strong bg-surface/60 p-6 text-center', className)}>
        <span className="grid size-11 place-items-center rounded-2xl bg-[rgb(var(--role-a-rgb,0_212_106)/0.14)] text-[var(--role-ink,var(--color-emerald-ink))]"><Icon className="size-5" aria-hidden /></span>
        <p className="text-[14.5px] font-extrabold">{empty.title}</p>
        {empty.body && <p className="max-w-sm text-[12.5px] text-ink-2">{empty.body}</p>}
        {empty.action && <div className="mt-1">{empty.action}</div>}
      </div>
    )
  }
  return <>{children}</>
}

/* ============================================================
   Spotlight Hero
   ============================================================ */

export function SpotlightHero({ eyebrow, title, subtitle, identity, objective, stats, actions, aside, status = 'ready', compact, className, headingLevel = 1 }: {
  /** Use 2 when the hero is not the page's main heading (e.g. in the gallery). */
  headingLevel?: 1 | 2
  eyebrow?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  identity?: ReactNode
  objective?: { label: ReactNode; title: ReactNode; to?: string; cta?: ReactNode }
  stats?: { label: ReactNode; value: ReactNode; hint?: ReactNode }[]
  actions?: ReactNode
  aside?: ReactNode
  status?: SigStatus
  compact?: boolean
  className?: string
}) {
  if (status === 'loading')
    return <Skeleton className={cn('rounded-[28px]', compact ? 'h-48' : 'h-72', className)} />
  return (
    <section data-theme="night" className={cn('relative isolate overflow-hidden rounded-[28px] border border-line tunnel-bg text-white', className)}>
      <div className="spotlight-cone animate-[spotlight_1.1s_var(--ease-spot)_both]" style={{ insetInline: 'auto', insetInlineStart: '-14%', width: '72%' }} aria-hidden />
      <div className="pointer-events-none absolute -top-32 start-[-6%] size-[460px] rounded-full bg-[radial-gradient(circle,rgb(255_255_255/0.11),transparent_62%)]" aria-hidden />
      <div className="pointer-events-none absolute -bottom-40 end-[-10%] size-[520px] rounded-full bg-[radial-gradient(circle,rgb(var(--role-a-rgb,0_212_106)/0.16),transparent_62%)]" aria-hidden />
      <PitchMarkings />
      <div className={cn('relative grid gap-6 p-5 sm:p-7', aside ? 'lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center' : '', compact ? 'lg:p-7' : 'lg:p-9')}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            {identity && <div className="shrink-0 animate-[reveal_0.9s_var(--ease-out)_both]">{identity}</div>}
            <div className="min-w-0 flex-1 animate-[rise_0.5s_var(--ease-out)_0.1s_both]">
              {eyebrow && <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-[var(--role-ink,var(--color-emerald-ink))]">{eyebrow}</p>}
              {(() => { const H = headingLevel === 1 ? 'h1' : 'h2'; return <H className={cn('display mt-1 font-black text-white', compact ? 'text-[24px] sm:text-[28px]' : 'text-[28px] sm:text-[36px] lg:text-[40px]')}>{title}</H> })()}
              {subtitle && <p className="mt-1.5 max-w-2xl text-[14px] text-white/70 sm:text-[15px]">{subtitle}</p>}
            </div>
          </div>
          {objective && (
            <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-4 sm:flex sm:flex-row animate-[rise_0.5s_var(--ease-out)_0.2s_both]">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--role-a,var(--color-emerald))] text-navy"><Target className="size-5" aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-extrabold text-white/60">{objective.label}</p>
                <p className="text-[15px] font-extrabold leading-snug">{objective.title}</p>
              </div>
              {objective.cta && <div className="col-span-2 sm:col-span-1 sm:shrink-0">{objective.cta}</div>}
            </div>
          )}
          {stats && stats.length > 0 && (
            <dl className="no-scrollbar -mx-5 mt-5 flex snap-x gap-2 overflow-x-auto px-5 stagger sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0">
              {stats.map((s, i) => (
                <div key={i} style={{ '--i': i } as CSSProperties} className="min-w-[44%] shrink-0 snap-start rounded-2xl border border-white/10 bg-night/40 px-3.5 py-3 sm:min-w-0">
                  <dt className="text-[11.5px] font-bold text-white/60">{s.label}</dt>
                  <dd className="mt-0.5 text-[20px] font-black num leading-tight">{s.value}</dd>
                  {s.hint && <dd className="mt-0.5 text-[11.5px] leading-snug text-white/55">{s.hint}</dd>}
                </div>
              ))}
            </dl>
          )}
          {actions && <div className="mt-5 flex flex-wrap gap-2">{actions}</div>}
        </div>
        {aside && <div className="min-w-0 justify-self-center animate-[depth-in_0.6s_var(--ease-out)_0.15s_both]">{aside}</div>}
      </div>
    </section>
  )
}

/** Halfway line + centre circle, drawn once on mount. */
export function PitchMarkings({ className }: { className?: string }) {
  return (
    <svg className={cn('pointer-events-none absolute inset-x-0 bottom-0 h-[55%] w-full opacity-[0.22]', className)} viewBox="0 0 800 220" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <path className="draw-line" style={{ '--len': 900 } as CSSProperties} d="M0 219 H800" stroke="white" strokeWidth="1.5" fill="none" />
      <path className="draw-line" style={{ '--len': 520 } as CSSProperties} d="M320 219 A80 80 0 0 1 480 219" stroke="white" strokeWidth="1.5" fill="none" />
      <path className="draw-line" style={{ '--len': 300 } as CSSProperties} d="M400 219 V60" stroke="white" strokeWidth="1" strokeDasharray="4 8" fill="none" />
      <circle cx="400" cy="219" r="3" fill="white" />
    </svg>
  )
}

/** Jersey-style identity block used inside heroes. */
export function JerseyBadge({ number, name, hue, size = 92 }: { number: number; name: string; hue: number; size?: number }) {
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <div className="absolute inset-0 rounded-[28%] rotate-6 bg-[var(--role-a,var(--color-emerald))]/25 blur-md" aria-hidden />
      <div
        className="relative grid h-full w-full place-items-center rounded-[28%] border border-white/20 text-white shadow-[var(--shadow-pop)]"
        style={{ background: `linear-gradient(150deg, hsl(${hue} 65% 40%), hsl(${(hue + 40) % 360} 70% 18%))` }}
        role="img"
        aria-label={name}
      >
        <span className="font-en font-black num leading-none" style={{ fontSize: size * 0.42 }}>{number}</span>
        <span className="absolute bottom-[12%] font-en text-[10px] font-extrabold tracking-[0.2em] text-white/70" aria-hidden>{name.split(' ').slice(-1)[0].replace(/^Al-/, '').toUpperCase().slice(0, 10)}</span>
      </div>
    </div>
  )
}

/* ============================================================
   Journey Rail
   ============================================================ */

export type RailStage = { id: string; label: ReactNode; caption?: ReactNode; state: 'done' | 'current' | 'upcoming'; to?: string; locked?: boolean }

export function JourneyRail({ stages, label, status = 'ready', className }: { stages: RailStage[]; label: string; status?: SigStatus; className?: string }) {
  const { t } = useI18n()
  const doneCount = stages.filter((s) => s.state === 'done').length
  const pct = stages.length > 1 ? (Math.max(0, stages.findIndex((s) => s.state !== 'done') === -1 ? stages.length - 1 : stages.findIndex((s) => s.state !== 'done')) / (stages.length - 1)) * 100 : 0
  return (
    <SigFrame status={status} skeleton={<Skeleton className="h-24" />} empty={{ title: t('لم تبدأ الرحلة بعد', 'The journey hasn’t started'), body: t('أول خطوة تظهر هنا فور إنشاء الملف.', 'The first stage appears as soon as the profile is created.') }} className={className}>
      <nav aria-label={label} className={cn('relative', className)}>
        <p className="sr-only">{t(`${doneCount} من ${stages.length} مراحل مكتملة`, `${doneCount} of ${stages.length} stages complete`)}</p>
        <div className="no-scrollbar -mx-1 overflow-x-auto px-1">
          <ol className="relative flex min-w-max gap-0 sm:min-w-0">
            <span className="absolute inset-x-6 top-[17px] h-[3px] rounded-full bg-line" aria-hidden />
            <span className="sweep absolute start-6 top-[17px] h-[3px] rounded-full bg-gradient-to-r from-[var(--role-a,var(--color-emerald))] to-[var(--role-b,var(--color-gold))] rtl:bg-gradient-to-l" style={{ width: `calc((100% - 3rem) * ${pct / 100})` }} aria-hidden />
            {stages.map((s, i) => {
              const inner = (
                <>
                  <span
                    className={cn(
                      'relative z-10 grid size-9 place-items-center rounded-full border-2 text-[13px] font-black num transition-all',
                      s.state === 'done' && 'border-transparent bg-[var(--role-a,var(--color-emerald))] text-navy',
                      s.state === 'current' && 'border-[var(--role-a,var(--color-emerald))] bg-night text-white shadow-[0_0_0_6px_rgb(var(--role-a-rgb,0_212_106)/0.18)]',
                      s.state === 'upcoming' && 'border-line-strong bg-surface text-ink-3',
                    )}
                  >
                    {s.state === 'done' ? <Check className="size-4" strokeWidth={3} aria-hidden /> : s.locked ? <Lock className="size-3.5" aria-hidden /> : i + 1}
                  </span>
                  <span className={cn('mt-2 block text-[12.5px] font-extrabold leading-tight', s.state === 'upcoming' ? 'text-ink-2' : 'text-ink')}>{s.label}</span>
                  {s.caption && <span className="mt-0.5 block text-[11.5px] leading-snug text-ink-3">{s.caption}</span>}
                </>
              )
              return (
                <li key={s.id} aria-current={s.state === 'current' ? 'step' : undefined} className="flex w-[118px] shrink-0 flex-col items-center px-1 text-center sm:w-auto sm:flex-1">
                  {s.to ? <Link to={s.to} className="flex flex-col items-center rounded-xl">{inner}</Link> : inner}
                </li>
              )
            })}
          </ol>
        </div>
      </nav>
    </SigFrame>
  )
}

/* ============================================================
   Momentum Ring
   ============================================================ */

const toneStroke: Record<MomentumSegment['tone'], string> = { emerald: '#00d46a', cyan: '#00aeef', gold: '#ffb800', sky: '#8fdcfa' }

export function MomentumRing({ score, delta, segments, size = 176, status = 'ready', showLegend = true, onDark, className }: {
  score: number
  delta?: number
  segments: MomentumSegment[]
  size?: number
  status?: SigStatus
  showLegend?: boolean
  onDark?: boolean
  className?: string
}) {
  const { t, tl, n } = useI18n()
  const [ref, seen] = useInView<HTMLDivElement>()
  const shown = useCountUp(seen ? score : 0)
  const r = 42
  const C = 2 * Math.PI * r
  const gap = 2.2
  const total = segments.reduce((a, s) => a + s.max, 0) || 1
  const arcs = segments.map((s) => ({ s, len: (s.max / total) * C - gap }))
  const offsets = arcs.map((_, i) => arcs.slice(0, i).reduce((a, x) => a + x.len + gap, 0))
  return (
    <SigFrame status={status} skeleton={<div className="flex items-center gap-4"><Skeleton className="size-40 rounded-full" /><Skeleton className="h-28 flex-1" /></div>} empty={{ icon: HeartPulse, title: t('لا يوجد نشاط هذا الأسبوع بعد', 'No activity recorded this week yet'), body: t('يبدأ الزخم بحضور أول حصة تدريبية — لا يُحتسب فتح التطبيق.', 'Momentum starts with your first training session — opening the app doesn’t count.') }} className={className}>
      <div ref={ref} className={cn('flex flex-col items-center gap-5 sm:flex-row', className)}>
        <figure className="relative shrink-0" style={{ width: size, height: size }}>
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" role="img" aria-label={t(`زخم الأسبوع ${score} من 100`, `Weekly momentum ${score} out of 100`)}>
            <circle cx="50" cy="50" r={r} fill="none" stroke={onDark ? 'rgb(255 255 255 / 0.1)' : 'var(--color-line)'} strokeWidth="9" />
            {arcs.map(({ s, len }, i) => {
              const filled = Math.max(0, (s.value / s.max) * len)
              return (
                <g key={s.id}>
                  <circle cx="50" cy="50" r={r} fill="none" stroke={toneStroke[s.tone]} strokeOpacity="0.18" strokeWidth="9" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offsets[i]} />
                  <circle className="sweep" cx="50" cy="50" r={r} fill="none" stroke={toneStroke[s.tone]} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${seen ? filled : 0} ${C}`} strokeDashoffset={-offsets[i]} />
                </g>
              )
            })}
          </svg>
          <figcaption className="absolute inset-0 grid place-items-center text-center">
            <span>
              <span className={cn('block font-black num leading-none', onDark ? 'text-white' : 'text-ink')} style={{ fontSize: size * 0.24 }}>{n(Math.round(shown))}</span>
              <span className={cn('mt-1 block text-[11px] font-bold', onDark ? 'text-white/60' : 'text-ink-2')}>{t('زخم الأسبوع', 'This week')}</span>
              {delta !== undefined && (
                <span className={cn('mt-1 inline-block rounded-full px-1.5 text-[11px] font-extrabold num', delta >= 0 ? 'bg-emerald-soft text-emerald-ink' : 'bg-warning-soft text-warning-ink')}>
                  {delta >= 0 ? '+' : '−'}{n(Math.abs(delta))}
                </span>
              )}
            </span>
          </figcaption>
        </figure>
        {showLegend && (
          <ul className="w-full min-w-0 space-y-2.5">
            {segments.map((s) => (
              <li key={s.id} className="flex items-start gap-2.5">
                <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: toneStroke[s.tone] }} aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className={cn('text-[13px] font-bold', onDark ? 'text-white' : 'text-ink')}>{tl(s.label)}</span>
                    <span className={cn('text-[12px] font-extrabold num', onDark ? 'text-white/70' : 'text-ink-2')}>{n(s.value)}/{n(s.max)}</span>
                  </div>
                  <p className={cn('text-[11.5px]', onDark ? 'text-white/55' : 'text-ink-3')}>{tl(s.detail)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </SigFrame>
  )
}

/* ============================================================
   Mission Card
   ============================================================ */

const ownerLabel: Record<ReadinessOwner, L> = {
  player: { ar: 'عليك أنت', en: 'Your move' },
  guardian: { ar: 'بيد ولي الأمر', en: 'With your guardian' },
  coach: { ar: 'مع المدرب', en: 'With your coach' },
  media: { ar: 'مع فريق الإعلام', en: 'With the media team' },
  academy: { ar: 'مع الأكاديمية', en: 'With the academy' },
}

export function MissionCard({ mission, primary, onAction, status = 'ready', className }: { mission: Mission; primary?: boolean; onAction?: () => void; status?: SigStatus; className?: string }) {
  const { t, tl, n } = useI18n()
  if (status === 'loading') return <Skeleton className={cn('h-44', className)} />
  return (
    <article
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border p-4 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 sm:p-5',
        primary ? 'border-[var(--role-a,var(--color-emerald))]/50 bg-gradient-to-b from-[rgb(var(--role-a-rgb,0_212_106)/0.14)] to-surface shadow-[0_18px_50px_rgb(var(--role-a-rgb,0_212_106)/0.12)]' : 'border-line bg-surface',
        className,
      )}
    >
      <span className={cn('absolute inset-y-4 start-0 w-1 rounded-e-full', primary ? 'bg-[var(--role-a,var(--color-emerald))]' : 'bg-line-strong')} aria-hidden />
      <div className="flex items-center justify-between gap-2">
        <p className={cn('text-[11.5px] font-extrabold', primary ? 'text-[var(--role-ink,var(--color-emerald-ink))]' : 'text-ink-2')}>
          {primary ? t('خطوتك التالية', 'Your next step') : tl(ownerLabel[mission.owner])}
        </p>
        {mission.waiting && <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-bold text-warning-ink"><Clock3 className="size-3" aria-hidden />{t('بانتظار', 'Waiting')}</span>}
      </div>
      <h3 className="mt-1.5 text-[16px] font-extrabold leading-snug">{tl(mission.title)}</h3>
      <p className="mt-1 text-[13px] text-ink-2">{tl(mission.why)}</p>
      {mission.progress && (
        <div className="mt-3">
          <div className="flex justify-between text-[11.5px] font-bold text-ink-2"><span>{t('التقدّم', 'Progress')}</span><span className="num">{n(mission.progress[0])}/{n(mission.progress[1])}</span></div>
          <div className="mt-1 flex gap-1" aria-hidden>
            {Array.from({ length: mission.progress[1] }).map((_, i) => (
              <span key={i} className={cn('h-1.5 flex-1 rounded-full', i < mission.progress![0] ? 'bg-[var(--role-a,var(--color-emerald))]' : 'bg-line')} />
            ))}
          </div>
        </div>
      )}
      <dl className="mt-3 space-y-1.5 text-[12.5px]">
        <div className="flex items-start gap-2"><dt className="sr-only">{t('المكسب', 'Reward')}</dt><Trophy className="mt-0.5 size-3.5 shrink-0 text-gold" aria-hidden /><dd className="font-bold text-gold-ink">{tl(mission.reward)}</dd></div>
        <div className="flex items-start gap-2"><dt className="sr-only">{t('النتيجة المتوقعة', 'Expected outcome')}</dt><Flag className="mt-0.5 size-3.5 shrink-0 text-ink-3" aria-hidden /><dd className="text-ink-2">{tl(mission.outcome)}</dd></div>
      </dl>
      <div className="mt-auto pt-4">
        {mission.cta ? (
          <Link to={mission.cta.to} className={cn('inline-flex h-10 items-center gap-2 rounded-xl px-4 text-[13.5px] font-extrabold transition-colors', primary ? 'bg-[var(--role-a,var(--color-emerald))] text-navy hover:brightness-110' : 'border border-line bg-surface-2 text-ink hover:border-line-strong')}>
            {tl(mission.cta.label)} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
          </Link>
        ) : onAction ? (
          <Button size="md" variant={primary ? 'primary' : 'secondary'} onClick={onAction}>{mission.waiting ? t('ذكّر عبر الأكاديمية', 'Remind via academy') : t('ابدأ', 'Start')}</Button>
        ) : null}
      </div>
    </article>
  )
}

/* ============================================================
   Matchday Timeline
   ============================================================ */

const kindMeta: Record<MatchdayKind, { icon: LucideIcon; label: L; cls: string }> = {
  training: { icon: Dumbbell, label: { ar: 'تمرين', en: 'Training' }, cls: 'bg-emerald-soft text-emerald-ink' },
  evaluation: { icon: Target, label: { ar: 'تقييم', en: 'Assessment' }, cls: 'bg-cyan-soft text-cyan-ink' },
  match: { icon: Trophy, label: { ar: 'مباراة', en: 'Match' }, cls: 'bg-gold-soft text-gold-ink' },
  deadline: { icon: CalendarClock, label: { ar: 'موعد نهائي', en: 'Deadline' }, cls: 'bg-warning-soft text-warning-ink' },
  recovery: { icon: HeartPulse, label: { ar: 'استشفاء', en: 'Recovery' }, cls: 'bg-surface-3 text-sky' },
}

export function MatchdayTimeline({ items, status = 'ready', variant = 'list', limit, className }: { items: MatchdayItem[]; status?: SigStatus; variant?: 'list' | 'strip'; limit?: number; className?: string }) {
  const { t, tl, d } = useI18n()
  const shown = limit ? items.slice(0, limit) : items
  const nextId = items.find((i) => i.date > DEMO_TODAY || (i.date === DEMO_TODAY && i.time >= DEMO_NOW_TIME))?.id
  const empty = { icon: CalendarClock, title: t('لا مواعيد هذا الأسبوع', 'Nothing scheduled this week'), body: t('عندما يضيف مدربك حصة أو تقييمًا يظهر هنا مع وقت ومكان الحضور.', 'When your coach adds a session or assessment it appears here with time and place.') }
  const dayLabel = (date: string) => (date === DEMO_TODAY ? t('اليوم', 'Today') : date === '2026-12-01' ? t('غدًا', 'Tomorrow') : d(date))

  if (variant === 'strip')
    return (
      <SigFrame status={status} skeleton={<div className="flex gap-3"><Skeleton className="h-28 w-52" /><Skeleton className="h-28 w-52" /><Skeleton className="h-28 w-52" /></div>} empty={empty} className={className}>
        <ol className={cn('no-scrollbar -mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1', className)}>
          {shown.map((it) => {
            const m = kindMeta[it.kind]
            const next = it.id === nextId
            return (
              <li key={it.id} className={cn('w-[220px] shrink-0 snap-start rounded-2xl border p-3.5', next ? 'border-[var(--role-a,var(--color-emerald))]/60 bg-surface-2' : 'border-line bg-surface')}>
                <div className="flex items-center justify-between gap-2">
                  <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold', m.cls)}><m.icon className="size-3" aria-hidden />{tl(m.label)}</span>
                  {next && <span className="text-[11px] font-extrabold text-[var(--role-ink,var(--color-emerald-ink))]">{t('التالي', 'Next up')}</span>}
                </div>
                <p className="mt-2 line-clamp-2 text-[13.5px] font-extrabold leading-snug">{tl(it.title)}</p>
                <p className="mt-1 text-[12px] text-ink-2"><span>{dayLabel(it.date)}</span> · <bdi dir="ltr" className="num">{it.time}</bdi></p>
              </li>
            )
          })}
        </ol>
      </SigFrame>
    )

  const groups = shown.reduce<Record<string, MatchdayItem[]>>((acc, it) => ((acc[it.date] ??= []).push(it), acc), {})
  return (
    <SigFrame status={status} skeleton={<div className="space-y-3"><Skeleton className="h-16" /><Skeleton className="h-16" /><Skeleton className="h-16" /></div>} empty={empty} className={className}>
      <ol className={cn('relative space-y-4', className)}>
        <span className="absolute inset-y-2 start-[19px] w-px bg-line" aria-hidden />
        {Object.entries(groups).map(([date, list]) => (
          <li key={date}>
            <p className="relative z-10 mb-2 inline-block rounded-full bg-canvas px-2 text-[11.5px] font-extrabold text-ink-2">{dayLabel(date)}</p>
            <ul className="space-y-2">
              {list.map((it) => {
                const m = kindMeta[it.kind]
                const next = it.id === nextId
                const body = (
                  <div className={cn('flex items-start gap-3 rounded-2xl border p-3 transition-colors', next ? 'border-[var(--role-a,var(--color-emerald))]/50 bg-surface-2' : 'border-transparent hover:border-line')}>
                    <span className={cn('relative z-10 grid size-10 shrink-0 place-items-center rounded-xl', m.cls)}><m.icon className="size-[18px]" aria-hidden /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13.5px] font-extrabold leading-snug">{tl(it.title)}</p>
                        {next && <span className="rounded-full bg-[var(--role-a,var(--color-emerald))] px-2 py-0.5 text-[10.5px] font-extrabold text-navy">{t('التالي', 'Next up')}</span>}
                      </div>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-ink-2">
                        <span className="inline-flex items-center gap-1"><Clock3 className="size-3" aria-hidden /><bdi dir="ltr" className="num">{it.time}</bdi></span>
                        <span className="inline-flex items-center gap-1"><MapPin className="size-3" aria-hidden />{tl(it.place)}</span>
                      </p>
                      {it.focus && <p className="mt-1 text-[12px] font-semibold text-[var(--role-ink,var(--color-emerald-ink))]">{tl(it.focus)}</p>}
                    </div>
                  </div>
                )
                return <li key={it.id}>{it.to ? <Link to={it.to} className="block rounded-2xl">{body}</Link> : body}</li>
              })}
            </ul>
          </li>
        ))}
      </ol>
    </SigFrame>
  )
}

/* ============================================================
   Progress Story
   ============================================================ */

export type StoryChapter = { id: string; date: string; title: ReactNode; note?: ReactNode; deltas?: { label: ReactNode; value: number }[]; tone?: 'emerald' | 'cyan' | 'gold'; badge?: ReactNode }

export function ProgressStory({ chapters, from, to, status = 'ready', className }: { chapters: StoryChapter[]; from?: { label: ReactNode; value: ReactNode }; to?: { label: ReactNode; value: ReactNode }; status?: SigStatus; className?: string }) {
  const { t, n, d } = useI18n()
  const dot = { emerald: 'bg-emerald', cyan: 'bg-cyan', gold: 'bg-gold' }
  return (
    <SigFrame status={status} skeleton={<div className="space-y-3"><Skeleton className="h-14" /><Skeleton className="h-20" /><Skeleton className="h-20" /></div>} empty={{ icon: Sparkles, title: t('قصة تطورك تبدأ بأول تقييم', 'Your story starts with the first assessment'), body: t('بعد أول تقييم من مدربك سترى هنا كيف تغيّرت مهاراتك.', 'After your coach’s first assessment you’ll see how your skills changed here.') }} className={className}>
      <div className={className}>
        {from && to && (
          <div className="mb-4 flex items-stretch gap-2">
            <div className="flex-1 rounded-2xl border border-line bg-surface-2 p-3"><p className="text-[11.5px] font-bold text-ink-2">{from.label}</p><p className="text-[18px] font-black num">{from.value}</p></div>
            <span className="grid place-items-center text-ink-3"><ArrowRight className="size-5 rtl:-scale-x-100" aria-hidden /></span>
            <div className="flex-1 rounded-2xl border border-[var(--role-a,var(--color-emerald))]/40 bg-[rgb(var(--role-a-rgb,0_212_106)/0.1)] p-3"><p className="text-[11.5px] font-bold text-ink-2">{to.label}</p><p className="text-[18px] font-black num text-[var(--role-ink,var(--color-emerald-ink))]">{to.value}</p></div>
          </div>
        )}
        <ol className="relative space-y-4 border-s border-line ps-5">
          {chapters.map((c) => (
            <li key={c.id} className="relative">
              <span className={cn('absolute -start-[27px] top-1.5 size-3 rounded-full ring-4 ring-canvas', dot[c.tone ?? 'emerald'])} aria-hidden />
              <p className="text-[11.5px] font-bold text-ink-3">{d(c.date)}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[14px] font-extrabold">{c.title}{c.badge}</p>
              {c.note && <p className="mt-0.5 text-[13px] text-ink-2">{c.note}</p>}
              {c.deltas && c.deltas.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {c.deltas.map((x, i) => (
                    <li key={i} className={cn('rounded-full px-2 py-0.5 text-[11.5px] font-extrabold', x.value >= 0 ? 'bg-emerald-soft text-emerald-ink' : 'bg-warning-soft text-warning-ink')}>
                      {x.label} <span className="num">{x.value >= 0 ? '+' : '−'}{n(Math.abs(x.value))}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </div>
    </SigFrame>
  )
}

/* ============================================================
   Small building blocks shared by North Star screens
   ============================================================ */

/** Section title with an optional "why this matters" line — metrics always explain themselves. */
export function StageSection({ title, kicker, meaning, action, children, className, id }: { title: ReactNode; kicker?: ReactNode; meaning?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section className={cn('panel p-4 sm:p-5', className)} aria-labelledby={id}>
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          {kicker && <p className="text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--role-ink,var(--color-emerald-ink))]">{kicker}</p>}
          <h2 id={id} className="text-[17px] font-extrabold leading-snug">{title}</h2>
          {meaning && <p className="mt-0.5 text-[12.5px] text-ink-2">{meaning}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
      {children}
    </section>
  )
}

/** A metric that says what it means for the user. */
export function MeaningStat({ label, value, meaning, tone = 'emerald', icon: Icon }: { label: ReactNode; value: ReactNode; meaning: ReactNode; tone?: 'emerald' | 'cyan' | 'gold' | 'warn' | 'sky'; icon?: LucideIcon }) {
  const cls = { emerald: 'text-emerald-ink bg-emerald-soft', cyan: 'text-cyan-ink bg-cyan-soft', gold: 'text-gold-ink bg-gold-soft', warn: 'text-warning-ink bg-warning-soft', sky: 'text-sky bg-surface-3' }[tone]
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-3.5">
      {Icon && <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', cls)}><Icon className="size-[18px]" aria-hidden /></span>}
      <div className="min-w-0">
        <p className="text-[12px] font-bold text-ink-2">{label}</p>
        <p className="text-[20px] font-black leading-tight num">{value}</p>
        <p className="mt-0.5 text-[11.5px] leading-snug text-ink-3">{meaning}</p>
      </div>
    </div>
  )
}
