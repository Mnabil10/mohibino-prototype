import { useState } from 'react'
import { useParams } from 'react-router'
import { CalendarDays, Clock, Handshake, MapPin, Trophy, Users } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import type { Tournament } from '../../lib/types'
import { Badge, Button, Card, CardHeader, LinkButton, Tabs, cn, type Tone } from '../../components/ui/primitives'
import { EmptyState, ScreenState } from '../../components/ui/feedback'
import { PlayerCard } from '../../components/ui/domain'
import { Breadcrumbs } from '../../components/layout/shell'
import { useSwitchRole } from '../../components/layout/prototype'

type Row = { id: string; p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number }

function standings(tr: Tournament, group: string): Row[] {
  const rows = new Map<string, Row>()
  tr.teams.filter((x) => x.group === group).forEach((x) => rows.set(x.id, { id: x.id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }))
  for (const f of tr.fixtures) {
    const h = rows.get(f.home)
    const a = rows.get(f.away)
    if (!f.score || !h || !a) continue
    const [hs, as] = f.score
    h.p++; a.p++
    h.gf += hs; h.ga += as; a.gf += as; a.ga += hs
    if (hs > as) { h.w++; a.l++; h.pts += 3 } else if (hs < as) { a.w++; h.l++; a.pts += 3 } else { h.d++; a.d++; h.pts++; a.pts++ }
  }
  return [...rows.values()].sort((x, y) => y.pts - x.pts || y.gf - y.ga - (x.gf - x.ga))
}

export default function PublicTournament() {
  const { tournamentId } = useParams()
  const { state } = useStore()
  const { t, tl, d, n } = useI18n()
  const switchRole = useSwitchRole()
  const [tab, setTab] = useState<'schedule' | 'teams' | 'standings'>('schedule')
  const tr = state.tournaments.find((x) => x.id === tournamentId)

  if (!tr) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="sr-only">{t('بطولة غير موجودة', 'Tournament not found')}</h1>
        <Card as="div"><EmptyState icon={Trophy} title={t('البطولة غير موجودة', 'Tournament not found')} action={<LinkButton to="/t/tr-cup">{t('عرض كأس موهبينو', 'View MOHIBINO Youth Cup')}</LinkButton>} /></Card>
      </div>
    )
  }

  const statusMap: Record<Tournament['status'], [Tone, string]> = {
    draft: ['neutral', t('مسودة', 'Draft')],
    registration: ['gold', t('التسجيل مفتوح', 'Registration open')],
    live: ['err', t('مباشر الآن', 'Live now')],
    completed: ['ok', t('منتهية', 'Completed')],
  }
  const team = (id: string) => tr.teams.find((x) => x.id === id)
  const groups = Array.from(new Set(tr.teams.map((x) => x.group))).sort()
  const featured = tr.featuredPlayerIds.map((id) => sel.player(state, id)).filter((p): p is NonNullable<typeof p> => !!p)
  const formatLabel = tr.format === 'groups_knockout' ? t('مجموعات ثم خروج المغلوب', 'Groups + knockout') : tr.format === 'league' ? t('دوري', 'League') : t('خروج المغلوب', 'Knockout')

  return (
    <>
      <section className="text-white" style={{ background: `linear-gradient(135deg, hsl(${tr.hue} 55% 20%), #061A3A 65%)` }}>
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="[&_a]:text-white/70 [&_span]:text-white/90">
            <Breadcrumbs items={[{ label: t('الرئيسية', 'Home'), to: '/' }, { label: t('البطولات', 'Tournaments') }, { label: tl(tr.name) }]} />
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Badge tone={statusMap[tr.status][0]} dot>{statusMap[tr.status][1]}</Badge>
            <Badge tone="navy" className="border border-white/20">{tr.ageGroup}</Badge>
            <Badge tone="navy" className="border border-white/20">{formatLabel}</Badge>
          </div>
          <h1 className="mt-3 text-[30px] font-extrabold leading-tight sm:text-[40px]">{tl(tr.name)}</h1>
          <p className="mt-3 max-w-2xl text-white/75">{tl(tr.about)}</p>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-white/80">
            <span className="flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden /> {d(tr.start)} – {d(tr.end)}</span>
            <span className="flex items-center gap-1.5"><MapPin className="size-4" aria-hidden /> {tl(tr.venue)}، {tl(tr.city)}</span>
            <span className="flex items-center gap-1.5"><Users className="size-4" aria-hidden /> <span className="num">{n(tr.teams.length)}</span> {t('فرق', 'teams')}</span>
          </div>
          {tr.status === 'registration' && (
            <div className="mt-7 flex flex-wrap gap-3">
              <Button onClick={() => switchRole('organizer', '/tournament/fixtures')}>{t('سجّل فريقك', 'Register your team')}</Button>
              <span className="self-center text-[13px] text-white/60">{t('التسجيل يتم عبر المنظم — تسجيل دخول محاكى', 'Registration via the organizer — simulated sign-in')}</span>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <ScreenState>
          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <div>
              <Tabs label={t('أقسام البطولة', 'Tournament sections')} value={tab} onChange={setTab} tabs={[{ id: 'schedule', label: t('الجدول', 'Schedule'), count: tr.fixtures.length }, { id: 'teams', label: t('الفرق', 'Teams'), count: tr.teams.length }, { id: 'standings', label: t('الترتيب', 'Standings') }]} />
              <div className="mt-5">
                {tab === 'schedule' && (
                  <ul className="space-y-3">
                    {tr.fixtures.map((f) => (
                      <Card as="li" key={f.id} className="p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-ink-2">
                          <span className="font-bold text-ink">{tl(f.round)}</span>
                          <span className="flex items-center gap-1"><CalendarDays className="size-3.5" aria-hidden /> {d(f.date)} <Clock className="ms-2 size-3.5" aria-hidden /> <span className="num" dir="ltr">{f.time}</span></span>
                        </div>
                        <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                          <span className="truncate text-[15px] font-extrabold text-end">{tl(team(f.home)?.name)}</span>
                          <span className={cn('rounded-xl px-3 py-1.5 text-[16px] font-extrabold num', f.score ? 'bg-navy text-white' : 'bg-canvas text-ink-2')} dir="ltr">
                            {f.score ? `${f.score[0]} – ${f.score[1]}` : 'vs'}
                          </span>
                          <span className="truncate text-[15px] font-extrabold">{tl(team(f.away)?.name)}</span>
                        </div>
                        <p className="mt-2 text-center text-[12px] text-ink-2">{tl(f.venue)}</p>
                      </Card>
                    ))}
                  </ul>
                )}
                {tab === 'teams' && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {groups.map((g) => (
                      <Card key={g}>
                        <CardHeader title={`${t('المجموعة', 'Group')} ${g}`} />
                        <ul className="divide-y divide-line px-5 pb-3">
                          {tr.teams.filter((x) => x.group === g).map((x) => (
                            <li key={x.id} className="flex items-center justify-between py-2.5 text-[14px]">
                              <span className="font-bold">{tl(x.name)}</span>
                              {x.academyId && <LinkButton to={`/a/${x.academyId}`} size="sm" variant="ghost">{t('الأكاديمية', 'Academy')}</LinkButton>}
                            </li>
                          ))}
                        </ul>
                      </Card>
                    ))}
                  </div>
                )}
                {tab === 'standings' && (
                  <div className="space-y-4">
                    {groups.map((g) => (
                      <Card key={g} className="overflow-hidden">
                        <CardHeader title={`${t('المجموعة', 'Group')} ${g}`} subtitle={tr.fixtures.some((f) => f.score) ? undefined : t('لم تبدأ المباريات بعد', 'No matches played yet')} />
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[420px] text-[14px]">
                            <caption className="sr-only">{t('جدول الترتيب', 'Standings table')}</caption>
                            <thead>
                              <tr className="border-y border-line bg-canvas text-[12px] text-ink-2">
                                <th scope="col" className="px-4 py-2 text-start">{t('الفريق', 'Team')}</th>
                                {[t('لعب', 'P'), t('ف', 'W'), t('ت', 'D'), t('خ', 'L'), t('+/-', 'GD'), t('نقاط', 'Pts')].map((h) => <th key={h} scope="col" className="px-2 py-2 text-center">{h}</th>)}
                              </tr>
                            </thead>
                            <tbody>
                              {standings(tr, g).map((r, i) => (
                                <tr key={r.id} className="border-b border-line/70 last:border-0">
                                  <th scope="row" className="px-4 py-2.5 text-start font-bold"><span className="me-2 text-ink-2 num">{i + 1}</span>{tl(team(r.id)?.name)}</th>
                                  {[r.p, r.w, r.d, r.l, r.gf - r.ga, r.pts].map((v, j) => <td key={j} className={cn('px-2 py-2.5 text-center num', j === 5 && 'font-extrabold')}>{v}</td>)}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-6">
              <section aria-labelledby="tr-feat">
                <h2 id="tr-feat" className="mb-4 text-[18px] font-extrabold">{t('مواهب مميزة', 'Featured talent')}</h2>
                {featured.length === 0 ? (
                  <Card as="div"><EmptyState compact title={t('لا توجد مواهب مميزة بعد', 'No featured talent yet')} /></Card>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                    {featured.map((p) => <PlayerCard key={p.id} player={p} academy={sel.academy(state, p.academyId)} to={`/p/${p.id}`} compact />)}
                  </div>
                )}
              </section>
              {tr.sponsors.length > 0 && (
                <Card>
                  <CardHeader icon={Handshake} title={t('الشركاء', 'Partners')} />
                  <ul className="grid grid-cols-2 gap-2 px-5 pb-5">
                    {tr.sponsors.map((s) => <li key={s.en} className="rounded-xl border border-dashed border-line p-3 text-center text-[13px] font-bold text-ink-2">{tl(s)}</li>)}
                  </ul>
                </Card>
              )}
            </div>
          </div>
        </ScreenState>
      </div>
    </>
  )
}
