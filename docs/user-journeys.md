# User journeys

All journeys are clickable in the prototype. Open `#/journeys` for the live, progress-tracked version of the primary journey. Every step's button switches to the correct role (simulated login) before navigating.

Fictional personas used throughout:

| Persona | Role |
|---|---|
| Fahad Al-Subaie | Academy owner, Al Nokhba Talent Academy (Riyadh) |
| Reem Al-Dossary | Media manager, Al Nokhba |
| Coach Majed Al-Shehri | Coach, Nokhba U15 / U17 |
| Salman Al-Otaibi (15) | Journey player — winger, Nokhba U15. Starts as a **draft** (not invited, private) |
| Abdullah Al-Otaibi | Salman's guardian (also guardian of Rayan, 12) |
| Khalid Al-Mutairi | Scout, Al Madar Sports Club |
| Turki Al-Anazi | Support & compliance |

## Primary journey — from academy to scout decision

| # | Step | Role | Route | What to do | Result in data |
|---|---|---|---|---|---|
| 1 | Academy creates its profile | Academy owner | `#/onboarding/academy` | Walk the 4-step wizard (identity → branches → programmes & plan → verification), accept the safeguarding policy, finish | `onboardingDone = true`, academy profile updated, audit entry |
| 2 | Academy creates a team | Academy owner | `#/academy/teams` | *New team* → name, age group, branch, coach | New team; opens team details |
| 3 | Academy invites a player | Academy owner | `#/academy/invitations` | *Invite player* → existing draft player Salman, team, WhatsApp | Invitation + pending onboarding consent request; Salman → *invited*; guardian notified |
| 4 | Guardian receives and reviews the invitation | Guardian | `#/invite/:requestId` | Read what will be shared; *Review and give consent* | Invitation → *opened* |
| 5 | Guardian grants consent | Guardian | `#/guardian/consent/:requestId` | Toggle profile / publishing / scout visibility, choose visibility level, confirm with a 6-digit code (any digits) | Salman → *active*, consent stored with timestamp, academy notified, audit entry |
| 6 | Media manager uploads a match video | Media manager | `#/media/upload` | Fill title/team/date, *Use sample file*, submit | Video in *processing* |
| 7 | AI processing is simulated | Media manager | `#/media/processing/:id` | Watch the staged progress (or *Skip simulation*) | Video → *review* |
| 8 | AI suggests clips and identifies players | Media manager | same | See detected events, identified players and consent flags | 9 suggested clips with confidence |
| 9 | Coach reviews clips | Coach | `#/coach/clips/:id` | Approve, reject, annotate, re-tag players; *Finish review* | Clip statuses + notes; video → *editing* |
| 10 | Media manager builds the highlight | Media manager | `#/media/editor/:id` | Reorder (buttons or drag), include/exclude, title | Highlight clip order saved; video → *ready* |
| 11 | Publish to YouTube (simulated) | Media manager | `#/media/publish/:id` | Choose channel + visibility, select consented profiles, confirm | Video → *published*, `sim-…` YouTube id |
| 12 | Highlight appears on the profile | Player / public | `#/p/p-salman`, `#/player/videos` | Open the profile | Highlight listed with the simulated player |
| 13 | Scout discovers the player | Scout | `#/scout/search` | Filter by winger / age; Salman appears only after scout-visibility consent | — |
| 14 | Scout compares and shortlists | Scout | `#/scout/compare`, `#/scout/shortlists` | Add to compare, add to a shortlist | Compare list + shortlist updated |
| 15 | Scout submits a contact request | Scout | `#/scout/contact/p-salman` | Purpose, message, safeguarding acknowledgements, submit | Request *awaiting academy*; academy notified |
| 16 | Academy and guardian review | Academy owner → Guardian | `#/academy/requests` → `#/guardian/activity` | Academy approves & forwards (or declines); guardian approves or declines with a note | Status → *awaiting guardian* → *approved/declined*; history timeline |
| 17 | Decision with audit trail | Support & compliance | `#/admin/safeguarding` | Filter the audit log by *contact* | Every step recorded with actor, role and time |

### Safeguarding rules visible in the journey

- Salman is invisible to scouts and the public until step 5.
- Clips featuring a player without publishing consent are flagged in coach review and excluded in the editor/publish steps.
- No screen shows a guardian's phone number or a minor's contact details to scouts; approved requests are coordinated through the academy liaison.
- Guardians can change or withdraw any consent later at `#/guardian/privacy`.

## Secondary journeys

| Journey | Route sequence |
|---|---|
| Public visitor explores talent | `#/` → `#/discover` → `#/search?position=W` → `#/p/p-mishal` → `#/a/a-suqoor` |
| New account sign-up | `#/auth/sign-up` → `#/auth/otp` → role home |
| Returning sign-in | `#/auth/sign-in` → `#/auth/otp` → role home |
| Guardian handles a tournament consent | `#/guardian` → `#/guardian/consent/cr-rayan-pub` |
| Coach development cycle | `#/coach` → `#/coach/performance` → `#/coach/players/p-salman/report` → `#/coach/notes` |
| Academy staff management | `#/academy/staff` (invite, change role, remove) |
| Organizer runs a tournament | `#/tournament/setup` → `#/tournament/fixtures` (enter scores) → `#/tournament/media` → `#/t/tr-cup` |
| Platform admin verifies an academy | `#/admin` → `#/admin/organizations` (Talent Valley → verify) |
| Support moderates content | `#/admin/support` (tickets, moderation queue) → `#/admin/safeguarding` |

## Demonstrating UI states

Open **Controls** in the prototype toolbar → **Screen state**:

| State | How it appears |
|---|---|
| Loading | Skeleton layout on any app screen |
| Empty | Screen-specific empty state with a next action |
| Error | Error panel with *Retry* (returns to normal) |
| No permission | Permission-denied panel |

Flow-specific states (processing, confirmation dialogs, success screens, validation errors, consent-missing warnings) appear naturally inside the screens. Opening an area your role cannot access (e.g. `#/admin` as a guardian) shows the real permission-denied state with role-switch buttons.
