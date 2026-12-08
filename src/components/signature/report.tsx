import { CalendarDays, Dumbbell, Film, Lock, MessageSquareQuote, Star } from 'lucide-react'
import { EmptyState } from '../ui/feedback'
import { fmtTime } from '../ui/domain'
import { HighlightReel } from './talent'
import { DrillCard } from './drills'
import { useI18n } from '../../lib/i18n'
import { monthLabel } from '../../lib/month'
import { sel, useStore } from '../../lib/store'
import type { FamilyReport } from '../../lib/types'

/**
 * The monthly family report: the month's reel clips, the home drills and the coach's notes, plus the coach's message.
 * Computed live from the store, so a withdrawn consent empties it at once.
 */
export function MonthlyReport({ playerId, month, report, draftMessage }: { playerId: string; month: string; report?: FamilyReport; draftMessage?: string }) {
  const { state } = useStore()
  const { t, tl, n, d } = useI18n()
  const player = sel.player(state, playerId)
  const m = sel.monthSummary(state, playerId, month)
  const label = monthLabel(month)
  const message = draftMessage ?? report?.message ?? ''

  if (!player || !m.consented)
    return <EmptyState compact icon={Lock} title={t('التقرير مغلق حتى موافقة ولي الأمر', 'The report is locked until the guardian consents')} body={t('لا يُجمع أي شيء عن اللاعب قبل موافقة الأسرة على الملف.', 'Nothing about the player is gathered before the family consents to the profile.')} />

  const latestVideoId = m.clips[0]?.videoId
  const video = latestVideoId ? sel.video(state, latestVideoId) : undefined
  const playersById = Object.fromEntries(state.players.map((p) => [p.id, p]))

  return (
    <article className="space-y-5" aria-label={t(`تقرير ${label.ar} — ${player.name.ar}`, `${label.en} report — ${player.name.en}`)}>
      <dl className="grid grid-cols-3 gap-2">
        {[
          { icon: Film, k: t('لقطات في الريل', 'Reel clips'), v: n(m.clips.length) },
          { icon: Dumbbell, k: t('تمارين أنجزها', 'Drills done'), v: `${n(m.done)}/${n(m.total)}` },
          { icon: Star, k: t('متوسط تقييم المدرب', 'Average coach rating'), v: m.avgStars === null ? '—' : `${n(m.avgStars)}/${n(5)}` },
        ].map((x) => (
          <div key={x.k} className="rounded-2xl border border-line bg-surface-2 p-3 text-center">
            <x.icon className="mx-auto size-5 text-emerald-ink" aria-hidden />
            <dd className="mt-1 text-[20px] font-black num">{x.v}</dd>
            <dt className="text-[11.5px] font-bold text-ink-2">{x.k}</dt>
          </div>
        ))}
      </dl>

      {message && (
        <figure className="rounded-2xl border border-emerald/30 bg-emerald-soft/60 p-4">
          <MessageSquareQuote className="size-5 text-emerald-ink" aria-hidden />
          <blockquote className="mt-2 text-[14.5px] font-semibold leading-relaxed" lang="ar" dir="rtl">{message}</blockquote>
          <figcaption className="mt-2 text-[12px] text-ink-2">
            {t('رسالة المدرب', 'Coach’s message')}{report ? ` · ${tl(report.sentBy)} · ${d(report.sentAt.slice(0, 10))}` : ''}
          </figcaption>
        </figure>
      )}

      <section aria-label={t('لقطات الشهر', 'This month’s clips')}>
        <h3 className="mb-2 flex items-center gap-1.5 text-[14px] font-extrabold"><Film className="size-4 text-cyan-ink" aria-hidden />{t(`لقطات ${label.ar}`, `${label.en} clips`)}</h3>
        {m.clips.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong p-3 text-[12.5px] text-ink-2">{t('لم يُعتمد له لقطات من مباريات هذا الشهر.', 'No clips of him were approved from this month’s matches.')}</p>
        ) : (
          <>
            <HighlightReel video={video} clips={m.clips.filter((c) => c.videoId === latestVideoId)} playersById={playersById} focusPlayerId={playerId} />
            {m.clips.some((c) => c.videoId !== latestVideoId) && (
              <ul className="mt-2 space-y-1 text-[12.5px] text-ink-2">
                {m.clips.filter((c) => c.videoId !== latestVideoId).map((c) => (
                  <li key={c.id}>{tl(c.label)} · {fmtTime(c.start)} · {tl(sel.video(state, c.videoId)?.title)}</li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      <section aria-label={t('تمارين الشهر', 'This month’s drills')}>
        <h3 className="mb-2 flex items-center gap-1.5 text-[14px] font-extrabold"><Dumbbell className="size-4 text-emerald-ink" aria-hidden />{t('تمارين البيت', 'Home drills')}</h3>
        {m.drills.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong p-3 text-[12.5px] text-ink-2">{t('لم تُسند تمارين هذا الشهر.', 'No drills were assigned this month.')}</p>
        ) : (
          <div className="grid gap-2">{m.drills.map((a) => <DrillCard key={a.id} assignment={a} audience="other" />)}</div>
        )}
      </section>

      {m.notes.length > 0 && (
        <section aria-label={t('ملاحظات المدرب', 'Coach notes')}>
          <h3 className="mb-2 flex items-center gap-1.5 text-[14px] font-extrabold"><CalendarDays className="size-4 text-gold-ink" aria-hidden />{t('ملاحظات المدرب هذا الشهر', 'Coach notes this month')}</h3>
          <ul className="space-y-2">
            {m.notes.map((note) => (
              <li key={note.id} className="rounded-xl border border-line bg-surface-2 p-3">
                <p className="text-[13.5px] font-semibold leading-relaxed" lang="ar" dir="rtl">{note.text}</p>
                <p className="mt-1 text-[11.5px] text-ink-3">{tl(note.author)} · {d(note.date)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
