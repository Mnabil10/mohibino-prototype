import { Award, BarChart3, Flag, Medal, Radar, TrendingUp, Trophy } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Badge, Card, CardHeader } from '../../components/ui/primitives'
import { EmptyState, ScreenState } from '../../components/ui/feedback'
import { BarChart, RadarChart, Timeline } from '../../components/ui/data'
import { useI18n } from '../../lib/i18n'
import { JOURNEY_PLAYER_ID, sel, useStore } from '../../lib/store'
import type { Achievement, Attributes } from '../../lib/types'

const KEYS: (keyof Attributes)[] = ['pace', 'technique', 'vision', 'physical', 'finishing', 'defending']

export default function PlayerAchievementsPage() {
  const { state } = useStore()
  const { t, tl, d } = useI18n()
  const player = sel.player(state, JOURNEY_PLAYER_ID)
  if (!player) return <EmptyState title={t('الملف غير موجود', 'Profile not found')} />
  const labels = [t('السرعة', 'Pace'), t('المهارة', 'Technique'), t('الرؤية', 'Vision'), t('البدنية', 'Physical'), t('الإنهاء', 'Finishing'), t('الدفاع', 'Defending')]
  const current = KEYS.map((k) => player.attributes[k])
  const earlier = KEYS.map((k) => Math.max(0, player.attributes[k] - player.development.reduce((s, e) => s + (e.delta[k] ?? 0), 0) - 3))
  const groups: { kind: Achievement['kind']; title: string; icon: typeof Award }[] = [
    { kind: 'award', title: t('الجوائز', 'Awards'), icon: Trophy },
    { kind: 'selection', title: t('الاختيارات', 'Selections'), icon: Flag },
    { kind: 'milestone', title: t('المحطات', 'Milestones'), icon: Medal },
  ]
  const months = [t('أغسطس', 'Aug'), t('سبتمبر', 'Sep'), t('أكتوبر', 'Oct'), t('نوفمبر', 'Nov')]
  const ga = player.stats.goals + player.stats.assists
  const split = [0.18, 0.24, 0.27, 0.31].map((f) => Math.round(ga * f))

  return (
    <>
      <PageHeader title={t('الإنجازات والتطور', 'Achievements & development')} subtitle={t('سجل إنجازاتك وتقييمات المدربين عبر الموسم.', 'Your achievements and coach assessments across the season.')} crumbs={[{ label: t('لوحتي', 'My dashboard'), to: '/player' }, { label: t('الإنجازات', 'Achievements') }]} />
      <ScreenState requiredRoles={['player']} empty={<EmptyState icon={Trophy} title={t('لا توجد إنجازات بعد', 'No achievements yet')} />}>
        <div className="grid gap-4 md:grid-cols-3">
          {groups.map((g) => {
            const items = player.achievements.filter((a) => a.kind === g.kind)
            return (
              <Card key={g.kind}>
                <CardHeader title={g.title} icon={g.icon} action={<Badge tone="gold">{items.length}</Badge>} />
                <ul className="space-y-2 px-5 pb-5">
                  {items.map((a) => (
                    <li key={a.id} className="rounded-xl bg-canvas p-3">
                      <p className="text-[14px] font-bold">{tl(a.title)}</p>
                      <p className="text-[12px] text-ink-2">{d(a.date)}</p>
                    </li>
                  ))}
                  {items.length === 0 && <li className="text-[13px] text-ink-2">{t('لا يوجد بعد', 'None yet')}</li>}
                </ul>
              </Card>
            )
          })}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title={t('تطور السمات', 'Attribute progression')} subtitle={t('الأخضر: الآن · الأزرق: بداية الموسم الماضي (تقديري)', 'Green: now · Blue: start of last season (estimated)')} icon={Radar} />
            <div className="px-5 pb-5"><RadarChart values={current} compare={earlier} labels={labels} /></div>
          </Card>
          <Card>
            <CardHeader title={t('أهداف وصناعة حسب الشهر', 'Goal contributions by month')} icon={BarChart3} />
            <div className="px-5 pb-5"><BarChart label={t('مساهمات تهديفية', 'Goal contributions')} data={months.map((m, i) => ({ label: m, value: split[i], highlight: i === 3 }))} /></div>
          </Card>
        </div>

        <Card className="mt-6">
          <CardHeader title={t('سجل التقييمات', 'Assessment history')} icon={TrendingUp} />
          <div className="px-5 pb-5">
            <Timeline
              items={player.development.map((e) => ({
                id: e.id,
                tone: 'ok' as const,
                title: <>{tl(e.title)} <span className="text-[12.5px] font-normal text-ink-2">· {d(e.date)}</span></>,
                meta: (
                  <>
                    {tl(e.note)}{' '}
                    {Object.entries(e.delta).map(([k, v]) => (
                      <Badge key={k} tone="ok" className="ms-1">{labels[KEYS.indexOf(k as keyof Attributes)]} +{v}</Badge>
                    ))}
                  </>
                ),
              }))}
            />
          </div>
        </Card>
      </ScreenState>
    </>
  )
}
