import { Bell, CalendarDays, ExternalLink, Goal, MessageSquareQuote, PlaySquare, ShieldCheck, Star, Timer, UserCircle } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Badge, Card, CardHeader, LinkButton, ProgressBar } from '../../components/ui/primitives'
import { Callout, EmptyState, ScreenState } from '../../components/ui/feedback'
import { StatCard } from '../../components/ui/data'
import { ConsentBadges, NotificationItem, PlayerStatusBadge, VideoCard, VisibilityBadge } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { POSITION_LABEL } from '../../lib/seed'
import { JOURNEY_PLAYER_ID, sel, useStore } from '../../lib/store'

export default function PlayerDashboardPage() {
  const { state, actions } = useStore()
  const { t, tl, n, d } = useI18n()
  const player = sel.player(state, JOURNEY_PLAYER_ID)
  if (!player) return <EmptyState title={t('الملف غير موجود', 'Profile not found')} />
  const academy = sel.academy(state, player.academyId)
  const team = sel.team(state, player.teamId)
  const videos = player.videoIds.map((id) => sel.video(state, id)).filter((v): v is NonNullable<typeof v> => !!v)
  const notes = state.coachNotes.filter((c) => c.playerId === player.id)
  const notifications = sel.myNotifications(state).slice(0, 4)
  const checks = [
    { ok: !!player.bio.ar, label: t('نبذة رياضية', 'Sports bio') },
    { ok: player.heightCm > 0 && player.weightKg > 0, label: t('القياسات البدنية', 'Physical measurements') },
    { ok: player.tags.length > 0, label: t('المهارات المميزة', 'Key strengths') },
    { ok: player.consent.profile, label: t('موافقة ولي الأمر', 'Guardian consent') },
    { ok: videos.length > 0, label: t('ملخص فيديو منشور', 'Published highlight') },
  ]
  const completeness = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100)
  const fixtures = state.tournaments
    .flatMap((tr) => tr.fixtures.filter((f) => (f.home === 'tt-1' || f.away === 'tt-1') && !f.score).map((f) => ({ ...f, tr, opp: tr.teams.find((x) => x.id === (f.home === 'tt-1' ? f.away : f.home)) })))
    .slice(0, 3)

  return (
    <>
      <PageHeader
        title={t(`أهلًا ${player.name.ar.split(' ')[0]} 👋`, `Welcome, ${player.name.en.split(' ')[0]} 👋`)}
        subtitle={`${tl(POSITION_LABEL[player.position])} · ${tl(team?.name)} · ${tl(academy?.name)}`}
        actions={<LinkButton to={`/p/${player.id}`} variant="secondary" icon={ExternalLink}>{t('ملفي العام', 'My public profile')}</LinkButton>}
      />
      <ScreenState requiredRoles={['player']}>
        {player.status !== 'active' && (
          <div className="mb-6">
            <Callout tone="warn" title={t('ملفك بانتظار موافقة ولي الأمر', 'Your profile is waiting for guardian consent')}>
              {t('سيصبح ملفك مرئيًا وتُنشر مقاطعك بعد أن يمنح ولي أمرك الموافقة عبر الأكاديمية.', 'Your profile becomes visible and your clips can be published after your guardian grants consent through the academy.')}
            </Callout>
          </div>
        )}
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6 min-w-0">
            <Card className="overflow-hidden">
              <div className="pitch-bg p-5 text-white">
                <div className="flex flex-wrap items-center gap-4">
                  <Avatar name={player.name.en} hue={player.hue} size={64} ring />
                  <div className="min-w-0">
                    <h2 className="text-[20px] font-extrabold">{tl(player.name)}</h2>
                    <p className="text-[13px] text-white/75">#{player.jersey} · <span className="num">{n(player.age)}</span> {t('سنة', 'yrs')} · {tl(player.city)}</p>
                    <div className="mt-2 flex flex-wrap gap-2"><PlayerStatusBadge status={player.status} /><VisibilityBadge v={player.visibility} /></div>
                  </div>
                </div>
              </div>
              <div className="grid gap-5 p-5 md:grid-cols-2">
                <div>
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-[14px] font-extrabold">{t('اكتمال الملف', 'Profile completeness')}</h3>
                    <span className="text-[18px] font-extrabold num">{completeness}%</span>
                  </div>
                  <ProgressBar value={completeness} className="mt-2" label={t('اكتمال الملف', 'Profile completeness')} />
                  <ul className="mt-3 space-y-1.5 text-[13px]">
                    {checks.map((c) => (
                      <li key={c.label} className={c.ok ? 'text-ink' : 'text-ink-2'}>{c.ok ? '✓' : '○'} {c.label}</li>
                    ))}
                  </ul>
                  <LinkButton to="/player/profile" size="sm" variant="secondary" icon={UserCircle} className="mt-3">{t('تحديث الملف', 'Update profile')}</LinkButton>
                </div>
                <div>
                  <h3 className="flex items-center gap-1.5 text-[14px] font-extrabold"><ShieldCheck className="size-4 text-emerald-ink" aria-hidden /> {t('الموافقات', 'Consents')}</h3>
                  <p className="mt-1 text-[12.5px] text-ink-2">{t('يديرها ولي أمرك — للعرض فقط.', 'Managed by your guardian — read only.')}</p>
                  <div className="mt-3"><ConsentBadges player={player} /></div>
                  {player.consent.updatedAt && <p className="mt-2 text-[12px] text-ink-2">{t('آخر تحديث', 'Last updated')} {d(player.consent.updatedAt)}</p>}
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatCard label={t('المباريات', 'Matches')} value={n(player.stats.matches)} icon={CalendarDays} tone="navy" />
              <StatCard label={t('الأهداف', 'Goals')} value={n(player.stats.goals)} icon={Goal} tone="emerald" />
              <StatCard label={t('الدقائق', 'Minutes')} value={n(player.stats.minutes)} icon={Timer} tone="cyan" />
              <StatCard label={t('التقييم', 'Rating')} value={player.stats.rating.toFixed(1)} icon={Star} tone="gold" />
            </div>

            <Card>
              <CardHeader title={t('أحدث الملخصات', 'Latest highlights')} icon={PlaySquare} action={<LinkButton to="/player/videos" size="sm" variant="ghost">{t('عرض الكل', 'View all')}</LinkButton>} />
              {videos.length === 0 ? (
                <EmptyState compact icon={PlaySquare} title={t('لا توجد ملخصات بعد', 'No highlights yet')} body={t('تظهر الملخصات بعد أن تنشرها أكاديميتك بموافقة ولي أمرك.', 'Highlights appear once your academy publishes them with your guardian’s consent.')} />
              ) : (
                <ul className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
                  {videos.slice(0, 2).map((v) => <li key={v.id}><VideoCard video={v} to="/player/videos" /></li>)}
                </ul>
              )}
            </Card>

            <Card>
              <CardHeader title={t('ملاحظات المدرب', 'Coach feedback')} icon={MessageSquareQuote} />
              {notes.length === 0 ? (
                <EmptyState compact title={t('لا توجد ملاحظات بعد', 'No feedback yet')} />
              ) : (
                <ul className="space-y-3 px-5 pb-5">
                  {notes.map((c) => (
                    <li key={c.id} className="rounded-xl bg-canvas p-3">
                      <p className="text-[14px]">“{c.text}”</p>
                      <p className="mt-1 text-[12px] text-ink-2">{tl(c.author)} · {d(c.date)} · {'★'.repeat(c.rating)}{'☆'.repeat(5 - c.rating)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <aside className="space-y-6">
            <Card>
              <CardHeader title={t('القادم', 'Coming up')} icon={CalendarDays} />
              <ul className="space-y-3 px-5 pb-5">
                <li className="rounded-xl border border-line p-3">
                  <p className="text-[13.5px] font-bold">{t('التدريب الأسبوعي', 'Weekly training')}</p>
                  <p className="text-[12.5px] text-ink-2">{tl(team?.trainingDays)} · {tl(sel.academy(state, player.academyId)?.short)}</p>
                </li>
                {fixtures.map((f) => (
                  <li key={f.id} className="rounded-xl border border-line p-3">
                    <p className="text-[13.5px] font-bold">{t('ضد', 'vs')} {tl(f.opp?.name)}</p>
                    <p className="text-[12.5px] text-ink-2">{tl(f.round)} · {d(f.date)} · <span className="num">{f.time}</span></p>
                    <Link to={`/t/${f.tr.id}`} className="mt-1 inline-block text-[12.5px] font-bold text-cyan-ink hover:underline">{tl(f.tr.name)}</Link>
                  </li>
                ))}
              </ul>
            </Card>
            <Card>
              <CardHeader title={t('الإشعارات', 'Notifications')} icon={Bell} action={<Badge tone="info">{notifications.filter((x) => !x.read).length}</Badge>} />
              <ul className="px-3 pb-3">
                {notifications.map((x) => <li key={x.id}><NotificationItem n={x} onOpen={() => actions.markRead(x.id)} /></li>)}
                {notifications.length === 0 && <li className="px-2 pb-3 text-[13px] text-ink-2">{t('لا توجد إشعارات.', 'No notifications.')}</li>}
              </ul>
            </Card>
          </aside>
        </div>
      </ScreenState>
    </>
  )
}
