import { Link } from 'react-router'
import { Activity, ArrowRight, BadgeCheck, Clapperboard, Dumbbell, ExternalLink, Film, HeartHandshake, Inbox, MailCheck, Medal, NotebookPen, Scissors, ShieldCheck, UserCog, UserPlus, Users } from 'lucide-react'
import { LinkButton, ProgressBar, cn } from '../../components/ui/primitives'
import { Timeline } from '../../components/ui/data'
import { JourneyRail, MeaningStat, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus, type RailStage } from '../../components/signature/core'
import { l, useI18n, type L } from '../../lib/i18n'
import { JOURNEY_PLAYER_ID, sel, useStore } from '../../lib/store'
import { monthlyFunnel, talentFunnel, teamHealth } from '../../lib/experience'
import { useShowLater } from '../../lib/mvp'
import { activePlayerCount, monthlyPrice, planLabel } from '../../lib/pricing'
import type { ContactStatus } from '../../lib/types'

const SEED_TEAMS = ['t-u13', 't-u15', 't-u17', 't-sahel-u17', 't-suqoor-u17']
const SEED_VIDEOS = ['v-final', 'v-train', 'v-friendly', 'v-u13', 'v-sahel', 'v-suqoor']

/** Where each funnel stage is moved forward. */
const FUNNEL_LINK: Record<string, { to: string; cta: L }> = {
  registered: { to: '/academy/players', cta: l('دليل اللاعبين', 'Player directory') },
  consented: { to: '/academy/invitations', cta: l('متتبع الموافقات', 'Consent tracker') },
  evidence: { to: '/media', cta: l('استوديو اللحظات', 'Moments studio') },
  // MVP monthly loop
  clips: { to: '/coach/clips', cta: l('مراجعة اللقطات', 'Clip review') },
  drill: { to: '/coach/drills', cta: l('تمارين البيت', 'Home drills') },
  done: { to: '/coach/drills', cta: l('تمارين البيت', 'Home drills') },
  report: { to: '/academy/players', cta: l('شهر كل أسرة', 'Each family’s month') },
  discoverable: { to: '/academy/players', cta: l('إعدادات الظهور', 'Visibility') },
  interest: { to: '/academy/requests', cta: l('طلبات التواصل', 'Contact requests') },
  trial: { to: '/academy/requests', cta: l('مسار التجارب', 'Trial pipeline') },
}

const PIPE: { status: ContactStatus; label: L; meaning: L; cls: string }[] = [
  { status: 'pending_academy', label: l('بانتظار الأكاديمية', 'With the academy'), meaning: l('راجع وأحِل لولي الأمر', 'Review and forward to the guardian'), cls: 'border-warning/40 bg-warning-soft text-warning-ink' },
  { status: 'pending_guardian', label: l('بانتظار الأسرة', 'With the family'), meaning: l('القرار لولي الأمر', 'The guardian decides'), cls: 'border-cyan/40 bg-cyan-soft text-cyan-ink' },
  { status: 'approved', label: l('مقبولة', 'Approved'), meaning: l('تواصل منظّم عبر الأكاديمية', 'Structured contact via the academy'), cls: 'border-emerald/40 bg-emerald-soft text-emerald-ink' },
  { status: 'declined', label: l('مرفوضة', 'Declined'), meaning: l('أُغلقت مع سجل تدقيق', 'Closed with an audit trail'), cls: 'border-line bg-surface-2 text-ink-2' },
]

/** Academy Command Center — North Star #8. */
export default function AcademyDashboardPage() {
  const { state } = useStore()
  const { t, tl, n, d } = useI18n()
  const status = useSigStatus()
  // MVP: the dashboard follows the monthly family loop; discovery (scouts, trials, public page) is a later feature.
  const showLater = useShowLater()
  const acadId = sel.currentAcademyId(state)
  const academy = sel.academy(state, acadId)
  const players = state.players.filter((p) => p.academyId === acadId)
  const funnel = showLater ? talentFunnel(state, acadId) : monthlyFunnel(state, acadId)
  const health = teamHealth(state, acadId)
  const invites = state.invitations.filter((i) => i.academyId === acadId)
  const undecided = invites.filter((i) => i.status === 'sent' || i.status === 'opened')
  const pendingConsents = state.consentRequests.filter((r) => r.academyId === acadId && r.status === 'pending')
  const requests = showLater ? state.contactRequests.filter((r) => players.some((p) => p.id === r.playerId)) : []
  const openRequests = requests.filter((r) => r.status === 'pending_academy')
  const staff = state.staff.filter((s) => s.academyId === acadId)
  const invitedStaff = staff.filter((s) => s.status === 'invited')
  const coaches = staff.filter((s) => s.role === 'coach')
  const videos = state.videos.filter((v) => v.academyId === acadId)
  const academyClips = state.clips.filter((c) => videos.some((v) => v.id === c.videoId))
  const reviewed = academyClips.filter((c) => c.status !== 'suggested').length
  const published = videos.filter((v) => v.status === 'published').length
  const salman = sel.player(state, JOURNEY_PLAYER_ID)
  const newVideos = state.videos.filter((v) => !SEED_VIDEOS.includes(v.id))
  const consentRate = players.length ? Math.round((players.filter((p) => p.consent.profile).length / players.length) * 100) : 0
  const avgAttendance = health.length ? Math.round(health.reduce((s, h) => s + h.attendance, 0) / health.length) : 0
  const avgRetention = health.length ? Math.round(health.reduce((s, h) => s + h.retention, 0) / health.length) : 0
  const billable = activePlayerCount(state, acadId)
  const consented = players.filter((p) => p.consent.profile)
  const families = new Set(players.map((p) => p.guardianId)).size
  const consentedFamilies = new Set(consented.map((p) => p.guardianId)).size
  const withPublishing = players.filter((p) => p.consent.publishing).length
  const playerIds = new Set(players.map((p) => p.id))
  const academyDrills = state.drillAssignments.filter((a) => playerIds.has(a.playerId) && a.status !== 'withdrawn')
  const drillsReviewed = academyDrills.filter((a) => a.status === 'reviewed').length
  const withReel = consented.filter((p) => sel.familyReel(state, p.id).length > 0).length

  // Primary demo journey (academy-side steps) — kept as a Journey Rail.
  const steps = [
    { id: 'profile', label: t('ملف الأكاديمية', 'Academy profile'), done: state.onboardingDone, to: '/onboarding/academy' },
    { id: 'team', label: t('فريق جديد', 'New team'), done: state.teams.some((x) => !SEED_TEAMS.includes(x.id)), to: '/academy/teams' },
    { id: 'invite', label: t('دعوة سليم وأسرته', 'Invite Selim & family'), done: !!salman && salman.status !== 'draft', to: '/academy/invitations' },
    { id: 'consent', label: t('موافقة ولي الأمر', 'Guardian consent'), done: !!salman?.consent.profile, to: '/academy/invitations' },
    { id: 'upload', label: t('المدرب يصوّر مباراة', 'Coach films a match'), done: newVideos.length > 0, to: '/coach/upload' },
    { id: 'review', label: t('مراجعة المدرب', 'Coach review'), done: newVideos.some((v) => !['processing', 'review'].includes(v.status)), to: '/coach/clips' },
    { id: 'reel', label: t('ريل العائلة', 'Family reel'), done: !!salman && sel.familyReel(state, salman.id).length > 0, to: '/coach/clips' },
    { id: 'drill', label: t('أول تمرين بيت', 'First home drill'), done: !!salman && sel.drillsOf(state, salman.id).length > 0, to: '/coach/drills' },
    showLater
      ? { id: 'requests', label: t('طلبات الكشّافين', 'Scout requests'), done: openRequests.length === 0, to: '/academy/requests' }
      : { id: 'report', label: t('تقرير الشهر للأسرة', 'Monthly family report'), done: state.familyReports.some((r) => r.playerId === JOURNEY_PLAYER_ID), to: `/coach/players/${JOURNEY_PLAYER_ID}/report` },
  ]
  const firstOpen = steps.findIndex((s) => !s.done)
  const rail: RailStage[] = steps.map((s, i) => ({ id: s.id, label: s.label, to: s.to, state: s.done ? 'done' : i === firstOpen ? 'current' : 'upcoming' }))
  const nextStep = steps[firstOpen]

  const notesThisMonth = (name: L) => state.coachNotes.filter((c) => c.date >= '2026-11-01' && c.author.en.includes(name.en)).length

  const alerts = [
    pendingConsents.length > 0 && { id: 'consent', icon: ShieldCheck, title: t(`${n(pendingConsents.length)} طلب موافقة بانتظار الأسر`, `${pendingConsents.length} consent requests awaiting families`), body: showLater ? t('بدونها لا تُنشر لقطات اللاعبين ولا يراهم الكشّافون.', 'Without them, clips stay unpublished and scouts can’t see the players.') : t('بدونها لا تُصوَّر لقطات اللاعب ولا يصل تقرير الشهر لأسرته.', 'Without them, the player can’t be filmed and the monthly report can’t reach the family.'), to: '/academy/invitations', cta: t('المتتبع', 'Tracker') },
    openRequests.length > 0 && { id: 'requests', icon: Inbox, title: t(`${n(openRequests.length)} طلب تواصل ينتظر مراجعتك`, `${openRequests.length} contact requests awaiting your review`), body: t('الكشّاف لا يصل للأسرة إلا بعد إحالتك.', 'Scouts reach families only after you forward.'), to: '/academy/requests', cta: t('راجع', 'Review') },
    invitedStaff.length > 0 && { id: 'staff', icon: UserCog, title: t(`${n(invitedStaff.length)} دعوة طاقم لم تُفعَّل`, `${invitedStaff.length} staff invitation(s) not yet accepted`), body: invitedStaff.map((s) => tl(s.name)).join(t('، ', ', ')), to: '/academy/staff', cta: t('الطاقم', 'Staff') },
  ].filter(Boolean) as { id: string; icon: typeof Inbox; title: string; body: string; to: string; cta: string }[]

  const audit = state.audit.filter((a) => ['academy_owner', 'ops_manager', 'guardian', 'scout', 'coach', 'media_manager'].includes(a.role)).slice(0, 5)
  const maxFunnel = Math.max(1, funnel[0]?.value ?? 1)

  return (
    <StageGate requiredRoles={['academy_owner', 'ops_manager']}>
      <div className="space-y-6">
        <SpotlightHero
          status={status}
          identity={
            <span className="relative grid size-[88px] place-items-center rounded-[28%] border border-white/20 text-white shadow-[var(--shadow-pop)]" style={{ background: `linear-gradient(150deg, hsl(${academy?.hue ?? 150} 60% 38%), var(--color-navy))` }} role="img" aria-label={tl(academy?.name)}>
              <span className="text-[26px] font-black">{tl(academy?.short).replace(/^(ال|Al\s+)/, '').slice(0, 2)}</span>
              {academy?.verified && <BadgeCheck className="absolute -bottom-2 -end-2 size-7 rounded-full bg-night p-0.5 text-emerald" aria-hidden />}
            </span>
          }
          eyebrow={t(`مركز قيادة الأكاديمية · ${academy ? planLabel(academy.plan).ar : ''} · ${n(billable)} لاعبين نشطين ≈ ${n(monthlyPrice(billable))} ج.م/شهر`, `Academy Command Center · ${academy ? planLabel(academy.plan).en : ''} · ${billable} active players ≈ EGP ${monthlyPrice(billable)}/mo`)}
          title={tl(academy?.name)}
          subtitle={t(`${academy?.city.ar ?? ''} · تأسست ${academy?.founded ?? ''} · ${academy?.verified ? 'أكاديمية موثّقة' : 'بانتظار التوثيق'} — نظام تطوير تثق به الأسر: موافقة واضحة، تمارين من المدرب، وتقدّم تراه كل شهر.`, `${academy?.city.en ?? ''} · founded ${academy?.founded ?? ''} · ${academy?.verified ? 'verified academy' : 'verification pending'} — a development system families trust: clear consent, coach drills and progress they see every month.`)}
          objective={{
            label: t('أولويتك الآن', 'Your priority now'),
            title: undecided.length ? t(`${n(undecided.length)} أسرة لم تحسم الموافقة بعد`, `${undecided.length} ${undecided.length === 1 ? "family" : "families"} still to decide on consent`) : nextStep ? nextStep.label : t('كل الدعوات محسومة', 'All invitations are decided'),
            cta: <LinkButton to={undecided.length ? '/academy/invitations' : nextStep?.to ?? '/academy/invitations'} size="sm" iconEnd={ArrowRight}>{t('تابع الآن', 'Follow up')}</LinkButton>,
          }}
          stats={[
            { label: t('أسر وافقت', 'Families consented'), value: `${n(consentedFamilies)}/${n(families)}`, hint: t('الأساس قبل أي تصوير', 'the basis before any filming') },
            { label: t('لاعبون', 'Players'), value: n(players.length), hint: t(`في ${n(health.length)} فرق`, `across ${health.length} teams`) },
            { label: t('تمارين بيت مُقيّمة', 'Home drills reviewed'), value: `${n(drillsReviewed)}/${n(academyDrills.length)}`, hint: t('تمارين أرسلها المدربون', 'drills sent by coaches') },
            { label: t('أسر لديها ريل', 'Families with a reel'), value: n(withReel), hint: t('لقطات خاصة اعتمدها المدرب', 'private coach-approved clips') },
          ]}
          actions={
            <>
              <LinkButton to="/academy/invitations" size="sm" icon={UserPlus}>{t('ادعُ موهبة', 'Invite talent')}</LinkButton>
              <LinkButton to="/academy/teams" size="sm" variant="outline-light" icon={Users}>{t('الفرق', 'Teams')}</LinkButton>
              {showLater && <LinkButton to={`/a/${acadId}`} size="sm" variant="outline-light" icon={ExternalLink}>{t('الصفحة العامة', 'Public page')}</LinkButton>}
            </>
          }
        />

        {/* Consent first — the trust story families buy into */}
        <StageSection id="consent-h" kicker={t('الثقة أولًا', 'Trust first')} title={t(`${n(consentedFamilies)} من ${n(families)} أسر وافقت`, `${consentedFamilies} of ${families} families have consented`)} meaning={t('لا تصوير ولا لقطات ولا تمارين قبل موافقة ولي الأمر — والسحب يُزيل كل شيء فورًا.', 'No filming, clips or drills before the guardian consents — and withdrawal removes everything immediately.')} action={<LinkButton to="/academy/invitations" size="sm" variant="secondary" iconEnd={ArrowRight}>{t('متتبع الموافقات', 'Consent tracker')}</LinkButton>}>
          <ProgressBar value={consentedFamilies} max={Math.max(1, families)} label={t('نسبة الأسر الموافقة', 'Share of families consented')} />
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MeaningStat icon={HeartHandshake} tone="emerald" label={t('ملفات تطوير مفعّلة', 'Development profiles on')} value={`${n(consentRate)}%`} meaning={t(`${n(consented.length)} لاعب يمكن تقييمه وإرسال تمارين له`, `${consented.length} players can be assessed and sent drills`)} />
            <MeaningStat icon={ShieldCheck} tone="gold" label={t('بانتظار قرار الأسرة', 'Awaiting the family')} value={n(pendingConsents.length + undecided.length)} meaning={t('طلبات ودعوات لم تُحسم بعد', 'requests and invitations not yet decided')} />
            <MeaningStat icon={Film} tone="cyan" label={t('موافقة النشر العام', 'Public publishing consent')} value={n(withPublishing)} meaning={t('اختياري — الريل العائلي لا يحتاجها', 'optional — the family reel does not need it')} />
            <MeaningStat icon={Dumbbell} tone="emerald" label={t('تمارين بيت مفتوحة', 'Open home drills')} value={n(academyDrills.length - drillsReviewed)} meaning={t('بانتظار تصوير اللاعب أو تقييم المدرب', 'waiting for the player’s video or the coach’s review')} />
          </div>
        </StageSection>

        {/* Talent funnel */}
        <StageSection id="funnel-h" kicker={showLater ? t('مسار إنتاج المواهب', 'Talent production line') : t('شهر الأسر', 'The families’ month')} title={showLater ? t('من التسجيل إلى الاكتشاف', 'From registration to discovery') : t('من التسجيل إلى تقرير الشهر', 'From registration to the monthly report')} meaning={t('كل مرحلة تشرح ما تعنيه، ومن أين تحرّكها للأمام.', 'Each stage says what it means and where you move it forward.')}>
          <SigFrame status={status} empty={{ icon: Users, title: t('لا مواهب في المسار بعد', 'No talent in the pipeline yet'), body: t('ابدأ بدعوة أول لاعب وأسرته — ستظهر رحلته هنا مرحلة بمرحلة.', 'Start by inviting your first player and family — their journey appears here stage by stage.'), action: <LinkButton to="/academy/invitations" size="sm" icon={UserPlus}>{t('ادعُ موهبة', 'Invite talent')}</LinkButton> }}>
            <ol className="grid gap-2.5 md:grid-cols-3 xl:grid-cols-6">
              {funnel.map((f, i) => {
                // Share of all registered players — stages are not strictly nested, so never compare to the previous stage.
                const conv = i > 0 && funnel[0].value ? Math.round((f.value / funnel[0].value) * 100) : null
                const link = FUNNEL_LINK[f.id]
                return (
                  <li key={f.id}>
                    <Link to={link.to} className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface-2 p-3.5 transition-colors hover:border-[var(--role-a)]/60">
                      <span className="absolute inset-x-0 bottom-0 bg-[rgb(var(--role-a-rgb)/0.12)] transition-[height] duration-700" style={{ height: `${(f.value / maxFunnel) * 100}%` }} aria-hidden />
                      <span className="relative flex items-center justify-between gap-2 text-[11px] font-bold text-ink-3">
                        <span className="num">{n(i + 1)}</span>
                        {conv !== null && <span className="rounded-full bg-inset px-1.5 num" title={t('من إجمالي المسجّلين', 'of all registered players')}>{n(conv)}%</span>}
                      </span>
                      <span className="relative mt-1 text-[28px] font-black leading-none num">{n(f.value)}</span>
                      <span className="relative mt-1 text-[13px] font-extrabold">{tl(f.label)}</span>
                      <span className="relative mt-0.5 text-[11.5px] leading-snug text-ink-2">{tl(f.meaning)}</span>
                      <span className="relative mt-auto inline-flex items-center gap-1 pt-2.5 text-[11.5px] font-extrabold text-[var(--role-ink)]">{tl(link.cta)} <ArrowRight className="size-3.5 rtl:-scale-x-100" aria-hidden /></span>
                    </Link>
                  </li>
                )
              })}
            </ol>
          </SigFrame>
        </StageSection>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            {/* Journey checklist */}
            <StageSection id="journey-h" kicker={t('رحلة العرض الأساسية', 'Primary demo journey')} title={t(`أُنجز ${n(steps.filter((s) => s.done).length)} من ${n(steps.length)} خطوات الأكاديمية`, `${steps.filter((s) => s.done).length} of ${steps.length} academy steps done`)} meaning={t('خطوات الأكاديمية في رحلة سليم من الدعوة حتى طلب الكشّاف.', 'The academy’s part in Selim’s journey, from invitation to the scout request.')} action={nextStep && <LinkButton size="sm" to={nextStep.to} iconEnd={ArrowRight}>{t('الخطوة التالية', 'Next step')}</LinkButton>}>
              <JourneyRail status={status} stages={rail} label={t('رحلة العرض الأساسية', 'Primary demo journey')} />
            </StageSection>

            {/* Squad health */}
            <StageSection id="health-h" kicker={t('صحة الفرق', 'Squad health')} title={t('الحضور والاستمرارية والجاهزية', 'Attendance, retention and readiness')} meaning={t('الحضور المنتظم يسبق التطور؛ الاستمرارية تعني أن الأسر تثق ببرنامجك.', 'Consistent attendance comes before development; retention means families trust your programme.')} action={<LinkButton to="/academy/teams" size="sm" variant="secondary">{t('كل الفرق', 'All teams')}</LinkButton>}>
              <SigFrame status={status} empty={{ icon: Users, title: t('لا فرق بعد', 'No teams yet'), body: t('أنشئ فريقًا لتتابع حضوره واستمراريته هنا.', 'Create a team to track its attendance and retention here.'), action: <LinkButton to="/academy/teams" size="sm">{t('أنشئ فريقًا', 'Create a team')}</LinkButton> }}>
                <div className="mb-4 grid gap-3 sm:grid-cols-2">
                  <MeaningStat icon={Activity} tone="emerald" label={t('متوسط الحضور', 'Average attendance')} value={`${n(avgAttendance)}%`} meaning={avgAttendance >= 85 ? t('برنامج منتظم — حافظ على الإيقاع', 'A steady programme — keep the rhythm') : t('تابع الفرق الأقل حضورًا هذا الأسبوع', 'Follow up with the lowest-attending teams this week')} />
                  <MeaningStat icon={ShieldCheck} tone="cyan" label={t('معدل الاستمرارية', 'Retention')} value={`${n(avgRetention)}%`} meaning={t('لاعبون عادوا للموسم الجديد', 'players who returned for the new season')} />
                </div>
                <ul className="grid gap-3 md:grid-cols-2">
                  {health.map((h) => (
                    <li key={h.team.id}>
                      <Link to={`/academy/teams/${h.team.id}`} className="block rounded-2xl border border-line bg-surface-2 p-3.5 transition-colors hover:border-line-strong">
                        <div className="flex items-center justify-between gap-2">
                          <span className="min-w-0">
                            <span className="block truncate text-[14px] font-extrabold">{tl(h.team.name)}</span>
                            <span className="block truncate text-[11.5px] text-ink-3">{tl(h.team.coachName)}</span>
                          </span>
                          <span className="shrink-0 rounded-full bg-inset px-2 py-0.5 text-[11px] font-bold text-ink-2">{h.team.ageGroup}</span>
                        </div>
                        <div className="mt-3 space-y-2">
                          <HealthBar label={t('الحضور', 'Attendance')} value={h.attendance} />
                          <HealthBar label={t('الاستمرارية', 'Retention')} value={h.retention} tone="cyan" />
                        </div>
                        <p className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-ink-2">
                          <span><span className="font-extrabold text-ink num">{n(h.consented)}/{n(h.players)}</span> {t('بموافقة الأسرة', 'with family consent')}</span>
                          <span className={cn(h.injuries > 0 && 'text-warning-ink')}><span className="font-extrabold num">{n(h.injuries)}</span> {t('إصابات', 'injuries')}</span>
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </SigFrame>
            </StageSection>

            {/* Programme performance & coach activity */}
            <StageSection id="prog-h" kicker={t('أداء البرنامج', 'Programme performance')} title={showLater ? t('نشاط المدربين وفريق الإعلام', 'Coach and media activity') : t('نشاط المدربين', 'Coach activity')} meaning={showLater ? t('التقييمات واللقطات المعتمدة هي ما يحوّل التدريب إلى أدلة يراها الكشّافون.', 'Assessments and approved clips turn training into evidence scouts can see.') : t('التقييمات واللقطات المعتمدة هي ما يحوّل التدريب إلى تقدّم تراه الأسرة.', 'Assessments and approved clips turn training into progress the family can see.')}>
              <div className="grid gap-3 sm:grid-cols-3">
                <MeaningStat icon={NotebookPen} tone="cyan" label={t('تقييمات هذا الشهر', 'Assessments this month')} value={n(state.coachNotes.filter((c) => c.date >= '2026-11-01' && players.some((p) => p.id === c.playerId)).length)} meaning={t('ملاحظات موثّقة في تقارير التطور', 'documented in development reports')} />
                <MeaningStat icon={Scissors} tone="gold" label={t('لقطات تمت مراجعتها', 'Clips reviewed')} value={`${n(reviewed)}/${n(academyClips.length)}`} meaning={t('اقتراحات الذكاء الاصطناعي بعد حكم المدرب', 'AI suggestions after a coach’s judgement')} />
                {showLater
                  ? <MeaningStat icon={Clapperboard} tone="emerald" label={t('ملخصات منشورة', 'Published highlights')} value={n(published)} meaning={t(`من ${n(videos.length)} فيديو في الاستوديو`, `of ${videos.length} videos in the studio`)} />
                  : <MeaningStat icon={Clapperboard} tone="emerald" label={t('ريل العائلة', 'Family reel')} value={`${n(withReel)}/${n(consented.length)}`} meaning={t('أسر وصلتها لقطات معتمدة لابنها', 'families with approved clips of their child')} />}
              </div>
              <ul className="mt-4 divide-y divide-line">
                {coaches.map((c) => {
                  const count = notesThisMonth(c.name)
                  return (
                    <li key={c.id} className="flex items-center gap-3 py-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-cyan-soft text-cyan-ink"><UserCog className="size-[18px]" aria-hidden /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-extrabold">{tl(c.name)}</span>
                        <span className="block text-[11.5px] text-ink-3">{c.teams.map((id) => state.teams.find((x) => x.id === id)?.ageGroup).filter(Boolean).join(' · ') || t('بلا فريق', 'No team')} · {t(`آخر نشاط ${d(c.lastActive)}`, `active ${d(c.lastActive)}`)}</span>
                      </span>
                      <span className="text-end">
                        <span className="block text-[16px] font-black num">{n(count)}</span>
                        <span className="block text-[11px] text-ink-3">{t('تقييم هذا الشهر', 'assessments')}</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </StageSection>

            {/* Trial pipeline — scouts are a later feature */}
            {showLater && <StageSection id="trial-h" kicker={t('مسار التجارب', 'Trial pipeline')} title={t('اهتمام الكشّافين بمواهبك', 'Scout interest in your talent')} meaning={t('لا يصل أي كشّاف لأسرة دون مراجعتك وموافقة ولي الأمر.', 'No scout reaches a family without your review and the guardian’s consent.')} action={<LinkButton to="/academy/requests" size="sm" variant="secondary" iconEnd={ArrowRight}>{t('راجع الطلبات', 'Review requests')}</LinkButton>}>
              <SigFrame status={status} empty={{ icon: Inbox, title: t('لا اهتمام من الكشّافين بعد', 'No scout interest yet'), body: t('انشر ملخصات معتمدة لمواهبك الموافَق عليها ليظهروا في بحث الكشّافين.', 'Publish approved highlights for consented players so they appear in scout search.') }}>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {PIPE.map((col) => {
                    const items = requests.filter((r) => r.status === col.status)
                    return (
                      <div key={col.status} className="rounded-2xl border border-line bg-surface-2 p-3">
                        <div className={cn('rounded-xl border px-2.5 py-1.5', col.cls)}>
                          <p className="flex items-center justify-between text-[12px] font-extrabold"><span>{tl(col.label)}</span><span className="num">{n(items.length)}</span></p>
                          <p className="text-[11px] opacity-80">{tl(col.meaning)}</p>
                        </div>
                        <ul className="mt-2 space-y-1.5">
                          {items.slice(0, 3).map((r) => (
                            <li key={r.id}>
                              <Link to="/academy/requests" className="block rounded-xl px-2 py-1.5 hover:bg-white/[0.04]">
                                <span className="block truncate text-[12.5px] font-bold">{tl(sel.player(state, r.playerId)?.name)}</span>
                                <span className="block truncate text-[11px] text-ink-3">{tl(r.club)} · {d(r.createdAt)}</span>
                              </Link>
                            </li>
                          ))}
                          {items.length === 0 && <li className="px-2 py-1.5 text-[11.5px] text-ink-3">—</li>}
                        </ul>
                      </div>
                    )
                  })}
                </div>
              </SigFrame>
            </StageSection>}
          </div>

          <aside className="min-w-0 space-y-6" aria-label={t('التنبيهات والهوية', 'Alerts and identity')}>
            <StageSection id="ops-h" kicker={t('تنبيهات تشغيلية', 'Operational alerts')} title={t('يحتاج قرارك', 'Needs your decision')}>
              <SigFrame status={status} empty={{ icon: ShieldCheck, title: t('لا تنبيهات', 'No alerts'), body: t('سنخبرك عند وجود موافقات أو طلبات معلّقة.', 'We’ll tell you when consents or requests are pending.') }}>
                {alerts.length === 0 ? (
                  <p className="text-[13px] text-ink-2">{t('كل شيء محسوم.', 'Everything is decided.')}</p>
                ) : (
                  <ul className="space-y-2.5">
                    {alerts.map((a) => (
                      <li key={a.id} className="flex items-start gap-3 rounded-2xl border border-line bg-surface-2 p-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-warning-soft text-warning-ink"><a.icon className="size-[18px]" aria-hidden /></span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-extrabold leading-snug">{a.title}</p>
                          <p className="mt-0.5 text-[11.5px] text-ink-2">{a.body}</p>
                          <Link to={a.to} className="mt-1.5 inline-flex items-center gap-1 text-[12px] font-extrabold text-[var(--role-ink)] hover:underline">{a.cta} <ArrowRight className="size-3.5 rtl:-scale-x-100" aria-hidden /></Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </SigFrame>
            </StageSection>

            {/* Consent overview */}
            <StageSection id="consent-h" kicker={t('الموافقات', 'Consent')} title={t('ما سمحت به الأسر', 'What families have allowed')} action={<LinkButton size="sm" variant="ghost" to="/academy/invitations" icon={MailCheck}>{t('المتتبع', 'Tracker')}</LinkButton>}>
              <div className="space-y-3">
                {[
                  { label: t('موافقة الملف', 'Profile consent'), v: players.filter((p) => p.consent.profile).length, meaning: t('يمكن تطوير الملف داخليًا', 'profile can be developed') },
                  { label: t('موافقة النشر', 'Publishing consent'), v: players.filter((p) => p.consent.publishing).length, meaning: t('تُنشر لقطاتهم في الملخصات', 'clips can go into highlights') },
                  { label: showLater ? t('الظهور للكشّافين', 'Scout visibility') : t('الظهور للكشّافين — لاحقًا', 'Scout visibility — later'), v: players.filter((p) => p.consent.scoutVisibility).length, meaning: t('يظهرون في بحث الكشّافين', 'appear in scout search') },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="flex justify-between text-[12.5px]"><span className="font-bold">{row.label}</span><span className="font-extrabold num">{n(row.v)}/{n(players.length)}</span></div>
                    <HealthBar value={players.length ? Math.round((row.v / players.length) * 100) : 0} label={row.label} hideLabel />
                    <p className="mt-0.5 text-[11px] text-ink-3">{row.meaning}</p>
                  </div>
                ))}
              </div>
            </StageSection>

            {/* Public identity */}
            {showLater && academy && (
              <StageSection id="identity-h" kicker={t('الهوية العامة', 'Public identity')} title={t('كيف يراكم الكشّافون والأسر', 'How scouts and families see you')}>
                <div className="overflow-hidden rounded-2xl border border-line">
                  <div className="p-4 text-white" style={{ background: `linear-gradient(135deg, hsl(${academy.hue} 55% 26%), var(--color-navy))` }}>
                    <p className="flex items-center gap-1.5 text-[15px] font-extrabold">{tl(academy.name)} {academy.verified && <BadgeCheck className="size-4 text-emerald" aria-label={t('موثّقة', 'Verified')} />}</p>
                    <p className="mt-0.5 text-[12px] text-white/70">{tl(academy.city)} · {t(`تأسست ${academy.founded}`, `Founded ${academy.founded}`)}</p>
                  </div>
                  <div className="space-y-3 bg-surface-2 p-4">
                    <p className="line-clamp-3 text-[12.5px] text-ink-2">{tl(academy.about)}</p>
                    <ul className="space-y-1.5">
                      {academy.honours.map((h, i) => (
                        <li key={i} className="flex items-start gap-2 text-[12.5px]"><Medal className="mt-0.5 size-3.5 shrink-0 text-gold" aria-hidden /><span>{tl(h)}</span></li>
                      ))}
                    </ul>
                    <p className="text-[11.5px] text-ink-3">{academy.verified ? t('شارة التوثيق تزيد ثقة الكشّافين في الأدلة المنشورة.', 'The verified badge raises scout trust in published evidence.') : t('أكمل التوثيق ليثق الكشّافون في أدلتك.', 'Complete verification so scouts trust your evidence.')}</p>
                    <LinkButton to={`/a/${academy.id}`} size="sm" variant="secondary" icon={ExternalLink} block>{t('معاينة الصفحة العامة', 'Preview public page')}</LinkButton>
                  </div>
                </div>
              </StageSection>
            )}

            <StageSection id="activity-h" kicker={t('سجل النشاط', 'Activity')} title={t('آخر ما حدث', 'What just happened')} meaning={t('من سجل التدقيق', 'From the audit log')}>
              <Timeline
                items={audit.map((a) => ({
                  id: a.id,
                  title: <>{tl(a.actor)} — {tl(a.action)} <span className="text-ink-2">· {tl(a.target)}</span></>,
                  meta: d(a.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
                  tone: a.category === 'consent' ? 'ok' : a.category === 'contact' ? 'warn' : 'info',
                }))}
              />
            </StageSection>
          </aside>
        </div>
      </div>
    </StageGate>
  )
}

function HealthBar({ label, value, tone = 'emerald', hideLabel }: { label: string; value: number; tone?: 'emerald' | 'cyan'; hideLabel?: boolean }) {
  const { n } = useI18n()
  return (
    <div>
      {!hideLabel && <div className="flex justify-between text-[11px] font-bold text-ink-3"><span>{label}</span><span className="num text-ink-2">{n(value)}%</span></div>}
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        <div className={cn('h-full rounded-full', tone === 'cyan' ? 'bg-cyan' : 'bg-emerald')} style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}
