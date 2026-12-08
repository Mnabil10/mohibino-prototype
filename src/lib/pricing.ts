import { l, type L } from './i18n'
import type { AcademyPlan, AppState } from './types'

/**
 * One academy plan, priced per active player per month, after a two-month pilot at a nominal price.
 * The figures are placeholders to test in academy interviews — not final prices. AI processing is included and never
 * metered to the customer; minutes are an internal cost watched in the admin console only.
 */
export const PRICING = { perActivePlayer: 120, pilotMonths: 2, pilotPrice: 1000, currency: l('ج.م', 'EGP') }

export const PLAN_INCLUDES: L[] = [
  l('موافقة الأسر بالـOTP وسحب فوري', 'Family consent by OTP, with instant withdrawal'),
  l('تصوير المباريات بالموبايل واقتراح اللقطات بالذكاء الاصطناعي', 'Phone match filming and AI clip suggestions'),
  l('مراجعة المدرب وريل عائلي خاص لكل لاعب', 'Coach review and a private family reel per player'),
  l('تمارين البيت وتقييم المدرب', 'Home drills with coach reviews'),
  l('تقرير شهري لكل أسرة', 'A monthly report for every family'),
  l('مدربون وفرق بلا حد', 'Unlimited coaches and teams'),
]

export const planLabel = (p: AcademyPlan): L => (p === 'pilot' ? l('تجربة شهرين', '2-month pilot') : l('باقة الأكاديمية', 'Academy plan'))

/** Players the academy pays for: active, with the family's profile consent. */
export const activePlayerCount = (s: AppState, academyId: string) => s.players.filter((p) => p.academyId === academyId && p.status === 'active' && p.consent.profile).length

export const monthlyPrice = (activePlayers: number) => activePlayers * PRICING.perActivePlayer
