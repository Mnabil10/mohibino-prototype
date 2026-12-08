import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Activity, AlertTriangle, ArrowRight, BatteryWarning, ClipboardCheck, ClipboardPen, Dumbbell, FileBarChart, Gauge, Inbox, NotebookPen, Scissors, ShieldAlert, Smartphone, Star, UserX, Users } from 'lucide-react'
import { Avatar, Button, Field, LinkButton, Select, Textarea, cn } from '../../components/ui/primitives'
import { useToast } from '../../components/ui/feedback'
import { MatchdayTimeline, MeaningStat, ProgressStory, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { useSpotlightMoment } from '../../components/signature/moment'
import { l, useI18n, type L } from '../../lib/i18n'
import { POSITION_LABEL } from '../../lib/seed'
import { ROLES } from '../../lib/roles'
import { useStore } from '../../lib/store'
import { DrillCard } from '../../components/signature/drills'
import { ATTR_KEYS, ATTR_LABEL, matchdayFor, rating, seasonStartAttributes, squadReadiness, type ReadinessFlag } from '../../lib/experience'
import type { CoachNote, Player } from '../../lib/types'
import { coachTeamIds } from './coachScope'
import { useShowLater } from '../../lib/mvp'

const FLAG: Record<ReadinessFlag, { label: L; meaning: L; cls: string; rank: number }> = {
  load: { label: l('حمل مرتفع', 'High load'), meaning: l('خفّف الشدة اليوم لتجنّب الإصابة.', 'Reduce intensity today to avoid injury.'), cls: 'bg-error-soft text-error-ink', rank: 0 },
  watch: { label: l('حضور منخفض', 'Low attendance'), meaning: l('تواصل مع الأكاديمية لمعرفة السبب.', 'Check in with the academy about the reason.'), cls: 'bg-warning-soft text-warning-ink', rank: 1 },
  eval: { label: l('يحتاج تقييمًا', 'Needs assessment'), meaning: l('آخر تقييم قبل أكثر من أسبوعين.', 'Last assessment is over two weeks old.'), cls: 'bg-cyan-soft text-cyan-ink', rank: 2 },
  ready: { label: l('جاهز', 'Ready'), meaning: l('جاهز للحمل الكامل.', 'Ready for full load.'), cls: 'bg-emerald-soft text-emerald-ink', rank: 3 },
}

const CATEGORIES: { value: CoachNote['category']; label: L }[] = [
  { value: 'technical', label: l('فني', 'Technical') },
  { value: 'tactical', label: l('تكتيكي', 'Tactical') },
  { value: 'physical', label: l('بدني', 'Physical') },
  { value: 'mental', label: l('ذهني', 'Mental') },
]

/** Coach Training Command Center — North Star #6. */
export default function CoachDashboardPage() {
  const { state, actions } = useStore()
  const { t, tl, n, d } = useI18n()
  // Team performance (#22) is folded into this dashboard in the MVP; its own page is a later feature.
  const showLater = useShowLater()
  const toast = useToast()
  const { celebrate } = useSpotlightMoment()
  const status = useSigStatus()
  const formRef = useRef<HTMLFormElement>(null)

  const teamIds = coachTeamIds(state)
  const teams = state.teams.filter((x) => teamIds.includes(x.id))
  const mainTeam = teams[0]
  const board = squadReadiness(state, teamIds).sort((a, b) => FLAG[a.flag].rank - FLAG[b.flag].rank)
  const squad = board.map((r) => r.p)
  const todaysSquad = board.filter((r) => r.p.teamId === mainTeam?.id)
  const review = state.videos.filter((v) => teamIds.includes(v.teamId) && v.status === 'review')
  const suggestedOf = (videoId: string) => state.clips.filter((c) => c.videoId === videoId && c.status === 'suggested').length
  const suggested = review.reduce((s, v) => s + suggestedOf(v.id), 0)
  const evalQueue = board.filter((r) => r.needsEval)
  const coverage = squad.length ? Math.round(((squad.length - evalQueue.length) / squad.length) * 100) : 0
  const notes = state.coachNotes.filter((c) => squad.some((p) => p.id === c.playerId)).sort((a, b) => b.date.localeCompare(a.date))

  // Matchday from the coach's point of view: player-only links are rewritten.
  const schedule = mainTeam
    ? matchdayFor(state, mainTeam.id).map((it) =>
        it.kind === 'evaluation' ? { ...it, focus: l('يُضاف إلى تقارير التطور', 'Feeds the development reports'), to: '/coach/notes' } : it.kind === 'deadline' ? { ...it, title: l('آخر موعد لموافقات البطولة', 'Cup consent deadline'), to: undefined } : it,
      )
    : []
  const today = schedule[0]
  const nextMatch = schedule.find((s) => s.kind === 'match')

  // Before → after: team rating at season start vs now, and the top improvers.
  const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : 0)
  const teamStart = avg(squad.map((p) => rating(p, seasonStartAttributes(p))))
  const teamNow = avg(squad.map((p) => rating(p)))
  const improvers = [...board].sort((a, b) => b.level.seasonGain - a.level.seasonGain).slice(0, 3)

  const highLoad = board.filter((r) => r.flag === 'load')
  const lowAttendance = board.filter((r) => r.attendance < 78)
  const noPublish = squad.filter((p) => !p.consent.publishing)
  const alerts = [
    highLoad.length > 0 && { id: 'load', icon: BatteryWarning, tone: 'err' as const, title: t(`${n(highLoad.length)} لاعب بحمل مرتفع`, `${highLoad.length} player(s) on high load`), body: t(`${highLoad.map((r) => r.p.name.ar.split(' ')[0]).join('، ')} — خفّف الشدة في حصة اليوم.`, `${highLoad.map((r) => r.p.name.en.split(' ')[0]).join(', ')} — lower today’s intensity.`), to: `/coach/players/${highLoad[0].p.id}/report` },
    noPublish.length > 0 && { id: 'consent', icon: ShieldAlert, tone: 'warn' as const, title: t(`${n(noPublish.length)} لاعب بلا موافقة نشر`, `${noPublish.length} player(s) without publishing consent`), body: t('لقطاتهم لن تُنشر حتى توافق أسرهم — اعتمدها للتقييم الداخلي فقط.', 'Their clips can’t be published until families consent — approve them for internal assessment only.'), to: '/coach/clips' },
    lowAttendance.length > 0 && { id: 'att', icon: UserX, tone: 'warn' as const, title: t(`${n(lowAttendance.length)} لاعب بحضور أقل من ٧٨٪`, `${lowAttendance.length} player(s) below 78% attendance`), body: t('تابع مع الأكاديمية قبل أن يتأثر تطورهم.', 'Follow up with the academy before it affects their development.'), to: `/coach/players/${lowAttendance[0].p.id}/report` },
  ].filter(Boolean) as { id: string; icon: typeof AlertTriangle; tone: 'err' | 'warn'; title: string; body: string; to: string }[]

  /* Quick feedback capture */
  const [playerId, setPlayerId] = useState(evalQueue[0]?.p.id ?? squad[0]?.id ?? '')
  const [category, setCategory] = useState<CoachNote['category']>('technical')
  const [score, setScore] = useState(4)
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  const startEval = (id: string) => {
    setPlayerId(id)
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    requestAnimationFrame(() => formRef.current?.querySelector('textarea')?.focus())
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const p = squad.find((x) => x.id === playerId)
    if (!p) return
    if (text.trim().length < 8) { setError(t('اكتب ملاحظة واضحة من ٨ أحرف على الأقل.', 'Write a clear note of at least 8 characters.')); return }
    setError('')
    actions.addCoachNote({ playerId: p.id, category, rating: score, text: text.trim() })
    setText('')
    toast({ tone: 'ok', title: t(`حُفظ تقييم ${p.name.ar}`, `Assessment saved for ${p.name.en}`), body: t('أُضيف إلى تقرير تطوره وجواز موهبته.', 'Added to the development report and Talent Passport.') })
    if (!state.experience.seenMoments.includes('first-evaluation')) {
      actions.markMomentSeen('first-evaluation')
      celebrate({
        id: 'first-evaluation',
        kind: 'evaluation',
        eyebrow: t('تقييم مكتمل', 'Assessment complete'),
        title: t(`أنت تصنع ${p.name.ar.split(' ')[0]}`, `You’re shaping ${p.name.en.split(' ')[0]}`),
        body: t('تقييمك أصبح دليلًا موثّقًا في رحلته — يراه اللاعب وأسرته.', 'Your assessment is now verified evidence on his journey — seen by the player and family.'),
        identity: { name: tl(p.name), jersey: p.jersey, hue: p.hue, caption: tl(POSITION_LABEL[p.position]) },
        next: { label: t('التقييم التالي', 'Next assessment'), to: '/coach' },
      })
    }
  }

  const coachFirst = tl(ROLES.coach.persona)
  const squadIds = new Set(state.players.filter((p) => teamIds.includes(p.teamId)).map((p) => p.id))
  const myDrills = state.drillAssignments.filter((a) => squadIds.has(a.playerId) && a.status !== 'withdrawn')
  const drillQueue = myDrills.filter((a) => a.status === 'submitted')
  const drillsOpen = myDrills.filter((a) => a.status === 'assigned').length
  const drillsDone = myDrills.filter((a) => a.status === 'reviewed').length

  return (
    <StageGate requiredRoles={['coach']}>
      <div className="space-y-6">
        <SpotlightHero
          status={status}
          identity={<span className="grid size-[84px] place-items-center rounded-[28%] border border-white/20 bg-[linear-gradient(150deg,var(--color-cyan),var(--color-navy-2))] text-white shadow-[var(--shadow-pop)]"><ClipboardPen className="size-9" aria-hidden /></span>}
          eyebrow={t(`مركز التدريب · ${teams.map((x) => x.ageGroup).join(' · ')}`, `Training Command Center · ${teams.map((x) => x.ageGroup).join(' · ')}`)}
          title={t(`${coachFirst}، أنت تصنع لاعبين`, `${coachFirst}, you’re shaping players`)}
          subtitle={today ? t(`اليوم ${today.time} — ${today.title.ar} · ${today.place.ar}`, `Today ${today.time} — ${today.title.en} · ${today.place.en}`) : undefined}
          objective={{
            label: t('أولويتك الآن', 'Your priority now'),
            title: suggested > 0 ? t(`${n(suggested)} لقطة تنتظر اعتمادك · ${n(evalQueue.length)} لاعب في قائمة التقييم`, `${suggested} clips await your review · ${evalQueue.length} players in the evaluation queue`) : t(`${n(evalQueue.length)} لاعب في قائمة التقييم`, `${evalQueue.length} players in the evaluation queue`),
            cta: <LinkButton to={review[0] ? `/coach/clips/${review[0].id}` : '/coach/clips'} size="sm" iconEnd={ArrowRight}>{t('ابدأ المراجعة', 'Start reviewing')}</LinkButton>,
          }}
          stats={[
            { label: t('تشكيلة اليوم', 'Today’s squad'), value: n(todaysSquad.length), hint: t(`${n(todaysSquad.filter((r) => r.flag === 'ready').length)} جاهزون للحمل الكامل`, `${todaysSquad.filter((r) => r.flag === 'ready').length} ready for full load`) },
            { label: t('تغطية التقييم', 'Assessment coverage'), value: `${n(coverage)}%`, hint: t('لاعبون لديهم تقييم حديث', 'players with a recent assessment') },
            { label: t('تطور الفريق', 'Team progress'), value: <>{n(teamNow)} <span className="text-[12px] text-emerald-ink">+{n(Math.round((teamNow - teamStart) * 10) / 10)}</span></>, hint: t('متوسط تقييم المراكز منذ بداية الموسم', 'avg position rating since season start') },
            { label: t('المباراة القادمة', 'Next match'), value: nextMatch ? d(nextMatch.date) : '—', hint: nextMatch ? tl(nextMatch.title) : undefined },
          ]}
          actions={
            <>
              <LinkButton to="/coach/upload" variant="outline-light" size="sm" icon={Smartphone}>{t('صوّر وارفع مباراة', 'Film & upload a match')}</LinkButton>
              <LinkButton to="/coach/drills" variant="outline-light" size="sm" icon={Dumbbell}>{t('تمارين البيت', 'Home drills')}</LinkButton>
              {showLater && <LinkButton to="/coach/performance" variant="outline-light" size="sm" icon={Activity}>{t('قصة الفريق', 'Team progress')}</LinkButton>}
              <LinkButton to="/coach/notes" variant="outline-light" size="sm" icon={NotebookPen}>{t('سجل التقييمات', 'Assessment history')}</LinkButton>
            </>
          }
          aside={
            today && (
              <div className="w-[220px] rounded-3xl border border-white/15 bg-night/50 p-4 text-center">
                <p className="text-[11.5px] font-extrabold text-cyan-ink">{t('الحصة القادمة', 'Next session')}</p>
                <p className="mt-1 font-en text-[44px] font-black leading-none num" dir="ltr">{today.time}</p>
                <p className="mt-2 text-[13px] font-bold text-white/85">{tl(mainTeam?.name)}</p>
                <p className="text-[12px] text-white/60">{t(`${n(drillQueue.length)} تمرين بيت بانتظار تقييمك`, `${drillQueue.length} home drill(s) awaiting review`)}</p>
              </div>
            )
          }
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            {/* Home drills */}
            <StageSection
              id="plan-h"
              kicker={t('تمارين البيت', 'Home drills')}
              title={drillQueue.length ? t(`${n(drillQueue.length)} فيديو تمرين بانتظار تقييمك`, `${drillQueue.length} drill video(s) waiting for you`) : t('تمارين البيت', 'Home drills')}
              meaning={t('أنت تعطي التمرين من ملاحظتك، اللاعب يصوّر نفسه، وأنت تقيّم — والأسرة ترى.', 'You set the drill from your note, the player films it, you review — and the family sees.')}
              action={<LinkButton to="/coach/drills" size="sm" variant="secondary" iconEnd={ArrowRight}>{t('كل التمارين', 'All drills')}</LinkButton>}
            >
              <SigFrame status={status}>
                <ul className="mb-4 flex flex-wrap gap-2 text-[11.5px]">
                  <li className="rounded-full bg-gold-soft px-2.5 py-1 font-bold text-gold-ink">{t('بانتظار تقييمك', 'Waiting for you')} · <span className="num">{n(drillQueue.length)}</span></li>
                  <li className="rounded-full bg-cyan-soft px-2.5 py-1 font-bold text-cyan-ink">{t('لم يصوّر بعد', 'Not filmed yet')} · <span className="num">{n(drillsOpen)}</span></li>
                  <li className="rounded-full bg-emerald-soft px-2.5 py-1 font-bold text-emerald-ink">{t('قُيّمت', 'Reviewed')} · <span className="num">{n(drillsDone)}</span></li>
                </ul>
                {drillQueue.length === 0 ? (
                  <p className="flex items-center gap-2 rounded-2xl border border-line bg-surface-2 p-3.5 text-[13px] text-ink-2"><Inbox className="size-4 shrink-0" aria-hidden />{t('لا فيديوهات جديدة. أعطِ تمرينًا لمن يحتاجه من قائمة التقييم.', 'No new videos. Set a drill for someone in the evaluation queue.')}</p>
                ) : (
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {drillQueue.slice(0, 2).map((a) => (
                      <li key={a.id}>
                        <p className="mb-1.5 text-[12.5px] font-bold text-ink-2">{tl(state.players.find((p) => p.id === a.playerId)?.name)}</p>
                        <DrillCard assignment={a} audience="other" to="/coach/drills" className="h-full" />
                      </li>
                    ))}
                  </ul>
                )}
              </SigFrame>
            </StageSection>

            {/* Readiness board */}
            <StageSection id="ready-h" kicker={t('جاهزية اللاعبين', 'Player readiness')} title={t('من جاهز، ومن يحتاجك اليوم؟', 'Who’s ready, and who needs you today?')} meaning={t('الحضور والحمل من آخر ٤ أسابيع؛ الأولوية لمن يحتاج تدخّلك.', 'Attendance and load from the last 4 weeks; those who need you come first.')}>
              <SigFrame status={status} empty={{ icon: Users, title: t('لم تُسند لك فرق بعد', 'No teams assigned yet'), body: t('عندما تسند لك الأكاديمية فريقًا تظهر جاهزية لاعبيه هنا.', 'When the academy assigns you a team, its readiness appears here.') }}>
                <ul className="mb-4 flex flex-wrap gap-2 text-[11.5px]">
                  {(Object.keys(FLAG) as ReadinessFlag[]).sort((a, b) => FLAG[a].rank - FLAG[b].rank).map((f) => (
                    <li key={f} className={cn('rounded-full px-2.5 py-1 font-bold', FLAG[f].cls)}>
                      {tl(FLAG[f].label)} · <span className="num">{n(board.filter((r) => r.flag === f).length)}</span>
                    </li>
                  ))}
                </ul>
                <ul className="divide-y divide-line">
                  {board.slice(0, 8).map((r) => (
                    <li key={r.p.id} className="flex flex-wrap items-center gap-3 py-3 sm:flex-nowrap">
                      <Link to={`/coach/players/${r.p.id}/report`} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl">
                        <Avatar name={r.p.name.en} hue={r.p.hue} size={38} />
                        <span className="min-w-0">
                          <span className="block truncate text-[14px] font-extrabold">{tl(r.p.name)}</span>
                          <span className="block truncate text-[12px] text-ink-2">{tl(POSITION_LABEL[r.p.position])} · {tl(r.level.level.name)}</span>
                        </span>
                      </Link>
                      <div className="flex w-full items-center gap-4 sm:w-auto">
                        <Meter label={t('الحضور', 'Attendance')} value={r.attendance} warn={r.attendance < 78} />
                        <Meter label={t('الحمل', 'Load')} value={r.load} warn={r.load > 92} />
                        <div className="ms-auto min-w-[120px] text-end sm:ms-0">
                          <span className={cn('inline-block rounded-full px-2 py-0.5 text-[11.5px] font-extrabold', FLAG[r.flag].cls)}>{tl(FLAG[r.flag].label)}</span>
                          <p className="mt-0.5 text-[11px] leading-snug text-ink-3">{tl(FLAG[r.flag].meaning)}</p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </SigFrame>
            </StageSection>

            {/* Evaluation queue */}
            <StageSection id="queue-h" kicker={t('قائمة التقييم', 'Evaluation queue')} title={t('ما ينتظر حكمك', 'Waiting on your judgement')} meaning={t('لا تُنشر أي لقطة ولا يكتمل أي تقييم دون اعتمادك.', 'No clip is published and no assessment completes without you.')} action={<LinkButton to="/coach/clips" size="sm" variant="secondary" icon={Scissors}>{t('كل الفيديوهات', 'All videos')}</LinkButton>}>
              <SigFrame status={status} empty={{ icon: ClipboardCheck, title: t('القائمة فارغة — عمل رائع', 'Queue is clear — great work'), body: t('عند رفع مباراة جديدة تظهر لقطاتها المقترحة هنا للمراجعة.', 'When a new match is uploaded, its suggested clips appear here for review.') }}>
                <div className="grid gap-4 xl:grid-cols-2">
                  <div>
                    <p className="mb-2 text-[12.5px] font-extrabold text-ink-2">{t('لقطات مقترحة من الذكاء الاصطناعي', 'AI-suggested clips')}</p>
                    {review.length === 0 ? (
                      <p className="rounded-2xl border border-dashed border-line-strong p-4 text-[12.5px] text-ink-2">{t('لا مباريات بانتظار المراجعة.', 'No matches waiting for review.')}</p>
                    ) : (
                      <ul className="space-y-2">
                        {review.map((v) => (
                          <li key={v.id}>
                            <Link to={`/coach/clips/${v.id}`} className="group flex items-center gap-3 rounded-2xl border border-line bg-surface-2 p-3 hover:border-cyan/50">
                              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gold-soft text-gold"><Scissors className="size-5" aria-hidden /></span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[13.5px] font-extrabold">{tl(v.title)}</span>
                                <span className="block text-[12px] text-ink-2">{t(`${n(suggestedOf(v.id))} لقطة مقترحة · ${d(v.date)}`, `${suggestedOf(v.id)} suggested clips · ${d(v.date)}`)}</span>
                              </span>
                              <ArrowRight className="size-4 shrink-0 text-ink-3 rtl:-scale-x-100" aria-hidden />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div>
                    <p className="mb-2 text-[12.5px] font-extrabold text-ink-2">{t('لاعبون يحتاجون تقييمًا', 'Players needing assessment')}</p>
                    <ul className="space-y-2">
                      {evalQueue.slice(0, 5).map((r) => (
                        <li key={r.p.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface-2 p-2.5">
                          <Avatar name={r.p.name.en} hue={r.p.hue} size={34} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-extrabold">{tl(r.p.name)}</span>
                            <span className="block text-[11.5px] text-ink-3">{r.lastNote ? t(`آخر تقييم ${d(r.lastNote.date)}`, `Last assessed ${d(r.lastNote.date)}`) : t('لا تقييم هذا الموسم', 'No assessment this season')}</span>
                          </span>
                          <Button size="sm" variant="secondary" onClick={() => startEval(r.p.id)}>{t('قيّم الآن', 'Assess now')}</Button>
                        </li>
                      ))}
                      {evalQueue.length === 0 && <li className="text-[12.5px] text-ink-2">{t('كل لاعبيك لديهم تقييم حديث.', 'All your players have a recent assessment.')}</li>}
                    </ul>
                  </div>
                </div>
              </SigFrame>
            </StageSection>

            {/* Before → after */}
            <StageSection id="trend-h" kicker={t('قبل وبعد', 'Before → after')} title={t('كيف تغيّر لاعبوك هذا الموسم', 'How your players changed this season')} meaning={t('متوسط تقييم المراكز للفريق، وأكثر ثلاثة لاعبين تطورًا.', 'Team average position rating, and the three biggest improvers.')} action={showLater ? <LinkButton to="/coach/performance" size="sm" variant="secondary" iconEnd={ArrowRight}>{t('قصة الفريق', 'Team progress')}</LinkButton> : undefined}>
              <ProgressStory
                status={status}
                from={{ label: t('بداية الموسم', 'Season start'), value: n(teamStart) }}
                to={{ label: t('الآن', 'Now'), value: n(teamNow) }}
                chapters={improvers.map((r, i) => ({
                  id: r.p.id,
                  date: r.p.development[0]?.date ?? '2026-11-10',
                  tone: i === 0 ? 'gold' : 'cyan',
                  title: <Link to={`/coach/players/${r.p.id}/report`} className="hover:underline">{tl(r.p.name)}</Link>,
                  badge: <span className="rounded-full bg-emerald-soft px-2 py-0.5 text-[11px] font-extrabold text-emerald-ink num">+{n(r.level.seasonGain)}</span>,
                  note: `${tl(POSITION_LABEL[r.p.position])} · ${tl(r.level.level.name)}`,
                  deltas: topGains(r.p).map((g) => ({ label: tl(ATTR_LABEL[g.k]), value: g.v })),
                }))}
              />
            </StageSection>
          </div>

          <aside className="min-w-0 space-y-6" aria-label={t('إجراءات المدرب', 'Coach actions')}>
            {/* Quick feedback */}
            <StageSection id="quick-h" kicker={t('تقييم سريع', 'Quick feedback')} title={t('سجّل ملاحظة في أقل من دقيقة', 'Capture a note in under a minute')} meaning={t('تصل للاعب وأسرته فورًا وتُضاف لتقرير تطوره.', 'Reaches the player and family instantly and joins the development report.')}>
              <form ref={formRef} onSubmit={submit} className="space-y-3" noValidate>
                <Field label={t('اللاعب', 'Player')} htmlFor="qf-player">
                  <Select id="qf-player" value={playerId} onChange={(e) => setPlayerId(e.target.value)} options={squad.map((p) => ({ value: p.id, label: `${tl(p.name)} · ${tl(POSITION_LABEL[p.position])}` }))} />
                </Field>
                <Field label={t('المجال', 'Area')} htmlFor="qf-cat">
                  <Select id="qf-cat" value={category} onChange={(e) => setCategory(e.target.value as CoachNote['category'])} options={CATEGORIES.map((c) => ({ value: c.value, label: tl(c.label) }))} />
                </Field>
                <fieldset>
                  <legend className="mb-1.5 text-[13px] font-bold">{t('التقييم', 'Rating')}</legend>
                  <div className="flex gap-1.5" role="radiogroup" aria-label={t('التقييم من ١ إلى ٥', 'Rating from 1 to 5')}>
                    {[1, 2, 3, 4, 5].map((v) => (
                      <button key={v} type="button" role="radio" aria-checked={score === v} aria-label={t(`${v} من ٥`, `${v} of 5`)} onClick={() => setScore(v)} className={cn('grid size-10 place-items-center rounded-xl border transition-colors', v <= score ? 'border-gold/60 bg-gold-soft text-gold' : 'border-line bg-surface-2 text-ink-3 hover:border-line-strong')}>
                        <Star className={cn('size-4', v <= score && 'fill-current')} aria-hidden />
                      </button>
                    ))}
                  </div>
                </fieldset>
                <Field label={t('الملاحظة', 'Note')} htmlFor="qf-note" error={error} hint={t('ملاحظة واحدة قابلة للتطبيق في الحصة القادمة.', 'One note the player can apply next session.')}>
                  <Textarea id="qf-note" value={text} onChange={(e) => setText(e.target.value)} aria-invalid={!!error} placeholder={t('مثال: ممتاز في التحول، يحتاج لرفع الرأس قبل التمرير.', 'e.g. Excellent in transition; lift your head before passing.')} />
                </Field>
                <Button type="submit" block icon={ClipboardCheck}>{t('احفظ التقييم', 'Save assessment')}</Button>
              </form>
            </StageSection>

            {/* Alerts */}
            <StageSection id="alerts-h" kicker={t('تنبيهات', 'Alerts')} title={t('يحتاج تدخّلك', 'Needs your action')}>
              <SigFrame status={status} empty={{ icon: Gauge, title: t('لا تنبيهات', 'No alerts'), body: t('سنخبرك عند ارتفاع الحمل أو غياب موافقة.', 'We’ll tell you when load rises or consent is missing.') }}>
                {alerts.length === 0 ? (
                  <p className="text-[13px] text-ink-2">{t('كل شيء على المسار الصحيح.', 'Everything is on track.')}</p>
                ) : (
                  <ul className="space-y-2.5">
                    {alerts.map((a) => (
                      <li key={a.id}>
                        <Link to={a.to} className={cn('flex items-start gap-3 rounded-2xl border p-3 transition-colors', a.tone === 'err' ? 'border-error/30 bg-error-soft hover:border-error/60' : 'border-warning/30 bg-warning-soft hover:border-warning/60')}>
                          <a.icon className={cn('mt-0.5 size-5 shrink-0', a.tone === 'err' ? 'text-error-ink' : 'text-warning-ink')} aria-hidden />
                          <span className="min-w-0">
                            <span className="block text-[13px] font-extrabold">{a.title}</span>
                            <span className="block text-[12px] text-ink-2">{a.body}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </SigFrame>
            </StageSection>

            <StageSection id="week-h" kicker={t('الجدول', 'Session timeline')} title={t('أسبوع الفريق', 'The team’s week')}>
              <MatchdayTimeline items={schedule} status={status} />
            </StageSection>

            <StageSection id="notes-h" kicker={t('آخر الملاحظات', 'Latest notes')} title={t('ما قلته للاعبين', 'What you told your players')} action={<LinkButton to="/coach/notes" size="sm" variant="ghost">{t('الكل', 'All')}</LinkButton>}>
              <ul className="space-y-2.5">
                {notes.slice(0, 3).map((c) => {
                  const p = squad.find((x) => x.id === c.playerId)
                  return (
                    <li key={c.id} className="rounded-2xl border border-line bg-surface-2 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[13px] font-extrabold">{tl(p?.name)}</span>
                        <span className="flex shrink-0" aria-label={t(`${c.rating} من ٥`, `${c.rating} of 5`)}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={cn('size-3', i < c.rating ? 'fill-gold text-gold' : 'text-line-strong')} aria-hidden />)}</span>
                      </div>
                      <p className="mt-1 text-[12.5px] text-ink-2" dir="auto">{c.text}</p>
                      <p className="mt-1 text-[11px] text-ink-3">{d(c.date)}</p>
                    </li>
                  )
                })}
                {notes.length === 0 && <li className="text-[12.5px] text-ink-2">{t('أول ملاحظة تكتبها تظهر هنا.', 'Your first note appears here.')}</li>}
              </ul>
              <div className="mt-3 flex flex-wrap gap-2">
                <LinkButton to={`/coach/players/${squad[0]?.id ?? 'p-salman'}/report`} size="sm" variant="secondary" icon={FileBarChart}>{t('تقرير تطور', 'Development report')}</LinkButton>
              </div>
            </StageSection>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
              <MeaningStat icon={Users} tone="cyan" label={t('لاعبوك', 'Your players')} value={n(squad.length)} meaning={t(`في ${n(teams.length)} فرق تحت إشرافك`, `across ${teams.length} teams you coach`)} />
              <MeaningStat icon={NotebookPen} tone="emerald" label={t('تقييمات موثّقة', 'Verified assessments')} value={n(notes.length)} meaning={t('كل تقييم فصل في قصة تطور اللاعب', 'each one is a chapter in a player’s progress story')} />
            </div>
          </aside>
        </div>
      </div>
    </StageGate>
  )
}

function topGains(p: Player) {
  const start = seasonStartAttributes(p)
  return ATTR_KEYS.map((k) => ({ k, v: p.attributes[k] - start[k] })).filter((g) => g.v > 0).sort((a, b) => b.v - a.v).slice(0, 3)
}

function Meter({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  const { n } = useI18n()
  return (
    <div className="w-20">
      <div className="flex justify-between text-[10.5px] font-bold text-ink-3"><span>{label}</span><span className={cn('num', warn ? 'text-warning-ink' : 'text-ink-2')}>{n(value)}%</span></div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className={cn('h-full rounded-full', warn ? 'bg-warning' : 'bg-cyan')} style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}
