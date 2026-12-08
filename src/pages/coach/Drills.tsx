import { useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { CheckCircle2, Dumbbell, FileVideo, Inbox, Lock, Play, Send, ShieldAlert, Sparkles, Star } from 'lucide-react'
import { Avatar, Badge, Button, Checkbox, DateField, Field, Select, Textarea, cn } from '../../components/ui/primitives'
import { Callout, EmptyState, useToast } from '../../components/ui/feedback'
import { SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { DrillCard } from '../../components/signature/drills'
import { useI18n } from '../../lib/i18n'
import { ATTR_LABEL } from '../../lib/experience'
import { TODAY } from '../../lib/seed'
import { sel, useStore } from '../../lib/store'
import type { Attributes, DrillAssignment } from '../../lib/types'
import { coachTeamIds } from './coachScope'
import { LOW_CONFIDENCE } from '../../lib/drillAi'

const weekAfter = (iso: string) => {
  const dt = new Date(`${iso}T00:00:00Z`)
  dt.setUTCDate(dt.getUTCDate() + 7)
  return dt.toISOString().slice(0, 10)
}

/** Review one submitted drill: 1–5 stars and a short comment the player and guardian will read. */
function ReviewForm({ assignment }: { assignment: DrillAssignment }) {
  const { actions } = useStore()
  const { t, tl, n } = useI18n()
  const toast = useToast()
  const [stars, setStars] = useState(0)
  const ai = assignment.submission?.ai
  const lowConfidence = !!ai && ai.confidence < LOW_CONFIDENCE
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (stars < 1) {
      setError(t('اختر تقييمًا من ١ إلى ٥ نجوم', 'Pick a rating from 1 to 5 stars'))
      return
    }
    actions.reviewDrill(assignment.id, stars, comment.trim())
    toast({ tone: 'ok', title: t('أُرسل التقييم', 'Review sent'), body: t('يراه اللاعب وولي أمره الآن.', 'The player and their guardian can see it now.') })
  }
  return (
    <form onSubmit={submit} noValidate className="mt-3 space-y-3 border-t border-line pt-3">
      {assignment.submission && (
        <p className="flex items-center gap-2 rounded-xl border border-line bg-inset p-2.5 text-[12.5px]">
          <span className="grid size-9 place-items-center rounded-lg bg-navy text-emerald"><Play className="size-4" aria-hidden /></span>
          <span className="min-w-0 flex-1"><span className="block truncate font-bold" dir="ltr">{assignment.submission.fileName}</span><span className="text-ink-2"><FileVideo className="me-1 inline size-3.5" aria-hidden />{t('فيديو خاص من اللاعب (محاكاة)', 'Private video from the player (simulated)')} · <span className="num">{n(assignment.submission.sizeMb)} MB</span></span></span>
        </p>
      )}
      {ai && (
        <div className={cn('rounded-xl border p-3 text-[12.5px]', lowConfidence ? 'border-warning/40 bg-warning-soft' : 'border-cyan/30 bg-cyan-soft')}>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-bold">
            <Sparkles className="size-4" aria-hidden />
            {t('قراءة آلية مقترحة (محاكاة)', 'Suggested automatic read (simulated)')}
            <span className="num font-extrabold">{lowConfidence ? '—' : <>{n(ai.suggestedStars)}/{n(5)} · {t(`${n(ai.reps)} تكرارًا`, `${ai.reps} reps`)}</>}</span>
            <Badge tone={lowConfidence ? 'gold' : 'info'}>{t('الثقة', 'Confidence')} <span className="num">{n(Math.round(ai.confidence * 100))}%</span></Badge>
          </p>
          <p className="mt-1 text-ink-2">{tl(ai.note)}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {!lowConfidence && <Button type="button" size="sm" variant="secondary" onClick={() => { setStars(ai.suggestedStars); setError('') }}>{t('استخدم الاقتراح', 'Use the suggestion')}</Button>}
            <span className="text-[11.5px] text-ink-3">{t('للمدرب فقط — لا تراه الأسرة. تقييمك أنت هو الذي يُرسل.', 'Coach only — the family never sees it. Your own rating is what’s sent.')}</span>
          </div>
        </div>
      )}
      <fieldset>
        <legend className="text-[13px] font-bold">{t('تقييمك', 'Your rating')}</legend>
        <div className="mt-1 flex gap-1">
          {[1, 2, 3, 4, 5].map((v) => (
            <button key={v} type="button" aria-pressed={stars === v} aria-label={t(`${n(v)} من ٥`, `${v} of 5`)} onClick={() => { setStars(v); setError('') }} className="grid size-10 place-items-center rounded-xl hover:bg-surface-2">
              <Star className={cn('size-6', v <= stars ? 'fill-gold text-gold' : 'text-line-strong')} aria-hidden />
            </button>
          ))}
        </div>
        {error && <p role="alert" className="mt-1 text-[12px] font-semibold text-error-ink">{error}</p>}
      </fieldset>
      <Field label={t('تعليق للاعب وأسرته', 'A note for the player and family')} htmlFor={`c-${assignment.id}`} hint={t('جملة أو جملتان: ما الجيد، وما الخطوة التالية.', 'One or two lines: what went well, what comes next.')}>
        <Textarea id={`c-${assignment.id}`} dir="rtl" value={comment} onChange={(e) => setComment(e.target.value)} rows={2} />
      </Field>
      <Button type="submit" icon={CheckCircle2}>{t('أرسل التقييم', 'Send review')}</Button>
    </form>
  )
}

/** Coach home-drill desk: review the proof videos, then assign the next drill from the library. */
export default function CoachDrillsPage() {
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const status = useSigStatus()
  const toast = useToast()
  const [params] = useSearchParams()
  const teamIds = coachTeamIds(state)
  const squad = state.players.filter((p) => teamIds.includes(p.teamId) && p.status !== 'draft')
  const squadIds = new Set(squad.map((p) => p.id))
  const mine = state.drillAssignments.filter((a) => squadIds.has(a.playerId) && a.status !== 'withdrawn')
  const queue = mine.filter((a) => a.status === 'submitted')
  const recent = mine.filter((a) => a.status !== 'submitted').sort((a, b) => b.assignedAt.localeCompare(a.assignedAt)).slice(0, 6)

  const preselect = params.get('player')
  const focusParam = params.get('focus') as keyof Attributes | null
  const firstForFocus = focusParam ? state.drills.find((d) => d.focus === focusParam)?.id : undefined
  const [drillId, setDrillId] = useState(params.get('drill') ?? firstForFocus ?? state.drills[0]?.id ?? '')
  const [picked, setPicked] = useState<string[]>(preselect && sel.canReceiveDrill(state, preselect) ? [preselect] : [])
  const [dueOn, setDueOn] = useState(weekAfter(TODAY))
  const drill = sel.drill(state, drillId)

  // Suggested reason: the single picked player's latest coach note, otherwise the drill's focus skill.
  const suggestedReason = useMemo(() => {
    if (picked.length === 1) {
      const note = state.coachNotes.filter((c) => c.playerId === picked[0]).sort((a, b) => b.date.localeCompare(a.date))[0]
      if (note) return `من ملاحظتك: «${note.text}»`
    }
    return drill ? `تمرين لتحسين ${ATTR_LABEL[drill.focus].ar}` : ''
  }, [picked, drill, state.coachNotes])
  const [reason, setReason] = useState<string | null>(null)
  const shownReason = reason ?? suggestedReason
  const [errors, setErrors] = useState<Record<string, string>>({})

  const toggle = (id: string, on: boolean) => setPicked((cur) => (on ? [...new Set([...cur, id])] : cur.filter((x) => x !== id)))

  const assign = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!drill) errs.drill = t('اختر تمرينًا', 'Pick a drill')
    if (picked.length === 0) errs.players = t('اختر لاعبًا واحدًا على الأقل', 'Pick at least one player')
    if (!shownReason.trim()) errs.reason = t('اكتب لماذا اخترت هذا التمرين', 'Say why you chose this drill')
    if (dueOn < TODAY) errs.due = t('الموعد لا يكون في الماضي', 'The due date can’t be in the past')
    setErrors(errs)
    if (Object.keys(errs).length) return
    const count = actions.assignDrill({ drillId, playerIds: picked, dueOn, reason: { ar: shownReason.trim(), en: shownReason.trim() } })
    toast({ tone: 'ok', title: t(`أُسند التمرين إلى ${n(count)} لاعب`, `Drill assigned to ${count} player(s)`), body: t('وصل إشعار للاعب ولولي أمره.', 'The player and their guardian were notified.') })
    setPicked([])
    setReason(null)
  }

  return (
    <StageGate requiredRoles={['coach', 'academy_owner']}>
      <div className="space-y-6">
        <SpotlightHero
          status={status}
          compact
          eyebrow={t('مركز التدريب · تمارين البيت', 'Training center · Home drills')}
          title={t('تمارين البيت', 'Home drills')}
          subtitle={t('اختر التمرين من ملاحظتك، اللاعب يصوّر نفسه بالموبايل، وأنت تقيّم. الأسرة ترى التقدّم.', 'Pick the drill from your note, the player films it on a phone, you review it. The family sees the progress.')}
          stats={[
            { label: t('بانتظار تقييمك', 'Waiting for you'), value: n(queue.length) },
            { label: t('قيد التنفيذ', 'In progress'), value: n(mine.filter((a) => a.status === 'assigned').length) },
            { label: t('قُيّمت', 'Reviewed'), value: n(mine.filter((a) => a.status === 'reviewed').length) },
          ]}
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="min-w-0 space-y-6">
            <StageSection id="queue-h" kicker={t('الخطوة ٣', 'Step 3')} title={t('بانتظار تقييمك', 'Waiting for your review')} meaning={t('شاهد الفيديو، قيّمه، واكتب ملاحظة قصيرة.', 'Watch the video, rate it, leave a short note.')}>
              {queue.length === 0 ? (
                <EmptyState compact icon={Inbox} title={t('لا فيديوهات جديدة', 'No new videos')} body={t('عندما يرسل لاعب تمرينه يظهر هنا.', 'When a player sends a drill it shows up here.')} />
              ) : (
                <ul className="space-y-3">
                  {queue.map((a) => {
                    const p = sel.player(state, a.playerId)
                    return (
                      <li key={a.id}>
                        <div className="mb-2 flex items-center gap-2 text-[13px] font-bold">
                          {p && <Avatar name={p.name.en} hue={p.hue} size={28} />}
                          {tl(p?.name)}
                        </div>
                        <DrillCard assignment={a} audience="other" footer={<ReviewForm assignment={a} />} />
                      </li>
                    )
                  })}
                </ul>
              )}
            </StageSection>

            <StageSection id="recent-h" kicker={t('السجل', 'History')} title={t('آخر التمارين', 'Recent drills')}>
              {recent.length === 0 ? (
                <p className="text-[13px] text-ink-2">{t('لا تمارين بعد.', 'No drills yet.')}</p>
              ) : (
                <ul className="grid gap-3 2xl:grid-cols-2">
                  {recent.map((a) => (
                    <li key={a.id}>
                      <p className="mb-1.5 text-[12.5px] font-bold text-ink-2">{tl(sel.player(state, a.playerId)?.name)}</p>
                      <DrillCard assignment={a} audience="other" className="h-full" />
                    </li>
                  ))}
                </ul>
              )}
            </StageSection>
          </div>

          <aside className="min-w-0 space-y-4">
            <StageSection id="assign-h" kicker={t('الخطوة ١', 'Step 1')} title={t('أعطِ تمرينًا', 'Set a drill')}>
              <form onSubmit={assign} noValidate className="space-y-4">
                <Field label={t('التمرين', 'Drill')} htmlFor="drill" required error={errors.drill}>
                  <Select id="drill" value={drillId} onChange={(e) => { setDrillId(e.target.value); setReason(null) }} options={state.drills.map((d) => ({ value: d.id, label: `${tl(d.title)} · ${tl(ATTR_LABEL[d.focus])}` }))} />
                </Field>
                {drill && (
                  <p className="rounded-xl bg-inset p-3 text-[12.5px] text-ink-2">{tl(drill.howTo)} <span className="font-bold text-ink">{tl(drill.target)}</span></p>
                )}
                <fieldset>
                  <legend className="text-[13px] font-bold">{t('لمن؟', 'For whom?')} <span className="text-error" aria-hidden>*</span></legend>
                  <ul className="mt-2 max-h-64 space-y-2 overflow-y-auto pe-1">
                    {squad.map((p) => {
                      const ok = sel.canReceiveDrill(state, p.id)
                      return (
                        <li key={p.id}>
                          <Checkbox
                            checked={picked.includes(p.id)}
                            disabled={!ok}
                            onChange={(v) => { toggle(p.id, v); setReason(null) }}
                            label={<>{tl(p.name)} <span className="text-ink-3 num">#{p.jersey}</span></>}
                            description={ok ? tl(sel.team(state, p.teamId)?.name) : <span className="inline-flex items-center gap-1 text-warning-ink"><ShieldAlert className="size-3.5" aria-hidden />{t('بانتظار موافقة ولي الأمر على الملف', 'Waiting for guardian profile consent')}</span>}
                          />
                        </li>
                      )
                    })}
                  </ul>
                  {errors.players && <p role="alert" className="mt-1 text-[12px] font-semibold text-error-ink">{errors.players}</p>}
                </fieldset>
                <Field label={t('لماذا هذا التمرين؟', 'Why this drill?')} htmlFor="reason" required error={errors.reason} hint={reason === null ? t('مقترح من آخر ملاحظة لك — يمكنك تعديله', 'Suggested from your latest note — you can edit it') : undefined}>
                  <Textarea id="reason" dir="rtl" rows={2} value={shownReason} onChange={(e) => setReason(e.target.value)} />
                </Field>
                <Field label={t('الموعد', 'Due')} htmlFor="due" error={errors.due}>
                  <DateField id="due" value={dueOn} onChange={(e) => setDueOn(e.target.value)} />
                </Field>
                <Button type="submit" block icon={Send}>{picked.length > 1 ? t(`أرسل إلى ${n(picked.length)} لاعبين`, `Send to ${picked.length} players`) : t('أرسل التمرين', 'Send drill')}</Button>
              </form>
            </StageSection>
            <Callout tone="ok" icon={Lock} title={t('خاص بالأسرة والأكاديمية', 'Private to family and academy')}>
              {t('فيديوهات التمارين لا تُنشر أبدًا، وتُحذف فورًا إذا سحب ولي الأمر الموافقة.', 'Drill videos are never published, and are deleted at once if the guardian withdraws consent.')}
            </Callout>
            <p className="flex items-center gap-1.5 text-[11.5px] text-ink-3"><Dumbbell className="size-3.5" aria-hidden />{t('التقييم بالذكاء الاصطناعي لاحقًا — التقييم الآن من المدرب.', 'AI scoring comes later — today the coach reviews.')}</p>
            <Badge tone="neutral">{t(`${n(state.drills.length)} تمارين في المكتبة`, `${state.drills.length} drills in the library`)}</Badge>
          </aside>
        </div>
      </div>
    </StageGate>
  )
}
