import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Download, GitCompare, MessageSquareShare, Save, SearchX, Trash2, UserPlus } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { Player } from '../../lib/types'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Button, Card, IconButton, LinkButton, Textarea } from '../../components/ui/primitives'
import { EmptyState, ScreenState, useToast } from '../../components/ui/feedback'

function NoteEditor({ shortlistId, player, initial }: { shortlistId: string; player: Player; initial: string }) {
  const { actions } = useStore()
  const { t, tl } = useI18n()
  const toast = useToast()
  const [v, setV] = useState(initial)
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <Textarea aria-label={t(`ملاحظة خاصة عن ${tl(player.name)}`, `Private note about ${tl(player.name)}`)} value={v} onChange={(e) => setV(e.target.value)} placeholder={t('ملاحظة خاصة (لا يراها أحد غيرك)…', 'Private note (only you can see it)…')} className="min-h-16 text-[13px]" />
      <Button size="sm" variant="secondary" icon={Save} disabled={v === initial} onClick={() => { actions.setShortlistNote(shortlistId, player.id, v); toast({ title: t('تم حفظ الملاحظة', 'Note saved') }) }}>{t('حفظ', 'Save')}</Button>
    </div>
  )
}

export default function ShortlistDetail() {
  const { shortlistId } = useParams()
  const { state, actions } = useStore()
  const { t, tl } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const sl = state.shortlists.find((s) => s.id === shortlistId)

  if (!sl) {
    return (
      <>
        <PageHeader title={t('القائمة غير موجودة', 'Shortlist not found')} crumbs={[{ label: t('القوائم المختصرة', 'Shortlists'), to: '/scout/shortlists' }, { label: '—' }]} />
        <Card><EmptyState icon={SearchX} title={t('لم نجد هذه القائمة', 'We couldn’t find this shortlist')} body={t('ربما حُذفت أو أعيد ضبط بيانات العرض.', 'It may have been deleted or the demo data was reset.')} action={<LinkButton to="/scout/shortlists">{t('العودة للقوائم', 'Back to shortlists')}</LinkButton>} /></Card>
      </>
    )
  }

  const players = sl.playerIds.map((id) => state.players.find((p) => p.id === id)).filter((p): p is Player => !!p)
  const compareAll = () => {
    players.forEach((p) => {
      if (!state.compare.includes(p.id)) actions.toggleCompare(p.id)
    })
    if (players.length > 4) toast({ title: t('تمت مقارنة آخر ٤ لاعبين', 'Comparing the last 4 players'), tone: 'info' })
    navigate('/scout/compare')
  }
  const emptyNode = <EmptyState icon={UserPlus} title={t('القائمة فارغة', 'This shortlist is empty')} body={t('أضف لاعبين من البحث أو المقارنة.', 'Add players from search or comparison.')} action={<LinkButton to="/scout/search">{t('ابحث عن مواهب', 'Search talent')}</LinkButton>} />

  return (
    <>
      <PageHeader
        title={tl(sl.name)}
        subtitle={tl(sl.description) || t('قائمة خاصة', 'Private shortlist')}
        crumbs={[{ label: t('الكشّاف', 'Scout'), to: '/scout' }, { label: t('القوائم المختصرة', 'Shortlists'), to: '/scout/shortlists' }, { label: tl(sl.name) }]}
        actions={
          <>
            <Button variant="secondary" icon={GitCompare} onClick={compareAll} disabled={!players.length}>{t('قارن الكل', 'Compare all')}</Button>
            <Button variant="secondary" icon={Download} onClick={() => toast({ title: t('تصدير PDF (محاكاة)', 'PDF export (simulated)'), body: t('في النسخة الفعلية يُصدَّر تقرير بلا بيانات تواصل شخصية.', 'In production a report is exported without personal contact data.'), tone: 'info' })}>{t('تصدير', 'Export')}</Button>
          </>
        }
      />
      <ScreenState requiredRoles={['scout']} empty={emptyNode}>
        {players.length === 0 ? (
          <Card>{emptyNode}</Card>
        ) : (
          <Card as="div" className="divide-y divide-line">
            {players.map((p) => (
              <article key={p.id} className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1.1fr)_auto_minmax(0,1fr)_auto] lg:items-center">
                <Link to={`/p/${p.id}`} className="flex min-w-0 items-center gap-3">
                  <Avatar name={p.name.en} hue={p.hue} size={48} />
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-extrabold hover:underline">{tl(p.name)}</span>
                    <span className="block text-[12.5px] text-ink-2">{tl(POSITION_LABEL[p.position])} · {p.age} {t('سنة', 'yrs')} · {tl(state.academies.find((a) => a.id === p.academyId)?.short)}</span>
                  </span>
                </Link>
                <dl className="flex gap-4 text-center text-[12px]">
                  <div><dt className="text-ink-2">{t('مباريات', 'Apps')}</dt><dd className="text-[14px] font-extrabold num">{p.stats.matches}</dd></div>
                  <div><dt className="text-ink-2">{t('أهداف', 'Goals')}</dt><dd className="text-[14px] font-extrabold num">{p.stats.goals}</dd></div>
                  <div><dt className="text-ink-2">{t('صناعة', 'Assists')}</dt><dd className="text-[14px] font-extrabold num">{p.stats.assists}</dd></div>
                  <div><dt className="text-ink-2">{t('تقييم', 'Rating')}</dt><dd className="text-[14px] font-extrabold num text-emerald-ink">{p.stats.rating.toFixed(1)}</dd></div>
                </dl>
                <NoteEditor key={`${sl.id}-${p.id}`} shortlistId={sl.id} player={p} initial={sl.notes[p.id] ?? ''} />
                <div className="flex gap-1.5">
                  <Button size="sm" variant="secondary" icon={MessageSquareShare} onClick={() => navigate(`/scout/contact/${p.id}`)}>{t('طلب تواصل', 'Request contact')}</Button>
                  <IconButton size="sm" variant="secondary" label={t(`إزالة ${tl(p.name)} من القائمة`, `Remove ${tl(p.name)} from shortlist`)} icon={Trash2} onClick={() => { actions.toggleShortlist(sl.id, p.id); toast({ title: t('أزيل من القائمة', 'Removed from shortlist'), body: tl(p.name), tone: 'info' }) }} />
                </div>
              </article>
            ))}
          </Card>
        )}
      </ScreenState>
    </>
  )
}
