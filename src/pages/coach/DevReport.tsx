import { useState } from 'react'
import { useParams } from 'react-router'
import { ArrowDown, ArrowUp, FileDown, Plus, Star, Target, UserRound } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Badge, Button, Card, CardHeader, Field, LinkButton, RadioGroup, Select, Textarea, cn } from '../../components/ui/primitives'
import { Callout, EmptyState, Modal, ScreenState, useToast } from '../../components/ui/feedback'
import { RadarChart, Timeline } from '../../components/ui/data'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { Attributes, CoachNote } from '../../lib/types'

const KEYS: (keyof Attributes)[] = ['pace', 'technique', 'vision', 'physical', 'finishing', 'defending']

export default function DevReportPage() {
  const { playerId } = useParams()
  const { state, actions } = useStore()
  const { t, tl, d } = useI18n()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ category: 'technical' as CoachNote['category'], rating: '4', text: '' })
  const [err, setErr] = useState(false)
  const player = sel.player(state, playerId)

  if (!player) {
    return (
      <>
        <PageHeader title={t('اللاعب غير موجود', 'Player not found')} crumbs={[{ label: t('المدرب', 'Coach'), to: '/coach' }, { label: '—' }]} />
        <Card><EmptyState icon={UserRound} title={t('لم نعثر على هذا اللاعب', 'We couldn’t find this player')} action={<LinkButton to="/coach/performance">{t('أداء الفريق', 'Team performance')}</LinkButton>} /></Card>
      </>
    )
  }

  const labels: Record<keyof Attributes, string> = {
    pace: t('السرعة', 'Pace'), technique: t('المهارة', 'Technique'), vision: t('الرؤية', 'Vision'),
    physical: t('البدنية', 'Physical'), finishing: t('الإنهاء', 'Finishing'), defending: t('الدفاع', 'Defending'),
  }
  const totalDelta = (k: keyof Attributes) => player.development.reduce((s, e) => s + (e.delta[k] ?? 0), 0) + 2
  const current = KEYS.map((k) => player.attributes[k])
  const previous = KEYS.map((k) => Math.max(0, player.attributes[k] - totalDelta(k)))
  const notes = state.coachNotes.filter((c) => c.playerId === player.id)
  const catLabel: Record<CoachNote['category'], string> = { technical: t('فني', 'Technical'), tactical: t('تكتيكي', 'Tactical'), physical: t('بدني', 'Physical'), mental: t('ذهني', 'Mental') }
  const weakest = [...KEYS].sort((a, b) => player.attributes[a] - player.attributes[b]).slice(0, 2)

  const save = () => {
    if (form.text.trim().length < 5) {
      setErr(true)
      return
    }
    actions.addCoachNote({ playerId: player.id, category: form.category, rating: Number(form.rating), text: form.text.trim() })
    toast({ title: t('تم حفظ التقييم', 'Assessment saved'), body: tl(player.name) })
    setOpen(false)
    setErr(false)
    setForm({ category: 'technical', rating: '4', text: '' })
  }

  return (
    <>
      <PageHeader
        title={t('تقرير تطور اللاعب', 'Player development report')}
        subtitle={`${tl(player.name)} · ${tl(POSITION_LABEL[player.position])} · ${tl(sel.team(state, player.teamId)?.name)}`}
        crumbs={[{ label: t('المدرب', 'Coach'), to: '/coach' }, { label: t('أداء الفريق', 'Team performance'), to: '/coach/performance' }, { label: tl(player.name) }]}
        actions={
          <>
            <Button icon={Plus} onClick={() => setOpen(true)}>{t('إضافة تقييم', 'Add assessment')}</Button>
            <Button variant="secondary" icon={FileDown} onClick={() => toast({ title: t('تصدير PDF — محاكاة', 'PDF export — simulated'), body: t('في الإنتاج سيُولَّد تقرير قابل للمشاركة مع ولي الأمر.', 'In production this generates a report shareable with the guardian.'), tone: 'info' })}>{t('تصدير PDF', 'Export PDF')}</Button>
          </>
        }
      />
      <ScreenState requiredRoles={['coach', 'academy_owner']} empty={<EmptyState title={t('لا توجد تقييمات بعد', 'No assessments yet')} action={<Button onClick={() => setOpen(true)}>{t('إضافة تقييم', 'Add assessment')}</Button>} />}>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <Avatar name={player.name.en} hue={player.hue} size={56} />
              <div>
                <p className="text-[16px] font-extrabold">{tl(player.name)}</p>
                <p className="text-[13px] text-ink-2"><span className="num">{player.age}</span> {t('سنة', 'yrs')} · #{player.jersey}</p>
              </div>
            </div>
            <RadarChart values={current} compare={previous} labels={KEYS.map((k) => labels[k])} />
            <div className="flex justify-center gap-4 text-[12px] text-ink-2">
              <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-emerald" /> {t('الحالي', 'Current')}</span>
              <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-cyan" /> {t('بداية الموسم', 'Season start')}</span>
            </div>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader title={t('التغير في الخصائص', 'Attribute change')} subtitle={t('مقارنة بتقييم بداية الموسم', 'Compared with the pre-season assessment')} />
            <ul className="grid gap-2 px-5 pb-5 sm:grid-cols-2">
              {KEYS.map((k, i) => {
                const delta = current[i] - previous[i]
                return (
                  <li key={k} className="flex items-center justify-between rounded-xl border border-line px-3 py-2.5">
                    <span className="text-[14px] font-semibold">{labels[k]}</span>
                    <span className="flex items-center gap-2">
                      <span className="text-[13px] text-ink-2 num">{previous[i]} →</span>
                      <b className="text-[16px] num">{current[i]}</b>
                      <Badge tone={delta > 0 ? 'ok' : delta < 0 ? 'err' : 'neutral'} icon={delta >= 0 ? ArrowUp : ArrowDown}><span className="num">{delta > 0 ? '+' : ''}{delta}</span></Badge>
                    </span>
                  </li>
                )
              })}
            </ul>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader title={t('سجل التقييمات', 'Assessment history')} />
            <div className="px-5 pb-5">
              {player.development.length ? (
                <Timeline
                  items={player.development.map((e) => ({
                    id: e.id,
                    title: tl(e.title),
                    meta: (
                      <>
                        {d(e.date)} — {tl(e.note)}{' '}
                        {Object.entries(e.delta).map(([k, v]) => <Badge key={k} tone="ok" className="ms-1">{labels[k as keyof Attributes]} +{v}</Badge>)}
                      </>
                    ),
                    tone: 'ok',
                  }))}
                />
              ) : <EmptyState compact title={t('لا توجد تقييمات سابقة', 'No previous assessments')} />}
            </div>
          </Card>

          <Card>
            <CardHeader icon={Target} title={t('أهداف الربع القادم', 'Next quarter goals')} />
            <ul className="space-y-2 px-5 pb-5 text-[14px]">
              {weakest.map((k) => (
                <li key={k} className="rounded-xl bg-canvas p-3">
                  <b>{t('رفع', 'Raise')} {labels[k]}</b> <span className="num">{player.attributes[k]} → {Math.min(99, player.attributes[k] + 5)}</span>
                  <p className="text-[12.5px] text-ink-2">{t('حصتان إضافيتان أسبوعيًا مع متابعة بالفيديو', 'Two extra sessions per week with video follow-up')}</p>
                </li>
              ))}
              <li className="rounded-xl bg-canvas p-3">
                <b>{t('الالتزام بالحضور ٩٥٪', '95% attendance')}</b>
                <p className="text-[12.5px] text-ink-2">{t('يُراجع مع ولي الأمر نهاية الربع', 'Reviewed with the guardian at quarter end')}</p>
              </li>
            </ul>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader title={t('ملاحظات المدرب', 'Coach notes')} subtitle={t('ملاحظات داخلية لا تظهر للكشافين', 'Internal notes, never shown to scouts')} />
            <div className="space-y-3 px-5 pb-5">
              {notes.length === 0 && <Callout tone="info">{t('لا توجد ملاحظات لهذا اللاعب بعد. أضف أول تقييم.', 'No notes for this player yet. Add the first assessment.')}</Callout>}
              {notes.map((c) => (
                <div key={c.id} className="rounded-xl border border-line p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2"><Badge tone="info">{catLabel[c.category]}</Badge><span className="text-[12.5px] text-ink-2">{tl(c.author)} · {d(c.date)}</span></span>
                    <span className="flex" aria-label={`${c.rating}/5`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={cn('size-4', i < c.rating ? 'fill-gold text-gold' : 'text-line')} aria-hidden />)}</span>
                  </div>
                  <p className="mt-1.5 text-[14px]">{c.text}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </ScreenState>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('إضافة تقييم جديد', 'Add a new assessment')}
        description={tl(player.name)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
            <Button onClick={save}>{t('حفظ التقييم', 'Save assessment')}</Button>
          </>
        }
      >
        <div className="grid gap-4">
          <Field label={t('الفئة', 'Category')} htmlFor="dr-cat">
            <Select id="dr-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as CoachNote['category'] })} options={(Object.keys(catLabel) as CoachNote['category'][]).map((k) => ({ value: k, label: catLabel[k] }))} />
          </Field>
          <RadioGroup
            name="dr-rating"
            inline
            legend={t('التقييم العام', 'Overall rating')}
            value={form.rating}
            onChange={(v) => setForm({ ...form, rating: v })}
            options={['1', '2', '3', '4', '5'].map((v) => ({ value: v, label: `${v} ★` }))}
          />
          <Field label={t('الملاحظة', 'Note')} htmlFor="dr-text" required error={err ? t('اكتب ملاحظة قصيرة على الأقل', 'Write at least a short note') : undefined}>
            <Textarea id="dr-text" aria-invalid={err} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder={t('مثال: تحسن واضح في استلام الكرة تحت الضغط', 'e.g. Clear improvement receiving under pressure')} />
          </Field>
        </div>
      </Modal>
    </>
  )
}
