import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { Award, BadgeCheck, Eye, Film, Lock, MapPin, MessageSquareShare, NotebookPen, ScanSearch, Share2, ShieldCheck, Sparkles, Target, TrendingUp, Trophy } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import { ATTR_LABEL, developmentLevel, evidenceFor, potential, scoutingReadiness } from '../../lib/experience'
import type { RoleId } from '../../lib/roles'
import type { Attributes } from '../../lib/types'
import { Badge, Button, LinkButton, TabPanel, Tabs, cn } from '../../components/ui/primitives'
import { Callout, EmptyState, useToast } from '../../components/ui/feedback'
import { SimulatedYouTube, VideoThumb, VisibilityBadge } from '../../components/ui/domain'
import { Breadcrumbs } from '../../components/layout/shell'
import { useSwitchRole } from '../../components/layout/prototype'
import { JerseyBadge, MeaningStat, ProgressStory, SpotlightHero, StageSection, useSigStatus } from '../../components/signature/core'
import { HighlightReel, TalentPassport } from '../../components/signature/talent'
import { useSpotlightMoment } from '../../components/signature/moment'

/* Visibility rules — unchanged from v1. */
/**
 * Tiered Talent Passport privacy
 *  1. The player's own circle (sel.inCircle): his guardian, his own account, or staff of HIS academy —
 *     full passport; preview banner while not live. Other families and other academies' staff are not in it.
 *  2. Verified scouts: full sporting evidence ONLY while guardian scout-visibility consent is active,
 *     or while the guardian has shared this profile with the scout's own club (time-limited, even if private).
 *     Both stop when the yearly consent renewal is overdue. Every scout opening is logged for the family.
 *  3. Everyone else (public visitors, organisers, platform roles on the public site): a sealed teaser.
 * Personal contact details are never shown at any tier; contact always goes academy → guardian.
 */
/** Roles that see the professional "potential vs current" read — scouts only; academy staff and families see development, not potential. */
const POTENTIAL_ROLES: RoleId[] = ['scout']

type Tab = 'overview' | 'highlights' | 'achievements' | 'development'

function Wrapper({ children, name }: { children: ReactNode; name?: string }) {
  const { t } = useI18n()
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <Breadcrumbs items={[{ label: t('الرئيسية', 'Home'), to: '/' }, { label: t('اللاعبون', 'Players'), to: '/search' }, { label: name ?? t('ملف لاعب', 'Player profile') }]} />
      <div className="mt-4">{children}</div>
    </div>
  )
}

/** A closed passport cover: shows that a passport exists without revealing anything inside it. */
function SealedPassport({ title, body, action, icon: Icon = Lock }: { title: ReactNode; body: ReactNode; action?: ReactNode; icon?: typeof Lock }) {
  return (
    <section className="relative mx-auto max-w-lg overflow-hidden rounded-[28px] border border-line-strong tunnel-bg p-8 text-center text-white shadow-[var(--shadow-pop)]">
      <div className="spotlight-cone opacity-70" aria-hidden />
      <p className="relative font-en text-[10.5px] font-extrabold tracking-[0.28em] text-white/50">MOHIBINO · TALENT PASSPORT</p>
      <span className="relative mx-auto mt-6 grid size-20 place-items-center rounded-[26%] border border-white/15 bg-white/[0.06]">
        <Icon className="size-9 text-white/70" aria-hidden />
      </span>
      <div className="relative">{title}</div>
      <p className="relative mx-auto mt-2 max-w-sm text-[14px] text-white/70">{body}</p>
      {action && <div className="relative mt-6">{action}</div>}
    </section>
  )
}

export default function PublicPlayer() {
  const { playerId } = useParams()
  const loc = useLocation()
  const { state, actions } = useStore()
  const { t, tl, n, d } = useI18n()
  const toast = useToast()
  const switchRole = useSwitchRole()
  const { celebrate } = useSpotlightMoment()
  const status = useSigStatus()
  const [tab, setTab] = useState<Tab>('overview')
  const [videoId, setVideoId] = useState<string | undefined>(undefined)
  const revealed = useRef(false)

  const player = sel.player(state, playerId)
  const academy = player ? sel.academy(state, player.academyId) : undefined
  const team = player ? sel.team(state, player.teamId) : undefined
  const inCircle = sel.inCircle(state, player)
  const consentOk = !!player && sel.consentCurrent(state, player.id) && player.status === 'active'
  const share = player && state.role === 'scout' && consentOk ? sel.activeShare(state, player.id, state.orgId) : undefined
  const isPrivate = !player || (!share && (!player.consent.profile || player.visibility === 'private' || player.status !== 'active'))
  const scoutCleared = !!player && !isPrivate && state.role === 'scout' && consentOk && (!!share || player.consent.scoutVisibility)
  const preview = !!player && isPrivate && inCircle
  /** Tier 3, or a scout without active scout-visibility consent: sealed teaser. */
  const limited = !!player && !isPrivate && !inCircle && !scoutCleared
  const discoverable = !!player && sel.discoverable(state).some((p) => p.id === player.id)
  const momentId = `reveal-${player?.id ?? ''}`
  const canReveal = !!player && state.role === 'scout' && discoverable && state.demoState === 'normal'

  const reveal = (markSeen: boolean) => {
    if (!player) return
    const lv = developmentLevel(player)
    celebrate({
      id: momentId,
      kind: 'reveal',
      eyebrow: t('موهبة جديدة تحت العدسة', 'New prospect under the lens'),
      title: tl(player.name),
      body: tl(lv.level.meaning),
      identity: { name: tl(player.name), jersey: player.jersey, hue: player.hue, caption: `${tl(POSITION_LABEL[player.position])} · ${team?.ageGroup ?? ''} · ${tl(academy?.short)}` },
      stat: { value: Math.round(lv.rating), label: t('تقييم المركز', 'Position rating') },
      next: { label: t('افتح جواز الموهبة', 'Open Talent Passport'), to: loc.pathname },
      onClose: markSeen ? () => actions.markMomentSeen(momentId) : undefined,
    })
  }

  // Cinematic reveal the first time a scout opens a new prospect (once; StrictMode-safe).
  const seen = state.experience.seenMoments.includes(momentId)
  useEffect(() => {
    if (!canReveal || seen || revealed.current) return
    revealed.current = true
    reveal(true)
    // oxlint-disable-next-line react/exhaustive-deps -- fire once per prospect; reveal() reads fresh state
  }, [canReveal, seen])

  // The family sees which club opened the full profile, and when (deduped per club per day in the store).
  const viewVia = scoutCleared ? (share ? 'share' : 'scout_visibility') : null
  useEffect(() => {
    if (player && viewVia) actions.recordProfileView(player.id, viewVia)
    // oxlint-disable-next-line react/exhaustive-deps -- once per player/access path
  }, [player?.id, viewVia])

  if (!player) {
    return (
      <Wrapper>
        <h1 className="sr-only">{t('ملف غير موجود', 'Profile not found')}</h1>
        <div className="panel">
          <EmptyState title={t('الملف غير موجود', 'Profile not found')} body={t('قد يكون الرابط غير صحيح أو أُزيل الملف.', 'The link may be wrong or the profile was removed.')} action={<LinkButton to="/search">{t('تصفح اللاعبين', 'Browse players')}</LinkButton>} />
        </div>
      </Wrapper>
    )
  }

  if (isPrivate && !preview) {
    return (
      <Wrapper>
        <SealedPassport
          title={<h1 className="mt-5 text-[22px] font-black">{t('هذا الملف خاص', 'This profile is private')}</h1>}
          body={t('لم يمنح ولي الأمر موافقة على ظهور هذا الملف للعامة. تحمي موهبينو خصوصية القاصرين افتراضيًا.', 'The guardian hasn’t consented to this profile being public. MOHIBINO protects minors’ privacy by default.')}
          action={<LinkButton to="/search" variant="outline-light">{t('تصفح ملفات أخرى', 'Browse other profiles')}</LinkButton>}
        />
      </Wrapper>
    )
  }

  if (limited) {
    const [first, ...rest] = tl(player.name).split(' ')
    const lvl = developmentLevel(player)
    const scoutBlocked = state.role === 'scout'
    return (
      <Wrapper name={`${first} ${rest.join(' ').charAt(0)}.`}>
        <SealedPassport
          icon={ShieldCheck}
          title={
            <>
              <h1 className="mt-5 text-[24px] font-black">{first} {rest.join(' ').charAt(0)}.</h1>
              <p className="mt-1 text-[14px] text-white/70">{tl(POSITION_LABEL[player.position])} · {team?.ageGroup} · {tl(academy?.short)}</p>
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[12.5px] font-bold">{t('مستوى التطور', 'Development level')}: <span className="text-emerald-ink">{tl(lvl.level.name)}</span></p>
              <p className="mt-4 text-[14px] font-extrabold text-emerald-ink">
                {scoutBlocked ? t('لم يفعّل ولي الأمر الظهور للكشّافين بعد', 'The guardian hasn’t enabled scout visibility yet') : t('الأدلة الرياضية الكاملة متاحة للكشّافين الموثّقين فقط', 'Full sporting evidence is for verified scouts only')}
              </p>
            </>
          }
          body={
            scoutBlocked
              ? t('سيظهر جواز الموهبة كاملًا — المهارات واللقطات والتقييمات — عندما يمنح ولي الأمر موافقة الظهور للكشّافين. لا تُعرض أي بيانات تواصل شخصية.', 'The full passport — skills, clips and assessments — appears once the guardian grants scout-visibility consent. No personal contact details are ever shown.')
              : t('هذا عرض تشويقي آمن. المهارات والأدلة متاحة للكشّافين الموثّقين بموافقة ولي الأمر، وأي تواصل يمر عبر الأكاديمية ثم الأسرة.', 'This is a safe teaser. Skills and evidence are available to verified scouts with guardian consent, and any contact goes through the academy and then the family.')
          }
          action={scoutBlocked ? <LinkButton to="/scout/search" variant="outline-light">{t('العودة إلى الاكتشاف', 'Back to discovery')}</LinkButton> : <Button onClick={() => switchRole('scout', `/p/${player.id}`)}>{t('الدخول ككشّاف موثّق', 'Sign in as a verified scout')}</Button>}
        />
      </Wrapper>
    )
  }

  /* ---------------- Full profile ---------------- */

  const level = developmentLevel(player)
  const readiness = scoutingReadiness(state, player)
  const ev = evidenceFor(state, player)
  const pot = potential(player)
  const showPotential = POTENTIAL_ROLES.includes(state.role)
  // Re-checks publishing consent at read time: a withdrawn consent hides the highlight everywhere public.
  const videos = player.videoIds.map((id) => sel.video(state, id)).filter((v): v is NonNullable<typeof v> => !!v && sel.videoPublishable(state, v))
  const current = videos.find((v) => v.id === videoId) ?? videos[0]
  const reelClips = current ? state.clips.filter((c) => current.highlightClipIds.includes(c.id)) : []
  const playersById = Object.fromEntries(state.players.map((p) => [p.id, p]))
  const goalsLabel = player.position === 'GK' ? t('شباك نظيفة', 'Clean sheets') : t('أهداف', 'Goals')

  const copyLink = () => {
    void navigator.clipboard?.writeText(window.location.href).catch(() => {})
    toast({ title: t('تم نسخ رابط الملف (محاكاة)', 'Profile link copied (simulated)'), tone: 'ok' })
  }

  const facts = [
    { k: t('العمر', 'Age'), v: <>{n(player.age)} <span className="text-[11px] text-white/55">{t('سنة', 'yrs')}</span></> },
    { k: t('القميص', 'Jersey'), v: <span className="font-en">#{player.jersey}</span> },
    { k: t('القدم', 'Foot'), v: player.foot === 'left' ? t('اليسرى', 'Left') : player.foot === 'both' ? t('كلتاهما', 'Both') : t('اليمنى', 'Right') },
    { k: t('الطول', 'Height'), v: <>{n(player.heightCm)} <span className="text-[11px] text-white/55">{t('سم', 'cm')}</span></> },
  ]

  const stats = [
    { k: t('مباريات', 'Matches'), v: n(player.stats.matches), m: t('هذا الموسم', 'this season') },
    { k: t('دقائق', 'Minutes'), v: n(player.stats.minutes), m: t('ثقة المدرب بالمشاركة', 'coach trust in selection') },
    { k: goalsLabel, v: n(player.position === 'GK' ? player.stats.cleanSheets : player.stats.goals), m: t('مساهمة حاسمة', 'decisive contribution') },
    { k: t('صناعة', 'Assists'), v: n(player.stats.assists), m: t('يصنع لزملائه', 'creates for teammates') },
    { k: t('دقة التمرير', 'Pass acc.'), v: `${n(player.stats.passAcc)}%`, m: t('يحافظ على الكرة', 'keeps possession') },
    { k: t('أقصى سرعة', 'Top speed'), v: <>{n(player.stats.topSpeed)} <span className="text-[11px] text-ink-3">{t('كم/س', 'km/h')}</span></>, m: t('مسجّلة في المباريات', 'recorded in matches') },
  ]

  return (
    <Wrapper name={tl(player.name)}>
      <div className="space-y-6">
        {share && (
          <Callout tone="info" icon={Share2} title={t(`شاركته الأسرة مع ناديك حتى ${d(share.expiresOn)}`, `The family shared this with your club until ${d(share.expiresOn)}`)}>
            {t('مشاركة مؤقتة ومحددة بناديك فقط. تُسجَّل زيارتك وتراها الأسرة، وأي تواصل يمر عبر الأكاديمية.', 'A time-limited share with your club only. Your visit is logged for the family, and any contact goes through the academy.')}
          </Callout>
        )}
        {preview && (
          <Callout tone="warn" icon={Lock} title={t('معاينة — هذا الملف غير منشور للعامة', 'Preview — this profile is not public')}>
            {t('تراه لأنك ضمن الأكاديمية أو الأسرة. سيظهر للعامة أو للكشافين فقط بعد موافقة ولي الأمر.', 'You see it because you belong to the academy or family. It becomes visible only after guardian consent.')}
          </Callout>
        )}

        {/* Broadcast player introduction */}
        <SpotlightHero
          status={status}
          identity={<JerseyBadge number={player.jersey} name={player.name.en} hue={player.hue} size={104} />}
          eyebrow={
            <span className="inline-flex flex-wrap items-center gap-2">
              {t('تقديم اللاعب', 'Player introduction')} · {team?.ageGroup}
              <VisibilityBadge v={player.visibility} />
            </span>
          }
          title={tl(player.name)}
          subtitle={
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-bold text-white">{tl(POSITION_LABEL[player.position])}{player.secondary && <> · {tl(POSITION_LABEL[player.secondary])}</>}</span>
              {academy && (
                <Link to={`/a/${academy.id}`} className="inline-flex items-center gap-1 font-bold text-cyan-ink hover:underline">
                  {tl(academy.name)} {academy.verified && <BadgeCheck className="size-4 text-cyan" aria-label={t('أكاديمية موثقة', 'Verified academy')} />}
                </Link>
              )}
              <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden /> {tl(player.city)}</span>
            </span>
          }
          stats={[
            { label: t('مستوى التطور', 'Development level'), value: tl(level.level.name), hint: tl(level.level.meaning) },
            { label: t('تقييم المركز', 'Position rating'), value: <>{n(level.rating)} <span className="text-[12px] text-emerald-ink">+{n(level.seasonGain)}</span></>, hint: t('منذ بداية الموسم', 'since season start') },
            { label: t('أدلة موثّقة', 'Verified evidence'), value: n(ev.count), hint: t('لقطات وتقييمات وإنجازات', 'clips, assessments, achievements') },
            { label: t('متوسط التقييم', 'Average rating'), value: n(player.stats.rating), hint: t(`في ${n(player.stats.matches)} مباراة`, `across ${player.stats.matches} matches`) },
          ]}
          actions={
            <>
              <Button icon={MessageSquareShare} onClick={() => switchRole('scout', `/scout/contact/${player.id}`)}>{t('طلب تواصل عبر الأكاديمية', 'Request contact via academy')}</Button>
              <Button variant="outline-light" icon={Share2} onClick={copyLink}>{t('مشاركة', 'Share')}</Button>
              {canReveal && <Button variant="outline-light" icon={Sparkles} onClick={() => reveal(false)}>{t('أعد مشهد التقديم', 'Replay reveal')}</Button>}
            </>
          }
          aside={
            <dl className="grid w-full min-w-[220px] grid-cols-2 gap-2 sm:w-64" aria-label={t('بطاقة اللاعب', 'Player card')}>
              {facts.map((f, i) => (
                <div key={i} style={{ '--i': i } as CSSProperties} className="rounded-2xl border border-white/10 bg-night/50 px-3 py-2.5 text-center">
                  <dt className="text-[11px] font-bold text-white/55">{f.k}</dt>
                  <dd className="mt-0.5 text-[17px] font-black text-white num">{f.v}</dd>
                </div>
              ))}
            </dl>
          }
        />

        <Tabs
          idBase="passport"
          label={t('أقسام الملف', 'Profile sections')}
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'overview', label: t('جواز الموهبة', 'Talent Passport') },
            { id: 'highlights', label: t('شريط اللقطات', 'Highlight Reel'), count: videos.length },
            { id: 'achievements', label: t('الإنجازات', 'Achievements'), count: player.achievements.length },
            { id: 'development', label: t('قصة التطور', 'Progress story') },
          ]}
        />

        <TabPanel idBase="passport" tabId={tab}>
        {tab === 'overview' && (
          <div className="space-y-6">
            <TalentPassport state={state} player={player} academy={academy} team={team} readiness={readiness.score} status={status} />

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <div className="min-w-0 space-y-6">
                <StageSection id="about-h" kicker={t('بكلماته', 'In his words')} title={t('نبذة', 'About')}>
                  <p className="text-[14.5px] leading-relaxed">{tl(player.bio)}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">{player.tags.map((tg) => <Badge key={tg.en} tone="info">{tl(tg)}</Badge>)}</div>
                </StageSection>

                <StageSection id="season-h" kicker={`${tl(team?.name)} · ${team?.season ?? ''}`} title={t('إحصائيات الموسم', 'Season statistics')} meaning={t('أرقام مسجّلة من مباريات رسمية، يراجعها طاقم الأكاديمية.', 'Recorded from official matches and checked by academy staff.')}>
                  <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {stats.map((s) => (
                      <div key={s.k} className="rounded-2xl border border-line bg-surface-2 p-3">
                        <dt className="text-[12px] font-bold text-ink-2">{s.k}</dt>
                        <dd className="mt-0.5 text-[22px] font-black num leading-tight">{s.v}</dd>
                        <dd className="text-[11px] text-ink-3">{s.m}</dd>
                      </div>
                    ))}
                  </dl>
                </StageSection>

                {current && (
                  <StageSection id="latest-h" kicker={t('أحدث ملخص', 'Latest highlight')} title={tl(current.highlightTitle ?? current.title)} action={<Button size="sm" variant="secondary" onClick={() => setTab('highlights')}>{t('شريط اللقطات', 'Highlight Reel')}</Button>}>
                    <SimulatedYouTube video={current} />
                  </StageSection>
                )}
              </div>

              <aside className="min-w-0 space-y-6" aria-label={t('الأدلة والتواصل', 'Evidence and contact')}>
                {showPotential && (
                  <StageSection id="pot-h" kicker={t('قراءة احترافية', 'Professional read')} title={t('الإمكانات مقابل الجاهزية الحالية', 'Potential vs current readiness')} meaning={t('تقدير مبني على العمر ومسار التطور — يُستكمل بمشاهدة اللقطات.', 'Estimate based on age and development path — confirm by watching the clips.')}>
                    <div className="space-y-3">
                      {[
                        { k: t('الجاهزية الحالية', 'Current readiness'), v: pot.current, cls: 'bg-emerald' },
                        { k: t('الإمكانات المتوقعة', 'Projected potential'), v: pot.potential, cls: 'bg-gold' },
                      ].map((r) => (
                        <div key={r.k}>
                          <div className="flex justify-between text-[12.5px]"><span className="font-bold text-ink-2">{r.k}</span><span className="font-black num">{n(r.v)}</span></div>
                          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-line"><div className={cn('sweep h-full rounded-full', r.cls)} style={{ width: `${r.v}%` }} /></div>
                        </div>
                      ))}
                      <p className="rounded-xl border border-gold/30 bg-gold-soft p-3 text-[12.5px] text-ink-2">
                        <ScanSearch className="me-1 inline size-4 text-gold" aria-hidden />
                        {t(`هامش نمو متوقع ${n(pot.growth)} نقطة قبل سن ١٨.`, `Projected growth margin of ${n(pot.growth)} pts before age 18.`)}
                      </p>
                    </div>
                  </StageSection>
                )}

                <StageSection id="ev-h" kicker={t('أدلة يعتمدها المدرب', 'Coach-verified evidence')} title={t('ما الذي يثبت هذه الأرقام؟', 'What backs these numbers?')}>
                  <div className="grid gap-2.5">
                    <MeaningStat icon={Film} tone="emerald" label={t('لقطات موثّقة', 'Verified clips')} value={n(ev.clips.length)} meaning={t('اعتمدها المدرب من مباريات حقيقية', 'Approved by the coach from real matches')} />
                    <MeaningStat icon={Target} tone="cyan" label={t('تقييمات رسمية', 'Formal assessments')} value={n(ev.evaluations.length)} meaning={t('مقارنة بنقطة بداية الموسم', 'Measured against the season start')} />
                    <MeaningStat icon={NotebookPen} tone="sky" label={t('ملاحظات المدرب', 'Coach notes')} value={n(ev.notes.length)} meaning={t('ملاحظات فنية وتكتيكية مؤرّخة', 'Dated technical and tactical notes')} />
                    <MeaningStat icon={Eye} tone="gold" label={t('جاهزية الكشّافين', 'Scouting readiness')} value={`${n(readiness.score)}%`} meaning={readiness.next ? tl(readiness.next.label) : t('ملف مكتمل الأدلة', 'Evidence complete')} />
                  </div>
                </StageSection>

                <Callout tone="info" icon={ShieldCheck} title={t('التواصل عبر الأكاديمية وولي الأمر', 'Contact goes through the academy and guardian')}>
                  {t('لا تُعرض بيانات تواصل اللاعب أو أسرته. يمكن للكشافين الموثقين إرسال طلب تراجعه الأكاديمية ثم ولي الأمر.', 'The player’s and family’s contact details are never shown. Verified scouts can send a request reviewed by the academy, then the guardian.')}
                </Callout>
              </aside>
            </div>
          </div>
        )}

        {tab === 'highlights' && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-6">
              <HighlightReel
                status={status}
                video={current}
                clips={reelClips}
                playersById={playersById}
                focusPlayerId={player.id}
                emptyAction={<p className="text-[12.5px] text-ink-2">{t('تظهر الملخصات بعد مراجعة المدرب وموافقة ولي الأمر على النشر.', 'Highlights appear after coach review and guardian publishing consent.')}</p>}
              />
              {current && (
                <StageSection id="yt-h" kicker={t('منشور على يوتيوب', 'Published on YouTube')} title={t('الملخص الكامل', 'Full highlight')}>
                  <SimulatedYouTube video={current} />
                </StageSection>
              )}
            </div>
            {videos.length > 0 && (
              <StageSection id="list-h" title={t('قائمة الملخصات', 'Highlight list')} meaning={t('الأماكن الذهبية في الشريط هي لحظات هذا اللاعب.', 'Gold segments on the reel are this player’s moments.')}>
                <ul className="space-y-3" aria-label={t('قائمة الملخصات', 'Highlight list')}>
                  {videos.map((v) => (
                    <li key={v.id}>
                      <button type="button" onClick={() => setVideoId(v.id)} aria-pressed={current?.id === v.id} className={cn('flex w-full gap-3 rounded-2xl border p-2 text-start transition-colors', current?.id === v.id ? 'border-emerald/60 bg-emerald-soft' : 'border-line bg-surface-2 hover:border-line-strong')}>
                        <VideoThumb video={v} className="w-28 shrink-0" />
                        <span className="min-w-0 py-1">
                          <span className="line-clamp-2 block text-[13.5px] font-extrabold">{tl(v.highlightTitle ?? v.title)}</span>
                          <span className="mt-1 block text-[12px] text-ink-2">{d(v.publishedAt ?? v.date)} · <span className="num">{n(v.views ?? 0)}</span> {t('مشاهدة', 'views')}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </StageSection>
            )}
          </div>
        )}

        {tab === 'achievements' && (
          player.achievements.length === 0 ? (
            <div className="panel"><EmptyState icon={Trophy} title={t('لا توجد إنجازات مسجلة بعد', 'No achievements recorded yet')} body={t('تُسجَّل الإنجازات عندما توثّقها الأكاديمية — جائزة، اختيار، أو محطة في المسيرة.', 'Achievements are recorded when the academy verifies them — an award, a selection or a career milestone.')} /></div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 stagger">
              {player.achievements.map((a, i) => (
                <li key={a.id} style={{ '--i': i } as CSSProperties} className="panel relative overflow-hidden p-5">
                  <div className={cn('pointer-events-none absolute -top-12 end-[-20%] size-40 rounded-full blur-2xl', a.kind === 'award' ? 'bg-gold/20' : a.kind === 'selection' ? 'bg-cyan/20' : 'bg-emerald/20')} aria-hidden />
                  <span className={cn('relative grid size-12 place-items-center rounded-2xl', a.kind === 'award' ? 'bg-gold-soft text-gold-ink' : a.kind === 'selection' ? 'bg-cyan-soft text-cyan-ink' : 'bg-emerald-soft text-emerald-ink')}>
                    {a.kind === 'award' ? <Trophy className="size-6" aria-hidden /> : a.kind === 'selection' ? <Award className="size-6" aria-hidden /> : <TrendingUp className="size-6" aria-hidden />}
                  </span>
                  <p className="relative mt-3 text-[11.5px] font-extrabold text-ink-3">{a.kind === 'award' ? t('جائزة', 'Award') : a.kind === 'selection' ? t('اختيار', 'Selection') : t('محطة', 'Milestone')} · {d(a.date)}</p>
                  <h3 className="relative mt-1 text-[16px] font-extrabold leading-snug">{tl(a.title)}</h3>
                </li>
              ))}
            </ul>
          )
        )}

        {tab === 'development' && (
          <StageSection id="dev-h" kicker={t('قصة التطور', 'Progress story')} title={t('كيف تغيّر هذا الموسم', 'How he changed this season')} meaning={t('ملخصات تقييمات المدرب المعتمدة للنشر', 'Coach assessment summaries approved for publishing')}>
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
        )}
        </TabPanel>
      </div>
    </Wrapper>
  )
}

