import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Download, GitCompare, Lock, MessageSquareShare, Save, SearchX, Trash2, UserPlus } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import { developmentLevel, potential } from '../../lib/experience'
import type { Player } from '../../lib/types'
import { Button, Chip, IconButton, LinkButton, Textarea } from '../../components/ui/primitives'
import { ConfirmDialog, EmptyState, Skeleton, useToast } from '../../components/ui/feedback'
import { SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { ScoutLens } from '../../components/signature/talent'
import { LENS_MAX, evidenceStrength } from './_shared'

function NoteEditor({ shortlistId, player, initial }: { shortlistId: string; player: Player; initial: string }) {
  const { actions } = useStore()
  const { t, tl } = useI18n()
  const toast = useToast()
  const [v, setV] = useState(initial)
  const dirty = v !== initial
  return (
    <div className="flex flex-col gap-2">
      <Textarea aria-label={t(`دفتر التقييم: ${tl(player.name)}`, `Evaluation notebook: ${tl(player.name)}`)} value={v} onChange={(e) => setV(e.target.value)} placeholder={t('ما الذي رأيته؟ نقاط القوة، ما يحتاج تأكيدًا، والخطوة التالية…', 'What did you see? Strengths, what needs confirming, next step…')} className="min-h-20 text-[13px]" />
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] text-ink-3">{dirty ? t('تغييرات غير محفوظة', 'Unsaved changes') : initial ? t('محفوظ — خاص بك', 'Saved — private to you') : t('لا ملاحظة بعد', 'No note yet')}</span>
        <Button size="sm" variant="secondary" icon={Save} disabled={!dirty} onClick={() => { actions.setShortlistNote(shortlistId, player.id, v); toast({ title: t('تم حفظ الملاحظة', 'Note saved') }) }}>{t('حفظ', 'Save')}</Button>
      </div>
    </div>
  )
}

export default function ShortlistDetail() {
  const { shortlistId } = useParams()
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const status = useSigStatus()
  const sl = state.shortlists.find((s) => s.id === shortlistId)
  const [lensIds, setLensIds] = useState<string[] | null>(null)
  const [toRemove, setToRemove] = useState<Player>()

  if (!sl) {
    return (
      <StageGate requiredRoles={['scout']}>
        <h1 className="sr-only">{t('القائمة غير موجودة', 'Shortlist not found')}</h1>
        <div className="panel">
          <EmptyState icon={SearchX} title={t('لم نجد هذه القائمة', 'We couldn’t find this shortlist')} body={t('ربما حُذفت أو أعيد ضبط بيانات العرض.', 'It may have been deleted or the demo data was reset.')} action={<LinkButton to="/scout/shortlists">{t('العودة للقوائم', 'Back to shortlists')}</LinkButton>} />
        </div>
      </StageGate>
    )
  }

  const discoverable = new Set(sel.discoverable(state).map((p) => p.id))
  const players = sl.playerIds.map((id) => state.players.find((p) => p.id === id)).filter((p): p is Player => !!p)
  // Only players the guardian still lets scouts see can go under the lens.
  const visible = players.filter((p) => discoverable.has(p.id))
  const lens = (lensIds ?? visible.slice(0, LENS_MAX).map((p) => p.id)).map((id) => visible.find((p) => p.id === id)).filter((p): p is Player => !!p)
  const toggleLens = (id: string) => {
    const cur = lens.map((p) => p.id)
    setLensIds(cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id].slice(-LENS_MAX))
  }
  const compareAll = () => {
    actions.clearCompare()
    lens.forEach((p) => actions.toggleCompare(p.id))
    navigate('/scout/compare')
  }
  const exportReport = () => toast({ title: t('تصدير تقرير القائمة (محاكاة)', 'Shortlist report export (simulated)'), body: t('يتضمن الأدلة الرياضية وملاحظاتك فقط — بلا أي بيانات تواصل شخصية.', 'Includes sporting evidence and your notes only — no personal contact data.'), tone: 'info' })

  return (
    <StageGate requiredRoles={['scout']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          eyebrow={t('عدسة الكشّاف · قائمة مختصرة', 'Scout Lens · Shortlist')}
          title={tl(sl.name)}
          subtitle={tl(sl.description) || t('قائمة خاصة بحسابك.', 'A list private to your account.')}
          stats={[
            { label: t('لاعبون', 'Players'), value: n(players.length) },
            { label: t('تحت العدسة', 'Under the lens'), value: `${n(lens.length)}/${n(LENS_MAX)}` },
            { label: t('أعلى إمكانات', 'Top potential'), value: visible.length ? n(Math.max(...visible.map((p) => potential(p).potential))) : '—' },
          ]}
          actions={
            <>
              <Button variant="gold" icon={GitCompare} onClick={compareAll} disabled={!lens.length}>{t('قارن الكل في العدسة', 'Compare all in the lens')}</Button>
              <Button variant="outline-light" icon={Download} onClick={exportReport}>{t('تصدير', 'Export')}</Button>
            </>
          }
        />

        <SigFrame
          status={players.length === 0 && status === 'ready' ? 'empty' : status}
          skeleton={<div className="space-y-3"><Skeleton className="h-96 rounded-[28px]" /><Skeleton className="h-40" /></div>}
          empty={{ icon: UserPlus, title: t('القائمة فارغة', 'This shortlist is empty'), body: t('أضف مواهب من الاكتشاف أو من المقارنة — ستظهر هنا مع دفتر تقييم لكل لاعب.', 'Add prospects from discovery or the comparison — each gets an evaluation notebook here.'), action: <LinkButton to="/scout/search">{t('اكتشف المواهب', 'Discover talent')}</LinkButton> }}
        >
          <div className="space-y-6">
            {visible.length > 0 && (
              <StageSection id="lens-h" kicker={t('عدسة الكشّاف', 'Scout Lens')} title={t('قارن لاعبي القائمة', 'Compare this list')} meaning={t(`اختر حتى ${LENS_MAX} لاعبين — لكل لاعب لون في العدسة.`, `Pick up to ${LENS_MAX} players — each gets a lens colour.`)}>
                <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label={t('اختيار لاعبي العدسة', 'Choose lens players')}>
                  {visible.map((p) => <Chip key={p.id} selected={lens.some((x) => x.id === p.id)} onClick={() => toggleLens(p.id)}>{tl(p.name)}</Chip>)}
                </div>
                <ScoutLens state={state} players={lens} onRemove={toggleLens} />
              </StageSection>
            )}

            <StageSection id="book-h" kicker={t('دفتر التقييم', 'Evaluation notebook')} title={t('ملاحظاتك عن كل لاعب', 'Your notes per player')} meaning={t('ملاحظات خاصة بك. تُصدَّر مع التقرير ولا تصل للاعب أو الأكاديمية.', 'Private to you. Exported with the report, never shared with the player or academy.')}>
              <ul className="space-y-3">
                {players.map((p) => {
                  const shown = discoverable.has(p.id)
                  const lv = developmentLevel(p)
                  const ev = evidenceStrength(state, p)
                  return (
                    <li key={p.id} className="grid gap-4 rounded-2xl border border-line bg-surface-2 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto] lg:items-start">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="grid size-12 shrink-0 place-items-center rounded-2xl font-en text-[18px] font-black text-white num" style={{ background: `linear-gradient(150deg, hsl(${p.hue} 65% 40%), hsl(${(p.hue + 40) % 360} 70% 18%))` }} aria-hidden>{p.jersey}</span>
                        <div className="min-w-0">
                          {shown ? <Link to={`/p/${p.id}`} className="block truncate text-[15px] font-extrabold hover:underline">{tl(p.name)}</Link> : <p className="truncate text-[15px] font-extrabold">{tl(p.name).split(' ')[0]}</p>}
                          <p className="text-[12px] text-ink-2">{tl(POSITION_LABEL[p.position])} · {tl(state.academies.find((a) => a.id === p.academyId)?.short)}</p>
                          {shown ? (
                            <p className="mt-1 text-[11.5px] text-ink-3"><span className="font-extrabold text-emerald-ink">{tl(lv.level.name)}</span> · {t('الإمكانات', 'Potential')} <span className="font-black text-gold-ink num">{n(potential(p).potential)}</span> · {t(`${n(ev.total)} دليل`, `${n(ev.total)} evidence items`)}</p>
                          ) : (
                            <p className="mt-1 flex items-center gap-1 text-[11.5px] font-bold text-warning-ink"><Lock className="size-3" aria-hidden />{t('أوقف ولي الأمر الظهور للكشّافين — البيانات محجوبة', 'Guardian paused scout visibility — data hidden')}</p>
                          )}
                        </div>
                      </div>
                      <NoteEditor key={`${sl.id}-${p.id}`} shortlistId={sl.id} player={p} initial={sl.notes[p.id] ?? ''} />
                      <div className="flex gap-1.5 lg:flex-col">
                        {shown && <Button size="sm" variant="secondary" icon={MessageSquareShare} onClick={() => navigate(`/scout/contact/${p.id}`)}>{t('طلب تواصل', 'Request contact')}</Button>}
                        <IconButton size="sm" variant="secondary" label={t(`إزالة ${tl(p.name)} من القائمة`, `Remove ${tl(p.name)} from shortlist`)} icon={Trash2} onClick={() => setToRemove(p)} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </StageSection>
          </div>
        </SigFrame>
      </div>

      <ConfirmDialog
        open={!!toRemove}
        onClose={() => setToRemove(undefined)}
        onConfirm={() => {
          if (!toRemove) return
          actions.toggleShortlist(sl.id, toRemove.id)
          setLensIds((ids) => (ids ? ids.filter((x) => x !== toRemove.id) : ids))
          toast({ title: t('أزيل من القائمة', 'Removed from shortlist'), body: tl(toRemove.name), tone: 'info' })
        }}
        title={t('إزالة اللاعب من القائمة؟', 'Remove player from the list?')}
        body={t('يخرج اللاعب من هذه القائمة فقط. ملفه وملاحظاتك في القوائم الأخرى لا تتأثر.', 'The player leaves this list only. Their profile and your notes in other lists are not affected.')}
        confirmLabel={t('إزالة', 'Remove')}
        tone="danger"
      />
    </StageGate>
  )
}
