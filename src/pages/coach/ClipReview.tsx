import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { AlertTriangle, ArrowRight, Check, CheckCheck, CheckCircle2, Clapperboard, Save, Scissors, ShieldAlert, Sparkles, Tags, Undo2, X } from 'lucide-react'
import { Avatar, Badge, Button, Field, LinkButton, MultiSelect, Tabs, Textarea, cn } from '../../components/ui/primitives'
import { useShowLater } from '../../lib/mvp'
import { ConfirmDialog, EmptyState, Modal, useToast } from '../../components/ui/feedback'
import { VideoStatusBadge, VideoThumb, VideoTimeline, fmtTime } from '../../components/ui/domain'
import { useSwitchRole } from '../../components/layout/prototype'
import { SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { useSpotlightMoment } from '../../components/signature/moment'
import { useI18n } from '../../lib/i18n'
import { CLIP_KIND_LABEL } from '../../lib/seed'
import { sel, useStore } from '../../lib/store'
import type { Clip, Video } from '../../lib/types'
import { coachTeamIds } from './coachScope'

type Filter = 'all' | Clip['status']

function VideoPicker() {
  const { state } = useStore()
  const { t, tl, n, d } = useI18n()
  const status = useSigStatus()
  const teamIds = coachTeamIds(state)
  const videos = state.videos.filter((v) => teamIds.includes(v.teamId) && v.status !== 'processing')
  const pending = videos.filter((v) => v.status === 'review')
  const done = videos.filter((v) => v.status !== 'review')
  const suggestedTotal = pending.reduce((s, v) => s + state.clips.filter((c) => c.videoId === v.id && c.status === 'suggested').length, 0)
  const Row = ({ v }: { v: Video }) => {
    const clips = state.clips.filter((c) => c.videoId === v.id)
    return (
      <Link to={`/coach/clips/${v.id}`} className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5 transition-colors hover:border-[var(--role-a)]/60">
        <VideoThumb video={v} className="w-28 shrink-0 sm:w-36" />
        <span className="min-w-0 flex-1">
          <b className="block text-[14px] leading-snug">{tl(v.title)}</b>
          <span className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2">
            <VideoStatusBadge status={v.status} />
            {d(v.date)} · {n(clips.filter((c) => c.status === 'suggested').length)} {t('مقترح', 'suggested')} · {n(clips.filter((c) => c.status === 'approved').length)} {t('معتمد', 'approved')}
          </span>
        </span>
        <ArrowRight className="size-5 shrink-0 text-ink-2 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" aria-hidden />
      </Link>
    )
  }
  return (
    <StageGate requiredRoles={['coach', 'academy_owner']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          eyebrow={t('قائمة التقييم', 'Evaluation queue')}
          title={t('مراجعة مقاطع الذكاء الاصطناعي', 'AI clip review')}
          subtitle={t('لا يصل أي مقطع إلى شريط اللاعب قبل قرارك. اختر مباراة للمراجعة.', 'No clip reaches a player’s reel before your decision. Choose a match to review.')}
          stats={[
            { label: t('مباريات بانتظارك', 'Matches waiting'), value: n(pending.length), hint: t('تحتاج قرارك قبل بناء الملخص', 'need your decision before the highlight') },
            { label: t('لحظات مقترحة', 'Suggested moments'), value: n(suggestedTotal), hint: t('اقتراحات آلية — لا تُنشر وحدها', 'machine suggestions — never published alone') },
          ]}
        />
        <StageSection id="pending-h" kicker={t('بانتظارك', 'Waiting for you')} title={t('بانتظار المراجعة', 'Awaiting review')}>
          <SigFrame status={status} empty={{ icon: Scissors, title: t('لا مباريات بانتظارك', 'No matches waiting for you'), body: t('عندما يرفع مدير المحتوى مباراة ويعالجها الذكاء الاصطناعي تظهر هنا لمراجعتك.', 'When the media manager uploads a match and AI processes it, it appears here for your review.') }}>
            {pending.length ? (
              <div className="grid gap-3 lg:grid-cols-2">{pending.map((v) => <Row key={v.id} v={v} />)}</div>
            ) : (
              <EmptyState compact icon={Scissors} title={t('لا مباريات بانتظارك', 'No matches waiting for you')} body={t('ارفع مباراة من استوديو اللحظات لتبدأ الرحلة.', 'Upload a match from the moments studio to start the journey.')} />
            )}
          </SigFrame>
        </StageSection>
        <StageSection id="done-h" kicker={t('السجل', 'History')} title={t('تمت مراجعتها مؤخرًا', 'Recently reviewed')}>
          <div className="grid gap-3 lg:grid-cols-2">{done.map((v) => <Row key={v.id} v={v} />)}</div>
        </StageSection>
      </div>
    </StageGate>
  )
}

export default function ClipReviewPage() {
  const { videoId } = useParams()
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const toast = useToast()
  const switchRole = useSwitchRole()
  // MVP: no media manager — approved clips go straight into each family's private reel.
  const showLater = useShowLater()
  const status = useSigStatus()
  const { celebrate } = useSpotlightMoment()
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
      <div className="panel">
        <h1 className="sr-only">{t('الفيديو غير موجود', 'Video not found')}</h1>
        <EmptyState icon={Clapperboard} title={t('لم نعثر على هذا الفيديو', 'We couldn’t find this video')} body={t('ربما أُزيل أو الرابط غير صحيح. عُد إلى قائمة التقييم لاختيار مباراة.', 'It may have been removed or the link is wrong. Go back to the evaluation queue to pick a match.')} action={<Button onClick={() => window.history.back()}>{t('رجوع', 'Go back')}</Button>} />
      </div>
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
  const blockedCount = clips.filter((c) => c.status !== 'rejected' && blocked(c).length > 0).length
  const stageClip = clips.find((c) => c.id === selected) ?? clips.find((c) => c.status === 'suggested') ?? clips[0]

  const decide = (c: Clip, s: Clip['status']) => {
    actions.reviewClip(c.id, s, drafts[c.id] ?? c.note)
    toast({ title: s === 'approved' ? t('تم اعتماد المقطع', 'Clip approved') : s === 'rejected' ? t('تم رفض المقطع', 'Clip rejected') : t('أعيد المقطع للمراجعة', 'Clip returned to review'), body: `${tl(c.label)} · ${fmtTime(c.start)}`, tone: s === 'rejected' ? 'warn' : 'ok' })
  }

  const finish = () => {
    actions.finishReview(video.id)
    toast({ title: t('اكتملت المراجعة', 'Review complete'), body: t(`${approved} مقاطع معتمدة أُضيفت إلى ريل العائلة لكل لاعب وافقت أسرته`, `${approved} approved clips added to the family reel of every consented player`) })
    const key = `review-${video.id}`
    if (!state.experience.seenMoments.includes(key)) {
      celebrate({
        id: key,
        kind: 'evaluation',
        eyebrow: t('اكتملت مراجعتك', 'Your review is complete'),
        title: t(`${n(approved)} لحظات في ريل العائلة`, `${approved} moments in the family reel`),
        body: t('وصلت الأسر إشعارًا الآن. قرارك البشري هو ما يجعل هذه اللحظات تستحق الثقة — لا شيء يُنشر للعامة دون موافقة النشر.', 'Families were just notified. Your human decision is what makes these moments trustworthy — nothing goes public without publishing consent.'),
        stat: { value: approved, label: t('لحظة معتمدة', 'approved moments') },
        onClose: () => actions.markMomentSeen(key),
      })
    }
  }

  return (
    <StageGate requiredRoles={['coach', 'academy_owner']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          eyebrow={<span className="inline-flex flex-wrap items-center gap-2">{t('قائمة التقييم', 'Evaluation queue')} · {tl(sel.team(state, video.teamId)?.name)} <VideoStatusBadge status={video.status} /></span>}
          title={t('مراجعة المقاطع المقترحة', 'Review suggested clips')}
          subtitle={tl(video.title)}
          stats={[
            { label: t('مقترح', 'Suggested'), value: n(count('suggested')), hint: t('ينتظر قرارك', 'awaiting your decision') },
            { label: t('معتمد', 'Approved'), value: n(approved), hint: t('سيدخل الملخص', 'goes into the highlight') },
            { label: t('مرفوض', 'Rejected'), value: n(count('rejected')), hint: t('لن يظهر أبدًا', 'never shown') },
            { label: t('محجوب بالموافقة', 'Blocked by consent'), value: n(blockedCount), hint: t('لا يُنشر دون موافقة الأسرة', 'not published without family consent') },
          ]}
          actions={
            reviewing ? (
              <>
                <Button variant="outline-light" icon={CheckCheck} disabled={!highConf.length} onClick={() => { highConf.forEach((c) => actions.reviewClip(c.id, 'approved')); toast({ title: t(`اعتُمد ${highConf.length} مقاطع عالية الثقة`, `Approved ${highConf.length} high-confidence clips`) }) }}>
                  {t('اعتماد عالي الثقة (≥٨٥٪)', 'Approve high-confidence (≥85%)')}
                </Button>
                <Button icon={Check} disabled={approved === 0} onClick={() => (count('suggested') > 0 ? setConfirmFinish(true) : finish())}>{t('إنهاء المراجعة', 'Finish review')}</Button>
              </>
            ) : undefined
          }
        />

        <div className="flex items-start gap-3 rounded-2xl border border-gold/40 bg-gold-soft px-4 py-3 text-[13.5px]">
          <Sparkles className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden />
          <p><span className="font-extrabold text-gold-ink">{t('اقتراحات الذكاء الاصطناعي تتطلب مراجعة بشرية', 'AI suggestions require human review')} — </span><span className="text-ink-2">{t('لا يُنشر أي مقطع قبل اعتماد المدرب، ولا تُنشر مقاطع لاعب قاصر دون موافقة ولي الأمر على النشر.', 'No clip is published before coach approval, and clips of a minor are never published without guardian publishing consent.')}</span></p>
        </div>

        {!reviewing && (
          <div className="flex flex-col gap-3 rounded-2xl border border-emerald/40 bg-emerald-soft p-4 sm:flex-row sm:items-center">
            <CheckCircle2 className="size-6 shrink-0 text-emerald-ink" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-extrabold">{t('اكتملت مراجعة هذه المباراة', 'Review for this match is complete')}</p>
              <p className="text-[12.5px] text-ink-2">{showLater ? t(`${approved} مقاطع معتمدة جاهزة لبناء الملخص.`, `${approved} approved clips are ready for the highlight.`) : t(`${n(approved)} لقطة معتمدة دخلت ريل كل أسرة — كل أسرة ترى ابنها فقط.`, `${approved} approved clips are now in each family’s reel — every family sees only their child.`)}</p>
            </div>
            {showLater
              ? <Button size="sm" iconEnd={ArrowRight} onClick={() => switchRole('media_manager', `/media/editor/${video.id}`)}>{t('تسليم لمدير المحتوى', 'Hand over to media')}</Button>
              : <LinkButton size="sm" iconEnd={ArrowRight} to="/coach/drills">{t('التالي: تمرين البيت', 'Next: a home drill')}</LinkButton>}
          </div>
        )}

        {/* Broadcast stage: the moment under review */}
        <SigFrame status={status} empty={{ icon: Scissors, title: t('لا توجد مقاطع مقترحة', 'No suggested clips'), body: t('بعد اكتمال معالجة المباراة تظهر اللحظات المقترحة هنا لمراجعتك.', 'Once match processing finishes, suggested moments appear here for your review.') }}>
          <section aria-label={t('شاشة اللقطة', 'Moment stage')} className="overflow-hidden rounded-[28px] border border-line bg-night">
            <div className="grid gap-0 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <div className="relative aspect-video overflow-hidden" style={{ background: `radial-gradient(ellipse 70% 90% at 50% 0%, hsl(${video.hue} 60% 30%), #020a1a 75%)` }}>
                <svg viewBox="0 0 160 90" className="absolute inset-0 h-full w-full opacity-[0.18]" preserveAspectRatio="none" aria-hidden>
                  <rect x="6" y="6" width="148" height="78" fill="none" stroke="white" strokeWidth="0.6" />
                  <line x1="80" y1="6" x2="80" y2="84" stroke="white" strokeWidth="0.6" />
                  <circle cx="80" cy="45" r="11" fill="none" stroke="white" strokeWidth="0.6" />
                </svg>
                {stageClip && (
                  <div key={stageClip.id} className="absolute inset-0 grid place-items-center animate-[depth-in_0.5s_var(--ease-out)_both]">
                    <div className="px-6 text-center text-white">
                      <p className="text-[12px] font-extrabold uppercase tracking-[0.2em] text-gold-ink">{tl(CLIP_KIND_LABEL[stageClip.kind])}</p>
                      <p className="display mt-1 text-[22px] font-black sm:text-[28px]">{tl(stageClip.label)}</p>
                      <p className="mt-1 text-[12px] text-white/60"><bdi dir="ltr" className="num">{fmtTime(stageClip.start)} – {fmtTime(stageClip.end)}</bdi></p>
                    </div>
                  </div>
                )}
                <span className="absolute start-3 top-3 rounded-lg bg-night/80 px-2.5 py-1.5 text-[11.5px] font-bold text-white">{t('وضع المراجعة', 'Review mode')}</span>
                <span className="absolute end-3 top-3 rounded-md bg-night/80 px-2 py-1 text-[10.5px] font-bold text-white/80">{t('مشغّل محاكى', 'Simulated player')}</span>
              </div>
              <div className="space-y-3 p-4 text-white sm:p-5">
                {stageClip ? (
                  <>
                    <p className="text-[11.5px] font-extrabold text-white/60">{t('اللحظة تحت المراجعة', 'Moment under review')}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <b className="text-[16px]">{tl(stageClip.label)}</b>
                      <Badge tone={stageClip.status === 'approved' ? 'ok' : stageClip.status === 'rejected' ? 'err' : 'gold'} dot>
                        {stageClip.status === 'approved' ? t('معتمد', 'Approved') : stageClip.status === 'rejected' ? t('مرفوض', 'Rejected') : t('مقترح', 'Suggested')}
                      </Badge>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11.5px] font-bold text-white/60"><span>{t('ثقة الذكاء الاصطناعي', 'AI confidence')}</span><span className="num">{n(Math.round(stageClip.confidence * 100))}%</span></div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10"><div className={cn('h-full rounded-full', stageClip.confidence >= 0.85 ? 'bg-emerald' : stageClip.confidence < 0.72 ? 'bg-warning' : 'bg-cyan')} style={{ width: `${stageClip.confidence * 100}%` }} /></div>
                      <p className="mt-1 text-[11.5px] text-white/55">{stageClip.confidence >= 0.85 ? t('ثقة عالية — راجع السياق ثم اعتمد.', 'High confidence — check context, then approve.') : t('ثقة متوسطة — شاهد اللقطة بعناية قبل القرار.', 'Medium confidence — watch carefully before deciding.')}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {stageClip.playerIds.map((id) => {
                        const p = sel.player(state, id)
                        return p ? <span key={id} className="inline-flex items-center gap-1 rounded-full bg-white/10 py-0.5 pe-2 ps-0.5 text-[12px] font-semibold"><Avatar name={p.name.en} hue={p.hue} size={22} />{tl(p.name)}</span> : null
                      })}
                    </div>
                    {blocked(stageClip).length > 0 && (
                      <p className="flex items-start gap-2 rounded-xl bg-warning-soft px-3 py-2 text-[12px] text-warning-ink"><ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />{t('محجوب حتى موافقة ولي الأمر على النشر.', 'Blocked until guardian publishing consent.')}</p>
                    )}
                    <button type="button" onClick={() => { setFilter('all'); window.setTimeout(() => document.getElementById(`clip-${stageClip.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50) }} className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-cyan-ink hover:underline">
                      {t('اذهب إلى بطاقة القرار', 'Go to the decision card')} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
                    </button>
                  </>
                ) : (
                  <p className="text-[13px] text-white/70">{t('لا توجد لحظات في هذه المباراة.', 'There are no moments in this match.')}</p>
                )}
              </div>
            </div>
            <div className="border-t border-white/10 p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-white">
                <h2 className="text-[15px] font-extrabold">{t('خط زمني للمباراة', 'Match timeline')}</h2>
                <span className="text-[12.5px] text-white/60 num">{fmtTime(video.durationSec)} · {n(clips.length)} {t('مقطع', 'clips')}</span>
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
            </div>
          </section>
        </SigFrame>

        {/* Moment list — one decision card per clip */}
        <section className="panel" aria-labelledby="moments-h">
          <h2 id="moments-h" className="sr-only">{t('بطاقات القرار', 'Decision cards')}</h2>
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
            {shown.length === 0 && <li className="xl:col-span-2"><EmptyState compact title={t('لا توجد مقاطع في هذه الحالة', 'No clips with this status')} body={t('غيّر التصفية لرؤية بقية اللحظات.', 'Change the filter to see the other moments.')} /></li>}
            {shown.map((c) => {
              const noConsent = blocked(c)
              const note = drafts[c.id] ?? c.note
              return (
                <li key={c.id} id={`clip-${c.id}`} className={cn('rounded-2xl border bg-surface-2 p-3 transition-shadow', selected === c.id ? 'border-cyan ring-4 ring-cyan/15' : c.status === 'approved' ? 'border-emerald/50' : c.status === 'rejected' ? 'border-error/30 opacity-80' : 'border-line')}>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => setSelected(c.id)} className="shrink-0 rounded-xl" aria-label={t(`اعرض ${tl(c.label)} على الشاشة`, `Show ${tl(c.label)} on the stage`)}>
                      <VideoThumb video={{ hue: video.hue, durationSec: c.end - c.start, title: c.label }} className="w-32 sm:w-40" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <b className="text-[15px]">{tl(c.label)}</b>
                        <Badge tone={c.status === 'approved' ? 'ok' : c.status === 'rejected' ? 'err' : 'gold'} dot>
                          {c.status === 'approved' ? t('معتمد', 'Approved') : c.status === 'rejected' ? t('مرفوض', 'Rejected') : t('مقترح', 'Suggested')}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-[12.5px] text-ink-2"><bdi dir="ltr" className="num">{fmtTime(c.start)} – {fmtTime(c.end)}</bdi> · {t('ثقة الذكاء الاصطناعي', 'AI confidence')} <b className={cn('num', c.confidence >= 0.85 ? 'text-emerald-ink' : c.confidence < 0.72 ? 'text-warning-ink' : 'text-ink')}>{Math.round(c.confidence * 100)}%</b></p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {c.playerIds.map((id) => {
                          const p = sel.player(state, id)
                          return p ? <span key={id} className="inline-flex items-center gap-1 rounded-full bg-surface py-0.5 pe-2 ps-0.5 text-[12px] font-semibold"><Avatar name={p.name.en} hue={p.hue} size={22} />{tl(p.name)}</span> : null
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
        </section>
      </div>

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
        body={t(`ما زال ${count('suggested')} مقطع دون قرار، ولن تدخل ريل العائلة.`, `${count('suggested')} clips still have no decision and won’t join the family reel.`)}
        confirmLabel={t('إنهاء المراجعة', 'Finish review')}
      />
    </StageGate>
  )
}
