import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { l, type L } from './i18n'
import { ROLES, type RoleId } from './roles'
import { createSeed, generateClips, STATE_VERSION, TODAY } from './seed'
import { addDays, addYears, daysBetween } from './dates'
import { aiDrillCheck } from './drillAi'
import { dayLabel, monthLabel } from './month'
import type {
  AppState, AuditEntry, ConsentScopes, ContactRequest, DemoState, Notification, Player, Team, Tournament, Video, CoachNote, Branch, StaffMember, Clip, DrillAssignment, FamilyReport, ProfileShare, TransferRequest,
} from './types'

const STORAGE_KEY = 'mohibino.state.v1'

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed.version === STATE_VERSION) return parsed
    }
  } catch {
    /* corrupted or unavailable storage: fall back to seed */
  }
  return createSeed()
}

let idCounter = 0
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}${(idCounter++).toString(36)}`
const nowIso = () => new Date().toISOString()

export type NewPlayerInput = { nameAr: string; nameEn: string; age: number; position: Player['position']; teamId: string; guardianName: string; guardianPhone: string }

function buildActions(set: (fn: (s: AppState) => AppState) => void) {
  const audit = (s: AppState, e: Omit<AuditEntry, 'id' | 'at'>): AuditEntry[] => [{ id: uid('au'), at: nowIso(), ...e }, ...s.audit]
  const notify = (s: AppState, n: Omit<Notification, 'id' | 'at' | 'read'>): Notification[] => [{ id: uid('n'), at: nowIso(), read: false, ...n }, ...s.notifications]
  const actorFor = (s: AppState): L => ROLES[s.role].persona
  const playerName = (s: AppState, id: string): L => s.players.find((p) => p.id === id)?.name ?? l('لاعب', 'Player')
  const patchPlayer = (s: AppState, id: string, fn: (p: Player) => Player) => s.players.map((p) => (p.id === id ? fn(p) : p))
  /** Drops players from the Scout Lens once the guardian no longer lets scouts see them. */
  const pruneCompare = (s: AppState): AppState => {
    const visible = new Set(sel.discoverable(s).map((p) => p.id))
    const compare = s.compare.filter((id) => visible.has(id))
    return compare.length === s.compare.length ? s : { ...s, compare }
  }

  return {
    // The later-features switch is a reviewer preference, so it survives a data reset.
    reset: () => set((s) => ({ ...createSeed(), showLater: s.showLater })),
    setShowLater: (showLater: boolean) => set((s) => ({ ...s, showLater })),
    setRole: (role: RoleId) =>
      set((s) => {
        const kind = ROLES[role].orgKind
        const orgId = kind === 'academy' ? (s.academies.some((a) => a.id === s.orgId) ? s.orgId : 'a-nokhba') : kind === 'club' ? 'c-madar' : kind === 'organizer' ? 'o-events' : kind === 'platform' ? 'platform' : 'family'
        return { ...s, role, orgId, audit: audit(s, { actor: ROLES[role].persona, role, category: 'access', action: l('تسجيل دخول (محاكاة)', 'Signed in (simulated)'), target: ROLES[role].label }) }
      }),
    setOrg: (orgId: string) => set((s) => ({ ...s, orgId })),
    setDemoState: (demoState: DemoState) => set((s) => ({ ...s, demoState })),

    completeOnboarding: (patch: { nameAr: string; nameEn: string; cityAr: string; cityEn: string; aboutAr: string; aboutEn: string }) =>
      set((s) => ({
        ...s,
        onboardingDone: true,
        academies: s.academies.map((a) =>
          a.id === 'a-nokhba' ? { ...a, name: l(patch.nameAr, patch.nameEn), city: l(patch.cityAr, patch.cityEn), about: l(patch.aboutAr, patch.aboutEn) } : a,
        ),
        audit: audit(s, { actor: actorFor(s), role: s.role, category: 'account', action: l('أكمل ملف الأكاديمية', 'Completed academy profile'), target: l(patch.nameAr, patch.nameEn) }),
      })),
    updateAcademy: (id: string, patch: Partial<AppState['academies'][number]>) => set((s) => ({ ...s, academies: s.academies.map((a) => (a.id === id ? { ...a, ...patch } : a)) })),
    addBranch: (b: Omit<Branch, 'id'>) => set((s) => ({ ...s, branches: [...s.branches, { ...b, id: uid('b') }] })),

    addTeam: (t: Omit<Team, 'id' | 'createdAt' | 'record'>): string => {
      const id = uid('t')
      set((s) => ({
        ...s,
        teams: [...s.teams, { ...t, id, createdAt: nowIso(), record: { w: 0, d: 0, l: 0 } }],
        audit: audit(s, { actor: actorFor(s), role: s.role, category: 'account', action: l('أنشأ فريقًا', 'Created a team'), target: t.name }),
      }))
      return id
    },

    /** Invite an existing draft player or create a new one, issuing a guardian consent request. */
    invitePlayer: (input: { playerId?: string; newPlayer?: NewPlayerInput; teamId: string; channel: 'sms' | 'whatsapp' | 'email' }): string => {
      const invId = uid('inv')
      const crId = uid('cr')
      set((s) => {
        let players = s.players
        let guardians = s.guardians
        let playerId = input.playerId
        let guardianId = playerId ? s.players.find((p) => p.id === playerId)?.guardianId ?? 'g-abdullah' : ''
        if (!playerId && input.newPlayer) {
          const np = input.newPlayer
          playerId = uid('p')
          guardianId = uid('g')
          const template = s.players.find((p) => p.position === np.position) ?? s.players[0]
          players = [
            ...players,
            {
              ...structuredClone(template),
              id: playerId,
              name: l(np.nameAr, np.nameEn || np.nameAr),
              age: np.age,
              birthYear: 2026 - np.age,
              position: np.position,
              teamId: input.teamId,
              academyId: s.teams.find((t) => t.id === input.teamId)?.academyId ?? 'a-nokhba',
              guardianId,
              status: 'invited',
              visibility: 'private',
              consent: { profile: false, publishing: false, scoutVisibility: false, updatedAt: null },
              stats: { matches: 0, minutes: 0, goals: 0, assists: 0, passAcc: 0, rating: 0, cleanSheets: 0, topSpeed: 0 },
              videoIds: [],
              achievements: [],
              development: [],
              featured: false,
              joinedAt: nowIso(),
            },
          ]
          guardians = [...guardians, { id: guardianId, name: l(np.guardianName, np.guardianName), relation: l('ولي الأمر', 'Guardian'), phoneMasked: maskPhone(np.guardianPhone), playerIds: [playerId] }]
        }
        const pid = playerId as string
        players = players.map((p) => (p.id === pid ? { ...p, status: 'invited', teamId: input.teamId } : p))
        const academyId = s.teams.find((t) => t.id === input.teamId)?.academyId ?? 'a-nokhba'
        return {
          ...s,
          players,
          guardians,
          invitations: [{ id: invId, playerId: pid, guardianId, academyId, teamId: input.teamId, status: 'sent', channel: input.channel, sentAt: nowIso(), updatedAt: nowIso(), consentRequestId: crId }, ...s.invitations],
          consentRequests: [
            { id: crId, playerId: pid, guardianId, academyId, kind: 'onboarding', title: l('موافقة الانضمام وإنشاء الملف', 'Onboarding & profile consent'), scopes: { profile: true, publishing: true, scoutVisibility: true }, status: 'pending', createdAt: nowIso(), respondedAt: null },
            ...s.consentRequests,
          ],
          notifications: notify(s, { roles: ['guardian'], title: l('دعوة انضمام جديدة', 'New academy invitation'), body: l(`دعوة ${playerName({ ...s, players }, pid).ar} للانضمام`, `Invitation for ${playerName({ ...s, players }, pid).en}`), link: `/guardian/consent/${crId}`, tone: 'warn' }),
          audit: audit(s, { actor: actorFor(s), role: s.role, category: 'consent', action: l('أرسل دعوة وطلب موافقة لولي الأمر', 'Sent invitation and guardian consent request'), target: playerName({ ...s, players }, pid) }),
        }
      })
      return invId
    },
    resendInvitation: (id: string) => set((s) => ({ ...s, invitations: s.invitations.map((i) => (i.id === id ? { ...i, status: i.status === 'expired' ? 'sent' : i.status, updatedAt: nowIso() } : i)) })),
    openInvitation: (consentRequestId: string) =>
      set((s) => ({ ...s, invitations: s.invitations.map((i) => (i.consentRequestId === consentRequestId && i.status === 'sent' ? { ...i, status: 'opened', updatedAt: nowIso() } : i)) })),

    respondConsent: (requestId: string, scopes: ConsentScopes, decline = false) =>
      set((s) => {
        const req = s.consentRequests.find((r) => r.id === requestId)
        if (!req) return s
        const any = scopes.profile || scopes.publishing || scopes.scoutVisibility
        const all = scopes.profile && scopes.publishing && scopes.scoutVisibility
        const status = decline || !any ? 'declined' : all ? 'granted' : 'partial'
        const players = patchPlayer(s, req.playerId, (p) => ({
          ...p,
          status: decline || !scopes.profile ? p.status : 'active',
          consent: decline ? p.consent : { profile: scopes.profile, publishing: scopes.publishing, scoutVisibility: scopes.scoutVisibility, updatedAt: nowIso(), grantedAt: scopes.profile ? (p.consent.grantedAt ?? nowIso()) : p.consent.grantedAt, renewedAt: p.consent.renewedAt ?? null },
          visibility: decline ? p.visibility : scopes.scoutVisibility ? (p.visibility === 'private' ? 'scouts' : p.visibility) : 'private',
        }))
        const pn = playerName(s, req.playerId)
        return pruneCompare({
          ...s,
          players,
          consentRequests: s.consentRequests.map((r) => (r.id === requestId ? { ...r, status, scopes, respondedAt: nowIso() } : r)),
          invitations: s.invitations.map((i) => (i.consentRequestId === requestId ? { ...i, status: status === 'declined' ? 'declined' : 'consented', updatedAt: nowIso() } : i)),
          notifications: notify(s, { roles: ['academy_owner', 'ops_manager'], title: status === 'declined' ? l('رفض ولي الأمر الطلب', 'Guardian declined') : l('تم منح الموافقة', 'Consent granted'), body: l(`${pn.ar} — ${status === 'granted' ? 'موافقة كاملة' : status === 'partial' ? 'موافقة جزئية' : 'مرفوض'}`, `${pn.en} — ${status}`), link: '/academy/invitations', tone: status === 'declined' ? 'warn' : 'ok' }),
          audit: audit(s, {
            actor: actorFor(s), role: s.role, category: 'consent',
            action: status === 'declined' ? l('رفض طلب الموافقة', 'Declined consent request') : l(`منح موافقة: ${[scopes.profile && 'الملف', scopes.publishing && 'النشر', scopes.scoutVisibility && 'الظهور للكشافين'].filter(Boolean).join('، ')}`, `Granted consent: ${[scopes.profile && 'profile', scopes.publishing && 'publishing', scopes.scoutVisibility && 'scout visibility'].filter(Boolean).join(', ')}`),
            target: pn,
          }),
        })
      }),

    /**
     * Guardian privacy changes, applied immediately. Withdrawing scout visibility also takes the player out of the
     * Scout Lens; withdrawing publishing consent hides every published highlight featuring the player from public
     * pages (re-checked at read time by `sel.videoPublishable`). Withdrawing profile consent removes the player from
     * every clip (a clip left with nobody becomes `withdrawn`, leaving every reel) and withdraws their home drills,
     * deleting the proof videos — the same rule the backend applies.
     */
    updatePrivacy: (playerId: string, patch: Partial<Pick<Player, 'visibility'>> & { consent?: Partial<Player['consent']> }) =>
      set((s) => {
        const before = s.players.find((p) => p.id === playerId)
        const players = patchPlayer(s, playerId, (p) => ({ ...p, visibility: patch.visibility ?? p.visibility, consent: { ...p.consent, ...patch.consent, updatedAt: nowIso() } }))
        const withdrewPublishing = !!before?.consent.publishing && patch.consent?.publishing === false
        const withdrewProfile = !!before?.consent.profile && patch.consent?.profile === false
        const hidden = withdrewPublishing ? s.videos.filter((v) => v.status === 'published' && videoPlayerIds(s, v).includes(playerId)).length : 0
        let clips = s.clips
        let videos = s.videos
        let drillAssignments = s.drillAssignments
        let clipsRemoved = 0
        let drillsWithdrawn = 0
        let familyReports = s.familyReports
        let profileShares = s.profileShares
        let transferRequests = s.transferRequests
        if (withdrewProfile) {
          // Clips the child appears in also leave every highlight, so no published reel keeps showing them.
          const featuring = new Set(s.clips.filter((c) => c.playerIds.includes(playerId)).map((c) => c.id))
          videos = s.videos.map((v) =>
            v.highlightClipIds.some((id) => featuring.has(id)) || v.attachedPlayerIds.includes(playerId)
              ? { ...v, highlightClipIds: v.highlightClipIds.filter((id) => !featuring.has(id)), attachedPlayerIds: v.attachedPlayerIds.filter((id) => id !== playerId) }
              : v,
          )
          clips = s.clips.map((c) => {
            if (!c.playerIds.includes(playerId) || c.status === 'withdrawn') return c
            if (c.status !== 'rejected') clipsRemoved++
            const rest = c.playerIds.filter((id) => id !== playerId)
            return { ...c, playerIds: rest, status: rest.length === 0 ? 'withdrawn' : c.status }
          })
          drillAssignments = s.drillAssignments.map((a) => {
            if (a.playerId !== playerId || a.status === 'withdrawn') return a
            drillsWithdrawn++
            return { ...a, status: 'withdrawn', submission: undefined }
          })
          familyReports = s.familyReports.filter((r) => r.playerId !== playerId)
          profileShares = s.profileShares.map((x) => (x.playerId === playerId && !x.revokedAt ? { ...x, revokedAt: nowIso() } : x))
          transferRequests = s.transferRequests.map((x) => (x.playerId === playerId && x.status === 'pending' ? { ...x, status: 'cancelled', decidedAt: nowIso() } : x))
        }
        let entries = audit(s, { actor: actorFor(s), role: s.role, category: 'consent', action: l('حدّث إعدادات الخصوصية', 'Updated privacy settings'), target: playerName(s, playerId) })
        if (hidden > 0) {
          entries = audit({ ...s, audit: entries }, {
            actor: actorFor(s), role: s.role, category: 'publish',
            action: l(`سُحبت موافقة النشر — أُخفي ${hidden} من الملخصات المنشورة عن الصفحات العامة`, `Publishing consent withdrawn — ${hidden} published highlight(s) hidden from public pages`),
            target: playerName(s, playerId),
          })
        }
        if (clipsRemoved + drillsWithdrawn > 0) {
          entries = audit({ ...s, audit: entries }, {
            actor: actorFor(s), role: s.role, category: 'consent',
            action: l(`سُحبت موافقة الملف — أُزيل اللاعب من ${clipsRemoved} لقطة وسُحب ${drillsWithdrawn} تمرين وحُذفت فيديوهاتها`, `Profile consent withdrawn — player removed from ${clipsRemoved} clip(s); ${drillsWithdrawn} drill(s) withdrawn and their videos deleted`),
            target: playerName(s, playerId),
          })
        }
        return pruneCompare({ ...s, players: withdrewProfile ? players.map((p) => (p.id === playerId ? { ...p, videoIds: [] } : p)) : players, clips, videos, drillAssignments, familyReports, profileShares, transferRequests, audit: entries })
      }),

    /** Coach assigns a home drill. Only players whose guardian granted profile consent can receive one. Returns how many were assigned. */
    assignDrill: (input: { drillId: string; playerIds: string[]; dueOn: string; reason: L }): number => {
      let count = 0
      set((s) => {
        const drill = s.drills.find((d) => d.id === input.drillId)
        const eligible = input.playerIds.filter((id) => sel.canReceiveDrill(s, id))
        count = eligible.length
        if (!drill || eligible.length === 0) return s
        const fresh: DrillAssignment[] = eligible.map((playerId) => ({ id: uid('da'), drillId: drill.id, playerId, assignedBy: actorFor(s), assignedAt: nowIso(), dueOn: input.dueOn, reason: input.reason, status: 'assigned' }))
        const target = eligible.length === 1 ? playerName(s, eligible[0]) : l(`${eligible.length} لاعبين`, `${eligible.length} players`)
        return {
          ...s,
          drillAssignments: [...fresh, ...s.drillAssignments],
          notifications: notify(s, { roles: ['player', 'guardian'], title: l('تمرين جديد من المدرب', 'New drill from your coach'), body: drill.title, link: '/player', tone: 'info' }),
          audit: audit(s, { actor: actorFor(s), role: s.role, category: 'development', action: l(`أسند تمرين بيت: ${drill.title.ar}`, `Assigned a home drill: ${drill.title.en}`), target }),
        }
      })
      return count
    },
    /** Player uploads the phone video proving the drill. */
    submitDrill: (assignmentId: string, file: { name: string; sizeMb: number }) =>
      set((s) => {
        const a = s.drillAssignments.find((x) => x.id === assignmentId)
        if (!a || a.status !== 'assigned' || !sel.canReceiveDrill(s, a.playerId)) return s
        const drill = s.drills.find((d) => d.id === a.drillId)
        return {
          ...s,
          drillAssignments: s.drillAssignments.map((x) => (x.id === assignmentId ? { ...x, status: 'submitted', submission: { at: nowIso(), fileName: file.name, sizeMb: file.sizeMb, ai: aiDrillCheck(x.id) } } : x)),
          notifications: notify(s, { roles: ['coach'], title: l('تمرين بانتظار تقييمك', 'A drill is waiting for your review'), body: l(`${playerName(s, a.playerId).ar} — ${drill?.title.ar ?? ''}`, `${playerName(s, a.playerId).en} — ${drill?.title.en ?? ''}`), link: '/coach/drills', tone: 'info' }),
          audit: audit(s, { actor: playerName(s, a.playerId), role: 'player', category: 'development', action: l('رفع فيديو إثبات التمرين (خاص)', 'Uploaded drill proof video (private)'), target: drill?.title ?? l('تمرين', 'Drill') }),
        }
      }),
    /** Coach rates the proof video (1–5) and leaves a comment the player and guardian see. */
    reviewDrill: (assignmentId: string, stars: number, comment: string) =>
      set((s) => {
        const a = s.drillAssignments.find((x) => x.id === assignmentId)
        if (!a || a.status !== 'submitted') return s
        const drill = s.drills.find((d) => d.id === a.drillId)
        const safeStars = Math.min(5, Math.max(1, Math.round(stars)))
        return {
          ...s,
          drillAssignments: s.drillAssignments.map((x) => (x.id === assignmentId ? { ...x, status: 'reviewed', review: { at: nowIso(), stars: safeStars, comment, aiStars: x.submission?.ai?.suggestedStars } } : x)),
          notifications: notify(s, { roles: ['player', 'guardian'], title: l('المدرب قيّم تمرينك', 'Your coach reviewed your drill'), body: drill?.title ?? l('تمرين', 'Drill'), link: '/player', tone: 'ok' }),
          audit: audit(s, { actor: actorFor(s), role: s.role, category: 'development', action: l(`قيّم تمرين بيت (${safeStars}/٥)`, `Reviewed a home drill (${safeStars}/5)`), target: playerName(s, a.playerId) }),
        }
      }),

    /**
     * Coach sends (or re-sends) the month's family report. The content is computed live from the reel, drills and notes,
     * so only the coach's message is stored. Needs profile consent, like everything else about the child.
     */
    sendFamilyReport: (playerId: string, month: string, message: string): string | null => {
      let id: string | null = null
      set((s) => {
        if (!sel.canReceiveDrill(s, playerId)) return s
        const existing = s.familyReports.find((r) => r.playerId === playerId && r.month === month)
        const report: FamilyReport = { id: existing?.id ?? `fr-${playerId}-${month}`, playerId, month, sentAt: nowIso(), sentBy: actorFor(s), message: message.trim() }
        id = report.id
        const label = monthLabel(month)
        const withGuardian = notify(s, { roles: ['guardian'], title: l(`تقرير ${label.ar} وصل`, `${label.en} report is here`), body: l(`تقدّم ${playerName(s, playerId).ar} هذا الشهر: لقطات وتمارين وملاحظة المدرب`, `${playerName(s, playerId).en}'s month: clips, drills and the coach's note`), link: `/guardian/reports/${report.id}`, tone: 'ok' })
        return {
          ...s,
          familyReports: [report, ...s.familyReports.filter((r) => r.id !== report.id)],
          notifications: withGuardian,
          audit: audit(s, { actor: actorFor(s), role: s.role, category: 'development', action: l(`${existing ? 'أعاد إرسال' : 'أرسل'} تقرير ${label.ar} للأسرة`, `${existing ? 'Re-sent' : 'Sent'} the ${label.en} family report`), target: playerName(s, playerId) }),
        }
      })
      return id
    },
    markReportRead: (reportId: string) =>
      set((s) => (s.familyReports.some((r) => r.id === reportId && !r.readAt) ? { ...s, familyReports: s.familyReports.map((r) => (r.id === reportId ? { ...r, readAt: nowIso() } : r)) } : s)),

    /** Guardian shares the full profile with one club's scouts until a date — works even while the profile is private. */
    shareProfile: (playerId: string, orgId: string, days: number): string | null => {
      let id: string | null = null
      set((s) => {
        const p = s.players.find((x) => x.id === playerId)
        const org = s.organizations.find((o) => o.id === orgId && o.kind === 'club')
        if (!p || !org || !sel.consentCurrent(s, playerId) || p.status !== 'active') return s
        const share: ProfileShare = { id: uid('sh'), playerId, orgId, createdAt: TODAY, expiresOn: addDays(TODAY, Math.max(1, Math.min(90, Math.round(days)))) }
        id = share.id
        const until = dayLabel(share.expiresOn)
        // One live share per club: a new one replaces the old.
        const profileShares = [share, ...s.profileShares.map((x) => (x.playerId === playerId && x.orgId === orgId && !x.revokedAt && x.expiresOn >= TODAY ? { ...x, revokedAt: nowIso() } : x))]
        return {
          ...s,
          profileShares,
          notifications: notify(s, { roles: ['scout'], title: l('أسرة شاركت معك ملفًا', 'A family shared a profile with you'), body: l(`${p.name.ar} — حتى ${until.ar}`, `${p.name.en} — until ${until.en}`), link: `/p/${playerId}`, tone: 'info' }),
          audit: audit(s, { actor: actorFor(s), role: s.role, category: 'consent', action: l(`شارك الملف مع ${org.name.ar} حتى ${until.ar}`, `Shared the profile with ${org.name.en} until ${until.en}`), target: p.name }),
        }
      })
      return id
    },
    revokeShare: (shareId: string) =>
      set((s) => {
        const sh = s.profileShares.find((x) => x.id === shareId)
        if (!sh || sh.revokedAt) return s
        const org = s.organizations.find((o) => o.id === sh.orgId)
        return {
          ...s,
          profileShares: s.profileShares.map((x) => (x.id === shareId ? { ...x, revokedAt: nowIso() } : x)),
          audit: audit(s, { actor: actorFor(s), role: s.role, category: 'consent', action: l(`أوقف المشاركة مع ${org?.name.ar ?? ''}`, `Stopped sharing with ${org?.name.en ?? ''}`), target: playerName(s, sh.playerId) }),
        }
      }),
    /** A scout opened the full profile; logged once per club per child per day. */
    recordProfileView: (playerId: string, via: 'share' | 'scout_visibility') =>
      set((s) => {
        const day = TODAY
        if (s.profileViews.some((v) => v.playerId === playerId && v.orgId === s.orgId && v.at.startsWith(day))) return s
        const org = s.organizations.find((o) => o.id === s.orgId)
        const viewer = l(`${ROLES[s.role].persona.ar} — ${org?.name.ar ?? ''}`, `${ROLES[s.role].persona.en} — ${org?.name.en ?? ''}`)
        return { ...s, profileViews: [{ id: uid('pv'), playerId, orgId: s.orgId, viewer, at: `${day}T${nowIso().slice(11, 19)}`, via }, ...s.profileViews] }
      }),
    /** Yearly consent renewal: the same scopes, confirmed again for another year. */
    renewConsent: (playerId: string) =>
      set((s) => {
        const p = s.players.find((x) => x.id === playerId)
        if (!p?.consent.profile) return s
        return {
          ...s,
          players: patchPlayer(s, playerId, (x) => ({ ...x, consent: { ...x.consent, renewedAt: TODAY, updatedAt: nowIso() } })),
          notifications: notify(s, { roles: ['academy_owner', 'ops_manager'], title: l('جدّدت أسرة موافقتها', 'A family renewed consent'), body: p.name, link: '/academy/invitations', tone: 'ok' }),
          audit: audit(s, { actor: actorFor(s), role: s.role, category: 'consent', action: l('جدّد الموافقة لسنة أخرى', 'Renewed consent for another year'), target: p.name }),
        }
      }),
    /** The family asks to move the profile to another academy; the receiving academy decides. */
    requestTransfer: (input: { playerId: string; toAcademyId: string; carry: TransferRequest['carry'] }): string | null => {
      let id: string | null = null
      set((s) => {
        const p = s.players.find((x) => x.id === input.playerId)
        const to = s.academies.find((a) => a.id === input.toAcademyId)
        if (!p || !to || to.id === p.academyId || !p.consent.profile || s.transferRequests.some((x) => x.playerId === p.id && x.status === 'pending')) return s
        const req: TransferRequest = { id: uid('tr'), playerId: p.id, fromAcademyId: p.academyId, toAcademyId: to.id, requestedAt: TODAY, requestedBy: actorFor(s), carry: input.carry, status: 'pending' }
        id = req.id
        return {
          ...s,
          transferRequests: [req, ...s.transferRequests],
          notifications: notify(s, { roles: ['academy_owner', 'ops_manager'], title: l('طلب انتقال لاعب', 'Player transfer request'), body: l(`${p.name.ar} إلى ${to.name.ar}`, `${p.name.en} to ${to.name.en}`), link: '/academy/invitations', tone: 'info' }),
          audit: audit(s, { actor: actorFor(s), role: s.role, category: 'consent', action: l(`طلب نقل الملف إلى ${to.name.ar}`, `Asked to move the profile to ${to.name.en}`), target: p.name }),
        }
      })
      return id
    },
    cancelTransfer: (requestId: string) =>
      set((s) => (s.transferRequests.some((x) => x.id === requestId && x.status === 'pending') ? { ...s, transferRequests: s.transferRequests.map((x) => (x.id === requestId ? { ...x, status: 'cancelled', decidedAt: nowIso() } : x)) } : s)),
    /** Receiving academy accepts (into a team) or declines. Coach notes and drills move only if the family chose so. */
    decideTransfer: (requestId: string, accept: boolean, toTeamId?: string) =>
      set((s) => {
        const req = s.transferRequests.find((x) => x.id === requestId)
        if (!req || req.status !== 'pending' || sel.currentAcademyId(s) !== req.toAcademyId) return s
        const p = s.players.find((x) => x.id === req.playerId)
        const team = s.teams.find((t) => t.id === toTeamId && t.academyId === req.toAcademyId)
        if (!p || (accept && !team)) return s
        const decided = s.transferRequests.map((x) => (x.id === requestId ? { ...x, status: accept ? 'accepted' as const : 'declined' as const, decidedAt: nowIso(), toTeamId: team?.id } : x))
        const to = s.academies.find((a) => a.id === req.toAcademyId)
        const guardianNote = notify(s, { roles: ['guardian'], title: accept ? l(`انتقل ملف ${p.name.ar} إلى ${to?.name.ar ?? ''}`, `${p.name.en}'s profile moved to ${to?.name.en ?? ''}`) : l('لم تقبل الأكاديمية طلب الانتقال', 'The academy declined the transfer'), body: p.name, link: '/guardian/privacy', tone: accept ? 'ok' : 'warn' })
        if (!accept) return { ...s, transferRequests: decided, notifications: guardianNote, audit: audit(s, { actor: actorFor(s), role: s.role, category: 'consent', action: l('رفض طلب انتقال', 'Declined a transfer request'), target: p.name }) }
        return {
          ...s,
          transferRequests: decided,
          players: patchPlayer(s, p.id, (x) => ({ ...x, academyId: req.toAcademyId, teamId: team!.id })),
          coachNotes: req.carry.notes ? s.coachNotes : s.coachNotes.filter((n) => n.playerId !== p.id),
          drillAssignments: req.carry.drills ? s.drillAssignments : s.drillAssignments.map((a) => (a.playerId === p.id && a.status !== 'withdrawn' ? { ...a, status: 'withdrawn', submission: undefined } : a)),
          notifications: guardianNote,
          audit: audit(s, { actor: actorFor(s), role: s.role, category: 'consent', action: l(`قبل انتقال اللاعب إلى ${team!.name.ar}`, `Accepted the transfer into ${team!.name.en}`), target: p.name }),
        }
      }),

    completePlayerOnboarding: (playerId: string, patch: Partial<Player>, goals: AppState['experience']['goals']) =>
      set((s) => ({
        ...s,
        players: patchPlayer(s, playerId, (p) => ({ ...p, ...patch })),
        experience: { ...s.experience, playerOnboarded: true, goals },
        audit: audit(s, { actor: playerName(s, playerId), role: 'player', category: 'account', action: l('أكمل تجهيز ملفه الرياضي', 'Completed player onboarding'), target: playerName(s, playerId) }),
      })),
    markMomentSeen: (id: string) => set((s) => (s.experience.seenMoments.includes(id) ? s : { ...s, experience: { ...s.experience, seenMoments: [...s.experience.seenMoments, id] } })),
    toggleWatch: (playerId: string, remindOn = '2026-12-07') =>
      set((s) => {
        const on = s.experience.watchlist.some((w) => w.playerId === playerId)
        return { ...s, experience: { ...s.experience, watchlist: on ? s.experience.watchlist.filter((w) => w.playerId !== playerId) : [...s.experience.watchlist, { playerId, remindOn }] } }
      }),
    setScoutNote: (playerId: string, text: string) => set((s) => ({ ...s, experience: { ...s.experience, scoutNotes: { ...s.experience.scoutNotes, [playerId]: text } } })),
    updatePlayer: (playerId: string, patch: Partial<Player>) => set((s) => ({ ...s, players: patchPlayer(s, playerId, (p) => ({ ...p, ...patch })) })),

    uploadVideo: (v: { title: L; kind: Video['kind']; teamId: string; opponent?: L; date: string; fileName: string; sizeMb: number; durationSec: number }): string => {
      const id = uid('v')
      set((s) => ({
        ...s,
        videos: [{ ...v, id, academyId: s.teams.find((t) => t.id === v.teamId)?.academyId ?? 'a-nokhba', status: 'processing', progress: 0, hue: Math.floor(Math.random() * 360), highlightClipIds: [], attachedPlayerIds: [], createdAt: nowIso() }, ...s.videos],
        audit: audit(s, { actor: actorFor(s), role: s.role, category: 'publish', action: l('رفع فيديو للمعالجة', 'Uploaded a video for processing'), target: v.title }),
      }))
      return id
    },
    setVideoProgress: (id: string, progress: number) => set((s) => ({ ...s, videos: s.videos.map((v) => (v.id === id ? { ...v, progress } : v)) })),
    completeProcessing: (id: string) =>
      set((s) => {
        const v = s.videos.find((x) => x.id === id)
        if (!v || v.status !== 'processing') return s
        const squad = s.players.filter((p) => p.teamId === v.teamId).map((p) => p.id)
        // The journey player is always "identified" in his academy's matches, whichever team he was invited to,
        // so the demo journey keeps working; he leads the first suggested clip.
        const journey = s.players.find((p) => p.id === JOURNEY_PLAYER_ID)
        const ordered = journey && journey.academyId === v.academyId ? [journey.id, ...squad.filter((x) => x !== journey.id)] : squad
        const newClips = generateClips(id, ordered, id.length + 11).map((c, i) => (i === 0 && ordered[0] ? { ...c, playerIds: [ordered[0]] } : c))
        return {
          ...s,
          videos: s.videos.map((x) => (x.id === id ? { ...x, status: 'review', progress: 100 } : x)),
          clips: [...s.clips.filter((c) => c.videoId !== id), ...newClips],
          notifications: notify(s, { roles: ['coach', 'academy_owner'], title: l('مقاطع جديدة للمراجعة', 'New clips to review'), body: l(`اقترح الذكاء الاصطناعي ${newClips.length} مقاطع`, `AI suggested ${newClips.length} clips`), link: `/coach/clips/${id}`, tone: 'info' }),
          audit: audit(s, { actor: l('نظام الذكاء الاصطناعي (محاكاة)', 'AI pipeline (simulated)'), role: 'media_manager', category: 'publish', action: l(`اقترح ${newClips.length} مقاطع — تتطلب مراجعة بشرية`, `Suggested ${newClips.length} clips — human review required`), target: v.title }),
        }
      }),
    reviewClip: (clipId: string, status: Clip['status'], note?: string) =>
      set((s) => ({ ...s, clips: s.clips.map((c) => (c.id === clipId ? { ...c, status, note: note ?? c.note } : c)) })),
    tagClipPlayers: (clipId: string, playerIds: string[]) => set((s) => ({ ...s, clips: s.clips.map((c) => (c.id === clipId ? { ...c, playerIds } : c)) })),
    /**
     * Coach finishes the review. Approved clips go straight into each player's private family reel (no editor, no
     * publishing step); a public highlight stays optional and still needs publishing consent.
     */
    finishReview: (videoId: string) =>
      set((s) => {
        const v = s.videos.find((x) => x.id === videoId)
        if (!v || v.status !== 'review') return s
        const featured = new Set(s.clips.filter((c) => c.videoId === videoId && c.status === 'approved').flatMap((c) => c.playerIds))
        const inReel = s.players.filter((p) => featured.has(p.id) && p.consent.profile).length
        let notifications = notify(s, { roles: ['media_manager'], title: l('اكتملت مراجعة المدرب', 'Coach review complete'), body: l('ملخص عام اختياري — يتطلب موافقة النشر', 'Optional public highlight — needs publishing consent'), link: `/media/editor/${videoId}`, tone: 'ok' })
        if (inReel > 0) notifications = notify({ ...s, notifications }, { roles: ['player', 'guardian'], title: l('لقطات جديدة في ريل العائلة', 'New clips in the family reel'), body: v.title, link: '/player/videos', tone: 'ok' })
        return {
          ...s,
          videos: s.videos.map((x) => (x.id === videoId ? { ...x, status: 'editing' } : x)),
          notifications,
          audit: audit(s, { actor: actorFor(s), role: s.role, category: 'publish', action: l(`أنهى مراجعة المقاطع — أُضيفت لريل ${inReel} من العائلات (خاص)`, `Completed clip review — added to ${inReel} family reel(s) (private)`), target: v.title }),
        }
      }),
    setHighlight: (videoId: string, clipIds: string[], title: L) =>
      set((s) => ({
        ...s,
        videos: s.videos.map((v) => (v.id === videoId ? { ...v, highlightClipIds: clipIds, highlightTitle: title, status: v.status === 'published' ? v.status : 'ready' } : v)),
        clips: s.clips.map((c) => (c.videoId === videoId ? { ...c, order: clipIds.includes(c.id) ? clipIds.indexOf(c.id) : 99 } : c)),
      })),
    /** Removes every highlight clip that features one of `playerIds` (clears the publishing consent gate). */
    /** Drops highlight clips that are no longer coach-approved (rejected or withdrawn after the highlight was built). */
    removeStaleHighlightClips: (videoId: string) =>
      set((s) => {
        const v = s.videos.find((x) => x.id === videoId)
        const stale = new Set(sel.staleHighlightClips(s, videoId).map((c) => c.id))
        if (!v || stale.size === 0) return s
        return {
          ...s,
          videos: s.videos.map((x) => (x.id === videoId ? { ...x, highlightClipIds: x.highlightClipIds.filter((id) => !stale.has(id)) } : x)),
          audit: audit(s, { actor: actorFor(s), role: s.role, category: 'publish', action: l(`أزال ${stale.size} لقطات لم تعد معتمدة`, `Removed ${stale.size} clip(s) no longer approved`), target: v.highlightTitle ?? v.title }),
        }
      }),

    removeHighlightPlayers: (videoId: string, playerIds: string[]) =>
      set((s) => {
        const v = s.videos.find((x) => x.id === videoId)
        if (!v) return s
        const drop = new Set(s.clips.filter((c) => v.highlightClipIds.includes(c.id) && c.playerIds.some((pid) => playerIds.includes(pid))).map((c) => c.id))
        if (drop.size === 0) return s
        return {
          ...s,
          videos: s.videos.map((x) => (x.id === videoId ? { ...x, highlightClipIds: x.highlightClipIds.filter((id) => !drop.has(id)) } : x)),
          audit: audit(s, { actor: actorFor(s), role: s.role, category: 'publish', action: l(`أزال ${drop.size} لقطات للاعبين بلا موافقة نشر`, `Removed ${drop.size} clip(s) of players without publishing consent`), target: v.highlightTitle ?? v.title }),
        }
      }),
    publishVideo: (videoId: string, opts: { visibility: 'public' | 'unlisted'; attachPlayerIds: string[]; channel: string }) =>
      set((s) => {
        const v = s.videos.find((x) => x.id === videoId)
        if (!v) return s
        // Consent gate: nothing goes on stage while it features a player without guardian publishing consent.
        if (sel.publishBlockers(s, videoId).length > 0) return s
        // A highlight built before one of its clips was rejected or withdrawn cannot go out as it is.
        if (sel.staleHighlightClips(s, videoId).length > 0) return s
        const cleared = new Set(s.players.filter((p) => p.consent.publishing).map((p) => p.id))
        const attachPlayerIds = opts.attachPlayerIds.filter((id) => cleared.has(id))
        const youtubeId = `sim-${Math.random().toString(36).slice(2, 9)}`
        return {
          ...s,
          videos: s.videos.map((x) => (x.id === videoId ? { ...x, status: 'published', youtubeId, youtubeVisibility: opts.visibility, publishedAt: nowIso(), attachedPlayerIds: attachPlayerIds, views: 0 } : x)),
          players: s.players.map((p) => (attachPlayerIds.includes(p.id) && !p.videoIds.includes(videoId) ? { ...p, videoIds: [videoId, ...p.videoIds] } : p)),
          notifications: notify(s, { roles: ['player', 'guardian', 'academy_owner'], title: l('ملخص جديد على الملف', 'New highlight on profile'), body: v.highlightTitle ?? v.title, link: '/player/videos', tone: 'ok' }),
          audit: audit(s, { actor: actorFor(s), role: s.role, category: 'publish', action: l(`نشر على يوتيوب (محاكاة) وأرفق بـ ${attachPlayerIds.length} ملفات`, `Published to YouTube (simulated), attached to ${attachPlayerIds.length} profiles`), target: v.highlightTitle ?? v.title }),
        }
      }),

    toggleCompare: (playerId: string) =>
      set((s) => {
        if (s.compare.includes(playerId)) return { ...s, compare: s.compare.filter((x) => x !== playerId) }
        // Only players a scout may currently discover can go under the lens.
        if (!sel.discoverable(s).some((p) => p.id === playerId)) return s
        return { ...s, compare: [...s.compare, playerId].slice(-3) }
      }),
    clearCompare: () => set((s) => ({ ...s, compare: [] })),
    createShortlist: (name: L, playerIds: string[] = []): string => {
      const id = uid('sl')
      set((s) => ({ ...s, shortlists: [...s.shortlists, { id, name, description: l('', ''), playerIds, createdAt: nowIso(), notes: {} }] }))
      return id
    },
    deleteShortlist: (id: string) => set((s) => ({ ...s, shortlists: s.shortlists.filter((x) => x.id !== id) })),
    toggleShortlist: (shortlistId: string, playerId: string) =>
      set((s) => ({
        ...s,
        shortlists: s.shortlists.map((sl) => (sl.id === shortlistId ? { ...sl, playerIds: sl.playerIds.includes(playerId) ? sl.playerIds.filter((x) => x !== playerId) : [...sl.playerIds, playerId] } : sl)),
      })),
    setShortlistNote: (shortlistId: string, playerId: string, note: string) =>
      set((s) => ({ ...s, shortlists: s.shortlists.map((sl) => (sl.id === shortlistId ? { ...sl, notes: { ...sl.notes, [playerId]: note } } : sl)) })),

    submitContactRequest: (input: { playerId: string; purpose: ContactRequest['purpose']; message: string }): string => {
      const id = uid('req')
      set((s) => {
        const pn = playerName(s, input.playerId)
        const academy = s.academies.find((a) => a.id === s.players.find((p) => p.id === input.playerId)?.academyId)
        return {
          ...s,
          contactRequests: [
            { id, ...input, scoutName: l('خالد عز الدين', 'Khaled Ezzeldin'), club: l('نادي المدار الرياضي', 'Al Madar Sports Club'), status: 'pending_academy', createdAt: nowIso(), history: [{ at: nowIso(), actor: l('خالد عز الدين — نادي المدار', 'Khaled Ezzeldin — Al Madar'), action: l('أرسل طلب تواصل عبر الأكاديمية', 'Submitted a contact request via the academy'), tone: 'info' }] },
            ...s.contactRequests,
          ],
          notifications: notify(s, { roles: ['academy_owner', 'ops_manager'], title: l('طلب تواصل جديد', 'New contact request'), body: l(`نادي المدار يطلب التواصل بخصوص ${pn.ar}`, `Al Madar requests contact about ${pn.en}`), link: `/academy/requests`, tone: 'warn' }),
          audit: audit(s, { actor: l('خالد عز الدين', 'Khaled Ezzeldin'), role: 'scout', category: 'contact', action: l(`أرسل طلب تواصل إلى ${academy?.short.ar ?? 'الأكاديمية'}`, `Submitted contact request to ${academy?.short.en ?? 'academy'}`), target: pn }),
        }
      })
      return id
    },
    decideContact: (id: string, by: 'academy' | 'guardian', approve: boolean, note: string) =>
      set((s) => {
        const req = s.contactRequests.find((r) => r.id === id)
        if (!req) return s
        const pn = playerName(s, req.playerId)
        const next: ContactRequest['status'] = !approve ? 'declined' : by === 'academy' ? 'pending_guardian' : 'approved'
        const actor = by === 'academy' ? s.academies.find((a) => a.id === s.players.find((p) => p.id === req.playerId)?.academyId)?.name ?? l('الأكاديمية', 'Academy') : l(`ولي أمر ${pn.ar.split(' ')[0]}`, `${pn.en.split(' ')[0]}’s guardian`)
        const action = by === 'academy'
          ? approve ? l('وافقت الأكاديمية وأحالت الطلب لولي الأمر', 'Academy approved and forwarded to guardian') : l('رفضت الأكاديمية الطلب', 'Academy declined the request')
          : approve ? l('وافق ولي الأمر — التنسيق عبر منسق الأكاديمية', 'Guardian approved — coordination via academy liaison') : l('اعتذر ولي الأمر عن الطلب', 'Guardian declined the request')
        const fullAction = note ? l(`${action.ar}: «${note}»`, `${action.en}: “${note}”`) : action
        return {
          ...s,
          contactRequests: s.contactRequests.map((r) => (r.id === id ? { ...r, status: next, history: [...r.history, { at: nowIso(), actor, action: fullAction, tone: approve ? 'ok' : 'err' }] } : r)),
          notifications: notify(s, next === 'pending_guardian'
            ? { roles: ['guardian'], title: l('طلب تواصل من كشّاف', 'Scout contact request'), body: l(`نادي المدار — بخصوص ${pn.ar}`, `Al Madar — about ${pn.en}`), link: '/guardian/activity', tone: 'warn' }
            : { roles: ['scout'], title: approve ? l('تمت الموافقة على طلبك', 'Your request was approved') : l('تم رفض طلبك', 'Your request was declined'), body: pn, link: '/scout/requests', tone: approve ? 'ok' : 'warn' }),
          audit: audit(s, { actor, role: by === 'academy' ? s.role : 'guardian', category: 'contact', action: fullAction, target: pn }),
        }
      }),

    addCoachNote: (n: Omit<CoachNote, 'id' | 'date' | 'author'>) =>
      set((s) => ({ ...s, coachNotes: [{ ...n, id: uid('cn'), date: nowIso(), author: ROLES.coach.persona }, ...s.coachNotes] })),

    markRead: (id: string) => set((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
    markAllRead: () => set((s) => ({ ...s, notifications: s.notifications.map((n) => (n.roles.includes(s.role) ? { ...n, read: true } : n)) })),

    addTournament: (t: Omit<Tournament, 'id'>): string => {
      const id = uid('tr')
      set((s) => ({ ...s, tournaments: [{ ...t, id }, ...s.tournaments], audit: audit(s, { actor: actorFor(s), role: s.role, category: 'account', action: l('أنشأ بطولة', 'Created a tournament'), target: t.name }) }))
      return id
    },
    updateTournament: (id: string, fn: (t: Tournament) => Tournament) => set((s) => ({ ...s, tournaments: s.tournaments.map((t) => (t.id === id ? fn(t) : t)) })),

    inviteStaff: (m: Omit<StaffMember, 'id' | 'status' | 'lastActive'>) =>
      set((s) => ({ ...s, staff: [...s.staff, { ...m, id: uid('s'), status: 'invited', lastActive: nowIso() }], audit: audit(s, { actor: actorFor(s), role: s.role, category: 'access', action: l('دعا عضوًا للطاقم', 'Invited a staff member'), target: m.name }) })),
    updateStaffRole: (id: string, role: RoleId) =>
      set((s) => ({ ...s, staff: s.staff.map((m) => (m.id === id ? { ...m, role } : m)), audit: audit(s, { actor: actorFor(s), role: s.role, category: 'access', action: l('غيّر صلاحية عضو', 'Changed a staff role'), target: s.staff.find((m) => m.id === id)?.name ?? l('', '') }) })),
    removeStaff: (id: string) => set((s) => ({ ...s, staff: s.staff.filter((m) => m.id !== id) })),

    setOrgStatus: (id: string, status: 'active' | 'pending' | 'suspended') =>
      set((s) => ({
        ...s,
        organizations: s.organizations.map((o) => (o.id === id ? { ...o, status } : o)),
        academies: s.academies.map((a) => (a.id === id ? { ...a, status, verified: status === 'active' ? true : a.verified } : a)),
        audit: audit(s, { actor: actorFor(s), role: s.role, category: 'account', action: status === 'active' ? l('فعّل/وثّق المنظمة', 'Activated / verified organization') : status === 'suspended' ? l('علّق المنظمة', 'Suspended organization') : l('أعاد المنظمة للمراجعة', 'Returned organization to review'), target: s.organizations.find((o) => o.id === id)?.name ?? l('', '') }),
      })),
    setTicketStatus: (id: string, status: 'open' | 'in_progress' | 'resolved') => set((s) => ({ ...s, tickets: s.tickets.map((t) => (t.id === id ? { ...t, status } : t)) })),
    setReportStatus: (id: string, status: 'open' | 'actioned' | 'dismissed') =>
      set((s) => ({
        ...s,
        reports: s.reports.map((r) => (r.id === id ? { ...r, status } : r)),
        audit: audit(s, { actor: actorFor(s), role: s.role, category: 'moderation', action: status === 'actioned' ? l('اتخذ إجراءً على بلاغ', 'Actioned a report') : l('أغلق بلاغًا', 'Dismissed a report'), target: s.reports.find((r) => r.id === id)?.target ?? l('', '') }),
      })),
  }
}

function maskPhone(p: string) {
  const digits = p.replace(/\D/g, '')
  return digits.length >= 3 ? `+20 1• •••• •${digits.slice(-3)}` : '+20 1• •••• ••••'
}

export type Actions = ReturnType<typeof buildActions>

type StoreValue = { state: AppState; actions: Actions }
const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load)
  /** Latest state, updated synchronously so an action can return what it created (ids, success) right away. */
  const live = useRef(state)
  const skipPersist = useRef(false)

  useEffect(() => {
    if (skipPersist.current) {
      skipPersist.current = false
      return
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      /* quota or private mode: state stays in memory */
    }
  }, [state])

  // Sync between the main window and the device-preview iframe.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return
      try {
        skipPersist.current = true
        live.current = JSON.parse(e.newValue) as AppState
        setState(live.current)
      } catch {
        /* ignore */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const set = useCallback((fn: (s: AppState) => AppState) => {
    const next = fn(live.current)
    if (next === live.current) return
    live.current = next
    setState(next)
  }, [])
  // oxlint-disable-next-line react/refs -- buildActions only closes over set; the ref is read when an action runs, never during render
  const actions = useMemo(() => buildActions(set), [set])
  const value = useMemo(() => ({ state, actions }), [state, actions])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}

/* ---------- Selectors ---------- */
export const sel = {
  player: (s: AppState, id?: string) => s.players.find((p) => p.id === id),
  academy: (s: AppState, id?: string) => s.academies.find((a) => a.id === id),
  team: (s: AppState, id?: string) => s.teams.find((t) => t.id === id),
  video: (s: AppState, id?: string) => s.videos.find((v) => v.id === id),
  guardian: (s: AppState, id?: string) => s.guardians.find((g) => g.id === id),
  /** A video's clips; withdrawn clips (consent removed every player in them) are gone from every view. */
  clipsOf: (s: AppState, videoId: string) => s.clips.filter((c) => c.videoId === videoId && c.status !== 'withdrawn').sort((a, b) => a.start - b.start),
  /** Players a scout may discover: consent for scout visibility and not private. */
  discoverable: (s: AppState) => s.players.filter((p) => p.status === 'active' && p.consent.profile && p.consent.scoutVisibility && p.visibility !== 'private'),
  /** Players visible on the public web (no login). */
  publicPlayers: (s: AppState) => s.players.filter((p) => p.status === 'active' && p.consent.profile && p.visibility === 'public'),
  currentAcademyId: (s: AppState) => (s.academies.some((a) => a.id === s.orgId) ? s.orgId : 'a-nokhba'),
  myNotifications: (s: AppState) => s.notifications.filter((n) => n.roles.includes(s.role)),
  /** The guardian persona's children */
  myChildren: (s: AppState) => s.players.filter((p) => p.guardianId === 'g-abdullah'),
  /**
   * The player's own circle: the guardian of that child, the player's own account, or staff of the
   * player's academy (the academy currently selected). Everyone else falls through to the public/scout tiers.
   */
  inCircle: (s: AppState, player: Player | undefined): boolean => {
    if (!player) return false
    if (s.role === 'guardian') return sel.myChildren(s).some((c) => c.id === player.id)
    if (s.role === 'player') return player.id === JOURNEY_PLAYER_ID
    if (ROLES[s.role].orgKind === 'academy') return sel.currentAcademyId(s) === player.academyId
    return false
  },
  /** Scout Lens players, re-checked against current scout-visibility consent. */
  comparePlayers: (s: AppState): Player[] => {
    const visible = new Map(sel.discoverable(s).map((p) => [p.id, p]))
    return s.compare.map((id) => visible.get(id)).filter((p): p is Player => !!p)
  },
  /** Players tagged in a highlight who lack guardian publishing consent — publishing is blocked while any remain. */
  publishBlockers: (s: AppState, videoId: string): Player[] => {
    const v = s.videos.find((x) => x.id === videoId)
    if (!v) return []
    const ids = new Set(s.clips.filter((c) => v.highlightClipIds.includes(c.id)).flatMap((c) => c.playerIds))
    return s.players.filter((p) => ids.has(p.id) && !p.consent.publishing)
  },
  /** Highlight clips that are no longer coach-approved: they block publishing and hide a published highlight. */
  staleHighlightClips: (s: AppState, videoId: string): Clip[] => {
    const v = s.videos.find((x) => x.id === videoId)
    if (!v) return []
    return s.clips.filter((c) => v.highlightClipIds.includes(c.id) && c.status !== 'approved')
  },
  /** A published highlight may be shown publicly only while every featured or attached player keeps publishing consent and every clip stays approved. */
  videoPublishable: (s: AppState, v: Video): boolean =>
    v.status === 'published' &&
    sel.staleHighlightClips(s, v.id).length === 0 &&
    videoPlayerIds(s, v).every((id) => s.players.find((p) => p.id === id)?.consent.publishing ?? true),
  /** Published highlights that may appear on public pages right now. */
  publicVideos: (s: AppState): Video[] => s.videos.filter((v) => sel.videoPublishable(s, v)),
  /**
   * The private family reel: coach-approved clips featuring the player from matches whose review is finished.
   * Visible only to the player's circle, and empty while the guardian has not granted (or has withdrawn) profile consent.
   */
  familyReel: (s: AppState, playerId: string): Clip[] => {
    const p = s.players.find((x) => x.id === playerId)
    if (!p?.consent.profile) return []
    // Only this academy's matches: after a transfer, footage from the old academy (other children in it) stays behind.
    const done = new Map(s.videos.filter((v) => v.academyId === p.academyId && v.status !== 'processing' && v.status !== 'review').map((v) => [v.id, v]))
    return s.clips
      .filter((c) => c.status === 'approved' && c.playerIds.includes(playerId) && done.has(c.videoId))
      .sort((a, b) => (done.get(b.videoId)!.date.localeCompare(done.get(a.videoId)!.date)) || a.start - b.start)
  },
  drill: (s: AppState, id?: string) => s.drills.find((d) => d.id === id),
  /** A player's live drills (withdrawn ones are gone), newest first. */
  drillsOf: (s: AppState, playerId: string): DrillAssignment[] =>
    s.drillAssignments.filter((a) => a.playerId === playerId && a.status !== 'withdrawn').sort((a, b) => b.assignedAt.localeCompare(a.assignedAt)),
  /** Home drills need an active player whose guardian granted profile consent. */
  /** What a month looked like for one child: reel clips from that month's matches, drills touched that month, coach notes. */
  monthSummary: (s: AppState, playerId: string, month: string) => {
    const p = s.players.find((x) => x.id === playerId)
    const consented = !!p?.consent.profile
    const clips = sel.familyReel(s, playerId).filter((c) => s.videos.find((v) => v.id === c.videoId)?.date.startsWith(month))
    const drills = consented ? sel.drillsOf(s, playerId).filter((a) => a.assignedAt.startsWith(month) || a.dueOn.startsWith(month) || !!a.review?.at.startsWith(month)) : []
    const notes = consented ? s.coachNotes.filter((n) => n.playerId === playerId && n.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date)) : []
    const reviewed = drills.filter((a) => a.review)
    const done = drills.filter((a) => a.status === 'reviewed').length
    const avgStars = reviewed.length ? Math.round((reviewed.reduce((sum, a) => sum + a.review!.stars, 0) / reviewed.length) * 10) / 10 : null
    return { consented, clips, drills, notes, done, total: drills.length, avgStars }
  },
  reportsOf: (s: AppState, playerId: string): FamilyReport[] => s.familyReports.filter((r) => r.playerId === playerId).sort((a, b) => b.month.localeCompare(a.month)),
  canReceiveDrill: (s: AppState, playerId: string): boolean => {
    const p = s.players.find((x) => x.id === playerId)
    return !!p && p.status === 'active' && p.consent.profile && sel.consentCurrent(s, playerId)
  },
  /** Consent lapses a year after it was granted or last renewed. Due-soon = within 30 days. */
  consentRenewal: (s: AppState, playerId: string) => {
    const p = s.players.find((x) => x.id === playerId)
    const base = p?.consent.profile ? (p.consent.renewedAt ?? p.consent.grantedAt ?? p.consent.updatedAt) : null
    if (!base) return null
    const dueOn = addYears(base.slice(0, 10), 1)
    const daysLeft = daysBetween(TODAY, dueOn)
    return { dueOn, daysLeft, status: daysLeft < 0 ? ('overdue' as const) : daysLeft <= 30 ? ('due_soon' as const) : ('ok' as const) }
  },
  consentCurrent: (s: AppState, playerId: string) => {
    const p = s.players.find((x) => x.id === playerId)
    return !!p?.consent.profile && sel.consentRenewal(s, playerId)?.status !== 'overdue'
  },
  /** At 18 the player takes over their own profile and consents from the guardian. */
  adulthood: (p: Player) => ({ adult: p.age >= 18, handoverYear: p.birthYear + 18 }),
  activeShare: (s: AppState, playerId: string, orgId: string) =>
    s.profileShares.find((x) => x.playerId === playerId && x.orgId === orgId && !x.revokedAt && x.expiresOn >= TODAY),
  sharesOf: (s: AppState, playerId: string) => s.profileShares.filter((x) => x.playerId === playerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  viewsOf: (s: AppState, playerId: string) => s.profileViews.filter((v) => v.playerId === playerId).sort((a, b) => b.at.localeCompare(a.at)),
}

/** Everyone a video features: players tagged in its highlight clips plus the profiles it is attached to. */
function videoPlayerIds(s: AppState, v: Video): string[] {
  const tagged = s.clips.filter((c) => v.highlightClipIds.includes(c.id)).flatMap((c) => c.playerIds)
  return [...new Set([...tagged, ...v.attachedPlayerIds])]
}

export const JOURNEY_PLAYER_ID = 'p-salman'
