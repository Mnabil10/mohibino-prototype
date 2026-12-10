import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { BadgeCheck, CalendarCheck, Lock, Share2, ShieldCheck, Telescope } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { Badge, Button, Card, CardHeader, Field, Input, ProgressBar, RadioGroup, Select, cn } from '../../components/ui/primitives'
import { Callout, EmptyState, useToast } from '../../components/ui/feedback'
import { useSession } from '../session'
import { SKILLS, type AttendanceStatus, type BadgeKey, type Foot, type LevelKey, type Player, type Position, type Progress, type Skill, type Skills } from '../types'
import { useResource } from '../useResource'
import { Loading, PageTitle, Problem, useErrorText } from '../ui'

/*
 * Player card, level journey and badges (rules: mohibino-backend docs/PLAYER_CARD.md).
 * Every number comes from a coach rating; a child is only compared with themselves; levels open
 * through commitment (approved exercises, attendance), never talent. Sharing outside the app and
 * the scouts profile wait for legal review and their own guardian consent.
 */

const TIER: Record<LevelKey, string> = { start: '#3FE895', bronze: '#C27C46', silver: '#AEB8C4', gold: '#D4AF37', diamond: '#7FD6E6' }

/** Level ladder as the API applies it (docs/PLAYER_CARD.md, "Levels"). */
const LADDER: { key: Exclude<LevelKey, 'start'>; ar: string; en: string }[] = [
  { key: 'bronze', ar: '5 تمارين يعتمدها المدرب', en: '5 exercises approved by the coach' },
  { key: 'silver', ar: '12 تمرينًا + شهر حضور 80٪ أو أكثر', en: '12 exercises + one month at 80% attendance or more' },
  { key: 'gold', ar: '25 تمرينًا + شهران حضور 80٪ أو أكثر', en: '25 exercises + two months at 80% attendance or more' },
  { key: 'diamond', ar: '40 تمرينًا + 3 شهور التزام متتالية', en: '40 exercises + 3 committed months in a row' },
]
const ORDER: LevelKey[] = ['start', 'bronze', 'silver', 'gold', 'diamond']

export function useCardLabels() {
  const { t } = useI18n()
  return {
    skill: (s: Skill) => ({ speed: t('السرعة', 'Speed'), passing: t('التمرير', 'Passing'), shooting: t('التسديد', 'Shooting'), dribbling: t('المراوغة', 'Dribbling'), fitness: t('اللياقة', 'Fitness'), discipline: t('الانضباط', 'Discipline') })[s],
    level: (l: LevelKey) => ({ start: t('بداية الرحلة', 'Getting started'), bronze: t('البرونزي', 'Bronze'), silver: t('الفضي', 'Silver'), gold: t('الذهبي', 'Gold'), diamond: t('الماسي', 'Diamond') })[l],
    position: (p: Position) => ({ goalkeeper: t('حارس مرمى', 'Goalkeeper'), defender: t('مدافع', 'Defender'), midfielder: t('وسط ملعب', 'Midfielder'), forward: t('مهاجم', 'Forward') })[p],
    foot: (f: Foot) => ({ right: t('اليمنى', 'Right'), left: t('اليسرى', 'Left'), both: t('القدمان', 'Both') })[f],
    badge: (b: BadgeKey) =>
      ({
        first_exercise: t('أول تمرين', 'First exercise'),
        four_week_streak: t('4 أسابيع متتالية', '4 weeks in a row'),
        coach_excellent: t('«ممتاز» من المدرب', '“Excellent” from the coach'),
        full_attendance_month: t('شهر حضور كامل', 'A full-attendance month'),
        improved_five: t('تحسّن 5 نقاط', 'Improved 5 points'),
        redo_then_done: t('أعاد حتى أتقن', 'Redid it until it was right'),
      })[b],
    requirement: (k: Progress['level']['requirements'][number]['key']) =>
      ({ approved_exercises: t('تمارين اعتمدها المدرب', 'Exercises approved by the coach'), good_attendance_months: t('شهور حضور 80٪ أو أكثر', 'Months at 80% attendance or more'), committed_months_in_a_row: t('شهور التزام متتالية', 'Committed months in a row') })[k],
  }
}

function useMonthName() {
  const { lang } = useI18n()
  return (year: number, month: number) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 15)))
}

/** The card: navy, framed in the level's colour. Every number is a coach rating. */
export function PlayerCardView({ progress }: { progress: Progress }) {
  const { t, n, d } = useI18n()
  const L = useCardLabels()
  const monthName = useMonthName()
  const { player, card, level } = progress
  const tier = TIER[level.current]
  const facts = [player.preferredFoot ? t(`القدم المفضلة: ${L.foot(player.preferredFoot)}`, `Preferred foot: ${L.foot(player.preferredFoot)}`) : null, player.number !== null ? t(`رقم ${n(player.number)}`, `No. ${player.number}`) : null].filter(Boolean)
  return (
    <div className="space-y-3">
      <div className="space-y-4 rounded-3xl border-[3px] bg-navy p-5 text-white" style={{ borderColor: tier }}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[56px] font-black leading-none num" style={{ color: tier }}>{card ? n(card.overall) : '–'}</p>
            <p className="mt-1 text-[13px] font-semibold text-[#C7D2E4]">{player.position ? L.position(player.position) : t('المركز غير محدد', 'Position not set')}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className="rounded-full px-3 py-1 text-[12px] font-bold text-navy" style={{ background: tier }}>
              {level.current === 'start' ? L.level('start') : t(`المستوى ${L.level(level.current)}`, `${L.level(level.current)} level`)}
            </span>
            {card && (
              <span className="flex items-center gap-1 text-[12px] text-[#7DE6B0]">
                <BadgeCheck className="size-4" aria-hidden />
                {t('معتمد من المدرب', 'Rated by the coach')}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div aria-hidden className="flex size-16 items-center justify-center rounded-full border-2 bg-navy-2 text-[22px] font-extrabold" style={{ borderColor: tier }}>
            {player.initials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[22px] font-extrabold">{player.displayName}</p>
            {facts.length > 0 && <p className="text-[12.5px] text-[#9FB0CC]">{facts.join(' · ')}</p>}
          </div>
        </div>
        {card ? (
          <>
            <dl className="grid grid-cols-2 gap-2.5">
              {SKILLS.map((s) => (
                <div key={s} className="space-y-1.5 rounded-xl bg-navy-2 px-3 py-2.5">
                  <div className="flex items-baseline justify-between">
                    <dt className="text-[13px] text-[#C7D2E4]">{L.skill(s)}</dt>
                    <dd className="text-[18px] font-extrabold num">{n(card.skills[s])}</dd>
                  </div>
                  <div className="h-1 rounded bg-navy-3" aria-hidden>
                    <div className="h-1 rounded bg-[#7DE6B0]" style={{ width: `${card.skills[s]}%` }} />
                  </div>
                </div>
              ))}
            </dl>
            <p className="text-[11.5px] text-[#9FB0CC]">
              {t(`تقييم ${monthName(card.year, card.month)}`, `${monthName(card.year, card.month)} rating`)}
              {card.ratedByName ? ` · ${card.ratedByName}` : ''} · {t('آخر تحديث', 'updated')} {d(card.ratedAt)}
            </p>
          </>
        ) : (
          <p className="rounded-xl bg-navy-2 p-3 text-[13.5px] text-[#C7D2E4]">{t('لم يقيّمه المدرب بعد. يظهر الكارت بعد أول تقييم شهري.', 'Not rated by the coach yet. The card appears after the first monthly rating.')}</p>
        )}
      </div>
      {card?.previous && card.change !== null && (
        <Card className="flex items-center justify-between gap-3 p-4">
          <div>
            <p className="text-[14px] font-bold">
              {card.change > 0
                ? t(`تحسّن ${n(card.change)} نقاط عن ${monthName(card.previous.year, card.previous.month)}`, `Up ${card.change} points on ${monthName(card.previous.year, card.previous.month)}`)
                : card.change === 0
                  ? t(`نفس مستوى ${monthName(card.previous.year, card.previous.month)}`, `Same as ${monthName(card.previous.year, card.previous.month)}`)
                  : t(`أقل ${n(-card.change)} نقاط عن ${monthName(card.previous.year, card.previous.month)}`, `Down ${-card.change} points on ${monthName(card.previous.year, card.previous.month)}`)}
            </p>
            {card.mostImproved && <p className="text-[12.5px] text-ink-2">{t(`أكثر مهارة تطورت: ${L.skill(card.mostImproved)}`, `Most improved: ${L.skill(card.mostImproved)}`)}</p>}
          </div>
          <span className={cn('text-[22px] font-extrabold num', card.change > 0 ? 'text-emerald-ink' : 'text-ink-2')} dir="ltr">
            {card.change > 0 ? `+${card.change}` : card.change}
          </span>
        </Card>
      )}
      <p className="text-[12px] text-ink-2">{t('المقارنة دائمًا مع نفسه فقط، ولا يوجد ترتيب بين الأطفال.', 'Always compared only with themselves; children are never ranked.')}</p>
    </div>
  )
}

/** Level ladder, what is left for the next level, and badges. */
export function JourneyView({ progress }: { progress: Progress }) {
  const { t, n } = useI18n()
  const L = useCardLabels()
  const { level, stats, badges, player } = progress
  const at = ORDER.indexOf(level.current)
  const month = stats.attendanceThisMonth
  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl bg-navy p-4 text-white">
        <p className="text-[18px] font-extrabold">
          {level.current === 'start' ? t(`${player.displayName} في بداية الرحلة`, `${player.displayName} is getting started`) : t(`${player.displayName} في المستوى ${L.level(level.current)}`, `${player.displayName} is at ${L.level(level.current)} level`)}
        </p>
        {level.next ? (
          <>
            <p className="text-[13px] text-[#C7D2E4]">{t(`للوصول إلى المستوى ${L.level(level.next)}:`, `To reach ${L.level(level.next)}:`)}</p>
            <ul className="space-y-2.5">
              {level.requirements.map((r) => (
                <li key={r.key} className="space-y-1">
                  <p className="flex justify-between text-[13px]">
                    <span>{L.requirement(r.key)}</span>
                    <span className="num">{n(Math.min(r.current, r.target))} / {n(r.target)}</span>
                  </p>
                  <ProgressBar value={r.current} max={r.target} label={L.requirement(r.key)} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-[13px] text-[#C7D2E4]">{t('وصل لأعلى مستوى. الاستمرار هو الإنجاز الآن.', 'Top level reached. Keeping it up is the achievement now.')}</p>
        )}
      </div>

      <ol className="space-y-0" aria-label={t('المستويات', 'Levels')}>
        {LADDER.map((step, i) => {
          const idx = i + 1
          const state = idx <= at ? 'done' : idx === at + 1 ? 'next' : 'later'
          return (
            <li key={step.key} className="flex gap-3">
              <div className="flex w-7 flex-col items-center">
                <span
                  className={cn('size-6 rounded-full border-[3px]', state === 'done' ? 'border-emerald bg-emerald-ink' : state === 'next' ? 'border-emerald bg-surface' : 'border-line bg-surface-2')}
                  aria-hidden
                />
                {i < LADDER.length - 1 && <span className="min-h-4 w-0.5 flex-1 bg-line" aria-hidden />}
              </div>
              <div className="flex-1 pb-3.5">
                <p className={cn('text-[15px] font-bold', state === 'later' ? 'text-ink-2' : 'text-ink')}>
                  {L.level(step.key)}
                  {state === 'done' && <span className="sr-only"> {t('(مكتمل)', '(reached)')}</span>}
                  {idx === at && <span className="ms-2 text-[12px] font-semibold text-emerald-ink">{t('(هنا الآن)', '(here now)')}</span>}
                </p>
                <p className="text-[12.5px] text-ink-2">{t(step.ar, step.en)}</p>
              </div>
            </li>
          )
        })}
      </ol>

      <Card className="space-y-1 p-4">
        <p className="flex items-center gap-2 text-[14px] font-bold"><CalendarCheck className="size-4 text-cyan-ink" aria-hidden />{t('الحضور هذا الشهر', 'Attendance this month')}</p>
        <p className="text-[13px] text-ink-2">
          {month.present + month.absent + month.excused === 0
            ? t('لم يُسجَّل حضور هذا الشهر بعد.', 'No attendance recorded this month yet.')
            : t(
                `حضر ${n(month.present)} وغاب ${n(month.absent)}${month.excused ? ` (و${n(month.excused)} بعذر)` : ''}${month.rate !== null ? ` · ${n(Math.round(month.rate * 100))}٪` : ''}`,
                `Present ${month.present}, absent ${month.absent}${month.excused ? ` (${month.excused} excused)` : ''}${month.rate !== null ? ` · ${Math.round(month.rate * 100)}%` : ''}`,
              )}
        </p>
      </Card>

      <div className="space-y-2">
        <h3 className="text-[16px] font-bold">{t('الشارات', 'Badges')}</h3>
        <ul className="grid grid-cols-3 gap-2.5">
          {badges.map((b) => (
            <li key={b.key} className={cn('flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-surface px-1.5 py-2.5 text-center', !b.earned && 'opacity-55')}>
              <span aria-hidden className={cn('flex size-9 items-center justify-center rounded-full', b.earned ? 'bg-emerald-soft text-emerald-ink' : 'bg-surface-3 text-ink-3')}>
                {b.earned ? <BadgeCheck className="size-5" /> : <Lock className="size-4" />}
              </span>
              <span className="text-[11.5px] leading-tight">{L.badge(b.key)}</span>
              <span className="sr-only">{b.earned ? t('مكتسبة', 'earned') : t('لم تُكتسب بعد', 'not earned yet')}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/** Sharing and the scouts profile: shown, but off until legal review and their own consent. */
export function ComingSoon() {
  const { t } = useI18n()
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Card className="space-y-2 p-4">
        <p className="flex items-center gap-2 font-bold"><Share2 className="size-4" aria-hidden />{t('مشاركة الكارت كصورة', 'Share the card as an image')} <Badge tone="neutral">{t('قريبًا', 'Coming soon')}</Badge></p>
        <p className="text-[12.5px] text-ink-2">{t('تحتاج موافقة جديدة من ولي الأمر بعد المراجعة القانونية. الصورة ستحمل الأحرف الأولى فقط، بدون صورة الطفل.', 'Needs a new guardian consent after legal review. The image will carry initials only, never the child’s photo.')}</p>
      </Card>
      <Card className="space-y-2 p-4">
        <p className="flex items-center gap-2 font-bold"><Telescope className="size-4" aria-hidden />{t('ملف الكشافين', 'Scouts profile')} <Badge tone="neutral">{t('قريبًا', 'Coming soon')}</Badge></p>
        <p className="text-[12.5px] text-ink-2">{t('ملف مكتمل وموثّق يقرر ولي الأمر من يراه ويقفله متى شاء. هذا ليس وعدًا بنادٍ.', 'A complete, verified profile; the guardian decides who sees it and can close it at any time. It is not a promise of a club.')}</p>
      </Card>
    </div>
  )
}

/** Family: the card tab of one child. */
export function FamilyCardTab({ playerId }: { playerId: string }) {
  const { api } = useSession()
  const res = useResource(`progress:${playerId}`, (s) => api.progress(playerId, s))
  if (res.loading) return <Loading />
  if (res.error) return <Problem error={res.error} onRetry={res.reload} />
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <PlayerCardView progress={res.data!} />
      <div className="space-y-5">
        <JourneyView progress={res.data!} />
        <ComingSoon />
      </div>
    </div>
  )
}

/** Current and previous month in the academy's time zone. */
function recentMonths(timeZone: string | null | undefined) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timeZone ?? 'Africa/Cairo', year: 'numeric', month: '2-digit' }).formatToParts(new Date())
  const y = Number(parts.find((p) => p.type === 'year')!.value)
  const m = Number(parts.find((p) => p.type === 'month')!.value)
  return [{ year: y, month: m }, m === 1 ? { year: y - 1, month: 12 } : { year: y, month: m - 1 }]
}

/** Staff: profile facts, the month's rating, and the card the family sees. */
export function StaffCardTab({ player, consented, timezone, onPlayerChanged }: { player: Player; consented: boolean; timezone?: string | null; onPlayerChanged: () => void }) {
  const { api } = useSession()
  const { t } = useI18n()
  const L = useCardLabels()
  const monthName = useMonthName()
  const errorText = useErrorText()
  const toast = useToast()
  const months = recentMonths(timezone)
  const progress = useResource(consented ? `progress:${player.id}` : null, (s) => api.progress(player.id, s))
  const ratings = useResource(consented ? `ratings:${player.id}` : null, (s) => api.ratings(player.id, s))
  const [profile, setProfile] = useState({ position: player.position ?? '', preferredFoot: player.preferredFoot ?? '' })
  const [monthKey, setMonthKey] = useState(`${months[0]!.year}-${months[0]!.month}`)
  const [values, setValues] = useState<Record<Skill, string> | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  if (!consented) return <EmptyState compact icon={ShieldCheck} title={t('يظهر الكارت بعد موافقة ولي الأمر', 'The card appears after the guardian consents')} />
  if (progress.loading || ratings.loading) return <Loading />
  if (progress.error || ratings.error) return <Problem error={progress.error ?? ratings.error} onRetry={() => (progress.reload(), ratings.reload())} />
  const [year, month] = monthKey.split('-').map(Number) as [number, number]
  const existing = ratings.data!.ratings.find((r) => r.year === year && r.month === month)
  const base: Skills | undefined = existing?.skills ?? ratings.data!.ratings[0]?.skills
  const shown: Record<Skill, string> = values ?? (Object.fromEntries(SKILLS.map((s) => [s, base ? String(base[s]) : ''])) as Record<Skill, string>)
  const valid = SKILLS.every((s) => /^\d{1,3}$/.test(shown[s]) && Number(shown[s]) <= 100)

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      await api.updatePlayer(player.id, { position: (profile.position || null) as Position | null, preferredFoot: (profile.preferredFoot || null) as Foot | null })
      toast({ title: t('حُفظ الملف', 'Profile saved'), tone: 'ok' })
      onPlayerChanged()
      progress.reload()
    } catch (err) {
      setError(err)
    }
  }
  const saveRating = async (e: FormEvent) => {
    e.preventDefault()
    if (!valid) return
    setBusy(true)
    setError(null)
    try {
      await api.saveRating(player.id, { year, month, ...(Object.fromEntries(SKILLS.map((s) => [s, Number(shown[s])])) as Skills) })
      toast({ title: t('حُفظ التقييم وظهر للأسرة', 'Rating saved; the family can see it'), tone: 'ok' })
      setValues(null)
      ratings.reload()
      progress.reload()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-4">
        <Card>
          <CardHeader title={t('التقييم الشهري', 'Monthly rating')} subtitle={t('6 مهارات من 100. هذه الأرقام وحدها تظهر في الكارت.', 'Six skills out of 100. These numbers alone appear on the card.')} />
          <form onSubmit={saveRating} className="space-y-3 px-5 pb-5">
            <Field label={t('الشهر', 'Month')} htmlFor="r-month">
              <Select
                id="r-month"
                value={monthKey}
                onChange={(e) => {
                  setMonthKey(e.target.value)
                  setValues(null)
                }}
                options={months.map((m) => ({ value: `${m.year}-${m.month}`, label: monthName(m.year, m.month) }))}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {SKILLS.map((s) => (
                <Field key={s} label={L.skill(s)} htmlFor={`r-${s}`}>
                  <Input id={`r-${s}`} inputMode="numeric" dir="ltr" value={shown[s]} onChange={(e) => setValues({ ...shown, [s]: e.target.value.replace(/\D/g, '').slice(0, 3) })} />
                </Field>
              ))}
            </div>
            <p className="text-[12.5px] text-ink-2">
              {existing ? t('يوجد تقييم لهذا الشهر؛ الحفظ يستبدله.', 'This month is rated; saving replaces it.') : base ? t('القيم من آخر تقييم. عدّلها ثم احفظ.', 'Values from the last rating. Adjust them, then save.') : t('أول تقييم لهذا اللاعب.', 'First rating for this player.')}
            </p>
            {error !== null && <Callout tone="err">{errorText(error)}</Callout>}
            <Button type="submit" loading={busy} disabled={!valid}>{t('حفظ التقييم', 'Save the rating')}</Button>
          </form>
        </Card>
        <Card>
          <CardHeader title={t('ملف اللاعب', 'Player profile')} />
          <form onSubmit={saveProfile} className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
            <Field label={t('المركز', 'Position')} htmlFor="p-pos">
              <Select
                id="p-pos"
                value={profile.position}
                onChange={(e) => setProfile({ ...profile, position: e.target.value as Position | '' })}
                options={[{ value: '', label: t('غير محدد', 'Not set') }, ...(['goalkeeper', 'defender', 'midfielder', 'forward'] as const).map((p) => ({ value: p, label: L.position(p) }))]}
              />
            </Field>
            <Field label={t('القدم المفضلة', 'Preferred foot')} htmlFor="p-foot">
              <Select
                id="p-foot"
                value={profile.preferredFoot}
                onChange={(e) => setProfile({ ...profile, preferredFoot: e.target.value as Foot | '' })}
                options={[{ value: '', label: t('غير محدد', 'Not set') }, ...(['right', 'left', 'both'] as const).map((f) => ({ value: f, label: L.foot(f) }))]}
              />
            </Field>
            <div className="sm:col-span-2">
              <Button type="submit" variant="secondary">{t('حفظ الملف', 'Save the profile')}</Button>
            </div>
          </form>
        </Card>
      </div>
      <div className="space-y-4">
        <p className="text-[13px] font-bold text-ink-2">{t('ما تراه الأسرة', 'What the family sees')}</p>
        <PlayerCardView progress={progress.data!} />
        <JourneyView progress={progress.data!} />
      </div>
    </div>
  )
}

function todayIn(timeZone: string | null | undefined) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timeZone ?? 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}

/** Staff: take attendance for one team and day. */
export function AttendancePage() {
  const { academyId = '' } = useParams()
  const { api, me } = useSession()
  const { t, d, n } = useI18n()
  const errorText = useErrorText()
  const toast = useToast()
  const academy = me?.academies.find((a) => a.id === academyId)
  const today = todayIn(academy?.timezone)
  const teams = useResource(`teams:${academyId}`, (s) => api.teams(academyId, s))
  const [teamId, setTeamId] = useState('')
  const [date, setDate] = useState(today)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({})
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const team = teamId || teams.data?.teams[0]?.id || ''
  const session = useResource(sessionId ? `session:${sessionId}` : null, (s) => api.session(sessionId!, s))
  const history = useResource(team ? `sessions:${academyId}:${team}` : null, (s) => api.sessions(academyId, team, s))

  const open = async () => {
    setError(null)
    try {
      const res = await api.openSession(academyId, team, date)
      setMarks({})
      setSessionId(res.session.id)
      history.reload()
    } catch (err) {
      setError(err)
    }
  }
  const save = async () => {
    if (!sessionId || !session.data) return
    const list = session.data.roster
      .filter((r) => r.consent)
      .map((r) => ({ playerId: r.playerId, status: marks[r.playerId] ?? r.status }))
      .filter((m): m is { playerId: string; status: AttendanceStatus } => Boolean(m.status))
    if (!list.length) return
    setBusy(true)
    setError(null)
    try {
      await api.saveAttendance(sessionId, list)
      toast({ title: t('حُفظ الحضور', 'Attendance saved'), tone: 'ok' })
      setMarks({})
      session.reload()
      history.reload()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }
  const statusLabel = (s: AttendanceStatus) => ({ present: t('حاضر', 'Present'), absent: t('غائب', 'Absent'), excused: t('بعذر', 'Excused') })[s]

  return (
    <div className="space-y-5">
      <PageTitle
        title={t('الحضور', 'Attendance')}
        subtitle={t('الحضور يفتح المستويات في رحلة كل لاعب. الغياب بعذر لا يُحسب.', 'Attendance opens levels in each player’s journey. Excused absences do not count.')}
        action={<Link to={`/academy/${academyId}`} className="text-[13px] font-bold text-cyan-ink">{t('رجوع', 'Back')}</Link>}
      />
      {teams.loading ? (
        <Loading />
      ) : teams.error ? (
        <Problem error={teams.error} onRetry={teams.reload} />
      ) : teams.data!.teams.length === 0 ? (
        <EmptyState title={t('لا توجد فرق بعد', 'No teams yet')} body={t('الحضور يُسجَّل لكل فريق. أضف فريقًا من صفحة الأكاديمية.', 'Attendance is taken per team. Add a team on the academy page.')} />
      ) : (
        <Card className="p-4">
          <div className="flex flex-wrap items-end gap-3">
            <Field label={t('الفريق', 'Team')} htmlFor="a-team" className="min-w-40 flex-1">
              <Select
                id="a-team"
                value={team}
                onChange={(e) => {
                  setTeamId(e.target.value)
                  setSessionId(null)
                }}
                options={teams.data!.teams.map((tm) => ({ value: tm.id, label: tm.name }))}
              />
            </Field>
            <Field label={t('اليوم', 'Day')} htmlFor="a-date">
              <Input id="a-date" type="date" dir="ltr" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Button onClick={() => void open()} disabled={!team || !date || date > today}>{t('فتح الجلسة', 'Open the session')}</Button>
          </div>
        </Card>
      )}
      {error !== null && <Callout tone="err">{errorText(error)}</Callout>}
      {sessionId &&
        (session.loading ? (
          <Loading />
        ) : session.error ? (
          <Problem error={session.error} onRetry={session.reload} />
        ) : (
          <Card className="space-y-3 p-4">
            <h2 className="font-extrabold">{t(`${session.data!.team.name} · ${d(session.data!.session.sessionDate)}`, `${session.data!.team.name} · ${d(session.data!.session.sessionDate)}`)}</h2>
            {session.data!.roster.length === 0 ? (
              <EmptyState compact title={t('لا يوجد لاعبون في هذا الفريق', 'No players on this team')} />
            ) : (
              <ul className="space-y-3">
                {session.data!.roster.map((r) => (
                  <li key={r.playerId} className="rounded-xl border border-line p-3">
                    {r.consent ? (
                      <RadioGroup<AttendanceStatus | ''>
                        name={`att-${r.playerId}`}
                        inline
                        legend={`${r.displayName}${r.defaultNumber !== null ? ` #${r.defaultNumber}` : ''}`}
                        value={marks[r.playerId] ?? r.status ?? ''}
                        onChange={(v) => v && setMarks({ ...marks, [r.playerId]: v })}
                        options={(['present', 'absent', 'excused'] as const).map((s) => ({ value: s, label: statusLabel(s) }))}
                      />
                    ) : (
                      <p className="flex flex-wrap items-center gap-2 text-[13.5px]">
                        <span className="font-bold">{r.displayName}</span>
                        <Badge tone="neutral">{t('بانتظار موافقة ولي الأمر', 'Waiting for the guardian’s consent')}</Badge>
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <Button loading={busy} onClick={() => void save()} disabled={!session.data!.roster.some((r) => r.consent && (marks[r.playerId] ?? r.status))}>
              {t('حفظ الحضور', 'Save attendance')}
            </Button>
          </Card>
        ))}
      {team && history.data && history.data.sessions.length > 0 && (
        <Card>
          <CardHeader title={t('آخر الجلسات', 'Recent sessions')} />
          <ul className="divide-y divide-line px-5 pb-3">
            {history.data.sessions.slice(0, 12).map((s) => (
              <li key={s.id}>
                <button type="button" className="flex w-full flex-wrap items-center gap-2 py-2.5 text-start text-[13.5px] hover:text-cyan-ink" onClick={() => {
                    setMarks({})
                    setSessionId(s.id)
                  }}>
                  <span className="flex-1 font-bold">{d(s.sessionDate)}</span>
                  <span className="text-ink-2">
                    {t(`حاضر ${n(s.present ?? 0)} · غائب ${n(s.absent ?? 0)} · بعذر ${n(s.excused ?? 0)}`, `present ${s.present ?? 0} · absent ${s.absent ?? 0} · excused ${s.excused ?? 0}`)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
