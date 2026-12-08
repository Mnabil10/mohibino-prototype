import type { L } from './i18n'
import type { RoleId } from './roles'

export type Position = 'GK' | 'CB' | 'FB' | 'DM' | 'CM' | 'AM' | 'W' | 'ST'
export type Foot = 'right' | 'left' | 'both'
export type Visibility = 'public' | 'scouts' | 'private'
export type PlayerStatus = 'draft' | 'invited' | 'active' | 'paused'

export type Academy = {
  id: string
  name: L
  short: L
  city: L
  founded: number
  verified: boolean
  hue: number
  about: L
  sports: L[]
  plan: AcademyPlan
  website: string
  playersCount: number
  coachesCount: number
  honours: L[]
  status: 'active' | 'pending' | 'suspended'
}

export type Branch = {
  id: string
  academyId: string
  name: L
  city: L
  district: L
  pitches: number
  capacity: number
  facilities: L[]
  schedule: L
}

export type Team = {
  id: string
  academyId: string
  name: L
  ageGroup: string
  branchId: string
  coachName: L
  season: string
  trainingDays: L
  record: { w: number; d: number; l: number }
  createdAt: string
}

export type Attributes = {
  pace: number
  technique: number
  vision: number
  physical: number
  finishing: number
  defending: number
}

export type PlayerStats = {
  matches: number
  minutes: number
  goals: number
  assists: number
  passAcc: number
  rating: number
  cleanSheets: number
  topSpeed: number
}

export type Achievement = { id: string; title: L; date: string; kind: 'award' | 'milestone' | 'selection' }
export type DevEntry = { id: string; date: string; title: L; note: L; delta: Partial<Attributes> }

export type Consent = {
  profile: boolean
  publishing: boolean
  scoutVisibility: boolean
  updatedAt: string | null
  /** First grant, and the last yearly renewal. Consent lapses one year after the later of the two. */
  grantedAt?: string | null
  renewedAt?: string | null
}

export type Player = {
  id: string
  academyId: string
  teamId: string
  guardianId: string
  name: L
  age: number
  birthYear: number
  position: Position
  secondary?: Position
  foot: Foot
  heightCm: number
  weightKg: number
  city: L
  jersey: number
  bio: L
  hue: number
  status: PlayerStatus
  visibility: Visibility
  consent: Consent
  stats: PlayerStats
  attributes: Attributes
  achievements: Achievement[]
  development: DevEntry[]
  videoIds: string[]
  tags: L[]
  joinedAt: string
  featured?: boolean
}

export type Guardian = { id: string; name: L; relation: L; phoneMasked: string; playerIds: string[] }

export type StaffMember = {
  id: string
  academyId: string
  name: L
  role: RoleId
  emailMasked: string
  status: 'active' | 'invited'
  teams: string[]
  lastActive: string
}

export type Invitation = {
  id: string
  playerId: string
  guardianId: string
  academyId: string
  teamId: string
  status: 'sent' | 'opened' | 'consented' | 'declined' | 'expired'
  channel: 'sms' | 'whatsapp' | 'email'
  sentAt: string
  updatedAt: string
  consentRequestId: string
}

export type ConsentScopes = { profile: boolean; publishing: boolean; scoutVisibility: boolean }

export type ConsentRequest = {
  id: string
  playerId: string
  guardianId: string
  academyId: string
  kind: 'onboarding' | 'publishing' | 'tournament'
  title: L
  scopes: ConsentScopes
  status: 'pending' | 'granted' | 'partial' | 'declined'
  createdAt: string
  respondedAt: string | null
}

export type VideoStatus = 'processing' | 'review' | 'editing' | 'ready' | 'published'

export type Video = {
  id: string
  academyId: string
  teamId: string
  title: L
  kind: 'match' | 'training'
  opponent?: L
  date: string
  durationSec: number
  fileName: string
  sizeMb: number
  status: VideoStatus
  progress: number
  hue: number
  youtubeId?: string
  youtubeVisibility?: 'public' | 'unlisted'
  publishedAt?: string
  highlightTitle?: L
  highlightClipIds: string[]
  attachedPlayerIds: string[]
  views?: number
  createdAt: string
}

export type ClipKind = 'goal' | 'assist' | 'dribble' | 'keypass' | 'tackle' | 'save' | 'shot' | 'recovery'

export type Clip = {
  id: string
  videoId: string
  start: number
  end: number
  kind: ClipKind
  label: L
  playerIds: string[]
  confidence: number
  /** `withdrawn`: every player it featured had their guardian withdraw profile consent — it leaves every reel. */
  status: 'suggested' | 'approved' | 'rejected' | 'withdrawn'
  note: string
  order: number
}

/** A home drill in the academy's small library. */
export type Drill = {
  id: string
  title: L
  focus: keyof Attributes
  howTo: L
  target: L
  minutes: number
}

/**
 * A drill a coach assigns to a player. The player films the proof on a phone; the coach reviews it.
 * Proof videos are private to the player's circle (academy staff, the player, the guardian) and are never published.
 */
/** The family shared the full profile with one club's scouts until a date — even while the profile is private. */
export type ProfileShare = { id: string; playerId: string; orgId: string; createdAt: string; expiresOn: string; revokedAt?: string }

/** A scout opened the full profile. Shown to the family as "who viewed your child's profile". */
export type ProfileView = { id: string; playerId: string; orgId: string; viewer: L; at: string; via: 'share' | 'scout_visibility' }

/** A simulated AI read of a drill video: a suggestion for the coach, never shown to the family. */
export type DrillAiCheck = { reps: number; suggestedStars: number; confidence: number; note: L }

/** Moving a child's profile to another academy. Asked by the family, accepted by the receiving academy. */
export type TransferRequest = {
  id: string
  playerId: string
  fromAcademyId: string
  toAcademyId: string
  requestedAt: string
  requestedBy: L
  /** What moves with the child. Match clips never move: they show other academies' children. */
  carry: { notes: boolean; drills: boolean }
  status: 'pending' | 'accepted' | 'declined' | 'cancelled'
  decidedAt?: string
  toTeamId?: string
}

/** One academy plan priced per active player, or the two-month pilot before it. */
export type AcademyPlan = 'pilot' | 'academy'

/** The monthly family report a coach sends to the guardian: the month's reel clips, drills and coach notes, computed live. */
export type FamilyReport = {
  id: string
  playerId: string
  /** YYYY-MM */
  month: string
  sentAt: string
  sentBy: L
  /** The coach's personal message for the family. */
  message: string
  readAt?: string
}

export type DrillAssignment = {
  id: string
  drillId: string
  playerId: string
  assignedBy: L
  assignedAt: string
  dueOn: string
  /** Why the coach chose this drill — usually a line from a coach note or the weakest skill. */
  reason: L
  status: 'assigned' | 'submitted' | 'reviewed' | 'withdrawn'
  submission?: { at: string; fileName: string; sizeMb: number; ai?: DrillAiCheck }
  review?: { at: string; stars: number; comment: string; /** What the AI suggested when the coach reviewed, if anything. */ aiStars?: number }
}

export type Shortlist = { id: string; name: L; description: L; playerIds: string[]; createdAt: string; notes: Record<string, string> }

export type ContactStatus = 'pending_academy' | 'pending_guardian' | 'approved' | 'declined'

export type ContactEvent = { at: string; actor: L; action: L; tone: 'info' | 'ok' | 'warn' | 'err' }

export type ContactRequest = {
  id: string
  playerId: string
  scoutName: L
  club: L
  purpose: 'trial' | 'visit' | 'partnership' | 'tournament'
  message: string
  status: ContactStatus
  createdAt: string
  history: ContactEvent[]
}

export type Notification = {
  id: string
  roles: RoleId[]
  title: L
  body: L
  at: string
  read: boolean
  link: string
  tone: 'info' | 'ok' | 'warn'
}

export type AuditEntry = {
  id: string
  at: string
  actor: L
  role: RoleId
  category: 'consent' | 'contact' | 'publish' | 'access' | 'account' | 'moderation' | 'development'
  action: L
  target: L
}

export type Fixture = {
  id: string
  round: L
  home: string
  away: string
  date: string
  time: string
  venue: L
  score?: [number, number]
}

export type Tournament = {
  id: string
  name: L
  city: L
  venue: L
  start: string
  end: string
  ageGroup: string
  format: 'groups_knockout' | 'league' | 'knockout'
  status: 'draft' | 'registration' | 'live' | 'completed'
  teams: { id: string; name: L; academyId?: string; group: string }[]
  fixtures: Fixture[]
  featuredPlayerIds: string[]
  hue: number
  about: L
  sponsors: L[]
}

export type Ticket = {
  id: string
  subject: L
  org: L
  priority: 'low' | 'medium' | 'high'
  status: 'open' | 'in_progress' | 'resolved'
  createdAt: string
  category: L
}

export type ModerationReport = {
  id: string
  target: L
  reason: L
  reporter: L
  status: 'open' | 'actioned' | 'dismissed'
  createdAt: string
  severity: 'low' | 'medium' | 'high'
}

export type Organization = {
  id: string
  name: L
  kind: 'academy' | 'club' | 'organizer'
  city: L
  plan: AcademyPlan | 'club' | 'event'
  status: 'active' | 'pending' | 'suspended'
  aiMinutesUsed: number
  aiMinutesQuota: number
  members: number
  joinedAt: string
}

export type CoachNote = {
  id: string
  playerId: string
  author: L
  date: string
  category: 'technical' | 'tactical' | 'physical' | 'mental'
  text: string
  rating: number
}

/** Experience-layer state added by the cinematic redesign. */
export type ExperienceState = {
  playerOnboarded: boolean
  goals: (keyof Attributes)[]
  /** Spotlight Moments already shown (shown once, replayable from the screen). */
  seenMoments: string[]
  /** Scout watchlist with follow-up reminder dates. */
  watchlist: { playerId: string; remindOn: string }[]
  /** Scout evaluation notebook entries keyed by player. */
  scoutNotes: Record<string, string>
}

export type DemoState = 'normal' | 'loading' | 'empty' | 'error' | 'denied'

export type AppState = {
  version: number
  role: RoleId
  orgId: string
  /** Prototype toggle: show features deferred from the paid-academy MVP (scouts, tournaments, media studio, admin). */
  showLater?: boolean
  demoState: DemoState
  onboardingDone: boolean
  academies: Academy[]
  branches: Branch[]
  teams: Team[]
  players: Player[]
  guardians: Guardian[]
  staff: StaffMember[]
  invitations: Invitation[]
  consentRequests: ConsentRequest[]
  videos: Video[]
  clips: Clip[]
  shortlists: Shortlist[]
  compare: string[]
  contactRequests: ContactRequest[]
  notifications: Notification[]
  audit: AuditEntry[]
  tournaments: Tournament[]
  tickets: Ticket[]
  reports: ModerationReport[]
  organizations: Organization[]
  coachNotes: CoachNote[]
  drills: Drill[]
  drillAssignments: DrillAssignment[]
  familyReports: FamilyReport[]
  profileShares: ProfileShare[]
  profileViews: ProfileView[]
  transferRequests: TransferRequest[]
  experience: ExperienceState
}
