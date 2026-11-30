# Phase 1 — UI & journey audit

Baseline: `main` @ `99f7f81` (live prototype). Scope: every route in `src/lib/routes.ts` (58) plus the planned `/onboarding/player` route, the shared shells in `src/components/layout/shell.tsx`, role config in `src/lib/roles.ts`, and the 17-step primary journey in `src/pages/system/Journeys.tsx`.

Priorities: **P0** = North Star (redesign first, Phase 3). **P1** = high-traffic or emotionally important screens, rolled out first in Phase 5. **P2** = admin, settings and reference screens, rolled out last.

---

## 1. Current system in one paragraph

- **Stack:** React 19 + Vite 8 + TypeScript + Tailwind 4 (`@theme` tokens in `src/index.css`), HashRouter, lazy routes (`src/App.tsx`), local mock state persisted to `localStorage` (`src/lib/store.tsx`).
- **Five layouts:**
  - `PublicLayout`: navy header and footer.
  - `AuthLayout`: split screen with a `pitch-bg` panel.
  - `ReferenceLayout`: plain white header.
  - `AppShell`: used by every role. It has:
    - a **264 px navy sidebar** (logo, organisation badge, role nav, then notifications, journeys, design system, public site);
    - a **white 64 px top bar** (role badge, bell, user chip, sign-out);
    - white `Card`s on a `#f4f7f9` canvas;
    - on mobile, a 5-slot **bottom nav** (first 4 nav items + "More" drawer).
  - The device-preview iframe.
- **Screen states:** every app screen wraps its body in `ScreenState`, so the prototype toolbar can force the loading, empty, error or denied state.
- **Content pattern:** nearly every screen is `PageHeader` → `StatCard` row → 2-column grid of `Card`s with `CardHeader` → lists, tables and charts (`DataTable`, `BarChart`, `RadarChart`, `Timeline`).

The functional coverage is strong: journeys, permissions, consent gating and audit all work. The weakness is **experience**. The product reads as a well-built back-office tool rather than a football talent stage.

---

## 2. Traditional dashboard patterns that weaken the experience

| # | Pattern | Where | Why it hurts |
|---|---|---|---|
| 1 | **KPI StatCard rows with no meaning attached** | `player/Dashboard.tsx` (Matches, Goals, Minutes, Rating), `coach/Dashboard.tsx` (My teams, Players, Clips to review, Notes this month), `academy/Dashboard.tsx` (5 cards), `scout/Dashboard.tsx` (4), `admin/Overview.tsx` (8), `media/Dashboard.tsx` (5), `tournament/Dashboard.tsx`, `academy/Branches.tsx`, `academy/Invitations.tsx`, `academy/TeamDetail.tsx`, `coach/Performance.tsx`, `admin/Safeguarding.tsx`, `admin/Support.tsx` | Numbers carry no "what this means for me" and no "what to do next". A player sees "Rating 7.4" with no context, trend or route to improvement. Principle 5 ("every metric should explain what it means") is broken on every home screen. |
| 2 | **Generic `PageHeader` + card grid on every screen** | All 50+ app pages | Every role's home looks the same: title, subtitle, buttons, grid. There is no hero, no current objective and no sense of place. Command centres don't feel like command centres. |
| 3 | **One sidebar for every role** | `AppShell`/`SideNav` in `shell.tsx` | A 15-year-old player, a guardian, a scout and a platform admin all get the same navy admin sidebar with an emerald active pill. It has no role identity and no "current mission" slot. Reference links (journey map, design system) sit beside real navigation. |
| 4 | **Bottom nav = first four sidebar items** | `AppShell` mobile nav (`role.nav.slice(0, 4)`) | No primary action on mobile. A player can't "add a moment" or a coach "capture feedback" with one thumb, and the role's most important action may land in "More". It doesn't feel like a native sports app. |
| 5 | **Emoji greeting as the only warmth** | `player/Dashboard.tsx` (`أهلًا سلمان 👋`) | The emotional promise is carried by an emoji. There is no spotlight, no identity and no "you are here in your journey". |
| 6 | **Completeness as a plain progress bar** | `player/Dashboard.tsx` (`ProgressBar` + checklist) | Profile completeness is framed as admin data entry, not **scouting readiness**. It doesn't say why each item matters ("scouts filter by verified highlights"). |
| 7 | **Tables-first, list-first discovery** | `scout/Search.tsx` (filters sidebar + PlayerCard grid), `public/SearchResults.tsx`, `academy/Players.tsx` (`DataTable`) | Scouting feels like querying a database. There is no prospect "reveal", no evidence (video) at the point of decision, and no current-vs-potential signal. |
| 8 | **Comparison = table + one radar** | `scout/Compare.tsx` (`ComparisonTable`, `RadarChart`) | No evidence per attribute, no potential, no notebook, and no clear "who wins where". |
| 9 | **No celebration of milestones** | Journey success states across `guardian/Consent.tsx`, `media/Publish.tsx`, `coach/ClipReview.tsx` ("review complete"), `scout/_shared.tsx` (shortlist modal), `auth/AcademyOnboarding.tsx` (completion) | Meaningful moments (first highlight published, consent granted, shortlisted, evaluation done) end in a toast or a `Callout`. The product never says "this mattered". |
| 10 | **Notifications sorted by time, not by required action** | `system/Notifications.tsx`, top-bar bell in `shell.tsx` | "Guardian must approve a scout request" sits beside "highlight published". Nothing separates *needs you* from *for your information*. |
| 11 | **Identical visual identity across roles** | `index.css` tokens + `AppShell` | Same light canvas, same cards, same emerald active state. Player pride, coach control, scout discovery and admin vigilance get the same look. |
| 12 | **Light admin aesthetic on talent screens** | `public/PublicPlayer.tsx` (12 Cards), `player/*`, `p/:id` | The player profile, the most emotional artefact in the product, is a stack of white admin cards. It doesn't feel like a stage or a passport. |
| 13 | **Charts without narrative** | `player/Achievements.tsx` (`BarChart` + `RadarChart`), `coach/DevReport.tsx`, `coach/Performance.tsx`, `admin/Overview.tsx` | Development is drawn, not told. There is no "before → after", no chapters and no coach attribution of change. |
| 14 | **Video is a thumbnail grid** | `player/Videos.tsx`, `media/Dashboard.tsx`, `public/PublicPlayer.tsx` highlights tab | No reel, no tagged moment rail and no performance context per clip, even though clip-level data (`Clip.kind`, `start/end`, `label`) already exists. |
| 15 | **Wizards look like forms** | `auth/AcademyOnboarding.tsx`, `tournament/Setup.tsx`, `scout/ContactRequest.tsx` (`Stepper` + `Card`) | First-run moments (the academy's first day, a player's first profile) feel like paperwork. There is no player onboarding at all; the player meets the product on a dashboard. |
| 16 | **Generic empty states** | `EmptyState` usages (for example "لا توجد فيديوهات بعد" / "No videos yet") | They state absence rather than explaining how to create the first meaningful result (for example "أضف لحظة تُظهر موهبتك"). |

---

## 3. Screen inventory

Legend for components: SH Spotlight Hero · JR Journey Rail · TP Talent Passport · HR Highlight Reel · MR Momentum Ring · MC Mission Card · SL Scout Lens · PS Progress Story · SM Spotlight Moment · MT Matchday Timeline · CB Command Bar · AD Action Dock. Existing primitives are named as in code (`DataTable`, `Stepper`, `Modal`…). Every app route also inherits **CB** (desktop) and **AD** (mobile) from the new shell.

### Public experience

| # | Route | Role | Purpose | Primary action | Emotional moment | Current usability problem | Current visual problem | Reusable components | Priority |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `/` | Visitor (all) | Explain the promise; route each audience | Choose role / register academy | "Every talent deserves a stage" — awe, belonging | Role cards are generic; no story of how talent moves from academy to scout | Navy hero + white sections; reads like a SaaS homepage | SH, JR (tunnel→spotlight chapters), HR teaser, TP preview, MC (role CTAs) | **P0** |
| 2 | `/discover` | Visitor / scout | Public discovery landing | Search talent | Curiosity — "who's rising?" | Search, trending and academies are equal weight; no hook | Card collage; no featured "on stage" talent | SH, HR (trending), SL-lite filters, `PlayerCard` | P1 |
| 3 | `/search` | Visitor / scout | Filtered player results | Open a profile | Discovery | Filters above a flat grid; sort is buried | Plain cards; no evidence of quality (video, verification) | SL filters, `PlayerCard` → prospect card, `EmptyState` with guidance | P1 |
| 4 | `/p/:playerId` | Public / scout / player | Player's public identity | Watch highlight / request contact via academy | Pride (player), confidence (scout) | Four tabs hide evidence; contact CTA competes with share | 12 white cards; radar, bars and timeline in isolation | **TP**, **HR**, **PS**, SH, SM (scout first-open reveal) | **P0** |
| 5 | `/a/:academyId` | Public / guardian / scout | Academy credibility | Contact via platform / view players | Trust — "a serious talent producer" | Branches, teams and players listed with no outcomes story | Generic about + card lists | SH (academy identity), JR (talent outcomes), HR, `PlayerCard` | P1 |
| 6 | `/t/:tournamentId` | Public | Tournament page | Register team / view fixtures | Matchday energy | Tabs for groups, fixtures and standings; no live/next-match focus | Admin-style tables | MT, SH (event hero), scoreboard count-up, featured TP cards | P1 |

### Authentication & onboarding

| # | Route | Role | Purpose | Primary action | Emotional moment | Current usability problem | Current visual problem | Reusable components | Priority |
|---|---|---|---|---|---|---|---|---|---|
| 7 | `/auth/role` | All | Choose simulated role | Pick role | "Which seat do I take?" | 10 equal tiles; no hint of what each role gets | Plain grid on white | Role identity cards (accent + motif), CB preview | P1 |
| 8 | `/auth/sign-in` | All | Sign in | Submit | Calm, fast | Fine functionally | Split screen generic `pitch-bg` | Tunnel panel (SH-lite) | P2 |
| 9 | `/auth/sign-up` | All | Create account | Submit | Starting a journey | Account type choice is a select, not a story | Same as sign-in | Tunnel panel, JR (what happens next) | P2 |
| 10 | `/auth/otp` | All | Verify code | Enter 6 digits | Security, reassurance | Fine | Plain | `OtpInput`, success confirmation motion | P2 |
| 11 | `/onboarding/academy` | Academy owner | 4-step academy setup | Complete wizard | "Our academy now has a stage" | Long form steps; completion is a callout | `Stepper` + cards | JR (wizard rail), SM (first successful onboarding), MC (next: create first team) | P1 |
| 12 | `/invite/:requestId?` | Guardian / player | Invitation status | Open consent as guardian | Transparency — "nothing is public yet" | Status progression is text-heavy | Cards + callouts | JR (sent → opened → consent → active), `Callout` | P1 |
| 59 | `/onboarding/player` *(new)* | Player | First-run after guardian consent: identity, goals, first moment, reveal | Finish and reveal Talent Passport | "My football identity is real" | **Does not exist**: players land cold on the dashboard | — | SH, JR, TP (built live), MC (first mission), **SM (profile reveal)** | **P0** |

### Academy administration

| # | Route | Role | Purpose | Primary action | Emotional moment | Current usability problem | Current visual problem | Reusable components | Priority |
|---|---|---|---|---|---|---|---|---|---|
| 13 | `/academy` | Academy owner / ops | Academy home | Act on the top operational alert | "We produce talent" — control and pride | 5 KPIs + checklist + activity; no funnel or priority | KPI row + white grid | **SH** (academy identity), **JR** (development funnel), MC (alerts), MT, PS (talent outcomes), squad-health ring | **P0** |
| 14 | `/academy/branches` | Academy | Branches and facilities | Add branch | Operational confidence | Utilisation bars without meaning | StatCards + cards | Facility cards, MT (schedule), `Modal` | P2 |
| 15 | `/academy/teams` | Academy | Teams list | New team | Squad overview | Table of teams; no health signal | `DataTable` | Squad cards (record, health), `Modal` | P2 |
| 16 | `/academy/teams/:teamId` | Academy | Team roster | Invite to team | Squad pride | Roster table; no formation or readiness | StatCards + table | Squad sheet (pitch formation), MT, HR | P1 |
| 17 | `/academy/players` | Academy | Player directory | Open player / export | Overview of the talent pool | Table with filters; no status funnel | `DataTable` + `Pagination` | JR filter (draft → active → published), compact TP rows | P1 |
| 18 | `/academy/players/:playerId` | Academy | Internal player record | Invite guardian / edit | Stewardship | Tabs hide consent state; actions scattered | Tabs + cards | TP (internal view), JR (consent), PS, `ConfirmDialog` | P1 |
| 19 | `/academy/invitations` | Academy | Invitations and consent funnel | Invite player / resend | Momentum in onboarding | Funnel exists but as StatCards | StatCards + table | JR (consent funnel), MC (resend expiring), `Modal` | P1 |
| 20 | `/academy/staff` | Academy | Staff and permissions | Invite / change role | Team readiness | Permission matrix dense | Table | Role identity chips, `DataTable`, `ConfirmDialog` | P2 |
| 54 | `/academy/requests` | Academy | Review scout contact requests | Approve & forward / decline | Protective gatekeeper | Status tabs; history buried | Tabs + timeline | MC (request), JR (academy → guardian → decision), `Timeline` | P1 |

### Coach

| # | Route | Role | Purpose | Primary action | Emotional moment | Current usability problem | Current visual problem | Reusable components | Priority |
|---|---|---|---|---|---|---|---|---|---|
| 21 | `/coach` | Coach | Coach home | Start today's session / clear evaluation queue | "I am shaping players" | 4 KPIs + lists; no today, no readiness | KPI row + white cards | **SH** (Training Command Center), **MT** (session timeline), readiness grid, MC (evaluation queue), quick feedback, PS | **P0** |
| 22 | `/coach/performance` | Coach | Team performance | Switch team / spot trends | Insight | Charts + table with no "so what" | Bar charts + StatCards | Trend story cards, PS (team), `AttributeBars` with deltas | P1 |
| 23 | `/coach/players/:playerId/report` | Coach | Development report | Add assessment | "My work changed this player" | Radar vs previous is good but buried | Radar + timeline cards | PS (before/after), TP (coach view), SM (evaluation completed) | P1 |
| 24 | `/coach/clips/:videoId?` | Coach | Approve AI clips | Approve/reject, finish review | Editorial authority | Dense; consent warnings small | Timeline + cards | HR (review mode), `VideoTimeline`, SM (review complete → first highlight) | P1 |
| 25 | `/coach/notes` | Coach | Notes and assessments | Add note | Mentorship | List with filters | Cards | Quick feedback composer, PS | P2 |

### Media & AI video studio

| # | Route | Role | Purpose | Primary action | Emotional moment | Current usability problem | Current visual problem | Reusable components | Priority |
|---|---|---|---|---|---|---|---|---|---|
| 26 | `/media` (`/library`, `/published`) | Media manager | Studio home | Upload / continue pipeline item | Broadcast production control | Pipeline by status as StatCards | KPI row + tabs | JR (pipeline: upload → AI → review → edit → publish), HR library, MC | P1 |
| 27 | `/media/upload` | Media | Upload match video | Upload | "Capture the moment" | Form-first | Cards + FileUpload | Drop zone with broadcast framing, MC | P1 |
| 28 | `/media/processing/:videoId?` | Media | AI processing | Wait / skip / review | Anticipation | Progress fine; detected events list plain | Cards | AiProgress (progress sweep), HR moment rail preview | P1 |
| 29 | `/media/editor/:videoId?` | Media | Build highlight | Reorder / include | Storytelling | Reorder via buttons; preview weak | Cards | **HR** (editor mode), `VideoTimeline` | P1 |
| 30 | `/media/publish/:videoId?` | Media | Publish to YouTube (sim) | Confirm publish | "It's live" | Success is a callout | Cards + embed | SM (first highlight published), `SimulatedYouTube` | P1 |

### Player

| # | Route | Role | Purpose | Primary action | Emotional moment | Current usability problem | Current visual problem | Reusable components | Priority |
|---|---|---|---|---|---|---|---|---|---|
| 31 | `/player` (also **mobile player home** at 390 px) | Player | Career Command Center | Do "خطوتك التالية" (next step) | "I'm improving; someone can discover me" | Stats without meaning; completeness = admin checklist; no next step; no schedule | Emoji header + StatCards + white cards; generic on mobile | **SH**, **MR**, **MC**, **MT**, JR (scouting readiness), HR teaser, skills evolution, coach feedback, SM, **AD** | **P0** |
| 32 | `/player/profile` | Player | Edit sports profile | Save | Ownership of identity | Guardian-locked fields mixed in | Form cards + PlayerCard preview | TP live preview, readiness deltas per field | P1 |
| 33 | `/player/videos` | Player | Videos and highlights | Watch / share highlight | "This is my best football" | Player embed + flat list; no moments | Cards | **HR** (tagged moment rail, context), empty state → "أضف لحظة تُظهر موهبتك" | **P0** |
| 34 | `/player/achievements` | Player | Achievements and development | Review progression | Recognition | Bar + radar + list, no story | Charts in cards | PS, achievement reveal (SM), `RadarChart` | P1 |

### Parent / guardian

| # | Route | Role | Purpose | Primary action | Emotional moment | Current usability problem | Current visual problem | Reusable components | Priority |
|---|---|---|---|---|---|---|---|---|---|
| 35 | `/guardian` | Guardian | Family home | Respond to pending consent/request | Clarity, trust, pride | Children, consents and requests are equal weight | Generic cards | SH (child progress story), MC (action centre), MT (activities), PS (milestones, no pressure) | P1 |
| 36 | `/guardian/consent/:requestId?` | Guardian | Consent decision | Grant with code / decline | Safety and control | Long page; scopes well explained | 7 cards | JR (what each scope unlocks), `ConsentCard`, success confirmation (calm, not celebratory) | P1 |
| 37 | `/guardian/privacy` | Guardian | Visibility controls | Toggle / withdraw | Control | Matrix is dense | Toggles in cards | Audience matrix restyle, `ConfirmDialog` | P1 |
| 38 | `/guardian/activity` | Guardian | Scout requests and history | Approve / decline with note | Protective decision | Requests and history in tabs | Tabs + timeline | MC (decision), JR (request path), `Timeline` | P1 |

### Scout / club

| # | Route | Role | Purpose | Primary action | Emotional moment | Current usability problem | Current visual problem | Reusable components | Priority |
|---|---|---|---|---|---|---|---|---|---|
| 39 | `/scout` | Scout | Scout home | Review recommendations / follow-ups | Professional discovery | KPI row + lists; no watchlist reminders | StatCards + cards | SH (Scout Lens identity), discovery feed, MC (follow-ups), MT | P1 |
| 40 | `/scout/search` | Scout | Talent discovery | Inspect prospect / shortlist | "I found someone" | Filters drawer + grid; no evidence or potential at decision point | Card grid | **SL** (inspection panel), prospect cards with readiness vs potential, HR snippet, SM (prospect reveal, shortlist add) | **P0** |
| 41 | `/scout/compare` | Scout | Side-by-side comparison | Decide / shortlist / request | Analytical confidence | Table + radar only | Cards | **SL** (overlay, evidence per attribute, notebook), `RadarChart` | **P0** |
| 42 | `/scout/shortlists` | Scout | Shortlists | Create / open | Organisation | Plain cards | Cards | Shortlist boards, MC (follow-up reminders) | P1 |
| 43 | `/scout/shortlists/:shortlistId` | Scout | Shortlist detail | Notes / compare all | Notebook focus | Notes inline in a list | Cards | Evaluation notebook, SL, TP rows | P1 |
| 44 | `/scout/contact/:playerId` | Scout | Contact request | Submit via academy | Respectful, compliant approach | Stepper form | Stepper + cards | JR (academy → guardian path), SM (trial invitation accepted, later) | P1 |
| 55 | `/scout/requests` | Scout | Sent requests | Track status | Anticipation | Tabs + history | Tabs | JR per request, `Timeline` | P2 |

### Tournament organizer

| # | Route | Role | Purpose | Primary action | Emotional moment | Current usability problem | Current visual problem | Reusable components | Priority |
|---|---|---|---|---|---|---|---|---|---|
| 45 | `/tournament` | Organizer | Tournament home | Open next fixture | Matchday control | KPI row | StatCards | SH (event), MT (fixtures), scoreboard | P2 |
| 46 | `/tournament/setup` | Organizer | Setup wizard | Create tournament | Launching an event | Form wizard | `Stepper` | JR wizard, SM (tournament created) | P2 |
| 47 | `/tournament/fixtures` | Organizer | Fixtures and scores | Enter score | Live match energy | Table entry | `DataTable` + modals | Scoreboard count-up, MT, standings | P2 |
| 48 | `/tournament/media` | Organizer | Featured talent | Feature consented player | Showcasing | Disabled states fine | Tabs + cards | TP cards, HR | P2 |

### Platform administration

| # | Route | Role | Purpose | Primary action | Emotional moment | Current usability problem | Current visual problem | Reusable components | Priority |
|---|---|---|---|---|---|---|---|---|---|
| 49 | `/admin` | Platform admin | Mission Control | Resolve top safety/verification item | Vigilance and calm control | 8 KPIs; alerts not prioritised | KPI wall + bar chart | SH (Mission Control), health rings, escalation queue (MC), MT | P1 |
| 50 | `/admin/organizations` | Admin | Orgs and verification | Verify / suspend | Due diligence | Filter + table + drawer works | Table | Verification queue cards, JR (verification), `Drawer` | P2 |
| 51 | `/admin/plans` | Admin | Plans and AI usage | Adjust quota | Resource control | Quota warnings small | Cards + chart | Usage rings, `ProgressCard` | P2 |
| 52 | `/admin/safeguarding` | Support / admin | Consent, safeguarding, audit | Filter / export audit | Accountability | Audit log table only | StatCards + table | Audit timeline, escalation and resolution states | P1 |
| 53 | `/admin/support` | Support | Tickets and moderation | Reply / action report | Resolution | Tabs + tables | StatCards + tables | Escalation queue, resolution states, `Drawer` | P2 |

### Prototype reference

| # | Route | Role | Purpose | Primary action | Emotional moment | Current usability problem | Current visual problem | Reusable components | Priority |
|---|---|---|---|---|---|---|---|---|---|
| 56 | `/notifications` | All | Notification centre | Act on item | "What needs me?" | Time-sorted; no "needs action" grouping | Tabs + list | Priority groups (needs you / updates), MC | P1 |
| 57 | `/journeys` | Reviewer | Journey map | Continue at step N | Orientation | Fine | Light cards | JR (17 steps), progress sweep | P2 |
| 58 | `/design-system` | Reviewer / dev | Tokens and components | Browse | Confidence in the system | Old token gallery only | Light cards | Signature component gallery with all states (AR/EN, loading/empty/error, reduced motion) | P1 |
| — | `*` | All | 404 | Go home | Calm recovery | Fine | Plain | "Off the pitch" empty state | P2 |
| — | Spotlight Moment overlay | Player / scout / academy / coach | Celebrate meaningful milestones (reveal, first highlight, evaluation, shortlist) | Continue to next action / skip | Recognition | **Missing**: only toasts and callouts | — | **SM**, MC (next action after) | **P0** |

**Rows: 60** (58 existing routes + `/onboarding/player` + Spotlight Moment overlay), plus the 404 page.

---

## 4. Journey audit — 17-step primary journey

| Step | Who | Screen | Emotional beat it should have | Cinematic moment? |
|---|---|---|---|---|
| 1 Academy creates profile | Academy owner | `/onboarding/academy` | "Our stage is open" | **Yes**: first successful onboarding (brief spotlight on academy crest/name → next mission "create your first team") |
| 2 Academy creates team | Academy owner | `/academy/teams` | Squad forming | No (fast task) |
| 3 Academy invites player | Academy owner | `/academy/invitations` | Opening a door for a child | No (success confirmation only) |
| 4 Guardian reviews invitation | Guardian | `/invite` | Transparency, nothing public yet | No |
| 5 Guardian grants consent | Guardian | `/guardian/consent` | Trust, control, quiet pride | Calm success confirmation, **not** a celebration (no pressure on the child) |
| 6 Media uploads match | Media manager | `/media/upload` | Capturing the moment | No |
| 7 AI processing | Media manager | `/media/processing` | Anticipation | No (progress sweep motion only) |
| 8 AI suggests clips | Media manager | `/media/processing` | "There's talent in this footage" | No |
| 9 Coach reviews clips | Coach | `/coach/clips` | Editorial authority | Evaluation-completed confirmation (short) |
| 10 Build final highlight | Media manager | `/media/editor` | Storytelling | No |
| 11 Publish to YouTube | Media manager | `/media/publish` | "It's live" | **Yes**: first highlight published |
| 12 Highlight on player profile | Player | `/p/p-salman`, `/player/videos` | "This is my football identity" | **Yes**: player profile reveal (Talent Passport) |
| 13 Scout discovers player | Scout | `/scout/search` | "I found someone" | **Yes**: cinematic prospect reveal on first open |
| 14 Compare & shortlist | Scout | `/scout/compare` | Analytical confidence | **Yes**: shortlist addition (short, scout-side; player sees "a scout shortlisted you" only via academy-mediated notification) |
| 15 Scout submits contact request | Scout | `/scout/contact/p-salman` | Respectful approach | No (compliance confirmation) |
| 16 Academy & guardian review | Academy → guardian | `/academy/requests`, `/guardian/activity` | Protection, informed decision | No |
| 17 Approved/declined + audit | Support | `/admin/safeguarding` | Accountability | **Yes, on approval**: trial invitation (player/guardian side). Declines stay neutral. |

Moments outside the 17 steps that also qualify: skill-level improvement after an assessment (`/coach/players/:id/report` → player), coach recognition (note with rating ≥ 4), academy acceptance (player activated), and major achievement (`Achievement.kind = 'award' | 'selection'`).

---

## 5. Biggest gaps per role

- **Player**:
  - No onboarding.
  - No "next step".
  - Stats with no meaning.
  - Completeness isn't framed as scouting readiness.
  - Video isn't a reel.
  - No celebration.
  - The mobile home is the desktop layout stacked, with no primary action.
- **Guardian**:
  - Pending actions aren't separated from information.
  - Progress isn't told as a story.
  - Consent success has no calm, reassuring confirmation.
  - The look is the same as the admin screens.
- **Coach**:
  - No "today" (session plan, squad readiness).
  - The evaluation queue is implicit.
  - No quick feedback capture.
  - Development before/after is buried in a report page.
- **Scout**:
  - Discovery is a filtered grid.
  - No evidence (video) or potential at the moment of decision.
  - Comparison lacks per-attribute evidence and a notebook.
  - No watchlist or follow-up reminders.
  - No prospect reveal.
- **Academy**:
  - The home is a KPI row; there's no development funnel, squad health, coach activity or talent outcomes.
  - Alerts aren't prioritised.
  - The public identity (`/a/:id`) doesn't sell credibility.
- **Media**:
  - The pipeline is shown as counters.
  - The editor isn't reel-centric.
  - Publishing the first highlight isn't marked.
- **Admin / support**:
  - A KPI wall rather than Mission Control.
  - No escalation or resolution states.
  - The audit is a table, not a story.
- **Organizer**:
  - No matchday energy (scoreboard, live/next fixture).
  - Setup is a form.
- **Cross-cutting**:
  - One sidebar and one light theme for all roles.
  - Notifications aren't prioritised by required action.
  - Reference links are mixed into real navigation.
  - Generic empty states.
  - No motion language beyond `rise` and `shimmer`.
