import { useState } from 'react'
import { Link } from 'react-router'
import { Activity, ArrowRight, Clock, Goal, HeartPulse, Percent, TrendingUp, Trophy, Users } from 'lucide-react'
import { Avatar, Badge, Field, Select, cn } from '../../components/ui/primitives'
import { EmptyState } from '../../components/ui/feedback'
import { AttributeBars, BarChart } from '../../components/ui/data'
import { MeaningStat, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import { ATTR_KEYS, ATTR_LABEL, rating, seasonStartAttributes, squadReadiness, type ReadinessFlag } from '../../lib/experience'
import { coachTeamIds } from './coachScope'

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : 0)

/** Team progress story — how the squad changed, who improved most, who needs the coach. */
export default function PerformancePage() {
  const { state } = useStore()
  const { t, tl, n } = useI18n()
  const status = useSigStatus()
  const teamIds = coachTeamIds(state)
  const teams = state.teams.filter((x) => teamIds.includes(x.id))
  const [teamId, setTeamId] = useState(teams.find((x) => x.id === 't-u15')?.id ?? teams[0]?.id ?? '')
  const team = teams.find((x) => x.id === teamId)
  const squad = state.players.filter((p) => p.teamId === teamId)
  const readiness = squadReadiness(state, team ? [team.id] : [])
  const played = team ? team.record.w + team.record.d + team.record.l : 0
  const points = team ? team.record.w * 3 + team.record.d : 0
  const ratingNow = avg(squad.map((p) => rating(p)))
  const ratingStart = avg(squad.map((p) => rating(p, seasonStartAttributes(p))))
  const improvers = squad
    .map((p) => {
      const start = seasonStartAttributes(p)
      const best = [...ATTR_KEYS].sort((a, b) => p.attributes[b] - start[b] - (p.attributes[a] - start[a]))[0]
      return { p, gain: Math.round((rating(p) - rating(p, start)) * 10) / 10, best, bestGain: p.attributes[best] - start[best] }
    })
    .sort((a, b) => b.gain - a.gain)
    .slice(0, 3)
  const ranked = [...squad].sort((a, b) => b.stats.rating - a.stats.rating)
  const flagMeta: Record<ReadinessFlag, { label: string; meaning: string; tone: 'ok' | 'warn' | 'err' | 'info' }> = {
    ready: { label: t('جاهز', 'Ready'), meaning: t('حضور جيد وتقييم حديث', 'good attendance, recent assessment'), tone: 'ok' },
    load: { label: t('حمل مرتفع', 'High load'), meaning: t('خفّف الشدة في الحصة القادمة', 'ease intensity next session'), tone: 'err' },
    watch: { label: t('حضور منخفض', 'Low attendance'), meaning: t('تابع مع الأكاديمية والأسرة', 'follow up with academy and family'), tone: 'warn' },
    eval: { label: t('يحتاج تقييمًا', 'Needs assessment'), meaning: t('آخر تقييم أقدم من أسبوعين', 'last assessment older than two weeks'), tone: 'info' },
  }
  const flagCount = (f: ReadinessFlag) => readiness.filter((r) => r.flag === f).length

  // Deterministic "last 8 matches" goal trend derived from the record.
  const trend = Array.from({ length: 8 }, (_, i) => ({ label: t(`ج${i + 5}`, `MD${i + 5}`), value: ((i * 7 + (team?.record.w ?? 1)) % 4) + (i % 3 === 0 ? 1 : 0), highlight: i === 7 }))
  const minutes = ranked.map((p) => ({ label: tl(p.name).split(' ')[0], value: p.stats.minutes }))

  return (
    <StageGate requiredRoles={['coach', 'academy_owner']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          eyebrow={t('قصة الفريق', 'Team progress')}
          title={team ? t(`${tl(team.name)}: كيف تطوّر الفريق`, `${tl(team.name)}: how the squad grew`) : t('قصة الفريق', 'Team progress')}
          subtitle={team ? t(`الموسم ${team.season} — مقارنة بين بداية الموسم والآن، ومن يحتاجك هذا الأسبوع.`, `Season ${team.season} — season start vs now, and who needs you this week.`) : undefined}
          stats={team ? [
            { label: t('متوسط تقييم المراكز', 'Avg position rating'), value: <>{n(ratingNow)} <span className="text-[12px] text-emerald-ink">+{n(Math.round((ratingNow - ratingStart) * 10) / 10)}</span></>, hint: t('منذ بداية الموسم', 'since season start') },
            { label: t('النقاط', 'Points'), value: n(points), hint: t(`من ${played} مباراة`, `from ${played} matches`) },
            { label: t('نسبة الفوز', 'Win rate'), value: `${n(played ? Math.round((team.record.w / played) * 100) : 0)}%`, hint: t('نتائج الفريق لا تغني عن التطور الفردي', 'results never replace individual growth') },
            { label: t('يحتاجون قرارك', 'Need your attention'), value: n(readiness.length - flagCount('ready')), hint: t('حمل أو حضور أو تقييم', 'load, attendance or assessment') },
          ] : undefined}
          actions={
            <Field label={<span className="text-white/70">{t('اختيار الفريق', 'Choose team')}</span>} htmlFor="perf-team" className="min-w-52">
              <Select id="perf-team" value={teamId} onChange={(e) => setTeamId(e.target.value)} options={teams.map((x) => ({ value: x.id, label: tl(x.name) }))} />
            </Field>
          }
        />

        {!team ? (
          <div className="panel"><EmptyState icon={Users} title={t('لا توجد فرق بعد', 'No teams yet')} body={t('عندما تكلّفك الأكاديمية بفريق تظهر قصته هنا.', 'When the academy assigns you a team, its story appears here.')} /></div>
        ) : (
          <>
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
              <StageSection id="improvers-h" kicker={t('قبل ← بعد', 'Before → after')} title={t('الأكثر تطورًا هذا الموسم', 'Top improvers this season')} meaning={t('محسوب من التقييمات الموثّقة، مع وزن مهارات كل مركز.', 'Computed from verified assessments, weighted by each position’s key skills.')}>
                <SigFrame status={status} empty={{ icon: TrendingUp, title: t('لا تقييمات بعد', 'No assessments yet'), body: t('سجّل أول تقييم للاعبين ليظهر من تطور أكثر.', 'Record the first player assessments to see who improved most.') }}>
                  <ol className="space-y-3">
                    {improvers.map((x, i) => (
                      <li key={x.p.id}>
                        <Link to={`/coach/players/${x.p.id}/report`} className="group flex items-center gap-3 rounded-2xl border border-line bg-surface-2 p-3 transition-colors hover:border-[var(--role-a)]/60">
                          <span className={cn('grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-black num', i === 0 ? 'bg-gold text-navy' : 'bg-surface-3 text-ink')}>{n(i + 1)}</span>
                          <Avatar name={x.p.name.en} hue={x.p.hue} size={38} />
                          <span className="min-w-0 flex-1">
                            <b className="block truncate text-[14px]">{tl(x.p.name)}</b>
                            <span className="block text-[12px] text-ink-2">{tl(POSITION_LABEL[x.p.position])} · {t('أكبر تحسن', 'Biggest gain')}: {tl(ATTR_LABEL[x.best])} <span className="font-extrabold text-emerald-ink num">+{n(x.bestGain)}</span></span>
                          </span>
                          <span className="text-end">
                            <span className="block text-[16px] font-black text-emerald-ink num">+{n(x.gain)}</span>
                            <span className="block text-[11px] text-ink-3">{t('نقطة', 'pts')}</span>
                          </span>
                          <ArrowRight className="size-4 shrink-0 text-ink-3 rtl:-scale-x-100" aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ol>
                </SigFrame>
              </StageSection>

              <StageSection id="ready-h" kicker={t('جاهزية الفريق', 'Squad readiness')} title={t('من يحتاجك هذا الأسبوع', 'Who needs you this week')} meaning={t('مؤشرات محاكاة للحضور والحمل وآخر تقييم.', 'Simulated attendance, load and last-assessment signals.')}>
                <div className="mb-4 grid grid-cols-2 gap-2">
                  {(Object.keys(flagMeta) as ReadinessFlag[]).map((f) => (
                    <div key={f} className="rounded-xl border border-line bg-surface-2 p-2.5">
                      <div className="flex items-center justify-between"><Badge tone={flagMeta[f].tone} dot>{flagMeta[f].label}</Badge><b className="text-[18px] num">{n(flagCount(f))}</b></div>
                      <p className="mt-1 text-[11.5px] text-ink-3">{flagMeta[f].meaning}</p>
                    </div>
                  ))}
                </div>
                <ul className="space-y-2">
                  {readiness.filter((r) => r.flag !== 'ready').map((r) => (
                    <li key={r.p.id} className="flex items-center gap-2.5 rounded-xl border border-line px-3 py-2">
                      <Avatar name={r.p.name.en} hue={r.p.hue} size={30} />
                      <span className="min-w-0 flex-1 truncate text-[13px] font-bold">{tl(r.p.name)}</span>
                      <Badge tone={flagMeta[r.flag].tone}>{flagMeta[r.flag].label}</Badge>
                      <Link to={`/coach/players/${r.p.id}/report`} className="text-[12px] font-bold text-cyan-ink hover:underline">{t('التقرير', 'Report')}</Link>
                    </li>
                  ))}
                  {readiness.every((r) => r.flag === 'ready') && <li className="text-[13px] text-ink-2">{t('كل الفريق جاهز — حافظ على الإيقاع.', 'The whole squad is ready — keep the rhythm.')}</li>}
                </ul>
              </StageSection>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <StageSection id="trend-h" className="lg:col-span-2" kicker={t('اتجاه الأداء', 'Performance trend')} title={t('الأهداف في آخر ٨ مباريات', 'Goals over the last 8 matches')} meaning={t('الأعمدة الأحدث على الطرف الآخر من البداية.', 'Most recent matches are at the far end.')}>
                <div className="mb-4 grid gap-3 sm:grid-cols-3">
                  <MeaningStat icon={Goal} tone="gold" label={t('أهداف اللاعبين', 'Player goals')} value={n(squad.reduce((s, p) => s + p.stats.goals, 0))} meaning={t('مجموع أهداف التشكيلة', 'total squad goals')} />
                  <MeaningStat icon={Percent} tone="cyan" label={t('دقة التمرير', 'Pass accuracy')} value={`${n(Math.round(avg(squad.map((p) => p.stats.passAcc))))}%`} meaning={t('متوسط الفريق — مؤشر الاستحواذ', 'squad average — possession signal')} />
                  <MeaningStat icon={Trophy} tone="emerald" label={t('سجل الفريق', 'Team record')} value={<span className="num">{n(team.record.w)}-{n(team.record.d)}-{n(team.record.l)}</span>} meaning={t('فوز - تعادل - خسارة', 'won - drawn - lost')} />
                </div>
                <BarChart data={trend} label={t('الأهداف لكل مباراة', 'Goals per match')} />
              </StageSection>
              <StageSection id="attr-h" kicker={t('بصمة الفريق', 'Squad fingerprint')} title={t('متوسط خصائص الفريق', 'Squad attribute averages')} meaning={t('أين يتفوق الفريق، وأين يحتاج عملًا جماعيًا.', 'Where the squad excels and where it needs group work.')}>
                <AttributeBars items={ATTR_KEYS.map((k) => ({ label: tl(ATTR_LABEL[k]), value: Math.round(avg(squad.map((p) => p.attributes[k]))), compare: Math.round(avg(squad.map((p) => seasonStartAttributes(p)[k]))) }))} />
              </StageSection>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <StageSection id="rank-h" className="lg:col-span-2" kicker={t('ترتيب الأداء', 'Performance ranking')} title={t('ترتيب اللاعبين حسب التقييم', 'Top performers by rating')} meaning={t('اضغط لفتح تقرير التطور.', 'Select to open the development report.')}>
                {ranked.length === 0 ? (
                  <EmptyState compact title={t('لا يوجد لاعبون', 'No players')} body={t('أضف لاعبين إلى الفريق من الأكاديمية.', 'Add players to the team from the academy.')} />
                ) : (
                  <ol className="divide-y divide-line">
                    {ranked.map((r, i) => (
                      <li key={r.id}>
                        <Link to={`/coach/players/${r.id}/report`} className="flex items-center gap-3 py-2.5 hover:text-ink">
                          <span className="w-6 text-center text-[13px] font-extrabold text-ink-2 num">{n(i + 1)}</span>
                          <Avatar name={r.name.en} hue={r.hue} size={32} />
                          <span className="min-w-0 flex-1"><b className="block truncate text-[14px]">{tl(r.name)}</b><span className="text-[12px] text-ink-3">{tl(POSITION_LABEL[r.position])}</span></span>
                          <span className="hidden text-[12px] text-ink-2 sm:block"><span className="num">{n(r.stats.goals)}</span> {t('أهداف', 'goals')} · <span className="num">{n(r.stats.assists)}</span> {t('صناعة', 'assists')}</span>
                          <b className="text-[15px] text-emerald-ink num">{n(r.stats.rating)}</b>
                        </Link>
                      </li>
                    ))}
                  </ol>
                )}
              </StageSection>
              <StageSection id="min-h" kicker={t('الثقة في الملعب', 'Trust on the pitch')} title={t('توزيع الدقائق', 'Minutes distribution')} meaning={t('من يحصل على الفرصة — وازن بين التطور والنتائج.', 'Who gets the chance — balance growth and results.')}>
                {minutes.length ? <BarChart data={minutes} height={140} label={t('الدقائق لكل لاعب', 'Minutes per player')} /> : <p className="text-[13px] text-ink-2">{t('لا دقائق مسجلة بعد.', 'No minutes recorded yet.')}</p>}
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-surface-2 p-3 text-[12px] text-ink-2">
                  <HeartPulse className="size-4 shrink-0 text-sky" aria-hidden />
                  <span>{t('لاعبون بدقائق قليلة يحتاجون تقييمًا في الحصة القادمة أيضًا.', 'Players with few minutes also need assessment in the next session.')}</span>
                </div>
              </StageSection>
            </div>
            <div className="flex items-center gap-2 text-[12px] text-ink-3"><Activity className="size-3.5" aria-hidden /><Clock className="size-3.5" aria-hidden />{t('بيانات الأداء تقديرية في النموذج الأولي.', 'Performance data is estimated in the prototype.')}</div>
          </>
        )}
      </div>
    </StageGate>
  )
}
