import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowRight, Info, Search, ShieldCheck } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { Position } from '../../lib/types'
import { Button, Input, LinkButton } from '../../components/ui/primitives'
import { Callout } from '../../components/ui/feedback'
import { AcademyCard, PlayerCard, VideoCard } from '../../components/ui/domain'

const POSITIONS: Position[] = ['GK', 'CB', 'FB', 'DM', 'CM', 'AM', 'W', 'ST']

export default function Discover() {
  const { t, tl, n } = useI18n()
  const { state } = useStore()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const pub = sel.publicPlayers(state)
  const featured = pub.filter((p) => p.featured).concat(pub.filter((p) => !p.featured)).slice(0, 4)
  const highlights = state.videos.filter((v) => v.status === 'published' && v.youtubeVisibility === 'public' && v.attachedPlayerIds.length > 0).slice(0, 3)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    navigate(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : '/search')
  }

  return (
    <>
      <section className="pitch-bg text-white">
        <div className="mx-auto max-w-4xl px-4 py-14 text-center sm:px-6 sm:py-20">
          <h1 className="text-[32px] font-extrabold leading-tight sm:text-[44px]">{t('اكتشف المواهب الصاعدة', 'Discover rising talent')}</h1>
          <p className="mx-auto mt-3 max-w-2xl text-white/75">{t('ابحث في الملفات الرياضية العامة للاعبين الذين منحت أسرهم موافقة الظهور، والمقدمة من أكاديميات موثقة.', 'Search public sports profiles of players whose families granted visibility consent, presented by verified academies.')}</p>
          <form onSubmit={submit} role="search" className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl bg-surface-2 border border-line p-2 shadow-[var(--shadow-pop)] sm:flex-row">
            <label htmlFor="discover-q" className="sr-only">{t('ابحث عن لاعب', 'Search for a player')}</label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-2" aria-hidden />
              <Input id="discover-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('اسم اللاعب، المدينة، أو الأكاديمية', 'Player name, city or academy')} className="h-12 border-0 ps-11 focus:ring-0" />
            </div>
            <Button type="submit" size="lg" icon={Search}>{t('بحث', 'Search')}</Button>
          </form>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {POSITIONS.map((p) => (
              <Link key={p} to={`/search?position=${p}`} className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[13px] font-bold hover:bg-white/20">
                {tl(POSITION_LABEL[p])}
              </Link>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {['U13', 'U15', 'U17'].map((a) => (
              <Link key={a} to={`/search?age=${a}`} className="rounded-full bg-emerald/15 px-3.5 py-1.5 text-[13px] font-bold text-emerald hover:bg-emerald/25 num">
                {t('فئة', 'Age')} {a}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6">
        <Callout tone="info" icon={ShieldCheck} title={t('تظهر هنا فقط الملفات العامة بموافقة ولي الأمر', 'Only guardian-consented public profiles appear here')}>
          {t(`يضم البحث العام ${n(pub.length)} ملفات. الملفات المخصصة للكشافين الموثقين أو الخاصة لا تظهر للزوار.`, `Public search includes ${n(pub.length)} profiles. Profiles limited to verified scouts, or private ones, are hidden from visitors.`)}
        </Callout>

        <section aria-labelledby="ft">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="ft" className="text-[24px] font-extrabold">{t('مواهب مميزة', 'Featured talent')}</h2>
            <LinkButton to="/search" variant="secondary" size="sm" iconEnd={ArrowRight}>{t('عرض الكل', 'View all')}</LinkButton>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((p) => <PlayerCard key={p.id} player={p} academy={sel.academy(state, p.academyId)} to={`/p/${p.id}`} />)}
          </div>
        </section>

        <section aria-labelledby="hl">
          <h2 id="hl" className="text-[24px] font-extrabold">{t('ملخصات رائجة', 'Trending highlights')}</h2>
          <p className="mt-1 text-[14px] text-ink-2">{t('ملخصات راجعها المدربون ونُشرت على يوتيوب بموافقة الأسر.', 'Highlights reviewed by coaches and published to YouTube with family consent.')}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {highlights.map((v) => (
              <VideoCard key={v.id} video={v} to={`/p/${v.attachedPlayerIds[0]}`} meta={<span className="num">{n(v.views ?? 0)} {t('مشاهدة', 'views')}</span>} />
            ))}
          </div>
        </section>

        <section aria-labelledby="ac">
          <h2 id="ac" className="text-[24px] font-extrabold">{t('الأكاديميات', 'Academies')}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {state.academies.map((a) => <AcademyCard key={a.id} academy={a} to={`/a/${a.id}`} />)}
          </div>
        </section>

        <Callout tone="gold" icon={Info} title={t('هل أنت كشّاف أو نادٍ؟', 'Are you a scout or club?')} action={<LinkButton to="/auth/sign-in" size="sm" variant="dark">{t('تسجيل الدخول', 'Sign in')}</LinkButton>}>
          {t('الكشافون الموثقون يحصلون على بحث متقدم ومقارنات وقوائم مختصرة وطلبات تواصل عبر الأكاديمية.', 'Verified scouts get advanced search, comparisons, shortlists and contact requests via the academy.')}
        </Callout>
      </div>
    </>
  )
}
