/**
 * In-memory stand-in for the pilot API, for UI tests only. It follows the contracts in
 * mohibino-backend docs/API.md closely enough to drive the screens; the real API has its own tests.
 * Phones use +999 (no country) and every name is fictional.
 */
export const API = 'http://api.test'
export const CODE = '424242'

type Role = 'owner' | 'coach'
type Json = Record<string, unknown>
interface User { id: string; phone: string; name: string | null }
interface Link { id: string; playerId: string; phone: string; userId: string | null; status: 'invited' | 'active' | 'revoked'; token: string }
interface Asset { id: string; playerId: string; caption: string | null; reviewStatus: 'pending_review' | 'approved' | 'rejected'; createdAt: string; quarantined: boolean; status?: 'ready' | 'failed' | 'uploading' }
interface Sub { id: string; assignmentId: string; attemptNo: number; status: 'uploading' | 'submitted' | 'reviewed'; outcome: 'done' | 'redo' | null; reviewNote: string | null; submittedAt: string | null }
interface Assignment { id: string; playerId: string; exerciseId: string; status: 'assigned' | 'submitted' | 'reviewed' | 'cancelled'; dueOn: string; coachNote: string | null; attemptCount: number }
interface Report { id: string; playerId: string; year: number; month: number; version: number; status: 'draft' | 'sent'; summary: string | null; strengths: string | null; nextStep: string | null; sentAt: string | null; reads: { userId: string; firstReadAt: string }[] }
interface Notif { id: string; userId: string; kind: string; academyId: string; playerId: string | null; entityType: string; entityId: string; count: number; readAt: string | null; createdAt: string; updatedAt: string; group: string }
interface Upload { id: string; userId: string; kind: 'training' | 'submission'; playerId: string; assignmentId?: string; subId?: string; caption?: string; fingerprint: string; sizeBytes: number; partSize: number; parts: Map<number, number>; status: 'active' | 'completed'; assetId: string }

const now = () => new Date().toISOString()
const FACTS = (b: FakeBackend, playerId: string) => ({
  clips: { trainingApproved: b.assets.filter((a) => a.playerId === playerId && a.reviewStatus === 'approved' && !a.quarantined).length, matchApproved: 0 },
  exercises: {
    assigned: b.assignments.filter((a) => a.playerId === playerId && a.status !== 'cancelled').length,
    videosSubmitted: b.subs.filter((s) => b.assignments.find((a) => a.id === s.assignmentId)?.playerId === playerId && s.status !== 'uploading').length,
    reviewed: b.subs.filter((s) => b.assignments.find((a) => a.id === s.assignmentId)?.playerId === playerId && s.status === 'reviewed').length,
    done: b.subs.filter((s) => b.assignments.find((a) => a.id === s.assignmentId)?.playerId === playerId && s.outcome === 'done').length,
    redo: b.subs.filter((s) => b.assignments.find((a) => a.id === s.assignmentId)?.playerId === playerId && s.outcome === 'redo').length,
    rubric: { needs_work: 0, good: 0, excellent: 0 },
  },
  sharedNotes: b.notes.filter((n) => n.playerId === playerId && n.visibility === 'shared_with_family').map((n) => ({ category: n.category, body: n.body })),
  attendance: { tracked: false },
})

const EXERCISES = [
  { id: 'ex-1', titleAr: 'تنطيط الكرة', titleEn: 'Ball juggling', instructionsAr: 'نطّط الكرة ٢٠ مرة.', instructionsEn: 'Juggle the ball 20 times.', category: 'ball_control', durationMin: 10, reps: 20, shared: true },
]

export class FakeBackend {
  seq = 0
  users: User[] = []
  tokens = new Map<string, string>()
  expiredTokens = new Set<string>()
  academies: { id: string; name: string; timezone: string; members: { userId: string; role: Role }[] }[] = []
  players: { id: string; academyId: string; displayName: string; birthYear: number; teamId: string | null; defaultNumber: number | null }[] = []
  links: Link[] = []
  consent = new Map<string, { granted: boolean; at: string }>()
  assets: Asset[] = []
  assignments: Assignment[] = []
  subs: Sub[] = []
  notes: { id: string; playerId: string; category: string; body: string; visibility: string; authorId: string; createdAt: string }[] = []
  reports: Report[] = []
  ratings: { playerId: string; year: number; month: number; skills: Record<string, number>; updatedAt: string }[] = []
  notifs: Notif[] = []
  uploads = new Map<string, Upload>()
  /** Every request, for assertions ("no request for the other child"). */
  calls: { method: string; path: string; token: string | null }[] = []
  /** Paths answered with an error: `fail.set('/me', {status: 500, code: 'boom'})`. Matched by prefix. */
  fail = new Map<string, { status: number; code: string }>()
  /** Paths whose response waits until released, to test late responses. */
  private holds = new Map<string, Promise<void>>()
  /** Storage PUTs answered 403 once (an expired presigned URL). */
  expireNextPartPut = false

  id(prefix: string) {
    return `${prefix}-${++this.seq}`
  }

  hold(pathPrefix: string): () => void {
    let release!: () => void
    this.holds.set(pathPrefix, new Promise<void>((r) => (release = r)))
    return () => {
      this.holds.delete(pathPrefix)
      release()
    }
  }

  // ---------- setup helpers ----------
  user(phone: string, name: string | null = null) {
    const existing = this.users.find((u) => u.phone === phone)
    if (existing) return existing
    const u = { id: this.id('user'), phone, name }
    this.users.push(u)
    return u
  }
  tokenFor(phone: string) {
    const u = this.user(phone)
    const token = this.id('tok')
    this.tokens.set(token, u.id)
    return token
  }
  academy(name: string, ownerPhone: string, coachPhone?: string) {
    const a = { id: this.id('acad'), name, timezone: 'Africa/Cairo', members: [{ userId: this.user(ownerPhone, 'Owner').id, role: 'owner' as Role }] }
    if (coachPhone) a.members.push({ userId: this.user(coachPhone, 'Coach Fictional').id, role: 'coach' })
    this.academies.push(a)
    return a
  }
  player(academyId: string, displayName: string, guardianPhone: string, opts: { linked?: boolean; consent?: boolean } = {}) {
    const p = { id: this.id('player'), academyId, displayName, birthYear: 2015, teamId: null, defaultNumber: 7 }
    this.players.push(p)
    const link: Link = { id: this.id('link'), playerId: p.id, phone: guardianPhone, userId: null, status: 'invited', token: this.id('invite') }
    if (opts.linked) {
      link.userId = this.user(guardianPhone).id
      link.status = 'active'
    }
    this.links.push(link)
    if (opts.consent) this.consent.set(p.id, { granted: true, at: now() })
    return { player: p, link }
  }
  approvedClip(playerId: string, caption: string) {
    const a: Asset = { id: this.id('asset'), playerId, caption, reviewStatus: 'approved', createdAt: now(), quarantined: false }
    this.assets.push(a)
    return a
  }

  // ---------- access ----------
  private staffRole(userId: string, academyId: string) {
    return this.academies.find((a) => a.id === academyId)?.members.find((m) => m.userId === userId)?.role ?? null
  }
  private isGuardian(userId: string, playerId: string) {
    return this.links.some((l) => l.playerId === playerId && l.userId === userId && l.status === 'active')
  }
  private viewer(userId: string, playerId: string): 'staff' | 'guardian' | null {
    const p = this.players.find((x) => x.id === playerId)
    if (!p) return null
    if (this.staffRole(userId, p.academyId)) return 'staff'
    if (this.isGuardian(userId, playerId)) return 'guardian'
    return null
  }
  private consented(playerId: string) {
    return !!this.consent.get(playerId)?.granted
  }
  private consentState(playerId: string) {
    const c = this.consent.get(playerId)
    const profile = { granted: !!c?.granted, current: !!c?.granted, needsReconsent: false, version: c ? 1 : null, revision: c ? 2 : null, at: c?.at ?? null }
    const off = { granted: false, current: false, needsReconsent: false, version: null, revision: null, at: null }
    return { profile, ai_match_processing: off, publishing: off, scout_visibility: off }
  }
  private notify(userIds: string[], kind: string, academyId: string, playerId: string | null, entityType: string, entityId: string, group = `${kind}:${playerId}`) {
    for (const userId of userIds) {
      const open = this.notifs.find((n) => n.userId === userId && n.group === group && !n.readAt)
      if (open && kind !== 'report_sent') {
        open.count += 1
        open.entityId = entityId
        open.updatedAt = now()
        continue
      }
      this.notifs.unshift({ id: this.id('notif'), userId, kind, academyId, playerId, entityType, entityId, count: 1, readAt: null, createdAt: now(), updatedAt: now(), group: kind === 'report_sent' ? `${group}:${entityId}` : group })
    }
  }
  private guardianIds(playerId: string) {
    return this.links.filter((l) => l.playerId === playerId && l.status === 'active' && l.userId).map((l) => l.userId!)
  }

  // ---------- fetch ----------
  fetch = async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url)
    const method = (init.method ?? 'GET').toUpperCase()
    if (url.host === 'storage.test') return this.storage(url, method, init)
    const path = url.pathname.replace(/^\/v1/, '') + url.search
    const auth = new Headers(init.headers).get('authorization')
    const token = auth?.replace(/^Bearer /, '') ?? null
    this.calls.push({ method, path, token })
    for (const [prefix, wait] of this.holds) if (path.startsWith(prefix)) await wait
    if (init.signal?.aborted) throw new DOMException('Aborted', 'AbortError')
    for (const [prefix, f] of this.fail) if (path.startsWith(prefix)) return this.err(f.status, f.code)
    const body = init.body ? (JSON.parse(String(init.body)) as Json) : {}
    try {
      return this.route(method, url.pathname.replace(/^\/v1/, ''), url.searchParams, body, token)
    } catch (e) {
      if (e instanceof Response) return e
      throw e
    }
  }

  private json(status: number, data?: unknown) {
    return new Response(data === undefined ? null : JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } })
  }
  private err(status: number, code: string, details: Json = {}) {
    return this.json(status, { error: { code, message: code, details } })
  }

  private storage(url: URL, method: string, init: RequestInit) {
    const [, , uploadId, n] = url.pathname.split('/')
    const up = this.uploads.get(uploadId)
    if (method !== 'PUT' || !up) return Promise.resolve(new Response(null, { status: 404 }))
    if (this.expireNextPartPut) {
      this.expireNextPartPut = false
      return Promise.resolve(new Response(null, { status: 403 }))
    }
    up.parts.set(Number(n), (init.body as Blob).size)
    return Promise.resolve(new Response(null, { status: 200 }))
  }

  private route(method: string, path: string, q: URLSearchParams, body: Json, token: string | null): Response {
    const seg = path.split('/').filter(Boolean)
    const is = (m: string, pattern: string) => {
      if (m !== method) return false
      const p = pattern.split('/').filter(Boolean)
      return p.length === seg.length && p.every((x, i) => x.startsWith(':') || x === seg[i])
    }

    // Public
    if (is('POST', '/auth/otp/request')) return this.json(202, { challengeId: this.id('ch'), channel: 'console', delivery: 'sent', expiresAt: new Date(Date.now() + 300_000).toISOString(), resendAfterSeconds: 60 })
    if (is('POST', '/auth/otp/verify')) {
      if (body.code !== CODE) return this.err(400, 'invalid_code', { attemptsLeft: 4 })
      const u = this.user(String(body.phone))
      const t = this.id('tok')
      this.tokens.set(t, u.id)
      return this.json(200, { token: t, user: { ...u, otpChannel: 'telegram' } })
    }
    if (is('GET', '/invites/:token')) {
      const l = this.links.find((x) => x.token === seg[1] && x.status === 'invited')
      if (!l) return this.err(404, 'not_found')
      const a = this.academies.find((x) => x.id === this.players.find((p) => p.id === l.playerId)!.academyId)!
      return this.json(200, { invite: { academyName: a.name, phone: `${l.phone.slice(0, 4)}•••${l.phone.slice(-3)}`, expiresAt: new Date(Date.now() + 86400_000).toISOString() } })
    }
    if (is('GET', '/consent/texts')) {
      const t = { version: 1, revision: 2, requiredRevision: 2, legalReview: 'pending', available: true, hash: 'h', ar: 'نص موافقة تجريبي.', en: 'Draft consent text for the pilot.' }
      return this.json(200, { texts: { profile: t, ai_match_processing: t, publishing: { available: false }, scout_visibility: { available: false } } })
    }
    if (is('GET', '/media/upload-instructions')) return this.json(200, { otherChildren: { ar: 'لا تصوّر أطفالًا بلا إذن.', en: 'Do not film children without permission.' } })

    // Authenticated
    if (!token) return this.err(401, 'unauthorized')
    if (this.expiredTokens.has(token)) return this.err(401, 'session_expired')
    const userId = this.tokens.get(token)
    if (!userId) return this.err(401, 'session_revoked')
    const me = this.users.find((u) => u.id === userId)!

    if (is('GET', '/me')) {
      const academies = this.academies.filter((a) => a.members.some((m) => m.userId === userId)).map((a) => ({ id: a.id, name: a.name, role: this.staffRole(userId, a.id), timezone: a.timezone }))
      const children = this.links
        .filter((l) => l.userId === userId && l.status === 'active')
        .map((l) => {
          const p = this.players.find((x) => x.id === l.playerId)!
          return { id: p.id, displayName: p.displayName, academyId: p.academyId, academyName: this.academies.find((a) => a.id === p.academyId)!.name }
        })
      const pendingInvites = this.links.filter((l) => l.phone === me.phone && l.status === 'invited').length
      return this.json(200, { user: { ...me, otpChannel: 'telegram' }, academies, children, pendingInvites })
    }
    if (is('POST', '/auth/logout-all')) {
      for (const [t, u] of this.tokens) if (u === userId) this.tokens.delete(t)
      return this.json(204)
    }
    if (is('POST', '/invites/accept')) {
      const l = this.links.find((x) => x.token === body.token && x.status === 'invited')
      if (!l) return this.err(404, 'not_found')
      if (l.phone !== me.phone) return this.err(403, 'phone_mismatch')
      l.userId = userId
      l.status = 'active'
      const p = this.players.find((x) => x.id === l.playerId)!
      return this.json(200, { linkId: l.id, player: { id: p.id, displayName: p.displayName, academyId: p.academyId } })
    }

    // Academy (staff)
    if (seg[0] === 'academies' && seg[1]) {
      const role = this.staffRole(userId, seg[1])
      if (!role) return this.err(403, 'forbidden')
      if (is('GET', '/academies/:id/players')) return this.json(200, { players: this.players.filter((p) => p.academyId === seg[1]).map((p) => ({ ...p, consent: this.consentState(p.id) })) })
      if (is('GET', '/academies/:id/teams')) return this.json(200, { teams: [] })
      if (is('GET', '/academies/:id/exercises')) return this.json(200, { exercises: EXERCISES })
      if (is('POST', '/academies/:id/players')) {
        const { player, link } = this.player(seg[1], String(body.displayName), String(body.guardianPhone))
        return this.json(201, { player, invite: { url: `http://app.test/#/invite/${link.token}`, linkId: link.id, expiresAt: now() } })
      }
      if (is('GET', '/academies/:id/review-queue'))
        return this.json(200, { items: this.assets.filter((a) => a.reviewStatus === 'pending_review' && !a.quarantined && this.players.find((p) => p.id === a.playerId)?.academyId === seg[1]).map((a) => this.assetView(a)) })
      if (is('GET', '/academies/:id/submissions'))
        return this.json(200, {
          items: this.subs
            .filter((s) => s.status === 'submitted')
            .map((s) => {
              const a = this.assignments.find((x) => x.id === s.assignmentId)!
              const p = this.players.find((x) => x.id === a.playerId)!
              return { id: s.id, attemptNo: s.attemptNo, submittedAt: s.submittedAt, player: { id: p.id, displayName: p.displayName }, assignment: this.assignmentView(a, false), video: { contentPath: `/v1/media/content/sub-${s.id}`, expiresAt: now(), durationS: 12 } }
            })
            .filter((x) => this.players.find((p) => p.id === x.player.id)?.academyId === seg[1]),
        })
    }

    // Player scoped
    if (seg[0] === 'players' && seg[1]) {
      const playerId = seg[1]
      const viewer = this.viewer(userId, playerId)
      if (!viewer) return this.err(403, 'forbidden')
      const p = this.players.find((x) => x.id === playerId)!
      const needConsent = () => {
        if (!this.consented(playerId)) throw this.err(403, 'consent_required')
      }
      if (is('GET', '/players/:id'))
        return this.json(200, {
          player: p,
          viewerRole: viewer,
          consent: this.consentState(playerId),
          ...(viewer === 'staff' ? { guardians: this.links.filter((l) => l.playerId === playerId).map((l) => ({ id: l.id, status: l.status, phone: l.phone, inviteExpired: false })) } : {}),
        })
      if (is('GET', '/players/:id/consent')) return this.json(200, { consent: this.consentState(playerId) })
      if (is('POST', '/players/:id/consent')) {
        if (viewer !== 'guardian') return this.err(403, 'forbidden')
        if (body.action === 'grant') this.consent.set(playerId, { granted: true, at: now() })
        else {
          this.consent.set(playerId, { granted: false, at: now() })
          for (const a of this.assets) if (a.playerId === playerId) a.quarantined = true
          for (const a of this.assignments) if (a.playerId === playerId && a.status === 'assigned') a.status = 'cancelled'
        }
        return this.json(200, { consent: this.consentState(playerId) })
      }
      if (is('GET', '/players/:id/progress')) {
        if (!this.consented(playerId)) return this.err(409, 'consent_required')
        const p = this.players.find((x) => x.id === playerId)!
        const mine = this.ratings.filter((r) => r.playerId === playerId).sort((a, b) => b.year * 12 + b.month - (a.year * 12 + a.month))
        const avg = (s: Record<string, number>) => Math.round(Object.values(s).reduce((x, y) => x + y, 0) / 6)
        const r = mine[0]
        const approved = this.subs.filter((s) => this.assignments.find((a) => a.id === s.assignmentId)?.playerId === playerId && s.outcome === 'done').length
        return this.json(200, {
          player: { id: p.id, displayName: p.displayName, initials: p.displayName.slice(0, 1), position: null, preferredFoot: null, number: p.defaultNumber, team: null, academyName: this.academies.find((a) => a.id === p.academyId)!.name },
          card: r ? { year: r.year, month: r.month, overall: avg(r.skills), skills: r.skills, previous: mine[1] ? { year: mine[1].year, month: mine[1].month, overall: avg(mine[1].skills) } : null, change: mine[1] ? avg(r.skills) - avg(mine[1].skills) : null, mostImproved: null, ratedByName: 'Coach Fictional', ratedAt: r.updatedAt } : null,
          level: { current: approved >= 5 ? 'bronze' : 'start', next: approved >= 5 ? 'silver' : 'bronze', requirements: [{ key: 'approved_exercises', current: approved, target: approved >= 5 ? 12 : 5, met: false }] },
          stats: { approvedExercises: approved, goodAttendanceMonths: 0, longestCommittedRun: 0, attendanceThisMonth: { present: 0, absent: 0, excused: 0, rate: null } },
          badges: [{ key: 'first_exercise', earned: approved > 0 }, { key: 'coach_excellent', earned: false }],
        })
      }
      if (is('GET', '/players/:id/ratings')) {
        if (!this.consented(playerId)) return this.json(200, { ratings: [] })
        return this.json(200, { ratings: this.ratings.filter((r) => r.playerId === playerId).map((r) => ({ id: `${r.playerId}-${r.year}-${r.month}`, year: r.year, month: r.month, skills: r.skills, overall: Math.round(Object.values(r.skills).reduce((x, y) => x + y, 0) / 6), ratedByName: 'Coach Fictional', updatedAt: r.updatedAt })) })
      }
      if (is('PUT', '/players/:id/ratings')) {
        if (viewer !== 'staff') return this.err(403, 'forbidden')
        needConsent()
        const { year, month, ...skills } = body as Record<string, number>
        const existing = this.ratings.find((r) => r.playerId === playerId && r.year === year && r.month === month)
        if (existing) Object.assign(existing, { skills, updatedAt: now() })
        else this.ratings.push({ playerId, year: year!, month: month!, skills, updatedAt: now() })
        return this.json(existing ? 200 : 201, { rating: { year, month, skills } })
      }
      if (is('GET', '/players/:id/reel')) {
        if (!this.consented(playerId)) return this.json(200, { items: [] })
        return this.json(200, {
          items: this.assets
            .filter((a) => a.playerId === playerId && a.reviewStatus === 'approved' && !a.quarantined)
            .map((a) => ({ kind: 'asset', source: 'manual_training_clip', id: a.id, date: a.createdAt, title: a.caption, durationS: 10, label: 'training', contentPath: `/v1/media/content/${a.id}`, expiresAt: now() })),
        })
      }
      if (is('GET', '/players/:id/training-clips')) return this.json(200, { items: this.assets.filter((a) => a.playerId === playerId && !a.quarantined).map((a) => this.assetView(a)) })
      if (is('POST', '/players/:id/training-clips/uploads')) {
        needConsent()
        return this.json(201, { upload: this.startUpload(userId, 'training', playerId, body) })
      }
      if (is('GET', '/players/:id/assignments')) return this.json(200, { assignments: this.assignments.filter((a) => a.playerId === playerId).map((a) => this.assignmentView(a, true)) })
      if (is('POST', '/players/:id/assignments')) {
        needConsent()
        const a: Assignment = { id: this.id('asg'), playerId, exerciseId: String(body.exerciseId), status: 'assigned', dueOn: String(body.dueOn), coachNote: (body.coachNote as string) ?? null, attemptCount: 0 }
        this.assignments.push(a)
        this.notify(this.guardianIds(playerId), 'exercise_assigned', p.academyId, playerId, 'exercise_assignment', a.id)
        return this.json(201, { assignment: this.assignmentView(a, true) })
      }
      if (is('GET', '/players/:id/notes'))
        return this.json(200, {
          notes: this.notes
            .filter((n) => n.playerId === playerId && (viewer === 'staff' || n.visibility === 'shared_with_family'))
            .map((n) => ({ id: n.id, category: n.category, body: n.body, rating: null, authorName: 'Coach Fictional', createdAt: n.createdAt, ...(viewer === 'staff' ? { visibility: n.visibility } : {}) })),
        })
      if (is('POST', '/players/:id/notes')) {
        needConsent()
        const n = { id: this.id('note'), playerId, category: String(body.category), body: String(body.body), visibility: String(body.visibility), authorId: userId, createdAt: now() }
        this.notes.push(n)
        if (n.visibility === 'shared_with_family') this.notify(this.guardianIds(playerId), 'note_shared', p.academyId, playerId, 'coach_note', n.id)
        return this.json(201, { note: n })
      }
      if (is('GET', '/players/:id/reports')) {
        const mine = this.reports.filter((r) => r.playerId === playerId)
        if (viewer === 'staff') return this.json(200, { reports: mine.map((r) => this.reportView(r)) })
        return this.json(200, {
          reports: mine.filter((r) => r.status === 'sent').map((r) => ({ id: r.id, year: r.year, month: r.month, version: r.version, sentAt: r.sentAt, superseded: mine.some((o) => o.status === 'sent' && o.year === r.year && o.month === r.month && o.version > r.version), readAt: r.reads.find((x) => x.userId === userId)?.firstReadAt ?? null })),
        })
      }
      if (is('POST', '/players/:id/reports')) {
        needConsent()
        const y = Number(body.year)
        const m = Number(body.month)
        const draft = this.reports.find((r) => r.playerId === playerId && r.year === y && r.month === m && r.status === 'draft')
        if (draft) return this.json(200, { report: this.reportView(draft) })
        const version = this.reports.filter((r) => r.playerId === playerId && r.year === y && r.month === m).length + 1
        const r: Report = { id: this.id('rep'), playerId, year: y, month: m, version, status: 'draft', summary: null, strengths: null, nextStep: null, sentAt: null, reads: [] }
        this.reports.push(r)
        return this.json(201, { report: this.reportView(r) })
      }
    }

    if (is('GET', '/uploads/:id') || is('POST', '/uploads/:id/part-urls') || is('POST', '/uploads/:id/complete')) {
      const up = this.uploads.get(seg[1])
      if (!up || up.userId !== userId) return this.err(404, 'not_found')
      if (!this.consented(up.playerId)) return this.err(403, 'consent_withdrawn')
      const view = () => ({ uploadId: up.id, mediaAssetId: up.assetId, status: up.status, partSize: up.partSize, partCount: Math.ceil(up.sizeBytes / up.partSize), sizeBytes: up.sizeBytes, expiresAt: now() })
      if (method === 'GET') return this.json(200, { upload: view(), completedParts: [...up.parts].map(([partNumber, size]) => ({ partNumber, size })) })
      if (seg[2] === 'part-urls') return this.json(200, { parts: (body.partNumbers as number[]).map((n) => ({ partNumber: n, url: `http://storage.test/part/${up.id}/${n}` })) })
      const missing = Array.from({ length: view().partCount }, (_, i) => i + 1).filter((n) => !up.parts.has(n))
      if (missing.length) return this.err(409, 'parts_missing', { missing })
      up.status = 'completed'
      if (up.kind === 'training') {
        this.assets.push({ id: up.assetId, playerId: up.playerId, caption: up.caption ?? null, reviewStatus: 'pending_review', createdAt: now(), quarantined: false })
      } else {
        const s = this.subs.find((x) => x.id === up.subId)!
        s.status = 'submitted'
        s.submittedAt = now()
        const a = this.assignments.find((x) => x.id === up.assignmentId)!
        a.status = 'submitted'
        const p = this.players.find((x) => x.id === a.playerId)!
        const staff = this.academies.find((x) => x.id === p.academyId)!.members.map((m) => m.userId)
        this.notify(staff, 'exercise_submitted', p.academyId, p.id, 'exercise_submission', s.id, `exercise_submitted:${p.academyId}`)
      }
      return this.json(200, { upload: view(), asset: { id: up.assetId, status: 'ready', durationS: 12 } })
    }

    if (is('POST', '/assignments/:id/submissions/uploads')) {
      const a = this.assignments.find((x) => x.id === seg[1])
      if (!a || !this.isGuardian(userId, a.playerId)) return this.err(403, 'forbidden')
      if (!this.consented(a.playerId)) return this.err(403, 'consent_required')
      if (a.status !== 'assigned') return this.err(409, 'assignment_closed')
      const existing = [...this.uploads.values()].find((u) => u.assignmentId === a.id && u.status === 'active' && u.fingerprint === body.fingerprint)
      if (existing) return this.json(200, { upload: this.uploadView(existing), resumed: true, submission: { id: existing.subId, attemptNo: a.attemptCount } })
      a.attemptCount += 1
      const s: Sub = { id: this.id('sub'), assignmentId: a.id, attemptNo: a.attemptCount, status: 'uploading', outcome: null, reviewNote: null, submittedAt: null }
      this.subs.push(s)
      const up = this.startUpload(userId, 'submission', a.playerId, body, { assignmentId: a.id, subId: s.id })
      return this.json(201, { upload: up, submission: { id: s.id, attemptNo: s.attemptNo } })
    }

    if (is('POST', '/media/:id/review')) {
      const asset = this.assets.find((x) => x.id === seg[1])
      const p = asset && this.players.find((x) => x.id === asset.playerId)
      if (!asset || !p || !this.staffRole(userId, p.academyId)) return this.err(404, 'not_found')
      if (body.decision === 'approve' && body.otherChildrenCheck === 'visible_not_permitted') return this.err(422, 'other_child_not_permitted')
      asset.reviewStatus = body.decision === 'approve' ? 'approved' : 'rejected'
      if (asset.reviewStatus === 'approved') this.notify(this.guardianIds(p.id), 'clips_approved', p.academyId, p.id, 'player', p.id)
      return this.json(200, { asset: this.assetView(asset) })
    }

    if (is('POST', '/submissions/:id/review')) {
      const s = this.subs.find((x) => x.id === seg[1])
      const a = s && this.assignments.find((x) => x.id === s.assignmentId)
      const p = a && this.players.find((x) => x.id === a.playerId)
      if (!s || !a || !p || !this.staffRole(userId, p.academyId)) return this.err(404, 'not_found')
      s.status = 'reviewed'
      s.outcome = body.outcome as 'done' | 'redo'
      s.reviewNote = String(body.note)
      a.status = s.outcome === 'redo' ? 'assigned' : 'reviewed'
      this.notify(this.guardianIds(p.id), 'exercise_reviewed', p.academyId, p.id, 'exercise_assignment', a.id)
      return this.json(200, { assignment: this.assignmentView(a, true) })
    }

    if (seg[0] === 'reports' && seg[1]) {
      const r = this.reports.find((x) => x.id === seg[1])
      const viewer = r && this.viewer(userId, r.playerId)
      if (!r || !viewer || (viewer === 'guardian' && r.status !== 'sent')) return this.err(404, 'not_found')
      if (viewer === 'guardian') {
        if (method !== 'GET') return this.err(403, 'forbidden')
        if (!this.consented(r.playerId)) return this.err(403, 'consent_withdrawn')
        let read = r.reads.find((x) => x.userId === userId)
        if (!read) r.reads.push((read = { userId, firstReadAt: now() }))
        const p = this.players.find((x) => x.id === r.playerId)!
        return this.json(200, {
          report: { reportId: r.id, academyName: this.academies.find((a) => a.id === p.academyId)!.name, playerName: p.displayName, year: r.year, month: r.month, timezone: 'Africa/Cairo', version: r.version, summary: r.summary, strengths: r.strengths, nextStep: r.nextStep, facts: FACTS(this, r.playerId) },
          firstReadAt: read.firstReadAt,
        })
      }
      if (is('GET', '/reports/:id')) return this.json(200, { report: this.reportView(r), reads: r.reads.map((x) => ({ userId: x.userId, name: this.users.find((u) => u.id === x.userId)?.name ?? null, firstReadAt: x.firstReadAt })) })
      if (is('PATCH', '/reports/:id')) {
        if (r.status !== 'draft') return this.err(409, 'report_sent')
        Object.assign(r, { summary: body.summary ?? r.summary, strengths: body.strengths ?? r.strengths, nextStep: body.nextStep ?? r.nextStep })
        return this.json(200, { report: this.reportView(r) })
      }
      if (is('POST', '/reports/:id/refresh')) return this.json(200, { report: this.reportView(r) })
      if (is('POST', '/reports/:id/send')) {
        if (r.status === 'sent') return this.json(200, { sent: false, report: this.reportView(r) })
        if (!r.summary?.trim()) return this.err(422, 'summary_required')
        r.status = 'sent'
        r.sentAt = now()
        const p = this.players.find((x) => x.id === r.playerId)!
        this.notify(this.guardianIds(p.id), 'report_sent', p.academyId, p.id, 'monthly_report', r.id)
        return this.json(200, { sent: true, report: this.reportView(r) })
      }
    }

    if (is('GET', '/notifications')) {
      const mine = this.notifs.filter((n) => n.userId === userId)
      const start = q.get('cursor') ? Number(q.get('cursor')) : 0
      const page = mine.slice(start, start + 20)
      return this.json(200, { items: page.map((n) => this.notifView(n)), unread: mine.filter((n) => !n.readAt).length, nextCursor: start + 20 < mine.length ? String(start + 20) : null })
    }
    if (is('GET', '/notifications/unread-count')) return this.json(200, { unread: this.notifs.filter((n) => n.userId === userId && !n.readAt).length })
    if (is('POST', '/notifications/read-all')) {
      for (const n of this.notifs) if (n.userId === userId && !n.readAt) n.readAt = now()
      return this.json(200, { unread: 0 })
    }
    if (is('POST', '/notifications/:id/read')) {
      const n = this.notifs.find((x) => x.id === seg[1] && x.userId === userId)
      if (!n) return this.err(404, 'not_found')
      n.readAt ??= now()
      return this.json(200, { unread: this.notifs.filter((x) => x.userId === userId && !x.readAt).length })
    }
    return this.err(404, 'route_not_found')
  }

  private uploadView(up: Upload) {
    return { uploadId: up.id, mediaAssetId: up.assetId, status: up.status, partSize: up.partSize, partCount: Math.ceil(up.sizeBytes / up.partSize), sizeBytes: up.sizeBytes, expiresAt: now() }
  }
  private startUpload(userId: string, kind: Upload['kind'], playerId: string, body: Json, extra: { assignmentId?: string; subId?: string } = {}) {
    const existing = [...this.uploads.values()].find((u) => u.userId === userId && u.fingerprint === body.fingerprint && u.status === 'active')
    if (existing) return this.uploadView(existing)
    const up: Upload = { id: this.id('up'), userId, kind, playerId, caption: body.caption as string | undefined, fingerprint: String(body.fingerprint), sizeBytes: Number(body.sizeBytes), partSize: 4, parts: new Map(), status: 'active', assetId: this.id('asset'), ...extra }
    this.uploads.set(up.id, up)
    return this.uploadView(up)
  }
  private assetView(a: Asset) {
    return { id: a.id, playerId: a.playerId, caption: a.caption, status: a.status ?? 'ready', reviewStatus: a.reviewStatus, durationS: 10, createdAt: a.createdAt, contentPath: `/v1/media/content/${a.id}`, expiresAt: now() }
  }
  private assignmentView(a: Assignment, withSubs: boolean) {
    const ex = EXERCISES.find((e) => e.id === a.exerciseId)!
    return {
      id: a.id,
      playerId: a.playerId,
      status: a.status,
      dueOn: a.dueOn,
      coachNote: a.coachNote,
      exercise: ex,
      attemptCount: a.attemptCount,
      maxAttempts: 3,
      attemptsLeft: 3 - a.attemptCount,
      ...(withSubs ? { submissions: this.subs.filter((s) => s.assignmentId === a.id).map((s) => ({ ...s, rubric: null, reviewedAt: null, video: { status: 'ready', durationS: 12 } })) } : {}),
    }
  }
  private reportView(r: Report) {
    return { id: r.id, playerId: r.playerId, year: r.year, month: r.month, timezone: 'Africa/Cairo', version: r.version, status: r.status, summary: r.summary, strengths: r.strengths, nextStep: r.nextStep, facts: FACTS(this, r.playerId), sentAt: r.sentAt }
  }
  private notifView(n: Notif) {
    return { id: n.id, kind: n.kind, academyId: n.academyId, playerId: n.playerId, entityType: n.entityType, entityId: n.entityId, count: n.count, data: {}, readAt: n.readAt, createdAt: n.createdAt, updatedAt: n.updatedAt }
  }
}
