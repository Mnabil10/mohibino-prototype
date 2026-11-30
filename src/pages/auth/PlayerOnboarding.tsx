import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useDocumentTheme } from '../../components/layout/shell'
import { Link, useNavigate } from 'react-router'
import { ArrowRight, CalendarClock, Check, Clapperboard, Dumbbell, Eye, Globe, Lock, ShieldCheck, Sparkles, Target, Trophy } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { JOURNEY_PLAYER_ID, sel, useStore } from '../../lib/store'
import { ROLES } from '../../lib/roles'
import { POSITION_LABEL } from '../../lib/seed'
import { ATTR_KEYS, ATTR_LABEL, matchdayFor, scoutingReadiness, seasonStartAttributes, type MatchdayKind } from '../../lib/experience'
import type { Attributes, Foot, Position } from '../../lib/types'
import { Button, Logo, cn } from '../../components/ui/primitives'
import { useSwitchRole } from '../../components/layout/prototype'
import { JerseyBadge, JourneyRail, PitchMarkings, type RailStage } from '../../components/signature/core'
import { TalentPassport } from '../../components/signature/talent'
import { useSpotlightMoment } from '../../components/signature/moment'

const POSITIONS: Position[] = ['GK', 'CB', 'FB', 'DM', 'CM', 'AM', 'W', 'ST']
const FEET: Foot[] = ['left', 'right', 'both']
const MOMENT_KINDS: MatchdayKind[] = ['match', 'training', 'evaluation']

/** Accessible radio rendered as a chip. */
function ChipRadio({ name, checked, onChange, children, className }: { name: string; checked: boolean; onChange: () => void; children: ReactNode; className?: string }) {
  return (
    <label className={cn('relative cursor-pointer', className)}>
      <input type="radio" name={name} checked={checked} onChange={onChange} className="peer sr-only" />
      <span className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-line bg-surface-2 px-3.5 py-2 text-[13.5px] font-bold text-ink-2 transition-colors peer-checked:border-emerald peer-checked:bg-emerald-soft peer-checked:text-emerald-ink peer-focus-visible:ring-4 peer-focus-visible:ring-cyan/40 hover:border-line-strong">
        {checked && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
        {children}
      </span>
    </label>
  )
}

/** Player onboarding — North Star #2: from the tunnel onto the stage. */
export default function PlayerOnboardingPage() {
  useDocumentTheme('night', 'player')
  const { state, actions } = useStore()
  const { t, tl, n, d, lang, toggleLang } = useI18n()
  const navigate = useNavigate()
  const switchRole = useSwitchRole()
  const { celebrate } = useSpotlightMoment()
  const player = sel.player(state, JOURNEY_PLAYER_ID)!
  const academy = sel.academy(state, player.academyId)
  const team = sel.team(state, player.teamId)
  const start = seasonStartAttributes(player)
  const sessions = matchdayFor(state, player.teamId).filter((m) => MOMENT_KINDS.includes(m.kind))

  const [step, setStep] = useState(0)
  const [position, setPosition] = useState<Position>(player.position)
  const [secondary, setSecondary] = useState<Position | undefined>(player.secondary)
  const [foot, setFoot] = useState<Foot>(player.foot)
  const [jersey, setJersey] = useState(String(player.jersey))
  const [goals, setGoals] = useState<(keyof Attributes)[]>(state.experience.goals.slice(0, 2))
  const [moment, setMoment] = useState<string | undefined>()
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return }
    heading.current?.focus()
  }, [step])

  const jerseyNum = Number(jersey)
  const patch = { position, secondary: secondary && secondary !== position ? secondary : undefined, foot, jersey: Number.isInteger(jerseyNum) && jerseyNum > 0 ? jerseyNum : player.jersey }
  const preview = { ...player, ...patch }
  const readiness = scoutingReadiness(state, preview).score
  const first = tl(player.name).split(' ')[0]

  const labels = [t('مسرحك', 'Your stage'), t('هويتك الكروية', 'Identity'), t('أهدافك', 'Goals'), t('أول لحظة', 'First moment'), t('جواز الموهبة', 'Passport')]
  const stages: RailStage[] = labels.map((label, i) => ({ id: `s${i}`, label, state: i < step ? 'done' : i === step ? 'current' : 'upcoming' }))

  const validate = (): string | null => {
    if (step === 1 && (!Number.isInteger(jerseyNum) || jerseyNum < 1 || jerseyNum > 99)) return t('اختر رقم قميص بين ١ و٩٩.', 'Choose a shirt number between 1 and 99.')
    if (step === 2 && goals.length !== 2) return t('اختر مهارتين بالضبط ليركّز عليهما مدربك.', 'Pick exactly two skills for your coach to focus on.')
    if (step === 3 && !moment) return t('اختر الحصة أو المباراة التي تريد أن يُصوَّر فيها أداؤك.', 'Choose the session or match where you want your performance filmed.')
    return null
  }
  const next = () => {
    const err = validate()
    setError(err)
    if (!err) setStep((s) => Math.min(4, s + 1))
  }
  const back = () => { setError(null); setStep((s) => Math.max(0, s - 1)) }

  const toggleGoal = (k: keyof Attributes) => {
    setError(null)
    if (goals.includes(k)) { setGoals(goals.filter((g) => g !== k)); setNotice(''); return }
    if (goals.length >= 2) { setNotice(t('اخترت مهارتين. ألغِ إحداهما لاختيار غيرها.', 'You already picked two. Unselect one to choose another.')); return }
    setGoals([...goals, k])
    setNotice('')
  }

  const finish = () => {
    actions.completePlayerOnboarding(JOURNEY_PLAYER_ID, patch, goals)
    actions.markMomentSeen('onboarding-player')
    celebrate({
      id: 'onboarding-player',
      kind: 'reveal',
      eyebrow: t('صدر جواز موهبتك', 'Your Talent Passport is issued'),
      title: tl(player.name),
      body: t('هويتك الكروية وأهدافك أصبحت أمام مدربك. خطوتك التالية تنتظرك في مركز مسيرتك.', 'Your football identity and goals are now in front of your coach. Your next step is waiting in your Career Command Center.'),
      stat: { value: readiness, suffix: '%', label: t('جاهزية الكشّافين', 'scouting readiness') },
      identity: { name: tl(player.name), jersey: patch.jersey, hue: player.hue, caption: `${tl(POSITION_LABEL[position])} · ${team?.ageGroup ?? ''} · ${tl(academy?.short)}` },
      next: { label: t('خطوتك التالية', 'Your next step'), to: '/player' },
      onClose: () => navigate('/player'),
    })
  }

  const titles = [
    t(`${first}، مسرحك جاهز`, `${first}, your stage is ready`),
    t('هويتك الكروية', 'Your football identity'),
    t('على ماذا تريد أن تعمل؟', 'What do you want to work on?'),
    t('أضف لحظة تُظهر موهبتك', 'Add a moment that shows your talent'),
    t('جهّز ملفك ليكون جاهزًا للكشّافين', 'Get your profile ready for scouts'),
  ]
  const subtitles = [
    t('أكاديميتك أنشأت ملفك. هنا تبدأ رحلتك من النفق إلى الأضواء — بخطوات حقيقية في الملعب.', 'Your academy created your profile. This is where your journey from the tunnel to the spotlight begins — with real steps on the pitch.'),
    t('أكّد مركزك وقدمك المفضلة ورقم قميصك كما يعرفك مدربك.', 'Confirm your position, preferred foot and shirt number as your coach knows you.'),
    t('اختر مهارتين. سيراهما مدربك ويركّز عليهما في التقييم القادم.', 'Pick two skills. Your coach will see them and focus on them at the next assessment.'),
    t('اللحظات تأتي من مباريات وحصص حقيقية: فريق الإعلام يصوّر، والذكاء الاصطناعي يقترح، والمدرب يعتمد.', 'Moments come from real matches and sessions: the media team films, AI suggests and your coach approves.'),
    t('هذه معاينة جواز موهبتك. يبقى خاصًا حتى يوافق ولي أمرك.', 'This is a preview of your Talent Passport. It stays private until your guardian agrees.'),
  ]

  return (
    <div data-role="player" className="relative isolate flex min-h-[calc(100vh-var(--tb))] flex-col overflow-hidden tunnel-bg text-ink">
      <div className="spotlight-cone" aria-hidden />
      <PitchMarkings className="h-[35%]" />

      {/* Minimal top bar */}
      <header className="relative z-10 border-b border-white/5">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4 sm:px-6">
          <Link to="/" aria-label={t('موهبينو — الصفحة الرئيسية', 'MOHIBINO — home')}><Logo inverted compact /></Link>
          <p className="hidden text-[12.5px] font-bold text-white/60 sm:block">{t(`الخطوة ${n(step + 1)} من ${n(5)}`, `Step ${step + 1} of 5`)}</p>
          <div className="ms-auto flex items-center gap-1.5">
            <button type="button" onClick={toggleLang} className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-[13px] font-bold text-white/80 hover:bg-white/10" lang={lang === 'ar' ? 'en' : 'ar'}>
              <Globe className="size-4" aria-hidden />{lang === 'ar' ? 'English' : 'العربية'}
            </button>
            <Link to="/player" className="inline-flex h-11 items-center rounded-xl px-3 text-[13px] font-bold text-white/80 hover:bg-white/10">{t('لاحقًا', 'Skip for now')}</Link>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pb-8 pt-6 outline-none sm:px-6">
        {state.role !== 'player' && (
          <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-cyan/30 bg-cyan-soft p-3.5 sm:flex-row sm:items-center">
            <Eye className="size-5 shrink-0 text-cyan-ink" aria-hidden />
            <p className="min-w-0 flex-1 text-[13px] text-ink">{t(`أنت تعاين هذه الصفحة بدور «${ROLES[state.role].label.ar}».`, `You are previewing as ${ROLES[state.role].label.en}.`)}</p>
            <Button size="sm" variant="secondary" onClick={() => switchRole('player', '/onboarding/player')}>{t('التبديل إلى اللاعب', 'Switch to player')}</Button>
          </div>
        )}

        <JourneyRail stages={stages} label={t('مراحل تجهيز ملفك', 'Onboarding stages')} />

        <section key={step} aria-labelledby="ob-title" className="mt-6 flex-1 animate-[depth-in_0.5s_var(--ease-out)_both]">
          <div className={cn('mb-6', step === 0 && 'text-center')}>
            {step === 0 && (
              <div className="mx-auto mb-5 w-max animate-[reveal_0.9s_var(--ease-out)_0.1s_both]">
                <JerseyBadge number={player.jersey} name={player.name.en} hue={player.hue} size={112} />
              </div>
            )}
            <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-emerald-ink">{step === 0 ? t('من النفق إلى الأضواء', 'From the tunnel to the spotlight') : labels[step]}</p>
            <h1 id="ob-title" ref={heading} tabIndex={-1} className="display mt-1 text-[28px] font-black text-white outline-none sm:text-[38px]">{titles[step]}</h1>
            <p className={cn('mt-2 max-w-2xl text-[14.5px] text-white/70', step === 0 && 'mx-auto')}>{subtitles[step]}</p>
          </div>

          {/* Step 1 — welcome */}
          {step === 0 && (
            <div className="mx-auto max-w-3xl space-y-4">
              <div className="panel flex flex-wrap items-center justify-center gap-x-6 gap-y-2 p-4 text-[13.5px]">
                <span><span className="text-ink-3">{t('الأكاديمية', 'Academy')}: </span><b>{tl(academy?.name)}</b></span>
                <span><span className="text-ink-3">{t('الفريق', 'Team')}: </span><b>{tl(team?.name)}</b></span>
                <span><span className="text-ink-3">{t('المدرب', 'Coach')}: </span><b>{tl(team?.coachName)}</b></span>
              </div>
              <ul className="grid gap-3 sm:grid-cols-3">
                {[
                  { icon: Lock, title: t('ملفك خاص', 'Your profile is private'), body: player.consent.profile ? t('ولي أمرك وافق على ظهور ملفك وفق إعداداته.', 'Your guardian approved your profile under their settings.') : t('لا يراه أحد حتى يوافق ولي أمرك.', 'Nobody sees it until your guardian agrees.') },
                  { icon: ShieldCheck, title: t('لا تواصل مباشر', 'No direct contact'), body: t('كل طلب من كشّاف يمر عبر أكاديميتك ثم أسرتك.', 'Every scout request goes through your academy, then your family.') },
                  { icon: Dumbbell, title: t('التقدّم من الملعب', 'Progress comes from the pitch'), body: t('لا نقاط مقابل استخدام التطبيق — الحضور والتقييم والأدلة فقط.', 'No points for using the app — only attendance, assessments and evidence.') },
                ].map((c) => (
                  <li key={c.title} className="panel p-4">
                    <c.icon className="size-5 text-emerald-ink" aria-hidden />
                    <h2 className="mt-2 text-[14.5px] font-extrabold">{c.title}</h2>
                    <p className="mt-1 text-[12.5px] text-ink-2">{c.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Step 2 — identity */}
          {step === 1 && (
            <div className="panel space-y-6 p-5 sm:p-6">
              <fieldset>
                <legend className="text-[14px] font-extrabold">{t('مركزك الأساسي', 'Main position')}</legend>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {POSITIONS.map((p) => (
                    <ChipRadio key={p} name="position" checked={position === p} onChange={() => { setPosition(p); if (secondary === p) setSecondary(undefined) }}>{tl(POSITION_LABEL[p])}</ChipRadio>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="text-[14px] font-extrabold">{t('مركز ثانٍ (اختياري)', 'Second position (optional)')}</legend>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <ChipRadio name="secondary" checked={!secondary} onChange={() => setSecondary(undefined)}>{t('لا يوجد', 'None')}</ChipRadio>
                  {POSITIONS.filter((p) => p !== position).map((p) => (
                    <ChipRadio key={p} name="secondary" checked={secondary === p} onChange={() => setSecondary(p)}>{tl(POSITION_LABEL[p])}</ChipRadio>
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-6 sm:grid-cols-2">
                <fieldset>
                  <legend className="text-[14px] font-extrabold">{t('القدم المفضلة', 'Preferred foot')}</legend>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {FEET.map((f) => (
                      <ChipRadio key={f} name="foot" checked={foot === f} onChange={() => setFoot(f)}>{f === 'left' ? t('اليسرى', 'Left') : f === 'right' ? t('اليمنى', 'Right') : t('كلتاهما', 'Both')}</ChipRadio>
                    ))}
                  </div>
                </fieldset>
                <div>
                  <label htmlFor="ob-jersey" className="text-[14px] font-extrabold">{t('رقم القميص', 'Shirt number')}</label>
                  <input
                    id="ob-jersey"
                    inputMode="numeric"
                    value={jersey}
                    onChange={(e) => { setJersey(e.target.value.replace(/[^0-9]/g, '').slice(0, 2)); setError(null) }}
                    aria-invalid={!!error && step === 1}
                    aria-describedby="ob-jersey-hint"
                    className="mt-3 h-12 w-32 rounded-xl border border-line bg-surface-2 px-4 text-center font-en text-[22px] font-black text-ink num focus:border-cyan focus:outline-none focus:ring-4 focus:ring-cyan/20"
                  />
                  <p id="ob-jersey-hint" className="mt-1.5 text-[12px] text-ink-3">{t('كما هو مسجّل في الأكاديمية — يمكن للمدرب تعديله.', 'As registered at the academy — your coach can change it.')}</p>
                </div>
              </div>
            </div>
          )}

          {/* Step 3 — goals */}
          {step === 2 && (
            <fieldset>
              <legend className="sr-only">{t('اختر مهارتين', 'Pick two skills')}</legend>
              <p className="mb-3 text-[13px] font-bold text-white/70" aria-live="polite">{t(`اخترت ${n(goals.length)} من ${n(2)}`, `${goals.length} of 2 selected`)}{notice && <span className="ms-2 text-warning-ink">{notice}</span>}</p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {ATTR_KEYS.map((k) => {
                  const on = goals.includes(k)
                  const gain = player.attributes[k] - start[k]
                  return (
                    <label key={k} className="relative cursor-pointer" aria-label={tl(ATTR_LABEL[k])}>
                      <input type="checkbox" checked={on} onChange={() => toggleGoal(k)} className="peer sr-only" />
                      <span className={cn('flex h-full flex-col rounded-[20px] border p-4 transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-cyan/40', on ? 'border-emerald bg-emerald-soft' : 'border-line bg-surface hover:border-line-strong')}>
                        <span className="flex items-center justify-between">
                          <span className="text-[15px] font-extrabold">{tl(ATTR_LABEL[k])}</span>
                          <span className={cn('grid size-6 place-items-center rounded-full border', on ? 'border-emerald bg-emerald text-navy' : 'border-line-strong')} aria-hidden>{on && <Check className="size-3.5" strokeWidth={3} />}</span>
                        </span>
                        <span className="mt-3 flex items-baseline gap-2">
                          <span className="text-[26px] font-black num">{n(player.attributes[k])}</span>
                          {gain > 0 && <span className="rounded-full bg-emerald-soft px-1.5 text-[11px] font-extrabold text-emerald-ink num">+{n(gain)} {t('هذا الموسم', 'this season')}</span>}
                        </span>
                        <span className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-gradient-to-r from-cyan to-emerald rtl:bg-gradient-to-l" style={{ width: `${player.attributes[k]}%` }} /></span>
                      </span>
                    </label>
                  )
                })}
              </div>
              <p className="mt-4 flex items-center gap-2 text-[12.5px] text-white/60"><Target className="size-4 text-emerald-ink" aria-hidden />{t('الأهداف تُحدَّث مع مدربك كل ربع موسم.', 'Goals are reviewed with your coach every quarter.')}</p>
            </fieldset>
          )}

          {/* Step 4 — first moment */}
          {step === 3 && (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
              <fieldset>
                <legend className="mb-3 text-[14px] font-extrabold text-white">{t('أين تريد أن يُصوَّر أداؤك؟', 'Where should your performance be filmed?')}</legend>
                <div className="space-y-2.5">
                  {sessions.map((s) => {
                    const on = moment === s.id
                    const Icon = s.kind === 'match' ? Trophy : s.kind === 'evaluation' ? Target : Dumbbell
                    return (
                      <label key={s.id} className="relative block cursor-pointer" aria-label={`${tl(s.title)} — ${d(s.date)} ${s.time}`}>
                        <input type="radio" name="moment" checked={on} onChange={() => { setMoment(s.id); setError(null) }} className="peer sr-only" />
                        <span className={cn('flex items-center gap-3 rounded-2xl border p-3.5 transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-cyan/40', on ? 'border-emerald bg-emerald-soft' : 'border-line bg-surface hover:border-line-strong')}>
                          <span className={cn('grid size-11 shrink-0 place-items-center rounded-xl', s.kind === 'match' ? 'bg-gold-soft text-gold' : s.kind === 'evaluation' ? 'bg-cyan-soft text-cyan-ink' : 'bg-emerald-soft text-emerald-ink')}><Icon className="size-5" aria-hidden /></span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[14px] font-extrabold leading-snug">{tl(s.title)}</span>
                            <span className="mt-0.5 block text-[12px] text-ink-2">{d(s.date)} · <bdi dir="ltr" className="num">{s.time}</bdi> · {tl(s.place)}</span>
                          </span>
                          <span className={cn('grid size-6 shrink-0 place-items-center rounded-full border', on ? 'border-emerald bg-emerald text-navy' : 'border-line-strong')} aria-hidden>{on && <Check className="size-3.5" strokeWidth={3} />}</span>
                        </span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>
              <aside className="panel h-max p-5" aria-label={t('كيف تصبح اللحظة جزءًا من شريطك', 'How a moment joins your reel')}>
                <h2 className="text-[14.5px] font-extrabold">{t('كيف تصل لحظتك إلى الشريط', 'How your moment reaches your reel')}</h2>
                <ol className="mt-4 space-y-3">
                  {[
                    { icon: CalendarClock, text: t('فريق الإعلام يصوّر الحصة التي اخترتها.', 'The media team films the session you picked.') },
                    { icon: Sparkles, text: t('الذكاء الاصطناعي يقترح اللقطات التي تظهر فيها.', 'AI suggests the clips you appear in.') },
                    { icon: Clapperboard, text: t('مدربك يعتمد اللقطات الحقيقية فقط.', 'Your coach approves only genuine moments.') },
                    { icon: ShieldCheck, text: t('لا يُنشر شيء دون موافقة ولي أمرك.', 'Nothing is published without your guardian’s consent.') },
                  ].map((x, i) => (
                    <li key={i} className="flex items-start gap-3 text-[13px] text-ink-2">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-emerald-ink"><x.icon className="size-4" aria-hidden /></span>
                      <span className="pt-1">{x.text}</span>
                    </li>
                  ))}
                </ol>
                <p className="mt-4 rounded-xl border border-line bg-night/40 p-3 text-[11.5px] text-ink-3">{t('محاكاة: لا يتم رفع أي ملف في هذا النموذج.', 'Simulated: no file is uploaded in this prototype.')}</p>
              </aside>
            </div>
          )}

          {/* Step 5 — reveal */}
          {step === 4 && (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <TalentPassport state={state} player={preview} academy={academy} team={team} readiness={readiness} />
              <div className="panel h-max space-y-4 p-5">
                <h2 className="text-[15px] font-extrabold">{t('ما الذي سيحدث بعد ذلك؟', 'What happens next?')}</h2>
                <ul className="space-y-3 text-[13px]">
                  <li className="flex gap-2.5"><Target className="mt-0.5 size-4 shrink-0 text-emerald-ink" aria-hidden /><span><b>{t('أهدافك: ', 'Your goals: ')}</b>{goals.map((g) => tl(ATTR_LABEL[g])).join(t(' و', ' & '))}</span></li>
                  <li className="flex gap-2.5"><CalendarClock className="mt-0.5 size-4 shrink-0 text-cyan-ink" aria-hidden /><span><b>{t('أول لحظة: ', 'First moment: ')}</b>{tl(sessions.find((s) => s.id === moment)?.title)}</span></li>
                  <li className="flex gap-2.5"><Lock className="mt-0.5 size-4 shrink-0 text-warning-ink" aria-hidden /><span>{player.consent.profile ? t('ملفك يظهر وفق إعدادات ولي أمرك.', 'Your profile shows under your guardian’s settings.') : t('يبقى جوازك خاصًا حتى يوافق ولي أمرك عبر الأكاديمية.', 'Your passport stays private until your guardian consents via the academy.')}</span></li>
                </ul>
                <Button size="lg" block iconEnd={ArrowRight} onClick={finish}>{t('ادخل إلى الأضواء', 'Enter the spotlight')}</Button>
              </div>
            </div>
          )}

          {error && <p role="alert" className="mt-4 rounded-xl border border-error/30 bg-error-soft px-4 py-3 text-[13.5px] font-bold text-error-ink">{error}</p>}
        </section>

        {/* Navigation */}
        <nav aria-label={t('التنقل بين الخطوات', 'Step navigation')} className="sticky bottom-0 mt-8 flex items-center justify-between gap-3 border-t border-white/10 bg-night/80 py-4 backdrop-blur">
          <Button variant="ghost" size="lg" onClick={back} disabled={step === 0} className="text-white">
            <ArrowRight className="size-4 rotate-180 rtl:rotate-0" aria-hidden />
            {t('رجوع', 'Back')}
          </Button>
          <p className="text-[12.5px] font-bold text-white/60 sm:hidden">{n(step + 1)} / {n(5)}</p>
          {step < 4 && <Button size="lg" iconEnd={ArrowRight} onClick={next}>{step === 0 ? t('لنبدأ', 'Let’s begin') : t('التالي', 'Next')}</Button>}
        </nav>
      </main>
    </div>
  )
}
