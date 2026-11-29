import { Link } from 'react-router'
import { CalendarRange, ExternalLink, Film, Plus, Star, Trophy, Users } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { PageHeader } from '../../components/layout/shell'
import { Card, CardHeader, LinkButton, ProgressBar } from '../../components/ui/primitives'
import { EmptyState, ScreenState } from '../../components/ui/feedback'
import { StatCard } from '../../components/ui/data'
import { TournamentStatusBadge, useTeamName } from './_shared'

const CAPACITY = 8

export default function TournamentDashboard() {
  const { state } = useStore()
  const { t, tl, d, n } = useI18n()
  const trs = state.tournaments
  const active = trs.find((x) => x.status === 'registration' || x.status === 'live') ?? trs[0]
  const teamName = useTeamName(active)
  const teams = trs.reduce((s, x) => s + x.teams.length, 0)
  const matches = trs.reduce((s, x) => s + x.fixtures.length, 0)
  const featured = new Set(trs.flatMap((x) => x.featuredPlayerIds)).size
  const filmed = trs.reduce((s, x) => s + x.fixtures.filter((f) => f.score).length, 0)
  const upcoming = active ? [...active.fixtures].filter((f) => !f.score).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 4) : []
  const emptyNode = <EmptyState icon={Trophy} title={t('لا توجد بطولات بعد', 'No tournaments yet')} body={t('أنشئ أول بطولة وادعُ الأكاديميات للتسجيل.', 'Create your first tournament and invite academies.')} action={<LinkButton to="/tournament/setup" icon={Plus}>{t('إنشاء بطولة', 'Create tournament')}</LinkButton>} />

  return (
    <>
      <PageHeader
        title={t('لوحة البطولات', 'Tournaments')}
        subtitle={t('أدر التسجيل والجداول والتغطية الإعلامية. ملخصات اللاعبين تُنشر فقط بموافقة أولياء الأمور.', 'Manage registration, fixtures and media coverage. Player highlights are only published with guardian consent.')}
        actions={<LinkButton to="/tournament/setup" icon={Plus}>{t('بطولة جديدة', 'New tournament')}</LinkButton>}
      />
      <ScreenState requiredRoles={['organizer']} empty={emptyNode}>
        {trs.length === 0 ? <Card>{emptyNode}</Card> : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard label={t('فرق مسجلة', 'Teams registered')} value={n(teams)} icon={Users} />
              <StatCard label={t('مباريات مجدولة', 'Matches scheduled')} value={n(matches)} icon={CalendarRange} tone="cyan" />
              <StatCard label={t('مواهب مميزة', 'Featured talents')} value={n(featured)} icon={Star} tone="gold" />
              <StatCard label={t('مباريات مصورة', 'Matches filmed')} value={n(filmed)} icon={Film} tone="navy" />
            </div>

            <section className="mt-6" aria-labelledby="trs-h">
              <h2 id="trs-h" className="mb-3 text-[17px] font-extrabold">{t('بطولاتي', 'My tournaments')}</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {trs.map((x) => (
                  <Card key={x.id} as="article" className="overflow-hidden">
                    <div className="h-20 p-4 text-white" style={{ background: `linear-gradient(135deg, hsl(${x.hue} 65% 28%), #061A3A)` }}>
                      <TournamentStatusBadge status={x.status} />
                    </div>
                    <div className="p-5">
                      <h3 className="text-[16px] font-extrabold">{tl(x.name)}</h3>
                      <p className="mt-1 text-[13px] text-ink-2">{tl(x.city)} · {tl(x.venue)} · {x.ageGroup}</p>
                      <p className="text-[13px] text-ink-2">{d(x.start)} – {d(x.end)}</p>
                      <div className="mt-4">
                        <div className="flex justify-between text-[12.5px] font-bold">
                          <span>{t('التسجيل', 'Registration')}</span>
                          <span className="num">{x.teams.length}/{CAPACITY}</span>
                        </div>
                        <ProgressBar value={x.teams.length} max={CAPACITY} className="mt-1.5" label={t('تقدم التسجيل', 'Registration progress')} />
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <LinkButton size="sm" variant="secondary" to="/tournament/fixtures">{t('الجدول', 'Fixtures')}</LinkButton>
                        <LinkButton size="sm" variant="secondary" to="/tournament/media">{t('الإعلام', 'Media')}</LinkButton>
                        <LinkButton size="sm" variant="ghost" iconEnd={ExternalLink} to={`/t/${x.id}`}>{t('الصفحة العامة', 'Public page')}</LinkButton>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </section>

            <div className="mt-6 grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader title={t('المباريات القادمة', 'Upcoming fixtures')} subtitle={tl(active?.name)} icon={CalendarRange} action={<Link to="/tournament/fixtures" className="text-[13px] font-bold text-cyan-ink">{t('إدارة', 'Manage')}</Link>} />
                <ul className="divide-y divide-line px-5 pb-3">
                  {upcoming.map((f) => (
                    <li key={f.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-[14px] font-bold">{teamName(f.home)} <span className="text-ink-2">{t('ضد', 'vs')}</span> {teamName(f.away)}</span>
                      <span className="text-[12.5px] text-ink-2">{tl(f.round)} · {d(f.date, { day: 'numeric', month: 'short' })} · <span className="num">{f.time}</span></span>
                    </li>
                  ))}
                  {!upcoming.length && <li className="py-4 text-[13px] text-ink-2">{t('لا توجد مباريات قادمة', 'No upcoming fixtures')}</li>}
                </ul>
              </Card>
              <Card>
                <CardHeader title={t('روابط سريعة', 'Quick links')} />
                <div className="grid gap-2 px-5 pb-5">
                  <LinkButton to="/tournament/setup" variant="secondary" icon={Plus}>{t('إنشاء بطولة', 'Create tournament')}</LinkButton>
                  <LinkButton to="/tournament/fixtures" variant="secondary" icon={CalendarRange}>{t('الفرق والمباريات', 'Teams & fixtures')}</LinkButton>
                  <LinkButton to="/tournament/media" variant="secondary" icon={Star}>{t('الإعلام والمواهب', 'Media & talent')}</LinkButton>
                  {active && <LinkButton to={`/t/${active.id}`} variant="ghost" icon={ExternalLink}>{t('معاينة الصفحة العامة', 'Preview public page')}</LinkButton>}
                </div>
              </Card>
            </div>
          </>
        )}
      </ScreenState>
    </>
  )
}
