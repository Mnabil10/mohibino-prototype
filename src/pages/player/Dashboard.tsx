import { ArrowRight, Award, Dumbbell, ExternalLink, Medal, MessageSquareQuote, Sparkles, Star, Trophy } from 'lucide-react'
import { Link } from 'react-router'
import { Button, LinkButton, cn } from '../../components/ui/primitives'
import { useToast } from '../../components/ui/feedback'
import { JerseyBadge, JourneyRail, MatchdayTimeline, MissionCard, MomentumRing, ProgressStory, SpotlightHero, StageGate, StageSection, useSigStatus, type RailStage } from '../../components/signature/core'
import { DrillCard, FamilyReel, drillSummary } from '../../components/signature/drills'
import { EmptyState } from '../../components/ui/feedback'
import { useSpotlightMoment } from '../../components/signature/moment'
import { useI18n } from '../../lib/i18n'
import { POSITION_LABEL } from '../../lib/seed'
import { JOURNEY_PLAYER_ID, sel, useStore } from '../../lib/store'
import { ATTR_LABEL, developmentLevel, matchdayFor, playerMissions, weeklyMomentum } from '../../lib/experience'
import type { Attributes } from '../../lib/types'
import { useShowLater } from '../../lib/mvp'

/** Player Career Command Center — North Star #3 (and #9 at 390 px). */
export default function PlayerDashboardPage() {
  const { state } = useStore()
  const { t, tl, n, d } = useI18n()
  // Achievements (#34) live on this dashboard in the MVP; the separate page is a later feature.
  const showLater = useShowLater()
  const toast = useToast()
  const { celebrate } = useSpotlightMoment()
  const status = useSigStatus()
  const player = sel.player(state, JOURNEY_PLAYER_ID)!
  const academy = sel.academy(state, player.academyId)
  const team = sel.team(state, player.teamId)
  const level = developmentLevel(player)
  const momentum = weeklyMomentum(state, player)
  const consentMission = playerMissions(state, player).find((m) => m.id === 'm-consent')
  const schedule = matchdayFor(state, player.teamId)
  const notes = state.coachNotes.filter((c) => c.playerId === player.id).sort((a, b) => b.date.localeCompare(a.date))
  const first = tl(player.name).split(' ')[0]
  const live = player.status === 'active' && player.consent.profile
  const drills = sel.drillsOf(state, player.id)
  const summary = drillSummary(drills)
  const reel = sel.familyReel(state, player.id)

  const stages: RailStage[] = [
    { id: 'created', label: t('الأكاديمية أنشأت ملفك', 'Academy created your profile'), caption: d(player.joinedAt), state: 'done' },
    { id: 'consent', label: t('موافقة ولي الأمر', 'Guardian consent'), caption: player.consent.profile ? t('تمت', 'Granted') : t('بانتظار القرار', 'Awaiting decision'), state: player.consent.profile ? 'done' : 'current', locked: !player.consent.profile },
    { id: 'reel', label: t('أول لقطة في ريل العائلة', 'First clip in the family reel'), caption: reel.length ? t(`${n(reel.length)} لقطة`, `${reel.length} clip(s)`) : t('بعد أول مباراة', 'After your first match'), state: reel.length ? 'done' : player.consent.profile ? 'current' : 'upcoming' },
    { id: 'drill', label: t('أول تمرين قيّمه المدرب', 'First drill reviewed by your coach'), caption: summary.done ? t(`${n(summary.done)} تمرين`, `${summary.done} drill(s)`) : t('صوّر تمرينك', 'Film your drill'), state: summary.done ? 'done' : drills.length ? 'current' : 'upcoming' },
    { id: 'month', label: t('تقدّم الشهر يصل لأسرتك', 'Monthly progress reaches your family'), caption: t('نهاية الشهر', 'End of month'), state: summary.done && reel.length ? 'current' : 'upcoming' },
  ]

  const replayLevel = () =>
    celebrate({
      id: `level-${level.index}`,
      kind: 'milestone',
      eyebrow: t('مستوى تطور جديد', 'New development level'),
      title: tl(level.level.name),
      body: tl(level.level.meaning),
      stat: { value: level.seasonGain, suffix: '+', label: t('نقاط منذ بداية الموسم', 'points since season start') },
      identity: { name: tl(player.name), jersey: player.jersey, hue: player.hue, caption: `${tl(POSITION_LABEL[player.position])} · ${team?.ageGroup}` },
      next: { label: t('خطوتي التالية', 'My next step'), to: '/player' },
    })

  const remind = () => toast({ tone: 'info', title: t('أرسلنا تذكيرًا لطيفًا عبر الأكاديمية', 'A gentle reminder was sent via the academy'), body: t('لا يتواصل أحد مع ولي أمرك مباشرة من المنصة.', 'Nobody contacts your guardian directly from the platform.') })

  return (
    <StageGate requiredRoles={['player']}>
      <div className="space-y-6">
        {!state.experience.playerOnboarded && (
          <Link to="/onboarding/player" className="group flex items-center gap-3 rounded-2xl border border-emerald/40 bg-emerald-soft p-3.5 sm:p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald text-navy"><Sparkles className="size-5" aria-hidden /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-extrabold">{t('جهّز ملفك ليتابعه مدربك', 'Set up your profile for your coach')}</span>
              <span className="block text-[12.5px] text-ink-2">{t('٣ دقائق: هويتك الكروية والمهارتان اللتان تريد تحسينهما.', '3 minutes: your football identity and the two skills you want to improve.')}</span>
            </span>
            <ArrowRight className="size-5 shrink-0 text-emerald-ink transition-transform group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" aria-hidden />
          </Link>
        )}

        <SpotlightHero
          status={status}
          identity={<JerseyBadge number={player.jersey} name={player.name.en} hue={player.hue} />}
          eyebrow={t(`مركز مسيرتك · ${team?.ageGroup ?? ''} · ${academy?.short.ar ?? ''}`, `Career Command Center · ${team?.ageGroup ?? ''} · ${academy?.short.en ?? ''}`)}
          title={live ? t(`${first}، هذا تقدّمك`, `${first}, here’s your progress`) : t(`${first}، ملفك ينتظر موافقة ولي أمرك`, `${first}, your profile is waiting for your guardian`)}
          subtitle={`${tl(POSITION_LABEL[player.position])} · ${tl(level.level.name)} — ${tl(level.level.meaning)}`}
          objective={level.next ? { label: t('هدفك الحالي', 'Your current objective'), title: t(`الوصول إلى «${level.next.name.ar}» — باقي ${n(level.pointsToNext)} نقطة`, `Reach “${level.next.name.en}” — ${n(level.pointsToNext)} pts to go`), cta: showLater ? <LinkButton to="/player/achievements" size="sm" variant="outline-light" iconEnd={ArrowRight}>{t('كيف أصل؟', 'How do I get there?')}</LinkButton> : undefined } : undefined}
          stats={[
            { label: t('مستوى التطور', 'Development level'), value: tl(level.level.name), hint: level.next ? t(`${n(level.pointsToNext)} نقطة للمستوى التالي`, `${n(level.pointsToNext)} pts to next level`) : undefined },
            { label: t('تقييم مركزك', 'Position rating'), value: <>{n(level.rating)} <span className="text-[12px] text-emerald-ink">+{n(level.seasonGain)}</span></>, hint: t('منذ بداية الموسم', 'since season start') },
            { label: t('تمارين البيت', 'Home drills'), value: summary.total ? `${n(summary.done)} / ${n(summary.total)}` : '—', hint: summary.avg ? t(`متوسط تقييم المدرب ${n(summary.avg)} من ٥`, `coach average ${summary.avg} of 5`) : t('من مدربك', 'from your coach') },
            { label: t('المباراة القادمة', 'Next match'), value: d(schedule[schedule.length - 1].date), hint: tl(schedule[schedule.length - 1].title) },
          ]}
          actions={showLater ? <LinkButton to={`/p/${player.id}`} variant="outline-light" size="sm" icon={ExternalLink}>{t('ملفي كما تراه أسرتي', 'My file as my family sees it')}</LinkButton> : undefined}
          aside={<MomentumRing status={status} score={momentum.score} delta={momentum.delta} segments={momentum.segments} size={168} showLegend={false} onDark />}
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-6">
            {/* Home drills from the coach */}
            <section aria-labelledby="drills-h">
              <div className="mb-3">
                <h2 id="drills-h" className="text-[18px] font-extrabold">{t('تمارين من مدربك', 'Drills from your coach')}</h2>
                <p className="text-[12.5px] text-ink-2">{t('صوّر نفسك بالموبايل وارفع الفيديو — يراه مدربك وأسرتك فقط.', 'Film yourself on your phone and upload — only your coach and your family see it.')}</p>
              </div>
              {consentMission ? (
                <div className="max-w-md"><MissionCard mission={consentMission} primary status={status} onAction={remind} /></div>
              ) : drills.length === 0 ? (
                <div className="panel"><EmptyState compact icon={Dumbbell} title={t('لا تمارين الآن', 'No drills right now')} body={t('عندما يعطيك مدربك تمرينًا يظهر هنا مع سبب اختياره.', 'When your coach sets a drill it appears here with the reason they chose it.')} /></div>
              ) : (
                <ul className="grid gap-3 md:grid-cols-2">
                  {drills.map((a) => (
                    <li key={a.id}><DrillCard assignment={a} to={`/player/drills/${a.id}`} className="h-full" /></li>
                  ))}
                </ul>
              )}
            </section>

            {/* Mobile schedule strip */}
            <section className="lg:hidden" aria-labelledby="week-h-m">
              <h2 id="week-h-m" className="mb-3 text-[18px] font-extrabold">{t('أسبوعك في الملعب', 'Your week on the pitch')}</h2>
              <MatchdayTimeline items={schedule} status={status} variant="strip" />
            </section>

            <StageSection id="journey-h" kicker={t('خطوة بخطوة', 'Step by step')} title={t('رحلة تطوّرك', 'Your development journey')} meaning={t('كل خطوة تبدأ بموافقة أسرتك وتنتهي بتقدّم تراه أسرتك.', 'Every step starts with your family’s consent and ends with progress your family sees.')}>
              <JourneyRail status={status} stages={stages} label={t('رحلة تطوّرك', 'Your development journey')} />
            </StageSection>

            <StageSection id="reel-h" kicker={t('ريل العائلة', 'Family reel')} title={t('لقطاتك من المباريات', 'Your match clips')} meaning={t('لقطات اعتمدها مدربك. خاصة بك وبأسرتك وأكاديميتك.', 'Clips your coach approved. Private to you, your family and your academy.')} action={<LinkButton to="/player/videos" size="sm" variant="secondary" iconEnd={ArrowRight}>{t('كل اللقطات', 'All clips')}</LinkButton>}>
              <FamilyReel playerId={player.id} />
            </StageSection>

            <div className="grid gap-6 xl:grid-cols-2">
              <StageSection id="skills-h" kicker={t('رحلة تطورك', 'Your development')} title={t('كيف تغيّرت هذا الموسم', 'How you changed this season')}>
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

              <StageSection id="feedback-h" kicker={t('من مدربك', 'From your coach')} title={t('ملاحظات المدرب', 'Coach feedback')} meaning={t('ركّز على ملاحظة واحدة في كل حصة.', 'Focus on one note per session.')}>
                {notes.length === 0 ? (
                  <p className="text-[13px] text-ink-2">{t('بعد أول حصة تقييم سيكتب مدربك ملاحظته هنا.', 'After your first assessment your coach’s note appears here.')}</p>
                ) : (
                  <ul className="space-y-3">
                    {notes.map((c) => (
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
              </StageSection>
            </div>
          </div>

          {/* Right column */}
          <aside className="min-w-0 space-y-6" aria-label={t('أسبوعك وإنجازاتك', 'Your week and achievements')}>
            <StageSection id="week-h" className="hidden lg:block" kicker={t('جدول المباريات', 'Matchday')} title={t('أسبوعك في الملعب', 'Your week on the pitch')}>
              <MatchdayTimeline items={schedule} status={status} />
            </StageSection>

            <StageSection id="momentum-h" kicker={t('زخم الأسبوع', 'Weekly momentum')} title={t('ما الذي يبني زخمك؟', 'What builds your momentum?')} meaning={t('يُحسب من الحضور والتقييم والأدلة ودقائق اللعب فقط.', 'Built only from attendance, assessment, evidence and minutes played.')}>
              <MomentumRing status={status} score={momentum.score} delta={momentum.delta} segments={momentum.segments} size={132} />
            </StageSection>

            <StageSection id="ach-h" kicker={t('لحظات المسيرة', 'Career moments')} title={t('إنجازاتك', 'Your achievements')} action={<Button size="sm" variant="ghost" icon={Sparkles} onClick={replayLevel}>{t('استعد اللحظة', 'Replay moment')}</Button>}>
              <ul className="space-y-2.5">
                {player.achievements.map((a) => {
                  const Icon = a.kind === 'award' ? Trophy : a.kind === 'selection' ? Medal : Award
                  return (
                    <li key={a.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gold-soft text-gold"><Icon className="size-[18px]" aria-hidden /></span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-extrabold leading-snug">{tl(a.title)}</p>
                        <p className="text-[11.5px] text-ink-3">{d(a.date)}</p>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </StageSection>
          </aside>
        </div>
      </div>
    </StageGate>
  )
}
