import type { CSSProperties } from 'react'
import { Award, Flag, Medal, MessageSquareQuote, Sparkles, Star, Target, Trophy } from 'lucide-react'
import { Button, LinkButton, cn } from '../../components/ui/primitives'
import { EmptyState } from '../../components/ui/feedback'
import { BarChart, RadarChart } from '../../components/ui/data'
import { JerseyBadge, MeaningStat, ProgressStory, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { useSpotlightMoment } from '../../components/signature/moment'
import { useI18n } from '../../lib/i18n'
import { POSITION_LABEL } from '../../lib/seed'
import { JOURNEY_PLAYER_ID, sel, useStore } from '../../lib/store'
import { ATTR_KEYS, ATTR_LABEL, developmentLevel, matchdayFor, seasonStartAttributes } from '../../lib/experience'
import type { Achievement, Attributes } from '../../lib/types'

/** «رحلة تطورك» — how the player changed this season, told as a story. */
export default function PlayerAchievementsPage() {
  const { state } = useStore()
  const { t, tl, n, d } = useI18n()
  const status = useSigStatus()
  const { celebrate } = useSpotlightMoment()
  const player = sel.player(state, JOURNEY_PLAYER_ID)
  if (!player) return <EmptyState title={t('الملف غير موجود', 'Profile not found')} />
  const team = sel.team(state, player.teamId)
  const level = developmentLevel(player)
  const start = seasonStartAttributes(player)
  const gains = ATTR_KEYS.map((k) => ({ k, now: player.attributes[k], was: start[k], gain: player.attributes[k] - start[k] })).sort((a, b) => b.gain - a.gain)
  const biggest = gains[0]
  const evaluation = matchdayFor(state, player.teamId).find((m) => m.kind === 'evaluation')
  const recognition = state.coachNotes.filter((c) => c.playerId === player.id && c.rating >= 4).sort((a, b) => b.date.localeCompare(a.date))
  const groups: { kind: Achievement['kind']; title: string; meaning: string; icon: typeof Award }[] = [
    { kind: 'award', title: t('الجوائز', 'Awards'), meaning: t('تقدير من الجهاز الفني أو البطولة', 'Recognition from staff or a tournament'), icon: Trophy },
    { kind: 'selection', title: t('الاختيارات', 'Selections'), meaning: t('ثقة مدربين خارج أكاديميتك', 'Trust from coaches beyond your academy'), icon: Flag },
    { kind: 'milestone', title: t('المحطات', 'Milestones'), meaning: t('استمرارية وانضباط عبر الزمن', 'Consistency and commitment over time'), icon: Medal },
  ]
  const months = [t('أغسطس', 'Aug'), t('سبتمبر', 'Sep'), t('أكتوبر', 'Oct'), t('نوفمبر', 'Nov')]
  const ga = player.stats.goals + player.stats.assists
  const split = [0.18, 0.24, 0.27, 0.31].map((f) => Math.round(ga * f))

  const replay = (a: Achievement) =>
    celebrate({
      id: `ach-${a.id}`,
      kind: 'achievement',
      eyebrow: t('لحظة من مسيرتك', 'A moment from your career'),
      title: tl(a.title),
      body: t(`سُجّلت في ${d(a.date)} — وهي جزء موثّق من جواز موهبتك.`, `Recorded on ${d(a.date)} — a verified part of your Talent Passport.`),
      identity: { name: tl(player.name), jersey: player.jersey, hue: player.hue, caption: `${tl(POSITION_LABEL[player.position])} · ${team?.ageGroup ?? ''}` },
      next: { label: t('رحلة تطوري', 'My development'), to: '/player/achievements' },
    })

  return (
    <StageGate requiredRoles={['player']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          identity={<JerseyBadge number={player.jersey} name={player.name.en} hue={player.hue} size={80} />}
          eyebrow={t('رحلة تطورك', 'Your development journey')}
          title={t(`${tl(player.name).split(' ')[0]}، هكذا تطوّرت هذا الموسم`, `${tl(player.name).split(' ')[0]}, this is how you grew this season`)}
          subtitle={`${tl(level.level.name)} — ${tl(level.level.meaning)}`}
          objective={level.next ? { label: t('المحطة التالية', 'Next milestone'), title: t(`«${level.next.name.ar}» — باقي ${n(level.pointsToNext)} نقطة`, `“${level.next.name.en}” — ${n(level.pointsToNext)} pts to go`) } : undefined}
          stats={[
            { label: t('تقييم مركزك', 'Position rating'), value: <>{n(level.rating)} <span className="text-[12px] text-emerald-ink">+{n(level.seasonGain)}</span></>, hint: t('منذ بداية الموسم', 'since season start') },
            { label: t('أكبر تحسّن', 'Biggest gain'), value: <>{tl(ATTR_LABEL[biggest.k])} <span className="text-[12px] text-emerald-ink">+{n(biggest.gain)}</span></>, hint: t('موثّق في تقييمات المدرب', 'verified in coach assessments') },
            { label: t('تقييمات موثّقة', 'Verified assessments'), value: n(player.development.length), hint: t('الدليل الذي يعتمد عليه الكشّافون', 'the evidence scouts rely on') },
            { label: t('إنجازات', 'Achievements'), value: n(player.achievements.length), hint: t('جوائز واختيارات ومحطات', 'awards, selections, milestones') },
          ]}
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <StageSection id="story-h" kicker={t('قصة التطور', 'Progress story')} title={t('كيف تغيّرت، تقييمًا بعد تقييم', 'How you changed, assessment by assessment')} meaning={t('كل فصل كتبه مدربك بعد مشاهدتك في الحصص والمباريات.', 'Each chapter was written by your coach after watching you in sessions and matches.')}>
            <ProgressStory
              status={status}
              from={{ label: t('بداية الموسم', 'Season start'), value: n(Math.round((level.rating - level.seasonGain) * 10) / 10) }}
              to={{ label: t('الآن', 'Now'), value: n(level.rating) }}
              chapters={player.development.map((e, i) => ({
                id: e.id,
                date: e.date,
                title: tl(e.title),
                note: tl(e.note),
                tone: i === 0 ? 'emerald' : i === 1 ? 'cyan' : 'gold',
                deltas: Object.entries(e.delta).map(([k, v]) => ({ label: tl(ATTR_LABEL[k as keyof Attributes]), value: v ?? 0 })),
              }))}
            />
          </StageSection>

          <StageSection id="skills-h" kicker={t('تطوّر المهارات', 'Skills evolution')} title={t('بداية الموسم ← الآن', 'Season start → now')} meaning={t('الشكل الخارجي الآن، والداخلي بداية الموسم.', 'Outer shape is now; inner shape is season start.')}>
            <SigFrame status={status} empty={{ icon: Target, title: t('لا تقييمات بعد', 'No assessments yet'), body: t('بعد أول تقييم من مدربك ستظهر مهاراتك هنا.', 'After your coach’s first assessment your skills appear here.') }}>
              <div className="flex justify-center"><RadarChart values={ATTR_KEYS.map((k) => player.attributes[k])} compare={ATTR_KEYS.map((k) => start[k])} labels={ATTR_KEYS.map((k) => tl(ATTR_LABEL[k]))} /></div>
              <ul className="mt-4 space-y-2.5 stagger">
                {gains.map((g, i) => (
                  <li key={g.k} style={{ '--i': i } as CSSProperties}>
                    <div className="flex items-baseline justify-between text-[12.5px]">
                      <span className="font-bold">{tl(ATTR_LABEL[g.k])}</span>
                      <span className="flex items-center gap-1.5">
                        {g.gain > 0 && <span className="rounded-full bg-emerald-soft px-1.5 text-[11px] font-extrabold text-emerald-ink num">+{n(g.gain)}</span>}
                        <span className="font-black num">{n(g.now)}</span>
                      </span>
                    </div>
                    <div className="relative mt-1 h-2 overflow-hidden rounded-full bg-line">
                      <div className="absolute inset-y-0 start-0 rounded-full bg-ink/20" style={{ width: `${g.was}%` }} />
                      <div className="sweep absolute inset-y-0 start-0 rounded-full bg-gradient-to-r from-cyan to-emerald rtl:bg-gradient-to-l" style={{ width: `${g.now}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </SigFrame>
          </StageSection>
        </div>

        <section aria-labelledby="ach-h">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="ach-h" className="text-[18px] font-extrabold">{t('لحظات المسيرة', 'Career moments')}</h2>
              <p className="text-[12.5px] text-ink-2">{t('كل إنجاز موثّق من الأكاديمية أو البطولة. اضغط لاستعادة اللحظة.', 'Every achievement is verified by the academy or tournament. Tap to replay the moment.')}</p>
            </div>
          </div>
          <SigFrame status={status} empty={{ icon: Trophy, title: t('أول إنجاز لك ينتظرك', 'Your first achievement is waiting'), body: t('الإنجازات تُسجّل من الأكاديمية بعد البطولات والتقييمات — استمر في الحضور والتطور.', 'Achievements are recorded by the academy after tournaments and assessments — keep showing up and growing.') }}>
            <div className="grid gap-4 md:grid-cols-3">
              {groups.map((g) => {
                const items = player.achievements.filter((a) => a.kind === g.kind)
                return (
                  <div key={g.kind} className="panel p-4">
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-9 place-items-center rounded-xl bg-gold-soft text-gold"><g.icon className="size-[18px]" aria-hidden /></span>
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-extrabold">{g.title} <span className="text-[12px] text-ink-3 num">· {n(items.length)}</span></h3>
                        <p className="text-[11.5px] text-ink-3">{g.meaning}</p>
                      </div>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {items.map((a) => (
                        <li key={a.id}>
                          <button type="button" onClick={() => replay(a)} className="group flex w-full items-center gap-3 rounded-xl border border-line bg-surface-2 p-3 text-start transition-colors hover:border-gold/60">
                            <span className="min-w-0 flex-1">
                              <span className="block text-[13.5px] font-extrabold leading-snug">{tl(a.title)}</span>
                              <span className="block text-[11.5px] text-ink-3">{d(a.date)}</span>
                            </span>
                            <Sparkles className="size-4 shrink-0 text-gold opacity-60 group-hover:opacity-100" aria-hidden />
                            <span className="sr-only">{t('استعد اللحظة', 'Replay moment')}</span>
                          </button>
                        </li>
                      ))}
                      {items.length === 0 && <li className="rounded-xl border border-dashed border-line p-3 text-[12.5px] text-ink-3">{t('لم يُسجّل بعد — يأتي مع البطولات القادمة.', 'Not recorded yet — comes with the next tournaments.')}</li>}
                    </ul>
                  </div>
                )
              })}
            </div>
          </SigFrame>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <StageSection id="recog-h" kicker={t('من مدربك', 'From your coach')} title={t('تقدير المدرب', 'Coach recognition')} meaning={t('ملاحظات حصلت فيها على ٤ نجوم أو أكثر.', 'Notes where you earned 4 stars or more.')}>
            {recognition.length === 0 ? (
              <p className="text-[13px] text-ink-2">{t('عندما يمنحك مدربك تقييمًا عاليًا يظهر هنا كاعتراف بجهدك.', 'When your coach rates you highly it appears here as recognition of your effort.')}</p>
            ) : (
              <ul className="space-y-3">
                {recognition.map((c) => (
                  <li key={c.id} className="rounded-2xl border border-line bg-surface-2 p-4">
                    <MessageSquareQuote className="size-5 text-cyan-ink" aria-hidden />
                    <blockquote className="mt-2 text-[14px] font-semibold leading-relaxed" lang="ar" dir="rtl">{c.text}</blockquote>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-2">
                      <span>{tl(c.author)} · {d(c.date)}</span>
                      <span className="flex" aria-label={t(`تقييم ${c.rating} من 5`, `Rated ${c.rating} of 5`)}>
                        {Array.from({ length: 5 }).map((_, i) => <Star key={i} className={cn('size-3.5', i < c.rating ? 'fill-gold text-gold' : 'text-line-strong')} aria-hidden />)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {evaluation && (
              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-cyan/40 bg-cyan-soft p-3">
                <Target className="size-5 shrink-0 text-cyan-ink" aria-hidden />
                <p className="min-w-0 flex-1 text-[12.5px]"><span className="font-extrabold">{t('التقييم القادم', 'Next assessment')}: </span>{tl(evaluation.title)} · {d(evaluation.date)}</p>
                <LinkButton to="/player" size="sm" variant="secondary">{t('خطوتي التالية', 'My next step')}</LinkButton>
              </div>
            )}
          </StageSection>

          <StageSection id="contrib-h" kicker={t('الأثر في الملعب', 'Impact on the pitch')} title={t('مساهماتك التهديفية', 'Your goal contributions')} meaning={t('أهداف وصناعة حسب الشهر — ثبات الأداء أهم من مباراة واحدة.', 'Goals and assists by month — consistency matters more than one match.')}>
            <div className="mb-4 grid gap-3 sm:grid-cols-2">
              <MeaningStat icon={Trophy} tone="gold" label={t('أهداف + صناعة', 'Goals + assists')} value={n(ga)} meaning={t('في كل مباريات الموسم', 'across all matches this season')} />
              <MeaningStat icon={Award} tone="emerald" label={t('متوسط التقييم', 'Average rating')} value={n(player.stats.rating)} meaning={t(`في ${n(player.stats.matches)} مباراة`, `over ${player.stats.matches} matches`)} />
            </div>
            <BarChart label={t('مساهمات تهديفية', 'Goal contributions')} data={months.map((m, i) => ({ label: m, value: split[i], highlight: i === 3 }))} />
            <div className="mt-4 flex justify-end">
              <Button size="sm" variant="ghost" icon={Sparkles} onClick={() => player.achievements[0] && replay(player.achievements[0])}>{t('استعد آخر إنجاز', 'Replay latest achievement')}</Button>
            </div>
          </StageSection>
        </div>
      </div>
    </StageGate>
  )
}
