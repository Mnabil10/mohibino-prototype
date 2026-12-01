import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ArrowRight, Clapperboard, Cpu, Eye, Film, Scissors, Send, Upload, Users, Wand2, type LucideIcon } from 'lucide-react'
import { useSwitchRole } from '../../components/layout/prototype'
import { Badge, LinkButton, Tabs, cn } from '../../components/ui/primitives'
import { VideoStatusBadge, VideoThumb } from '../../components/ui/domain'
import { JourneyRail, MatchdayTimeline, MeaningStat, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus, type RailStage } from '../../components/signature/core'
import { useI18n, type L } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { matchdayFor } from '../../lib/experience'
import type { Video } from '../../lib/types'

type TabId = 'all' | 'processing' | 'review' | 'ready' | 'published'

/** Who owns the next step for a video — the studio always says whose move it is. */
const OWNER: Record<Video['status'], { label: L; icon: LucideIcon; cls: string }> = {
  processing: { label: { ar: 'بيد الذكاء الاصطناعي — يحلل المباراة', en: 'With the AI — analysing the match' }, icon: Cpu, cls: 'text-cyan-ink' },
  review: { label: { ar: 'بيد المدرب — يعتمد اللقطات', en: 'With the coach — approving clips' }, icon: Scissors, cls: 'text-gold-ink' },
  editing: { label: { ar: 'بيدك — ابنِ الملخص', en: 'Your move — build the highlight' }, icon: Wand2, cls: 'text-emerald-ink' },
  ready: { label: { ar: 'بيدك — جاهز للنشر', en: 'Your move — ready to publish' }, icon: Send, cls: 'text-emerald-ink' },
  published: { label: { ar: 'على المسرح — منشور', en: 'On stage — published' }, icon: Eye, cls: 'text-ink-2' },
}

const STAGE_ORDER: Video['status'][] = ['processing', 'review', 'editing', 'published']
const stageIndex = (s: Video['status']) => (s === 'ready' ? 2 : STAGE_ORDER.indexOf(s))

/** Moments studio — the media manager's pipeline from raw match to published highlight. */
export default function MediaDashboardPage() {
  const { state } = useStore()
  const { t, tl, n, d } = useI18n()
  const status = useSigStatus()
  const loc = useLocation()
  const navigate = useNavigate()
  const switchRole = useSwitchRole()
  const academyId = sel.currentAcademyId(state)
  const academy = sel.academy(state, academyId)
  const org = state.organizations.find((o) => o.id === academyId)
  const videos = state.videos.filter((v) => v.academyId === academyId)
  const isLibrary = loc.pathname.endsWith('/library')
  const isPublished = loc.pathname.endsWith('/published')
  const [tab, setTab] = useState<TabId>(isPublished ? 'published' : 'all')

  const count = (st: Video['status'][]) => videos.filter((v) => st.includes(v.status)).length
  const views = videos.reduce((s, v) => s + (v.views ?? 0), 0)
  const yourMove = videos.filter((v) => v.status === 'editing' || v.status === 'ready').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const inFlight = videos.filter((v) => v.status !== 'published').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const focus = yourMove[0] ?? inFlight[0]

  const open = (v: Video) => {
    if (v.status === 'processing') navigate(`/media/processing/${v.id}`)
    else if (v.status === 'review') switchRole('coach', `/coach/clips/${v.id}`)
    else if (v.status === 'editing' || v.status === 'ready') navigate(`/media/editor/${v.id}`)
    else navigate(`/media/publish/${v.id}`)
  }
  const nextLabel = (v: Video) =>
    v.status === 'processing'
      ? t('متابعة المعالجة', 'Track processing')
      : v.status === 'review'
        ? t('فتح مراجعة المدرب', 'Open coach review')
        : v.status === 'published'
          ? t('عرض النشر', 'View publication')
          : v.status === 'ready'
            ? t('النشر', 'Publish')
            : t('بناء الملخص', 'Build highlight')

  const railFor = (v: Video): RailStage[] => {
    const at = stageIndex(v.status)
    const st = (i: number): RailStage['state'] => (v.status === 'published' || i < at ? 'done' : i === at ? 'current' : 'upcoming')
    return [
      { id: 'up', label: t('رُفعت المباراة', 'Match uploaded'), caption: d(v.date), state: 'done' },
      { id: 'ai', label: t('الذكاء الاصطناعي يلتقط', 'AI finds moments'), caption: v.status === 'processing' ? `${n(v.progress)}%` : t('اكتمل', 'Done'), state: st(0) },
      { id: 'coach', label: t('المدرب يعتمد', 'Coach approves'), caption: t('مراجعة بشرية إلزامية', 'Human review required'), state: st(1) },
      { id: 'edit', label: t('بناء الملخص', 'Build the highlight'), caption: v.status === 'ready' ? t('جاهز', 'Ready') : t('ترتيب اللقطات', 'Order the clips'), state: st(2) },
      { id: 'pub', label: t('على المسرح', 'On stage'), caption: v.status === 'published' ? t('منشور', 'Published') : t('بعد موافقة الأسر', 'With family consent'), state: st(3) },
    ]
  }

  const columns: { id: string; title: string; owner: string; icon: LucideIcon; statuses: Video['status'][]; tone: string }[] = [
    { id: 'processing', title: t('الذكاء الاصطناعي', 'AI analysis'), owner: t('آلي — لا يحتاجك', 'Automatic — no action'), icon: Cpu, statuses: ['processing'], tone: 'bg-cyan' },
    { id: 'review', title: t('مراجعة المدرب', 'Coach review'), owner: t('بيد المدرب', 'With the coach'), icon: Scissors, statuses: ['review'], tone: 'bg-gold' },
    { id: 'edit', title: t('التحرير والنشر', 'Edit & publish'), owner: t('بيدك', 'Your move'), icon: Wand2, statuses: ['editing', 'ready'], tone: 'bg-emerald' },
    { id: 'published', title: t('على المسرح', 'On stage'), owner: t('منشور على ملفات اللاعبين', 'Live on player profiles'), icon: Send, statuses: ['published'], tone: 'bg-line-strong' },
  ]

  const tabFilter: Record<TabId, Video['status'][]> = {
    all: ['processing', 'review', 'editing', 'ready', 'published'],
    processing: ['processing'],
    review: ['review'],
    ready: ['editing', 'ready'],
    published: ['published'],
  }
  const listed = videos.filter((v) => tabFilter[tab].includes(v.status)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const queue = matchdayFor(state, 't-u15').filter((m) => m.kind === 'match' || m.kind === 'training' || m.kind === 'evaluation')
  const aiPct = org && org.aiMinutesQuota ? Math.round((org.aiMinutesUsed / org.aiMinutesQuota) * 100) : 0
  const aiLeft = org ? org.aiMinutesQuota - org.aiMinutesUsed : 0

  const emptyStudio = { icon: Clapperboard, title: t('الاستوديو ينتظر أول مباراة', 'The studio is waiting for its first match'), body: t('أضف مباراة وسيلتقط الذكاء الاصطناعي اللحظات، ثم يعتمدها المدرب قبل أي نشر.', 'Add a match and the AI will find the moments; the coach approves them before anything is published.'), action: <LinkButton to="/media/upload" icon={Upload}>{t('أضف مباراة', 'Add a match')}</LinkButton> }

  const heroTitle = isLibrary ? t('مكتبة اللحظات', 'Moments library') : isPublished ? t('على المسرح', 'On stage') : t('كل مباراة تحمل لحظة تستحق المسرح', 'Every match holds a moment worth the stage')

  return (
    <StageGate requiredRoles={['media_manager', 'academy_owner']}>
      <div className="space-y-6">
        <SpotlightHero
          status={status}
          compact={isLibrary || isPublished}
          eyebrow={t(`استوديو اللحظات · ${academy?.short.ar ?? ''}`, `Moments studio · ${academy?.short.en ?? ''}`)}
          title={heroTitle}
          subtitle={t('ارفع المباراة، دع الذكاء الاصطناعي يقترح، والمدرب يعتمد — ثم تصنع أنت القصة.', 'Upload the match, let the AI suggest, the coach approves — then you craft the story.')}
          objective={
            !isLibrary && !isPublished
              ? focus
                ? { label: t('خطوتك التالية', 'Your next step'), title: `${tl(OWNER[focus.status].label)} — ${tl(focus.highlightTitle ?? focus.title)}`, cta: <button type="button" onClick={() => open(focus)} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--role-a)] px-3 text-[13px] font-extrabold text-navy">{nextLabel(focus)} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden /></button> }
                : { label: t('خطوتك التالية', 'Your next step'), title: t('أضف مباراة الأسبوع لتبدأ قصة جديدة', 'Add this week’s match to start a new story') }
              : undefined
          }
          stats={[
            { label: t('في المسار', 'In the pipeline'), value: n(inFlight.length), hint: t('مباريات لم تُنشر بعد', 'matches not yet published') },
            { label: t('بيد المدرب', 'With the coach'), value: n(count(['review'])), hint: t('لا نشر قبل اعتماده', 'nothing ships before approval') },
            { label: t('بيدك', 'Your move'), value: n(yourMove.length), hint: t('ملخصات تنتظر صناعتك', 'highlights waiting on you') },
            { label: t('مشاهدات', 'Views'), value: n(views), hint: t('على يوتيوب (محاكاة)', 'on YouTube (simulated)') },
          ]}
          actions={
            <>
              <LinkButton to="/media/upload" icon={Upload} size="sm">{t('أضف مباراة', 'Add a match')}</LinkButton>
              {!isLibrary && <LinkButton to="/media/library" icon={Film} size="sm" variant="outline-light">{t('المكتبة', 'Library')}</LinkButton>}
            </>
          }
        />

        <SigFrame status={status} empty={emptyStudio}>
          {videos.length === 0 ? (
            <SigFrame status="empty" empty={emptyStudio}><span /></SigFrame>
          ) : (
            <div className="space-y-6">
              {!isLibrary && !isPublished && (
                <>
                  {focus && (
                    <StageSection id="focus-h" kicker={t('المباراة في الواجهة', 'Match in focus')} title={tl(focus.highlightTitle ?? focus.title)} meaning={tl(OWNER[focus.status].label)} action={<button type="button" onClick={() => open(focus)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-3 text-[13px] font-bold hover:border-line-strong">{nextLabel(focus)} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden /></button>}>
                      <JourneyRail status={status} stages={railFor(focus)} label={t('مسار المباراة من الرفع إلى النشر', 'Match path from upload to publish')} />
                    </StageSection>
                  )}

                  <StageSection id="pipe-h" kicker={t('خط الإنتاج', 'Production line')} title={t('من الملعب إلى المسرح', 'From the pitch to the stage')} meaning={t('كل عمود يقول من يملك الخطوة التالية.', 'Each column says who owns the next step.')}>
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                      {columns.map((col) => {
                        const items = videos.filter((v) => col.statuses.includes(v.status))
                        return (
                          <section key={col.id} aria-label={col.title} className="rounded-2xl border border-line/70 bg-inset p-3">
                            <h3 className="flex items-center gap-2 text-[13.5px] font-extrabold">
                              <span className={cn('size-2.5 rounded-full', col.tone)} aria-hidden />
                              <col.icon className="size-4 text-ink-2" aria-hidden />
                              {col.title}
                              <span className="ms-auto rounded-full border border-line bg-surface px-2 text-[12px] num">{n(items.length)}</span>
                            </h3>
                            <p className="mb-3 mt-0.5 text-[11.5px] text-ink-3">{col.owner}</p>
                            {items.length === 0 ? (
                              <p className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-[12.5px] text-ink-2">{t('لا شيء هنا الآن', 'Nothing here right now')}</p>
                            ) : (
                              <ul className="space-y-2">
                                {items.map((v) => (
                                  <li key={v.id}>
                                    <button type="button" onClick={() => open(v)} className="flex w-full items-center gap-3 rounded-xl border border-line bg-surface p-2 text-start hover:border-line-strong">
                                      <VideoThumb video={v} className="w-24 shrink-0 [&_span.grid]:scale-75" />
                                      <span className="min-w-0">
                                        <span className="line-clamp-2 text-[13px] font-bold leading-snug">{tl(v.highlightTitle ?? v.title)}</span>
                                        <span className="mt-1 flex items-center gap-1 text-[12px] font-bold text-cyan-ink">{nextLabel(v)} <ArrowRight className="size-3.5 rtl:-scale-x-100" aria-hidden /></span>
                                        {v.status === 'processing' && <span className="block text-[11.5px] text-ink-2 num">{n(v.progress)}%</span>}
                                      </span>
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </section>
                        )
                      })}
                    </div>
                  </StageSection>

                  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                    <StageSection id="queue-h" kicker={t('جدول التصوير', 'Filming schedule')} title={t('مباريات وحصص قادمة للتصوير', 'Upcoming matches & sessions to film')} meaning={t('كل مباراة تُصوَّر هي فرصة للحظة جديدة على شريط لاعب.', 'Every filmed match is a chance for a new moment on a player’s reel.')}>
                      <MatchdayTimeline items={queue} status={status} variant="strip" />
                    </StageSection>
                    <div className="space-y-3">
                      {org && (
                        <MeaningStat
                          icon={Cpu}
                          tone={aiPct > 85 ? 'warn' : 'cyan'}
                          label={t('دقائق الذكاء الاصطناعي هذا الشهر', 'AI minutes this month')}
                          value={`${n(aiPct)}%`}
                          meaning={t(`متبقٍ ${n(aiLeft)} دقيقة — تكفي نحو ${n(Math.floor(aiLeft / 90))} مباراة كاملة.`, `${n(aiLeft)} minutes left — about ${n(Math.floor(aiLeft / 90))} full matches.`)}
                        />
                      )}
                      <MeaningStat icon={Send} tone="emerald" label={t('ملخصات على المسرح', 'Highlights on stage')} value={n(count(['published']))} meaning={t('مرفقة بملفات لاعبين بموافقة أسرهم', 'attached to profiles with family consent')} />
                      <MeaningStat icon={Users} tone="gold" label={t('لاعبون ظهروا في الملخصات', 'Players featured')} value={n(new Set(videos.flatMap((v) => v.attachedPlayerIds)).size)} meaning={t('كل لاعب منهم أقرب خطوة إلى الاكتشاف', 'each one a step closer to discovery')} />
                    </div>
                  </div>
                </>
              )}

              <StageSection id="lib-h" kicker={t('المكتبة', 'Library')} title={isPublished ? t('الملخصات المنشورة', 'Published highlights') : t('كل المباريات واللحظات', 'All matches & moments')}>
                <Tabs
                  label={t('تصفية المكتبة', 'Filter library')}
                  value={tab}
                  onChange={setTab}
                  tabs={[
                    { id: 'all', label: t('الكل', 'All'), count: videos.length },
                    { id: 'processing', label: t('معالجة', 'Processing'), count: count(['processing']) },
                    { id: 'review', label: t('مراجعة', 'Review'), count: count(['review']) },
                    { id: 'ready', label: t('تحرير', 'Editing'), count: count(['editing', 'ready']) },
                    { id: 'published', label: t('منشور', 'Published'), count: count(['published']) },
                  ]}
                />
                {listed.length === 0 ? (
                  <div className="mt-4">
                    <SigFrame status="empty" empty={{ icon: Film, title: t('لا شيء في هذا التصنيف بعد', 'Nothing in this view yet'), body: t('تظهر المباريات هنا مع تقدّمها في خط الإنتاج.', 'Matches appear here as they move through the production line.'), action: <LinkButton to="/media/upload" size="sm" icon={Upload}>{t('أضف مباراة', 'Add a match')}</LinkButton> }}><span /></SigFrame>
                  </div>
                ) : (
                  <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {listed.map((v) => {
                      const owner = OWNER[v.status]
                      return (
                        <li key={v.id}>
                          <article className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface p-1.5 transition-colors hover:border-line-strong">
                            <button type="button" onClick={() => open(v)} className="block w-full rounded-xl text-start" aria-label={`${tl(v.highlightTitle ?? v.title)} — ${nextLabel(v)}`}>
                              <VideoThumb video={v} />
                              <div className="p-3">
                                <h3 className="line-clamp-2 text-[14px] font-extrabold leading-snug">{tl(v.highlightTitle ?? v.title)}</h3>
                                <div className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2">
                                  <VideoStatusBadge status={v.status} />
                                  <Badge>{v.kind === 'match' ? t('مباراة', 'Match') : t('تدريب', 'Training')}</Badge>
                                  <span>{d(v.date)}</span>
                                  {v.views !== undefined && <span className="num">{n(v.views)} {t('مشاهدة', 'views')}</span>}
                                </div>
                                <p className={cn('mt-2 flex items-center gap-1.5 text-[12.5px] font-bold', owner.cls)}><owner.icon className="size-3.5" aria-hidden />{tl(owner.label)}</p>
                              </div>
                            </button>
                          </article>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </StageSection>
            </div>
          )}
        </SigFrame>
      </div>
    </StageGate>
  )
}
