import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { ArrowRight, BadgeCheck, Building2, CalendarDays, ClipboardPen, Dumbbell, Eye, Film, HeartHandshake, Lock, MapPin, ScanFace, ScanSearch, ShieldCheck, Smartphone, Sparkles, UserRound, Users, type LucideIcon } from 'lucide-react'
import { useI18n, type L } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { ROLES, type RoleId } from '../../lib/roles'
import { rolesFor } from '../../lib/mvp'
import { LinkButton, LogoMark, cn } from '../../components/ui/primitives'
import { AcademyCard } from '../../components/ui/domain'
import { useSwitchRole } from '../../components/layout/prototype'
import { PitchMarkings, useInView } from '../../components/signature/core'

/* ---------------- Content ---------------- */

type Chapter = { id: string; icon: LucideIcon; kicker: L; title: L; body: L; who: L }

const CHAPTERS: Chapter[] = [
  {
    id: 'consent',
    icon: ShieldCheck,
    kicker: { ar: 'الموافقة', en: 'Consent' },
    title: { ar: 'الأكاديمية تدعو والأسرة تقرّر', en: 'The academy invites, the family decides' },
    body: { ar: 'لا شيء يبدأ قبل أن يوافق ولي الأمر — على كل نطاق منفصلًا وبرمز تحقق. ويستطيع السحب في أي لحظة فيُزال كل شيء فورًا.', en: 'Nothing starts until the guardian agrees — to each scope separately, with a verification code. They can withdraw any time and everything is removed at once.' },
    who: { ar: 'الأكاديمية · ولي الأمر', en: 'Academy · Guardian' },
  },
  {
    id: 'match',
    icon: Smartphone,
    kicker: { ar: 'المباراة', en: 'The match' },
    title: { ar: 'المدرب يصوّر بموبايله، والذكاء الاصطناعي يقترح', en: 'The coach films on a phone, AI suggests' },
    body: { ar: 'مباراة أو تقسيمة من جانب الملعب — دون كاميرا خاصة. الذكاء الاصطناعي يقترح لقطات لكل لاعب، والمدرب يعتمد كل لقطة.', en: 'A match or a scrimmage from the touchline — no special camera. AI suggests clips for each player, and the coach approves every one.' },
    who: { ar: 'المدرب', en: 'Coach' },
  },
  {
    id: 'drills',
    icon: Dumbbell,
    kicker: { ar: 'تمرين البيت', en: 'Home drills' },
    title: { ar: 'تمرين من المدرب، وإثبات من اللاعب', en: 'A drill from the coach, proof from the player' },
    body: { ar: 'المدرب يختار تمرينًا مرتبطًا بملاحظته، واللاعب يصوّر نفسه في البيت، والمدرب يقيّم ويعلّق.', en: 'The coach picks a drill tied to their note, the player films it at home, and the coach rates it and comments.' },
    who: { ar: 'المدرب · اللاعب', en: 'Coach · Player' },
  },
  {
    id: 'progress',
    icon: HeartHandshake,
    kicker: { ar: 'تقدّم الشهر', en: 'Monthly progress' },
    title: { ar: 'ولي الأمر يرى ابنه يتطوّر', en: 'The guardian sees their child improve' },
    body: { ar: 'ريل العائلة الخاص، والتمارين المنجزة، وملاحظة المدرب — في مكان واحد، لا يراه إلا من تسمح له الأسرة.', en: 'The private family reel, completed drills and the coach’s note — in one place nobody sees unless the family allows it.' },
    who: { ar: 'ولي الأمر', en: 'Guardian' },
  },
]

type RoleEntry = { id: RoleId; icon: LucideIcon; promise: L; to?: string }

const ROLE_ENTRIES: RoleEntry[] = [
  { id: 'academy_owner', icon: Building2, promise: { ar: '«الأهالي يرون أبناءهم يتطوّرون — فيجدّدون الاشتراك.»', en: '“Parents see their children improve — so they renew.”' } },
  { id: 'coach', icon: ClipboardPen, promise: { ar: '«أصوّر من موبايلي، وأعطي التمرين، وأرى النتيجة.»', en: '“I film on my phone, set the drill, and see the result.”' } },
  { id: 'guardian', icon: HeartHandshake, promise: { ar: '«أرى ابني يتطوّر، وأنا من يقرّر من يراه.»', en: '“I see my child improve — and I decide who sees it.”' } },
  { id: 'player', icon: UserRound, promise: { ar: '«أعرف تمريني القادم، ومدربي يرى ما أنجزته.»', en: '“I know my next drill, and my coach sees what I did.”' }, to: '/onboarding/player' },
]

/* ---------------- Pieces ---------------- */

/** The four-chapter development loop: consent, match, home drill, monthly progress. */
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
      <p className="sr-only">{t('أربع خطوات تتكرر كل شهر: الموافقة، المباراة، تمرين البيت، والتقدّم', 'Four steps every month: consent, the match, home drills and progress')}</p>
    </div>
  )
}

/* ---------------- Page ---------------- */

export default function Landing() {
  const { t, tl, d, n } = useI18n()
  const { state } = useStore()
  const switchRole = useSwitchRole()
  const academies = state.academies.filter((a) => a.verified).slice(0, 3)
  const cup = state.tournaments.find((x) => x.id === 'tr-cup')
  const mainRoles = ROLE_ENTRIES.map((r) => r.id)
  const otherRoles = rolesFor(!!state.showLater).filter((r) => !mainRoles.includes(r.id))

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
            <LogoMark size={112} className="relative drop-shadow-[0_10px_40px_rgb(0_212_106/0.35)]" />
          </div>
          <p className="mt-6 font-en text-[13px] font-extrabold tracking-[0.32em] text-white/60 animate-[rise_0.5s_var(--ease-out)_0.35s_both]">MOHIBINO · موهبينو</p>
          <h1 id="hero-title" className="display mt-4 text-[38px] font-black sm:text-[58px] lg:text-[68px] animate-[rise_0.6s_var(--ease-out)_0.45s_both]">
            {t('ملف تطوّر لكل لاعب', 'A development file for every player')}
            <br />
            <span className="text-gradient-spot">{t('والأسرة تقرّر من يراه', 'and the family decides who sees it')}</span>
          </h1>
          <p className="mt-5 max-w-2xl text-[15.5px] leading-relaxed text-white/75 sm:text-[17px] animate-[rise_0.6s_var(--ease-out)_0.55s_both]">
            {t(
              'موهبينو يعطي كل أكاديمية كرة قدم عربية ملف تطوّر رقمي لكل لاعب: لقطات من مبارياته، وتمارين بيت يتابعها مدربه، وتقدّم شهري يراه ولي الأمر — كل ذلك من موبايل المدرب، دون كاميرا خاصة.',
              'MOHIBINO gives every Arab football academy a digital development file for each player: clips from their matches, home drills their coach follows, and monthly progress the guardian sees — all from the coach’s phone, no special camera.',
            )}
          </p>
          <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row animate-[rise_0.6s_var(--ease-out)_0.65s_both]">
            <LinkButton to="/onboarding/academy" size="lg" icon={Building2} className="h-[52px]">{t('سجّل أكاديميتك', 'Register your academy')}</LinkButton>
            <button type="button" onClick={() => switchRole('guardian')} className="inline-flex h-[52px] items-center justify-center gap-2 rounded-xl border border-white/30 px-6 text-[15px] font-bold text-white hover:bg-white/10">
              <HeartHandshake className="size-4" aria-hidden />{t('شاهد ما تراه الأسرة', 'See what the family sees')}
            </button>
          </div>
          <dl className="mt-12 grid w-full max-w-2xl grid-cols-3 gap-2 sm:gap-4 animate-[rise_0.6s_var(--ease-out)_0.8s_both]">
            {[
              { v: n(3), k: t('موافقات منفصلة لكل طفل', 'separate consents per child'), m: t('الملف، النشر، والكشّافون', 'profile, publishing, scouts') },
              { v: `${n(100)}%`, k: t('لقطات يعتمدها المدرب', 'clips approved by the coach'), m: t('الذكاء الاصطناعي يقترح فقط', 'AI only suggests') },
              { v: n(0), k: t('كاميرات خاصة', 'special cameras'), m: t('موبايل المدرب يكفي', 'the coach’s phone is enough') },
            ].map((s) => (
              <div key={s.k} className="rounded-2xl border border-white/10 bg-night/40 px-2 py-3 sm:px-4">
                <dt className="sr-only">{s.k}</dt>
                <dd className="text-[22px] font-black num sm:text-[28px]">{s.v}</dd>
                <dd className="text-[11.5px] font-bold text-white/70 sm:text-[12.5px]">{s.k}</dd>
                <dd className="mt-0.5 hidden text-[11px] text-white/45 sm:block">{s.m}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ============ Story: tunnel → spotlight ============ */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="story">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-emerald-ink">{t('كيف يعمل', 'How it works')}</p>
          <h2 id="story" className="display mt-2 text-[28px] font-black sm:text-[36px]">{t('دورة تطوّر تتكرر كل شهر', 'A development loop, every month')}</h2>
          <p className="mt-2 text-[14.5px] text-ink-2">{t('تبدأ بموافقة الأسرة وتنتهي بتقدّم تراه الأسرة — والقرار لها في كل خطوة.', 'It starts with the family’s consent and ends with progress the family sees — and the family decides at every step.')}</p>
        </div>
        <div className="mt-10">
          <ChapterStory />
        </div>
        <div className="mt-8 text-center">
          <LinkButton to="/journeys" variant="secondary" iconEnd={ArrowRight}>{t('شاهد الرحلة الكاملة خطوة بخطوة', 'See the full journey step by step')}</LinkButton>
        </div>
      </section>

      {/* ============ What the family sees each month ============ */}
      <section className="relative overflow-hidden border-y border-line bg-night py-16 sm:py-20" aria-labelledby="family">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_50%_100%_at_50%_0%,rgb(255_255_255/0.07),transparent)]" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.16em] text-gold-ink"><Sparkles className="size-4" aria-hidden />{t('ما تبيعه الأكاديمية للأهالي', 'What the academy gives parents')}</p>
            <h2 id="family" className="display mt-2 text-[28px] font-black sm:text-[36px]">{t('ما تراه الأسرة كل شهر', 'What the family sees every month')}</h2>
            <p className="mt-1 text-[14px] text-ink-2">{t('خاص بالأسرة والأكاديمية. لا شيء يُنشر للعامة إلا بموافقة منفصلة.', 'Private to the family and the academy. Nothing goes public without a separate consent.')}</p>
          </div>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              { icon: Film, title: t('ريل العائلة', 'The family reel'), body: t('لقطات ابنكم من مباريات الأكاديمية، يعتمدها المدرب قبل أن تصلكم.', 'Your child’s clips from academy matches, approved by the coach before they reach you.') },
              { icon: Dumbbell, title: t('تمارين البيت', 'Home drills'), body: t('ما طلبه المدرب، وما أنجزه ابنكم، وتقييم المدرب لكل تمرين.', 'What the coach asked for, what your child did, and the coach’s rating for each drill.') },
              { icon: ClipboardPen, title: t('ملاحظة المدرب', 'The coach’s note'), body: t('أين تحسّن هذا الشهر وما الخطوة القادمة — بلغة واضحة.', 'Where they improved this month and what comes next — in plain words.') },
            ].map((c) => (
              <li key={c.title} className="rounded-[22px] border border-line bg-surface p-5">
                <span className="grid size-11 place-items-center rounded-2xl bg-emerald-soft text-emerald-ink"><c.icon className="size-5" aria-hidden /></span>
                <h3 className="mt-4 text-[16px] font-extrabold">{c.title}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">{c.body}</p>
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
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
        {otherRoles.length > 0 && <p className="mt-5 text-[13px] text-ink-2">
          {t('أدوار أخرى:', 'Other roles:')}{' '}
          {otherRoles.map((r, i) => (
            <span key={r.id}>
              {i > 0 && ' · '}
              <button type="button" className="inline-flex min-h-[44px] items-center font-bold text-cyan-ink hover:underline sm:min-h-0" onClick={() => switchRole(r.id)}>{tl(r.label)}</button>
            </span>
          ))}
        </p>}
      </section>

      {/* ============ Trust ============ */}
      <section className="relative overflow-hidden border-y border-line tunnel-bg py-16 text-white sm:py-20" aria-labelledby="trust">
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center">
          <div>
            <p className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.16em] text-emerald-ink"><ShieldCheck className="size-4" aria-hidden />{t('الحماية أولًا، دائمًا', 'Safeguarding first, always')}</p>
            <h2 id="trust" className="display mt-2 text-[28px] font-black sm:text-[36px]">{t('ولي الأمر هو من يقرّر من يرى ابنه', 'The guardian decides who sees their child')}</h2>
            <ul className="mt-6 space-y-4">
              {[
                { icon: ShieldCheck, title: t('ثلاث موافقات منفصلة', 'Three separate consents'), body: t('الملف، النشر، والظهور للكشّافين — والسحب فوري: تُزال اللقطات والتمارين في الحال.', 'Profile, publishing and scout visibility — and withdrawal is instant: clips and drills are removed right away.') },
                { icon: Lock, title: t('لا تواصل مباشر مع القاصرين', 'No direct contact with minors'), body: t('لا يحصل الكشّاف على بيانات تواصل خاصة، وكل طلب يُسجَّل في سجل تدقيق.', 'Scouts never receive private contact details, and every request is audit-logged.') },
                { icon: ScanFace, title: t('ذكاء اصطناعي تحت إشراف بشري', 'AI under human supervision'), body: t('الذكاء الاصطناعي يقترح فقط؛ المدرب يعتمد كل لقطة قبل أن تصل للأسرة.', 'AI only suggests; the coach approves every clip before it reaches the family.') },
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
            <figcaption>
              <span className="block text-[13px] font-extrabold text-ink">{t('لاحقًا، وبقرار الأسرة فقط: كيف يصل الكشّاف إلى اللاعب', 'Later, and only if the family chooses: how a scout reaches a player')}</span>
              <span className="mt-1 block text-[12px] text-ink-2">{t('الظهور للكشّافين مغلق افتراضيًا. الأسرة تفتحه متى أرادت.', 'Scout visibility is off by default. The family turns it on if and when they want.')}</span>
            </figcaption>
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

      {/* ============ Academies & matchday — public academy and tournament pages are later features ============ */}
      {state.showLater && <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="academies">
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
      </section>}

      {/* ============ Final CTA ============ */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6" aria-labelledby="cta">
        <div className="relative isolate overflow-hidden rounded-[32px] border border-line tunnel-bg px-6 py-14 text-center text-white sm:px-12">
          <div className="spotlight-cone" aria-hidden />
          <PitchMarkings />
          <div className="relative">
            <h2 id="cta" className="display text-[28px] font-black sm:text-[40px]">{t('أرِ كل أسرة أن ابنها يتطوّر', 'Show every family their child is improving')}</h2>
            <p className="mx-auto mt-3 max-w-xl text-[15px] text-white/75">{t('أنشئ ملف أكاديميتك خلال دقائق، أو جرّب الدورة كمدرب أو كوليّ أمر.', 'Create your academy profile in minutes, or try the loop as a coach or a parent.')}</p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <LinkButton to="/onboarding/academy" size="lg" icon={Building2}>{t('سجّل أكاديميتك', 'Register your academy')}</LinkButton>
              <button type="button" onClick={() => switchRole('coach')} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/30 px-6 text-[15px] font-bold text-white hover:bg-white/10">
                <ClipboardPen className="size-4" aria-hidden />{t('أنا مدرب', 'I’m a coach')}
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
