import { useState } from 'react'
import { Link } from 'react-router'
import { FileBarChart, NotebookPen, Plus, Star } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Badge, Button, Card, CardHeader, Field, RadioGroup, Select, Textarea, cn } from '../../components/ui/primitives'
import { EmptyState, ScreenState, useToast } from '../../components/ui/feedback'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import type { CoachNote } from '../../lib/types'
import { coachTeamIds } from './coachScope'

type Cat = CoachNote['category']

export default function NotesPage() {
  const { state, actions } = useStore()
  const { t, tl, d } = useI18n()
  const toast = useToast()
  const teamIds = coachTeamIds(state)
  const squad = state.players.filter((p) => teamIds.includes(p.teamId))
  const [player, setPlayer] = useState('all')
  const [cat, setCat] = useState<'all' | Cat>('all')
  const [form, setForm] = useState({ playerId: squad[0]?.id ?? '', category: 'technical' as Cat, rating: '4', text: '' })
  const [err, setErr] = useState(false)

  const catLabel: Record<Cat, string> = { technical: t('فني', 'Technical'), tactical: t('تكتيكي', 'Tactical'), physical: t('بدني', 'Physical'), mental: t('ذهني', 'Mental') }
  const catTone: Record<Cat, 'info' | 'gold' | 'emerald' | 'navy'> = { technical: 'info', tactical: 'gold', physical: 'emerald', mental: 'navy' }
  const notes = state.coachNotes
    .filter((c) => squad.some((p) => p.id === c.playerId))
    .filter((c) => player === 'all' || c.playerId === player)
    .filter((c) => cat === 'all' || c.category === cat)

  const submit = () => {
    if (!form.playerId || form.text.trim().length < 5) {
      setErr(true)
      return
    }
    actions.addCoachNote({ playerId: form.playerId, category: form.category, rating: Number(form.rating), text: form.text.trim() })
    toast({ title: t('تمت إضافة الملاحظة', 'Note added'), body: tl(sel.player(state, form.playerId)?.name) })
    setForm({ ...form, text: '' })
    setErr(false)
  }

  return (
    <>
      <PageHeader
        title={t('الملاحظات الفنية وسجل التقييم', 'Technical notes & assessment history')}
        subtitle={t('ملاحظات داخلية للمدربين — لا تظهر للكشافين أو على الملف العام.', 'Internal coaching notes — never shown to scouts or on public profiles.')}
        crumbs={[{ label: t('المدرب', 'Coach'), to: '/coach' }, { label: t('الملاحظات', 'Notes') }]}
      />
      <ScreenState requiredRoles={['coach', 'academy_owner']} empty={<EmptyState icon={NotebookPen} title={t('لا توجد ملاحظات بعد', 'No notes yet')} />}>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div>
            <Card className="mb-4 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t('اللاعب', 'Player')} htmlFor="nf-p">
                  <Select id="nf-p" value={player} onChange={(e) => setPlayer(e.target.value)} options={[{ value: 'all', label: t('كل اللاعبين', 'All players') }, ...squad.map((p) => ({ value: p.id, label: tl(p.name) }))]} />
                </Field>
                <Field label={t('الفئة', 'Category')} htmlFor="nf-c">
                  <Select id="nf-c" value={cat} onChange={(e) => setCat(e.target.value as 'all' | Cat)} options={[{ value: 'all', label: t('كل الفئات', 'All categories') }, ...(Object.keys(catLabel) as Cat[]).map((k) => ({ value: k, label: catLabel[k] }))]} />
                </Field>
              </div>
            </Card>
            {notes.length === 0 ? (
              <Card><EmptyState compact icon={NotebookPen} title={t('لا توجد ملاحظات مطابقة', 'No matching notes')} /></Card>
            ) : (
              <ul className="space-y-3">
                {notes.map((c) => {
                  const p = sel.player(state, c.playerId)
                  return (
                    <Card as="li" key={c.id} className="p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={p?.name.en ?? '?'} hue={p?.hue} size={38} />
                          <div>
                            <b className="block text-[14.5px]">{tl(p?.name)}</b>
                            <span className="text-[12px] text-ink-2">{tl(c.author)} · {d(c.date)}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge tone={catTone[c.category]}>{catLabel[c.category]}</Badge>
                          <span className="flex" aria-label={`${c.rating}/5`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={cn('size-4', i < c.rating ? 'fill-gold text-gold' : 'text-line')} aria-hidden />)}</span>
                        </div>
                      </div>
                      <p className="mt-2 text-[14px] leading-relaxed">{c.text}</p>
                      {p && (
                        <Link to={`/coach/players/${p.id}/report`} className="mt-2 inline-flex items-center gap-1 text-[13px] font-bold text-cyan-ink hover:underline">
                          <FileBarChart className="size-4" aria-hidden /> {t('تقرير التطور', 'Development report')}
                        </Link>
                      )}
                    </Card>
                  )
                })}
              </ul>
            )}
          </div>

          <Card className="h-fit lg:sticky lg:top-[calc(var(--tb)+5rem)]">
            <CardHeader icon={Plus} title={t('ملاحظة جديدة', 'New note')} />
            <div className="grid gap-4 px-5 pb-5">
              <Field label={t('اللاعب', 'Player')} htmlFor="nn-p">
                <Select id="nn-p" value={form.playerId} onChange={(e) => setForm({ ...form, playerId: e.target.value })} options={squad.map((p) => ({ value: p.id, label: tl(p.name) }))} />
              </Field>
              <Field label={t('الفئة', 'Category')} htmlFor="nn-c">
                <Select id="nn-c" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Cat })} options={(Object.keys(catLabel) as Cat[]).map((k) => ({ value: k, label: catLabel[k] }))} />
              </Field>
              <RadioGroup name="nn-r" inline legend={t('التقييم', 'Rating')} value={form.rating} onChange={(v) => setForm({ ...form, rating: v })} options={['1', '2', '3', '4', '5'].map((v) => ({ value: v, label: `${v}★` }))} />
              <Field label={t('الملاحظة', 'Note')} htmlFor="nn-t" required error={err ? t('اكتب ملاحظة قصيرة على الأقل', 'Write at least a short note') : undefined}>
                <Textarea id="nn-t" aria-invalid={err} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder={t('مثال: قرار ممتاز في التمرير الطولي', 'e.g. Excellent decision-making on long passes')} />
              </Field>
              <Button icon={Plus} onClick={submit}>{t('إضافة الملاحظة', 'Add note')}</Button>
            </div>
          </Card>
        </div>
      </ScreenState>
    </>
  )
}
