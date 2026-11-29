import { useNavigate, useParams } from 'react-router'
import { CalendarDays, Clapperboard, Goal, ShieldCheck, Trophy, UserPlus, Users } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Card, CardHeader, LinkButton } from '../../components/ui/primitives'
import { EmptyState, ScreenState } from '../../components/ui/feedback'
import { DataTable, StatCard } from '../../components/ui/data'
import { ConsentBadges, PlayerStatusBadge, VideoCard } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { Player } from '../../lib/types'

export default function TeamDetailPage() {
  const { teamId } = useParams()
  const { state } = useStore()
  const { t, tl, n } = useI18n()
  const navigate = useNavigate()
  const team = sel.team(state, teamId)

  if (!team) {
    return (
      <>
        <PageHeader title={t('الفريق غير موجود', 'Team not found')} crumbs={[{ label: t('الفرق', 'Teams'), to: '/academy/teams' }, { label: '—' }]} />
        <Card><EmptyState icon={Users} title={t('لم نعثر على هذا الفريق', 'We couldn’t find this team')} body={t('ربما تمت إعادة ضبط بيانات العرض.', 'The demo data may have been reset.')} action={<LinkButton to="/academy/teams">{t('العودة للفرق', 'Back to teams')}</LinkButton>} /></Card>
      </>
    )
  }

  const roster = state.players.filter((p) => p.teamId === team.id)
  const videos = state.videos.filter((v) => v.teamId === team.id)
  const goals = roster.reduce((s, p) => s + p.stats.goals, 0)
  const consented = roster.filter((p) => p.consent.profile).length
  const branch = state.branches.find((b) => b.id === team.branchId)
  const days = tl(team.trainingDays).split(/[،,]\s*/)

  return (
    <>
      <PageHeader
        title={tl(team.name)}
        subtitle={`${team.ageGroup} · ${tl(team.coachName)} · ${tl(branch?.name)} · ${t('الموسم', 'Season')} ${team.season}`}
        crumbs={[{ label: t('الأكاديمية', 'Academy'), to: '/academy' }, { label: t('الفرق', 'Teams'), to: '/academy/teams' }, { label: tl(team.name) }]}
        actions={
          <>
            <LinkButton to={`/academy/invitations?team=${team.id}`} icon={UserPlus}>{t('إضافة / دعوة لاعب', 'Add / invite player')}</LinkButton>
            <LinkButton to="/coach/performance" variant="secondary">{t('أداء الفريق', 'Team performance')}</LinkButton>
          </>
        }
      />
      <ScreenState requiredRoles={['academy_owner', 'ops_manager']} empty={<EmptyState icon={Users} title={t('لا يوجد لاعبون في الفريق', 'No players in this team')} action={<LinkButton to={`/academy/invitations?team=${team.id}`}>{t('دعوة لاعب', 'Invite player')}</LinkButton>} />}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label={t('اللاعبون', 'Players')} value={n(roster.length)} icon={Users} />
          <StatCard label={t('السجل', 'Record')} value={<span>{team.record.w}-{team.record.d}-{team.record.l}</span>} icon={Trophy} tone="gold" hint={t('ف-ت-خ', 'W-D-L')} />
          <StatCard label={t('أهداف اللاعبين', 'Player goals')} value={n(goals)} icon={Goal} tone="cyan" />
          <StatCard label={t('موافقات مكتملة', 'Consents complete')} value={`${n(consented)}/${n(roster.length)}`} icon={ShieldCheck} tone="navy" />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader icon={Users} title={t('قائمة اللاعبين', 'Roster')} subtitle={t('اضغط على لاعب لعرض ملفه الداخلي', 'Select a player to open the internal profile')} />
            {roster.length === 0 ? (
              <EmptyState compact icon={UserPlus} title={t('لا يوجد لاعبون بعد', 'No players yet')} action={<LinkButton size="sm" to={`/academy/invitations?team=${team.id}`}>{t('دعوة لاعب', 'Invite player')}</LinkButton>} />
            ) : (
              <DataTable<Player>
                caption={t('قائمة لاعبي الفريق', 'Team roster')}
                rows={roster}
                rowKey={(r) => r.id}
                onRowClick={(r) => navigate(`/academy/players/${r.id}`)}
                mobileTitle={(r) => (
                  <div className="flex items-center gap-2">
                    <Avatar name={r.name.en} hue={r.hue} size={36} />
                    <b>{tl(r.name)}</b>
                  </div>
                )}
                columns={[
                  { key: 'name', header: t('اللاعب', 'Player'), mobileHidden: true, render: (r) => <span className="flex items-center gap-2"><Avatar name={r.name.en} hue={r.hue} size={32} /><b>{tl(r.name)}</b></span> },
                  { key: 'no', header: '#', render: (r) => <span className="num">{r.jersey}</span> },
                  { key: 'pos', header: t('المركز', 'Position'), render: (r) => tl(POSITION_LABEL[r.position]) },
                  { key: 'age', header: t('العمر', 'Age'), render: (r) => <span className="num">{r.age}</span> },
                  { key: 'status', header: t('الحالة', 'Status'), render: (r) => <PlayerStatusBadge status={r.status} /> },
                  { key: 'consent', header: t('الموافقات', 'Consent'), render: (r) => <ConsentBadges player={r} /> },
                ]}
              />
            )}
          </Card>

          <Card>
            <CardHeader icon={CalendarDays} title={t('جدول التدريب', 'Training schedule')} />
            <ul className="space-y-2 px-5 pb-5">
              {days.map((day, i) => (
                <li key={day} className="flex items-center justify-between rounded-xl bg-canvas px-3 py-2.5 text-[14px]">
                  <b>{day}</b>
                  <span className="text-ink-2 num">{['16:30', '17:00', '18:00'][i % 3]} – {['18:30', '19:00', '20:00'][i % 3]}</span>
                </li>
              ))}
              <li className="text-[12.5px] text-ink-2">{tl(branch?.name)} · {tl(branch?.district)}</li>
            </ul>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader icon={Clapperboard} title={t('فيديوهات الفريق', 'Team videos')} action={<LinkButton size="sm" variant="ghost" to="/media/upload">{t('رفع فيديو', 'Upload video')}</LinkButton>} />
            <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2 lg:grid-cols-4">
              {videos.map((v) => <VideoCard key={v.id} video={v} to={v.status === 'review' ? `/coach/clips/${v.id}` : `/media/editor/${v.id}`} />)}
              {videos.length === 0 && <p className="text-[13px] text-ink-2">{t('لم تُرفع فيديوهات لهذا الفريق بعد.', 'No videos uploaded for this team yet.')}</p>}
            </div>
          </Card>
        </div>
      </ScreenState>
    </>
  )
}
