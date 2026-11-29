import { Link } from 'react-router'
import { Activity, CalendarDays, CheckCircle2, Circle, Clapperboard, Inbox, MailCheck, ShieldCheck, UserPlus, Users, UserRound, ArrowRight } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Badge, Card, CardHeader, LinkButton, ProgressBar, cn } from '../../components/ui/primitives'
import { EmptyState, ScreenState } from '../../components/ui/feedback'
import { StatCard, Timeline } from '../../components/ui/data'
import { ContactStatusBadge, VideoCard } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { JOURNEY_PLAYER_ID, sel, useStore } from '../../lib/store'

const SEED_TEAMS = ['t-u13', 't-u15', 't-u17', 't-sahel-u17', 't-suqoor-u17']
const SEED_VIDEOS = ['v-final', 'v-train', 'v-friendly', 'v-sahel', 'v-suqoor']

export default function AcademyDashboardPage() {
  const { state } = useStore()
  const { t, tl, n, d } = useI18n()
  const acadId = sel.currentAcademyId(state)
  const academy = sel.academy(state, acadId)
  const players = state.players.filter((p) => p.academyId === acadId)
  const teams = state.teams.filter((x) => x.academyId === acadId)
  const pending = state.consentRequests.filter((r) => r.academyId === acadId && r.status === 'pending')
  const videos = state.videos.filter((v) => v.academyId === acadId)
  const published = videos.filter((v) => v.status === 'published')
  const requests = state.contactRequests.filter((r) => players.some((p) => p.id === r.playerId))
  const openRequests = requests.filter((r) => r.status === 'pending_academy')
  const consented = players.filter((p) => p.consent.profile).length
  const salman = sel.player(state, JOURNEY_PLAYER_ID)
  const newVideos = state.videos.filter((v) => !SEED_VIDEOS.includes(v.id))

  const steps = [
    { label: t('إكمال ملف الأكاديمية', 'Complete academy profile'), done: state.onboardingDone, to: '/onboarding/academy' },
    { label: t('إنشاء فريق جديد', 'Create a new team'), done: state.teams.some((x) => !SEED_TEAMS.includes(x.id)), to: '/academy/teams' },
    { label: t('دعوة سلمان العتيبي وولي أمره', 'Invite Salman Al-Otaibi and his guardian'), done: !!salman && salman.status !== 'draft', to: '/academy/invitations' },
    { label: t('موافقة ولي الأمر', 'Guardian consent granted'), done: !!salman?.consent.profile, to: '/academy/invitations' },
    { label: t('رفع فيديو مباراة', 'Upload a match video'), done: newVideos.length > 0, to: '/media/upload' },
    { label: t('مراجعة المدرب للمقاطع', 'Coach clip review'), done: newVideos.some((v) => !['processing', 'review'].includes(v.status)), to: '/coach/clips' },
    { label: t('نشر الملخص على ملف اللاعب', 'Publish highlight to the player profile'), done: (salman?.videoIds.length ?? 0) > 0, to: '/media/publish' },
    { label: t('مراجعة طلبات التواصل', 'Review scout contact requests'), done: openRequests.length === 0, to: '/academy/requests' },
  ]
  const doneCount = steps.filter((s) => s.done).length
  const nextStep = steps.find((s) => !s.done)

  const audit = state.audit.filter((a) => ['academy_owner', 'ops_manager', 'guardian', 'scout', 'coach', 'media_manager'].includes(a.role)).slice(0, 6)
  const cup = state.tournaments.find((x) => x.id === 'tr-cup')
  const cupTeamIds = cup?.teams.filter((x) => x.academyId === acadId).map((x) => x.id) ?? []
  const fixtures = (cup?.fixtures ?? []).filter((f) => cupTeamIds.includes(f.home) || cupTeamIds.includes(f.away)).slice(0, 3)
  const teamName = (id: string) => tl(cup?.teams.find((x) => x.id === id)?.name)

  return (
    <>
      <PageHeader
        title={t('لوحة الأكاديمية', 'Academy dashboard')}
        subtitle={academy ? `${tl(academy.name)} · ${tl(academy.city)}` : undefined}
        crumbs={[{ label: t('الأكاديمية', 'Academy') }]}
        actions={
          <>
            <LinkButton to="/academy/invitations" icon={UserPlus}>{t('دعوة لاعب', 'Invite player')}</LinkButton>
            <LinkButton to="/academy/teams" variant="secondary" icon={Users}>{t('الفرق', 'Teams')}</LinkButton>
          </>
        }
      />
      <ScreenState requiredRoles={['academy_owner', 'ops_manager']} empty={<EmptyState icon={Users} title={t('لا يوجد لاعبون بعد', 'No players yet')} body={t('ابدأ بإنشاء فريق ودعوة أول لاعب.', 'Start by creating a team and inviting your first player.')} action={<LinkButton to="/academy/invitations">{t('دعوة لاعب', 'Invite player')}</LinkButton>} />}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <StatCard label={t('اللاعبون', 'Players')} value={n(players.length)} icon={UserRound} delta={6} hint={t('هذا الشهر', 'this month')} />
          <StatCard label={t('الفرق النشطة', 'Active teams')} value={n(teams.length)} icon={Users} tone="cyan" />
          <StatCard label={t('موافقات معلقة', 'Pending consents')} value={n(pending.length)} icon={ShieldCheck} tone="gold" />
          <StatCard label={t('ملخصات منشورة', 'Published highlights')} value={n(published.length)} icon={Clapperboard} tone="navy" hint={`${n(videos.length)} ${t('فيديو', 'videos')}`} />
          <StatCard label={t('طلبات الكشافين', 'Scout requests')} value={n(openRequests.length)} icon={Inbox} tone="gold" hint={t('بانتظار قرارك', 'awaiting you')} />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader
              icon={Activity}
              title={t('رحلة العرض الأساسية', 'Primary demo journey')}
              subtitle={t(`أُنجز ${doneCount} من ${steps.length} خطوات`, `${doneCount} of ${steps.length} steps done`)}
              action={nextStep && <LinkButton size="sm" to={nextStep.to} iconEnd={ArrowRight}>{t('الخطوة التالية', 'Next step')}</LinkButton>}
            />
            <div className="px-5 pb-5">
              <ProgressBar value={doneCount} max={steps.length} label={t('تقدم الرحلة', 'Journey progress')} />
              <ol className="mt-4 grid gap-2 sm:grid-cols-2">
                {steps.map((s, i) => (
                  <li key={s.label}>
                    <Link to={s.to} className={cn('flex items-center gap-3 rounded-xl border px-3 py-2.5 text-[14px] transition-colors hover:border-navy/30', s.done ? 'border-emerald/40 bg-emerald-soft/50' : 'border-line')}>
                      {s.done ? <CheckCircle2 className="size-5 shrink-0 text-emerald-ink" aria-hidden /> : <Circle className="size-5 shrink-0 text-ink-2" aria-hidden />}
                      <span className="text-[12px] font-bold text-ink-2 num">{i + 1}</span>
                      <span className={cn('font-semibold', s.done && 'text-ink-2 line-through decoration-emerald/60')}>{s.label}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </Card>

          <Card>
            <CardHeader icon={MailCheck} title={t('حالة الموافقات', 'Consent status')} action={<LinkButton size="sm" variant="ghost" to="/academy/invitations">{t('المتتبع', 'Tracker')}</LinkButton>} />
            <div className="space-y-4 px-5 pb-5">
              {[
                { label: t('موافقة الملف', 'Profile consent'), v: consented, tone: 'emerald' as const },
                { label: t('موافقة النشر', 'Publishing consent'), v: players.filter((p) => p.consent.publishing).length, tone: 'cyan' as const },
                { label: t('الظهور للكشافين', 'Scout visibility'), v: players.filter((p) => p.consent.scoutVisibility).length, tone: 'gold' as const },
              ].map((row) => (
                <div key={row.label}>
                  <div className="flex justify-between text-[13px]">
                    <span className="font-semibold">{row.label}</span>
                    <span className="font-bold num">{n(row.v)} / {n(players.length)}</span>
                  </div>
                  <ProgressBar value={row.v} max={Math.max(players.length, 1)} tone={row.tone} className="mt-1.5" label={row.label} />
                </div>
              ))}
              {pending.length > 0 && (
                <p className="rounded-xl bg-warning-soft px-3 py-2 text-[13px] text-warning-ink">
                  {t(`${pending.length} طلبات موافقة بانتظار أولياء الأمور`, `${pending.length} consent requests awaiting guardians`)}
                </p>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader icon={Inbox} title={t('طلبات التواصل', 'Contact requests')} action={<LinkButton size="sm" variant="ghost" to="/academy/requests">{t('الكل', 'All')}</LinkButton>} />
            <ul className="divide-y divide-line px-5 pb-3">
              {requests.slice(0, 4).map((r) => {
                const p = sel.player(state, r.playerId)
                return (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-bold">{tl(p?.name)}</p>
                      <p className="truncate text-[12.5px] text-ink-2">{tl(r.club)} · {d(r.createdAt)}</p>
                    </div>
                    <ContactStatusBadge status={r.status} />
                  </li>
                )
              })}
              {requests.length === 0 && <li className="py-6 text-center text-[13px] text-ink-2">{t('لا توجد طلبات', 'No requests')}</li>}
            </ul>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader icon={Activity} title={t('آخر النشاطات', 'Recent activity')} subtitle={t('من سجل التدقيق', 'From the audit log')} />
            <div className="px-5 pb-5">
              <Timeline
                items={audit.map((a) => ({
                  id: a.id,
                  title: <>{tl(a.actor)} — {tl(a.action)} <span className="text-ink-2">· {tl(a.target)}</span></>,
                  meta: d(a.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
                  tone: a.category === 'consent' ? 'ok' : a.category === 'contact' ? 'warn' : 'info',
                }))}
              />
            </div>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader icon={Clapperboard} title={t('أحدث الفيديوهات', 'Latest videos')} action={<LinkButton size="sm" variant="ghost" to="/media">{t('الاستوديو', 'Studio')}</LinkButton>} />
            <div className="grid gap-3 px-5 pb-5 sm:grid-cols-3">
              {videos.slice(0, 3).map((v) => (
                <VideoCard key={v.id} video={v} to={v.status === 'review' ? `/coach/clips/${v.id}` : v.status === 'published' ? '/media/published' : `/media/editor/${v.id}`} />
              ))}
              {videos.length === 0 && <p className="text-[13px] text-ink-2">{t('لا توجد فيديوهات', 'No videos yet')}</p>}
            </div>
          </Card>

          <Card>
            <CardHeader icon={CalendarDays} title={t('القادم', 'Coming up')} />
            <ul className="space-y-3 px-5 pb-5">
              {fixtures.map((f) => (
                <li key={f.id} className="rounded-xl border border-line p-3">
                  <Badge tone="gold">{tl(cup?.name)}</Badge>
                  <p className="mt-1.5 text-[14px] font-bold">{teamName(f.home)} × {teamName(f.away)}</p>
                  <p className="text-[12.5px] text-ink-2">{tl(f.round)} · {d(f.date)} · <span className="num">{f.time}</span></p>
                </li>
              ))}
              {teams.slice(0, 3).map((tm) => (
                <li key={tm.id} className="rounded-xl bg-canvas p-3">
                  <p className="text-[14px] font-bold">{t('تدريب', 'Training')} — {tl(tm.name)}</p>
                  <p className="text-[12.5px] text-ink-2">{tl(tm.trainingDays)} · {tl(tm.coachName)}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </ScreenState>
    </>
  )
}
