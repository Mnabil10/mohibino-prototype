import type { CSSProperties } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowRight, BadgeCheck, Building2, CalendarDays, Clock, Globe, MapPin, MessageSquare, ShieldCheck, Trophy, Users } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { Badge, Button, LinkButton, cn } from '../../components/ui/primitives'
import { EmptyState, Skeleton, useToast } from '../../components/ui/feedback'
import { VideoCard } from '../../components/ui/domain'
import { Breadcrumbs } from '../../components/layout/shell'
import { MeaningStat, SigFrame, SpotlightHero, StageSection, useSigStatus } from '../../components/signature/core'
import { AcademyCrest, TalentTeaserCard } from './Discover'

export default function PublicAcademy() {
  const { academyId } = useParams()
  const { state } = useStore()
  const { t, tl, n, d } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
  const academy = sel.academy(state, academyId)

  if (!academy) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="sr-only">{t('أكاديمية غير موجودة', 'Academy not found')}</h1>
        <div className="panel"><EmptyState icon={Building2} title={t('الأكاديمية غير موجودة', 'Academy not found')} body={t('قد يكون الرابط قديمًا أو أُزيلت الأكاديمية من المنصة.', 'The link may be outdated, or the academy was removed from the platform.')} action={<LinkButton to="/discover">{t('تصفح الأكاديميات', 'Browse academies')}</LinkButton>} /></div>
      </div>
    )
  }

  const branches = state.branches.filter((b) => b.academyId === academy.id)
  const teams = state.teams.filter((tm) => tm.academyId === academy.id)
  const players = sel.publicPlayers(state).filter((p) => p.academyId === academy.id)
  const videos = state.videos.filter((v) => v.academyId === academy.id && v.status === 'published' && v.youtubeVisibility === 'public')
  const tournaments = state.tournaments.filter((tr) => tr.teams.some((tm) => tm.academyId === academy.id))
  const perCoach = academy.coachesCount ? Math.round(academy.playersCount / academy.coachesCount) : 0
  const message = () => toast({ title: t('تم إرسال استفسارك عبر المنصة (محاكاة)', 'Your enquiry was sent through the platform (simulated)'), body: t('ستتواصل الأكاديمية عبر صندوق رسائل موهبينو — لا تُشارك أرقام هواتف.', 'The academy replies via the MOHIBINO inbox — no phone numbers are shared.'), tone: 'info' })

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: t('الرئيسية', 'Home'), to: '/' }, { label: t('الأكاديميات', 'Academies'), to: '/discover' }, { label: tl(academy.short) }]} />

      <SpotlightHero
        status={status}
        identity={<AcademyCrest academy={academy} size={96} />}
        eyebrow={<span className="inline-flex flex-wrap items-center gap-2">{t('هوية الأكاديمية', 'Academy identity')} · {tl(academy.city)} {academy.verified ? <Badge tone="emerald" icon={BadgeCheck}>{t('موثّقة', 'Verified')}</Badge> : <Badge tone="warn">{t('بانتظار التحقق', 'Verification pending')}</Badge>}</span>}
        title={tl(academy.name)}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1"><CalendarDays className="size-4" aria-hidden /> {t('تأسست', 'Founded')} <span className="num">{academy.founded}</span></span>
            <span className="inline-flex items-center gap-1"><MapPin className="size-4" aria-hidden /> {tl(academy.city)}</span>
            <span className="inline-flex items-center gap-1"><Globe className="size-4" aria-hidden /> <bdi dir="ltr">{academy.website}</bdi></span>
          </span>
        }
        stats={[
          { label: t('لاعبون في البرنامج', 'Players in programme'), value: n(academy.playersCount), hint: t(`في ${n(teams.length)} فرق`, `across ${teams.length} teams`) },
          { label: t('لاعب لكل مدرب', 'Players per coach'), value: n(perCoach), hint: t(`${n(academy.coachesCount)} مدربًا معتمدًا`, `${academy.coachesCount} accredited coaches`) },
          { label: t('ملفات عامة', 'Public profiles'), value: n(players.length), hint: t('بموافقة الأسر', 'family-approved') },
          { label: t('ألقاب وإنجازات', 'Honours'), value: n(academy.honours.length), hint: t('موثّقة من الأكاديمية', 'stated by the academy') },
        ]}
        actions={<Button variant="outline-light" icon={MessageSquare} onClick={message}>{t('راسل الأكاديمية عبر المنصة', 'Message the academy')}</Button>}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <StageSection id="about-h" kicker={t('من نحن', 'About')} title={t('عن الأكاديمية', 'About the academy')}>
            <p className="leading-relaxed text-ink-2">{tl(academy.about)}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{academy.sports.map((s) => <Badge key={s.en} tone="emerald">{tl(s)}</Badge>)}</div>
          </StageSection>

          <StageSection id="prog-h" kicker={t('البرامج', 'Programmes')} title={t('الفرق والفئات العمرية', 'Teams & age groups')} meaning={t('سجل الموسم الحالي لكل فريق — يعكس استمرارية البرنامج لا قيمة لاعب بعينه.', 'Each team’s current-season record — it reflects programme consistency, not any one player.')}>
            <SigFrame status={status} skeleton={<div className="grid gap-3 sm:grid-cols-2"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>} empty={{ icon: Users, title: t('لا فرق معلنة بعد', 'No teams published yet'), body: t('تظهر فرق الأكاديمية هنا بعد إعدادها.', 'The academy’s teams appear here once set up.') }}>
              {teams.length === 0 ? (
                <p className="text-[13px] text-ink-2">{t('تظهر فرق الأكاديمية هنا بعد إعدادها.', 'The academy’s teams appear here once set up.')}</p>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {teams.map((tm) => (
                    <li key={tm.id} className="rounded-2xl border border-line bg-surface-2 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[15px] font-extrabold">{tl(tm.name)}</p>
                        <span className="rounded-md bg-inset px-2 py-0.5 text-[11px] font-extrabold"><bdi dir="ltr">{tm.ageGroup}</bdi></span>
                      </div>
                      <p className="mt-1 text-[12.5px] text-ink-2">{tl(tm.coachName)} · {tl(tm.trainingDays)}</p>
                      <dl className="mt-3 grid grid-cols-3 gap-1.5 text-center text-[11.5px]">
                        {[[t('فوز', 'Won'), tm.record.w, 'text-emerald-ink'], [t('تعادل', 'Drawn'), tm.record.d, 'text-ink'], [t('خسارة', 'Lost'), tm.record.l, 'text-ink-2']].map(([k, v, c]) => (
                          <div key={k as string} className="rounded-lg border border-line bg-surface px-1 py-1.5">
                            <dt className="text-ink-3">{k}</dt>
                            <dd className={cn('text-[15px] font-black num', c as string)}>{n(v as number)}</dd>
                          </div>
                        ))}
                      </dl>
                    </li>
                  ))}
                </ul>
              )}
            </SigFrame>
          </StageSection>

          <section aria-labelledby="ac-players">
            <div className="mb-4">
              <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-gold-ink">{t('على المسرح', 'On stage')}</p>
              <h2 id="ac-players" className="display text-[22px] font-black">{t('مواهب بملفات عامة', 'Talent with public profiles')}</h2>
              <p className="text-[12.5px] text-ink-2">{t('عرض تشويقي آمن. المهارات والأدلة متاحة للكشّافين الموثّقين بموافقة الأسرة.', 'A safe teaser. Skills and evidence are available to verified scouts with family consent.')}</p>
            </div>
            <SigFrame status={status} skeleton={<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><Skeleton className="h-60" /><Skeleton className="h-60" /><Skeleton className="h-60" /></div>} empty={{ icon: Users, title: t('لا توجد ملفات عامة', 'No public profiles'), body: t('ملفات لاعبي هذه الأكاديمية خاصة أو مخصصة للكشّافين — حسب اختيار الأسر.', 'This academy’s player profiles are private or scouts-only — as families chose.') }}>
              {players.length === 0 ? (
                <SigFrame status="empty" empty={{ icon: Users, title: t('لا توجد ملفات عامة', 'No public profiles'), body: t('ملفات لاعبي هذه الأكاديمية خاصة أو مخصصة للكشّافين — حسب اختيار الأسر.', 'This academy’s player profiles are private or scouts-only — as families chose.') }}><span /></SigFrame>
              ) : (
                <ul className="grid gap-4 stagger sm:grid-cols-2 xl:grid-cols-3">
                  {players.map((p, i) => <li key={p.id} style={{ '--i': i } as CSSProperties}><TalentTeaserCard player={p} index={i} /></li>)}
                </ul>
              )}
            </SigFrame>
          </section>

          {videos.length > 0 && (
            <StageSection id="ac-videos" kicker={t('شريط اللقطات', 'Highlight Reel')} title={t('ملخصات منشورة', 'Published highlights')} meaning={t('راجعها المدربون ونُشرت بموافقة الأسر.', 'Coach-reviewed and published with family consent.')}>
              <div className="grid gap-4 sm:grid-cols-2">
                {videos.map((v) => <VideoCard key={v.id} video={v} to={v.attachedPlayerIds[0] ? `/p/${v.attachedPlayerIds[0]}` : undefined} meta={<span className="num">{n(v.views ?? 0)} {t('مشاهدة', 'views')}</span>} />)}
              </div>
            </StageSection>
          )}
        </div>

        <aside className="min-w-0 space-y-6" aria-label={t('المصداقية والمرافق', 'Credibility & facilities')}>
          <StageSection id="cred-h" kicker={t('المصداقية', 'Credibility')} title={academy.verified ? t('أكاديمية موثّقة', 'Verified academy') : t('التحقق قيد المراجعة', 'Verification in review')}>
            <MeaningStat
              icon={academy.verified ? BadgeCheck : ShieldCheck}
              tone={academy.verified ? 'emerald' : 'warn'}
              label={t('حالة التحقق', 'Verification')}
              value={academy.verified ? t('مكتمل', 'Complete') : t('قيد المراجعة', 'In review')}
              meaning={academy.verified ? t('راجعت موهبينو الترخيص والطاقم وسياسة حماية القاصرين.', 'MOHIBINO reviewed licensing, staff and the child-safeguarding policy.') : t('لن تظهر ملفات لاعبيها للكشّافين قبل اكتمال التحقق.', 'Its players stay hidden from scouts until verification completes.')}
            />
            {academy.honours.length > 0 && (
              <ul className="mt-3 space-y-2">
                {academy.honours.map((h) => <li key={h.en} className="flex items-start gap-2 text-[13.5px]"><Trophy className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden /> {tl(h)}</li>)}
              </ul>
            )}
          </StageSection>

          <StageSection id="br-h" kicker={t('المرافق', 'Facilities')} title={t('الفروع والمرافق', 'Branches & facilities')}>
            <ul className="divide-y divide-line">
              {branches.map((b) => (
                <li key={b.id} className="py-3 first:pt-0">
                  <p className="font-extrabold">{tl(b.name)} <span className="text-[13px] font-semibold text-ink-2">· {tl(b.district)}</span></p>
                  <p className="mt-1 flex items-center gap-1 text-[12.5px] text-ink-2"><Clock className="size-3.5" aria-hidden /> {tl(b.schedule)}</p>
                  <div className="mt-2 flex flex-wrap gap-1">{b.facilities.map((f) => <Badge key={f.en}>{tl(f)}</Badge>)}</div>
                </li>
              ))}
              {branches.length === 0 && <li className="text-[13px] text-ink-2">{t('لم تُضف فروع بعد — تظهر هنا مع مواعيد التدريب.', 'No branches yet — they appear here with training times.')}</li>}
            </ul>
          </StageSection>

          {tournaments.length > 0 && (
            <StageSection id="tr-h" kicker={t('المنافسات', 'Competitions')} title={t('البطولات', 'Tournaments')}>
              <ul className="space-y-2">
                {tournaments.map((tr) => (
                  <li key={tr.id}>
                    <Link to={`/t/${tr.id}`} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 p-3 hover:border-line-strong">
                      <span className="min-w-0 truncate text-[14px] font-bold">{tl(tr.name)}</span>
                      <span className="flex shrink-0 items-center gap-1 text-[12px] text-ink-2">{d(tr.start)} <ArrowRight className="size-3.5 rtl:-scale-x-100" aria-hidden /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </StageSection>
          )}

          <StageSection id="contact-h" kicker={t('التواصل الآمن', 'Safe contact')} title={t('التواصل بشأن اللاعبين', 'Contact about players')} meaning={t('لا تُشارك بيانات القاصرين أبدًا.', 'Minors’ details are never shared.')}>
            <ol className="space-y-2 text-[13px]">
              {[t('الكشّاف الموثّق يرسل طلبًا عبر المنصة', 'A verified scout sends a request through the platform'), t('الأكاديمية تراجع الطلب وتحيله أو تعتذر', 'The academy reviews, then forwards or declines'), t('ولي الأمر يقرّر — وكل خطوة مسجّلة', 'The guardian decides — and every step is logged')].map((s, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-emerald-soft text-[11px] font-black text-emerald-ink num">{i + 1}</span>
                  <span className="text-ink-2">{s}</span>
                </li>
              ))}
            </ol>
          </StageSection>
        </aside>
      </div>
    </div>
  )
}
