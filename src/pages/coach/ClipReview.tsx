import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { AlertTriangle, Check, CheckCheck, Clapperboard, Save, Scissors, Sparkles, Tags, Undo2, X, ArrowLeft, ArrowRight } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Badge, Button, Card, Field, MultiSelect, Tabs, Textarea, cn } from '../../components/ui/primitives'
import { Callout, ConfirmDialog, EmptyState, Modal, ScreenState, useToast } from '../../components/ui/feedback'
import { VideoStatusBadge, VideoThumb, VideoTimeline, fmtTime } from '../../components/ui/domain'
import { useSwitchRole } from '../../components/layout/prototype'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import type { Clip, Video } from '../../lib/types'
import { coachTeamIds } from './coachScope'

type Filter = 'all' | Clip['status']

function VideoPicker() {
  const { state } = useStore()
  const { t, tl, n, d } = useI18n()
  const teamIds = coachTeamIds(state)
  const videos = state.videos.filter((v) => teamIds.includes(v.teamId) && v.status !== 'processing')
  const pending = videos.filter((v) => v.status === 'review')
  const done = videos.filter((v) => v.status !== 'review')
  const Row = ({ v }: { v: Video }) => {
    const clips = state.clips.filter((c) => c.videoId === v.id)
    return (
      <Link to={`/coach/clips/${v.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5 hover:border-line-strong">
        <VideoThumb video={v} className="w-28 shrink-0 sm:w-36" />
        <span className="min-w-0 flex-1">
          <b className="block text-[14px] leading-snug">{tl(v.title)}</b>
          <span className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2">
            <VideoStatusBadge status={v.status} />
            {d(v.date)} · {n(clips.filter((c) => c.status === 'suggested').length)} {t('مقترح', 'suggested')} · {n(clips.filter((c) => c.status === 'approved').length)} {t('معتمد', 'approved')}
          </span>
        </span>
        <ArrowLeft className="size-5 shrink-0 text-ink-2 ltr:rotate-180" aria-hidden />
      </Link>
    )
  }
  return (
    <>
      <PageHeader
        title={t('مراجعة مقاطع الذكاء الاصطناعي', 'AI clip review')}
        subtitle={t('اختر مباراة لمراجعة المقاطع المقترحة واعتمادها أو رفضها.', 'Choose a match to review, approve or reject the suggested clips.')}
        crumbs={[{ label: t('المدرب', 'Coach'), to: '/coach' }, { label: t('مراجعة المقاطع', 'Clip review') }]}
      />
      <ScreenState requiredRoles={['coach', 'academy_owner']} empty={<EmptyState icon={Scissors} title={t('لا توجد مقاطع للمراجعة', 'No clips to review')} />}>
        <section aria-labelledby="pending-h">
          <h2 id="pending-h" className="mb-3 text-[16px] font-extrabold">{t('بانتظار المراجعة', 'Awaiting review')}</h2>
          {pending.length ? (
            <div className="grid gap-3 lg:grid-cols-2">{pending.map((v) => <Row key={v.id} v={v} />)}</div>
          ) : (
            <Card><EmptyState compact icon={Scissors} title={t('لا توجد مباريات بانتظارك', 'No matches waiting for you')} body={t('ارفع مباراة من استوديو الفيديو لتبدأ الرحلة.', 'Upload a match from the video studio to start the journey.')} /></Card>
          )}
        </section>
        <section aria-labelledby="done-h" className="mt-8">
          <h2 id="done-h" className="mb-3 text-[16px] font-extrabold">{t('تمت مراجعتها مؤخرًا', 'Recently reviewed')}</h2>
          <div className="grid gap-3 lg:grid-cols-2">{done.map((v) => <Row key={v.id} v={v} />)}</div>
        </section>
      </ScreenState>
    </>
  )
}

export default function ClipReviewPage() {
  const { videoId } = useParams()
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const toast = useToast()
  const switchRole = useSwitchRole()
  const [filter, setFilter] = useState<Filter>('all')
  const [selected, setSelected] = useState<string | undefined>()
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [tagging, setTagging] = useState<Clip | null>(null)
  const [tagValue, setTagValue] = useState<string[]>([])
  const [confirmFinish, setConfirmFinish] = useState(false)

  if (!videoId) return <VideoPicker />
  const video = sel.video(state, videoId)
  if (!video) {
    return (
      <>
        <PageHeader title={t('الفيديو غير موجود', 'Video not found')} crumbs={[{ label: t('مراجعة المقاطع', 'Clip review'), to: '/coach/clips' }, { label: '—' }]} />
        <Card><EmptyState icon={Clapperboard} title={t('لم نعثر على هذا الفيديو', 'We couldn’t find this video')} action={<Button onClick={() => window.history.back()}>{t('رجوع', 'Go back')}</Button>} /></Card>
      </>
    )
  }

  const clips = sel.clipsOf(state, video.id)
  const squad = state.players.filter((p) => p.teamId === video.teamId)
  const shown = filter === 'all' ? clips : clips.filter((c) => c.status === filter)
  const count = (s: Clip['status']) => clips.filter((c) => c.status === s).length
  const highConf = clips.filter((c) => c.status === 'suggested' && c.confidence >= 0.85)
  const reviewing = video.status === 'review'
  const approved = count('approved')

  const blocked = (c: Clip) => c.playerIds.map((id) => sel.player(state, id)).filter((p) => p && !p.consent.publishing)

  const decide = (c: Clip, status: Clip['status']) => {
    actions.reviewClip(c.id, status, drafts[c.id] ?? c.note)
    toast({ title: status === 'approved' ? t('تم اعتماد المقطع', 'Clip approved') : status === 'rejected' ? t('تم رفض المقطع', 'Clip rejected') : t('أعيد المقطع للمراجعة', 'Clip returned to review'), body: `${tl(c.label)} · ${fmtTime(c.start)}`, tone: status === 'rejected' ? 'warn' : 'ok' })
  }

  const finish = () => {
    actions.finishReview(video.id)
    toast({ title: t('اكتملت المراجعة', 'Review complete'), body: t(`${approved} مقاطع معتمدة جاهزة لمدير المحتوى`, `${approved} approved clips ready for the media manager`) })
  }

  return (
    <>
      <PageHeader
        title={t('مراجعة المقاطع المقترحة', 'Review suggested clips')}
        badge={<VideoStatusBadge status={video.status} />}
        subtitle={`${tl(video.title)} · ${tl(sel.team(state, video.teamId)?.name)}`}
        crumbs={[{ label: t('المدرب', 'Coach'), to: '/coach' }, { label: t('مراجعة المقاطع', 'Clip review'), to: '/coach/clips' }, { label: tl(video.title) }]}
        actions={
          reviewing ? (
            <>
              <Button variant="secondary" icon={CheckCheck} disabled={!highConf.length} onClick={() => { highConf.forEach((c) => actions.reviewClip(c.id, 'approved')); toast({ title: t(`اعتُمد ${highConf.length} مقاطع عالية الثقة`, `Approved ${highConf.length} high-confidence clips`) }) }}>
                {t('اعتماد عالي الثقة (≥٨٥٪)', 'Approve high-confidence (≥85%)')}
              </Button>
              <Button icon={Check} disabled={approved === 0} onClick={() => (count('suggested') > 0 ? setConfirmFinish(true) : finish())}>{t('إنهاء المراجعة', 'Finish review')}</Button>
            </>
          ) : undefined
        }
      />
      <ScreenState requiredRoles={['coach', 'academy_owner']} empty={<EmptyState icon={Scissors} title={t('لا توجد مقاطع مقترحة', 'No suggested clips')} />}>
        <div className="space-y-4">
          <Callout tone="gold" icon={Sparkles} title={t('اقتراحات الذكاء الاصطناعي تتطلب مراجعة بشرية', 'AI suggestions require human review')}>
            {t('لا يُنشر أي مقطع قبل اعتماد المدرب، ولا تُنشر مقاطع لاعب قاصر دون موافقة ولي الأمر على النشر.', 'No clip is published before coach approval, and clips of a minor are never published without guardian publishing consent.')}
          </Callout>
          {!reviewing && (
            <Callout
              tone="ok"
              title={t('اكتملت مراجعة هذه المباراة', 'Review for this match is complete')}
              action={<Button size="sm" iconEnd={ArrowRight} onClick={() => switchRole('media_manager', `/media/editor/${video.id}`)}>{t('تسليم لمدير المحتوى', 'Hand over to media')}</Button>}
            >
              {t(`${approved} مقاطع معتمدة جاهزة لبناء الملخص.`, `${approved} approved clips are ready for the highlight.`)}
            </Callout>
          )}

          <Card className="p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[15px] font-extrabold">{t('خط زمني للمباراة', 'Match timeline')}</h2>
              <span className="text-[12.5px] text-ink-2 num">{fmtTime(video.durationSec)} · {n(clips.length)} {t('مقطع', 'clips')}</span>
            </div>
            <VideoTimeline
              duration={video.durationSec}
              clips={clips}
              selectedId={selected}
              onSelect={(id) => {
                setSelected(id)
                setFilter('all')
                window.setTimeout(() => document.getElementById(`clip-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
              }}
            />
          </Card>

          <Card>
            <Tabs<Filter>
              label={t('تصفية المقاطع', 'Filter clips')}
              className="px-3 pt-2"
              value={filter}
              onChange={setFilter}
              tabs={[
                { id: 'all', label: t('الكل', 'All'), count: clips.length },
                { id: 'suggested', label: t('مقترح', 'Suggested'), count: count('suggested') },
                { id: 'approved', label: t('معتمد', 'Approved'), count: approved },
                { id: 'rejected', label: t('مرفوض', 'Rejected'), count: count('rejected') },
              ]}
            />
            <ul className="grid gap-4 p-4 sm:p-5 xl:grid-cols-2">
              {shown.length === 0 && <li className="xl:col-span-2"><EmptyState compact title={t('لا توجد مقاطع في هذه الحالة', 'No clips with this status')} /></li>}
              {shown.map((c) => {
                const noConsent = blocked(c)
                const note = drafts[c.id] ?? c.note
                return (
                  <li key={c.id} id={`clip-${c.id}`} className={cn('rounded-2xl border p-3 transition-shadow', selected === c.id ? 'border-cyan ring-4 ring-cyan/15' : c.status === 'approved' ? 'border-emerald/50' : c.status === 'rejected' ? 'border-error/30 opacity-80' : 'border-line')}>
                    <div className="flex gap-3">
                      <VideoThumb video={{ hue: video.hue, durationSec: c.end - c.start, title: c.label }} className="w-32 shrink-0 sm:w-40" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <b className="text-[15px]">{tl(c.label)}</b>
                          <Badge tone={c.status === 'approved' ? 'ok' : c.status === 'rejected' ? 'err' : 'gold'} dot>
                            {c.status === 'approved' ? t('معتمد', 'Approved') : c.status === 'rejected' ? t('مرفوض', 'Rejected') : t('مقترح', 'Suggested')}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-[12.5px] text-ink-2"><span dir="ltr" className="num">{fmtTime(c.start)} – {fmtTime(c.end)}</span> · {t('ثقة الذكاء الاصطناعي', 'AI confidence')} <b className={cn('num', c.confidence >= 0.85 ? 'text-emerald-ink' : c.confidence < 0.72 ? 'text-warning-ink' : 'text-ink')}>{Math.round(c.confidence * 100)}%</b></p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {c.playerIds.map((id) => {
                            const p = sel.player(state, id)
                            return p ? <span key={id} className="inline-flex items-center gap-1 rounded-full bg-canvas py-0.5 pe-2 ps-0.5 text-[12px] font-semibold"><Avatar name={p.name.en} hue={p.hue} size={22} />{tl(p.name)}</span> : null
                          })}
                          {c.playerIds.length === 0 && <span className="text-[12px] text-ink-2">{t('لم يُحدد لاعب', 'No player tagged')}</span>}
                          <button type="button" onClick={() => { setTagging(c); setTagValue(c.playerIds) }} className="inline-flex items-center gap-1 rounded-full border border-dashed border-line px-2 py-0.5 text-[12px] font-bold text-cyan-ink hover:border-cyan">
                            <Tags className="size-3.5" aria-hidden /> {t('تعديل اللاعبين', 'Edit tags')}
                          </button>
                        </div>
                      </div>
                    </div>
                    {noConsent.length > 0 && (
                      <p className="mt-3 flex items-start gap-2 rounded-xl bg-warning-soft px-3 py-2 text-[12.5px] text-warning-ink">
                        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                        {t(`لا يمكن نشر هذا المقطع حتى يمنح ولي أمر ${noConsent.map((p) => p && tl(p.name)).join('، ')} موافقة النشر.`, `Cannot be published until the guardian of ${noConsent.map((p) => p && tl(p.name)).join(', ')} grants publishing consent.`)}
                      </p>
                    )}
                    <Field className="mt-3" label={t('ملاحظة المدرب', 'Coach note')} htmlFor={`note-${c.id}`}>
                      <Textarea id={`note-${c.id}`} className="min-h-16" value={note} onChange={(e) => setDrafts({ ...drafts, [c.id]: e.target.value })} placeholder={t('مثال: لاحظ التمركز قبل استلام الكرة', 'e.g. Note the positioning before receiving')} />
                    </Field>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {c.status !== 'approved' && <Button size="sm" icon={Check} onClick={() => decide(c, 'approved')}>{t('اعتماد', 'Approve')}</Button>}
                      {c.status !== 'rejected' && <Button size="sm" variant="secondary" icon={X} onClick={() => decide(c, 'rejected')}>{t('رفض', 'Reject')}</Button>}
                      {c.status !== 'suggested' && reviewing && <Button size="sm" variant="ghost" icon={Undo2} onClick={() => decide(c, 'suggested')}>{t('تراجع', 'Undo')}</Button>}
                      {drafts[c.id] !== undefined && drafts[c.id] !== c.note && (
                        <Button size="sm" variant="ghost" icon={Save} onClick={() => { actions.reviewClip(c.id, c.status, drafts[c.id]); toast({ title: t('حُفظت الملاحظة', 'Note saved') }) }}>{t('حفظ الملاحظة', 'Save note')}</Button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </Card>
        </div>
      </ScreenState>

      <Modal
        open={!!tagging}
        onClose={() => setTagging(null)}
        size="sm"
        title={t('تحديد اللاعبين في المقطع', 'Tag players in clip')}
        description={t('صحّح تعرّف الذكاء الاصطناعي على اللاعبين عند الحاجة.', 'Correct the AI player identification if needed.')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setTagging(null)}>{t('إلغاء', 'Cancel')}</Button>
            <Button onClick={() => { if (tagging) { actions.tagClipPlayers(tagging.id, tagValue); toast({ title: t('تم تحديث اللاعبين', 'Tags updated') }) } setTagging(null) }}>{t('حفظ', 'Save')}</Button>
          </>
        }
      >
        <div className="min-h-56">
          <MultiSelect label={t('اللاعبون', 'Players')} value={tagValue} onChange={setTagValue} options={squad.map((p) => ({ value: p.id, label: `${tl(p.name)} #${p.jersey}` }))} />
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmFinish}
        onClose={() => setConfirmFinish(false)}
        onConfirm={finish}
        title={t('إنهاء المراجعة الآن؟', 'Finish review now?')}
        body={t(`ما زال ${count('suggested')} مقطع دون قرار، ولن تُضمَّن في الملخص.`, `${count('suggested')} clips still have no decision and won’t be included in the highlight.`)}
        confirmLabel={t('إنهاء المراجعة', 'Finish review')}
      />
    </>
  )
}
