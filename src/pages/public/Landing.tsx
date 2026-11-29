import { ArrowRight, BadgeCheck, Building2, CalendarDays, Clapperboard, Eye, HeartHandshake, Lock, MapPin, ScanFace, Search, ShieldCheck, Sparkles, Star, UserCheck, Users } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { ROLE_LIST, ROLES, type RoleId } from '../../lib/roles'
import { POSITION_LABEL } from '../../lib/seed'
import { Avatar, Badge, Card, LinkButton, Button } from '../../components/ui/primitives'
import { AcademyCard, PlayerCard } from '../../components/ui/domain'
import { useSwitchRole } from '../../components/layout/prototype'

function HeroVisual() {
  const { t, tl, n } = useI18n()
  const { state } = useStore()
  const p = state.players.find((x) => x.id === 'p-mishal') ?? state.players[0]
  const academy = sel.academy(state, p.academyId)
  return (
    <div className="relative mx-auto w-full max-w-sm" aria-hidden="true">
      <div className="absolute -inset-6 rounded-[40px] bg-gradient-to-br from-emerald/25 to-cyan/20 blur-2xl" />
      <div className="relative rounded-3xl bg-white p-5 shadow-[var(--shadow-pop)]">
        <div className="flex items-center gap-3">
          <Avatar name={p.name.en} hue={p.hue} size={56} />
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[16px] font-extrabold text-ink">
              {tl(p.name)} <BadgeCheck className="size-4 text-cyan" />
            </p>
            <p className="text-[13px] text-ink-2">
              {tl(POSITION_LABEL[p.position])} · {n(p.age)} {t('سنة', 'yrs')} · {tl(academy?.short)}
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-canvas p-3 text-center">
          <div><p className="text-[11px] text-ink-2">{t('أهداف', 'Goals')}</p><p className="text-lg font-extrabold num">{p.stats.goals}</p></div>
          <div><p className="text-[11px] text-ink-2">{t('صناعة', 'Assists')}</p><p className="text-lg font-extrabold num">{p.stats.assists}</p></div>
          <div><p className="text-[11px] text-ink-2">{t('التقييم', 'Rating')}</p><p className="text-lg font-extrabold num text-emerald-ink">{p.stats.rating.toFixed(1)}</p></div>
        </div>
        <div className="mt-4 overflow-hidden rounded-2xl pitch-bg p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-[11px] font-extrabold text-navy">
              <Sparkles className="size-3.5" /> {t('مقطع مقترح بالذكاء الاصطناعي', 'AI-suggested clip')}
            </span>
            <span className="text-[11px] font-bold text-white/70 num" dir="ltr">12:48</span>
          </div>
          <div className="mt-6 flex items-end gap-1">
            {[30, 55, 40, 80, 65, 95, 50, 70, 35, 60].map((h, i) => (
              <span key={i} className={i === 5 ? 'w-full rounded-sm bg-emerald' : 'w-full rounded-sm bg-white/25'} style={{ height: h * 0.5 }} />
            ))}
          </div>
          <p className="mt-3 text-[12px] font-bold text-white">{t('بانتظار اعتماد المدرب', 'Awaiting coach approval')}</p>
        </div>
      </div>
      <div className="absolute -bottom-5 -start-4 rounded-2xl bg-navy px-4 py-3 text-white shadow-[var(--shadow-pop)] sm:-start-10">
        <p className="flex items-center gap-2 text-[13px] font-extrabold">
          <ShieldCheck className="size-5 text-emerald" /> {t('موافقة ولي الأمر مفعّلة', 'Guardian consent on')}
        </p>
        <p className="text-[11px] text-white/60">{t('الملف · النشر · الكشافون', 'Profile · Publishing · Scouts')}</p>
      </div>
      <div className="absolute -top-4 -end-2 rounded-2xl bg-white px-3 py-2 shadow-[var(--shadow-pop)] sm:-end-8">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold text-ink">
          <Star className="size-4 fill-gold text-gold" /> {t('أُضيف لقائمة مختصرة', 'Added to a shortlist')}
        </p>
      </div>
    </div>
  )
}

const audienceIcons: Partial<Record<RoleId, typeof Users>> = {
  academy_owner: Building2,
  coach: UserCheck,
  media_manager: Clapperboard,
  guardian: HeartHandshake,
  scout: Search,
  organizer: CalendarDays,
}

export default function Landing() {
  const { t, tl, d, n } = useI18n()
  const { state } = useStore()
  const switchRole = useSwitchRole()
  const featured = sel.publicPlayers(state).slice(0, 4)
  const academies = state.academies.filter((a) => a.verified).slice(0, 3)
  const cup = state.tournaments.find((x) => x.id === 'tr-cup')

  const steps = [
    { icon: Building2, title: t('الأكاديمية تبني الملف', 'The academy builds the profile'), body: t('الأكاديمية تسجّل فرقها وتدعو لاعبيها — كل ملف يبدأ من جهة موثوقة.', 'Academies register teams and invite players — every profile starts from a trusted source.') },
    { icon: ShieldCheck, title: t('ولي الأمر يمنح الموافقة', 'The guardian gives consent'), body: t('لا شيء يُنشر قبل موافقة ولي الأمر على الملف والنشر والظهور للكشافين.', 'Nothing is published until the guardian approves the profile, publishing and scout visibility.') },
    { icon: Sparkles, title: t('ذكاء اصطناعي بمراجعة بشرية', 'AI with human review'), body: t('الذكاء الاصطناعي يقترح اللقطات، والمدرب يعتمد أو يرفض كل مقطع قبل النشر على يوتيوب.', 'AI suggests highlights; the coach approves or rejects each clip before it reaches YouTube.') },
    { icon: Search, title: t('الكشّافون عبر الأكاديمية', 'Scouts go through the academy'), body: t('الكشّاف يكتشف ويقارن، وطلب التواصل يمر عبر الأكاديمية وولي الأمر دائمًا.', 'Scouts discover and compare; contact requests always pass through the academy and guardian.') },
  ]

  const audiences: RoleId[] = ['academy_owner', 'coach', 'media_manager', 'guardian', 'scout', 'organizer']

  return (
    <>
      {/* Hero */}
      <section className="pitch-bg text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <Badge tone="navy" className="border border-white/20 bg-white/10">
              <Sparkles className="size-3.5 text-gold" aria-hidden /> {t('منصة اكتشاف وتطوير المواهب الرياضية', 'Sports Talent Network')}
            </Badge>
            <h1 className="mt-5 text-[36px] font-extrabold leading-[1.15] sm:text-[52px]">
              {t('كل موهبة', 'Every Talent')}
              <br />
              <span className="bg-gradient-to-l from-emerald to-cyan bg-clip-text text-transparent ltr:bg-gradient-to-r">{t('تستحق فرصة للظهور', 'Deserves a Stage')}</span>
            </h1>
            <p className="mt-2 font-en text-[15px] font-bold tracking-[0.2em] text-white/60">MOHIBINO | موهبينو</p>
            <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-white/80">
              {t(
                'منصة تبدأ من الأكاديمية: ملفات رياضية موثوقة، ملخصات فيديو بمساعدة الذكاء الاصطناعي، واكتشاف آمن للمواهب بموافقة الأسرة أولًا. نبدأ بكرة القدم ونتوسع لرياضات أخرى.',
                'An academy-first platform: trusted sports profiles, AI-assisted video highlights and safe talent discovery with family consent first. Starting with football, built to expand to other sports.',
              )}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton to="/discover" size="lg" icon={Search}>{t('اكتشف المواهب', 'Discover talent')}</LinkButton>
              <LinkButton to="/onboarding/academy" size="lg" variant="outline-light" icon={Building2}>{t('سجّل أكاديميتك', 'Register your academy')}</LinkButton>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4">
              {[
                [n(state.academies.length * 37), t('أكاديمية مهتمة', 'academies onboarding')],
                [n(2400), t('لاعب بموافقة', 'consented players')],
                [n(100) + '%', t('مراجعة بشرية للمقاطع', 'human-reviewed clips')],
              ].map(([v, k]) => (
                <div key={k}>
                  <dt className="sr-only">{k}</dt>
                  <dd className="text-[24px] font-extrabold num">{v}</dd>
                  <dd className="text-[12px] text-white/60">{k}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-[11px] text-white/40">{t('أرقام توضيحية للنموذج الأولي', 'Illustrative prototype figures')}</p>
          </div>
          <div className="pb-6 lg:pb-0">
            <HeroVisual />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-labelledby="how">
        <div className="max-w-2xl">
          <p className="text-[13px] font-extrabold text-emerald-ink">{t('كيف تعمل المنصة', 'How it works')}</p>
          <h2 id="how" className="mt-1 text-[28px] font-extrabold">{t('من الملعب إلى الفرصة — بأمان', 'From the pitch to the opportunity — safely')}</h2>
        </div>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title}>
              <Card className="h-full p-5" as="div">
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-2xl bg-navy text-emerald">
                    <s.icon className="size-5" aria-hidden />
                  </span>
                  <span className="text-[32px] font-extrabold text-line num">{i + 1}</span>
                </div>
                <h3 className="mt-4 text-[16px] font-extrabold">{s.title}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">{s.body}</p>
              </Card>
            </li>
          ))}
        </ol>
        <div className="mt-6">
          <LinkButton to="/journeys" variant="secondary" iconEnd={ArrowRight}>{t('شاهد الرحلة الكاملة خطوة بخطوة', 'See the full journey step by step')}</LinkButton>
        </div>
      </section>

      {/* Audiences */}
      <section className="bg-surface border-y border-line" aria-labelledby="who">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 id="who" className="text-[28px] font-extrabold">{t('منصة واحدة لكل أطراف الموهبة', 'One platform for everyone around the talent')}</h2>
          <p className="mt-2 max-w-2xl text-ink-2">{t('جرّب النموذج بأي دور — يتم تسجيل الدخول بشكل محاكى دون بيانات حقيقية.', 'Try the prototype as any role — sign-in is simulated with no real credentials.')}</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {audiences.map((id) => {
              const r = ROLES[id]
              const Icon = audienceIcons[id] ?? Users
              return (
                <button key={id} type="button" onClick={() => switchRole(id)} className="group flex items-start gap-4 rounded-2xl border border-line bg-canvas/50 p-5 text-start transition-colors hover:border-emerald hover:bg-emerald-soft/40">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-navy shadow-sm group-hover:bg-emerald">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[16px] font-extrabold">{tl(r.label)}</span>
                    <span className="mt-1 block text-[13.5px] text-ink-2">{tl(r.description)}</span>
                    <span className="mt-2 inline-flex items-center gap-1 text-[13px] font-bold text-cyan-ink">
                      {t('ادخل كـ', 'Enter as')} {tl(r.persona)} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
          <p className="mt-4 text-[13px] text-ink-2">
            {t('أدوار أخرى:', 'Other roles:')}{' '}
            {ROLE_LIST.filter((r) => !audiences.includes(r.id)).map((r, i) => (
              <span key={r.id}>
                {i > 0 && ' · '}
                <button type="button" className="font-bold text-cyan-ink hover:underline" onClick={() => switchRole(r.id)}>{tl(r.label)}</button>
              </span>
            ))}
          </p>
        </div>
      </section>

      {/* Featured players */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-labelledby="featured">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[13px] font-extrabold text-emerald-ink">{t('مواهب بموافقة الأسرة', 'Family-consented talent')}</p>
            <h2 id="featured" className="mt-1 text-[28px] font-extrabold">{t('مواهب مميزة', 'Featured talent')}</h2>
          </div>
          <LinkButton to="/search" variant="secondary" iconEnd={ArrowRight}>{t('كل اللاعبين', 'All players')}</LinkButton>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => (
            <PlayerCard key={p.id} player={p} academy={sel.academy(state, p.academyId)} to={`/p/${p.id}`} />
          ))}
        </div>
      </section>

      {/* Trust */}
      <section className="pitch-bg text-white" aria-labelledby="trust">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 id="trust" className="text-[28px] font-extrabold">{t('الحماية أولًا، دائمًا', 'Safeguarding first, always')}</h2>
          <p className="mt-2 max-w-2xl text-white/70">{t('صُممت موهبينو حول حماية القاصرين وثقة الأسر.', 'MOHIBINO is designed around protecting minors and earning family trust.')}</p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              { icon: ShieldCheck, title: t('الموافقة أولًا', 'Consent first'), body: t('ثلاث موافقات منفصلة: الملف، النشر، والظهور للكشافين — قابلة للتعديل أو السحب في أي وقت.', 'Three separate consents — profile, publishing and scout visibility — editable or revocable at any time.') },
              { icon: Lock, title: t('لا تواصل مباشر مع القاصرين', 'No direct contact with minors'), body: t('لا يحصل الكشّاف على أي بيانات تواصل خاصة. كل طلب يمر بالأكاديمية ثم ولي الأمر مع سجل تدقيق.', 'Scouts never receive private contact details. Every request goes through the academy, then the guardian, with an audit trail.') },
              { icon: ScanFace, title: t('ذكاء اصطناعي تحت إشراف بشري', 'AI under human supervision'), body: t('الذكاء الاصطناعي يقترح فقط. لا يُنشر أي مقطع دون اعتماد المدرب ومدير المحتوى.', 'AI only suggests. No clip is published without coach and media manager approval.') },
            ].map((c) => (
              <div key={c.title} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <c.icon className="size-7 text-emerald" aria-hidden />
                <h3 className="mt-3 text-[17px] font-extrabold">{c.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-white/70">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Academies */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-labelledby="academies">
        <h2 id="academies" className="text-[28px] font-extrabold">{t('أكاديميات موثقة', 'Verified academies')}</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {academies.map((a) => (
            <AcademyCard key={a.id} academy={a} to={`/a/${a.id}`} />
          ))}
        </div>
      </section>

      {/* Tournament teaser */}
      {cup && (
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6" aria-labelledby="cup">
          <Card className="overflow-hidden" as="div">
            <div className="grid md:grid-cols-[1.3fr_1fr]">
              <div className="p-6 sm:p-8">
                <Badge tone="gold">{t('البطولة القادمة', 'Upcoming tournament')}</Badge>
                <h2 id="cup" className="mt-3 text-[24px] font-extrabold">{tl(cup.name)}</h2>
                <p className="mt-2 text-ink-2">{tl(cup.about)}</p>
                <div className="mt-4 flex flex-wrap gap-4 text-[14px] text-ink-2">
                  <span className="flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden /> {d(cup.start)} – {d(cup.end)}</span>
                  <span className="flex items-center gap-1.5"><MapPin className="size-4" aria-hidden /> {tl(cup.venue)}</span>
                  <span className="flex items-center gap-1.5"><Users className="size-4" aria-hidden /> {n(cup.teams.length)} {t('فرق', 'teams')} · {cup.ageGroup}</span>
                </div>
                <LinkButton to={`/t/${cup.id}`} className="mt-6" iconEnd={ArrowRight}>{t('تفاصيل البطولة', 'Tournament details')}</LinkButton>
              </div>
              <div className="pitch-bg flex items-center justify-center p-8 text-center text-white">
                <div>
                  <p className="text-[56px] font-extrabold leading-none num">{n(cup.teams.length)}</p>
                  <p className="mt-1 text-white/70">{t('أكاديميات تتنافس', 'academies competing')}</p>
                  <p className="mt-4 inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[12px] font-bold">
                    <Eye className="size-3.5" aria-hidden /> {t('تصوير كامل وملخصات للاعبين', 'Full filming and player highlights')}
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </section>
      )}

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-br from-emerald to-cyan p-8 text-center sm:p-12">
          <h2 className="text-[28px] font-extrabold text-navy sm:text-[34px]">{t('امنح مواهبك المنصة التي تستحقها', 'Give your talent the stage it deserves')}</h2>
          <p className="mx-auto mt-2 max-w-xl text-navy/80">{t('ابدأ بإنشاء ملف أكاديميتك خلال دقائق، أو جرّب النموذج بأي دور.', 'Create your academy profile in minutes, or try the prototype as any role.')}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <LinkButton to="/onboarding/academy" variant="dark" size="lg">{t('سجّل أكاديميتك', 'Register your academy')}</LinkButton>
            <Button variant="secondary" size="lg" onClick={() => switchRole('guardian')}>{t('أنا ولي أمر', 'I’m a parent')}</Button>
          </div>
        </div>
      </section>
    </>
  )
}
