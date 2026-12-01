import { useI18n } from '../../lib/i18n'
import type { Fixture, Player, Tournament } from '../../lib/types'
import type { MatchdayItem } from '../../lib/experience'
import { Badge, Select, type Tone } from '../../components/ui/primitives'

export function TournamentStatusBadge({ status }: { status: Tournament['status'] }) {
  const { t } = useI18n()
  const map: Record<Tournament['status'], [Tone, string]> = {
    draft: ['neutral', t('مسودة', 'Draft')],
    registration: ['info', t('التسجيل مفتوح', 'Registration open')],
    live: ['ok', t('جارية الآن', 'Live')],
    completed: ['navy', t('منتهية', 'Completed')],
  }
  return <Badge tone={map[status][0]} dot>{map[status][1]}</Badge>
}

export function useTeamName(tr?: Tournament) {
  const { tl, t } = useI18n()
  return (id: string) => tl(tr?.teams.find((x) => x.id === id)?.name) || t('فريق', 'Team')
}

export function TournamentPicker({ tournaments, value, onChange }: { tournaments: Tournament[]; value: string; onChange: (id: string) => void }) {
  const { t, tl } = useI18n()
  return (
    <div className="w-full sm:w-80">
      <Select aria-label={t('اختر البطولة', 'Choose tournament')} value={value} onChange={(e) => onChange(e.target.value)} options={tournaments.map((x) => ({ value: x.id, label: tl(x.name) }))} />
    </div>
  )
}

export type Standing = { id: string; p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number }

export function computeStandings(tr: Tournament, group?: string): Standing[] {
  const teams = tr.teams.filter((x) => !group || x.group === group)
  const ids = new Set(teams.map((x) => x.id))
  const rows: Record<string, Standing> = Object.fromEntries(teams.map((x) => [x.id, { id: x.id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }]))
  tr.fixtures.forEach((f: Fixture) => {
    if (!f.score || !ids.has(f.home) || !ids.has(f.away)) return
    const [h, a] = f.score
    const H = rows[f.home]
    const A = rows[f.away]
    H.p++; A.p++
    H.gf += h; H.ga += a; A.gf += a; A.ga += h
    if (h > a) { H.w++; A.l++; H.pts += 3 } else if (h < a) { A.w++; H.l++; A.pts += 3 } else { H.d++; A.d++; H.pts++; A.pts++ }
  })
  return Object.values(rows).sort((x, y) => y.pts - x.pts || y.gf - y.ga - (x.gf - x.ga) || y.gf - x.gf)
}

/* ---------------- Phase 5 additions (matchday) ---------------- */

/** Tournament fixtures as Matchday Timeline items (upcoming first). */
export function fixturesAsMatchday(tr: Tournament, onlyUpcoming = true): MatchdayItem[] {
  const name = (id: string) => tr.teams.find((x) => x.id === id)?.name ?? { ar: 'فريق', en: 'Team' }
  return [...tr.fixtures]
    .filter((f) => !onlyUpcoming || !f.score)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .map((f) => ({
      id: f.id,
      date: f.date,
      time: f.time,
      kind: 'match' as const,
      title: { ar: `${name(f.home).ar} ضد ${name(f.away).ar}`, en: `${name(f.home).en} vs ${name(f.away).en}` },
      place: f.venue,
      focus: f.round,
      to: '/tournament/fixtures',
    }))
}

/** Featured-talent eligibility: guardian consent for the profile and for publishing. */
export const canFeature = (p: Player) => p.status === 'active' && p.consent.profile && p.consent.publishing

export const TOURNAMENT_CAPACITY = 8
