import { Link } from 'react-router'
import { AlertTriangle, CalendarDays, FileBarChart, NotebookPen, Scissors, Star, Users } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Badge, Card, CardHeader, LinkButton } from '../../components/ui/primitives'
import { EmptyState, ScreenState } from '../../components/ui/feedback'
import { StatCard } from '../../components/ui/data'
import { VideoThumb, VideoStatusBadge } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import { coachTeamIds } from './coachScope'

export default function CoachDashboardPage() {
  const { state } = useStore()
  const { t, tl, n, d } = useI18n()
  const teamIds = coachTeamIds(state)
  const teams = state.teams.filter((x) => teamIds.includes(x.id))
  const squad = state.players.filter((p) => teamIds.includes(p.teamId))
  const review = state.videos.filter((v) => teamIds.includes(v.teamId) && v.status === 'review')
  const suggested = state.clips.filter((c) => review.some((v) => v.id === c.videoId) && c.status === 'suggested').length
  const notes = state.coachNotes.filter((c) => squad.some((p) => p.id === c.playerId)).slice(0, 4)
  const attention = squad
    .filter((p) => p.status !== 'active' || p.stats.rating < 7.3 || !p.consent.publishing)
    .slice(0, 5)

  return (
    <>
      <PageHeader
        title={t('لوحة المدرب', 'Coach dashboard')}
        subtitle={t('مرحبًا ك. ماجد — هذه أولوياتك لهذا الأسبوع.', 'Welcome, Coach Majed — here are your priorities this week.')}
        crumbs={[{ label: t('المدرب', 'Coach') }]}
        actions={
          <>
            <LinkButton to={review[0] ? `/coach/clips/${review[0].id}` : '/coach/clips'} icon={Scissors}>{t('مراجعة المقاطع', 'Review clips')}</LinkButton>
            <LinkButton to="/coach/notes" variant="secondary" icon={NotebookPen}>{t('ملاحظة جديدة', 'New note')}</LinkButton>
          </>
        }
      />
      <ScreenState requiredRoles={['coach', 'academy_owner']} empty={<EmptyState icon={Users} title={t('لم تُسند لك فرق بعد', 'No teams assigned yet')} />}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label={t('فرقي', 'My teams')} value={n(teams.length)} icon={Users} />
          <StatCard label={t('اللاعبون', 'Players')} value={n(squad.length)} icon={Users} tone="cyan" />
          <StatCard label={t('مقاطع بانتظار المراجعة', 'Clips to review')} value={n(suggested)} icon={Scissors} tone="gold" />
          <StatCard label={t('ملاحظات هذا الشهر', 'Notes this month')} value={n(notes.length)} icon={NotebookPen} tone="navy" />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader icon={Scissors} title={t('بانتظار مراجعتك', 'Awaiting your review')} subtitle={t('اقتراحات الذكاء الاصطناعي لا تُنشر دون اعتماد بشري', 'AI suggestions are never published without human approval')} />
            <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
              {review.length === 0 && <EmptyState compact icon={Scissors} title={t('لا توجد مقاطع بانتظارك', 'Nothing waiting for review')} body={t('عند رفع مباراة جديدة ستظهر هنا.', 'New matches will appear here once processed.')} />}
              {review.map((v) => (
                <Link key={v.id} to={`/coach/clips/${v.id}`} className="rounded-2xl border border-line p-2 hover:border-navy/30">
                  <VideoThumb video={v} />
                  <div className="p-2">
                    <p className="text-[14px] font-extrabold">{tl(v.title)}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2">
                      <VideoStatusBadge status={v.status} />
                      <span>{n(state.clips.filter((c) => c.videoId === v.id && c.status === 'suggested').length)} {t('مقترح', 'suggested')}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader icon={CalendarDays} title={t('الحصص القادمة', 'Upcoming sessions')} />
            <ul className="space-y-2 px-5 pb-5">
              {teams.map((tm, i) => (
                <li key={tm.id} className="rounded-xl bg-canvas p-3">
                  <p className="text-[14px] font-bold">{tl(tm.name)}</p>
                  <p className="text-[12.5px] text-ink-2">{tl(tm.trainingDays)} · <span className="num">{['17:00', '18:30', '16:30'][i % 3]}</span></p>
                  <p className="mt-1 text-[12.5px]">{[t('تركيز: الضغط العالي والتحول', 'Focus: high press & transitions'), t('تركيز: الإنهاء داخل المنطقة', 'Focus: finishing in the box'), t('تركيز: البناء من الخلف', 'Focus: build-up play')][i % 3]}</p>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader icon={AlertTriangle} title={t('لاعبون يحتاجون متابعة', 'Players needing attention')} />
            <ul className="divide-y divide-line px-5 pb-3">
              {attention.map((p) => (
                <li key={p.id}>
                  <Link to={`/coach/players/${p.id}/report`} className="flex items-center gap-3 py-3">
                    <Avatar name={p.name.en} hue={p.hue} size={36} />
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-[14px]">{tl(p.name)}</b>
                      <span className="text-[12px] text-ink-2">{tl(POSITION_LABEL[p.position])}</span>
                    </span>
                    {!p.consent.publishing ? <Badge tone="warn">{t('بدون موافقة نشر', 'No publish consent')}</Badge> : <Badge tone="neutral"><span className="num">{p.stats.rating.toFixed(1)}</span></Badge>}
                  </Link>
                </li>
              ))}
              {attention.length === 0 && <li className="py-6 text-center text-[13px] text-ink-2">{t('كل اللاعبين في وضع جيد', 'Everyone is on track')}</li>}
            </ul>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader icon={NotebookPen} title={t('أحدث الملاحظات الفنية', 'Latest technical notes')} action={<LinkButton size="sm" variant="ghost" to="/coach/notes">{t('الكل', 'All')}</LinkButton>} />
            <ul className="space-y-3 px-5 pb-5">
              {notes.map((c) => (
                <li key={c.id} className="rounded-xl border border-line p-3">
                  <div className="flex items-center justify-between gap-2">
                    <b className="text-[14px]">{tl(sel.player(state, c.playerId)?.name)}</b>
                    <span className="flex" aria-label={`${c.rating}/5`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={i < c.rating ? 'size-3.5 fill-gold text-gold' : 'size-3.5 text-line'} aria-hidden />)}</span>
                  </div>
                  <p className="mt-1 text-[13.5px]">{c.text}</p>
                  <p className="mt-1 text-[12px] text-ink-2">{d(c.date)}</p>
                </li>
              ))}
              {notes.length === 0 && <li className="text-[13px] text-ink-2">{t('لا توجد ملاحظات بعد', 'No notes yet')}</li>}
            </ul>
          </Card>

          <Card className="lg:col-span-3 p-5">
            <h2 className="text-[16px] font-extrabold">{t('إجراءات سريعة', 'Quick actions')}</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <LinkButton to="/coach/performance" variant="secondary" icon={Users}>{t('أداء الفريق', 'Team performance')}</LinkButton>
              <LinkButton to={`/coach/players/${squad[0]?.id ?? 'p-salman'}/report`} variant="secondary" icon={FileBarChart}>{t('تقرير تطور', 'Development report')}</LinkButton>
              <LinkButton to="/coach/clips" variant="secondary" icon={Scissors}>{t('كل الفيديوهات', 'All videos')}</LinkButton>
              <LinkButton to="/coach/notes" variant="secondary" icon={NotebookPen}>{t('سجل التقييمات', 'Assessment history')}</LinkButton>
            </div>
          </Card>
        </div>
      </ScreenState>
    </>
  )
}
