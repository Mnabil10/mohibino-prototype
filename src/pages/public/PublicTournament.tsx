import { useState, type CSSProperties } from 'react'
import { useParams } from 'react-router'
import { CalendarDays, Clock, Crown, Handshake, Lock, MapPin, Trophy, Users } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import type { Fixture, Tournament } from '../../lib/types'
import { Badge, Button, LinkButton, TabPanel, Tabs, cn, type Tone } from '../../components/ui/primitives'
import { EmptyState, Skeleton } from '../../components/ui/feedback'
import { Breadcrumbs } from '../../components/layout/shell'
import { useSwitchRole } from '../../components/layout/prototype'
import { SigFrame, SpotlightHero, StageSection, useSigStatus } from '../../components/signature/core'
import { TalentTeaserCard } from './Discover'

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

/** Broadcast-style scoreboard for one fixture. */
function Scoreboard({ tr, f, big }: { tr: Tournament; f: Fixture; big?: boolean }) {
  const { t, tl, d } = useI18n()
  const team = (id: string) => tr.teams.find((x) => x.id === id)
  return (
    <div className={cn('rounded-2xl border border-line bg-surface', big ? 'p-5' : 'p-4')}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-2">
        <span className="font-extrabold text-ink">{tl(f.round)}</span>
        <span className="flex items-center gap-1"><CalendarDays className="size-3.5" aria-hidden /> {d(f.date)} <Clock className="ms-2 size-3.5" aria-hidden /> <bdi dir="ltr" className="num">{f.time}</bdi></span>
      </div>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <span className={cn('truncate text-end font-extrabold', big ? 'text-[17px]' : 'text-[14.5px]')}>{tl(team(f.home)?.name)}</span>
        <span
          className={cn('rounded-xl px-3 py-1.5 font-black num', big ? 'text-[22px]' : 'text-[16px]', f.score ? 'bg-navy text-white' : 'border border-line bg-surface-2 text-ink-2')}
          aria-label={f.score ? t(`النتيجة ${f.score[0]} مقابل ${f.score[1]}`, `Score ${f.score[0]} to ${f.score[1]}`) : t('لم تُلعب بعد', 'Not played yet')}
        >
          <bdi dir="ltr">{f.score ? `${f.score[0]} – ${f.score[1]}` : 'vs'}</bdi>
        </span>
        <span className={cn('truncate font-extrabold', big ? 'text-[17px]' : 'text-[14.5px]')}>{tl(team(f.away)?.name)}</span>
      </div>
      <p className="mt-2 flex items-center justify-center gap-1 text-center text-[12px] text-ink-3"><MapPin className="size-3" aria-hidden />{tl(f.venue)}</p>
    </div>
  )
}

export default function PublicTournament() {
  const { tournamentId } = useParams()
  const { state } = useStore()
  const { t, tl, d, n } = useI18n()
  const switchRole = useSwitchRole()
  const status = useSigStatus()
  const [tab, setTab] = useState<'schedule' | 'teams' | 'standings'>('schedule')
  const tr = state.tournaments.find((x) => x.id === tournamentId)

  if (!tr) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="sr-only">{t('بطولة غير موجودة', 'Tournament not found')}</h1>
        <div className="panel"><EmptyState icon={Trophy} title={t('البطولة غير موجودة', 'Tournament not found')} body={t('قد يكون الرابط قديمًا. تصفّح البطولة الحالية بدلًا منه.', 'The link may be outdated. Browse the current cup instead.')} action={<LinkButton to="/t/tr-cup">{t('عرض كأس موهبينو', 'View MOHIBINO Youth Cup')}</LinkButton>} /></div>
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
  const played = tr.fixtures.filter((f) => f.score)
  const next = tr.fixtures.find((f) => !f.score)
  const latest = played[played.length - 1]
  const final = tr.fixtures.find((f) => f.round.en === 'Final' && f.score)
  const champion = final?.score ? team(final.score[0] >= final.score[1] ? final.home : final.away) : undefined
  // Public page: featured talent shows only guardian-consented public profiles, as teasers.
  const publicIds = new Set(sel.publicPlayers(state).map((p) => p.id))
  const featuredAll = tr.featuredPlayerIds.map((id) => sel.player(state, id)).filter((p): p is NonNullable<typeof p> => !!p)
  const featured = featuredAll.filter((p) => publicIds.has(p.id))
  const hiddenFeatured = featuredAll.length - featured.length
  const formatLabel = tr.format === 'groups_knockout' ? t('مجموعات ثم خروج المغلوب', 'Groups + knockout') : tr.format === 'league' ? t('دوري', 'League') : t('خروج المغلوب', 'Knockout')

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: t('الرئيسية', 'Home'), to: '/' }, { label: t('البطولات', 'Tournaments') }, { label: tl(tr.name) }]} />

      <SpotlightHero
        status={status}
        identity={
          <span className="grid size-24 place-items-center rounded-[28%] border border-white/20 text-gold shadow-[var(--shadow-pop)]" style={{ background: `linear-gradient(150deg, hsl(${tr.hue} 55% 34%), var(--color-navy))` }} aria-hidden>
            <Trophy className="size-11" />
          </span>
        }
        eyebrow={<span className="inline-flex flex-wrap items-center gap-2"><Badge tone={statusMap[tr.status][0]} dot>{statusMap[tr.status][1]}</Badge> <bdi dir="ltr">{tr.ageGroup}</bdi> · {formatLabel}</span>}
        title={tl(tr.name)}
        subtitle={tl(tr.about)}
        stats={[
          { label: t('المواعيد', 'Dates'), value: <span className="text-[16px]">{d(tr.start)}</span>, hint: t(`حتى ${d(tr.end)}`, `until ${d(tr.end)}`) },
          { label: t('الفرق', 'Teams'), value: n(tr.teams.length), hint: t(`${n(groups.length)} مجموعات`, `${groups.length} groups`) },
          { label: t('المباريات', 'Matches'), value: <>{n(played.length)}<span className="text-[13px] text-white/60"> / {n(tr.fixtures.length)}</span></>, hint: t('لُعبت من إجمالي الجدول', 'played of the full schedule') },
          champion
            ? { label: t('البطل', 'Champion'), value: <span className="text-[16px]">{tl(champion.name)}</span>, hint: t('فاز بالنهائي', 'won the final') }
            : { label: t('الملعب', 'Venue'), value: <span className="text-[16px]">{tl(tr.city)}</span>, hint: tl(tr.venue) },
        ]}
        actions={
          tr.status === 'registration' ? (
            <>
              <Button onClick={() => switchRole('organizer', '/tournament/fixtures')}>{t('سجّل فريقك', 'Register your team')}</Button>
              <span className="self-center text-[12.5px] text-white/60">{t('التسجيل يتم عبر المنظم — تسجيل دخول محاكى', 'Registration via the organizer — simulated sign-in')}</span>
            </>
          ) : undefined
        }
      />

      {(next || latest) && (
        <section aria-labelledby="matchday-h" className="grid gap-4 md:grid-cols-2">
          <h2 id="matchday-h" className="sr-only">{t('يوم المباراة', 'Matchday')}</h2>
          {next && (
            <div>
              <p className="mb-2 text-[12px] font-extrabold uppercase tracking-[0.14em] text-emerald-ink">{t('المباراة القادمة', 'Next match')}</p>
              <Scoreboard tr={tr} f={next} big />
            </div>
          )}
          {latest && (
            <div>
              <p className="mb-2 text-[12px] font-extrabold uppercase tracking-[0.14em] text-gold-ink">{final ? t('النهائي', 'The final') : t('آخر نتيجة', 'Latest result')}</p>
              <Scoreboard tr={tr} f={final ?? latest} big />
            </div>
          )}
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <Tabs idBase="tournament" label={t('أقسام البطولة', 'Tournament sections')} value={tab} onChange={setTab} tabs={[{ id: 'schedule', label: t('الجدول', 'Schedule'), count: tr.fixtures.length }, { id: 'teams', label: t('الفرق', 'Teams'), count: tr.teams.length }, { id: 'standings', label: t('الترتيب', 'Standings') }]} />
          <TabPanel idBase="tournament" tabId={tab} className="mt-5">
            <SigFrame status={status} skeleton={<div className="space-y-3"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div>} empty={{ icon: CalendarDays, title: t('الجدول لم يُعلن بعد', 'Schedule not announced yet'), body: t('ينشر المنظم المباريات بعد اكتمال التسجيل.', 'The organizer publishes fixtures once registration closes.') }}>
              {tab === 'schedule' && (
                <ul className="space-y-3 stagger">
                  {tr.fixtures.map((f, i) => <li key={f.id} style={{ '--i': Math.min(i, 8) } as CSSProperties}><Scoreboard tr={tr} f={f} /></li>)}
                </ul>
              )}
              {tab === 'teams' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {groups.map((g) => (
                    <StageSection key={g} id={`grp-${g}`} title={`${t('المجموعة', 'Group')} ${g}`}>
                      <ul className="divide-y divide-line">
                        {tr.teams.filter((x) => x.group === g).map((x) => (
                          <li key={x.id} className="flex items-center justify-between gap-2 py-2.5 text-[14px] first:pt-0">
                            <span className="min-w-0 truncate font-bold">{tl(x.name)}</span>
                            {x.academyId && <LinkButton to={`/a/${x.academyId}`} size="sm" variant="ghost">{t('الأكاديمية', 'Academy')}</LinkButton>}
                          </li>
                        ))}
                      </ul>
                    </StageSection>
                  ))}
                </div>
              )}
              {tab === 'standings' && (
                <div className="space-y-4">
                  {groups.map((g) => (
                    <section key={g} className="panel overflow-hidden" aria-labelledby={`st-${g}`}>
                      <header className="px-5 pb-3 pt-5">
                        <h3 id={`st-${g}`} className="text-[16px] font-extrabold">{t('المجموعة', 'Group')} {g}</h3>
                        <p className="text-[12.5px] text-ink-2">{tr.fixtures.some((f) => f.score) ? t('الأول والثاني يتأهلان — ٣ نقاط للفوز.', 'Top two advance — 3 points per win.') : t('لم تبدأ المباريات بعد — الترتيب يتحدث بعد أول نتيجة.', 'No matches yet — standings update after the first result.')}</p>
                      </header>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[420px] text-[14px]">
                          <caption className="sr-only">{t('جدول الترتيب', 'Standings table')}</caption>
                          <thead>
                            <tr className="border-y border-line bg-surface-2 text-[12px] text-ink-2">
                              <th scope="col" className="px-4 py-2 text-start">{t('الفريق', 'Team')}</th>
                              {[t('لعب', 'P'), t('ف', 'W'), t('ت', 'D'), t('خ', 'L'), t('+/-', 'GD'), t('نقاط', 'Pts')].map((h) => <th key={h} scope="col" className="px-2 py-2 text-center">{h}</th>)}
                            </tr>
                          </thead>
                          <tbody>
                            {standings(tr, g).map((r, i) => (
                              <tr key={r.id} className={cn('border-b border-line/70 last:border-0', i < 2 && tr.fixtures.some((f) => f.score) && 'bg-emerald-soft')}>
                                <th scope="row" className="px-4 py-2.5 text-start font-bold"><span className="me-2 text-ink-2 num">{n(i + 1)}</span>{tl(team(r.id)?.name)}</th>
                                {[r.p, r.w, r.d, r.l, r.gf - r.ga, r.pts].map((v, j) => <td key={j} className={cn('px-2 py-2.5 text-center num', j === 5 && 'font-extrabold')}><bdi dir="ltr">{v}</bdi></td>)}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </SigFrame>
          </TabPanel>
        </div>

        <aside className="min-w-0 space-y-6" aria-label={t('المواهب والشركاء', 'Talent & partners')}>
          <StageSection id="tr-feat" kicker={t('على المسرح', 'On stage')} title={t('مواهب مميزة', 'Featured talent')} meaning={t('تُبرز فقط بموافقة الأسرة على التغطية الإعلامية.', 'Featured only with family consent to media coverage.')}>
            <SigFrame status={status} skeleton={<Skeleton className="h-48" />} empty={{ icon: Users, title: t('لا مواهب مميزة بعد', 'No featured talent yet'), body: t('يختار المنظم المواهب بعد أولى المباريات.', 'The organizer features talent after the first matches.') }}>
              {featured.length === 0 ? (
                <p className="text-[13px] text-ink-2">{t('يختار المنظم المواهب المميزة بعد أولى المباريات وبموافقة الأسر.', 'The organizer features talent after the first matches, with family consent.')}</p>
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {featured.map((p, i) => <li key={p.id}><TalentTeaserCard player={p} index={i} compact /></li>)}
                </ul>
              )}
              {hiddenFeatured > 0 && (
                <p className="mt-3 flex items-start gap-1.5 text-[12px] text-ink-3"><Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />{t(`${n(hiddenFeatured)} موهبة مميزة أخرى ملفاتها للكشّافين الموثّقين فقط.`, `${hiddenFeatured} more featured players have scouts-only profiles.`)}</p>
              )}
            </SigFrame>
          </StageSection>

          {champion && (
            <StageSection id="champ-h" kicker={t('التتويج', 'Trophy')} title={t('بطل البطولة', 'Tournament champion')}>
              <p className="flex items-center gap-3 text-[16px] font-extrabold"><Crown className="size-6 text-gold" aria-hidden />{tl(champion.name)}</p>
            </StageSection>
          )}

          {tr.sponsors.length > 0 && (
            <StageSection id="sp-h" kicker={t('الشركاء', 'Partners')} title={t('شركاء البطولة', 'Tournament partners')}>
              <ul className="grid grid-cols-2 gap-2">
                {tr.sponsors.map((s) => <li key={s.en} className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-line p-3 text-center text-[13px] font-bold text-ink-2"><Handshake className="size-4" aria-hidden />{tl(s)}</li>)}
              </ul>
            </StageSection>
          )}
        </aside>
      </div>
    </div>
  )
}
