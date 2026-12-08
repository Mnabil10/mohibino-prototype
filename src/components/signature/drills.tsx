import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { CalendarClock, CheckCircle2, Clock, Dumbbell, Film, Lock, MessageSquareQuote, Star, Video } from 'lucide-react'
import { Badge, cn, type Tone } from '../ui/primitives'
import { EmptyState } from '../ui/feedback'
import { HighlightReel } from './talent'
import { useI18n, type L } from '../../lib/i18n'
import { ATTR_LABEL } from '../../lib/experience'
import { TODAY } from '../../lib/seed'
import { sel, useStore } from '../../lib/store'
import type { DrillAssignment } from '../../lib/types'

/** Read-only 1–5 star rating. */
export function Stars({ value, size = 'sm' }: { value: number; size?: 'sm' | 'md' }) {
  const { t } = useI18n()
  return (
    <span className="inline-flex" role="img" aria-label={t(`تقييم ${value} من 5`, `Rated ${value} of 5`)}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={cn(size === 'md' ? 'size-5' : 'size-3.5', i < value ? 'fill-gold text-gold' : 'text-line-strong')} aria-hidden />
      ))}
    </span>
  )
}

const STATUS: Record<Exclude<DrillAssignment['status'], 'withdrawn'>, { tone: Tone; label: L }> = {
  assigned: { tone: 'info', label: { ar: 'بانتظار تصويرك', en: 'Waiting for your video' } },
  submitted: { tone: 'gold', label: { ar: 'بانتظار تقييم المدرب', en: 'Waiting for coach review' } },
  reviewed: { tone: 'ok', label: { ar: 'قيّمه المدرب', en: 'Reviewed by coach' } },
}

/** Same statuses, worded for the guardian and the coach. */
const STATUS_THIRD: Record<Exclude<DrillAssignment['status'], 'withdrawn'>, L> = {
  assigned: { ar: 'لم يصوّره بعد', en: 'Not filmed yet' },
  submitted: { ar: 'صوّره — بانتظار المدرب', en: 'Filmed — waiting for the coach' },
  reviewed: { ar: 'قيّمه المدرب', en: 'Reviewed by the coach' },
}

export function DrillStatusBadge({ status, audience = 'player' }: { status: DrillAssignment['status']; audience?: 'player' | 'other' }) {
  const { tl } = useI18n()
  if (status === 'withdrawn') return null
  const s = STATUS[status]
  const Icon = status === 'reviewed' ? CheckCircle2 : status === 'submitted' ? Clock : Video
  return <Badge tone={s.tone} icon={Icon}>{tl(audience === 'player' ? s.label : STATUS_THIRD[status])}</Badge>
}

/**
 * One home drill: what to do, why the coach picked it, the due date and — once reviewed — the coach's stars and comment.
 * `to` makes the whole card a link (the player opens it to film the proof).
 */
export function DrillCard({ assignment, audience = 'player', to, footer, className }: { assignment: DrillAssignment; audience?: 'player' | 'other'; to?: string; footer?: ReactNode; className?: string }) {
  const { state } = useStore()
  const { t, tl, d, n } = useI18n()
  const drill = sel.drill(state, assignment.drillId)
  if (!drill) return null
  const overdue = assignment.status === 'assigned' && assignment.dueOn < TODAY
  const body = (
    <>
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-soft text-emerald-ink"><Dumbbell className="size-5" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[11.5px] font-extrabold uppercase tracking-[0.1em] text-ink-3">{tl(ATTR_LABEL[drill.focus])} · {t(`${n(drill.minutes)} دقيقة`, `${drill.minutes} min`)}</p>
          <h3 className="text-[15px] font-extrabold leading-snug">{tl(drill.title)}</h3>
        </div>
        <DrillStatusBadge status={assignment.status} audience={audience} />
      </div>
      <p className="mt-3 rounded-xl bg-inset px-3 py-2 text-[12.5px] text-ink-2">
        <span className="font-bold text-ink">{t('لماذا هذا التمرين؟', 'Why this drill?')}</span> {tl(assignment.reason)}
      </p>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-2">
        <span className="inline-flex items-center gap-1"><CalendarClock className="size-3.5" aria-hidden />{t('الموعد', 'Due')} {d(assignment.dueOn)}</span>
        {overdue && <Badge tone="warn">{t('تجاوز الموعد', 'Overdue')}</Badge>}
        <span>{tl(assignment.assignedBy)}</span>
      </p>
      {assignment.review && (
        <div className="mt-3 rounded-xl border border-emerald/30 bg-emerald-soft/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-extrabold text-emerald-ink"><MessageSquareQuote className="size-4" aria-hidden />{t('تقييم المدرب', 'Coach review')}</span>
            <Stars value={assignment.review.stars} />
          </div>
          {assignment.review.comment && <p className="mt-1.5 text-[13px] font-semibold leading-relaxed" lang="ar" dir="rtl">{assignment.review.comment}</p>}
        </div>
      )}
      {footer}
    </>
  )
  const cls = cn('block rounded-[var(--radius-card)] border border-line bg-surface p-4', to && 'transition-colors hover:border-line-strong', className)
  return to ? <Link to={to} className={cls}>{body}</Link> : <article className={cls}>{body}</article>
}

/** "3 of 5 done" summary across a player's drills (reviewed counts as done). */
export function drillSummary(list: DrillAssignment[]) {
  const done = list.filter((a) => a.status === 'reviewed').length
  const filmed = list.filter((a) => a.status !== 'assigned').length
  const stars = list.filter((a) => a.review).map((a) => a.review!.stars)
  const avg = stars.length ? Math.round((stars.reduce((s, x) => s + x, 0) / stars.length) * 10) / 10 : null
  return { total: list.length, done, filmed, avg }
}

/**
 * The private family reel: coach-approved clips of the player, newest match first. Only the player's circle reaches
 * the screens that render it, and it is empty without profile consent.
 */
export function FamilyReel({ playerId, emptyAction }: { playerId: string; emptyAction?: ReactNode }) {
  const { state } = useStore()
  const { t } = useI18n()
  const player = sel.player(state, playerId)
  const clips = sel.familyReel(state, playerId)
  if (!player?.consent.profile)
    return <EmptyState compact icon={Lock} title={t('الريل مغلق حتى موافقة ولي الأمر', 'The reel is locked until the guardian consents')} body={t('لا تُضاف أي لقطة قبل موافقة الأسرة على الملف.', 'No clip is added before the family consents to the profile.')} />
  if (clips.length === 0)
    return <EmptyState compact icon={Film} title={t('لا لقطات بعد', 'No clips yet')} body={t('بعد أن يصوّر المدرب مباراة ويعتمد اللقطات تظهر هنا مباشرة.', 'Once the coach films a match and approves the clips, they appear here right away.')} action={emptyAction} />
  const video = sel.video(state, clips[0].videoId)
  const fromLatest = clips.filter((c) => c.videoId === clips[0].videoId)
  const playersById = Object.fromEntries(state.players.map((p) => [p.id, p]))
  return (
    <div>
      <HighlightReel video={video} clips={fromLatest} playersById={playersById} focusPlayerId={playerId} />
      <p className="mt-3 flex items-center gap-1.5 text-[12px] text-ink-2">
        <Lock className="size-3.5 shrink-0 text-emerald-ink" aria-hidden />
        {t(`${clips.length} لقطة في الريل — خاص بالأسرة والأكاديمية، ولا يُنشر للعامة إلا بموافقة النشر.`, `${clips.length} clip(s) in the reel — private to the family and the academy; never public without publishing consent.`)}
      </p>
    </div>
  )
}
