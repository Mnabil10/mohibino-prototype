/** Pure YYYY-MM-DD helpers (UTC, so they never drift with the device's time zone). */
const toDate = (day: string) => new Date(`${day.slice(0, 10)}T00:00:00Z`)
const toDay = (d: Date) => d.toISOString().slice(0, 10)

export const addDays = (day: string, n: number) => {
  const d = toDate(day)
  d.setUTCDate(d.getUTCDate() + n)
  return toDay(d)
}

export const addYears = (day: string, n: number) => {
  const d = toDate(day)
  d.setUTCFullYear(d.getUTCFullYear() + n)
  return toDay(d)
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export const daysBetween = (from: string, to: string) => Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000)
