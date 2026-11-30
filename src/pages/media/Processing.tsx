import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Cpu, FastForward, Film, ScanFace, Scissors, ShieldAlert, ShieldCheck, Upload } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { useSwitchRole } from '../../components/layout/prototype'
import { Avatar, Badge, Button, Card, CardHeader, LinkButton } from '../../components/ui/primitives'
import { Callout, EmptyState, ScreenState, useToast } from '../../components/ui/feedback'
import { AiProgress, VideoStatusBadge, VideoThumb, VideoTimeline, fmtTime } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { CLIP_KIND_LABEL } from '../../lib/seed'
import { sel, useStore } from '../../lib/store'
import type { ClipKind } from '../../lib/types'

function VideoPicker() {
  const { state } = useStore()
  const { t, tl, d } = useI18n()
  const academyId = sel.currentAcademyId(state)
  const processing = state.videos.filter((v) => v.academyId === academyId && v.status === 'processing')
  const recent = state.videos.filter((v) => v.academyId === academyId && v.status === 'review')
  if (processing.length === 0 && recent.length === 0)
    return (
      <Card>
        <EmptyState icon={Cpu} title={t('لا توجد فيديوهات قيد المعالجة', 'No videos are processing')} body={t('ارفع فيديو جديدًا لتشغيل التحليل المحاكى.', 'Upload a new video to run the simulated analysis.')} action={<LinkButton to="/media/upload" icon={Upload}>{t('رفع فيديو', 'Upload video')}</LinkButton>} />
      </Card>
    )
  const list = [...processing, ...recent]
  return (
    <Card>
      <CardHeader title={t('اختر فيديو', 'Choose a video')} subtitle={t('الفيديوهات قيد المعالجة أو المعالجة حديثًا', 'Videos processing or recently processed')} icon={Film} />
      <ul className="divide-y divide-line">
        {list.map((v) => (
          <li key={v.id}>
            <Link to={`/media/processing/${v.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-2">
              <VideoThumb video={v} className="w-28 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-bold">{tl(v.title)}</span>
                <span className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2"><VideoStatusBadge status={v.status} /> {d(v.date)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export default function MediaProcessingPage() {
  const { videoId } = useParams()
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const toast = useToast()
  const switchRole = useSwitchRole()
  const video = sel.video(state, videoId)
  const progressRef = useRef(video?.progress ?? 0)
  const [selected, setSelected] = useState<string | undefined>()
  const status = video?.status
  const id = video?.id

  const latest = useRef(video?.progress ?? 0)
  useEffect(() => {
    latest.current = video?.progress ?? 0
  })

  useEffect(() => {
    if (!id || status !== 'processing') return
    progressRef.current = latest.current
    const timer = window.setInterval(() => {
      const next = Math.min(100, progressRef.current + 6 + Math.round(Math.random() * 6))
      progressRef.current = next
      actions.setVideoProgress(id, next)
      if (next >= 100) {
        window.clearInterval(timer)
        actions.completeProcessing(id)
      }
    }, 400)
    return () => window.clearInterval(timer)
  }, [id, status, actions])

  const skip = () => {
    if (!id) return
    progressRef.current = 100
    actions.setVideoProgress(id, 100)
    actions.completeProcessing(id)
    toast({ title: t('تم تخطي المحاكاة', 'Simulation skipped'), tone: 'info' })
  }

  const crumbs = [{ label: t('المحتوى', 'Media'), to: '/media' }, { label: t('معالجة الذكاء الاصطناعي', 'AI processing') }]

  if (!videoId)
    return (
      <>
        <PageHeader title={t('معالجة الذكاء الاصطناعي', 'AI processing')} crumbs={crumbs} />
        <ScreenState requiredRoles={['media_manager', 'academy_owner']}><VideoPicker /></ScreenState>
      </>
    )

  if (!video)
    return (
      <>
        <PageHeader title={t('معالجة الذكاء الاصطناعي', 'AI processing')} crumbs={crumbs} />
        <Card><EmptyState icon={Film} title={t('الفيديو غير موجود', 'Video not found')} body={t('ربما تمت إعادة ضبط بيانات العرض.', 'The demo data may have been reset.')} action={<LinkButton to="/media">{t('العودة للاستوديو', 'Back to studio')}</LinkButton>} /></Card>
      </>
    )

  const clips = sel.clipsOf(state, video.id)
  const done = video.status !== 'processing'
  const counts = clips.reduce<Partial<Record<ClipKind, number>>>((acc, c) => ({ ...acc, [c.kind]: (acc[c.kind] ?? 0) + 1 }), {})
  const playerIds = [...new Set(clips.flatMap((c) => c.playerIds))]
  const players = playerIds.map((pid) => sel.player(state, pid)).filter((p): p is NonNullable<typeof p> => !!p)
  const sel1 = clips.find((c) => c.id === selected)

  return (
    <>
      <PageHeader title={tl(video.title)} subtitle={t('تحليل محاكى بالذكاء الاصطناعي — كل الاقتراحات تتطلب مراجعة بشرية.', 'Simulated AI analysis — every suggestion requires human review.')} crumbs={crumbs} badge={<VideoStatusBadge status={video.status} />} />
      <ScreenState requiredRoles={['media_manager', 'academy_owner']}>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <Card className="p-5">
              <AiProgress progress={video.progress} />
              {!done && (
                <div className="mt-5 flex flex-wrap gap-2">
                  <Button variant="secondary" icon={FastForward} onClick={skip}>{t('تخطي المحاكاة', 'Skip simulation')}</Button>
                </div>
              )}
            </Card>

            {done && (
              <>
                <Card>
                  <CardHeader title={t('الأحداث المرصودة', 'Detected events')} subtitle={t(`${clips.length} لقطة مقترحة`, `${clips.length} suggested clips`)} icon={Scissors} />
                  <div className="flex flex-wrap gap-2 px-5">
                    {(Object.keys(counts) as ClipKind[]).map((k) => (
                      <Badge key={k} tone="info">{tl(CLIP_KIND_LABEL[k])} · <span className="num">{counts[k]}</span></Badge>
                    ))}
                  </div>
                  <div className="p-5">
                    <VideoTimeline duration={video.durationSec} clips={clips} selectedId={selected} onSelect={setSelected} />
                    {sel1 && (
                      <p className="mt-3 rounded-xl bg-canvas px-3 py-2 text-[13px]">
                        <b>{tl(sel1.label)}</b> · <span className="num" dir="ltr">{fmtTime(sel1.start)}–{fmtTime(sel1.end)}</span> · {t('ثقة', 'confidence')} <span className="num">{Math.round(sel1.confidence * 100)}%</span> · {sel1.playerIds.map((pid) => tl(sel.player(state, pid)?.name)).join('، ')}
                      </p>
                    )}
                  </div>
                </Card>

                <Card>
                  <CardHeader title={t('اللاعبون المتعرف عليهم', 'Players identified')} subtitle={t('عبر أرقام القمصان وقائمة الفريق — يتطلب تأكيدًا', 'Via jersey numbers and team roster — needs confirmation')} icon={ScanFace} />
                  <ul className="grid gap-2 px-5 pb-5 sm:grid-cols-2">
                    {players.map((p) => (
                      <li key={p.id} className="flex items-center gap-3 rounded-xl border border-line p-3">
                        <Avatar name={p.name.en} hue={p.hue} size={40} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-bold">{tl(p.name)} <span className="text-ink-2 num">#{p.jersey}</span></p>
                          {p.consent.publishing ? (
                            <Badge tone="ok" icon={ShieldCheck}>{t('موافقة النشر متوفرة', 'Publishing consent')}</Badge>
                          ) : (
                            <Badge tone="warn" icon={ShieldAlert}>{t('بدون موافقة نشر — سيُستبعد', 'No publishing consent — excluded')}</Badge>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
              </>
            )}
          </div>

          <aside className="space-y-4">
            <Card className="p-4" as="div">
              <VideoThumb video={video} />
              <dl className="mt-3 space-y-1.5 text-[13px]">
                <div className="flex justify-between gap-2"><dt className="text-ink-2">{t('الملف', 'File')}</dt><dd className="truncate font-bold" dir="ltr">{video.fileName}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-ink-2">{t('الحجم', 'Size')}</dt><dd className="font-bold num">{n(video.sizeMb)} MB</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-ink-2">{t('المدة', 'Duration')}</dt><dd className="font-bold num" dir="ltr">{fmtTime(video.durationSec)}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-ink-2">{t('الفريق', 'Team')}</dt><dd className="font-bold">{tl(sel.team(state, video.teamId)?.name)}</dd></div>
              </dl>
            </Card>
            <Callout tone="gold" title={t('ذكاء اصطناعي محاكى', 'Simulated AI')}>
              {t('النتائج مولّدة محليًا لأغراض العرض. في الإنتاج يتطلب كل اقتراح اعتماد المدرب قبل النشر.', 'Results are generated locally for demonstration. In production every suggestion needs coach approval before publishing.')}
            </Callout>
            {done && (
              <div className="space-y-2">
                <Button block size="lg" icon={Scissors} onClick={() => switchRole('coach', `/coach/clips/${video.id}`)}>{t('إرسال لمراجعة المدرب', 'Send to coach review')}</Button>
                <Button
                  block
                  variant="secondary"
                  onClick={() =>
                    video.status === 'review'
                      ? toast({ title: t('اعتماد المدرب مطلوب', 'Coach approval required'), body: t('لا يمكن تحرير اللقطات قبل مراجعة المدرب لها — مبدأ المراجعة البشرية.', 'Clips cannot be edited before the coach reviews them — human-review principle.'), tone: 'warn' })
                      : switchRole('media_manager', `/media/editor/${video.id}`)
                  }
                >
                  {t('المراجعة بنفسي في المحرر', 'Review myself in editor')}
                </Button>
              </div>
            )}
          </aside>
        </div>
      </ScreenState>
    </>
  )
}
