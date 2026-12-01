import { Link } from 'react-router'
import { ArrowRight, CalendarRange, ExternalLink, Film, Plus, ShieldCheck, Star, Trophy, Users } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { LinkButton } from '../../components/ui/primitives'
import { Skeleton } from '../../components/ui/feedback'
import { MatchdayTimeline, MeaningStat, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { TOURNAMENT_CAPACITY, TournamentStatusBadge, canFeature, fixturesAsMatchday } from './_shared'

/** Matchday control — the organizer's command centre. */
export default function TournamentDashboard() {
  const { state } = useStore()
  const { t, tl, d, n } = useI18n()
  const status = useSigStatus()
  const trs = state.tournaments
  const active = trs.find((x) => x.status === 'live') ?? trs.find((x) => x.status === 'registration') ?? trs[0]
  const upcoming = active ? fixturesAsMatchday(active) : []
  const played = active ? active.fixtures.filter((f) => f.score).length : 0
  const slots = active ? Math.max(0, TOURNAMENT_CAPACITY - active.teams.length) : 0
  const academyIds = new Set(active?.teams.map((x) => x.academyId).filter(Boolean))
  const eligible = state.players.filter((p) => academyIds.has(p.academyId) && canFeature(p)).length
  const featured = active?.featuredPlayerIds.length ?? 0
  const empty = { icon: Trophy, title: t('أطلق أول بطولة', 'Launch your first tournament'), body: t('خمس خطوات: الأساسيات، النظام، الفرق، الإعلام والموافقات، ثم المراجعة — ويُولَّد الجدول تلقائيًا.', 'Five steps: basics, format, teams, media & consent, review — fixtures are generated automatically.'), action: <LinkButton to="/tournament/setup" icon={Plus}>{t('إنشاء بطولة', 'Create tournament')}</LinkButton> }

  if (!active) {
    return (
      <StageGate requiredRoles={['organizer']}>
        <h1 className="sr-only">{t('غرفة يوم المباراة', 'Matchday control')}</h1>
        <SigFrame status="empty" empty={empty}><span /></SigFrame>
      </StageGate>
    )
  }

  return (
    <StageGate requiredRoles={['organizer']}>
      <div className="space-y-6">
        <SpotlightHero
          status={status}
          eyebrow={<span className="inline-flex flex-wrap items-center gap-2">{t('غرفة يوم المباراة', 'Matchday control')} · {active.ageGroup} <TournamentStatusBadge status={active.status} /></span>}
          title={tl(active.name)}
          subtitle={`${tl(active.city)} · ${tl(active.venue)} · ${d(active.start)} – ${d(active.end)}`}
          objective={
            upcoming[0]
              ? { label: t('المباراة القادمة', 'Next match'), title: `${tl(upcoming[0].title)} · ${d(upcoming[0].date, { day: 'numeric', month: 'short' })} ${upcoming[0].time}`, cta: <LinkButton to="/tournament/fixtures" size="sm" variant="gold" iconEnd={ArrowRight}>{t('إدارة الجدول', 'Manage fixtures')}</LinkButton> }
              : { label: t('الحالة', 'Status'), title: t('لُعبت كل المباريات — انشر الملخصات المعتمدة', 'All matches played — publish approved highlights') }
          }
          stats={[
            { label: t('الفرق', 'Teams'), value: `${n(active.teams.length)}/${n(TOURNAMENT_CAPACITY)}`, hint: slots ? t(`${n(slots)} مقاعد متبقية`, `${n(slots)} slots left`) : t('اكتمل التسجيل', 'Registration full') },
            { label: t('المباريات', 'Matches'), value: `${n(played)}/${n(active.fixtures.length)}`, hint: t('لُعبت من المجدولة', 'played of scheduled') },
            { label: t('المواهب المميزة', 'Featured talent'), value: n(featured), hint: t(`من ${n(eligible)} مؤهلين بالموافقة`, `of ${n(eligible)} eligible with consent`) },
            { label: t('تصوير المباريات', 'Filmed matches'), value: n(played), hint: t('ترسل لاستوديو الأكاديمية', 'sent to the academy studio') },
          ]}
          actions={
            <>
              <LinkButton to="/tournament/media" variant="outline-light" size="sm" icon={Star}>{t('الإعلام والمواهب', 'Media & talent')}</LinkButton>
              <LinkButton to={`/t/${active.id}`} variant="outline-light" size="sm" icon={ExternalLink}>{t('الصفحة العامة', 'Public page')}</LinkButton>
            </>
          }
        />

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            <StageSection id="md-h" kicker={t('جدول المباريات', 'Matchday')} title={t('المباريات القادمة', 'Upcoming fixtures')} meaning={t('كل مباراة تُصوّر وتُرسل للمعالجة؛ لا يُنشر ملخص قاصر دون موافقة ولي الأمر.', 'Every match is filmed and sent for processing; no minor’s highlight is published without guardian consent.')} action={<LinkButton to="/tournament/fixtures" size="sm" variant="secondary" iconEnd={ArrowRight}>{t('الجدول الكامل', 'Full schedule')}</LinkButton>}>
              <MatchdayTimeline status={status} items={upcoming} limit={6} />
            </StageSection>

            <StageSection id="trs-h" kicker={t('بطولاتي', 'My tournaments')} title={t('كل البطولات', 'All tournaments')}>
              <SigFrame status={status} skeleton={<div className="grid gap-3 md:grid-cols-2"><Skeleton className="h-40" /><Skeleton className="h-40" /></div>} empty={empty}>
                <ul className="grid gap-3 md:grid-cols-2">
                  {trs.map((x) => {
                    const pct = Math.min(100, Math.round((x.teams.length / TOURNAMENT_CAPACITY) * 100))
                    return (
                      <li key={x.id} className="overflow-hidden rounded-2xl border border-line bg-surface-2">
                        <div className="flex items-center justify-between gap-2 p-3 text-white" style={{ background: `linear-gradient(135deg, hsl(${x.hue} 65% 28%), var(--color-navy))` }}>
                          <TournamentStatusBadge status={x.status} />
                          <span className="font-en text-[11px] font-extrabold tracking-[0.18em] text-white/70">{x.ageGroup}</span>
                        </div>
                        <div className="p-4">
                          <h3 className="text-[15px] font-extrabold">{tl(x.name)}</h3>
                          <p className="mt-0.5 text-[12px] text-ink-2">{tl(x.city)} · {d(x.start)} – {d(x.end)}</p>
                          <div className="mt-3">
                            <div className="flex justify-between text-[11.5px] font-bold text-ink-2"><span>{t('التسجيل', 'Registration')}</span><span className="num">{n(x.teams.length)}/{n(TOURNAMENT_CAPACITY)}</span></div>
                            <div className="mt-1 h-2 overflow-hidden rounded-full bg-inset" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={t('تقدم التسجيل', 'Registration progress')}>
                              <div className="h-full rounded-full bg-gradient-to-r from-gold to-emerald rtl:bg-gradient-to-l" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-3 text-[12.5px] font-bold">
                            <Link to="/tournament/fixtures" className="text-gold-ink hover:underline">{t('الجدول', 'Fixtures')}</Link>
                            <Link to="/tournament/media" className="text-gold-ink hover:underline">{t('الإعلام', 'Media')}</Link>
                            <Link to={`/t/${x.id}`} className="inline-flex items-center gap-1 text-ink-2 hover:underline">{t('الصفحة العامة', 'Public page')}<ExternalLink className="size-3" aria-hidden /></Link>
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </SigFrame>
            </StageSection>
          </div>

          <aside className="min-w-0 space-y-3" aria-label={t('مؤشرات البطولة', 'Tournament signals')}>
            <MeaningStat icon={Users} tone="gold" label={t('مقاعد التسجيل', 'Registration slots')} value={slots ? n(slots) : t('مكتمل', 'Full')} meaning={slots ? t('ادعُ أكاديميات أخرى قبل إغلاق التسجيل', 'Invite more academies before registration closes') : t('جاهز لنشر الجدول النهائي', 'Ready to publish the final schedule')} />
            <MeaningStat icon={CalendarRange} tone="cyan" label={t('مباريات متبقية', 'Matches remaining')} value={n(active.fixtures.length - played)} meaning={t('أدخل النتائج فور انتهاء كل مباراة لتحديث الترتيب العام', 'Enter results right after each match to update public standings')} />
            <MeaningStat icon={Star} tone="emerald" label={t('مؤهلون للإبراز', 'Eligible to feature')} value={n(eligible)} meaning={t('لاعبون لديهم موافقة ملف ونشر من أولياء أمورهم', 'Players with profile and publishing consent from their guardians')} />
            <MeaningStat icon={Film} tone="sky" label={t('مباريات مصوّرة', 'Matches filmed')} value={n(played)} meaning={t('تمر بالذكاء الاصطناعي ثم مراجعة المدرب قبل أي نشر', 'Go through AI, then coach review, before anything is published')} />
            <p className="flex items-start gap-2 rounded-2xl border border-emerald/30 bg-emerald-soft p-3 text-[12.5px] text-ink-2">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-ink" aria-hidden />
              {t('موافقة ولي الأمر على النشر إلزامية على مستوى المنصة ولا يمكن إيقافها في أي بطولة.', 'Guardian publishing consent is mandatory platform-wide and cannot be switched off for any tournament.')}
            </p>
            <LinkButton to="/tournament/setup" variant="secondary" block icon={Plus}>{t('بطولة جديدة', 'New tournament')}</LinkButton>
          </aside>
        </div>
      </div>
    </StageGate>
  )
}
