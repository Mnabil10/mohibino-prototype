import type {
  Assignment,
  ConsentScope,
  ConsentScopeState,
  ConsentText,
  Exercise,
  FamilyReport,
  FamilyReportListItem,
  GuardianLink,
  InvitePreview,
  MediaLink,
  Me,
  Note,
  NotificationItem,
  OtpChallenge,
  AttendanceStatus,
  Foot,
  Player,
  Position,
  Progress,
  Rating,
  RosterEntry,
  Skills,
  TrainingSession,
  ReelItem,
  Report,
  ReviewItem,
  SubmissionQueueItem,
  UploadSession,
} from './types'

/** An error answer from the API (`{error: {code, message, details}}`), or a network failure (status 0). */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: Record<string, unknown>
  constructor(status: number, code: string, message: string, details: Record<string, unknown> = {}) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

export const isAuthError = (e: unknown) => e instanceof ApiError && e.status === 401

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

export interface ApiClientOptions {
  baseUrl: string
  getToken: () => string | null
  /** Called on 401 (expired, revoked by "log out everywhere", or unknown token). */
  onUnauthorized: (code: string) => void
  fetchImpl?: typeof fetch
}

export function createApi(options: ApiClientOptions) {
  const doFetch = (...args: Parameters<typeof fetch>) => (options.fetchImpl ?? globalThis.fetch)(...args)

  async function request<T>(method: Method, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
    const headers: Record<string, string> = { accept: 'application/json' }
    const token = options.getToken()
    if (token) headers.authorization = `Bearer ${token}`
    if (body !== undefined) headers['content-type'] = 'application/json'
    let res: Response
    try {
      res = await doFetch(`${options.baseUrl}/v1${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal, credentials: 'omit' })
    } catch (error) {
      if ((error as Error).name === 'AbortError') throw error
      throw new ApiError(0, 'network', 'No connection to the server')
    }
    if (res.status === 204) return undefined as T
    const text = await res.text()
    let json: unknown
    try {
      json = text ? JSON.parse(text) : undefined
    } catch {
      json = undefined
    }
    if (!res.ok) {
      const err = (json as { error?: { code?: string; message?: string; details?: Record<string, unknown> } } | undefined)?.error
      const apiError = new ApiError(res.status, err?.code ?? `http_${res.status}`, err?.message ?? res.statusText, err?.details ?? {})
      if (res.status === 401 && token) options.onUnauthorized(apiError.code)
      throw apiError
    }
    return json as T
  }

  const get = <T>(path: string, signal?: AbortSignal) => request<T>('GET', path, undefined, signal)
  const post = <T>(path: string, body?: unknown, signal?: AbortSignal) => request<T>('POST', path, body ?? {}, signal)
  const patch = <T>(path: string, body: unknown) => request<T>('PATCH', path, body)
  const put = <T>(path: string, body: unknown) => request<T>('PUT', path, body)

  return {
    baseUrl: options.baseUrl,
    /** Absolute URL of a private media path returned by the API (for <video src>). */
    mediaUrl: (link: MediaLink) => `${options.baseUrl}${link.contentPath}`,

    // Auth
    requestOtp: (phone: string) => post<OtpChallenge>('/auth/otp/request', { phone, channelConsent: true }),
    verifyOtp: (challengeId: string, phone: string, code: string) => post<{ token: string; user: Me['user'] }>('/auth/otp/verify', { challengeId, phone, code }),
    me: (signal?: AbortSignal) => get<Me>('/me', signal),
    setName: (name: string) => patch<{ user: Me['user'] }>('/me', { name }),
    logoutAll: () => post<void>('/auth/logout-all'),

    // Invitations
    invite: (token: string, signal?: AbortSignal) => get<{ invite: InvitePreview }>(`/invites/${encodeURIComponent(token)}`, signal),
    acceptInvite: (token: string) => post<{ linkId: string; player: { id: string; displayName: string; academyId: string } }>('/invites/accept', { token }),

    // Academy
    createAcademy: (name: string, city?: string) => post<{ academy: { id: string; name: string } }>('/academies', { name, ...(city ? { city } : {}) }),
    players: (academyId: string, signal?: AbortSignal) => get<{ players: (Player & { consent: Record<ConsentScope, ConsentScopeState> })[] }>(`/academies/${academyId}/players`, signal),
    teams: (academyId: string, signal?: AbortSignal) => get<{ teams: { id: string; name: string; ageGroup: string | null }[] }>(`/academies/${academyId}/teams`, signal),
    createTeam: (academyId: string, name: string, ageGroup: string) => post<{ team: { id: string } }>(`/academies/${academyId}/teams`, { name, ageGroup }),
    addPlayer: (academyId: string, body: { displayName: string; birthYear: number; teamId?: string; defaultNumber?: number; guardianPhone: string }) =>
      post<{ player: Player; invite: { url: string; linkId: string; expiresAt: string } }>(`/academies/${academyId}/players`, body),
    player: (playerId: string, signal?: AbortSignal) =>
      get<{ player: Player; viewerRole: 'staff' | 'guardian'; consent: Record<ConsentScope, ConsentScopeState>; guardians?: (GuardianLink & { phone: string; inviteExpired: boolean })[] }>(`/players/${playerId}`, signal),
    updatePlayer: (playerId: string, body: { position?: Position | null; preferredFoot?: Foot | null }) => patch<{ player: Player }>(`/players/${playerId}`, body),
    reinvite: (playerId: string, linkId: string) => post<{ invite: { url: string; expiresAt: string } }>(`/players/${playerId}/guardians/${linkId}/invite`),

    // Consent
    consentTexts: (signal?: AbortSignal) => get<{ texts: Record<ConsentScope, ConsentText> }>('/consent/texts', signal),
    consent: (playerId: string, signal?: AbortSignal) => get<{ consent: Record<ConsentScope, ConsentScopeState> }>(`/players/${playerId}/consent`, signal),
    setConsent: (playerId: string, scope: ConsentScope, action: 'grant' | 'withdraw', textVersion: number) => post<unknown>(`/players/${playerId}/consent`, { scope, action, textVersion }),

    // Media and uploads
    uploadInstructions: (signal?: AbortSignal) => get<{ otherChildren: { ar: string; en: string } }>('/media/upload-instructions', signal),
    startTrainingUpload: (playerId: string, body: UploadStart & { caption?: string }) => post<{ upload: UploadSession; resumed?: boolean }>(`/players/${playerId}/training-clips/uploads`, body),
    startSubmissionUpload: (assignmentId: string, body: UploadStart & { idempotencyKey: string }) =>
      post<{ upload: UploadSession; resumed?: boolean; submission: { id: string; attemptNo: number } }>(`/assignments/${assignmentId}/submissions/uploads`, body),
    uploadStatus: (uploadId: string) => get<{ upload: UploadSession; completedParts: { partNumber: number; size: number }[] }>(`/uploads/${uploadId}`),
    partUrls: (uploadId: string, partNumbers: number[]) => post<{ parts: { partNumber: number; url: string }[] }>(`/uploads/${uploadId}/part-urls`, { partNumbers }),
    completeUpload: (uploadId: string) => post<{ upload: UploadSession; asset: { id: string; status: string; durationS?: number } }>(`/uploads/${uploadId}/complete`),
    abortUpload: (uploadId: string) => post<void>(`/uploads/${uploadId}/abort`),
    reviewQueue: (academyId: string, signal?: AbortSignal) => get<{ items: ReviewItem[] }>(`/academies/${academyId}/review-queue`, signal),
    trainingClips: (playerId: string, signal?: AbortSignal) => get<{ items: ReviewItem[] }>(`/players/${playerId}/training-clips`, signal),
    reviewClip: (assetId: string, body: { decision: 'approve' | 'reject'; otherChildrenCheck: OtherChildrenCheck; note?: string }) => post<unknown>(`/media/${assetId}/review`, body),
    reel: (playerId: string, signal?: AbortSignal) => get<{ items: ReelItem[] }>(`/players/${playerId}/reel`, signal),

    // Exercises
    exercises: (academyId: string, signal?: AbortSignal) => get<{ exercises: Exercise[] }>(`/academies/${academyId}/exercises`, signal),
    assign: (playerId: string, body: { exerciseId: string; dueOn: string; coachNote?: string }) => post<{ assignment: Assignment }>(`/players/${playerId}/assignments`, body),
    assignments: (playerId: string, signal?: AbortSignal) => get<{ assignments: Assignment[] }>(`/players/${playerId}/assignments`, signal),
    cancelAssignment: (id: string) => post<unknown>(`/assignments/${id}/cancel`),
    submissionQueue: (academyId: string, signal?: AbortSignal) => get<{ items: SubmissionQueueItem[] }>(`/academies/${academyId}/submissions`, signal),
    reviewSubmission: (id: string, body: { outcome: 'done' | 'redo'; rubric?: 'needs_work' | 'good' | 'excellent'; note: string }) => post<{ assignment: Assignment }>(`/submissions/${id}/review`, body),

    // Notes
    notes: (playerId: string, signal?: AbortSignal) => get<{ notes: Note[] }>(`/players/${playerId}/notes`, signal),
    addNote: (playerId: string, body: { category: string; body: string; visibility: 'staff_only' | 'shared_with_family'; rating?: string }) => post<{ note: Note }>(`/players/${playerId}/notes`, body),

    // Reports
    reports: (playerId: string, signal?: AbortSignal) => get<{ reports: (Report | FamilyReportListItem)[] }>(`/players/${playerId}/reports`, signal),
    draftReport: (playerId: string, year: number, month: number) => post<{ report: Report }>(`/players/${playerId}/reports`, { year, month }),
    staffReport: (id: string, signal?: AbortSignal) => get<{ report: Report; reads: { userId: string; name: string | null; firstReadAt: string }[] }>(`/reports/${id}`, signal),
    familyReport: (id: string, signal?: AbortSignal) => get<{ report: FamilyReport; firstReadAt: string }>(`/reports/${id}`, signal),
    updateReport: (id: string, body: { summary?: string; strengths?: string; nextStep?: string }) => patch<{ report: Report }>(`/reports/${id}`, body),
    refreshReport: (id: string) => post<{ report: Report }>(`/reports/${id}/refresh`),
    sendReport: (id: string) => post<{ sent: boolean; report: Report }>(`/reports/${id}/send`),

    // Player card, ratings and attendance
    progress: (playerId: string, signal?: AbortSignal) => get<Progress>(`/players/${playerId}/progress`, signal),
    ratings: (playerId: string, signal?: AbortSignal) => get<{ ratings: Rating[] }>(`/players/${playerId}/ratings`, signal),
    saveRating: (playerId: string, body: { year: number; month: number } & Skills) => put<{ rating: Rating }>(`/players/${playerId}/ratings`, body),
    sessions: (academyId: string, teamId: string, signal?: AbortSignal) => get<{ sessions: TrainingSession[] }>(`/academies/${academyId}/sessions?teamId=${encodeURIComponent(teamId)}`, signal),
    openSession: (academyId: string, teamId: string, date: string) => post<{ session: TrainingSession }>(`/academies/${academyId}/sessions`, { teamId, date }),
    session: (id: string, signal?: AbortSignal) => get<{ session: TrainingSession; team: { id: string; name: string }; roster: RosterEntry[] }>(`/sessions/${id}`, signal),
    saveAttendance: (id: string, marks: { playerId: string; status: AttendanceStatus }[]) => put<{ session: TrainingSession; roster: RosterEntry[] }>(`/sessions/${id}/attendance`, { marks }),

    // Notifications
    notifications: (cursor?: string, signal?: AbortSignal) => get<{ items: NotificationItem[]; unread: number; nextCursor: string | null }>(`/notifications${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`, signal),
    unreadCount: (signal?: AbortSignal) => get<{ unread: number }>('/notifications/unread-count', signal),
    markRead: (id: string) => post<{ unread: number }>(`/notifications/${id}/read`),
    markAllRead: () => post<{ unread: number }>('/notifications/read-all'),
  }
}

export type Api = ReturnType<typeof createApi>
export type OtherChildrenCheck = 'none_visible' | 'visible_with_permission' | 'visible_not_permitted'
export interface UploadStart {
  sizeBytes: number
  contentType: string
  fingerprint: string
  otherChildrenAck: true
}
