/** Response shapes of the pilot API (mohibino-backend docs/API.md). Only the fields the app uses. */

export type Role = 'owner' | 'coach'

export interface Me {
  user: { id: string; phone: string; name: string | null; otpChannel: 'telegram' | null }
  academies: { id: string; name: string; role: Role; timezone: string | null }[]
  children: { id: string; displayName: string; academyId: string; academyName: string }[]
  pendingInvites: number
}

export interface OtpChallenge {
  challengeId: string
  channel: 'telegram' | 'console'
  delivery: 'sent' | 'unknown'
  expiresAt: string
  resendAfterSeconds: number
}

export interface InvitePreview {
  academyName: string
  phone: string
  expiresAt: string
}

export interface MediaLink {
  contentPath: string
  expiresAt: string
}

export interface Player {
  id: string
  academyId: string
  displayName: string
  birthYear: number
  teamId: string | null
  defaultNumber: number | null
  position?: Position | null
  preferredFoot?: Foot | null
}

export type Position = 'goalkeeper' | 'defender' | 'midfielder' | 'forward'
export type Foot = 'right' | 'left' | 'both'

export interface GuardianLink {
  id: string
  status: 'invited' | 'pending_approval' | 'active' | 'revoked'
  invitePhone?: string
}

export interface ConsentScopeState {
  granted: boolean
  current: boolean
  needsReconsent: boolean
  version: number | null
  revision: number | null
  at: string | null
}

export type ConsentScope = 'profile' | 'ai_match_processing' | 'publishing' | 'scout_visibility'

export interface ConsentText {
  version: number
  revision: number
  requiredRevision: number
  legalReview: 'pending'
  available: boolean
  hash: string
  ar: string
  en: string
}

export interface UploadSession {
  uploadId: string
  mediaAssetId: string
  status: 'active' | 'completing' | 'completed' | 'aborted' | 'expired'
  partSize: number
  partCount: number
  sizeBytes: number
  expiresAt: string
}

export interface Asset {
  id: string
  playerId: string
  caption: string | null
  status: string
  reviewStatus?: 'pending_review' | 'approved' | 'rejected' | 'not_applicable'
  durationS: number | null
  createdAt: string
  reviewNote?: string | null
  otherChildrenCheck?: string | null
}

export type ReviewItem = Asset & MediaLink

export interface ReelItem extends MediaLink {
  kind: 'clip' | 'asset'
  source: 'ai_match_clip' | 'manual_training_clip'
  id: string
  date: string
  title: string | null
  durationS: number | null
  label: string
}

export interface Exercise {
  id: string
  titleAr: string
  titleEn: string
  instructionsAr: string
  instructionsEn: string
  category: string
  durationMin: number | null
  reps: number | null
  shared: boolean
}

export interface Submission {
  id: string
  attemptNo: number
  status: 'uploading' | 'submitted' | 'reviewed' | 'abandoned'
  outcome: 'done' | 'redo' | null
  rubric: string | null
  reviewNote: string | null
  reviewedAt: string | null
  submittedAt: string | null
  /** No link while the video is still uploading or consent is missing. */
  video: { status: string; durationS: number | null } & Partial<MediaLink>
}

export interface Assignment {
  id: string
  playerId: string
  status: 'assigned' | 'submitted' | 'reviewed' | 'cancelled'
  dueOn: string
  coachNote: string | null
  exercise: Pick<Exercise, 'titleAr' | 'titleEn' | 'instructionsAr' | 'instructionsEn' | 'category' | 'durationMin' | 'reps'>
  attemptCount: number
  maxAttempts: number
  attemptsLeft?: number
  submissions?: Submission[]
}

export interface SubmissionQueueItem {
  id: string
  attemptNo: number
  submittedAt: string
  player: { id: string; displayName: string }
  assignment: Assignment
  video: MediaLink & { durationS: number | null }
}

export interface Note {
  id: string
  category: string
  body: string
  rating: string | null
  visibility?: 'staff_only' | 'shared_with_family'
  authorName: string | null
  createdAt: string
}

export interface ReportFacts {
  clips: { trainingApproved: number; matchApproved: number }
  exercises: { assigned: number; videosSubmitted: number; reviewed: number; done: number; redo: number; rubric: { needs_work: number; good: number; excellent: number } }
  sharedNotes: { category: string; body: string }[]
  attendance: { tracked: false } | ({ tracked: true } & AttendanceSummary)
  /** Missing on reports made before the player card existed. */
  rating?: { overall: number; change: number | null; skills: Skills } | null
}

/* ------------------------------------------------- player card (mohibino-backend docs/PLAYER_CARD.md) ------------------------------------------------- */

export const SKILLS = ['speed', 'passing', 'shooting', 'dribbling', 'fitness', 'discipline'] as const
export type Skill = (typeof SKILLS)[number]
export type Skills = Record<Skill, number>
export type LevelKey = 'start' | 'bronze' | 'silver' | 'gold' | 'diamond'
export type BadgeKey = 'first_exercise' | 'four_week_streak' | 'coach_excellent' | 'full_attendance_month' | 'improved_five' | 'redo_then_done'
export type AttendanceStatus = 'present' | 'absent' | 'excused'

export interface AttendanceSummary {
  present: number
  absent: number
  excused: number
  rate: number | null
}

export interface Progress {
  player: { id: string; displayName: string; initials: string; position: Position | null; preferredFoot: Foot | null; number: number | null; team: string | null; academyName: string }
  card: {
    year: number
    month: number
    overall: number
    skills: Skills
    previous: { year: number; month: number; overall: number } | null
    change: number | null
    mostImproved: Skill | null
    ratedByName: string | null
    ratedAt: string
  } | null
  level: { current: LevelKey; next: LevelKey | null; requirements: { key: 'approved_exercises' | 'good_attendance_months' | 'committed_months_in_a_row'; current: number; target: number; met: boolean }[] }
  stats: { approvedExercises: number; goodAttendanceMonths: number; longestCommittedRun: number; attendanceThisMonth: AttendanceSummary }
  badges: { key: BadgeKey; earned: boolean }[]
}

export interface Rating {
  id: string
  year: number
  month: number
  skills: Skills
  overall: number
  ratedByName: string | null
  updatedAt: string
}

export interface TrainingSession {
  id: string
  academyId: string
  teamId: string
  sessionDate: string
  present?: number
  absent?: number
  excused?: number
}

export interface RosterEntry {
  playerId: string
  displayName: string
  defaultNumber: number | null
  consent: boolean
  status: AttendanceStatus | null
}

/** What a guardian receives: the snapshot frozen when the report was sent. */
export interface FamilyReport {
  reportId: string
  academyName: string
  playerName: string
  year: number
  month: number
  timezone: string
  version: number
  summary: string | null
  strengths: string | null
  nextStep: string | null
  facts: ReportFacts
}

export interface FamilyReportListItem {
  id: string
  year: number
  month: number
  version: number
  sentAt: string
  superseded: boolean
  readAt: string | null
}

export interface Report {
  id: string
  playerId: string
  year: number
  month: number
  timezone: string
  version: number
  status?: 'draft' | 'sent'
  summary: string | null
  strengths: string | null
  nextStep: string | null
  facts: ReportFacts
  supersedesId?: string | null
  superseded?: boolean
  sentAt?: string | null
}

export interface NotificationItem {
  id: string
  kind: 'exercise_assigned' | 'exercise_submitted' | 'exercise_reviewed' | 'clips_approved' | 'note_shared' | 'report_sent' | 'guardian_request'
  academyId: string
  playerId: string | null
  entityType: string
  entityId: string
  count: number
  data: Record<string, string | number | boolean | null>
  readAt: string | null
  createdAt: string
  updatedAt: string
}
