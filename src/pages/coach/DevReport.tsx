import { useState } from 'react'
import { useParams } from 'react-router'
import { ArrowDown, ArrowRight, ArrowUp, CheckCircle2, Dumbbell, Eye, FileText, Plus, Send, ShieldAlert, Star, Target, TrendingUp, UserRound } from 'lucide-react'
import { Badge, Button, Field, LinkButton, RadioGroup, Select, Textarea, cn } from '../../components/ui/primitives'
import { EmptyState, Modal, useToast } from '../../components/ui/feedback'
import { RadarChart } from '../../components/ui/data'
import { DrillCard } from '../../components/signature/drills'
import { MonthlyReport } from '../../components/signature/report'
import { REPORT_MONTH, monthLabel } from '../../lib/month'
import { JerseyBadge, MeaningStat, ProgressStory, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import { ATTR_KEYS, ATTR_LABEL, developmentLevel, seasonStartAttributes } from '../../lib/experience'
import type { Attributes, CoachNote } from '../../lib/types'

/** Player development report — before → after, written for the coach and shareable with the family. */
export default function DevReportPage() {
  const { playerId } = useParams()
  const { state, actions } = useStore()
  const { t, tl, n, d } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ category: 'technical' as CoachNote['category'], rating: '4', text: '' })
  const [err, setErr] = useState(false)
  const player = sel.player(state, playerId)
  const sent = player ? state.familyReports.find((r) => r.playerId === player.id && r.month === REPORT_MONTH) : undefined
  const [message, setMessage] = useState(sent?.message ?? '')
  const [msgErr, setMsgErr] = useState(false)

  if (!player) {
    return (
      <div className="panel">
        <h1 className="sr-only">{t('اللاعب غير موجود', 'Player not found')}</h1>
        <EmptyState icon={UserRound} title={t('لم نعثر على هذا اللاعب', 'We couldn’t find this player')} body={t('اختر لاعبًا من مركز التدريب لعرض تقريره.', 'Pick a player from the Training Command Center to open their report.')} action={<LinkButton to="/coach">{t('مركز التدريب', 'Training Command Center')}</LinkButton>} />
      </div>
    )
  }

  const team = sel.team(state, player.teamId)
  const level = developmentLevel(player)
  // Home-drill completion replaces the "estimated potential" score: rating children's potential is sensitive and off-message.
  const drillsDone = sel.drillsOf(state, player.id).filter((a) => a.status === 'reviewed').length
  const start = seasonStartAttributes(player)
  const current = ATTR_KEYS.map((k) => player.attributes[k])
  const previous = ATTR_KEYS.map((k) => start[k])
  const notes = state.coachNotes.filter((c) => c.playerId === player.id).sort((a, b) => b.date.localeCompare(a.date))
  const catLabel: Record<CoachNote['category'], string> = { technical: t('فني', 'Technical'), tactical: t('تكتيكي', 'Tactical'), physical: t('بدني', 'Physical'), mental: t('ذهني', 'Mental') }
  const weakest = [...ATTR_KEYS].sort((a, b) => player.attributes[a] - player.attributes[b]).slice(0, 2)
  const canDrill = sel.canReceiveDrill(state, player.id)
  const drills = sel.drillsOf(state, player.id)
  const improved = ATTR_KEYS.filter((k) => player.attributes[k] > start[k]).length

  const month = monthLabel(REPORT_MONTH)
  const sendReport = () => {
    if (message.trim().length < 10) {
      setMsgErr(true)
      return
    }
    setMsgErr(false)
    actions.sendFamilyReport(player.id, REPORT_MONTH, message)
    toast({ tone: 'ok', title: t(`أُرسل تقرير ${month.ar} للأسرة`, `${month.en} report sent to the family`), body: t('يصل لولي الأمر داخل التطبيق مع إشعار.', 'It reaches the guardian in the app, with a notification.') })
  }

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
    <StageGate requiredRoles={['coach', 'academy_owner']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          identity={<JerseyBadge number={player.jersey} name={player.name.en} hue={player.hue} size={80} />}
          eyebrow={`${t('تقرير تطور اللاعب', 'Player development report')} · ${tl(team?.name)}`}
          title={tl(player.name)}
          subtitle={`${tl(POSITION_LABEL[player.position])} · ${n(player.age)} ${t('سنة', 'yrs')} · ${tl(level.level.name)}`}
          stats={[
            { label: t('تقييم المركز', 'Position rating'), value: <>{n(level.rating)} <span className="text-[12px] text-emerald-ink">+{n(level.seasonGain)}</span></>, hint: t('منذ بداية الموسم', 'since season start') },
            { label: t('مهارات تحسّنت', 'Skills improved'), value: `${n(improved)}/${n(ATTR_KEYS.length)}`, hint: t('بحسب تقييماتك الموثّقة', 'from your verified assessments') },
            { label: t('تمارين البيت', 'Home drills'), value: `${n(drillsDone)}/${n(drills.length)}`, hint: t('أُنجزت وقيّمتها', 'done and reviewed by you') },
            { label: t('ملاحظات المدرب', 'Coach notes'), value: n(notes.length), hint: t('داخلية — لا تُنشر للعامة', 'internal — never made public') },
          ]}
          actions={
            <>
              <Button icon={Plus} onClick={() => setOpen(true)}>{t('إضافة تقييم', 'Add assessment')}</Button>
              <a href="#family-report-h" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/30 px-4 text-[13.5px] font-bold text-white hover:bg-white/10"><FileText className="size-4" aria-hidden />{t(`تقرير ${month.ar} للأسرة`, `${month.en} family report`)}</a>
            </>
          }
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <StageSection id="radar-h" kicker={t('قبل ← بعد', 'Before → after')} title={t('شكل اللاعب الآن مقابل بداية الموسم', 'The player now vs season start')} meaning={t('الخط الأخضر الآن، والأزرق بداية الموسم.', 'Green is now; blue is season start.')}>
            <SigFrame status={status} empty={{ icon: Target, title: t('لا تقييمات بعد', 'No assessments yet'), body: t('أضف أول تقييم ليبدأ رسم مسار هذا اللاعب.', 'Add the first assessment to start charting this player.'), action: <Button size="sm" icon={Plus} onClick={() => setOpen(true)}>{t('إضافة تقييم', 'Add assessment')}</Button> }}>
              <div className="flex justify-center"><RadarChart values={current} compare={previous} labels={ATTR_KEYS.map((k) => tl(ATTR_LABEL[k]))} /></div>
              <div className="mt-2 flex justify-center gap-4 text-[12px] text-ink-2">
                <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-emerald" aria-hidden /> {t('الحالي', 'Current')}</span>
                <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-cyan" aria-hidden /> {t('بداية الموسم', 'Season start')}</span>
              </div>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {ATTR_KEYS.map((k, i) => {
                  const delta = current[i] - previous[i]
                  return (
                    <li key={k} className="flex items-center justify-between rounded-xl border border-line bg-surface-2 px-3 py-2">
                      <span className="text-[13px] font-semibold">{tl(ATTR_LABEL[k])}</span>
                      <span className="flex items-center gap-1.5">
                        <span className="text-[12px] text-ink-3 num">{n(previous[i])}</span>
                        <ArrowRight className="size-3 text-ink-3 rtl:-scale-x-100" aria-hidden />
                        <b className="text-[15px] num">{n(current[i])}</b>
                        <Badge tone={delta > 0 ? 'ok' : delta < 0 ? 'err' : 'neutral'} icon={delta >= 0 ? ArrowUp : ArrowDown}><span className="num">{delta > 0 ? '+' : ''}{n(delta)}</span></Badge>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </SigFrame>
          </StageSection>

          <StageSection id="story-h" kicker={t('قصة التطور', 'Progress story')} title={t('ما الذي تغيّر ولماذا', 'What changed and why')} meaning={t('كل فصل تقييم موثّق؛ هذه هي الأدلة التي تراها الأسرة.', 'Each chapter is a verified assessment; this is the evidence the family sees.')}>
            <ProgressStory
              status={status}
              from={{ label: t('بداية الموسم', 'Season start'), value: n(Math.round((level.rating - level.seasonGain) * 10) / 10) }}
              to={{ label: t('الآن', 'Now'), value: n(level.rating) }}
              chapters={player.development.map((e, i) => ({
                id: e.id,
                date: e.date,
                title: tl(e.title),
                note: tl(e.note),
                tone: i === 0 ? 'emerald' : 'cyan',
                deltas: Object.entries(e.delta).map(([k, v]) => ({ label: tl(ATTR_LABEL[k as keyof Attributes]), value: v ?? 0 })),
              }))}
            />
          </StageSection>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <StageSection id="goals-h" kicker={t('الربع القادم', 'Next quarter')} title={t('أهداف التطوير', 'Development goals')} meaning={t('أضعف مهارتين في مركزه — وتمرين بيت لكل هدف.', 'The two weakest skills for his position — and a home drill for each.')}>
            <ul className="space-y-2">
              {weakest.map((k) => (
                <li key={k}>
                  <MeaningStat icon={TrendingUp} tone="cyan" label={t(`رفع ${tl(ATTR_LABEL[k])}`, `Raise ${tl(ATTR_LABEL[k])}`)} value={<>{n(player.attributes[k])} <ArrowRight className="inline size-4 rtl:-scale-x-100" aria-hidden /> {n(Math.min(99, player.attributes[k] + 5))}</>} meaning={t('تمرين بيت يصوّره اللاعب وتقيّمه أنت', 'A home drill the player films and you review')} />
                  {canDrill ? (
                    <LinkButton to={`/coach/drills?player=${player.id}&focus=${k}`} size="sm" variant="secondary" icon={Dumbbell} className="mt-1.5">{t('أعطِ تمرينًا لهذا الهدف', 'Set a drill for this goal')}</LinkButton>
                  ) : (
                    <p className="mt-1.5 inline-flex items-center gap-1 text-[12px] text-warning-ink"><ShieldAlert className="size-3.5" aria-hidden />{t('التمارين بعد موافقة ولي الأمر على الملف', 'Drills unlock once the guardian consents to the profile')}</p>
                  )}
                </li>
              ))}
              <li>
                <MeaningStat icon={Target} tone="emerald" label={t('الالتزام بالحضور', 'Attendance commitment')} value="95%" meaning={t('يُراجع مع ولي الأمر نهاية الربع', 'Reviewed with the guardian at quarter end')} />
              </li>
            </ul>
          </StageSection>

          {drills.length > 0 && (
            <StageSection id="drills-h" kicker={t('تمارين البيت', 'Home drills')} title={t('تمارينه الأخيرة', 'His recent drills')}>
              <ul className="grid gap-3 md:grid-cols-2">
                {drills.slice(0, 4).map((a) => <li key={a.id}><DrillCard assignment={a} audience="other" className="h-full" /></li>)}
              </ul>
            </StageSection>
          )}

          <StageSection id="notes-h" kicker={t('داخلي', 'Internal')} title={t('ملاحظات المدرب', 'Coach notes')} meaning={t('ملاحظات داخلية لا تُنشر للعامة.', 'Internal notes, never made public.')} action={<Button size="sm" variant="secondary" icon={Plus} onClick={() => setOpen(true)}>{t('إضافة تقييم', 'Add assessment')}</Button>}>
            {notes.length === 0 ? (
              <p className="text-[13px] text-ink-2">{t('لا توجد ملاحظات لهذا اللاعب بعد. أول تقييم يبدأ قصته في ملف تطوره.', 'No notes for this player yet. The first assessment starts his story in the Talent Passport.')}</p>
            ) : (
              <ul className="space-y-3">
                {notes.map((c) => (
                  <li key={c.id} className="rounded-2xl border border-line bg-surface-2 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-2"><Badge tone="info">{catLabel[c.category]}</Badge><span className="text-[12.5px] text-ink-2">{tl(c.author)} · {d(c.date)}</span></span>
                      <span className="flex" aria-label={t(`تقييم ${c.rating} من 5`, `Rated ${c.rating} of 5`)}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={cn('size-4', i < c.rating ? 'fill-gold text-gold' : 'text-line-strong')} aria-hidden />)}</span>
                    </div>
                    <p className="mt-1.5 text-[14px]" dir="auto">{c.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </StageSection>
        </div>

        <StageSection
          id="family-report-h"
          kicker={t('تقرير الأسرة الشهري', 'Monthly family report')}
          title={t(`تقرير ${month.ar} — ما ستراه أسرة ${player.name.ar}`, `${month.en} report — what ${player.name.en}'s family will see`)}
          meaning={t('لقطات الشهر وتمارين البيت وملاحظاتك تُجمع تلقائيًا. اكتب رسالتك وأرسله — يصل لولي الأمر داخل التطبيق.', 'The month’s clips, home drills and your notes are gathered automatically. Write your message and send it — it reaches the guardian in the app.')}
          action={sent ? <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-emerald-ink">{sent.readAt ? <Eye className="size-4" aria-hidden /> : <CheckCircle2 className="size-4" aria-hidden />}{sent.readAt ? t('قرأته الأسرة', 'Read by the family') : t(`أُرسل ${d(sent.sentAt.slice(0, 10))}`, `Sent ${d(sent.sentAt.slice(0, 10))}`)}</span> : undefined}
        >
          {canDrill ? (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
              <MonthlyReport playerId={player.id} month={REPORT_MONTH} report={sent} draftMessage={message} />
              <div className="space-y-3">
                <Field label={t('رسالتك للأسرة', 'Your message to the family')} htmlFor="report-msg" hint={t('جملتان أو ثلاث: ما الذي تحسّن، وعلى ماذا نركّز الشهر القادم.', 'Two or three sentences: what improved, and what we focus on next month.')} error={msgErr ? t('اكتب رسالة قصيرة (١٠ أحرف على الأقل).', 'Write a short message (at least 10 characters).') : undefined}>
                  <Textarea id="report-msg" rows={5} value={message} onChange={(e) => { setMessage(e.target.value); setMsgErr(false) }} />
                </Field>
                <Button block icon={Send} onClick={sendReport}>{sent ? t('حدّث التقرير وأعد الإرسال', 'Update and re-send') : t('أرسل التقرير للأسرة', 'Send the report to the family')}</Button>
                <p className="text-[12px] text-ink-2">{t('التقرير خاص بالأسرة والأكاديمية، ويُحذف فورًا إذا سحب ولي الأمر موافقة الملف.', 'The report is private to the family and academy, and is deleted immediately if the guardian withdraws profile consent.')}</p>
              </div>
            </div>
          ) : (
            <p className="flex items-start gap-2 rounded-xl bg-warning-soft p-3 text-[13px] text-warning-ink"><ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />{t('لا يمكن إعداد تقرير قبل موافقة ولي الأمر على الملف.', 'A report can’t be prepared before the guardian consents to the profile.')}</p>
          )}
        </StageSection>
      </div>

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
    </StageGate>
  )
}
