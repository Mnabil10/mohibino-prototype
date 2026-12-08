import { sel } from './store'
import type { AppState } from './types'

/**
 * Everything MOHIBINO holds about one child, as a portable file for the family: the profile belongs to the player and
 * their family, not the academy. Other children are never named — shared clips list only this child.
 * Drill videos are private and listed by file name only.
 */
export function childDataExport(s: AppState, playerId: string, exportedAt = new Date().toISOString()) {
  const p = s.players.find((x) => x.id === playerId)
  if (!p) return null
  const team = s.teams.find((t) => t.id === p.teamId)
  const academy = s.academies.find((a) => a.id === p.academyId)
  const videoOf = (id: string) => s.videos.find((v) => v.id === id)
  return {
    format: 'mohibino.child-export.v1',
    exportedAt,
    owner: 'The player and their family',
    player: {
      id: p.id, name: p.name, age: p.age, birthYear: p.birthYear, position: p.position, foot: p.foot, city: p.city,
      academy: academy?.name, team: team?.name, status: p.status, visibility: p.visibility, joinedAt: p.joinedAt,
    },
    consent: p.consent,
    attributes: p.attributes,
    development: p.development,
    achievements: p.achievements,
    coachNotes: s.coachNotes.filter((n) => n.playerId === playerId).map(({ playerId: _omit, ...n }) => n),
    drills: sel.drillsOf(s, playerId).map((a) => ({
      drill: sel.drill(s, a.drillId)?.title, assignedBy: a.assignedBy, assignedAt: a.assignedAt, dueOn: a.dueOn, reason: a.reason,
      status: a.status, video: a.submission ? { fileName: a.submission.fileName, at: a.submission.at } : null, review: a.review ?? null,
    })),
    familyReel: sel.familyReel(s, playerId).map((c) => ({ label: c.label, kind: c.kind, start: c.start, end: c.end, match: videoOf(c.videoId)?.title, date: videoOf(c.videoId)?.date })),
    familyReports: sel.reportsOf(s, playerId).map(({ playerId: _omit, ...r }) => r),
    auditTrail: s.audit.filter((e) => e.target.en === p.name.en).map((e) => ({ at: e.at, action: e.action, actor: e.actor, category: e.category })),
  }
}

/** Starts a browser download of the export (no upload — the file is built on the device). */
export function downloadChildData(s: AppState, playerId: string, today: string): boolean {
  const data = childDataExport(s, playerId)
  if (!data || typeof URL.createObjectURL !== 'function') return false
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `mohibino-${playerId}-${today}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
  return true
}
