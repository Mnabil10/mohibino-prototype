import { l } from './i18n'
import type { DrillAiCheck } from './types'

/**
 * Simulated AI read of a home-drill video (prototype only — no model runs). Deterministic per assignment so demos repeat.
 * Phone footage is hard to read, so confidence is often modest; below LOW_CONFIDENCE the coach is told to judge alone.
 * The suggestion is shown to the coach only and never replaces the coach's own stars.
 */
export const LOW_CONFIDENCE = 0.6

export function aiDrillCheck(assignmentId: string): DrillAiCheck {
  let h = 2166136261
  for (const ch of assignmentId) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  const r = (k: number) => ((h >>> k) & 0xff) / 255
  const reps = 12 + Math.round(r(0) * 28)
  const suggestedStars = 2 + Math.round(r(8) * 3)
  const confidence = Math.round((0.45 + r(16) * 0.47) * 100) / 100
  const note = confidence < LOW_CONFIDENCE
    ? l('الإضاءة أو زاوية التصوير صعّبت القراءة — قيّم بنفسك.', 'Lighting or camera angle made it hard to read — judge it yourself.')
    : l(`عدّ ${reps} تكرارًا بإيقاع ثابت.`, `Counted ${reps} reps at a steady rhythm.`)
  return { reps, suggestedStars, confidence, note }
}
