import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Clapperboard, Cpu, Eye, Film, Loader2, Scissors, Send, Upload, Wand2 } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { useSwitchRole } from '../../components/layout/prototype'
import { Badge, Card, CardHeader, LinkButton, Tabs, cn } from '../../components/ui/primitives'
import { EmptyState, ScreenState } from '../../components/ui/feedback'
import { ProgressCard, StatCard } from '../../components/ui/data'
import { VideoStatusBadge, VideoThumb } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import type { Video } from '../../lib/types'

type TabId = 'all' | 'processing' | 'review' | 'ready' | 'published'

export default function MediaDashboardPage() {
  const { state } = useStore()
  const { t, tl, n, d, lang } = useI18n()
  const arrow = lang === 'ar' ? '←' : '→'
  const loc = useLocation()
  const navigate = useNavigate()
  const switchRole = useSwitchRole()
  const academyId = sel.currentAcademyId(state)
  const academy = sel.academy(state, academyId)
  const org = state.organizations.find((o) => o.id === academyId)
  const videos = state.videos.filter((v) => v.academyId === academyId)
  const initialTab: TabId = loc.pathname.endsWith('/published') ? 'published' : 'all'
  const [tab, setTab] = useState<TabId>(initialTab)
  const showPipeline = !loc.pathname.endsWith('/library') && !loc.pathname.endsWith('/published')

  const count = (st: Video['status'][]) => videos.filter((v) => st.includes(v.status)).length
  const views = videos.reduce((s, v) => s + (v.views ?? 0), 0)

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
          : t('بناء الملخص', 'Build highlight')

  const columns: { id: string; title: string; icon: typeof Film; statuses: Video['status'][]; tone: string }[] = [
    { id: 'processing', title: t('قيد المعالجة', 'Processing'), icon: Cpu, statuses: ['processing'], tone: 'bg-cyan' },
    { id: 'review', title: t('مراجعة المدرب', 'Coach review'), icon: Scissors, statuses: ['review'], tone: 'bg-gold' },
    { id: 'edit', title: t('التحرير والتجهيز', 'Edit & prepare'), icon: Wand2, statuses: ['editing', 'ready'], tone: 'bg-emerald' },
    { id: 'published', title: t('منشور', 'Published'), icon: Send, statuses: ['published'], tone: 'bg-navy' },
  ]

  const tabFilter: Record<TabId, Video['status'][]> = {
    all: ['processing', 'review', 'editing', 'ready', 'published'],
    processing: ['processing'],
    review: ['review'],
    ready: ['editing', 'ready'],
    published: ['published'],
  }
  const listed = videos.filter((v) => tabFilter[tab].includes(v.status)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return (
    <>
      <PageHeader
        title={t('استوديو الفيديو بالذكاء الاصطناعي', 'AI Video Studio')}
        subtitle={t(`${tl(academy?.name)} — ارفع المباريات، دع الذكاء الاصطناعي يقترح اللقطات، واعتمدها بشريًا قبل النشر.`, `${tl(academy?.name)} — upload matches, let AI suggest moments, and approve them by a human before publishing.`)}
        crumbs={[{ label: t('المحتوى', 'Media'), to: '/media' }, { label: t('الاستوديو', 'Studio') }]}
        actions={<LinkButton to="/media/upload" icon={Upload}>{t('رفع فيديو', 'Upload video')}</LinkButton>}
      />
      <ScreenState
        requiredRoles={['media_manager', 'academy_owner']}
        empty={<EmptyState icon={Clapperboard} title={t('لا توجد فيديوهات بعد', 'No videos yet')} body={t('ارفع أول مباراة لتبدأ رحلة الملخصات.', 'Upload your first match to start building highlights.')} action={<LinkButton to="/media/upload" icon={Upload}>{t('رفع فيديو', 'Upload video')}</LinkButton>} />}
      >
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <StatCard label={t('إجمالي الفيديوهات', 'Total videos')} value={n(videos.length)} icon={Film} tone="navy" />
          <StatCard label={t('قيد المعالجة', 'Processing')} value={n(count(['processing']))} icon={Loader2} tone="cyan" />
          <StatCard label={t('بانتظار المراجعة', 'Awaiting review')} value={n(count(['review']))} icon={Scissors} tone="gold" />
          <StatCard label={t('منشور', 'Published')} value={n(count(['published']))} icon={Send} tone="emerald" />
          <StatCard label={t('إجمالي المشاهدات', 'Total views')} value={n(views)} icon={Eye} tone="cyan" delta={12} />
        </div>

        {org && (
          <div className="mt-4">
            <ProgressCard
              title={t('دقائق المعالجة بالذكاء الاصطناعي هذا الشهر', 'AI processing minutes this month')}
              value={org.aiMinutesUsed}
              max={org.aiMinutesQuota}
              tone={org.aiMinutesUsed / org.aiMinutesQuota > 0.85 ? 'warn' : 'cyan'}
              caption={t('تُحتسب الدقائق على مدة الفيديو الأصلي. الأرقام تجريبية.', 'Minutes are counted on source video length. Figures are simulated.')}
            />
          </div>
        )}

        {showPipeline && (
          <Card className="mt-6">
            <CardHeader title={t('مسار الإنتاج', 'Production pipeline')} subtitle={t('رفع ← ذكاء اصطناعي ← مراجعة المدرب ← تحرير ← نشر', 'Upload → AI → coach review → edit → publish')} icon={Clapperboard} />
            <div className="grid gap-3 px-5 pb-5 md:grid-cols-2 xl:grid-cols-4">
              {columns.map((col) => {
                const items = videos.filter((v) => col.statuses.includes(v.status))
                return (
                  <section key={col.id} aria-label={col.title} className="rounded-2xl bg-canvas p-3 border border-line/70">
                    <h3 className="mb-3 flex items-center gap-2 text-[13.5px] font-extrabold">
                      <span className={cn('size-2.5 rounded-full', col.tone)} aria-hidden />
                      <col.icon className="size-4 text-ink-2" aria-hidden />
                      {col.title}
                      <span className="ms-auto rounded-full bg-surface px-2 text-[12px] num border border-line">{items.length}</span>
                    </h3>
                    {items.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-[12.5px] text-ink-2">{t('لا يوجد عناصر', 'Nothing here')}</p>
                    ) : (
                      <ul className="space-y-2">
                        {items.map((v) => (
                          <li key={v.id}>
                            <button type="button" onClick={() => open(v)} className="flex w-full items-center gap-3 rounded-xl bg-surface p-2 text-start border border-line hover:border-line-strong hover:shadow-sm">
                              <VideoThumb video={v} className="w-24 shrink-0 [&_span.grid]:scale-75" />
                              <span className="min-w-0">
                                <span className="line-clamp-2 text-[13px] font-bold leading-snug">{tl(v.highlightTitle ?? v.title)}</span>
                                <span className="mt-1 block text-[12px] font-bold text-cyan-ink">{nextLabel(v)} {arrow}</span>
                                {v.status === 'processing' && <span className="block text-[11.5px] text-ink-2 num">{v.progress}%</span>}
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
          </Card>
        )}

        <Card className="mt-6">
          <CardHeader title={t('مكتبة الفيديو', 'Video library')} icon={Film} />
          <div className="px-5">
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
          </div>
          {listed.length === 0 ? (
            <EmptyState compact icon={Film} title={t('لا توجد فيديوهات في هذا التصنيف', 'No videos in this view')} action={<LinkButton to="/media/upload" size="sm" icon={Upload}>{t('رفع فيديو', 'Upload video')}</LinkButton>} />
          ) : (
            <ul className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
              {listed.map((v) => (
                <li key={v.id}>
                  <Card as="article" className="overflow-hidden p-1.5">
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
                        <span className="mt-2 block text-[12.5px] font-bold text-cyan-ink">{nextLabel(v)} {arrow}</span>
                      </div>
                    </button>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </ScreenState>
    </>
  )
}
