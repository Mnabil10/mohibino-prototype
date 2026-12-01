import { useState, type CSSProperties, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowRight, BadgeCheck, Building2, Eye, Film, Lock, MapPin, ScanSearch, Search, ShieldCheck, Sparkles, Users } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import { developmentLevel } from '../../lib/experience'
import type { Academy, Player, Position } from '../../lib/types'
import { Button, Input, LinkButton, cn } from '../../components/ui/primitives'
import { Skeleton } from '../../components/ui/feedback'
import { VideoCard } from '../../components/ui/domain'
import { SigFrame, SpotlightHero, StageSection, useSigStatus } from '../../components/signature/core'
import { useSwitchRole } from '../../components/layout/prototype'

const POSITIONS: Position[] = ['GK', 'CB', 'FB', 'DM', 'CM', 'AM', 'W', 'ST']

/* ---------------- Shared public pieces (used by the public pages) ---------------- */

/**
 * Public talent teaser — privacy tier 3.
 * Shows identity and development level only: never skill values, stats or evidence details.
 * Callers must pass players from sel.publicPlayers().
 */
export function TalentTeaserCard({ player, index = 0, compact }: { player: Player; index?: number; compact?: boolean }) {
  const { state } = useStore()
  const { t, tl } = useI18n()
  const academy = sel.academy(state, player.academyId)
  const team = sel.team(state, player.teamId)
  const level = developmentLevel(player)
  return (
    <article style={{ '--i': index } as CSSProperties} className="group relative h-full overflow-hidden rounded-[22px] border border-line bg-surface transition-transform duration-300 hover:-translate-y-1">
      <Link to={`/p/${player.id}`} aria-label={tl(player.name)} className="flex h-full flex-col rounded-[22px]">
        <div
          className={cn('relative overflow-hidden', compact ? 'h-28' : 'h-36')}
          style={{ background: `radial-gradient(ellipse 90% 120% at 50% -20%, hsl(${player.hue} 70% 40% / 0.9), transparent 65%), linear-gradient(180deg, var(--color-navy-2), var(--color-night))` }}
        >
          <div className="spotlight-cone opacity-60" aria-hidden />
          <span className="absolute -bottom-5 end-2 font-en text-[96px] font-black leading-none text-white/[0.08] num" aria-hidden>{player.jersey}</span>
          {player.featured && (
            <span className="absolute start-3 top-3 inline-flex items-center gap-1 rounded-md bg-night/70 px-2 py-1 text-[10.5px] font-extrabold text-gold-ink backdrop-blur">
              <Sparkles className="size-3" aria-hidden /> {t('على المسرح', 'On stage')}
            </span>
          )}
          <div className="absolute inset-x-4 bottom-3 text-white">
            <p className="text-[11.5px] font-bold text-white/70">{tl(POSITION_LABEL[player.position])} · <bdi dir="ltr">{team?.ageGroup}</bdi></p>
            <h3 className="display text-[18px] font-black">{tl(player.name)}</h3>
          </div>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12.5px] font-extrabold text-emerald-ink">{tl(level.level.name)}</p>
            <p className="flex min-w-0 items-center gap-1 text-[11.5px] text-ink-3"><MapPin className="size-3 shrink-0" aria-hidden /><span className="truncate">{tl(academy?.short)} · {tl(player.city)}</span></p>
          </div>
          {!compact && <p className="mt-1.5 text-[12px] leading-snug text-ink-2">{tl(level.level.meaning)}</p>}
          <p className="mt-auto flex items-center gap-1.5 border-t border-line pt-3 text-[11.5px] text-ink-3">
            <Lock className="size-3.5 shrink-0" aria-hidden />
            {t('المهارات والأدلة للكشّافين الموثّقين بموافقة الأسرة', 'Skills & evidence: verified scouts with family consent')}
          </p>
        </div>
      </Link>
    </article>
  )
}

/** Academy crest — initials without the Arabic/English article, verified seal. */
export function AcademyCrest({ academy, size = 88 }: { academy: Academy; size?: number }) {
  const { tl } = useI18n()
  return (
    <span
      className="relative grid shrink-0 place-items-center rounded-[28%] border border-white/20 text-white shadow-[var(--shadow-pop)]"
      style={{ width: size, height: size, background: `linear-gradient(150deg, hsl(${academy.hue} 60% 38%), var(--color-navy))` }}
      role="img"
      aria-label={tl(academy.name)}
    >
      <span className="font-black" style={{ fontSize: size * 0.3 }}>{tl(academy.short).replace(/^(ال|Al\s+)/, '').slice(0, 2)}</span>
      {academy.verified && <BadgeCheck className="absolute -bottom-2 -end-2 rounded-full bg-night p-0.5 text-emerald" style={{ width: size * 0.32, height: size * 0.32 }} aria-hidden />}
    </span>
  )
}

/** Compact academy identity card for public lists. */
export function AcademyIdentityCard({ academy }: { academy: Academy }) {
  const { state } = useStore()
  const { t, tl, n } = useI18n()
  const publicCount = sel.publicPlayers(state).filter((p) => p.academyId === academy.id).length
  return (
    <article className="h-full rounded-[22px] border border-line bg-surface transition-colors hover:border-line-strong">
      <Link to={`/a/${academy.id}`} className="flex h-full flex-col gap-4 rounded-[22px] p-5">
        <div className="flex items-center gap-3">
          <AcademyCrest academy={academy} size={52} />
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-extrabold">{tl(academy.name)}</h3>
            <p className="text-[12.5px] text-ink-2">{tl(academy.city)} · {t('تأسست', 'Est.')} <span className="num">{academy.founded}</span></p>
          </div>
        </div>
        <dl className="mt-auto grid grid-cols-2 gap-2 text-[12px]">
          <div className="rounded-xl border border-line bg-surface-2 p-2.5">
            <dt className="text-ink-3">{t('لاعبون في البرنامج', 'Players in programme')}</dt>
            <dd className="text-[16px] font-black num">{n(academy.playersCount)}</dd>
          </div>
          <div className="rounded-xl border border-line bg-surface-2 p-2.5">
            <dt className="text-ink-3">{t('ملفات عامة', 'Public profiles')}</dt>
            <dd className="text-[16px] font-black num">{n(publicCount)}</dd>
          </div>
        </dl>
        <p className={cn('flex items-center gap-1.5 text-[11.5px] font-bold', academy.verified ? 'text-emerald-ink' : 'text-warning-ink')}>
          {academy.verified ? <><BadgeCheck className="size-3.5" aria-hidden />{t('أكاديمية موثّقة من موهبينو', 'Verified by MOHIBINO')}</> : <><ShieldCheck className="size-3.5" aria-hidden />{t('التحقق قيد المراجعة', 'Verification in review')}</>}
        </p>
      </Link>
    </article>
  )
}

/** The three privacy tiers, explained for visitors. */
export function PrivacyTiers() {
  const { t } = useI18n()
  const tiers = [
    { icon: Eye, title: t('الزائر', 'Visitors'), body: t('عرض تشويقي آمن: الاسم والمركز والأكاديمية ومستوى التطور فقط.', 'A safe teaser: name, position, academy and development level only.') },
    { icon: ScanSearch, title: t('الكشّاف الموثّق', 'Verified scouts'), body: t('المهارات واللقطات والتقييمات — فقط عندما يفعّل ولي الأمر الظهور للكشّافين.', 'Skills, clips and assessments — only while the guardian enables scout visibility.') },
    { icon: ShieldCheck, title: t('الأسرة والأكاديمية', 'Family & academy'), body: t('الملف الكامل. ولا تُعرض بيانات تواصل شخصية لأي أحد، ويمر كل طلب عبر الأكاديمية ثم الأسرة.', 'The full profile. Personal contact details are never shown; every request goes academy → family.') },
  ]
  return (
    <ol className="grid gap-3 md:grid-cols-3">
      {tiers.map((x, i) => (
        <li key={i} className="flex items-start gap-3 rounded-2xl border border-line bg-surface-2 p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-soft text-emerald-ink"><x.icon className="size-5" aria-hidden /></span>
          <div className="min-w-0">
            <p className="text-[12px] font-extrabold text-ink-3"><span className="num">{i + 1}</span> · {x.title}</p>
            <p className="mt-0.5 text-[13px] leading-snug text-ink-2">{x.body}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

/* ---------------- Page ---------------- */

export default function Discover() {
  const { t, tl, n } = useI18n()
  const { state } = useStore()
  const navigate = useNavigate()
  const switchRole = useSwitchRole()
  const status = useSigStatus()
  const [q, setQ] = useState('')
  const pub = sel.publicPlayers(state)
  const featured = pub.filter((p) => p.featured).concat(pub.filter((p) => !p.featured)).slice(0, 4)
  const highlights = state.videos.filter((v) => v.status === 'published' && v.youtubeVisibility === 'public' && v.attachedPlayerIds.length > 0).slice(0, 3)
  const verified = state.academies.filter((a) => a.verified).length

  const submit = (e: FormEvent) => {
    e.preventDefault()
    navigate(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : '/search')
  }

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      <SpotlightHero
        status={status}
        eyebrow={t('اكتشاف المواهب', 'Talent discovery')}
        title={t('اكتشف المواهب الصاعدة', 'Discover rising talent')}
        subtitle={t('ملفات رياضية عامة لاعبين منحت أسرهم موافقة الظهور، تقدّمها أكاديميات موثّقة.', 'Public sports profiles of players whose families consented to visibility, presented by verified academies.')}
        stats={[
          { label: t('ملفات عامة', 'Public profiles'), value: n(pub.length), hint: t('بموافقة أولياء الأمور', 'guardian-consented') },
          { label: t('أكاديميات موثّقة', 'Verified academies'), value: n(verified), hint: t('مصدر كل ملف', 'the source of every profile') },
          { label: t('ملخصات منشورة', 'Published highlights'), value: n(highlights.length), hint: t('راجعها المدربون', 'coach-reviewed') },
        ]}
        actions={
          <form onSubmit={submit} role="search" className="flex w-full max-w-2xl flex-col gap-2 rounded-2xl border border-white/15 bg-night/60 p-2 sm:flex-row">
            <label htmlFor="discover-q" className="sr-only">{t('ابحث عن لاعب', 'Search for a player')}</label>
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-3" aria-hidden />
              <Input id="discover-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('اسم اللاعب، المدينة، أو الأكاديمية', 'Player name, city or academy')} className="h-12 border-0 ps-11 focus:ring-0" />
            </div>
            <Button type="submit" size="lg" icon={Search}>{t('ابحث', 'Search')}</Button>
          </form>
        }
      />

      <StageSection id="browse-h" kicker={t('تصفّح سريع', 'Quick browse')} title={t('ابدأ من المركز أو الفئة العمرية', 'Start from a position or age group')} meaning={t('كل رابط يفتح نتائج البحث بالتصفية جاهزة.', 'Each link opens search results with the filter applied.')}>
        <div className="flex flex-wrap gap-2">
          {POSITIONS.map((p) => (
            <Link key={p} to={`/search?position=${p}`} className="rounded-full border border-line bg-surface-2 px-3.5 py-2 text-[13px] font-bold hover:border-line-strong">
              {tl(POSITION_LABEL[p])}
            </Link>
          ))}
          {['U13', 'U15', 'U17'].map((a) => (
            <Link key={a} to={`/search?age=${a}`} className="rounded-full bg-emerald-soft px-3.5 py-2 text-[13px] font-bold text-emerald-ink hover:brightness-110">
              {t('فئة', 'Age')} <bdi dir="ltr" className="num">{a}</bdi>
            </Link>
          ))}
        </div>
      </StageSection>

      <section aria-labelledby="ft">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.14em] text-gold-ink"><Sparkles className="size-4" aria-hidden />{t('على المسرح', 'On stage')}</p>
            <h2 id="ft" className="display mt-1 text-[24px] font-black">{t('مواهب جاهزة للظهور', 'Talent ready for the spotlight')}</h2>
          </div>
          <LinkButton to="/search" variant="secondary" size="sm" iconEnd={ArrowRight}>{t('كل اللاعبين', 'All players')}</LinkButton>
        </div>
        <SigFrame
          status={status}
          skeleton={<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-64 rounded-[22px]" />)}</div>}
          empty={{ icon: Users, title: t('لا توجد ملفات عامة بعد', 'No public profiles yet'), body: t('تظهر المواهب هنا عندما تنشر الأكاديميات ملفات منحت الأسر موافقة ظهورها.', 'Talent appears here once academies publish profiles that families consented to show.') }}
        >
          {featured.length === 0 ? (
            <SigFrame status="empty" empty={{ icon: Users, title: t('لا توجد ملفات عامة بعد', 'No public profiles yet'), body: t('تظهر المواهب هنا عندما تنشر الأكاديميات ملفات منحت الأسر موافقة ظهورها.', 'Talent appears here once academies publish profiles that families consented to show.') }}><span /></SigFrame>
          ) : (
            <ul className="grid gap-4 stagger sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((p, i) => <li key={p.id} style={{ '--i': i } as CSSProperties}><TalentTeaserCard player={p} index={i} /></li>)}
            </ul>
          )}
        </SigFrame>
      </section>

      <StageSection id="hl" kicker={t('شريط اللقطات', 'Highlight Reel')} title={t('ملخصات رائجة', 'Trending highlights')} meaning={t('ملخصات راجعها المدربون ونُشرت على يوتيوب بموافقة الأسر.', 'Highlights reviewed by coaches and published to YouTube with family consent.')}>
        <SigFrame status={status} skeleton={<div className="grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-52" />)}</div>} empty={{ icon: Film, title: t('لا ملخصات منشورة بعد', 'No published highlights yet'), body: t('تظهر الملخصات بعد مراجعة المدرب وموافقة الأسرة على النشر.', 'Highlights appear after coach review and family publishing consent.') }}>
          {highlights.length === 0 ? (
            <p className="text-[13px] text-ink-2">{t('تظهر الملخصات بعد مراجعة المدرب وموافقة الأسرة على النشر.', 'Highlights appear after coach review and family publishing consent.')}</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {highlights.map((v) => (
                <VideoCard key={v.id} video={v} to={`/p/${v.attachedPlayerIds[0]}`} meta={<span className="num">{n(v.views ?? 0)} {t('مشاهدة', 'views')}</span>} />
              ))}
            </div>
          )}
        </SigFrame>
      </StageSection>

      <StageSection id="ac" kicker={t('مصدر كل موهبة', 'Where talent comes from')} title={t('الأكاديميات', 'Academies')} meaning={t('كل ملف على موهبينو يبدأ من أكاديمية تحققنا منها.', 'Every MOHIBINO profile starts at an academy we verified.')}>
        <SigFrame status={status} skeleton={<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-44" />)}</div>} empty={{ icon: Building2, title: t('لا أكاديميات بعد', 'No academies yet'), body: t('سجّل أكاديميتك لتبدأ رحلة لاعبيك.', 'Register your academy to start your players’ journey.') }}>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {state.academies.map((a) => <li key={a.id}><AcademyIdentityCard academy={a} /></li>)}
          </ul>
        </SigFrame>
      </StageSection>

      <StageSection id="tiers" kicker={t('الخصوصية أولًا', 'Privacy first')} title={t('من يرى ماذا؟', 'Who sees what?')} meaning={t('ثلاث طبقات تحمي القاصرين وتمنح الكشّافين أدلة موثوقة.', 'Three tiers that protect minors and give scouts trustworthy evidence.')}
        action={<Button size="sm" variant="secondary" icon={ScanSearch} onClick={() => switchRole('scout', '/scout/search')}>{t('الدخول ككشّاف موثّق', 'Sign in as a verified scout')}</Button>}>
        <PrivacyTiers />
      </StageSection>
    </div>
  )
}
