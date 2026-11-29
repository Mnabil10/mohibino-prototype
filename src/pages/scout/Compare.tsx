import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { GitCompare, ListPlus, MessageSquareShare, Plus, Trash2, X } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { Player } from '../../lib/types'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Button, Card, CardHeader, IconButton, LinkButton } from '../../components/ui/primitives'
import { EmptyState, ScreenState } from '../../components/ui/feedback'
import { RadarChart } from '../../components/ui/data'
import { ComparisonTable } from '../../components/ui/domain'
import { ShortlistModal } from './_shared'

export default function ScoutCompare() {
  const { state, actions } = useStore()
  const { t, tl } = useI18n()
  const navigate = useNavigate()
  const [slPlayer, setSlPlayer] = useState<Player>()
  const players = state.compare.map((id) => state.players.find((p) => p.id === id)).filter((p): p is Player => !!p)
  const labels = [t('السرعة', 'Pace'), t('المهارة', 'Technique'), t('الرؤية', 'Vision'), t('البدنية', 'Physical'), t('الإنهاء', 'Finishing'), t('الدفاع', 'Defending')]
  const vals = (p: Player) => [p.attributes.pace, p.attributes.technique, p.attributes.vision, p.attributes.physical, p.attributes.finishing, p.attributes.defending]

  const emptyNode = (
    <EmptyState
      icon={GitCompare}
      title={t('لم تختر لاعبين للمقارنة', 'No players selected for comparison')}
      body={t('أضف حتى ٤ لاعبين من نتائج البحث لمقارنة الإحصاءات والسمات جنبًا إلى جنب.', 'Add up to 4 players from search results to compare stats and attributes side by side.')}
      action={<LinkButton to="/scout/search" icon={Plus}>{t('ابحث عن لاعبين', 'Find players')}</LinkButton>}
    />
  )

  return (
    <>
      <PageHeader
        title={t('مقارنة اللاعبين', 'Compare players')}
        subtitle={t('قارن حتى ٤ مواهب. البيانات مقدمة من الأكاديميات ومراجعة من المدربين.', 'Compare up to 4 talents. Data is provided by academies and reviewed by coaches.')}
        crumbs={[{ label: t('الكشّاف', 'Scout'), to: '/scout' }, { label: t('المقارنة', 'Compare') }]}
        actions={
          players.length > 0 && (
            <>
              <LinkButton to="/scout/search" variant="secondary" icon={Plus}>{t('إضافة لاعب', 'Add player')}</LinkButton>
              <Button variant="ghost" icon={Trash2} onClick={actions.clearCompare}>{t('مسح المقارنة', 'Clear comparison')}</Button>
            </>
          )
        }
      />
      <ScreenState requiredRoles={['scout']} empty={emptyNode}>
        {players.length === 0 ? (
          <Card>{emptyNode}</Card>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
              {players.map((p, i) => (
                <Card key={p.id} as="article" className="relative p-4">
                  <IconButton size="sm" className="absolute top-2 end-2" label={t(`إزالة ${tl(p.name)}`, `Remove ${tl(p.name)}`)} icon={X} onClick={() => actions.toggleCompare(p.id)} />
                  <div className="flex items-center gap-3">
                    <Avatar name={p.name.en} hue={p.hue} size={48} />
                    <div className="min-w-0">
                      <Link to={`/p/${p.id}`} className="block truncate text-[15px] font-extrabold hover:underline">{tl(p.name)}</Link>
                      <p className="text-[12.5px] text-ink-2">{tl(POSITION_LABEL[p.position])} · {p.age} {t('سنة', 'yrs')}</p>
                      {i < 2 && <p className="mt-1 flex items-center gap-1 text-[11.5px] font-bold"><span className={`size-2.5 rounded-sm ${i === 0 ? 'bg-emerald' : 'bg-cyan'}`} />{t('في الرسم', 'In chart')}</p>}
                    </div>
                  </div>
                  <div className="mt-3 flex gap-1.5">
                    <Button size="sm" variant="secondary" icon={ListPlus} className="flex-1" onClick={() => setSlPlayer(p)}>{t('قائمة', 'Shortlist')}</Button>
                    <Button size="sm" variant="secondary" icon={MessageSquareShare} className="flex-1" onClick={() => navigate(`/scout/contact/${p.id}`)}>{t('تواصل', 'Contact')}</Button>
                  </div>
                </Card>
              ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
              <Card>
                <CardHeader title={t('مخطط السمات', 'Attribute radar')} subtitle={players.length > 1 ? `${tl(players[0].name)} / ${tl(players[1].name)}` : tl(players[0].name)} />
                <div className="px-5 pb-5">
                  <RadarChart values={vals(players[0])} compare={players[1] ? vals(players[1]) : undefined} labels={labels} />
                </div>
              </Card>
              <div className="min-w-0">
                <ComparisonTable players={players} academies={state.academies} />
                <p className="mt-2 text-[12px] text-ink-2">{t('▲ أفضل قيمة في كل مؤشر. لا تُعرض أي بيانات تواصل شخصية.', '▲ Best value per metric. No personal contact data is shown.')}</p>
              </div>
            </div>
          </div>
        )}
      </ScreenState>
      <ShortlistModal player={slPlayer} open={!!slPlayer} onClose={() => setSlPlayer(undefined)} />
    </>
  )
}
