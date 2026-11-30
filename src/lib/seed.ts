/**
 * Fictional demo data. Every name, academy, club and number below is invented for the prototype.
 * No real personal data and no real minors are represented.
 */
import { l, type L } from './i18n'
import type {
  Academy, AppState, AuditEntry, Branch, Clip, ClipKind, CoachNote, ContactRequest, Guardian, Invitation, ConsentRequest,
  ModerationReport, Notification, Organization, Player, Position, Shortlist, StaffMember, Team, Ticket, Tournament, Video,
} from './types'

export const STATE_VERSION = 4
export const TODAY = '2026-11-29'

/** Deterministic pseudo-random generator so seeded stats are stable across reloads. */
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}
const between = (r: () => number, min: number, max: number) => Math.round(min + r() * (max - min))

export const POSITION_LABEL: Record<Position, L> = {
  GK: l('حارس مرمى', 'Goalkeeper'),
  CB: l('قلب دفاع', 'Centre-back'),
  FB: l('ظهير', 'Full-back'),
  DM: l('محور دفاعي', 'Defensive midfielder'),
  CM: l('وسط', 'Central midfielder'),
  AM: l('صانع ألعاب', 'Attacking midfielder'),
  W: l('جناح', 'Winger'),
  ST: l('مهاجم', 'Striker'),
}

export const CLIP_KIND_LABEL: Record<ClipKind, L> = {
  goal: l('هدف', 'Goal'),
  assist: l('صناعة هدف', 'Assist'),
  dribble: l('مراوغة', 'Dribble'),
  keypass: l('تمريرة مفتاحية', 'Key pass'),
  tackle: l('افتكاك', 'Tackle'),
  save: l('تصدٍّ', 'Save'),
  shot: l('تسديدة', 'Shot'),
  recovery: l('استخلاص', 'Ball recovery'),
}

const academies: Academy[] = [
  {
    id: 'a-nokhba',
    name: l('أكاديمية النخبة للمواهب', 'Al Nokhba Talent Academy'),
    short: l('النخبة', 'Al Nokhba'),
    city: l('الرياض', 'Riyadh'),
    founded: 2017,
    verified: true,
    hue: 152,
    about: l(
      'أكاديمية كرة قدم للفئات السنية من ١٢ إلى ١٨ عامًا، تركّز على التطوير الفني المنهجي وبناء الشخصية الرياضية، وتعمل بثلاثة فروع في الرياض.',
      'A youth football academy for ages 12–18 focused on structured technical development and character building, operating three branches across Riyadh.',
    ),
    sports: [l('كرة القدم', 'Football'), l('اللياقة الرياضية', 'Athletic conditioning')],
    plan: 'pro',
    website: 'nokhba-academy.example',
    playersCount: 214,
    coachesCount: 18,
    honours: [l('بطل دوري الناشئين الإقليمي ٢٠٢٥', 'Regional Youth League champions 2025'), l('أفضل برنامج تطوير ٢٠٢٤', 'Best development programme 2024')],
    status: 'active',
  },
  {
    id: 'a-sahel',
    name: l('أكاديمية الساحل الشرقي', 'Eastern Coast Academy'),
    short: l('الساحل', 'Eastern Coast'),
    city: l('الدمام', 'Dammam'),
    founded: 2015,
    verified: true,
    hue: 198,
    about: l('أكاديمية متخصصة في تطوير المهاجمين والأجنحة مع برنامج لياقة متقدم.', 'An academy specialising in forwards and wingers with an advanced conditioning programme.'),
    sports: [l('كرة القدم', 'Football')],
    plan: 'elite',
    website: 'eastcoast-academy.example',
    playersCount: 168,
    coachesCount: 12,
    honours: [l('وصيف كأس الشرقية ٢٠٢٥', 'Eastern Cup runners-up 2025')],
    status: 'active',
  },
  {
    id: 'a-suqoor',
    name: l('أكاديمية صقور الحجاز', 'Hijaz Falcons Academy'),
    short: l('صقور الحجاز', 'Hijaz Falcons'),
    city: l('جدة', 'Jeddah'),
    founded: 2019,
    verified: true,
    hue: 42,
    about: l('أكاديمية ساحلية تعتمد أسلوب اللعب التموضعي وتطوير صنّاع اللعب.', 'A coastal academy built on positional play and playmaker development.'),
    sports: [l('كرة القدم', 'Football'), l('كرة القدم الشاطئية', 'Beach football')],
    plan: 'starter',
    website: 'hijazfalcons.example',
    playersCount: 121,
    coachesCount: 9,
    honours: [l('بطل مهرجان جدة للناشئين ٢٠٢٤', 'Jeddah Youth Festival champions 2024')],
    status: 'active',
  },
  {
    id: 'a-wadi',
    name: l('أكاديمية وادي المواهب', 'Talent Valley Academy'),
    short: l('وادي المواهب', 'Talent Valley'),
    city: l('أبها', 'Abha'),
    founded: 2023,
    verified: false,
    hue: 268,
    about: l('أكاديمية ناشئة في المرتفعات الجنوبية — بانتظار التحقق.', 'A new academy in the southern highlands — verification pending.'),
    sports: [l('كرة القدم', 'Football')],
    plan: 'starter',
    website: 'talentvalley.example',
    playersCount: 46,
    coachesCount: 4,
    honours: [],
    status: 'pending',
  },
]

const branches: Branch[] = [
  { id: 'b-north', academyId: 'a-nokhba', name: l('فرع الشمال', 'North branch'), city: l('الرياض', 'Riyadh'), district: l('حي الياسمين', 'Al Yasmin'), pitches: 3, capacity: 120, facilities: [l('ملعب عشب طبيعي', 'Natural grass pitch'), l('صالة لياقة', 'Gym'), l('غرفة تحليل فيديو', 'Video analysis room')], schedule: l('الأحد – الخميس ٤م – ١٠م', 'Sun–Thu 4pm–10pm') },
  { id: 'b-east', academyId: 'a-nokhba', name: l('فرع الشرق', 'East branch'), city: l('الرياض', 'Riyadh'), district: l('حي الروضة', 'Al Rawdah'), pitches: 2, capacity: 80, facilities: [l('ملعب عشب صناعي', 'Artificial turf'), l('عيادة علاج طبيعي', 'Physio clinic')], schedule: l('السبت – الأربعاء ٥م – ٩م', 'Sat–Wed 5pm–9pm') },
  { id: 'b-west', academyId: 'a-nokhba', name: l('فرع الغرب', 'West branch'), city: l('الرياض', 'Riyadh'), district: l('حي ظهرة لبن', 'Dhahrat Laban'), pitches: 1, capacity: 40, facilities: [l('ملعب خماسي', 'Five-a-side pitch')], schedule: l('الإثنين – الخميس ٤م – ٨م', 'Mon–Thu 4pm–8pm') },
  { id: 'b-sahel', academyId: 'a-sahel', name: l('المقر الرئيسي', 'Main campus'), city: l('الدمام', 'Dammam'), district: l('حي الشاطئ', 'Al Shati'), pitches: 2, capacity: 90, facilities: [l('ملعب عشب طبيعي', 'Natural grass pitch')], schedule: l('يوميًا ٤م – ٩م', 'Daily 4pm–9pm') },
  { id: 'b-suqoor', academyId: 'a-suqoor', name: l('المقر الرئيسي', 'Main campus'), city: l('جدة', 'Jeddah'), district: l('حي أبحر', 'Obhur'), pitches: 2, capacity: 70, facilities: [l('ملعب شاطئي', 'Beach pitch'), l('ملعب عشب صناعي', 'Artificial turf')], schedule: l('يوميًا ٥م – ١٠م', 'Daily 5pm–10pm') },
]

const teams: Team[] = [
  { id: 't-u13', academyId: 'a-nokhba', name: l('النخبة تحت ١٣', 'Nokhba U13'), ageGroup: 'U13', branchId: 'b-east', coachName: l('ك. عادل الحربي', 'Coach Adel Al-Harbi'), season: '2026/27', trainingDays: l('الأحد، الثلاثاء، الخميس', 'Sun, Tue, Thu'), record: { w: 7, d: 2, l: 1 }, createdAt: '2026-08-20' },
  { id: 't-u15', academyId: 'a-nokhba', name: l('النخبة تحت ١٥', 'Nokhba U15'), ageGroup: 'U15', branchId: 'b-north', coachName: l('ك. ماجد الشهري', 'Coach Majed Al-Shehri'), season: '2026/27', trainingDays: l('السبت، الإثنين، الأربعاء', 'Sat, Mon, Wed'), record: { w: 9, d: 1, l: 2 }, createdAt: '2026-08-18' },
  { id: 't-u17', academyId: 'a-nokhba', name: l('النخبة تحت ١٧', 'Nokhba U17'), ageGroup: 'U17', branchId: 'b-north', coachName: l('ك. ماجد الشهري', 'Coach Majed Al-Shehri'), season: '2026/27', trainingDays: l('الأحد، الثلاثاء، الخميس', 'Sun, Tue, Thu'), record: { w: 8, d: 3, l: 1 }, createdAt: '2026-08-18' },
  { id: 't-sahel-u17', academyId: 'a-sahel', name: l('الساحل تحت ١٧', 'Eastern Coast U17'), ageGroup: 'U17', branchId: 'b-sahel', coachName: l('ك. وليد الخالدي', 'Coach Waleed Al-Khalidi'), season: '2026/27', trainingDays: l('يوميًا', 'Daily'), record: { w: 6, d: 4, l: 2 }, createdAt: '2026-08-10' },
  { id: 't-suqoor-u17', academyId: 'a-suqoor', name: l('الصقور تحت ١٧', 'Falcons U17'), ageGroup: 'U17', branchId: 'b-suqoor', coachName: l('ك. سامي باوزير', 'Coach Sami Bawazir'), season: '2026/27', trainingDays: l('السبت – الأربعاء', 'Sat–Wed'), record: { w: 5, d: 3, l: 4 }, createdAt: '2026-08-12' },
]

type PlayerSeed = [
  id: string, ar: string, en: string, age: number, pos: Position, academyId: string, teamId: string, guardianId: string,
  status: Player['status'], visibility: Player['visibility'], consent: [boolean, boolean, boolean], foot: Player['foot'], cityAr: string, cityEn: string,
]

const playerSeeds: PlayerSeed[] = [
  ['p-salman', 'سلمان العتيبي', 'Salman Al-Otaibi', 15, 'W', 'a-nokhba', 't-u15', 'g-abdullah', 'draft', 'private', [false, false, false], 'left', 'الرياض', 'Riyadh'],
  ['p-rayan', 'ريان العتيبي', 'Rayan Al-Otaibi', 12, 'CM', 'a-nokhba', 't-u13', 'g-abdullah', 'active', 'private', [true, true, false], 'right', 'الرياض', 'Riyadh'],
  ['p-yousef', 'يوسف الحربي', 'Yousef Al-Harbi', 16, 'ST', 'a-nokhba', 't-u17', 'g-2', 'active', 'scouts', [true, true, true], 'right', 'الرياض', 'Riyadh'],
  ['p-faisal', 'فيصل الشمري', 'Faisal Al-Shammari', 14, 'CM', 'a-nokhba', 't-u15', 'g-3', 'active', 'public', [true, true, true], 'right', 'الرياض', 'Riyadh'],
  ['p-omar', 'عمر الزهراني', 'Omar Al-Zahrani', 17, 'CB', 'a-nokhba', 't-u17', 'g-4', 'active', 'scouts', [true, true, true], 'right', 'الرياض', 'Riyadh'],
  ['p-hamad', 'حمد البقمي', 'Hamad Al-Buqami', 15, 'GK', 'a-nokhba', 't-u15', 'g-5', 'active', 'public', [true, true, true], 'right', 'الخرج', 'Al Kharj'],
  ['p-rakan', 'راكان الدوسري', 'Rakan Al-Dossary', 13, 'AM', 'a-nokhba', 't-u13', 'g-6', 'active', 'scouts', [true, true, true], 'left', 'الرياض', 'Riyadh'],
  ['p-ibrahim', 'إبراهيم الفيفي', 'Ibrahim Al-Faifi', 13, 'W', 'a-nokhba', 't-u13', 'g-7', 'invited', 'private', [false, false, false], 'right', 'الرياض', 'Riyadh'],
  ['p-nawaf', 'نواف القرني', 'Nawaf Al-Qarni', 16, 'FB', 'a-sahel', 't-sahel-u17', 'g-8', 'active', 'scouts', [true, true, true], 'left', 'الخبر', 'Khobar'],
  ['p-ziyad', 'زياد المالكي', 'Ziyad Al-Malki', 17, 'ST', 'a-sahel', 't-sahel-u17', 'g-9', 'active', 'public', [true, true, true], 'right', 'الدمام', 'Dammam'],
  ['p-abdulrahman', 'عبدالرحمن السهلي', 'Abdulrahman Al-Sahli', 15, 'DM', 'a-sahel', 't-sahel-u17', 'g-10', 'active', 'scouts', [true, true, true], 'right', 'الدمام', 'Dammam'],
  ['p-hassan', 'حسن آل سالم', 'Hassan Al Salem', 16, 'AM', 'a-sahel', 't-sahel-u17', 'g-11', 'active', 'scouts', [true, true, true], 'both', 'القطيف', 'Qatif'],
  ['p-mishal', 'مشعل العمري', 'Mishal Al-Omari', 16, 'W', 'a-suqoor', 't-suqoor-u17', 'g-12', 'active', 'public', [true, true, true], 'right', 'جدة', 'Jeddah'],
  ['p-turki', 'تركي الجهني', 'Turki Al-Juhani', 14, 'ST', 'a-suqoor', 't-suqoor-u17', 'g-13', 'active', 'scouts', [true, true, true], 'left', 'ينبع', 'Yanbu'],
  ['p-bader', 'بدر الأحمدي', 'Bader Al-Ahmadi', 17, 'CM', 'a-suqoor', 't-suqoor-u17', 'g-14', 'active', 'scouts', [true, true, true], 'right', 'جدة', 'Jeddah'],
  ['p-sultan', 'سلطان الرشيدي', 'Sultan Al-Rashidi', 15, 'CB', 'a-suqoor', 't-suqoor-u17', 'g-15', 'active', 'private', [true, true, false], 'right', 'جدة', 'Jeddah'],
  ['p-mansour', 'منصور العسيري', 'Mansour Al-Asiri', 18, 'ST', 'a-suqoor', 't-suqoor-u17', 'g-16', 'active', 'public', [true, true, true], 'right', 'جدة', 'Jeddah'],
]

const BIO: Record<Position, L> = {
  GK: l('حارس هادئ تحت الضغط، يجيد التوزيع بالقدم وقراءة الكرات العرضية.', 'A composed goalkeeper under pressure with good distribution and cross reading.'),
  CB: l('مدافع قوي في الالتحامات، يبني اللعب من الخلف بثقة.', 'A strong centre-back in duels who builds play from the back with confidence.'),
  FB: l('ظهير سريع يجيد الانطلاق والعرضيات والارتداد الدفاعي.', 'A quick full-back who overlaps, crosses and recovers well.'),
  DM: l('محور يقطع الكرات وينظّم إيقاع الفريق.', 'A ball-winning anchor who controls the team’s tempo.'),
  CM: l('لاعب وسط يمتاز بالتمرير القصير والتمركز الذكي.', 'A midfielder with sharp short passing and intelligent positioning.'),
  AM: l('صانع ألعاب يرى التمريرة الحاسمة قبل الجميع.', 'A playmaker who sees the decisive pass before anyone else.'),
  W: l('جناح مهاري يجيد المراوغة في المساحات الضيقة والتسديد من خارج المنطقة.', 'A skilful winger who dribbles in tight spaces and shoots from distance.'),
  ST: l('مهاجم يتحرك بذكاء داخل المنطقة ويُنهي الفرص بالقدمين.', 'A striker with clever box movement who finishes with both feet.'),
}

const TAGS: Record<Position, L[]> = {
  GK: [l('ردود فعل', 'Reflexes'), l('توزيع', 'Distribution')],
  CB: [l('ألعاب هوائية', 'Aerial'), l('بناء اللعب', 'Build-up')],
  FB: [l('سرعة', 'Pace'), l('عرضيات', 'Crossing')],
  DM: [l('افتكاك', 'Ball winning'), l('تنظيم', 'Tempo')],
  CM: [l('تمرير', 'Passing'), l('رؤية', 'Vision')],
  AM: [l('رؤية', 'Vision'), l('تمريرة حاسمة', 'Final pass')],
  W: [l('مراوغة', 'Dribbling'), l('سرعة', 'Pace'), l('قدم يسرى', 'Left foot')],
  ST: [l('إنهاء', 'Finishing'), l('تحركات', 'Movement')],
}

function buildPlayer(s: PlayerSeed, i: number): Player {
  const [id, ar, en, age, position, academyId, teamId, guardianId, status, visibility, consent, foot, cityAr, cityEn] = s
  const r = rng(i * 7919 + age * 31)
  const matches = between(r, 10, 26)
  const isAttacker = ['ST', 'W', 'AM'].includes(position)
  const base = position === 'GK' ? { pace: 58, technique: 62, vision: 60, physical: 70, finishing: 30, defending: 74 } : null
  const attrs = base ?? {
    pace: between(r, 62, 92),
    technique: between(r, 60, 90),
    vision: between(r, 55, 88),
    physical: between(r, 55, 85),
    finishing: isAttacker ? between(r, 65, 92) : between(r, 35, 62),
    defending: ['CB', 'FB', 'DM'].includes(position) ? between(r, 70, 90) : between(r, 30, 60),
  }
  if (id === 'p-salman') Object.assign(attrs, { pace: 89, technique: 86, vision: 78, physical: 66, finishing: 80, defending: 41 })
  return {
    id,
    academyId,
    teamId,
    guardianId,
    name: l(ar, en),
    age,
    birthYear: 2026 - age,
    position,
    secondary: position === 'W' ? 'AM' : position === 'ST' ? 'W' : undefined,
    foot,
    heightCm: between(r, 158, 186) + (age > 15 ? 4 : 0),
    weightKg: between(r, 46, 74),
    city: l(cityAr, cityEn),
    jersey: between(r, 2, 30),
    bio: BIO[position],
    hue: between(r, 0, 360),
    status,
    visibility,
    consent: { profile: consent[0], publishing: consent[1], scoutVisibility: consent[2], updatedAt: consent[0] ? '2026-09-02' : null },
    stats: {
      matches,
      minutes: matches * between(r, 55, 80),
      goals: isAttacker ? between(r, 6, 19) : between(r, 0, 4),
      assists: between(r, 2, 11),
      passAcc: between(r, 72, 91),
      rating: Math.round((6.6 + r() * 1.9) * 10) / 10,
      cleanSheets: position === 'GK' ? between(r, 4, 11) : 0,
      topSpeed: Math.round((26 + r() * 6) * 10) / 10,
    },
    attributes: attrs,
    achievements: [
      { id: `${id}-a1`, title: l('أفضل لاعب في الجولة ٧', 'Player of Matchday 7'), date: '2026-10-18', kind: 'award' },
      { id: `${id}-a2`, title: l('ضمن تشكيلة منتخب المنطقة', 'Selected for the regional squad'), date: '2026-06-02', kind: 'selection' },
      { id: `${id}-a3`, title: l('٥٠ مباراة رسمية', '50 official matches'), date: '2026-03-14', kind: 'milestone' },
    ],
    development: [
      { id: `${id}-d1`, date: '2026-11-10', title: l('تقييم نهاية الربع الثاني', 'Q2 assessment'), note: l('تحسّن واضح في اتخاذ القرار في الثلث الأخير.', 'Clear improvement in final-third decision making.'), delta: { vision: 4, technique: 2 } },
      { id: `${id}-d2`, date: '2026-08-28', title: l('تقييم بداية الموسم', 'Pre-season assessment'), note: l('مستوى لياقة جيد، يحتاج عملاً على القدم الضعيفة.', 'Good fitness; needs work on the weaker foot.'), delta: { physical: 3 } },
      { id: `${id}-d3`, date: '2026-05-20', title: l('تقييم نهاية الموسم الماضي', 'End-of-season review'), note: l('من أكثر اللاعبين التزامًا بالتمارين.', 'Among the most committed players in training.'), delta: { pace: 2 } },
    ],
    videoIds: [],
    tags: TAGS[position],
    joinedAt: `${2026 - between(r, 1, 4)}-09-01`,
    featured: ['p-yousef', 'p-mishal', 'p-ziyad', 'p-faisal'].includes(id),
  }
}

const players: Player[] = playerSeeds.map(buildPlayer)

const guardians: Guardian[] = [
  { id: 'g-abdullah', name: l('عبدالله العتيبي', 'Abdullah Al-Otaibi'), relation: l('الأب', 'Father'), phoneMasked: '+966 5• ••• •412', playerIds: ['p-salman', 'p-rayan'] },
  ...playerSeeds.slice(2).map((s, i) => ({
    id: s[7],
    name: l(`ولي أمر ${s[1].split(' ')[0]}`, `${s[2].split(' ')[0]}'s guardian`),
    relation: l('الأب', 'Father'),
    phoneMasked: `+966 5• ••• •${(310 + i * 17) % 1000}`,
    playerIds: [s[0]],
  })),
]

const staff: StaffMember[] = [
  { id: 's-1', academyId: 'a-nokhba', name: l('فهد السبيعي', 'Fahad Al-Subaie'), role: 'academy_owner', emailMasked: 'f•••@nokhba-academy.example', status: 'active', teams: [], lastActive: '2026-11-29' },
  { id: 's-2', academyId: 'a-nokhba', name: l('نورة القحطاني', 'Noura Al-Qahtani'), role: 'ops_manager', emailMasked: 'n•••@nokhba-academy.example', status: 'active', teams: [], lastActive: '2026-11-29' },
  { id: 's-3', academyId: 'a-nokhba', name: l('ماجد الشهري', 'Majed Al-Shehri'), role: 'coach', emailMasked: 'm•••@nokhba-academy.example', status: 'active', teams: ['t-u15', 't-u17'], lastActive: '2026-11-28' },
  { id: 's-4', academyId: 'a-nokhba', name: l('عادل الحربي', 'Adel Al-Harbi'), role: 'coach', emailMasked: 'a•••@nokhba-academy.example', status: 'active', teams: ['t-u13'], lastActive: '2026-11-27' },
  { id: 's-5', academyId: 'a-nokhba', name: l('ريم الدوسري', 'Reem Al-Dossary'), role: 'media_manager', emailMasked: 'r•••@nokhba-academy.example', status: 'active', teams: [], lastActive: '2026-11-29' },
  { id: 's-6', academyId: 'a-nokhba', name: l('سارة المحمدي', 'Sara Al-Mohammadi'), role: 'media_manager', emailMasked: 's•••@nokhba-academy.example', status: 'invited', teams: [], lastActive: '2026-11-25' },
]

const invitations: Invitation[] = [
  { id: 'inv-ibrahim', playerId: 'p-ibrahim', guardianId: 'g-7', academyId: 'a-nokhba', teamId: 't-u13', status: 'opened', channel: 'whatsapp', sentAt: '2026-11-24', updatedAt: '2026-11-25', consentRequestId: 'cr-ibrahim' },
  { id: 'inv-rakan', playerId: 'p-rakan', guardianId: 'g-6', academyId: 'a-nokhba', teamId: 't-u13', status: 'consented', channel: 'sms', sentAt: '2026-09-01', updatedAt: '2026-09-02', consentRequestId: 'cr-rakan' },
  { id: 'inv-faisal', playerId: 'p-faisal', guardianId: 'g-3', academyId: 'a-nokhba', teamId: 't-u15', status: 'consented', channel: 'email', sentAt: '2026-08-30', updatedAt: '2026-08-31', consentRequestId: 'cr-faisal' },
]

const consentRequests: ConsentRequest[] = [
  { id: 'cr-ibrahim', playerId: 'p-ibrahim', guardianId: 'g-7', academyId: 'a-nokhba', kind: 'onboarding', title: l('موافقة الانضمام وإنشاء الملف', 'Onboarding & profile consent'), scopes: { profile: true, publishing: true, scoutVisibility: true }, status: 'pending', createdAt: '2026-11-24', respondedAt: null },
  { id: 'cr-rakan', playerId: 'p-rakan', guardianId: 'g-6', academyId: 'a-nokhba', kind: 'onboarding', title: l('موافقة الانضمام وإنشاء الملف', 'Onboarding & profile consent'), scopes: { profile: true, publishing: true, scoutVisibility: true }, status: 'granted', createdAt: '2026-09-01', respondedAt: '2026-09-02' },
  { id: 'cr-faisal', playerId: 'p-faisal', guardianId: 'g-3', academyId: 'a-nokhba', kind: 'onboarding', title: l('موافقة الانضمام وإنشاء الملف', 'Onboarding & profile consent'), scopes: { profile: true, publishing: true, scoutVisibility: true }, status: 'granted', createdAt: '2026-08-30', respondedAt: '2026-08-31' },
  { id: 'cr-rayan-pub', playerId: 'p-rayan', guardianId: 'g-abdullah', academyId: 'a-nokhba', kind: 'tournament', title: l('المشاركة في كأس موهبينو للناشئين', 'Participation in the MOHIBINO Youth Cup'), scopes: { profile: true, publishing: true, scoutVisibility: false }, status: 'pending', createdAt: '2026-11-27', respondedAt: null },
]

/** Builds the AI-suggested clips for a video from the given squad. */
export function generateClips(videoId: string, squad: string[], seed: number): Clip[] {
  const kinds: ClipKind[] = ['goal', 'dribble', 'keypass', 'assist', 'tackle', 'shot', 'save', 'recovery', 'goal']
  const r = rng(seed)
  let t = between(r, 120, 260)
  return kinds.map((kind, i) => {
    const len = between(r, 8, 18)
    const start = t
    t += len + between(r, 180, 520)
    const pid = squad[(i * 3 + seed) % Math.max(squad.length, 1)]
    const pid2 = squad[(i * 5 + seed + 1) % Math.max(squad.length, 1)]
    const playerIds = kind === 'assist' && pid2 && pid2 !== pid ? [pid, pid2] : pid ? [pid] : []
    return {
      id: `${videoId}-c${i + 1}`,
      videoId,
      start,
      end: start + len,
      kind,
      label: CLIP_KIND_LABEL[kind],
      playerIds,
      confidence: Math.round((0.62 + r() * 0.36) * 100) / 100,
      status: 'suggested',
      note: '',
      order: i,
    }
  })
}

const u15 = ['p-salman', 'p-faisal', 'p-hamad']
const u17 = ['p-yousef', 'p-omar']

const videos: Video[] = [
  { id: 'v-final', academyId: 'a-nokhba', teamId: 't-u17', title: l('نهائي دوري الناشئين — النخبة ٣ : ١ الساحل', 'Youth League final — Nokhba 3–1 Eastern Coast'), kind: 'match', opponent: l('الساحل الشرقي', 'Eastern Coast'), date: '2026-11-08', durationSec: 5520, fileName: 'final_u17_full.mp4', sizeMb: 3480, status: 'published', progress: 100, hue: 152, youtubeId: 'sim-NkF3aQ1', youtubeVisibility: 'public', publishedAt: '2026-11-10', highlightTitle: l('ملخص النهائي — أهداف ولقطات حاسمة', 'Final highlights — goals and key moments'), highlightClipIds: ['v-final-c1', 'v-final-c2', 'v-final-c4', 'v-final-c9'], attachedPlayerIds: ['p-yousef', 'p-omar', 'p-faisal'], views: 12840, createdAt: '2026-11-08' },
  { id: 'v-train', academyId: 'a-nokhba', teamId: 't-u15', title: l('حصة تدريبية — المهارات الفردية', 'Training — individual skills session'), kind: 'training', date: '2026-11-19', durationSec: 2700, fileName: 'u15_skills_1119.mp4', sizeMb: 1620, status: 'published', progress: 100, hue: 198, youtubeId: 'sim-Tr9pLm2', youtubeVisibility: 'unlisted', publishedAt: '2026-11-20', highlightTitle: l('أفضل لقطات حصة المهارات', 'Best moments from the skills session'), highlightClipIds: ['v-train-c2', 'v-train-c3'], attachedPlayerIds: ['p-faisal', 'p-hamad'], views: 2310, createdAt: '2026-11-19' },
  { id: 'v-friendly', academyId: 'a-nokhba', teamId: 't-u15', title: l('ودية تحت ١٥ — النخبة ضد صقور الحجاز', 'U15 friendly — Nokhba vs Hijaz Falcons'), kind: 'match', opponent: l('صقور الحجاز', 'Hijaz Falcons'), date: '2026-11-26', durationSec: 4800, fileName: 'u15_friendly_1126.mp4', sizeMb: 2950, status: 'review', progress: 100, hue: 42, highlightClipIds: [], attachedPlayerIds: [], createdAt: '2026-11-26' },
  { id: 'v-sahel', academyId: 'a-sahel', teamId: 't-sahel-u17', title: l('الساحل تحت ١٧ — الجولة ٩', 'Eastern Coast U17 — Matchday 9'), kind: 'match', date: '2026-11-15', durationSec: 5400, fileName: 'md9.mp4', sizeMb: 3300, status: 'published', progress: 100, hue: 198, youtubeId: 'sim-Sh7kQ0x', youtubeVisibility: 'public', publishedAt: '2026-11-16', highlightTitle: l('أبرز لقطات الجولة ٩', 'Matchday 9 highlights'), highlightClipIds: ['v-sahel-c1', 'v-sahel-c2'], attachedPlayerIds: ['p-ziyad', 'p-nawaf', 'p-hassan'], views: 8020, createdAt: '2026-11-15' },
  { id: 'v-suqoor', academyId: 'a-suqoor', teamId: 't-suqoor-u17', title: l('الصقور تحت ١٧ — ديربي جدة', 'Falcons U17 — Jeddah derby'), kind: 'match', date: '2026-11-12', durationSec: 5400, fileName: 'derby.mp4', sizeMb: 3100, status: 'published', progress: 100, hue: 42, youtubeId: 'sim-Fa2cWz8', youtubeVisibility: 'public', publishedAt: '2026-11-13', highlightTitle: l('ديربي جدة — الملخص', 'Jeddah derby — highlights'), highlightClipIds: ['v-suqoor-c1', 'v-suqoor-c3'], attachedPlayerIds: ['p-mishal', 'p-mansour', 'p-turki', 'p-bader'], views: 15400, createdAt: '2026-11-12' },
]

function reviewed(clips: Clip[], approvedIdx: number[]): Clip[] {
  return clips.map((c, i) => ({ ...c, status: approvedIdx.includes(i) ? 'approved' : 'rejected' }))
}

const clips: Clip[] = [
  ...reviewed(generateClips('v-final', u17, 3), [0, 1, 3, 8]),
  ...reviewed(generateClips('v-train', ['p-faisal', 'p-hamad'], 5), [1, 2]),
  ...generateClips('v-friendly', u15, 7),
  ...reviewed(generateClips('v-sahel', ['p-ziyad', 'p-nawaf', 'p-hassan', 'p-abdulrahman'], 2), [0, 1]),
  ...reviewed(generateClips('v-suqoor', ['p-mishal', 'p-mansour', 'p-turki', 'p-bader'], 4), [0, 2]),
]

// Attach published highlights to the players' profiles.
for (const v of videos) {
  if (v.status !== 'published') continue
  for (const pid of v.attachedPlayerIds) {
    const p = players.find((x) => x.id === pid)
    if (p && !p.videoIds.includes(v.id)) p.videoIds.push(v.id)
  }
}

const shortlists: Shortlist[] = [
  { id: 'sl-wingers', name: l('أجنحة واعدة ٢٠٢٧', 'Promising wingers 2027'), description: l('أجنحة سريعة تحت ١٧ للمتابعة في الموسم القادم', 'Fast U17 wingers to follow next season'), playerIds: ['p-mishal', 'p-nawaf'], createdAt: '2026-10-02', notes: { 'p-mishal': 'سرعة عالية في التحول' } },
  { id: 'sl-strikers', name: l('مهاجمون تحت ١٧', 'U17 strikers'), description: l('مهاجمون لبرنامج الاختبارات الشتوي', 'Strikers for the winter trial programme'), playerIds: ['p-yousef', 'p-ziyad', 'p-mansour'], createdAt: '2026-11-01', notes: {} },
]

const contactRequests: ContactRequest[] = [
  {
    id: 'req-yousef', playerId: 'p-yousef', scoutName: l('خالد المطيري', 'Khalid Al-Mutairi'), club: l('نادي المدار الرياضي', 'Al Madar Sports Club'), purpose: 'trial',
    message: 'نرغب بدعوة اللاعب لاختبارات الفريق تحت ١٨ خلال ديسمبر بحضور ولي الأمر.', status: 'pending_academy', createdAt: '2026-11-27',
    history: [{ at: '2026-11-27T10:12:00', actor: l('خالد المطيري — نادي المدار', 'Khalid Al-Mutairi — Al Madar'), action: l('أرسل طلب تواصل لغرض اختبار', 'Submitted a trial contact request'), tone: 'info' }],
  },
  {
    id: 'req-ziyad', playerId: 'p-ziyad', scoutName: l('خالد المطيري', 'Khalid Al-Mutairi'), club: l('نادي المدار الرياضي', 'Al Madar Sports Club'), purpose: 'visit',
    message: 'زيارة كشفية لحضور حصة تدريبية.', status: 'approved', createdAt: '2026-11-05',
    history: [
      { at: '2026-11-05T09:00:00', actor: l('خالد المطيري — نادي المدار', 'Khalid Al-Mutairi — Al Madar'), action: l('أرسل طلب زيارة كشفية', 'Submitted a scouting-visit request'), tone: 'info' },
      { at: '2026-11-06T13:20:00', actor: l('أكاديمية الساحل الشرقي', 'Eastern Coast Academy'), action: l('وافقت الأكاديمية وأحالت الطلب لولي الأمر', 'Academy approved and forwarded to guardian'), tone: 'ok' },
      { at: '2026-11-07T18:45:00', actor: l('ولي أمر زياد', 'Ziyad’s guardian'), action: l('وافق ولي الأمر — التنسيق عبر منسق الأكاديمية', 'Guardian approved — coordination via academy liaison'), tone: 'ok' },
    ],
  },
  {
    id: 'req-mishal', playerId: 'p-mishal', scoutName: l('خالد المطيري', 'Khalid Al-Mutairi'), club: l('نادي المدار الرياضي', 'Al Madar Sports Club'), purpose: 'trial',
    message: 'اختبار لمدة أسبوع في معسكر الفريق.', status: 'declined', createdAt: '2026-10-20',
    history: [
      { at: '2026-10-20T11:00:00', actor: l('خالد المطيري — نادي المدار', 'Khalid Al-Mutairi — Al Madar'), action: l('أرسل طلب اختبار', 'Submitted a trial request'), tone: 'info' },
      { at: '2026-10-21T10:00:00', actor: l('أكاديمية صقور الحجاز', 'Hijaz Falcons Academy'), action: l('وافقت الأكاديمية وأحالت الطلب لولي الأمر', 'Academy approved and forwarded to guardian'), tone: 'ok' },
      { at: '2026-10-23T20:10:00', actor: l('ولي أمر مشعل', 'Mishal’s guardian'), action: l('اعتذر ولي الأمر — التركيز على الدراسة هذا الفصل', 'Guardian declined — focusing on school this term'), tone: 'err' },
    ],
  },
]

const notifications: Notification[] = [
  { id: 'n-1', roles: ['academy_owner', 'ops_manager'], title: l('طلب تواصل جديد', 'New contact request'), body: l('نادي المدار يطلب التواصل بخصوص يوسف الحربي', 'Al Madar requests contact about Yousef Al-Harbi'), at: '2026-11-27T10:12:00', read: false, link: '/academy/requests', tone: 'warn' },
  { id: 'n-2', roles: ['coach'], title: l('مقاطع بانتظار المراجعة', 'Clips awaiting review'), body: l('اقترح الذكاء الاصطناعي ٩ مقاطع من ودية تحت ١٥', 'AI suggested 9 clips from the U15 friendly'), at: '2026-11-26T21:00:00', read: false, link: '/coach/clips/v-friendly', tone: 'info' },
  { id: 'n-3', roles: ['guardian'], title: l('طلب موافقة بانتظارك', 'Consent request waiting'), body: l('المشاركة في كأس موهبينو للناشئين — ريان', 'MOHIBINO Youth Cup participation — Rayan'), at: '2026-11-27T08:00:00', read: false, link: '/guardian/consent/cr-rayan-pub', tone: 'warn' },
  { id: 'n-4', roles: ['media_manager'], title: l('الملخص منشور', 'Highlight published'), body: l('تم نشر ملخص النهائي ووصل إلى ١٢٬٨٤٠ مشاهدة', 'The final highlight reached 12,840 views'), at: '2026-11-25T12:00:00', read: true, link: '/media', tone: 'ok' },
  { id: 'n-5', roles: ['scout'], title: l('تمت الموافقة على طلبك', 'Your request was approved'), body: l('زيارة كشفية — زياد المالكي', 'Scouting visit — Ziyad Al-Malki'), at: '2026-11-07T18:45:00', read: false, link: '/scout/requests', tone: 'ok' },
  { id: 'n-6', roles: ['player'], title: l('أُضيف ملخص جديد', 'New highlight added'), body: l('سيظهر ملخصك بعد موافقة ولي الأمر على النشر', 'Your highlight will appear once your guardian approves publishing'), at: '2026-11-26T09:00:00', read: false, link: '/player/videos', tone: 'info' },
  { id: 'n-7', roles: ['organizer'], title: l('اكتمل تسجيل ٦ فرق', '6 teams registered'), body: l('كأس موهبينو للناشئين — بقي مقعدان', 'MOHIBINO Youth Cup — 2 slots left'), at: '2026-11-28T15:00:00', read: false, link: '/tournament/fixtures', tone: 'info' },
  { id: 'n-8', roles: ['platform_admin', 'support'], title: l('أكاديمية بانتظار التحقق', 'Academy awaiting verification'), body: l('أكاديمية وادي المواهب — أبها', 'Talent Valley Academy — Abha'), at: '2026-11-28T09:30:00', read: false, link: '/admin/organizations', tone: 'warn' },
  { id: 'n-9', roles: ['platform_admin', 'support'], title: l('بلاغ محتوى جديد', 'New content report'), body: l('بلاغ عن تعليق على ملخص عام', 'A comment on a public highlight was reported'), at: '2026-11-28T19:10:00', read: false, link: '/admin/support', tone: 'warn' },
]

const audit: AuditEntry[] = [
  { id: 'au-1', at: '2026-11-27T10:12:00', actor: l('خالد المطيري', 'Khalid Al-Mutairi'), role: 'scout', category: 'contact', action: l('أرسل طلب تواصل', 'Submitted contact request'), target: l('يوسف الحربي', 'Yousef Al-Harbi') },
  { id: 'au-2', at: '2026-11-26T21:00:00', actor: l('نظام الذكاء الاصطناعي', 'AI pipeline'), role: 'media_manager', category: 'publish', action: l('اقترح ٩ مقاطع (بانتظار مراجعة بشرية)', 'Suggested 9 clips (pending human review)'), target: l('ودية تحت ١٥', 'U15 friendly') },
  { id: 'au-3', at: '2026-11-25T08:40:00', actor: l('ولي أمر إبراهيم', 'Ibrahim’s guardian'), role: 'guardian', category: 'consent', action: l('فتح دعوة الانضمام', 'Opened onboarding invitation'), target: l('إبراهيم الفيفي', 'Ibrahim Al-Faifi') },
  { id: 'au-4', at: '2026-11-10T16:00:00', actor: l('ريم الدوسري', 'Reem Al-Dossary'), role: 'media_manager', category: 'publish', action: l('نشر ملخصًا على يوتيوب (محاكاة)', 'Published highlight to YouTube (simulated)'), target: l('نهائي دوري الناشئين', 'Youth League final') },
  { id: 'au-5', at: '2026-11-07T18:45:00', actor: l('ولي أمر زياد', 'Ziyad’s guardian'), role: 'guardian', category: 'contact', action: l('وافق على طلب تواصل', 'Approved contact request'), target: l('زياد المالكي', 'Ziyad Al-Malki') },
  { id: 'au-6', at: '2026-10-23T20:10:00', actor: l('ولي أمر مشعل', 'Mishal’s guardian'), role: 'guardian', category: 'contact', action: l('رفض طلب تواصل', 'Declined contact request'), target: l('مشعل العمري', 'Mishal Al-Omari') },
  { id: 'au-7', at: '2026-09-02T19:00:00', actor: l('ولي أمر راكان', 'Rakan’s guardian'), role: 'guardian', category: 'consent', action: l('منح موافقة الملف والنشر والظهور للكشافين', 'Granted profile, publishing and scout visibility'), target: l('راكان الدوسري', 'Rakan Al-Dossary') },
  { id: 'au-8', at: '2026-11-28T09:30:00', actor: l('هيفاء الزهراني', 'Haifa Al-Zahrani'), role: 'platform_admin', category: 'account', action: l('فتحت طلب تحقق', 'Opened a verification case'), target: l('أكاديمية وادي المواهب', 'Talent Valley Academy') },
]

const nokhbaTeams = [
  { id: 'tt-1', name: l('النخبة تحت ١٥', 'Nokhba U15'), academyId: 'a-nokhba', group: 'A' },
  { id: 'tt-2', name: l('الساحل تحت ١٥', 'Eastern Coast U15'), academyId: 'a-sahel', group: 'A' },
  { id: 'tt-3', name: l('صقور الحجاز تحت ١٥', 'Falcons U15'), academyId: 'a-suqoor', group: 'A' },
  { id: 'tt-4', name: l('وادي المواهب تحت ١٥', 'Talent Valley U15'), academyId: 'a-wadi', group: 'A' },
  { id: 'tt-5', name: l('أكاديمية الأفق', 'Al Ofoq Academy'), group: 'B' },
  { id: 'tt-6', name: l('أكاديمية النجوم الصاعدة', 'Rising Stars Academy'), group: 'B' },
  { id: 'tt-7', name: l('أكاديمية الريم', 'Al Reem Academy'), group: 'B' },
  { id: 'tt-8', name: l('أكاديمية الشروق', 'Al Shorouq Academy'), group: 'B' },
]

const venue = l('ملاعب موهبينو — الرياض', 'MOHIBINO Fields — Riyadh')

const tournaments: Tournament[] = [
  {
    id: 'tr-cup', name: l('كأس موهبينو للناشئين ٢٠٢٦', 'MOHIBINO Youth Cup 2026'), city: l('الرياض', 'Riyadh'), venue, start: '2026-12-17', end: '2026-12-21', ageGroup: 'U15',
    format: 'groups_knockout', status: 'registration', teams: nokhbaTeams, hue: 160,
    about: l('بطولة شتوية للفئات السنية تجمع أفضل أكاديميات المملكة، مع تصوير كامل للمباريات وملخصات للاعبين بموافقة أولياء الأمور.', 'A winter youth tournament bringing together leading academies, with full match filming and player highlights published with guardian consent.'),
    sponsors: [l('شريك المعدات', 'Equipment partner'), l('شريك الضيافة', 'Hospitality partner')],
    featuredPlayerIds: ['p-faisal', 'p-hamad'],
    fixtures: [
      { id: 'fx-1', round: l('المجموعة أ — الجولة ١', 'Group A — Round 1'), home: 'tt-1', away: 'tt-2', date: '2026-12-17', time: '16:00', venue },
      { id: 'fx-2', round: l('المجموعة أ — الجولة ١', 'Group A — Round 1'), home: 'tt-3', away: 'tt-4', date: '2026-12-17', time: '18:00', venue },
      { id: 'fx-3', round: l('المجموعة ب — الجولة ١', 'Group B — Round 1'), home: 'tt-5', away: 'tt-6', date: '2026-12-17', time: '20:00', venue },
      { id: 'fx-4', round: l('المجموعة ب — الجولة ١', 'Group B — Round 1'), home: 'tt-7', away: 'tt-8', date: '2026-12-18', time: '16:00', venue },
      { id: 'fx-5', round: l('المجموعة أ — الجولة ٢', 'Group A — Round 2'), home: 'tt-1', away: 'tt-3', date: '2026-12-18', time: '18:00', venue },
      { id: 'fx-6', round: l('المجموعة أ — الجولة ٢', 'Group A — Round 2'), home: 'tt-2', away: 'tt-4', date: '2026-12-18', time: '20:00', venue },
      { id: 'fx-7', round: l('نصف النهائي', 'Semi-final'), home: 'tt-1', away: 'tt-6', date: '2026-12-20', time: '18:00', venue },
      { id: 'fx-8', round: l('النهائي', 'Final'), home: 'tt-1', away: 'tt-2', date: '2026-12-21', time: '20:00', venue },
    ],
  },
  {
    id: 'tr-east', name: l('بطولة الشرقية الشتوية', 'Eastern Winter Championship'), city: l('الدمام', 'Dammam'), venue: l('ملعب الشاطئ', 'Shati Stadium'), start: '2026-01-10', end: '2026-01-14', ageGroup: 'U17',
    format: 'knockout', status: 'completed', hue: 198, teams: nokhbaTeams.slice(0, 4), about: l('بطولة خروج المغلوب للفئة تحت ١٧.', 'A U17 knockout tournament.'), sponsors: [], featuredPlayerIds: ['p-ziyad', 'p-yousef'],
    fixtures: [
      { id: 'fe-1', round: l('نصف النهائي', 'Semi-final'), home: 'tt-1', away: 'tt-4', date: '2026-01-12', time: '17:00', venue: l('ملعب الشاطئ', 'Shati Stadium'), score: [2, 0] },
      { id: 'fe-2', round: l('نصف النهائي', 'Semi-final'), home: 'tt-2', away: 'tt-3', date: '2026-01-12', time: '19:30', venue: l('ملعب الشاطئ', 'Shati Stadium'), score: [3, 2] },
      { id: 'fe-3', round: l('النهائي', 'Final'), home: 'tt-2', away: 'tt-1', date: '2026-01-14', time: '20:00', venue: l('ملعب الشاطئ', 'Shati Stadium'), score: [1, 2] },
    ],
  },
]

const tickets: Ticket[] = [
  { id: 'TK-1042', subject: l('تعذّر رفع فيديو أكبر من ٤ جيجابايت', 'Cannot upload video larger than 4 GB'), org: l('أكاديمية الساحل الشرقي', 'Eastern Coast Academy'), priority: 'high', status: 'open', createdAt: '2026-11-28', category: l('الفيديو', 'Video') },
  { id: 'TK-1039', subject: l('ولي أمر لم يستلم رمز التحقق', 'Guardian did not receive OTP'), org: l('أكاديمية النخبة للمواهب', 'Al Nokhba Talent Academy'), priority: 'medium', status: 'in_progress', createdAt: '2026-11-27', category: l('الحسابات', 'Accounts') },
  { id: 'TK-1031', subject: l('طلب تعديل باقة الاشتراك', 'Request to change subscription plan'), org: l('أكاديمية صقور الحجاز', 'Hijaz Falcons Academy'), priority: 'low', status: 'resolved', createdAt: '2026-11-20', category: l('الفوترة', 'Billing') },
  { id: 'TK-1028', subject: l('خطأ في تعرّف الذكاء الاصطناعي على رقم القميص', 'AI misidentified a jersey number'), org: l('أكاديمية النخبة للمواهب', 'Al Nokhba Talent Academy'), priority: 'medium', status: 'open', createdAt: '2026-11-18', category: l('الذكاء الاصطناعي', 'AI') },
]

const reports: ModerationReport[] = [
  { id: 'MR-220', target: l('تعليق على ملخص ديربي جدة', 'Comment on the Jeddah derby highlight'), reason: l('لغة مسيئة', 'Abusive language'), reporter: l('ولي أمر', 'A guardian'), status: 'open', createdAt: '2026-11-28', severity: 'high' },
  { id: 'MR-219', target: l('ملف كشّاف غير موثّق', 'Unverified scout profile'), reason: l('انتحال صفة نادٍ', 'Impersonating a club'), reporter: l('أكاديمية الساحل الشرقي', 'Eastern Coast Academy'), status: 'open', createdAt: '2026-11-26', severity: 'high' },
  { id: 'MR-214', target: l('صورة غلاف أكاديمية', 'Academy cover image'), reason: l('حقوق صورة', 'Image rights'), reporter: l('مستخدم', 'A user'), status: 'dismissed', createdAt: '2026-11-15', severity: 'low' },
]

const organizations: Organization[] = [
  { id: 'a-nokhba', name: academies[0].name, kind: 'academy', city: academies[0].city, plan: 'pro', status: 'active', aiMinutesUsed: 742, aiMinutesQuota: 1200, members: 238, joinedAt: '2025-02-11' },
  { id: 'a-sahel', name: academies[1].name, kind: 'academy', city: academies[1].city, plan: 'elite', status: 'active', aiMinutesUsed: 1860, aiMinutesQuota: 3000, members: 186, joinedAt: '2025-04-02' },
  { id: 'a-suqoor', name: academies[2].name, kind: 'academy', city: academies[2].city, plan: 'starter', status: 'active', aiMinutesUsed: 288, aiMinutesQuota: 300, members: 134, joinedAt: '2025-09-19' },
  { id: 'a-wadi', name: academies[3].name, kind: 'academy', city: academies[3].city, plan: 'starter', status: 'pending', aiMinutesUsed: 0, aiMinutesQuota: 300, members: 51, joinedAt: '2026-11-27' },
  { id: 'c-madar', name: l('نادي المدار الرياضي', 'Al Madar Sports Club'), kind: 'club', city: l('الرياض', 'Riyadh'), plan: 'club', status: 'active', aiMinutesUsed: 0, aiMinutesQuota: 0, members: 6, joinedAt: '2025-06-01' },
  { id: 'c-rimal', name: l('نادي الرمال', 'Al Rimal Club'), kind: 'club', city: l('الأحساء', 'Al Ahsa'), plan: 'club', status: 'active', aiMinutesUsed: 0, aiMinutesQuota: 0, members: 3, joinedAt: '2026-03-12' },
  { id: 'o-events', name: l('موهبينو للفعاليات', 'MOHIBINO Events'), kind: 'organizer', city: l('الرياض', 'Riyadh'), plan: 'event', status: 'active', aiMinutesUsed: 410, aiMinutesQuota: 2000, members: 9, joinedAt: '2025-01-05' },
]

const coachNotes: CoachNote[] = [
  { id: 'cn-1', playerId: 'p-salman', author: l('ك. ماجد الشهري', 'Coach Majed Al-Shehri'), date: '2026-11-26', category: 'technical', text: 'مراوغة ممتازة في الثلث الأخير، يحتاج لرفع الرأس قبل التمرير.', rating: 4 },
  { id: 'cn-2', playerId: 'p-faisal', author: l('ك. ماجد الشهري', 'Coach Majed Al-Shehri'), date: '2026-11-24', category: 'tactical', text: 'تمركز ذكي بين الخطوط، تحسن ملحوظ في التحول الدفاعي.', rating: 4 },
  { id: 'cn-3', playerId: 'p-hamad', author: l('ك. ماجد الشهري', 'Coach Majed Al-Shehri'), date: '2026-11-20', category: 'mental', text: 'قيادة صوتية جيدة للدفاع خلال الودية.', rating: 5 },
  { id: 'cn-4', playerId: 'p-yousef', author: l('ك. ماجد الشهري', 'Coach Majed Al-Shehri'), date: '2026-11-18', category: 'physical', text: 'يحتاج لبرنامج قوة للجزء العلوي لتحسين الالتحامات.', rating: 3 },
]

export function createSeed(): AppState {
  // Deep-clone so resets never share references with the module constants.
  return structuredClone({
    version: STATE_VERSION,
    role: 'academy_owner',
    orgId: 'a-nokhba',
    demoState: 'normal',
    onboardingDone: false,
    academies,
    branches,
    teams,
    players,
    guardians,
    staff,
    invitations,
    consentRequests,
    videos,
    clips,
    shortlists,
    compare: ['p-yousef', 'p-ziyad'],
    contactRequests,
    notifications,
    audit,
    tournaments,
    tickets,
    reports,
    organizations,
    coachNotes,
    experience: { playerOnboarded: false, goals: [], seenMoments: [], watchlist: [{ playerId: 'p-ziyad', remindOn: '2026-12-03' }], scoutNotes: { 'p-yousef': 'إنهاء هادئ داخل المنطقة، يحتاج متابعة في مباراة ضغط عالٍ.' } },
  } satisfies AppState)
}
