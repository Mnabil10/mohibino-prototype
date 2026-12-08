import { useEffect, useRef } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { Cpu, FastForward, Film, Radio, ScanFace, Scissors, ShieldAlert, ShieldCheck, Upload } from 'lucide-react'
import { useSwitchRole } from '../../components/layout/prototype'
import { Avatar, Badge, Button, LinkButton, cn } from '../../components/ui/primitives'
import { Callout, useToast } from '../../components/ui/feedback'
import { AiProgress, VideoStatusBadge, VideoThumb, fmtTime } from '../../components/ui/domain'
import { SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { HighlightReel } from '../../components/signature/talent'
import { useI18n } from '../../lib/i18n'
import { CLIP_KIND_LABEL } from '../../lib/seed'
import { sel, useStore } from '../../lib/store'
import type { ClipKind } from '../../lib/types'

const MEDIA_ROLES = ['media_manager', 'academy_owner'] as const
const COACH_ROLES = ['coach', 'academy_owner'] as const
/** The control room is shared by the media studio (/media/processing) and the coach's phone flow (/coach/processing). */
const useArea = () => (useLocation().pathname.startsWith('/coach') ? '/coach' : '/media')

function VideoPicker() {
  const { state } = useStore()
  const base = useArea()
  const { t, tl, d } = useI18n()
  const status = useSigStatus()
  const academyId = sel.currentAcademyId(state)
  const processing = state.videos.filter((v) => v.academyId === academyId && v.status === 'processing')
  const recent = state.videos.filter((v) => v.academyId === academyId && v.status === 'review')
  const list = [...processing, ...recent]
  return (
    <SigFrame
      status={list.length === 0 && status === 'ready' ? 'empty' : status}
      empty={{ icon: Cpu, title: t('غرفة التحكم هادئة', 'The control room is quiet'), body: t('أضف مباراة وسيبدأ التحليل المحاكى هنا مباشرة.', 'Add a match and the simulated analysis starts here right away.'), action: <LinkButton to={`${base}/upload`} icon={Upload}>{t('أضف مباراة', 'Add a match')}</LinkButton> }}
    >
      <StageSection id="pick-h" kicker={t('غرفة التحكم', 'Control room')} title={t('اختر مباراة', 'Choose a match')} meaning={t('مباريات قيد التحليل أو حُلّلت حديثًا.', 'Matches being analysed or recently analysed.')}>
        <ul className="space-y-2">
          {list.map((v) => (
            <li key={v.id}>
              <Link to={`${base}/processing/${v.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5 hover:border-line-strong">
                <VideoThumb video={v} className="w-28 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-bold">{tl(v.title)}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2"><VideoStatusBadge status={v.status} /> {d(v.date)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </StageSection>
    </SigFrame>
  )
}

/** AI control room — a broadcast-style view of the simulated analysis. */
export default function MediaProcessingPage() {
  const { videoId } = useParams()
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const status = useSigStatus()
  const toast = useToast()
  const switchRole = useSwitchRole()
  const base = useArea()
  const ROLES = base === '/coach' ? COACH_ROLES : MEDIA_ROLES
  const video = sel.video(state, videoId)
  const progressRef = useRef(video?.progress ?? 0)
  const vStatus = video?.status
  const id = video?.id

  const latest = useRef(video?.progress ?? 0)
  useEffect(() => {
    latest.current = video?.progress ?? 0
  })

  useEffect(() => {
    if (!id || vStatus !== 'processing') return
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
  }, [id, vStatus, actions])

  const skip = () => {
    if (!id) return
    progressRef.current = 100
    actions.setVideoProgress(id, 100)
    actions.completeProcessing(id)
    toast({ title: t('تم تخطي المحاكاة', 'Simulation skipped'), tone: 'info' })
  }

  const eyebrow = t('استوديو اللحظات · غرفة التحكم', 'Moments studio · Control room')
  const subtitle = t('تحليل محاكى بالذكاء الاصطناعي — كل اقتراح يتطلب مراجعة بشرية.', 'Simulated AI analysis — every suggestion requires human review.')

  if (!videoId || !video)
    return (
      <StageGate requiredRoles={[...ROLES]}>
        <div className="space-y-6">
          <SpotlightHero status={status} compact eyebrow={eyebrow} title={t('غرفة التحكم بالذكاء الاصطناعي', 'AI control room')} subtitle={subtitle} />
          {!videoId ? (
            <VideoPicker />
          ) : (
            <SigFrame status="empty" empty={{ icon: Film, title: t('المباراة غير موجودة', 'Match not found'), body: t('ربما أُعيد ضبط بيانات العرض. اختر مباراة من الاستوديو.', 'The demo data may have been reset. Pick a match from the studio.'), action: <LinkButton to={base === '/coach' ? '/coach/upload' : '/media'}>{base === '/coach' ? t('صوّر وارفع مباراة', 'Film & upload a match') : t('العودة للاستوديو', 'Back to studio')}</LinkButton> }}><span /></SigFrame>
          )}
        </div>
      </StageGate>
    )

  const clips = sel.clipsOf(state, video.id)
  const done = video.status !== 'processing'
  const counts = clips.reduce<Partial<Record<ClipKind, number>>>((acc, c) => ({ ...acc, [c.kind]: (acc[c.kind] ?? 0) + 1 }), {})
  const playerIds = [...new Set(clips.flatMap((c) => c.playerIds))]
  const players = playerIds.map((pid) => sel.player(state, pid)).filter((p): p is NonNullable<typeof p> => !!p)
  const playersById = Object.fromEntries(state.players.map((p) => [p.id, p]))
  const consented = players.filter((p) => p.consent.publishing).length
  const team = sel.team(state, video.teamId)

  return (
    <StageGate requiredRoles={[...ROLES]}>
      <div className="space-y-6">
        <SpotlightHero
          status={status}
          compact
          eyebrow={eyebrow}
          title={tl(video.title)}
          subtitle={subtitle}
          stats={[
            { label: t('المدة', 'Duration'), value: <bdi dir="ltr">{fmtTime(video.durationSec)}</bdi>, hint: tl(team?.name) },
            { label: t('لحظات مرصودة', 'Moments found'), value: done ? n(clips.length) : '—', hint: done ? t('بانتظار المدرب', 'awaiting the coach') : t('بعد التحليل', 'after analysis') },
            { label: t('لاعبون متعرَّف عليهم', 'Players identified'), value: done ? n(players.length) : '—', hint: done ? t(`${n(consented)} بموافقة نشر`, `${n(consented)} with publishing consent`) : t('بعد التحليل', 'after analysis') },
            { label: t('الحالة', 'Status'), value: done ? t('اكتمل', 'Done') : `${n(video.progress)}%`, hint: done ? t('أرسلها للمدرب', 'send it to the coach') : t('يعمل الآن', 'running now') },
          ]}
          aside={
            <div className="w-[200px] rounded-3xl border border-white/15 bg-night/50 p-4 text-center">
              <p className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold', done ? 'bg-emerald-soft text-emerald-ink' : 'bg-error-soft text-error-ink')}>
                <Radio className="size-3" aria-hidden />
                {done ? t('اكتمل', 'Done') : t('مباشر', 'Live')}
              </p>
              <p className="mt-2 text-[44px] font-black leading-none text-white num">
                {n(video.progress)}
                <span className="text-[20px]">%</span>
              </p>
              <p className="mt-1 text-[11.5px] text-white/60">{t('تقدّم التحليل', 'Analysis progress')}</p>
            </div>
          }
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-6">
            <StageSection
              id="ai-h"
              kicker={t('الذكاء الاصطناعي', 'AI pipeline')}
              title={done ? t('اكتمل التحليل — اللحظات جاهزة للمدرب', 'Analysis complete — moments ready for the coach') : t('الذكاء الاصطناعي يشاهد المباراة', 'The AI is watching the match')}
              meaning={t('مراحل محاكاة: لا يُرفع أي ملف ولا تُستخدم خدمة حقيقية.', 'Simulated stages: no file is uploaded and no real service is used.')}
            >
              <SigFrame status={status}>
                <AiProgress progress={video.progress} />
                {!done && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Button variant="secondary" icon={FastForward} onClick={skip}>{t('تخطي المحاكاة', 'Skip simulation')}</Button>
                  </div>
                )}
              </SigFrame>
            </StageSection>

            {done && (
              <>
                <StageSection
                  id="moments-h"
                  kicker={t('اللحظات المرصودة', 'Detected moments')}
                  title={t(`${n(clips.length)} لحظة اقترحها الذكاء الاصطناعي`, `${clips.length} moments suggested by the AI`)}
                  meaning={t('اقتراحات فقط — المدرب يعتمد أو يرفض كل لحظة.', 'Suggestions only — the coach approves or rejects each moment.')}
                >
                  <div className="mb-4 flex flex-wrap gap-2">
                    {(Object.keys(counts) as ClipKind[]).map((k) => (
                      <Badge key={k} tone="info">
                        {tl(CLIP_KIND_LABEL[k])} · <span className="num">{n(counts[k] ?? 0)}</span>
                      </Badge>
                    ))}
                  </div>
                  <HighlightReel status={status} video={video} clips={clips} playersById={playersById} />
                </StageSection>

                <StageSection
                  id="players-h"
                  kicker={t('التعرّف على اللاعبين', 'Player identification')}
                  title={t('من ظهر في اللقطات؟', 'Who appears in the clips?')}
                  meaning={t('عبر أرقام القمصان وقائمة الفريق — من بلا موافقة نشر يُستبعد تلقائيًا.', 'Via jersey numbers and the roster — anyone without publishing consent is excluded automatically.')}
                >
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {players.map((p) => (
                      <li key={p.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-3">
                        <Avatar name={p.name.en} hue={p.hue} size={40} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-bold">
                            {tl(p.name)} <span className="text-ink-2 num">#{p.jersey}</span>
                          </p>
                          {p.consent.publishing ? (
                            <Badge tone="ok" icon={ShieldCheck}>{t('موافقة النشر متوفرة', 'Publishing consent')}</Badge>
                          ) : (
                            <Badge tone="warn" icon={ShieldAlert}>{t('بدون موافقة نشر — سيُستبعد', 'No publishing consent — excluded')}</Badge>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </StageSection>
              </>
            )}
          </div>

          <aside className="space-y-4">
            <section className="panel p-4" aria-label={t('ملف المباراة', 'Match file')}>
              <VideoThumb video={video} />
              <dl className="mt-3 space-y-1.5 text-[13px]">
                <div className="flex justify-between gap-2"><dt className="text-ink-2">{t('الملف', 'File')}</dt><dd className="truncate font-bold" dir="ltr">{video.fileName}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-ink-2">{t('الحجم', 'Size')}</dt><dd className="font-bold num">{n(video.sizeMb)} MB</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-ink-2">{t('الفريق', 'Team')}</dt><dd className="font-bold">{tl(team?.name)}</dd></div>
                <div className="flex items-center justify-between gap-2"><dt className="text-ink-2">{t('الحالة', 'Status')}</dt><dd><VideoStatusBadge status={video.status} /></dd></div>
              </dl>
            </section>
            <Callout tone="gold" title={t('ذكاء اصطناعي محاكى', 'Simulated AI')}>
              {t('النتائج مولّدة محليًا لأغراض العرض. في الإنتاج يتطلب كل اقتراح اعتماد المدرب قبل النشر.', 'Results are generated locally for demonstration. In production every suggestion needs coach approval before publishing.')}
            </Callout>
            {done && (
              <div className="space-y-2">
                <Button block size="lg" icon={Scissors} onClick={() => switchRole('coach', `/coach/clips/${video.id}`)}>{base === '/coach' ? t('راجع اللقطات الآن', 'Review the clips now') : t('إرسال لمراجعة المدرب', 'Send to coach review')}</Button>
                {base === '/media' && <Button
                  block
                  variant="secondary"
                  onClick={() =>
                    video.status === 'review'
                      ? toast({ title: t('اعتماد المدرب مطلوب', 'Coach approval required'), body: t('لا يمكن تحرير اللقطات قبل مراجعة المدرب لها — مبدأ المراجعة البشرية.', 'Clips cannot be edited before the coach reviews them — human-review principle.'), tone: 'warn' })
                      : switchRole('media_manager', `/media/editor/${video.id}`)
                  }
                >
                  {t('المراجعة بنفسي في المحرر', 'Review myself in editor')}
                </Button>}
                <p className="flex items-start gap-1.5 text-[11.5px] text-ink-3">
                  <ScanFace className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  {t('المدرب يرى نفس اللحظات ويقرر ما يصل إلى المسرح.', 'The coach sees the same moments and decides what reaches the stage.')}
                </p>
              </div>
            )}
          </aside>
        </div>
      </div>
    </StageGate>
  )
}
