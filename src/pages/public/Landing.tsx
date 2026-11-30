import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowRight, BadgeCheck, Building2, CalendarDays, Clapperboard, ClipboardPen, Eye, Film, HeartHandshake, Lock, MapPin, ScanFace, ScanSearch, Search, ShieldCheck, Sparkles, UserRound, Users, type LucideIcon } from 'lucide-react'
import { useI18n, type L } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { ROLE_LIST, ROLES, type RoleId } from '../../lib/roles'
import { POSITION_LABEL } from '../../lib/seed'
import { ATTR_LABEL, developmentLevel, evidenceFor, topSkills } from '../../lib/experience'
import type { Player } from '../../lib/types'
import { LinkButton, LogoMark, cn } from '../../components/ui/primitives'
import { AcademyCard } from '../../components/ui/domain'
import { useSwitchRole } from '../../components/layout/prototype'
import { PitchMarkings, useInView } from '../../components/signature/core'

/* ---------------- Content ---------------- */

type Chapter = { id: string; icon: LucideIcon; kicker: L; title: L; body: L; who: L }

const CHAPTERS: Chapter[] = [
  {
    id: 'tunnel',
    icon: Building2,
    kicker: { ar: 'النفق', en: 'The tunnel' },
    title: { ar: 'الأكاديمية تفتح الباب والأسرة توافق', en: 'The academy opens the door, the family consents' },
    body: { ar: 'كل ملف يبدأ من أكاديمية موثّقة. لا شيء يظهر قبل أن يوافق ولي الأمر على الملف والنشر والظهور للكشّافين.', en: 'Every profile starts at a verified academy. Nothing appears until the guardian approves the profile, publishing and scout visibility.' },
    who: { ar: 'الأكاديمية · ولي الأمر', en: 'Academy · Guardian' },
  },
  {
    id: 'training',
    icon: ClipboardPen,
    kicker: { ar: 'التدريب', en: 'Training' },
    title: { ar: 'المدرب يقيّم ويوجّه', en: 'The coach evaluates and guides' },
    body: { ar: 'تقييمات موثّقة وملاحظات فنية تحوّل الجهد في الحصص إلى تطوّر واضح يمكن قياسه.', en: 'Verified assessments and technical notes turn effort in training into measurable, visible progress.' },
    who: { ar: 'المدرب · اللاعب', en: 'Coach · Player' },
  },
  {
    id: 'highlight',
    icon: Clapperboard,
    kicker: { ar: 'اللقطة', en: 'The highlight' },
    title: { ar: 'الذكاء الاصطناعي يقترح، والمدرب يعتمد', en: 'AI suggests, the coach approves' },
    body: { ar: 'من مباراة كاملة إلى لحظات حقيقية. لا تُنشر أي لقطة قبل مراجعة المدرب وموافقة الأسرة.', en: 'From a full match to real moments. No clip is published before coach review and family consent.' },
    who: { ar: 'فريق الإعلام · المدرب', en: 'Media team · Coach' },
  },
  {
    id: 'spotlight',
    icon: ScanSearch,
    kicker: { ar: 'الأضواء', en: 'The spotlight' },
    title: { ar: 'الكشّاف يكتشف — عبر الأكاديمية', en: 'Scouts discover — through the academy' },
    body: { ar: 'كشّافون موثّقون يقارنون الأدلة والإمكانات، وكل طلب تواصل يمر بالأكاديمية ثم ولي الأمر.', en: 'Verified scouts compare evidence and potential; every contact request goes through the academy, then the guardian.' },
    who: { ar: 'الكشّاف · الأكاديمية · الأسرة', en: 'Scout · Academy · Family' },
  },
]

type RoleEntry = { id: RoleId; icon: LucideIcon; promise: L; to?: string }

const ROLE_ENTRIES: RoleEntry[] = [
  { id: 'player', icon: UserRound, promise: { ar: '«أتطوّر، وأعرف خطوتي التالية، وقد يكتشفني أحد.»', en: '“I’m improving, I know my next step — and someone can discover me.”' }, to: '/onboarding/player' },
  { id: 'guardian', icon: HeartHandshake, promise: { ar: '«أطمئن على ابني، وأفخر بتقدّمه دون ضغط.»', en: '“Clarity and trust — and pride in my child’s progress, without pressure.”' } },
  { id: 'coach', icon: ClipboardPen, promise: { ar: '«أصنع لاعبين، لا جداول بيانات.»', en: '“I shape players — not spreadsheets.”' } },
  { id: 'scout', icon: ScanSearch, promise: { ar: '«أكتشف بالأدلة، لا بالانطباع.»', en: '“Discovery backed by evidence, not hunches.”' } },
  { id: 'academy_owner', icon: Building2, promise: { ar: '«أكاديميتي مصنع مواهب يُرى أثره.»', en: '“An academy whose talent outcomes everyone can see.”' } },
]

/* ---------------- Pieces ---------------- */

/** Broadcast-style player introduction card. */
function StageCard({ player, index }: { player: Player; index: number }) {
  const { state } = useStore()
  const { t, tl, n } = useI18n()
  const academy = sel.academy(state, player.academyId)
  const team = sel.team(state, player.teamId)
  const level = developmentLevel(player)
  const ev = evidenceFor(state, player)
  return (
    <article style={{ '--i': index } as CSSProperties} className="group relative h-full overflow-hidden rounded-[24px] border border-line bg-surface transition-transform duration-300 hover:-translate-y-1">
      <LinkButtonless to={`/p/${player.id}`} label={tl(player.name)}>
        <div className="relative h-44 overflow-hidden" style={{ background: `radial-gradient(ellipse 90% 120% at 50% -20%, hsl(${player.hue} 70% 40% / 0.9), transparent 65%), linear-gradient(180deg, #0c2a57, #04102a)` }}>
          <div className="spotlight-cone opacity-70" aria-hidden />
          <span className="absolute -bottom-6 end-2 font-en text-[120px] font-black leading-none text-white/[0.08] num" aria-hidden>{player.jersey}</span>
          <div className="absolute start-4 top-4 flex items-center gap-1.5 rounded-md bg-night/70 px-2 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-white/80 backdrop-blur">
            <span className="size-1.5 rounded-full bg-emerald" aria-hidden /> {t('على المسرح', 'On stage')}
          </div>
          <div className="absolute inset-x-4 bottom-4 text-white">
            <p className="text-[11.5px] font-bold text-white/70">{tl(POSITION_LABEL[player.position])} · {team?.ageGroup}</p>
            <h3 className="display text-[20px] font-black">{tl(player.name)}</h3>
          </div>
        </div>
        <div className="p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12.5px] font-extrabold text-emerald-ink">{tl(level.level.name)}</p>
            <p className="flex items-center gap-1 text-[11.5px] text-ink-3"><MapPin className="size-3" aria-hidden />{tl(academy?.short)}</p>
          </div>
          <ul className="mt-3 space-y-2">
            {topSkills(player, 3).map((k) => (
              <li key={k}>
                <div className="flex justify-between text-[11.5px]"><span className="text-ink-2">{tl(ATTR_LABEL[k])}</span><span className="font-black num">{n(player.attributes[k])}</span></div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-gradient-to-r from-cyan to-emerald rtl:bg-gradient-to-l" style={{ width: `${player.attributes[k]}%` }} /></div>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-center gap-1.5 border-t border-line pt-3 text-[11.5px] text-ink-2">
            <Film className="size-3.5 text-cyan-ink" aria-hidden />
            {t(`${n(ev.count)} دليل موثّق · بموافقة الأسرة`, `${ev.count} verified evidence items · family-approved`)}
          </p>
        </div>
      </LinkButtonless>
    </article>
  )
}

/** Plain link wrapper (keeps the whole card one focus target). */
function LinkButtonless({ to, label, children }: { to: string; label: string; children: ReactNode }) {
  return (
    <Link to={to} aria-label={label} className="block h-full rounded-[24px]">
      {children}
    </Link>
  )
}

/** The four-chapter journey: light grows from tunnel to spotlight. */
function ChapterStory() {
  const { t, tl, n } = useI18n()
  const [ref, seen] = useInView<HTMLDivElement>()
  return (
    <div ref={ref} className="relative">
      {/* Drawn rail (desktop) */}
      <svg className="pointer-events-none absolute inset-x-[12%] top-[27px] hidden h-2 w-[76%] lg:block" viewBox="0 0 1000 8" preserveAspectRatio="none" aria-hidden>
        <path d="M0 4 H1000" stroke="var(--color-line-strong)" strokeWidth="2" fill="none" />
        {seen && <path className="draw-line" style={{ '--len': 1000 } as CSSProperties} d="M0 4 H1000" stroke="url(#railg)" strokeWidth="3" fill="none" />}
        <defs>
          <linearGradient id="railg" x1="0" x2="1">
            <stop offset="0" stopColor="#00d46a" />
            <stop offset="1" stopColor="#ffb800" />
          </linearGradient>
        </defs>
      </svg>
      <ol className="relative grid gap-4 lg:grid-cols-4 lg:gap-5">
        {/* Vertical rail (mobile) */}
        <span className="absolute inset-y-6 start-[27px] w-0.5 bg-gradient-to-b from-line-strong via-emerald/60 to-gold lg:hidden" aria-hidden />
        {CHAPTERS.map((c, i) => (
          <li key={c.id} className={cn('relative flex gap-4 lg:flex-col lg:gap-0', seen && 'animate-[rise_0.5s_var(--ease-out)_both]')} style={{ animationDelay: `${i * 140}ms` }}>
            <span className={cn('relative z-10 grid size-14 shrink-0 place-items-center rounded-2xl border lg:mx-auto', i === 3 ? 'border-gold/60 bg-gold text-navy shadow-[0_0_40px_rgb(255_184_0/0.35)]' : 'border-line-strong bg-night text-emerald-ink')}>
              <c.icon className="size-6" aria-hidden />
            </span>
            <div
              className="min-w-0 flex-1 rounded-[22px] border border-line p-5 lg:mt-5"
              style={{ background: `radial-gradient(ellipse 90% 70% at 50% 0%, rgb(255 255 255 / ${0.02 + i * 0.035}), transparent 70%), var(--color-surface)` }}
            >
              <p className="flex items-center justify-between text-[11.5px] font-extrabold uppercase tracking-[0.14em] text-ink-3">
                <span className={i === 3 ? 'text-gold-ink' : 'text-emerald-ink'}>{tl(c.kicker)}</span>
                <span className="num text-ink-3">{n(i + 1)} / {n(4)}</span>
              </p>
              <h3 className="mt-2 text-[17px] font-extrabold leading-snug">{tl(c.title)}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">{tl(c.body)}</p>
              <p className="mt-3 inline-flex rounded-full bg-surface-2 px-2.5 py-1 text-[11.5px] font-bold text-ink-2">{tl(c.who)}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="sr-only">{t('أربع مراحل من النفق إلى الأضواء', 'Four chapters from the tunnel to the spotlight')}</p>
    </div>
  )
}

/* ---------------- Page ---------------- */

export default function Landing() {
  const { t, tl, d, n } = useI18n()
  const { state } = useStore()
  const switchRole = useSwitchRole()
  const onStage = [...sel.publicPlayers(state)].sort((a, b) => Number(!!b.featured) - Number(!!a.featured)).slice(0, 4)
  const academies = state.academies.filter((a) => a.verified).slice(0, 3)
  const cup = state.tournaments.find((x) => x.id === 'tr-cup')
  const mainRoles = ROLE_ENTRIES.map((r) => r.id)

  return (
    <div data-role="player">
      {/* ============ Hero: the tunnel ============ */}
      <section className="relative isolate overflow-hidden tunnel-bg text-white" aria-labelledby="hero-title">
        <div className="spotlight-cone animate-[spotlight_1.1s_var(--ease-spot)_both]" aria-hidden />
        <div className="pointer-events-none absolute -top-40 start-1/2 size-[640px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgb(255_255_255/0.10),transparent_60%)] rtl:translate-x-1/2" aria-hidden />
        <div className="pitch-lines pointer-events-none absolute inset-0 opacity-50 [mask-image:linear-gradient(180deg,transparent,black_60%,transparent)]" aria-hidden />
        <PitchMarkings />
        <div className="relative mx-auto flex min-h-[min(88vh,820px)] max-w-5xl flex-col items-center justify-center px-4 pb-16 pt-14 text-center sm:px-6">
          <div className="relative animate-[reveal_0.9s_var(--ease-out)_0.15s_both]">
            <div className="absolute -inset-8 rounded-full bg-emerald/25 blur-3xl" aria-hidden />
            <LogoMark size={112} className="relative text-white drop-shadow-[0_10px_40px_rgb(0_212_106/0.35)]" />
          </div>
          <p className="mt-6 font-en text-[13px] font-extrabold tracking-[0.32em] text-white/60 animate-[rise_0.5s_var(--ease-out)_0.35s_both]">MOHIBINO · موهبينو</p>
          <h1 id="hero-title" className="display mt-4 text-[38px] font-black sm:text-[58px] lg:text-[68px] animate-[rise_0.6s_var(--ease-out)_0.45s_both]">
            {t('كل موهبة', 'Every talent')}
            <br />
            <span className="text-gradient-spot">{t('تستحق فرصة للظهور', 'deserves a stage')}</span>
          </h1>
          <p className="mt-5 max-w-2xl text-[15.5px] leading-relaxed text-white/75 sm:text-[17px] animate-[rise_0.6s_var(--ease-out)_0.55s_both]">
            {t(
              'من نفق الأكاديمية إلى أضواء الاكتشاف: ملف رياضي موثّق، لقطات حقيقية يراجعها المدرب، وكشّافون يصلون إلى الموهبة عبر الأكاديمية وبموافقة الأسرة. نبدأ بكرة القدم.',
              'From the academy tunnel to the spotlight of discovery: a verified sports profile, real moments reviewed by the coach, and scouts who reach talent through the academy with family consent. Starting with football.',
            )}
          </p>
          <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row animate-[rise_0.6s_var(--ease-out)_0.65s_both]">
            <LinkButton to="/discover" size="lg" icon={Search} className="h-[52px]">{t('اكتشف المواهب', 'Discover talent')}</LinkButton>
            <LinkButton to="/onboarding/academy" size="lg" variant="outline-light" icon={Building2} className="h-[52px]">{t('سجّل أكاديميتك', 'Register your academy')}</LinkButton>
          </div>
          <dl className="mt-12 grid w-full max-w-2xl grid-cols-3 gap-2 sm:gap-4 animate-[rise_0.6s_var(--ease-out)_0.8s_both]">
            {[
              { v: n(state.academies.length * 37), k: t('أكاديمية تنضم', 'academies joining'), m: t('كل ملف يبدأ من جهة موثّقة', 'every profile starts at a verified source') },
              { v: n(2400), k: t('لاعب بموافقة الأسرة', 'family-consented players'), m: t('لا ظهور دون إذن', 'no visibility without permission') },
              { v: `${n(100)}%`, k: t('لقطات بمراجعة بشرية', 'human-reviewed clips'), m: t('الذكاء الاصطناعي يقترح فقط', 'AI only suggests') },
            ].map((s) => (
              <div key={s.k} className="rounded-2xl border border-white/10 bg-night/40 px-2 py-3 sm:px-4">
                <dt className="sr-only">{s.k}</dt>
                <dd className="text-[22px] font-black num sm:text-[28px]">{s.v}</dd>
                <dd className="text-[11.5px] font-bold text-white/70 sm:text-[12.5px]">{s.k}</dd>
                <dd className="mt-0.5 hidden text-[11px] text-white/45 sm:block">{s.m}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-[11px] text-white/40">{t('أرقام توضيحية للنموذج الأولي', 'Illustrative prototype figures')}</p>
        </div>
      </section>

      {/* ============ Story: tunnel → spotlight ============ */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="story">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-emerald-ink">{t('من النفق إلى الأضواء', 'From the tunnel to the spotlight')}</p>
          <h2 id="story" className="display mt-2 text-[28px] font-black sm:text-[36px]">{t('رحلة الموهبة في أربعة فصول', 'The talent journey in four chapters')}</h2>
          <p className="mt-2 text-[14.5px] text-ink-2">{t('كل فصل يفتح الذي يليه — والأسرة تملك القرار في كل خطوة.', 'Each chapter unlocks the next — and the family decides at every step.')}</p>
        </div>
        <div className="mt-10">
          <ChapterStory />
        </div>
        <div className="mt-8 text-center">
          <LinkButton to="/journeys" variant="secondary" iconEnd={ArrowRight}>{t('شاهد الرحلة الكاملة خطوة بخطوة', 'See the full journey step by step')}</LinkButton>
        </div>
      </section>

      {/* ============ On stage tonight ============ */}
      <section className="relative overflow-hidden border-y border-line bg-night py-16 sm:py-20" aria-labelledby="onstage">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_50%_100%_at_50%_0%,rgb(255_255_255/0.07),transparent)]" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.16em] text-gold-ink"><Sparkles className="size-4" aria-hidden />{t('على المسرح الليلة', 'On stage tonight')}</p>
              <h2 id="onstage" className="display mt-2 text-[28px] font-black sm:text-[36px]">{t('مواهب جاهزة للظهور', 'Talent ready for the spotlight')}</h2>
              <p className="mt-1 text-[14px] text-ink-2">{t('ملفات عامة بموافقة الأسرة، بأدلة اعتمدها المدربون.', 'Public, family-approved profiles with coach-verified evidence.')}</p>
            </div>
            <LinkButton to="/search" variant="secondary" iconEnd={ArrowRight}>{t('كل المواهب', 'All talent')}</LinkButton>
          </div>
          <ul className="no-scrollbar -mx-4 mt-8 flex snap-x gap-4 overflow-x-auto px-4 pb-2 stagger md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-4">
            {onStage.map((p, i) => (
              <li key={p.id} className="w-[78%] shrink-0 snap-start sm:w-[46%] md:w-auto">
                <StageCard player={p} index={i} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ============ Choose your place ============ */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="who">
        <div className="max-w-2xl">
          <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-emerald-ink">{t('منصة واحدة، أدوار كثيرة', 'One platform, many roles')}</p>
          <h2 id="who" className="display mt-2 text-[28px] font-black sm:text-[36px]">{t('اختر مكانك في الرحلة', 'Choose your place in the journey')}</h2>
          <p className="mt-2 text-[14px] text-ink-2">{t('جرّب النموذج بأي دور — تسجيل الدخول محاكى دون بيانات حقيقية.', 'Try the prototype as any role — sign-in is simulated with no real credentials.')}</p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {ROLE_ENTRIES.map((entry) => {
            const r = ROLES[entry.id]
            return (
              <button
                key={entry.id}
                type="button"
                data-role={entry.id}
                onClick={() => switchRole(entry.id, entry.to)}
                className="group relative flex min-h-[220px] flex-col overflow-hidden rounded-[22px] border border-line bg-surface p-5 text-start transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-[var(--role-a)]/60"
              >
                <span className="pointer-events-none absolute -top-14 start-1/2 h-28 w-44 -translate-x-1/2 rounded-full bg-[rgb(var(--role-a-rgb)/0.18)] blur-2xl transition-opacity group-hover:opacity-100 rtl:translate-x-1/2" aria-hidden />
                <span className="relative grid size-12 place-items-center rounded-2xl bg-[rgb(var(--role-a-rgb)/0.16)] text-[var(--role-ink)]"><entry.icon className="size-6" aria-hidden /></span>
                <span className="relative mt-4 block text-[16px] font-extrabold">{tl(r.label)}</span>
                <span className="relative mt-1.5 block text-[13.5px] font-semibold leading-relaxed text-ink-2">{tl(entry.promise)}</span>
                <span className="relative mt-auto inline-flex items-center gap-1 pt-4 text-[13px] font-extrabold text-[var(--role-ink)]">
                  {t('ادخل كـ', 'Enter as')} {tl(r.persona).split(' ')[0]} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" aria-hidden />
                </span>
              </button>
            )
          })}
        </div>
        <p className="mt-5 text-[13px] text-ink-2">
          {t('أدوار أخرى:', 'Other roles:')}{' '}
          {ROLE_LIST.filter((r) => !mainRoles.includes(r.id)).map((r, i) => (
            <span key={r.id}>
              {i > 0 && ' · '}
              <button type="button" className="inline-flex min-h-[44px] items-center font-bold text-cyan-ink hover:underline sm:min-h-0" onClick={() => switchRole(r.id)}>{tl(r.label)}</button>
            </span>
          ))}
        </p>
      </section>

      {/* ============ Trust ============ */}
      <section className="relative overflow-hidden border-y border-line tunnel-bg py-16 text-white sm:py-20" aria-labelledby="trust">
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center">
          <div>
            <p className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.16em] text-emerald-ink"><ShieldCheck className="size-4" aria-hidden />{t('الحماية أولًا، دائمًا', 'Safeguarding first, always')}</p>
            <h2 id="trust" className="display mt-2 text-[28px] font-black sm:text-[36px]">{t('الأضواء لا تُشعَل إلا بإذن الأسرة', 'The spotlight only turns on with the family’s permission')}</h2>
            <ul className="mt-6 space-y-4">
              {[
                { icon: ShieldCheck, title: t('ثلاث موافقات منفصلة', 'Three separate consents'), body: t('الملف، النشر، والظهور للكشّافين — قابلة للتعديل أو السحب في أي وقت.', 'Profile, publishing and scout visibility — editable or revocable at any time.') },
                { icon: Lock, title: t('لا تواصل مباشر مع القاصرين', 'No direct contact with minors'), body: t('لا يحصل الكشّاف على بيانات تواصل خاصة، وكل طلب يُسجَّل في سجل تدقيق.', 'Scouts never receive private contact details, and every request is audit-logged.') },
                { icon: ScanFace, title: t('ذكاء اصطناعي تحت إشراف بشري', 'AI under human supervision'), body: t('الذكاء الاصطناعي يقترح فقط؛ المدرب ومدير المحتوى يعتمدان كل لقطة.', 'AI only suggests; the coach and media manager approve every clip.') },
              ].map((c) => (
                <li key={c.title} className="flex gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-soft text-emerald-ink"><c.icon className="size-5" aria-hidden /></span>
                  <div>
                    <h3 className="text-[15.5px] font-extrabold">{c.title}</h3>
                    <p className="mt-0.5 text-[13.5px] leading-relaxed text-white/70">{c.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          {/* Contact flow */}
          <figure className="panel p-5 sm:p-6">
            <figcaption className="text-[13px] font-extrabold text-ink">{t('كيف يصل الكشّاف إلى الموهبة', 'How a scout reaches a player')}</figcaption>
            <ol className="mt-5 grid gap-3 sm:grid-cols-4">
              {[
                { icon: ScanSearch, label: t('الكشّاف يرسل طلبًا', 'Scout sends a request'), cls: 'text-gold-ink bg-gold-soft' },
                { icon: Building2, label: t('الأكاديمية تراجع', 'Academy reviews'), cls: 'text-cyan-ink bg-cyan-soft' },
                { icon: HeartHandshake, label: t('ولي الأمر يقرّر', 'Guardian decides'), cls: 'text-sky bg-surface-3' },
                { icon: BadgeCheck, label: t('تواصل آمن ومسجّل', 'Safe, logged contact'), cls: 'text-emerald-ink bg-emerald-soft' },
              ].map((s, i) => (
                <li key={s.label} className="relative flex items-center gap-3 rounded-2xl border border-line bg-surface-2 p-3 sm:flex-col sm:text-center">
                  <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', s.cls)}><s.icon className="size-5" aria-hidden /></span>
                  <span className="text-[12.5px] font-bold leading-snug text-ink">{s.label}</span>
                  <span className="absolute -top-2 end-2 text-[10.5px] font-black text-ink-3 num sm:start-2 sm:end-auto">{n(i + 1)}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-night/40 p-3 text-[12.5px] text-ink-2">
              <Eye className="size-4 shrink-0 text-emerald-ink" aria-hidden />
              {t('ولي الأمر يرى كل طلب ويستطيع الرفض دون إبداء سبب.', 'The guardian sees every request and can decline without giving a reason.')}
            </p>
          </figure>
        </div>
      </section>

      {/* ============ Academies & matchday ============ */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="academies">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-emerald-ink">{t('حيث تبدأ الرحلة', 'Where the journey starts')}</p>
            <h2 id="academies" className="display mt-2 text-[28px] font-black sm:text-[36px]">{t('أكاديميات موثّقة', 'Verified academies')}</h2>
          </div>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {academies.map((a) => <AcademyCard key={a.id} academy={a} to={`/a/${a.id}`} />)}
        </div>
        {cup && (
          <Link to={`/t/${cup.id}`} className="group mt-6 flex flex-col gap-4 overflow-hidden rounded-[22px] border border-gold/30 bg-gradient-to-l from-gold-soft to-surface p-5 sm:flex-row sm:items-center rtl:bg-gradient-to-r">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gold text-navy"><CalendarDays className="size-6" aria-hidden /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11.5px] font-extrabold uppercase tracking-[0.14em] text-gold-ink">{t('يوم المباراة القادم', 'Next matchday')}</span>
              <span className="block text-[17px] font-extrabold">{tl(cup.name)}</span>
              <span className="mt-0.5 flex flex-wrap gap-x-4 text-[12.5px] text-ink-2">
                <span>{d(cup.start)} – {d(cup.end)}</span>
                <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{tl(cup.venue)}</span>
                <span className="inline-flex items-center gap-1"><Users className="size-3.5" aria-hidden />{n(cup.teams.length)} {t('فرق', 'teams')} · {cup.ageGroup}</span>
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-[13.5px] font-extrabold text-gold-ink">{t('تفاصيل البطولة', 'Tournament details')} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden /></span>
          </Link>
        )}
      </section>

      {/* ============ Final CTA ============ */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6" aria-labelledby="cta">
        <div className="relative isolate overflow-hidden rounded-[32px] border border-line tunnel-bg px-6 py-14 text-center text-white sm:px-12">
          <div className="spotlight-cone" aria-hidden />
          <PitchMarkings />
          <div className="relative">
            <h2 id="cta" className="display text-[28px] font-black sm:text-[40px]">{t('امنح مواهبك المسرح الذي تستحقه', 'Give your talent the stage it deserves')}</h2>
            <p className="mx-auto mt-3 max-w-xl text-[15px] text-white/75">{t('أنشئ ملف أكاديميتك خلال دقائق، أو جرّب الرحلة كلاعب أو كوليّ أمر.', 'Create your academy profile in minutes, or try the journey as a player or a parent.')}</p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <LinkButton to="/onboarding/academy" size="lg" icon={Building2}>{t('سجّل أكاديميتك', 'Register your academy')}</LinkButton>
              <button type="button" onClick={() => switchRole('player', '/onboarding/player')} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/30 px-6 text-[15px] font-bold text-white hover:bg-white/10">
                <UserRound className="size-4" aria-hidden />{t('أنا لاعب', 'I’m a player')}
              </button>
              <button type="button" onClick={() => switchRole('guardian')} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/30 px-6 text-[15px] font-bold text-white hover:bg-white/10">
                <HeartHandshake className="size-4" aria-hidden />{t('أنا ولي أمر', 'I’m a parent')}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
