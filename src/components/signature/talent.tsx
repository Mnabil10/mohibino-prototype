/**
 * MOHIBINO signature components — part 2 (talent & evidence).
 * Talent Passport · Highlight Reel · Scout Lens
 */
import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { BadgeCheck, CheckCircle2, Clapperboard, Eye, Film, Lock, NotebookPen, Pause, Play, ScanSearch, ShieldCheck, Sparkles, Target, Trophy, X } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { CLIP_KIND_LABEL, POSITION_LABEL } from '../../lib/seed'
import { ATTR_KEYS, ATTR_LABEL, developmentLevel, evidenceFor, potential, seasonStartAttributes } from '../../lib/experience'
import type { Academy, AppState, Clip, Player, Team, Video } from '../../lib/types'
import { cn } from '../ui/primitives'
import { Skeleton } from '../ui/feedback'
import { fmtTime } from '../ui/domain'
import { SigFrame, useCountUp, useInView, useReducedMotion, type SigStatus } from './core'

/* ============================================================
   Talent Passport
   ============================================================ */

export function TalentPassport({ state, player, academy, team, readiness, status = 'ready', actions, limited, className }: {
  state: AppState
  player: Player
  academy?: Academy
  team?: Team
  readiness?: number
  status?: SigStatus
  actions?: ReactNode
  /** Scouts-only limited view: hides personal details, keeps football evidence. */
  limited?: boolean
  className?: string
}) {
  const { t, tl, n } = useI18n()
  const [ref, seen] = useInView<HTMLDivElement>()
  const level = developmentLevel(player)
  const start = seasonStartAttributes(player)
  const ev = evidenceFor(state, player)
  const shownRating = useCountUp(seen ? level.rating : 0)
  const passportId = `MHB-${team?.ageGroup ?? 'U'}-${player.id.replace('p-', '').toUpperCase().slice(0, 5)}-${String(player.jersey).padStart(2, '0')}`

  return (
    <SigFrame status={status} skeleton={<Skeleton className="h-[460px] rounded-[28px]" />} empty={{ icon: ShieldCheck, title: t('جواز الموهبة لم يُصدر بعد', 'The Talent Passport hasn’t been issued'), body: t('يُصدر الجواز بعد أن تنشئ الأكاديمية الملف ويوافق ولي الأمر.', 'It is issued once the academy creates the profile and the guardian consents.') }} className={className}>
      <article ref={ref} className={cn('relative overflow-hidden rounded-[28px] border border-line-strong bg-surface shadow-[var(--shadow-pop)]', className)} aria-label={t(`جواز موهبة ${player.name.ar}`, `Talent Passport — ${player.name.en}`)}>
        {/* Cover */}
        <div className="relative overflow-hidden px-5 pb-6 pt-5 sm:px-6" style={{ background: `radial-gradient(ellipse 80% 120% at 85% -10%, hsl(${player.hue} 70% 35% / 0.85), transparent 60%), linear-gradient(160deg, #0c2a57, #04102a)` }}>
          <div className="spotlight-cone opacity-60" aria-hidden />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="font-en text-[10.5px] font-extrabold tracking-[0.28em] text-white/60"><span className="hidden sm:inline">MOHIBINO · </span>TALENT PASSPORT</p>
              <p className="text-[12px] font-bold text-white/70">{t('جواز الموهبة', 'Talent Passport')}</p>
            </div>
            {academy?.verified && (
              <span className="inline-flex -rotate-6 items-center gap-1 rounded-lg border-2 border-emerald/70 px-2 py-1 text-[10.5px] font-black uppercase text-emerald-ink">
                <BadgeCheck className="size-3.5" aria-hidden />{t('موثّق من الأكاديمية', 'Academy verified')}
              </span>
            )}
          </div>
          <div className="relative mt-5 flex items-end gap-4">
            <div className="grid size-[84px] shrink-0 place-items-center rounded-[26%] border border-white/25 text-white shadow-[var(--shadow-pop)]" style={{ background: `linear-gradient(150deg, hsl(${player.hue} 65% 42%), hsl(${(player.hue + 40) % 360} 70% 18%))` }} aria-hidden>
              <span className="font-en text-[38px] font-black num leading-none">{player.jersey}</span>
            </div>
            <div className="min-w-0 pb-1 text-white">
              <h3 className="display text-[22px] font-black sm:text-[26px]">{tl(player.name)}</h3>
              <p className="mt-0.5 text-[13px] text-white/75">
                {tl(POSITION_LABEL[player.position])}
                {player.secondary && <> · {tl(POSITION_LABEL[player.secondary])}</>}
                {' · '}{team?.ageGroup}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          {/* Identity + level */}
          <div className="space-y-4">
            <dl className="grid grid-cols-3 gap-2 text-center">
              {[
                { k: t('العمر', 'Age'), v: limited ? team?.ageGroup ?? '—' : n(player.age) },
                { k: t('القدم', 'Foot'), v: player.foot === 'left' ? t('اليسرى', 'Left') : player.foot === 'right' ? t('اليمنى', 'Right') : t('كلتاهما', 'Both') },
                { k: t('الطول', 'Height'), v: <><span className="num">{n(player.heightCm)}</span> <span className="text-[11px] text-ink-3">{t('سم', 'cm')}</span></> },
              ].map((x, i) => (
                <div key={i} className="rounded-xl border border-line bg-surface-2 px-2 py-2">
                  <dt className="text-[11px] font-bold text-ink-3">{x.k}</dt>
                  <dd className="text-[14px] font-extrabold">{x.v}</dd>
                </div>
              ))}
            </dl>
            <div className="rounded-2xl border border-line bg-night/50 p-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[12px] font-bold text-ink-2">{t('مستوى التطور', 'Development level')}</p>
                <p className="text-[12px] font-bold text-ink-3"><span className="num font-black text-ink">{n(Math.round(shownRating * 10) / 10)}</span> / 100</p>
              </div>
              <p className="mt-1 text-[18px] font-black text-emerald-ink">{tl(level.level.name)}</p>
              <p className="text-[12px] text-ink-2">{tl(level.level.meaning)}</p>
              {level.next && (
                <>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={level.progress} aria-valuemin={0} aria-valuemax={100} aria-label={t('التقدم نحو المستوى التالي', 'Progress to next level')}>
                    <div className="sweep h-full rounded-full bg-gradient-to-r from-emerald to-gold rtl:bg-gradient-to-l" style={{ width: `${seen ? level.progress : 0}%` }} />
                  </div>
                  <p className="mt-1.5 text-[11.5px] text-ink-3">{t(`${n(level.pointsToNext)} نقطة للوصول إلى «${level.next.name.ar}»`, `${n(level.pointsToNext)} pts to “${level.next.name.en}”`)}</p>
                </>
              )}
            </div>
            <ul className="grid grid-cols-2 gap-2 text-[12.5px]">
              <EvidenceChip icon={Film} label={t('لقطات موثّقة', 'Verified clips')} value={ev.clips.length} />
              <EvidenceChip icon={Target} label={t('تقييمات', 'Assessments')} value={ev.evaluations.length} />
              <EvidenceChip icon={NotebookPen} label={t('ملاحظات المدرب', 'Coach notes')} value={ev.notes.length} />
              <EvidenceChip icon={Trophy} label={t('إنجازات', 'Achievements')} value={ev.achievements.length} />
            </ul>
          </div>

          {/* Skills evolution */}
          <div>
            <div className="flex items-baseline justify-between">
              <p className="text-[13px] font-extrabold">{t('تطوّر المهارات', 'Skills evolution')}</p>
              <p className="text-[11.5px] text-ink-3">{t('بداية الموسم ← الآن', 'Season start → now')}</p>
            </div>
            <ul className="mt-3 space-y-3 stagger">
              {ATTR_KEYS.map((k, i) => {
                const now = player.attributes[k]
                const was = start[k]
                const gain = now - was
                return (
                  <li key={k} style={{ '--i': i } as CSSProperties}>
                    <div className="flex items-baseline justify-between text-[12.5px]">
                      <span className="font-bold">{tl(ATTR_LABEL[k])}</span>
                      <span className="flex items-center gap-1.5">
                        {gain > 0 && <span className="rounded-full bg-emerald-soft px-1.5 text-[11px] font-extrabold text-emerald-ink num">+{n(gain)}</span>}
                        <span className="font-black num">{n(now)}</span>
                      </span>
                    </div>
                    <div className="relative mt-1 h-2 overflow-hidden rounded-full bg-line">
                      <div className="absolute inset-y-0 start-0 rounded-full bg-white/20" style={{ width: `${was}%` }} />
                      <div className="sweep absolute inset-y-0 start-0 rounded-full bg-gradient-to-r from-cyan to-emerald rtl:bg-gradient-to-l" style={{ width: `${seen ? now : 0}%` }} />
                    </div>
                  </li>
                )
              })}
            </ul>
            {readiness !== undefined && (
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-gold/30 bg-gold-soft p-3">
                <Eye className="size-5 shrink-0 text-gold" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-extrabold text-gold-ink">{t('جاهزية الكشّافين', 'Scouting readiness')} · <span className="num">{n(readiness)}%</span></p>
                  <p className="text-[11.5px] text-ink-2">{readiness >= 80 ? t('ملف مكتمل بأدلة كافية لتقييم الكشّافين.', 'Complete profile with enough evidence for scouts.') : t('أكمل الخطوات الناقصة ليقيّمك الكشّافون بثقة.', 'Complete the missing steps so scouts can evaluate you with confidence.')}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-line-strong px-5 py-3 sm:px-6">
          <p className="font-en text-[11px] font-bold tracking-[0.18em] text-ink-3" dir="ltr">{passportId}</p>
          <p className="flex items-center gap-1.5 text-[11.5px] text-ink-2">
            {player.consent.profile ? <><ShieldCheck className="size-3.5 text-emerald-ink" aria-hidden />{t('بموافقة ولي الأمر · التواصل عبر الأكاديمية فقط', 'Guardian-approved · contact via academy only')}</> : <><Lock className="size-3.5 text-warning-ink" aria-hidden />{t('خاص حتى موافقة ولي الأمر', 'Private until guardian consent')}</>}
          </p>
          {actions && <div className="flex w-full flex-wrap gap-2 sm:w-auto">{actions}</div>}
        </footer>
      </article>
    </SigFrame>
  )
}

function EvidenceChip({ icon: Icon, label, value }: { icon: typeof Film; label: string; value: number }) {
  const { n } = useI18n()
  return (
    <li className="rounded-xl border border-line bg-surface-2 px-2.5 py-2">
      <span className="flex items-center gap-1.5">
        <Icon className="size-4 shrink-0 text-cyan-ink" aria-hidden />
        <span className="text-[15px] font-black num leading-none">{n(value)}</span>
      </span>
      <span className="mt-1 block text-[11.5px] leading-tight text-ink-2">{label}</span>
    </li>
  )
}

/* ============================================================
   Highlight Reel
   ============================================================ */

export function HighlightReel({ video, clips, playersById, focusPlayerId, status = 'ready', emptyAction, className }: {
  video?: Video
  clips: Clip[]
  playersById: Record<string, Player>
  focusPlayerId?: string
  status?: SigStatus
  emptyAction?: ReactNode
  className?: string
}) {
  const { t, tl, n } = useI18n()
  const reduced = useReducedMotion()
  const ordered = useMemo(() => [...clips].sort((a, b) => a.order - b.order || a.start - b.start), [clips])
  const [activeId, setActiveId] = useState<string | undefined>(ordered[0]?.id)
  const [playing, setPlaying] = useState(false)
  const active = ordered.find((c) => c.id === activeId) ?? ordered[0]
  const total = ordered.reduce((s, c) => s + (c.end - c.start), 0)
  const empty = { icon: Clapperboard, title: t('شريط لقطاتك ينتظر أول لحظة', 'Your reel is waiting for its first moment'), body: t('بعد أن يراجع المدرب لقطات مباراتك ويعتمدها، تُعرض هنا مرتبة كقصة أداء.', 'Once your coach reviews and approves clips from your match, they play here as a performance story.'), action: emptyAction }

  if (!video || ordered.length === 0) return <SigFrame status={status === 'ready' ? 'empty' : status} empty={empty} skeleton={<Skeleton className="aspect-video rounded-[28px]" />} className={className}><span /></SigFrame>

  const featured = (c: Clip) => (focusPlayerId ? c.playerIds.includes(focusPlayerId) : true)
  const firstName = (id?: string) => (id && playersById[id] ? tl(playersById[id].name).split(' ')[0] : '')
  /** AI labels often repeat the clip kind; then say who and when instead. */
  const clipTitle = (c: Clip) => {
    const kind = tl(CLIP_KIND_LABEL[c.kind])
    if (tl(c.label) !== kind) return tl(c.label)
    const who = firstName(focusPlayerId && c.playerIds.includes(focusPlayerId) ? focusPlayerId : c.playerIds[0])
    return who ? t(`${kind} — ${who}`, `${kind} — ${who}`) : kind
  }
  const minute = (c: Clip) => t(`الدقيقة ${n(Math.floor(c.start / 60) + 1)}`, `Minute ${Math.floor(c.start / 60) + 1}`)

  return (
    <SigFrame status={status} empty={empty} skeleton={<div className="space-y-3"><Skeleton className="aspect-video rounded-[28px]" /><Skeleton className="h-24" /></div>} className={className}>
      <div className={cn('overflow-hidden rounded-[28px] border border-line bg-night', className)}>
        {/* Stage */}
        <div className="relative aspect-video overflow-hidden" style={{ background: `radial-gradient(ellipse 70% 90% at 50% 0%, hsl(${video.hue} 60% 30%), #020a1a 75%)` }}>
          <svg viewBox="0 0 160 90" className="absolute inset-0 h-full w-full opacity-[0.18]" preserveAspectRatio="none" aria-hidden>
            <rect x="6" y="6" width="148" height="78" fill="none" stroke="white" strokeWidth="0.6" />
            <line x1="80" y1="6" x2="80" y2="84" stroke="white" strokeWidth="0.6" />
            <circle cx="80" cy="45" r="11" fill="none" stroke="white" strokeWidth="0.6" />
          </svg>
          <div key={active?.id} className={cn('absolute inset-0 grid place-items-center', !reduced && 'animate-[depth-in_0.5s_var(--ease-out)_both]')}>
            <div className="text-center text-white">
              <p className="text-[12px] font-extrabold uppercase tracking-[0.2em] text-gold-ink">{active && tl(CLIP_KIND_LABEL[active.kind])}</p>
              <p className="display mt-1 px-6 text-[20px] font-black sm:text-[28px]">{active && clipTitle(active)}</p>
              <p className="mt-1 text-[12px] text-white/60"><bdi dir="ltr" className="num">{active && `${fmtTime(active.start)} – ${fmtTime(active.end)}`}</bdi></p>
            </div>
          </div>
          {/* Broadcast bug */}
          <div className="absolute start-3 top-3 flex items-center gap-2 rounded-lg bg-night/80 px-2.5 py-1.5 text-[11.5px] font-bold text-white backdrop-blur">
            <span className="size-2 rounded-full bg-emerald" aria-hidden />
            {tl(video.highlightTitle ?? video.title)}
          </div>
          <span className="absolute end-3 top-3 rounded-md bg-night/80 px-2 py-1 text-[10.5px] font-bold text-white/80">{t('مشغّل محاكى', 'Simulated player')}</span>
          <button type="button" onClick={() => setPlaying((p) => !p)} aria-pressed={playing} aria-label={playing ? t('إيقاف', 'Pause') : t('تشغيل اللقطة', 'Play moment')} className="absolute bottom-3 start-3 grid size-12 place-items-center rounded-full bg-white text-navy shadow-[var(--shadow-pop)] transition-transform hover:scale-105">
            {playing ? <Pause className="size-5 fill-current" aria-hidden /> : <Play className="size-5 fill-current ms-0.5" aria-hidden />}
          </button>
          <span className="absolute bottom-4 end-3 rounded-md bg-night/80 px-2 py-1 text-[11px] font-bold text-white num"><bdi dir="ltr">{fmtTime(total)}</bdi></span>
        </div>

        {/* Moment timeline */}
        <div dir="ltr" className="relative mx-4 mt-4 h-2 rounded-full bg-white/10" aria-hidden>
          {ordered.map((c, i) => {
            const before = ordered.slice(0, i).reduce((s, x) => s + (x.end - x.start), 0)
            return (
              <span key={c.id} className={cn('absolute top-0 h-full rounded-full transition-colors', c.id === active?.id ? 'bg-emerald' : featured(c) ? 'bg-gold/70' : 'bg-white/25')} style={{ left: `${(before / total) * 100}%`, width: `calc(${((c.end - c.start) / total) * 100}% - 3px)` }} />
            )
          })}
        </div>

        {/* Moments */}
        <ol className="no-scrollbar flex snap-x gap-2.5 overflow-x-auto p-4" aria-label={t('لحظات الشريط', 'Reel moments')}>
          {ordered.map((c, i) => {
            const on = c.id === active?.id
            const names = c.playerIds.map((id) => playersById[id]).filter(Boolean).map((p) => tl(p.name).split(' ')[0])
            return (
              <li key={c.id} className="w-[210px] shrink-0 snap-start">
                <button type="button" onClick={() => { setActiveId(c.id); setPlaying(true) }} aria-current={on ? 'true' : undefined} className={cn('flex h-full w-full flex-col rounded-2xl border p-3 text-start transition-all', on ? 'border-emerald/70 bg-emerald-soft' : 'border-white/10 bg-white/[0.03] hover:border-white/25')}>
                  <span className="flex items-center justify-between text-[11px] font-bold text-white/60">
                    <span className="num">{String(i + 1).padStart(2, '0')}</span>
                    <bdi dir="ltr" className="num">{fmtTime(c.start)}</bdi>
                  </span>
                  <span className="mt-1 text-[11.5px] font-extrabold text-gold-ink">{tl(CLIP_KIND_LABEL[c.kind])}</span>
                  <span className="mt-0.5 line-clamp-2 text-[13px] font-extrabold leading-snug text-white">{clipTitle(c)}</span>
                  <span className="text-[11px] text-white/50">{minute(c)}</span>
                  <span className="mt-auto flex items-center gap-1.5 pt-2 text-[11px] text-white/60">
                    {c.status === 'approved' ? <CheckCircle2 className="size-3.5 text-emerald" aria-hidden /> : <Sparkles className="size-3.5 text-gold" aria-hidden />}
                    {c.status === 'approved' ? t('اعتمده المدرب', 'Coach approved') : t(`اقتراح ذكي ${n(Math.round(c.confidence * 100))}٪`, `AI suggestion ${Math.round(c.confidence * 100)}%`)}
                  </span>
                  {names.length > 0 && <span className="mt-1 truncate text-[11px] text-white/50">{names.join('، ')}</span>}
                </button>
              </li>
            )
          })}
        </ol>
        {active?.note && <p className="mx-4 mb-4 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-[12.5px] text-white/75"><span className="font-extrabold text-white">{t('سياق المدرب: ', 'Coach context: ')}</span>{active.note}</p>}
      </div>
    </SigFrame>
  )
}

/* ============================================================
   Scout Lens
   ============================================================ */

const LENS_COLORS = ['#00d46a', '#ffb800', '#00aeef']

export function ScoutLens({ state, players, onRemove, status = 'ready', className }: { state: AppState; players: Player[]; onRemove?: (id: string) => void; status?: SigStatus; className?: string }) {
  const { t, tl, n } = useI18n()
  const [ref, seen] = useInView<HTMLDivElement>()
  const empty = { icon: ScanSearch, title: t('ضع لاعبًا تحت العدسة', 'Put a player under the lens'), body: t('أضف حتى ٣ لاعبين من البحث لمقارنة الأدلة والإمكانات جنبًا إلى جنب.', 'Add up to 3 players from search to compare evidence and potential side by side.') }
  const size = 260
  const c = size / 2
  const R = c - 34
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / ATTR_KEYS.length - Math.PI / 2
    return [c + Math.cos(a) * R * (v / 100), c + Math.sin(a) * R * (v / 100)]
  }
  const poly = (vals: number[]) => vals.map((v, i) => pt(i, seen ? v : 0).join(',')).join(' ')
  const best = (k: (typeof ATTR_KEYS)[number]) => Math.max(...players.map((p) => p.attributes[k]))

  return (
    <SigFrame status={players.length === 0 && status === 'ready' ? 'empty' : status} empty={empty} skeleton={<Skeleton className="h-[420px] rounded-[28px]" />} className={className}>
      <div ref={ref} className={cn('overflow-hidden rounded-[28px] border border-line bg-surface', className)}>
        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[auto_minmax(0,1fr)]">
          {/* Lens */}
          <figure className="relative mx-auto" style={{ width: size, height: size }}>
            <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgb(255_184_0/0.10),transparent_65%)]" aria-hidden />
            <svg viewBox={`0 0 ${size} ${size}`} className="relative h-full w-full" role="img" aria-label={t('مقارنة المهارات تحت عدسة الكشّاف', 'Skill comparison under the scout lens')}>
              <circle cx={c} cy={c} r={R + 18} fill="none" stroke="rgb(255 184 0 / 0.35)" strokeWidth="1" strokeDasharray="2 6" />
              {[0, 90, 180, 270].map((deg) => (
                <line key={deg} x1={c} y1={c - R - 26} x2={c} y2={c - R - 12} stroke="rgb(255 184 0 / 0.7)" strokeWidth="2" transform={`rotate(${deg} ${c} ${c})`} />
              ))}
              {[25, 50, 75, 100].map((g) => <polygon key={g} points={ATTR_KEYS.map((_, i) => pt(i, g).join(',')).join(' ')} fill="none" stroke="var(--color-line)" strokeWidth="1" />)}
              {players.map((p, idx) => (
                <polygon key={p.id} className="sweep" style={{ transition: 'all var(--dur-cinematic) var(--ease-out)' }} points={poly(ATTR_KEYS.map((k) => p.attributes[k]))} fill={`${LENS_COLORS[idx]}22`} stroke={LENS_COLORS[idx]} strokeWidth="2.2" strokeLinejoin="round" />
              ))}
              {ATTR_KEYS.map((k, i) => {
                const [x, y] = pt(i, 122)
                return <text key={k} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="11" fontWeight="700" fill="var(--color-ink-2)">{tl(ATTR_LABEL[k])}</text>
              })}
            </svg>
          </figure>

          {/* Prospect columns */}
          <div className="grid min-w-0 gap-3" style={{ gridTemplateColumns: `repeat(${Math.max(1, players.length)}, minmax(0, 1fr))` }}>
            {players.map((p, idx) => {
              const pot = potential(p)
              const ev = evidenceFor(state, p)
              const lv = developmentLevel(p)
              return (
                <div key={p.id} className="relative min-w-0 rounded-2xl border border-line bg-surface-2 p-3.5" style={{ boxShadow: `inset 0 3px 0 ${LENS_COLORS[idx]}` }}>
                  {onRemove && (
                    <button type="button" onClick={() => onRemove(p.id)} aria-label={t(`إزالة ${p.name.ar}`, `Remove ${p.name.en}`)} className="absolute end-2 top-2 grid size-7 place-items-center rounded-lg text-ink-3 hover:bg-white/5 hover:text-ink">
                      <X className="size-4" aria-hidden />
                    </button>
                  )}
                  <p className="truncate pe-6 text-[14px] font-extrabold">{tl(p.name)}</p>
                  <p className="truncate text-[12px] text-ink-2">{tl(POSITION_LABEL[p.position])} · <span className="num">{n(p.age)}</span> {t('سنة', 'yrs')}</p>
                  <p className="mt-1 text-[11.5px] font-bold text-emerald-ink">{tl(lv.level.name)}</p>
                  {/* Current vs potential */}
                  <div className="mt-3">
                    <div className="flex justify-between text-[11px] font-bold text-ink-3"><span>{t('الحالي', 'Current')}</span><span>{t('الإمكانات', 'Potential')}</span></div>
                    <div className="relative mt-1 h-2.5 rounded-full bg-line">
                      <div className="absolute inset-y-0 start-0 rounded-full opacity-30" style={{ width: `${pot.potential}%`, background: LENS_COLORS[idx] }} />
                      <div className="sweep absolute inset-y-0 start-0 rounded-full" style={{ width: `${seen ? pot.current : 0}%`, background: LENS_COLORS[idx] }} />
                    </div>
                    <div className="mt-1 flex justify-between text-[12px] font-black num"><span>{n(pot.current)}</span><span className="text-ink-2">{n(pot.potential)}</span></div>
                  </div>
                  <ul className="mt-3 space-y-1.5 text-[12px]">
                    {ATTR_KEYS.map((k) => (
                      <li key={k} className="flex items-center justify-between gap-2">
                        <span className="truncate text-ink-2">{tl(ATTR_LABEL[k])}</span>
                        <span className={cn('num font-extrabold', players.length > 1 && p.attributes[k] === best(k) ? 'text-gold-ink' : 'text-ink')}>{n(p.attributes[k])}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 rounded-xl border border-line bg-night/40 p-2.5">
                    <p className="text-[11px] font-bold text-ink-3">{t('قوة الأدلة', 'Evidence strength')}</p>
                    <p className="text-[12.5px] font-extrabold">{t(`${n(ev.count)} دليل`, `${ev.count} items`)} <span className="font-semibold text-ink-2">· {t(`${n(ev.clips.length)} لقطة`, `${ev.clips.length} clips`)}</span></p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        {players.length > 1 && (
          <p className="border-t border-line px-5 py-3 text-[12.5px] text-ink-2 sm:px-6">
            <span className="font-extrabold text-gold-ink">{t('قراءة العدسة: ', 'Lens reading: ')}</span>
            {(() => {
              const ranked = [...players].sort((a, b) => potential(b).potential - potential(a).potential)
              const top = ranked[0]
              const evTop = [...players].sort((a, b) => evidenceFor(state, b).count - evidenceFor(state, a).count)[0]
              return t(
                `أعلى إمكانات: ${top.name.ar} · أقوى أدلة: ${evTop.name.ar}. الأرقام تقديرية وتُستكمل بمشاهدة اللقطات.`,
                `Highest potential: ${top.name.en} · strongest evidence: ${evTop.name.en}. Figures are estimates — confirm by watching the clips.`,
              )
            })()}
          </p>
        )}
      </div>
    </SigFrame>
  )
}
