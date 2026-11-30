/**
 * Spotlight Moment — a brief celebration for meaningful milestones only:
 * first onboarding, profile reveal, first highlight, evaluation completed,
 * skill improvement, coach recognition, shortlist add, trial invitation,
 * academy acceptance, major achievement.
 *
 * ~1.4 s of motion, then a static card. Skip is always available, Esc closes,
 * focus moves into the dialog and returns to the trigger, and under reduced
 * motion the card appears instantly and never auto-continues.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ArrowRight, Award, BadgeCheck, Eye, Sparkles, Star, Trophy, X, type LucideIcon } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { cn } from '../ui/primitives'
import { useCountUp, useReducedMotion } from './core'

export type MomentKind = 'reveal' | 'achievement' | 'milestone' | 'evaluation' | 'shortlist' | 'onboarding' | 'trial' | 'highlight'

export type MomentInput = {
  id: string
  kind: MomentKind
  eyebrow: string
  title: string
  body?: string
  stat?: { value: number; suffix?: string; label: string }
  identity?: { name: string; jersey?: number; hue: number; caption?: string }
  next?: { label: string; to: string }
  onClose?: () => void
}

const ICON: Record<MomentKind, LucideIcon> = { reveal: Eye, achievement: Trophy, milestone: Award, evaluation: BadgeCheck, shortlist: Star, onboarding: Sparkles, trial: Star, highlight: Sparkles }
const AUTO_MS = 6500

const Ctx = createContext<{ celebrate: (m: MomentInput) => void; active: boolean }>({ celebrate: () => {}, active: false })
export const useSpotlightMoment = () => useContext(Ctx)

export function SpotlightMomentProvider({ children }: { children: ReactNode }) {
  const [moment, setMoment] = useState<MomentInput | null>(null)
  const current = useRef<MomentInput | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const celebrate = useCallback((m: MomentInput) => {
    returnFocus.current = document.activeElement as HTMLElement | null
    current.current = m
    setMoment(m)
  }, [])
  const close = useCallback(() => {
    // Side effects run outside the state updater so the store never updates during render.
    const m = current.current
    current.current = null
    setMoment(null)
    m?.onClose?.()
    requestAnimationFrame(() => returnFocus.current?.focus?.())
  }, [])
  // A moment belongs to the screen that triggered it: leaving that screen ends it.
  const { pathname } = useLocation()
  const openedOn = useRef<string | null>(null)
  useEffect(() => {
    if (!moment) { openedOn.current = null; return }
    if (openedOn.current === null) { openedOn.current = pathname; return }
    if (openedOn.current !== pathname) close()
  }, [pathname, moment, close])

  return (
    <Ctx.Provider value={{ celebrate, active: !!moment }}>
      {children}
      {moment && <MomentOverlay key={moment.id} m={moment} onClose={close} />}
    </Ctx.Provider>
  )
}

function MomentOverlay({ m, onClose }: { m: MomentInput; onClose: () => void }) {
  const { t, n } = useI18n()
  const reduced = useReducedMotion()
  const navigate = useNavigate()
  const primary = useRef<HTMLButtonElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const value = useCountUp(m.stat?.value ?? 0, 1100)
  const Icon = ICON[m.kind]

  const proceed = useCallback(() => {
    const to = m.next?.to
    onClose()
    if (to) navigate(to)
  }, [m.next?.to, navigate, onClose])

  useEffect(() => { primary.current?.focus() }, [])

  // Auto-continue (not under reduced motion; pauses on hover / focus inside).
  useEffect(() => {
    if (reduced || paused) return
    const id = setInterval(() => setElapsed((e) => e + 100), 100)
    return () => clearInterval(id)
  }, [reduced, paused])
  useEffect(() => { if (elapsed >= AUTO_MS) onClose() }, [elapsed, onClose])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose() }
      if (e.key === 'Tab' && box.current) {
        const f = box.current.querySelectorAll<HTMLElement>('button, a[href]')
        if (!f.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[90] grid place-items-center overflow-hidden bg-night/95 p-4" role="dialog" aria-modal="true" aria-labelledby="moment-title" aria-describedby="moment-body">
      {/* Beams */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="spotlight-cone animate-[spotlight_1.1s_var(--ease-spot)_both]" style={{ opacity: 0.9 }} />
        {!reduced && <div className="absolute -top-10 start-[12%] h-[120%] w-40 origin-top bg-gradient-to-b from-white/10 to-transparent blur-2xl animate-beam" />}
        {!reduced && <div className="absolute -top-10 end-[12%] h-[120%] w-40 origin-top bg-gradient-to-b from-white/10 to-transparent blur-2xl animate-beam [animation-delay:-3s]" />}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(ellipse_60%_70%_at_50%_100%,rgb(0_212_106/0.22),transparent_70%)]" />
        <Confetti reduced={reduced} />
      </div>

      <div ref={box} onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)} onFocus={() => setPaused(true)} className="relative w-full max-w-md text-center text-white">
        <button type="button" onClick={onClose} className="absolute -top-2 end-0 inline-flex items-center gap-1 rounded-full border border-white/20 px-3 py-1.5 text-[12.5px] font-bold text-white/80 hover:bg-white/10">
          {t('تخطٍّ', 'Skip')} <X className="size-3.5" aria-hidden />
        </button>

        <div className="mx-auto mt-10 grid place-items-center animate-[reveal_0.9s_var(--ease-out)_0.2s_both]">
          {m.identity ? (
            <div className="relative">
              <div className="absolute -inset-6 rounded-full bg-emerald/25 blur-2xl" aria-hidden />
              <div className="relative grid size-32 place-items-center rounded-[30%] border border-white/25 shadow-[var(--shadow-pop)]" style={{ background: `linear-gradient(150deg, hsl(${m.identity.hue} 65% 42%), hsl(${(m.identity.hue + 40) % 360} 70% 16%))` }}>
                {m.identity.jersey !== undefined ? <span className="font-en text-[54px] font-black num leading-none">{m.identity.jersey}</span> : <Icon className="size-12" aria-hidden />}
              </div>
              <span className="absolute -bottom-3 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 grid size-10 place-items-center rounded-full bg-gold text-navy shadow-lg animate-[confirm_0.5s_var(--ease-out)_0.9s_both]"><Icon className="size-5" aria-hidden /></span>
            </div>
          ) : (
            <div className="relative grid size-28 place-items-center rounded-full bg-gradient-to-b from-gold to-[#ff8a00] text-navy shadow-[0_0_80px_rgb(255_184_0/0.45)]">
              <Icon className="size-12" aria-hidden />
            </div>
          )}
        </div>

        <p className="mt-8 text-[12px] font-extrabold uppercase tracking-[0.2em] text-gold-ink animate-[rise_0.5s_var(--ease-out)_0.6s_both]">{m.eyebrow}</p>
        <h2 id="moment-title" className="display mt-2 text-[28px] font-black sm:text-[32px] animate-[rise_0.5s_var(--ease-out)_0.7s_both]">{m.title}</h2>
        {m.identity?.caption && <p className="mt-1 text-[14px] text-white/70 animate-[rise_0.5s_var(--ease-out)_0.75s_both]">{m.identity.caption}</p>}
        {m.body && <p id="moment-body" className="mx-auto mt-3 max-w-sm text-[14px] text-white/75 animate-[rise_0.5s_var(--ease-out)_0.8s_both]">{m.body}</p>}
        {m.stat && (
          <div className="mx-auto mt-5 inline-flex items-baseline gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-5 py-3 animate-[rise_0.5s_var(--ease-out)_0.9s_both]">
            <span className="text-[34px] font-black num leading-none text-emerald-ink">{n(Math.round(value))}{m.stat.suffix}</span>
            <span className="text-[13px] font-bold text-white/70">{m.stat.label}</span>
          </div>
        )}

        <div className="mt-7 flex flex-col items-center gap-3 animate-[rise_0.5s_var(--ease-out)_1s_both]">
          <button ref={primary} type="button" onClick={proceed} className="inline-flex h-12 items-center gap-2 rounded-xl bg-emerald px-6 text-[15px] font-extrabold text-navy hover:brightness-110">
            {m.next?.label ?? t('متابعة', 'Continue')} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
          </button>
          {!reduced && (
            <div className="h-1 w-40 overflow-hidden rounded-full bg-white/10" aria-hidden>
              <div className="h-full bg-white/50" style={{ width: `${Math.min(100, (elapsed / AUTO_MS) * 100)}%`, transition: 'width 100ms linear' }} />
            </div>
          )}
          <p className="sr-only" aria-live="polite">{paused ? t('متوقف مؤقتًا', 'Paused') : ''}</p>
        </div>
      </div>
    </div>
  )
}

function Confetti({ reduced }: { reduced: boolean }) {
  if (reduced) return null
  const bits = Array.from({ length: 18 }, (_, i) => i)
  const colors = ['#00d46a', '#ffb800', '#00aeef', '#ffffff']
  return (
    <>
      {bits.map((i) => (
        <span
          key={i}
          className={cn('absolute top-[-4%] h-2.5 w-1.5 rounded-sm')}
          style={{
            insetInlineStart: `${(i * 53) % 100}%`,
            background: colors[i % colors.length],
            animation: `fall ${2.4 + (i % 5) * 0.35}s var(--ease-in-out) ${(i % 7) * 0.12}s both`,
            opacity: 0.8,
          }}
        />
      ))}
      <style>{'@keyframes fall { from { transform: translateY(0) rotate(0); opacity: 0.9 } to { transform: translateY(105vh) rotate(540deg); opacity: 0 } }'}</style>
    </>
  )
}
