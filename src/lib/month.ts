import { l, type L } from './i18n'
import { TODAY } from './seed'

const AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
const EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** The month the demo's "today" falls in — the report a coach prepares now. */
export const REPORT_MONTH = TODAY.slice(0, 7)

/** "2026-11" → نوفمبر / November. */
export function monthLabel(month: string): L {
  const i = Number(month.slice(5, 7)) - 1
  return i >= 0 && i < 12 ? l(AR[i], EN[i]) : l(month, month)
}
