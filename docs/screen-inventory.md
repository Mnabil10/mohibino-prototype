# Screen inventory

58 routes: the 53 required MVP screens plus 5 supporting screens. All routes use hash routing (`https://Mnabil10.github.io/mohibino-prototype/#/<route>`). The source of truth for this list is `src/lib/routes.ts`, which is also used by the journey map and by `src/test/routes.test.tsx` (every route is rendered in tests and must produce an `h1` without console errors).

Every app screen (inside the role shell) supports the toolbar-driven **loading / empty / error / permission-denied** states through `ScreenState`. Columns below list the extra flow-specific states and key interactions.

## Public experience

| # | Route | Screen | Key interactions | Flow states |
|---|---|---|---|---|
| 1 | `/` | Landing | Hero CTAs, role audience cards (simulated login), featured players, academies, safeguarding section | — |
| 2 | `/discover` | Talent discovery landing | Search → results, position/age quick filters, trending highlights | — |
| 3 | `/search` | Player search results | Text search (AR/EN), position, age, city, academy filters, sort; URL params | No results |
| 4 | `/p/:playerId` | Public player profile | Tabs (overview, highlights, achievements, development), simulated YouTube player, share, request contact via academy | Private profile, scouts-only limited card, preview banner, not found |
| 5 | `/a/:academyId` | Public academy profile | Branches, teams, players, highlights, contact via platform | Not found |
| 6 | `/t/:tournamentId` | Public tournament page | Groups, fixtures, standings, featured talent, register team | Completed vs upcoming, not found |

## Authentication & onboarding

| # | Route | Screen | Key interactions | Flow states |
|---|---|---|---|---|
| 7 | `/auth/role` | Role selection | 10 roles → simulated login | — |
| 8 | `/auth/sign-in` | Sign in | Phone/email tabs, password, remember me | Validation errors |
| 9 | `/auth/sign-up` | Create account | Account type, password strength, terms | Validation errors |
| 10 | `/auth/otp` | OTP verification | 6-digit code, paste support, resend countdown | Invalid code, verifying |
| 11 | `/onboarding/academy` | Academy onboarding wizard | 4 steps with stepper, plan selection, document upload, policy acknowledgement | Step validation, completion |
| 12 | `/invite/:requestId?` | Invitation status | Progress (sent → opened → consent → active), open consent as guardian | Consented, declined, not found |

## Academy administration

| # | Route | Screen | Key interactions | Flow states |
|---|---|---|---|---|
| 13 | `/academy` | Academy dashboard | KPIs, journey checklist, activity, consent overview, requests | — |
| 14 | `/academy/branches` | Branches & facilities | Add branch modal, utilisation | — |
| 15 | `/academy/teams` | Teams list | New team modal, branch filter | — |
| 16 | `/academy/teams/:teamId` | Team details & roster | Roster table, invite to team | Not found |
| 17 | `/academy/players` | Players directory | Search, filters, pagination, export (simulated) | No results |
| 18 | `/academy/players/:playerId` | Player internal details | Tabs, invite guardian, edit, pause (confirm) | Draft / invited / active |
| 19 | `/academy/invitations` | Invitations & consent tracker | Funnel, resend, invite existing/new player, message preview | Invite success |
| 20 | `/academy/staff` | Staff, roles & permissions | Inline role change, invite, remove (confirm), permission matrix | — |
| 54 | `/academy/requests` | Contact-request review | Approve & forward / decline with note, history timeline | Per-status tabs |

## Coach

| # | Route | Screen | Key interactions | Flow states |
|---|---|---|---|---|
| 21 | `/coach` | Coach dashboard | Clips awaiting review, notes, sessions | — |
| 22 | `/coach/performance` | Team performance | Team selector, trends, rankings | — |
| 23 | `/coach/players/:playerId/report` | Development report | Radar vs previous, history, add assessment, export (simulated) | Not found |
| 24 | `/coach/clips/:videoId?` | AI clip review | Timeline, approve/reject, notes, re-tag players, bulk approve, finish review | Picker, consent warnings, review complete |
| 25 | `/coach/notes` | Technical notes & assessments | Filters, add note | Empty filter result |

## Media & AI video studio

| # | Route | Screen | Key interactions | Flow states |
|---|---|---|---|---|
| 26 | `/media` (`/media/library`, `/media/published`) | Media dashboard | Pipeline by status, library tabs, AI quota | — |
| 27 | `/media/upload` | Upload video | Form, drag-and-drop / sample file | Uploading, validation |
| 28 | `/media/processing/:videoId?` | AI processing | Staged progress, skip, detected events, identified players | Processing, complete, picker |
| 29 | `/media/editor/:videoId?` | Highlight & timeline editor | Reorder (buttons + drag), include/exclude, title, branding | Awaiting coach, consent exclusions |
| 30 | `/media/publish/:videoId?` | Publish & attach | Channel, visibility, consented profiles, confirm | Confirmation, success, already published |

## Player

| # | Route | Screen | Key interactions | Flow states |
|---|---|---|---|---|
| 31 | `/player` | Player dashboard | Completeness, consent summary, highlights, feedback | Awaiting guardian consent |
| 32 | `/player/profile` | Edit sports profile | Editable sports fields, read-only guardian-controlled fields, preview | Saved |
| 33 | `/player/videos` | Videos & highlights | Simulated player, clips featuring the player | No highlights yet |
| 34 | `/player/achievements` | Achievements & development | Grouped achievements, history, progression | — |

## Parent / guardian

| # | Route | Screen | Key interactions | Flow states |
|---|---|---|---|---|
| 35 | `/guardian` | Guardian dashboard | Children, pending consents, scout requests | — |
| 36 | `/guardian/consent/:requestId?` | Consent request details | Three consent scopes, visibility, OTP confirmation, decline | Pending, success, already answered |
| 37 | `/guardian/privacy` | Privacy & visibility | Toggles per child, audience matrix, withdraw all (confirm), data download | — |
| 38 | `/guardian/activity` | Activity & scout requests | Approve/decline with note, history | No pending requests |

## Scout / club

| # | Route | Screen | Key interactions | Flow states |
|---|---|---|---|---|
| 39 | `/scout` | Scout dashboard | Recommendations, saved searches, request statuses | — |
| 40 | `/scout/search` | Advanced search | Filters (drawer on mobile), sort, grid/list, compare tray, shortlist modal | No results |
| 41 | `/scout/compare` | Player comparison | Radar overlay, comparison table, remove/clear | Empty |
| 42 | `/scout/shortlists` | Shortlists | Create, delete (confirm) | Empty |
| 43 | `/scout/shortlists/:shortlistId` | Shortlist details | Notes per player, remove, compare all, export (simulated) | Not found |
| 44 | `/scout/contact/:playerId` | Contact request workflow | Stepper, purpose, message, safeguarding acknowledgements | Submitted, existing request |
| 55 | `/scout/requests` | Sent requests | Status tabs, history | — |

## Tournament organizer

| # | Route | Screen | Key interactions | Flow states |
|---|---|---|---|---|
| 45 | `/tournament` | Tournament dashboard | Tournaments, KPIs, next fixtures | — |
| 46 | `/tournament/setup` | Setup wizard | Basics, format, teams, media & consent, review | Validation, created |
| 47 | `/tournament/fixtures` | Teams, fixtures & schedule | Enter scores, standings, add fixture | — |
| 48 | `/tournament/media` | Media & featured talent | Feature consented players, coverage list | Non-consented disabled |

## Platform administration

| # | Route | Screen | Key interactions | Flow states |
|---|---|---|---|---|
| 49 | `/admin` | Platform overview | KPIs, growth, AI usage, alerts | — |
| 50 | `/admin/organizations` | Organizations & academies | Filters, detail drawer, verify / suspend (confirm) | Pending verification |
| 51 | `/admin/plans` | Plans, subscriptions & AI usage | Plan cards, quotas, adjust quota | Quota warning |
| 52 | `/admin/safeguarding` | Consent, safeguarding & audit log | Consent KPIs, policy checklist, filterable audit log, export (simulated) | — |
| 53 | `/admin/support` | Reports, tickets & moderation | Ticket status, reply, moderation actions (confirm) | — |

## Prototype reference

| # | Route | Screen |
|---|---|---|
| 56 | `/notifications` | Notification centre (per role, mark read) |
| 57 | `/journeys` | Journey map with live progress + screen inventory |
| 58 | `/design-system` | Tokens and component gallery |
| — | `*` | 404 page |
