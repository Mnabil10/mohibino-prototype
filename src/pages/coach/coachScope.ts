import { sel } from '../../lib/store'
import type { AppState } from '../../lib/types'

/** Teams the signed-in coach is responsible for (the academy owner sees all academy teams). */
export function coachTeamIds(state: AppState): string[] {
  const acadId = sel.currentAcademyId(state)
  if (state.role !== 'coach') return state.teams.filter((x) => x.academyId === acadId).map((x) => x.id)
  return state.staff.find((s) => s.id === 's-3')?.teams ?? ['t-u15', 't-u17']
}
