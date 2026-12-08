/**
 * Experience layer — derives the "meaning" of the raw prototype data:
 * development level, scouting readiness, weekly momentum, missions,
 * matchday schedule, squad readiness and the academy talent funnel.
 *
 * Everything is deterministic (seeded by ids) so screenshots and tests are
 * stable. Rules reward meaningful football behaviour only: training
 * attendance, completed evaluations, verified evidence, coach feedback and
 * consent — never clicks, streaks of app opens or vanity activity.
 */
import { l, type L } from './i18n'
import { sel } from './store'
import { isLaterPath } from './mvp'
import { REPORT_MONTH } from './month'
import type { AppState, Attributes, Player, Position } from './types'

export const DEMO_TODAY = '2026-11-30'
export const DEMO_NOW_TIME = '16:00'

export function hash(str: string) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619)
  return Math.abs(h)
}

/* ---------------- Skills ---------------- */

export const ATTR_KEYS: (keyof Attributes)[] = ['pace', 'technique', 'vision', 'physical', 'finishing', 'defending']
export const ATTR_LABEL: Record<keyof Attributes, L> = {
  pace: l('السرعة', 'Pace'),
  technique: l('المهارة', 'Technique'),
  vision: l('الرؤية', 'Vision'),
  physical: l('البدنية', 'Physical'),
  finishing: l('الإنهاء', 'Finishing'),
  defending: l('الدفاع', 'Defending'),
}

const WEIGHTS: Record<Position, Partial<Attributes>> = {
  GK: { physical: 0.3, defending: 0.3, vision: 0.2, technique: 0.1, pace: 0.1 },
  CB: { defending: 0.35, physical: 0.3, vision: 0.15, technique: 0.1, pace: 0.1 },
  FB: { defending: 0.3, pace: 0.25, physical: 0.15, technique: 0.15, vision: 0.15 },
  DM: { defending: 0.3, vision: 0.25, technique: 0.2, physical: 0.2, pace: 0.05 },
  CM: { vision: 0.3, technique: 0.3, physical: 0.15, defending: 0.1, pace: 0.1, finishing: 0.05 },
  AM: { vision: 0.3, technique: 0.3, finishing: 0.2, pace: 0.15, physical: 0.05 },
  W: { pace: 0.25, technique: 0.25, finishing: 0.2, vision: 0.15, physical: 0.1, defending: 0.05 },
  ST: { finishing: 0.35, pace: 0.2, technique: 0.2, physical: 0.15, vision: 0.1 },
}

/** Position-weighted rating (0–100): a winger is not judged on defending. */
export function rating(p: Pick<Player, 'position' | 'attributes'>, attrs: Attributes = p.attributes) {
  const w = WEIGHTS[p.position]
  let sum = 0
  for (const k of ATTR_KEYS) sum += (w[k] ?? 0) * attrs[k]
  return Math.round(sum * 10) / 10
}

/** Attributes at season start = current minus every recorded development delta. */
export function seasonStartAttributes(p: Player): Attributes {
  const a = { ...p.attributes }
  for (const d of p.development) for (const [k, v] of Object.entries(d.delta)) a[k as keyof Attributes] -= v ?? 0
  return a
}

export function topSkills(p: Player, n = 3) {
  const w = WEIGHTS[p.position]
  return [...ATTR_KEYS].filter((k) => (w[k] ?? 0) > 0).sort((a, b) => p.attributes[b] - p.attributes[a]).slice(0, n)
}

/* ---------------- Development level ---------------- */

export const LEVELS: { min: number; name: L; meaning: L }[] = [
  { min: 0, name: l('التأسيس', 'Foundation'), meaning: l('يبني أساسيات اللعب مع مدربه.', 'Building the fundamentals with the coach.') },
  { min: 65, name: l('موهبة أكاديمية', 'Academy Talent'), meaning: l('ثابت في التمارين ويظهر نقاط قوة واضحة.', 'Consistent in training with clear strengths.') },
  { min: 74, name: l('موهبة صاعدة', 'Rising Prospect'), meaning: l('يتفوّق على أقرانه في مهارات مركزه.', 'Outperforms peers in the key skills of his position.') },
  { min: 82, name: l('جاهز للمستوى التالي', 'Next-Level Ready'), meaning: l('أداء موثّق وثابت يستحق تحديًا أكبر.', 'Consistent, documented performance that earns a bigger challenge.') },
  { min: 88, name: l('موهبة نخبوية', 'Elite Prospect'), meaning: l('ضمن الأفضل في فئته العمرية.', 'Among the best in the age group.') },
]

export function developmentLevel(p: Player) {
  const r = rating(p)
  let index = 0
  LEVELS.forEach((lv, i) => { if (r >= lv.min) index = i })
  const level = LEVELS[index]
  const next = LEVELS[index + 1]
  const from = level.min
  const to = next?.min ?? 100
  const progress = Math.max(0, Math.min(100, Math.round(((r - from) / (to - from)) * 100)))
  const start = rating(p, seasonStartAttributes(p))
  return { rating: r, index, level, next, progress, pointsToNext: next ? Math.round((next.min - r) * 10) / 10 : 0, seasonGain: Math.round((r - start) * 10) / 10 }
}

/* ---------------- Scouting readiness ---------------- */

export type ReadinessOwner = 'player' | 'guardian' | 'coach' | 'media' | 'academy'
export type ReadinessItem = { id: string; label: L; hint: L; done: boolean; weight: number; owner: ReadinessOwner; to: string }

export function scoutingReadiness(s: AppState, p: Player) {
  const approvedClips = s.clips.filter((c) => c.status === 'approved' && c.playerIds.includes(p.id)).length
  const evaluations = s.coachNotes.filter((c) => c.playerId === p.id).length + p.development.length
  const items: ReadinessItem[] = [
    { id: 'consent', label: l('موافقة ولي الأمر على الملف', 'Guardian consent for the profile'), hint: l('بدونها يبقى ملفك خاصًا تمامًا.', 'Without it your profile stays fully private.'), done: p.consent.profile, weight: 25, owner: 'guardian', to: '/guardian/consent' },
    { id: 'scouts', label: l('السماح للكشّافين الموثّقين بالاطلاع', 'Visible to verified scouts'), hint: l('ولي الأمر يقرّر من يرى ملفك.', 'Your guardian decides who can see you.'), done: p.consent.scoutVisibility && p.visibility !== 'private', weight: 10, owner: 'guardian', to: '/guardian/privacy' },
    { id: 'identity', label: l('هويتك الكروية مكتملة', 'Football identity complete'), hint: l('المركز، القدم المفضلة، القياسات ونبذة قصيرة.', 'Position, preferred foot, measurements and a short bio.'), done: !!p.bio.ar && p.heightCm > 0 && p.tags.length > 0, weight: 10, owner: 'player', to: '/player/profile' },
    { id: 'evaluation', label: l('تقييم موثّق من المدرب', 'Verified coach evaluation'), hint: l('تقييم واحد على الأقل خلال الموسم.', 'At least one assessment this season.'), done: evaluations > 0, weight: 15, owner: 'coach', to: '/player/achievements' },
    { id: 'highlight', label: l('ملخص فيديو منشور', 'A published highlight'), hint: l('لحظة حقيقية من مباراة يراجعها المدرب.', 'A real match moment reviewed by your coach.'), done: p.videoIds.length > 0, weight: 25, owner: 'media', to: '/player/videos' },
    { id: 'evidence', label: l('٣ لقطات موثّقة على الأقل', '3+ verified clips'), hint: l('لقطات اعتمدها المدرب تُثبت مهاراتك.', 'Coach-approved clips that prove your skills.'), done: approvedClips >= 3, weight: 15, owner: 'coach', to: '/player/videos' },
  ]
  const score = items.reduce((sum, i) => sum + (i.done ? i.weight : 0), 0)
  const next = items.find((i) => !i.done)
  return { score, items, next, approvedClips, evaluations }
}

/**
 * What the family gets from the academy this month — the MVP's promise, step by step.
 * Replaces "scouting readiness" in academy and coach views: discovery is a later feature.
 */
export function familyMonth(s: AppState, p: Player, month = REPORT_MONTH) {
  const m = sel.monthSummary(s, p.id, month)
  const items: ReadinessItem[] = [
    { id: 'consent', label: l('موافقة الأسرة على ملف التطور', 'Family consent to the development profile'), hint: l('بدونها لا يُجمع شيء عن اللاعب.', 'Without it nothing is collected about the player.'), done: m.consented, weight: 20, owner: 'guardian', to: '/guardian/consent' },
    { id: 'clips', label: l('لقطات معتمدة من مباراة هذا الشهر', 'Approved clips from this month’s matches'), hint: l('المدرب يعتمد ما يدخل ريل العائلة.', 'The coach approves what goes into the family reel.'), done: m.clips.length > 0, weight: 20, owner: 'coach', to: '/coach/clips' },
    { id: 'note', label: l('ملاحظة أو تقييم من المدرب', 'A note or assessment from the coach'), hint: l('جملة واحدة تكفي: ما الجيد وما التالي.', 'One line is enough: what went well, what is next.'), done: m.notes.length > 0, weight: 15, owner: 'coach', to: '/coach/notes' },
    { id: 'drill', label: l('تمرين بيت من المدرب', 'A home drill from the coach'), hint: l('مربوط بأضعف مهارة.', 'Tied to the weakest skill.'), done: m.drills.length > 0, weight: 15, owner: 'coach', to: '/coach/drills' },
    { id: 'drill-done', label: l('اللاعب أنجز تمرينًا', 'The player completed a drill'), hint: l('صوّر نفسه وقيّمه المدرب.', 'Filmed himself and the coach reviewed it.'), done: m.done > 0, weight: 15, owner: 'player', to: '/player' },
    { id: 'report', label: l('تقرير الشهر وصل للأسرة', 'The monthly report reached the family'), hint: l('كليبات + تمارين + ملاحظة المدرب.', 'Clips + drills + the coach’s note.'), done: s.familyReports.some((r) => r.playerId === p.id && r.month === month), weight: 15, owner: 'coach', to: `/coach/players/${p.id}/report` },
  ]
  const score = items.reduce((sum, i) => sum + (i.done ? i.weight : 0), 0)
  return { score, items, next: items.find((i) => !i.done) }
}

/* ---------------- Weekly momentum ---------------- */

export type MomentumSegment = { id: string; label: L; value: number; max: number; detail: L; tone: 'emerald' | 'cyan' | 'gold' | 'sky' }

export function weeklyMomentum(s: AppState, p: Player) {
  const h = hash(p.id)
  const attended = 3 + (h % 2)
  const evaluated = s.coachNotes.some((c) => c.playerId === p.id && c.date >= '2026-11-23')
  const clipsThisWeek = s.clips.filter((c) => c.status === 'approved' && c.playerIds.includes(p.id)).length
  const minutes = 55 + (h % 30)
  const segments: MomentumSegment[] = [
    { id: 'training', label: l('الحضور في التمارين', 'Training attendance'), value: Math.round((attended / 4) * 45), max: 45, detail: l(`${attended} من ٤ حصص`, `${attended} of 4 sessions`), tone: 'emerald' },
    { id: 'evaluation', label: l('تقييم المدرب', 'Coach evaluation'), value: evaluated ? 20 : 0, max: 20, detail: evaluated ? l('مكتمل هذا الأسبوع', 'Completed this week') : l('لم يُسجَّل بعد', 'Not recorded yet'), tone: 'cyan' },
    { id: 'evidence', label: l('لقطات موثّقة', 'Verified evidence'), value: Math.min(20, clipsThisWeek * 7), max: 20, detail: l(`${clipsThisWeek} لقطة معتمدة`, `${clipsThisWeek} approved clips`), tone: 'gold' },
    { id: 'minutes', label: l('دقائق اللعب', 'Match minutes'), value: Math.round((minutes / 80) * 15), max: 15, detail: l(`${minutes} دقيقة في الجولة الأخيرة`, `${minutes} min last matchday`), tone: 'sky' },
  ]
  const score = segments.reduce((a, b) => a + b.value, 0)
  const lastWeek = Math.max(20, score - 6 + (h % 9) - 4)
  return { score, segments, delta: score - lastWeek }
}

/* ---------------- Matchday timeline ---------------- */

export type MatchdayKind = 'training' | 'evaluation' | 'match' | 'deadline' | 'recovery'
export type MatchdayItem = { id: string; date: string; time: string; kind: MatchdayKind; title: L; place: L; focus?: L; to?: string }

export function matchdayFor(s: AppState, teamId: string): MatchdayItem[] {
  const team = sel.team(s, teamId)
  const branch = s.branches.find((b) => b.id === team?.branchId)
  const place = branch?.name ?? l('الملعب الرئيسي', 'Main pitch')
  const fixture = s.tournaments.flatMap((tr) => tr.fixtures.filter((f) => !f.score).map((f) => ({ f, tr }))).find(({ f }) => f.home === 'tt-1' || f.away === 'tt-1')
  const oppId = fixture ? (fixture.f.home === 'tt-1' ? fixture.f.away : fixture.f.home) : undefined
  const opp = fixture?.tr.teams.find((x) => x.id === oppId)
  const items: MatchdayItem[] = [
    { id: 'md-1', date: '2026-11-30', time: '17:30', kind: 'training', title: l('حصة فنية: الإنهاء تحت الضغط', 'Technical session: finishing under pressure'), place, focus: l('القدم الضعيفة', 'Weaker foot') },
    { id: 'md-2', date: '2026-12-01', time: '18:00', kind: 'recovery', title: l('استشفاء ومرونة', 'Recovery & mobility'), place: l('الصالة الرياضية', 'Gym') },
    { id: 'md-3', date: '2026-12-02', time: '18:00', kind: 'evaluation', title: l('تقييم السرعة والمراوغة', 'Sprint & dribbling assessment'), place, focus: l('يُضاف إلى جواز الموهبة', 'Feeds your Talent Passport'), to: '/player/achievements' },
    { id: 'md-4', date: '2026-12-03', time: '17:30', kind: 'training', title: l('حصة تكتيكية: التحولات', 'Tactical session: transitions'), place },
    { id: 'md-5', date: '2026-12-04', time: '23:59', kind: 'deadline', title: l('موعد موافقة ولي الأمر للبطولة', 'Guardian consent due for the cup'), place: l('عبر التطبيق', 'In the app'), to: '/guardian/consent' },
    {
      id: 'md-6',
      date: fixture?.f.date ?? '2026-12-05',
      time: fixture?.f.time ?? '16:00',
      kind: 'match',
      title: opp ? l(`مباراة ضد ${opp.name.ar}`, `Match vs ${opp.name.en}`) : l('مباراة ودية', 'Friendly match'),
      place: fixture?.f.venue ?? place,
      focus: fixture ? fixture.tr.name : undefined,
      to: fixture ? `/t/${fixture.tr.id}` : undefined,
    },
  ]
  if (s.showLater) return items
  // MVP: tournaments, the cup consent deadline and achievements are later features.
  return items
    .filter((i) => i.id !== 'md-5')
    .map((i) => (i.to && isLaterPath(i.to) ? { ...i, to: undefined, focus: i.kind === 'match' ? undefined : i.focus } : i))
}

/* ---------------- Missions ---------------- */

export type Mission = {
  id: string
  title: L
  why: L
  reward: L
  outcome: L
  owner: ReadinessOwner
  progress?: [number, number]
  cta?: { label: L; to: string }
  waiting?: boolean
}

export function playerMissions(s: AppState, p: Player): Mission[] {
  const r = scoutingReadiness(s, p)
  const missions: Mission[] = []
  if (!p.consent.profile) {
    missions.push({
      id: 'm-consent',
      title: l('موافقة ولي أمرك تفتح لك المسرح', 'Your guardian’s consent opens the stage'),
      why: l('ملفك خاص حتى يوافق ولي أمرك. لا أحد يراه دون إذنه.', 'Your profile is private until your guardian agrees. Nobody sees it without permission.'),
      reward: l('يبدأ ملف تطورك', 'Your development profile starts'),
      outcome: l('يظهر جواز موهبتك وتُنشر لقطاتك المعتمدة.', 'Your Talent Passport goes live and approved clips can be published.'),
      owner: 'guardian',
      waiting: true,
    })
  }
  missions.push({
    id: 'm-eval',
    title: l('احضر تقييم السرعة والمراوغة يوم الأربعاء', 'Attend Wednesday’s sprint & dribbling assessment'),
    why: l('التقييم الموثّق هو ما يبني قصة تطورك.', 'A verified assessment is what builds your progress story.'),
    reward: l('تحديث مهاراتك في جواز الموهبة', 'Updates the skills in your Talent Passport'),
    outcome: l('يسجّل المدرب نتيجتك ويقارنها ببداية الموسم.', 'Your coach records the result against your season start.'),
    owner: 'coach',
    cta: { label: l('تفاصيل الموعد', 'Session details'), to: '/player/achievements' },
  })
  missions.push({
    id: 'm-weakfoot',
    title: l('ثلاث حصص على قدمك الضعيفة', 'Three sessions on your weaker foot'),
    why: l('ملاحظة مدربك الأخيرة: «يحتاج لرفع الرأس قبل التمرير».', 'Your coach’s latest note: “lift your head before passing”.'),
    reward: l('تركيز المدرب في التقييم القادم', 'Coach focus at the next assessment'),
    outcome: l('تحسّن الرؤية والمهارة في تقرير التطور.', 'Better vision and technique in your development report.'),
    owner: 'player',
    progress: [1, 3],
    cta: { label: l('اقرأ ملاحظة المدرب', 'Read coach note'), to: '/player/achievements' },
  })
  if (r.items.find((i) => i.id === 'highlight' && !i.done)) {
    missions.push({
      id: 'm-moment',
      title: l('أضف لحظة تُظهر موهبتك', 'Add a moment that shows your talent'),
      why: l('اقترح لقطة من مباراة الجمعة ليراجعها فريق الأكاديمية.', 'Suggest a clip from Friday’s match for the academy team to review.'),
      reward: l('لحظة جديدة في ريل العائلة', 'A new moment in the family reel'),
      outcome: l('بعد اعتماد المدرب تنضم اللقطة إلى شريط لقطاتك.', 'Once your coach approves it, the clip joins your Highlight Reel.'),
      owner: 'media',
      cta: { label: l('شريط لقطاتي', 'My Highlight Reel'), to: '/player/videos' },
    })
  }
  // In the MVP, drop calls to action that lead to deferred screens (achievements).
  return s.showLater ? missions : missions.map((m) => (m.cta && isLaterPath(m.cta.to) ? { ...m, cta: undefined } : m))
}

/* ---------------- Potential (scout view) ---------------- */

export function potential(p: Player) {
  const current = rating(p)
  const growth = Math.max(0, 18 - p.age) * 2.1 + (hash(p.id) % 5)
  return { current, potential: Math.min(96, Math.round((current + growth) * 10) / 10), growth: Math.round(growth * 10) / 10 }
}

/** Evidence available to a scout: approved clips, evaluations, achievements. */
export function evidenceFor(s: AppState, p: Player) {
  const clips = s.clips.filter((c) => c.status === 'approved' && c.playerIds.includes(p.id))
  const notes = s.coachNotes.filter((c) => c.playerId === p.id)
  return { clips, notes, evaluations: p.development, achievements: p.achievements, count: clips.length + notes.length + p.development.length + p.achievements.length }
}

/* ---------------- Coach ---------------- */

export type ReadinessFlag = 'ready' | 'load' | 'watch' | 'eval'
export function squadReadiness(s: AppState, teamIds: string[]) {
  return s.players
    .filter((p) => teamIds.includes(p.teamId))
    .map((p) => {
      const h = hash(p.id + 'r')
      const attendance = 70 + (h % 31)
      const load = 55 + (h % 45)
      const lastNote = s.coachNotes.filter((c) => c.playerId === p.id).sort((a, b) => b.date.localeCompare(a.date))[0]
      const needsEval = !lastNote || lastNote.date < '2026-11-16'
      const flag: ReadinessFlag = load > 92 ? 'load' : attendance < 78 ? 'watch' : needsEval ? 'eval' : 'ready'
      return { p, attendance, load, lastNote, needsEval, flag, level: developmentLevel(p) }
    })
}

/* ---------------- Academy ---------------- */

export function talentFunnel(s: AppState, academyId: string) {
  const ps = s.players.filter((p) => p.academyId === academyId)
  const contacted = new Set(s.contactRequests.map((c) => c.playerId))
  const trials = s.contactRequests.filter((c) => c.status === 'approved' && c.purpose === 'trial').length
  return [
    { id: 'registered', label: l('مسجّلون', 'Registered'), value: ps.length, meaning: l('كل لاعب أنشأت له الأكاديمية ملفًا.', 'Every player the academy created a profile for.') },
    { id: 'consented', label: l('بموافقة الأسرة', 'Family consent'), value: ps.filter((p) => p.consent.profile).length, meaning: l('ملفات يمكن تطويرها ونشرها بأمان.', 'Profiles that can be developed and published safely.') },
    { id: 'evidence', label: l('بأدلة فيديو', 'With video evidence'), value: ps.filter((p) => p.videoIds.length > 0 || s.clips.some((c) => c.status === 'approved' && c.playerIds.includes(p.id))).length, meaning: l('لاعبون لديهم لقطات معتمدة من المدرب.', 'Players with coach-approved clips.') },
    { id: 'discoverable', label: l('مرئيون للكشّافين', 'Discoverable'), value: sel.discoverable(s).filter((p) => p.academyId === academyId).length, meaning: l('يظهرون في بحث الكشّافين الموثّقين.', 'Appear in verified scout search.') },
    { id: 'interest', label: l('اهتمام كشّافين', 'Scout interest'), value: ps.filter((p) => contacted.has(p.id)).length, meaning: l('تلقّوا طلب تواصل عبر الأكاديمية.', 'Received a contact request via the academy.') },
    { id: 'trial', label: l('دعوات تجربة', 'Trial invitations'), value: trials, meaning: l('طلبات تجربة وافقت عليها الأسرة.', 'Trial requests the family approved.') },
  ]
}

/** The MVP's monthly loop across the academy: how many players reached each step of the family's month. */
export function monthlyFunnel(s: AppState, academyId: string, month = REPORT_MONTH) {
  const ps = s.players.filter((p) => p.academyId === academyId)
  const sums = ps.map((p) => ({ p, m: sel.monthSummary(s, p.id, month) }))
  return [
    { id: 'registered', label: l('مسجّلون', 'Registered'), value: ps.length, meaning: l('كل لاعب أنشأت له الأكاديمية ملفًا.', 'Every player the academy created a profile for.') },
    { id: 'consented', label: l('بموافقة الأسرة', 'Family consent'), value: sums.filter((x) => x.m.consented).length, meaning: l('ملفات تطوير مفعّلة بقرار ولي الأمر.', 'Development profiles switched on by the guardian.') },
    { id: 'clips', label: l('لقطات هذا الشهر', 'Clips this month'), value: sums.filter((x) => x.m.clips.length > 0).length, meaning: l('في ريل العائلة باعتماد المدرب.', 'In the family reel, approved by the coach.') },
    { id: 'drill', label: l('تمرين بيت', 'Home drill'), value: sums.filter((x) => x.m.drills.length > 0).length, meaning: l('أعطاه المدرب هذا الشهر.', 'Set by the coach this month.') },
    { id: 'done', label: l('تمرين منجز', 'Drill completed'), value: sums.filter((x) => x.m.done > 0).length, meaning: l('صوّره اللاعب وقيّمه المدرب.', 'Filmed by the player, reviewed by the coach.') },
    { id: 'report', label: l('تقرير الشهر', 'Monthly report'), value: ps.filter((p) => s.familyReports.some((r) => r.playerId === p.id && r.month === month)).length, meaning: l('وصل لولي الأمر داخل التطبيق.', 'Reached the guardian in the app.') },
  ]
}

export function teamHealth(s: AppState, academyId: string) {
  return s.teams
    .filter((t) => t.academyId === academyId)
    .map((t) => {
      const h = hash(t.id)
      const players = s.players.filter((p) => p.teamId === t.id)
      return { team: t, players: players.length, attendance: 78 + (h % 18), retention: 86 + (h % 13), injuries: h % 3, consented: players.filter((p) => p.consent.profile).length }
    })
}
