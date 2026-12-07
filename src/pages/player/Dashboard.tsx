import { ArrowRight, Award, ExternalLink, Medal, MessageSquareQuote, Play, Sparkles, Star, Trophy } from 'lucide-react'
import { Link } from 'react-router'
import { Button, LinkButton, cn } from '../../components/ui/primitives'
import { useToast } from '../../components/ui/feedback'
import { JerseyBadge, JourneyRail, MatchdayTimeline, MissionCard, MomentumRing, ProgressStory, SpotlightHero, StageGate, StageSection, useSigStatus, type RailStage } from '../../components/signature/core'
import { HighlightReel } from '../../components/signature/talent'
import { useSpotlightMoment } from '../../components/signature/moment'
import { useI18n } from '../../lib/i18n'
import { POSITION_LABEL } from '../../lib/seed'
import { JOURNEY_PLAYER_ID, sel, useStore } from '../../lib/store'
import { ATTR_LABEL, developmentLevel, matchdayFor, playerMissions, scoutingReadiness, weeklyMomentum } from '../../lib/experience'
import type { Attributes } from '../../lib/types'

/** Player Career Command Center — North Star #3 (and #9 at 390 px). */
export default function PlayerDashboardPage() {
  const { state } = useStore()
  const { t, tl, n, d } = useI18n()
  const toast = useToast()
  const { celebrate } = useSpotlightMoment()
  const status = useSigStatus()
  const player = sel.player(state, JOURNEY_PLAYER_ID)!
  const academy = sel.academy(state, player.academyId)
  const team = sel.team(state, player.teamId)
  const level = developmentLevel(player)
  const readiness = scoutingReadiness(state, player)
  const momentum = weeklyMomentum(state, player)
  const missions = playerMissions(state, player)
  const schedule = matchdayFor(state, player.teamId)
  const notes = state.coachNotes.filter((c) => c.playerId === player.id).sort((a, b) => b.date.localeCompare(a.date))
  const video = player.videoIds.map((id) => sel.video(state, id)).find((v) => v?.status === 'published')
  const reelClips = video ? state.clips.filter((c) => video.highlightClipIds.includes(c.id)) : []
  const playersById = Object.fromEntries(state.players.map((p) => [p.id, p]))
  const first = tl(player.name).split(' ')[0]
  const live = player.status === 'active' && player.consent.profile
  const interest = state.contactRequests.filter((c) => c.playerId === player.id)

  const stages: RailStage[] = [
    { id: 'created', label: t('الأكاديمية أنشأت ملفك', 'Academy created your profile'), caption: d(player.joinedAt), state: 'done' },
    { id: 'consent', label: t('موافقة ولي الأمر', 'Guardian consent'), caption: player.consent.profile ? t('تمت', 'Granted') : t('بانتظار القرار', 'Awaiting decision'), state: player.consent.profile ? 'done' : 'current', locked: !player.consent.profile },
    { id: 'eval', label: t('تقييم موثّق', 'Verified assessment'), caption: t(`${n(readiness.evaluations)} تقييم`, `${readiness.evaluations} on record`), state: readiness.evaluations > 0 ? 'done' : 'upcoming' },
    { id: 'highlight', label: t('أول لحظة منشورة', 'First published moment'), caption: video ? t('على الشريط', 'On your reel') : t('بعد الموافقة', 'After consent'), state: video ? 'done' : player.consent.profile ? 'current' : 'upcoming' },
    { id: 'ready', label: t('جاهز للكشّافين', 'Scouting ready'), caption: t(`${n(readiness.score)}٪`, `${readiness.score}%`), state: readiness.score >= 80 ? 'done' : video ? 'current' : 'upcoming' },
    { id: 'discovered', label: t('اكتشاف عبر الأكاديمية', 'Discovered via academy'), caption: interest.length ? t('اهتمام كشّاف', 'Scout interest') : t('الهدف', 'The goal'), state: interest.length ? 'done' : 'upcoming' },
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
              <span className="block text-[14px] font-extrabold">{t('جهّز ملفك ليكون جاهزًا للكشّافين', 'Get your profile ready for scouts')}</span>
              <span className="block text-[12.5px] text-ink-2">{t('٣ دقائق: هويتك الكروية، أهدافك، وأول لحظة لك.', '3 minutes: your football identity, your goals and your first moment.')}</span>
            </span>
            <ArrowRight className="size-5 shrink-0 text-emerald-ink transition-transform group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" aria-hidden />
          </Link>
        )}

        <SpotlightHero
          status={status}
          identity={<JerseyBadge number={player.jersey} name={player.name.en} hue={player.hue} />}
          eyebrow={t(`مركز مسيرتك · ${team?.ageGroup ?? ''} · ${academy?.short.ar ?? ''}`, `Career Command Center · ${team?.ageGroup ?? ''} · ${academy?.short.en ?? ''}`)}
          title={live ? t(`${first}، أنت تحت الأضواء`, `${first}, you’re in the spotlight`) : t(`${first}، مسرحك يُجهَّز`, `${first}, your stage is being prepared`)}
          subtitle={`${tl(POSITION_LABEL[player.position])} · ${tl(level.level.name)} — ${tl(level.level.meaning)}`}
          objective={level.next ? { label: t('هدفك الحالي', 'Your current objective'), title: t(`الوصول إلى «${level.next.name.ar}» — باقي ${n(level.pointsToNext)} نقطة`, `Reach “${level.next.name.en}” — ${n(level.pointsToNext)} pts to go`), cta: <LinkButton to="/player/achievements" size="sm" variant="outline-light" iconEnd={ArrowRight}>{t('كيف أصل؟', 'How do I get there?')}</LinkButton> } : undefined}
          stats={[
            { label: t('مستوى التطور', 'Development level'), value: tl(level.level.name), hint: level.next ? t(`${n(level.pointsToNext)} نقطة للمستوى التالي`, `${n(level.pointsToNext)} pts to next level`) : undefined },
            { label: t('تقييم مركزك', 'Position rating'), value: <>{n(level.rating)} <span className="text-[12px] text-emerald-ink">+{n(level.seasonGain)}</span></>, hint: t('منذ بداية الموسم', 'since season start') },
            { label: t('جاهزية الكشّافين', 'Scouting readiness'), value: `${n(readiness.score)}%`, hint: readiness.next ? tl(readiness.next.label) : t('مكتملة', 'Complete') },
            { label: t('المباراة القادمة', 'Next match'), value: d(schedule[schedule.length - 1].date), hint: tl(schedule[schedule.length - 1].title) },
          ]}
          actions={<LinkButton to={`/p/${player.id}`} variant="outline-light" size="sm" icon={ExternalLink}>{live ? t('جواز موهبتي العام', 'My public Talent Passport') : t('معاينة جواز موهبتي', 'Preview my Talent Passport')}</LinkButton>}
          aside={<MomentumRing status={status} score={momentum.score} delta={momentum.delta} segments={momentum.segments} size={168} showLegend={false} onDark />}
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-6">
            {/* Missions */}
            <section aria-labelledby="missions-h">
              <div className="mb-3 flex items-end justify-between gap-3">
                <div>
                  <h2 id="missions-h" className="text-[18px] font-extrabold">{t('مهامك هذا الأسبوع', 'Your missions this week')}</h2>
                  <p className="text-[12.5px] text-ink-2">{t('كل مهمة مرتبطة بسلوك كروي حقيقي — لا نقاط مقابل النقرات.', 'Every mission is real football behaviour — no points for clicks.')}</p>
                </div>
              </div>
              <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 xl:grid-cols-3">
                {missions.map((m, i) => (
                  <li key={m.id} className="w-[80%] shrink-0 snap-start sm:w-[60%] md:w-auto">
                    <MissionCard mission={m} primary={i === 0} status={status} onAction={m.waiting ? remind : undefined} />
                  </li>
                ))}
              </ul>
            </section>

            {/* Mobile schedule strip */}
            <section className="lg:hidden" aria-labelledby="week-h-m">
              <h2 id="week-h-m" className="mb-3 text-[18px] font-extrabold">{t('أسبوعك في الملعب', 'Your week on the pitch')}</h2>
              <MatchdayTimeline items={schedule} status={status} variant="strip" />
            </section>

            <StageSection id="journey-h" kicker={t('من النفق إلى الأضواء', 'From the tunnel to the spotlight')} title={t('رحلتك نحو الاكتشاف', 'Your road to discovery')} meaning={t('كل مرحلة تفتح بابًا جديدًا. الاكتشاف يتم دائمًا عبر أكاديميتك وبموافقة أسرتك.', 'Each stage opens a new door. Discovery always happens through your academy with your family’s consent.')}>
              <JourneyRail status={status} stages={stages} label={t('رحلتك نحو الاكتشاف', 'Your road to discovery')} />
            </StageSection>

            <StageSection id="reel-h" kicker={t('شريط اللقطات', 'Highlight Reel')} title={t('لحظاتك الموثّقة', 'Your verified moments')} meaning={t('لقطات اعتمدها مدربك وتُعرض للكشّافين بعد موافقة ولي الأمر.', 'Clips your coach approved; shown to scouts after guardian consent.')} action={<LinkButton to="/player/videos" size="sm" variant="secondary" iconEnd={ArrowRight}>{t('الشريط كاملًا', 'Full reel')}</LinkButton>}>
              <HighlightReel
                status={status}
                video={video}
                clips={reelClips}
                playersById={playersById}
                focusPlayerId={player.id}
                emptyAction={<LinkButton to="/player/videos" size="sm" icon={Play}>{t('أضف لحظة تُظهر موهبتك', 'Add a moment that shows your talent')}</LinkButton>}
              />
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
          <aside className="min-w-0 space-y-6" aria-label={t('أسبوعك وجاهزيتك', 'Your week and readiness')}>
            <StageSection id="week-h" className="hidden lg:block" kicker={t('جدول المباريات', 'Matchday')} title={t('أسبوعك في الملعب', 'Your week on the pitch')}>
              <MatchdayTimeline items={schedule} status={status} />
            </StageSection>

            <StageSection id="momentum-h" kicker={t('زخم الأسبوع', 'Weekly momentum')} title={t('ما الذي يبني زخمك؟', 'What builds your momentum?')} meaning={t('يُحسب من الحضور والتقييم والأدلة ودقائق اللعب فقط.', 'Built only from attendance, assessment, evidence and minutes played.')}>
              <MomentumRing status={status} score={momentum.score} delta={momentum.delta} segments={momentum.segments} size={132} />
            </StageSection>

            <StageSection id="ready-h" kicker={t('جاهزية الكشّافين', 'Scouting readiness')} title={t(`${n(readiness.score)}٪ جاهز للكشّافين`, `${readiness.score}% scouting ready`)} meaning={t('ما ينقص ملفك ومن يملك الخطوة.', 'What your profile is missing and who owns the step.')}>
              <div className="mb-3 h-2.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={readiness.score} aria-valuemin={0} aria-valuemax={100} aria-label={t('جاهزية الكشّافين', 'Scouting readiness')}>
                <div className="sweep h-full rounded-full bg-gradient-to-r from-emerald to-gold rtl:bg-gradient-to-l" style={{ width: `${readiness.score}%` }} />
              </div>
              <ul className="space-y-2">
                {readiness.items.map((it) => (
                  <li key={it.id} className="flex items-start gap-2.5">
                    <span className={cn('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-black', it.done ? 'bg-emerald text-navy' : 'border border-line-strong text-ink-3')} aria-hidden>{it.done ? '✓' : ''}</span>
                    <div className="min-w-0 flex-1">
                      <p className={cn('text-[13px] font-bold', it.done && 'text-ink-2 line-through decoration-line-strong')}>{tl(it.label)} <span className="text-[11px] font-extrabold text-gold-ink num">+{n(it.weight)}%</span></p>
                      {!it.done && <p className="text-[11.5px] text-ink-3">{tl(it.hint)}</p>}
                    </div>
                  </li>
                ))}
              </ul>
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
