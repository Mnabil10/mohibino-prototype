import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Activity, Clock, Goal, Percent, Trophy, Users } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Card, CardHeader, Field, Select } from '../../components/ui/primitives'
import { EmptyState, ScreenState } from '../../components/ui/feedback'
import { AttributeBars, BarChart, DataTable, StatCard } from '../../components/ui/data'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { Player } from '../../lib/types'
import { coachTeamIds } from './coachScope'

const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0)

export default function PerformancePage() {
  const { state } = useStore()
  const { t, tl, n } = useI18n()
  const navigate = useNavigate()
  const teamIds = coachTeamIds(state)
  const teams = state.teams.filter((x) => teamIds.includes(x.id))
  const [teamId, setTeamId] = useState(teams.find((x) => x.id === 't-u15')?.id ?? teams[0]?.id ?? '')
  const team = teams.find((x) => x.id === teamId)
  const squad = state.players.filter((p) => p.teamId === teamId)
  const ranked = [...squad].sort((a, b) => b.stats.rating - a.stats.rating)
  const goals = squad.reduce((s, p) => s + p.stats.goals, 0)
  const played = team ? team.record.w + team.record.d + team.record.l : 0
  const points = team ? team.record.w * 3 + team.record.d : 0

  // Deterministic "last 8 matches" goal trend derived from the record.
  const trend = Array.from({ length: 8 }, (_, i) => ({ label: t(`ج${i + 5}`, `MD${i + 5}`), value: ((i * 7 + (team?.record.w ?? 1)) % 4) + (i % 3 === 0 ? 1 : 0), highlight: i === 7 }))
  const minutes = ranked.map((p) => ({ label: tl(p.name).split(' ')[0], value: p.stats.minutes }))

  return (
    <>
      <PageHeader
        title={t('نظرة على أداء الفريق', 'Team performance overview')}
        subtitle={team ? `${tl(team.name)} · ${t('الموسم', 'Season')} ${team.season}` : undefined}
        crumbs={[{ label: t('المدرب', 'Coach'), to: '/coach' }, { label: t('أداء الفريق', 'Team performance') }]}
        actions={
          <Field label={<span className="sr-only">{t('اختيار الفريق', 'Choose team')}</span>} htmlFor="perf-team" className="min-w-52">
            <Select id="perf-team" value={teamId} onChange={(e) => setTeamId(e.target.value)} options={teams.map((x) => ({ value: x.id, label: tl(x.name) }))} />
          </Field>
        }
      />
      <ScreenState requiredRoles={['coach', 'academy_owner']} empty={<EmptyState icon={Activity} title={t('لا توجد بيانات أداء بعد', 'No performance data yet')} />}>
        {!team ? (
          <Card><EmptyState icon={Users} title={t('لا توجد فرق', 'No teams')} /></Card>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard label={t('النقاط', 'Points')} value={n(points)} icon={Trophy} hint={t(`من ${played} مباراة`, `from ${played} matches`)} />
              <StatCard label={t('نسبة الفوز', 'Win rate')} value={`${n(played ? Math.round((team.record.w / played) * 100) : 0)}%`} icon={Percent} tone="cyan" delta={8} />
              <StatCard label={t('أهداف اللاعبين', 'Player goals')} value={n(goals)} icon={Goal} tone="gold" />
              <StatCard label={t('متوسط دقة التمرير', 'Avg pass accuracy')} value={`${n(avg(squad.map((p) => p.stats.passAcc)))}%`} icon={Activity} tone="navy" />
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader icon={Goal} title={t('الأهداف في آخر ٨ مباريات', 'Goals over the last 8 matches')} />
                <div className="px-5 pb-5"><BarChart data={trend} label={t('الأهداف لكل مباراة', 'Goals per match')} /></div>
              </Card>
              <Card>
                <CardHeader icon={Activity} title={t('متوسط خصائص الفريق', 'Squad attribute averages')} />
                <div className="px-5 pb-5">
                  <AttributeBars
                    items={[
                      { label: t('السرعة', 'Pace'), value: avg(squad.map((p) => p.attributes.pace)) },
                      { label: t('المهارة', 'Technique'), value: avg(squad.map((p) => p.attributes.technique)) },
                      { label: t('الرؤية', 'Vision'), value: avg(squad.map((p) => p.attributes.vision)) },
                      { label: t('البدنية', 'Physical'), value: avg(squad.map((p) => p.attributes.physical)) },
                      { label: t('الإنهاء', 'Finishing'), value: avg(squad.map((p) => p.attributes.finishing)) },
                      { label: t('الدفاع', 'Defending'), value: avg(squad.map((p) => p.attributes.defending)) },
                    ]}
                  />
                </div>
              </Card>

              <Card className="lg:col-span-2">
                <CardHeader icon={Trophy} title={t('ترتيب اللاعبين حسب التقييم', 'Top performers by rating')} subtitle={t('اضغط لفتح تقرير التطور', 'Select to open the development report')} />
                <DataTable<Player>
                  caption={t('ترتيب اللاعبين', 'Player ranking')}
                  rows={ranked}
                  rowKey={(r) => r.id}
                  onRowClick={(r) => navigate(`/coach/players/${r.id}/report`)}
                  mobileTitle={(r) => <span className="flex items-center gap-2"><span className="num font-extrabold text-ink-2">{ranked.indexOf(r) + 1}</span><Avatar name={r.name.en} hue={r.hue} size={32} /><b>{tl(r.name)}</b></span>}
                  columns={[
                    { key: 'rk', header: '#', mobileHidden: true, render: (r) => <span className="num font-extrabold">{ranked.indexOf(r) + 1}</span> },
                    { key: 'n', header: t('اللاعب', 'Player'), mobileHidden: true, render: (r) => <span className="flex items-center gap-2"><Avatar name={r.name.en} hue={r.hue} size={32} /><b>{tl(r.name)}</b></span> },
                    { key: 'p', header: t('المركز', 'Position'), render: (r) => tl(POSITION_LABEL[r.position]) },
                    { key: 'g', header: t('أهداف', 'Goals'), render: (r) => <span className="num">{r.stats.goals}</span> },
                    { key: 'a', header: t('صناعة', 'Assists'), render: (r) => <span className="num">{r.stats.assists}</span> },
                    { key: 'r', header: t('التقييم', 'Rating'), render: (r) => <b className="num text-emerald-ink">{r.stats.rating.toFixed(1)}</b> },
                  ]}
                />
                {ranked.length === 0 && <EmptyState compact title={t('لا يوجد لاعبون', 'No players')} />}
              </Card>
              <Card>
                <CardHeader icon={Clock} title={t('توزيع الدقائق', 'Minutes distribution')} />
                <div className="px-5 pb-5">
                  {minutes.length ? <BarChart data={minutes} height={140} label={t('الدقائق لكل لاعب', 'Minutes per player')} /> : <p className="text-[13px] text-ink-2">—</p>}
                </div>
              </Card>
            </div>
          </>
        )}
      </ScreenState>
    </>
  )
}
