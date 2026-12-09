# MOHIBINO | موهبينو — Interactive Prototype

> **Every Talent Deserves a Stage** · **كل موهبة تستحق فرصة للظهور**
> Sports Talent Network · منصة اكتشاف وتطوير المواهب الرياضية

| | |
|---|---|
| **Live prototype** | https://Mnabil10.github.io/mohibino-prototype/ |
| **Repository** | https://github.com/Mnabil10/mohibino-prototype |
| **Journey map** | https://Mnabil10.github.io/mohibino-prototype/#/journeys |
| **Design system** | https://Mnabil10.github.io/mohibino-prototype/#/design-system |

This is a **visual and interaction prototype only**. There is no backend, no database, no paid API, no real AI processing and no real personal data. Every name, academy, club, statistic and video in the prototype is fictional, and all state is simulated locally in the browser (`localStorage`). It is meant as a clickable development reference for product, design, engineering and safeguarding reviewers.

> **Pilot live mode.** The same repository also builds a separate pilot app that talks to
> [`mohibino-backend`](https://github.com/Mnabil10/mohibino-backend) when built with `VITE_APP_MODE=live` and
> `VITE_API_URL` (see [`.env.example`](.env.example)). That build has no demo code, no seed data and no role switcher;
> the default build is this demo, unchanged. How to run it, the screens, the session storage model and the tests:
> [`docs/LIVE_MODE.md`](docs/LIVE_MODE.md).

> **Cinematic redesign — "From the tunnel to the spotlight" (in review).** The branch `redesign/cinematic-experience` carries the new experience system: floodlit tokens, 12 signature components, a role-aware shell (Command Bar, Ctrl/⌘ K search, priority notifications, mobile Action Dock) and 10 North Star screens. Start with [`docs/redesign/02-experience-system.md`](docs/redesign/02-experience-system.md). The audit, rollout plan and screenshot review are in [`docs/redesign/`](docs/redesign/). The live site above still shows v1 until the direction is approved.

---

## 1. Product overview

MOHIBINO is an **academy-first B2B2C platform** for discovering, developing, presenting and connecting sports talent. Football is the launch sport; the brand, data model and UI are sport-agnostic so other sports can be added later.

Core principles demonstrated by the prototype:

- **Academy-first** — academies own rosters, teams, invitations and media.
- **Consent-first for minors** — nothing is public, published or visible to scouts until a guardian grants the specific consent (profile, publishing, scout visibility). Consent can be changed or withdrawn at any time.
- **Arabic RTL first**, English LTR supported everywhere.
- **YouTube is the public video showcase**; MOHIBINO owns the structured player profile, permissions, consent records and discovery.
- **AI assists, humans decide** — AI suggests clips and identifies players; every suggestion requires coach review before anything is published.
- **No direct contact with minors** — scouts never receive private contact details. Contact requests go to the academy, then the guardian, with a full audit trail.

## 2. Architecture

```
src/
├─ main.tsx / App.tsx        HashRouter + providers + route table (lazy-loaded pages)
├─ index.css                 Tailwind v4 + design tokens (@theme) + fonts
├─ lib/
│  ├─ i18n.tsx               Language context (ar/en), dir switching, t('ar','en'), formatters
│  ├─ roles.ts               10 role definitions, navigation per role, area permissions
│  ├─ types.ts               Domain model (Player, Academy, Consent, Video, Clip, ContactRequest, …)
│  ├─ seed.ts                Fictional demo data + deterministic AI clip generator
│  ├─ store.tsx              App state, all simulated actions, localStorage persistence, selectors
│  └─ routes.ts              Screen inventory (used by the journey map and the route tests)
├─ components/
│  ├─ ui/primitives.tsx      Buttons, inputs, OTP, toggle, tabs, stepper, badges, avatar, logo …
│  ├─ ui/feedback.tsx        Toasts, modal, drawer, confirm dialog, empty/error/denied/loading states
│  ├─ ui/data.tsx            Stat/progress cards, responsive table, pagination, radar & bar charts, timeline
│  ├─ ui/domain.tsx          Player/academy/video/consent cards, AI progress, video timeline, comparison …
│  └─ layout/                Prototype toolbar, device preview, app shell, public/auth/reference layouts
├─ pages/<area>/*.tsx        One file per screen (public, auth, academy, coach, media, player,
│                            guardian, scout, tournament, admin, system)
└─ test/                     Vitest: journey logic + render test for every route
```

- **Routing:** `HashRouter` so deep links and page refreshes work on GitHub Pages without server rewrites (`/#/academy/teams`).
- **State:** one React context (`StoreProvider`) holding an `AppState` object. Actions are plain functions that produce a new state, append audit entries and notifications, and persist to `localStorage` (`mohibino.state.v1`). The device-preview iframe stays in sync via the `storage` event.
- **Permissions:** each role declares which app areas it can open; other areas render the permission-denied state with a one-click role switch.
- **Screen states:** `ScreenState` wraps every app screen so the toolbar can force *loading*, *empty*, *error* or *permission-denied* on any page. Processing, confirmation and success states live inside the relevant flows.

## 3. Stack

| Concern | Choice |
|---|---|
| UI | React 19 + TypeScript 7 |
| Build | Vite 8 |
| Styling | Tailwind CSS 4 (`@tailwindcss/vite`), tokens in `@theme` |
| Routing | React Router 8 (`HashRouter`) |
| Icons | Lucide React |
| Fonts | Cairo (Arabic) + Inter (English), self-hosted via Fontsource |
| Tests | Vitest 5 + Testing Library + jsdom |
| Lint | Oxlint (React, TypeScript, jsx-a11y plugins) |
| Hosting | GitHub Pages via the official Pages Actions |

## 4. Installation

Requires Node.js 20.19+ (CI uses Node 24).

```bash
git clone https://github.com/Mnabil10/mohibino-prototype.git
cd mohibino-prototype
npm ci
npm run dev        # http://localhost:5173/mohibino-prototype/
```

## 5. Available scripts

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server with HMR |
| `npm run lint` | Oxlint over `src` (warnings fail) |
| `npm run typecheck` | `tsc -b` project type-check |
| `npm test` | Vitest: journey logic + every route renders without console errors |
| `npm run build` | Type-check and production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run check` | lint + typecheck + test + build |

## 6. Route inventory

58 routes (53 required screens + 5 supporting screens). Full details in [docs/screen-inventory.md](docs/screen-inventory.md).

| # | Route | Screen | Role |
|---|---|---|---|
| 1 | `#/` | Landing page | Public |
| 2 | `#/discover` | Talent discovery landing | Public |
| 3 | `#/search` | Player search results | Public |
| 4 | `#/p/:playerId` | Public player profile | Public |
| 5 | `#/a/:academyId` | Public academy profile | Public |
| 6 | `#/t/:tournamentId` | Public tournament page | Public |
| 7 | `#/auth/role` | Role selection | — |
| 8 | `#/auth/sign-in` | Sign in | — |
| 9 | `#/auth/sign-up` | Create account | — |
| 10 | `#/auth/otp` | OTP verification | — |
| 11 | `#/onboarding/academy` | Academy onboarding wizard | Academy owner |
| 12 | `#/invite/:requestId?` | Player/guardian invitation status | Guardian |
| 13 | `#/academy` | Academy dashboard | Academy owner / ops |
| 14 | `#/academy/branches` | Branches & facilities | Academy owner / ops |
| 15 | `#/academy/teams` | Teams list | Academy owner / ops |
| 16 | `#/academy/teams/:teamId` | Team details & roster | Academy owner / ops |
| 17 | `#/academy/players` | Players directory | Academy owner / ops |
| 18 | `#/academy/players/:playerId` | Player internal details | Academy owner / ops |
| 19 | `#/academy/invitations` | Invitations & guardian consent tracker | Academy owner / ops |
| 20 | `#/academy/staff` | Staff, roles & permissions | Academy owner / ops |
| 21 | `#/coach` | Coach dashboard | Coach |
| 22 | `#/coach/performance` | Team performance overview | Coach |
| 23 | `#/coach/players/:playerId/report` | Player development report | Coach |
| 24 | `#/coach/clips/:videoId?` | AI clip review | Coach |
| 25 | `#/coach/notes` | Technical notes & assessment history | Coach |
| 26 | `#/media` (`/library`, `/published`) | Media dashboard | Media manager |
| 27 | `#/media/upload` | Upload match/training video | Media manager |
| 28 | `#/media/processing/:videoId?` | AI processing state | Media manager |
| 29 | `#/media/editor/:videoId?` | Highlight selection & timeline editor | Media manager |
| 30 | `#/media/publish/:videoId?` | Publish to YouTube & attach to profiles | Media manager |
| 31 | `#/player` | Player dashboard | Player |
| 32 | `#/player/profile` | Edit sports profile | Player |
| 33 | `#/player/videos` | Videos & highlights | Player |
| 34 | `#/player/achievements` | Achievements & development history | Player |
| 35 | `#/guardian` | Guardian dashboard | Guardian |
| 36 | `#/guardian/consent/:requestId?` | Consent request details | Guardian |
| 37 | `#/guardian/privacy` | Privacy & visibility permissions | Guardian |
| 38 | `#/guardian/activity` | Child activity & scout-contact requests | Guardian |
| 39 | `#/scout` | Scout dashboard | Scout |
| 40 | `#/scout/search` | Advanced talent search | Scout |
| 41 | `#/scout/compare` | Player comparison | Scout |
| 42 | `#/scout/shortlists` | Shortlists | Scout |
| 43 | `#/scout/shortlists/:shortlistId` | Shortlist details | Scout |
| 44 | `#/scout/contact/:playerId` | Contact request workflow | Scout |
| 45 | `#/tournament` | Tournament dashboard | Organizer |
| 46 | `#/tournament/setup` | Tournament setup wizard | Organizer |
| 47 | `#/tournament/fixtures` | Teams, fixtures & schedule | Organizer |
| 48 | `#/tournament/media` | Tournament media & featured talent | Organizer |
| 49 | `#/admin` | Platform overview | Platform admin |
| 50 | `#/admin/organizations` | Organizations & academies | Platform admin / support |
| 51 | `#/admin/plans` | Plans, subscriptions & AI usage | Platform admin |
| 52 | `#/admin/safeguarding` | Consent, safeguarding & audit log | Platform admin / support |
| 53 | `#/admin/support` | Reports, support tickets & moderation | Platform admin / support |
| 54 | `#/academy/requests` | Academy contact-request review | Academy owner / ops |
| 55 | `#/scout/requests` | Sent contact requests | Scout |
| 56 | `#/notifications` | Notification centre | Any |
| 57 | `#/journeys` | Journey map | Reviewer |
| 58 | `#/design-system` | Design system | Reviewer |

## 7. Role inventory

Selecting a role in the prototype toolbar (or on `#/auth/role`) simulates signing in — no credentials needed.

| Role | Persona (fictional) | Home | Areas |
|---|---|---|---|
| Academy Owner | Ahmed Mansour | `#/academy` | academy, coach, media |
| Operations Manager | Mona Abdelaziz | `#/academy` | academy |
| Coach | Coach Maged Soliman | `#/coach` | coach |
| Media Manager | Reem Samy | `#/media` | media |
| Player | Selim Mostafa (15) | `#/player` | player |
| Parent / Guardian | Mostafa Abdelhamid | `#/guardian` | guardian |
| Scout / Club | Khaled Ezzeldin (Al Madar SC) | `#/scout` | scout |
| Tournament Organizer | Sherif El-Desouky | `#/tournament` | tournament |
| Platform Admin | Heba El-Zayat | `#/admin` | admin |
| Support & Compliance | Tarek El-Banna | `#/admin/safeguarding` | admin |

## 8. Demo journey

Open **`#/journeys`**. Each of the 17 steps has an *Open screen* button that switches to the right role and route; completion ticks are derived live from the prototype data. The journey player is **Selim Mostafa** (fictional, 15, winger, Nokhba U15), whose guardian is **Mostafa Abdelhamid**.

1. Academy completes its profile → `#/onboarding/academy`
2. Academy creates a team → `#/academy/teams`
3. Academy invites Selim → `#/academy/invitations`
4. Guardian opens the invitation → `#/invite`
5. Guardian grants profile, publishing and scout-visibility consent → `#/guardian/consent`
6. Media manager uploads a match video → `#/media/upload`
7. AI processing is simulated → `#/media/processing/:id`
8. AI suggests clips and identifies players → same screen
9. Coach approves/rejects/annotates clips → `#/coach/clips/:id`
10. Media manager builds the highlight → `#/media/editor/:id`
11. Publish to a simulated YouTube destination → `#/media/publish/:id`
12. Highlight appears on `#/p/p-salman`
13. Scout finds Selim → `#/scout/search`
14. Scout compares and shortlists → `#/scout/compare`, `#/scout/shortlists`
15. Scout submits a contact request → `#/scout/contact/p-salman`
16. Academy forwards, guardian decides → `#/academy/requests`, `#/guardian/activity`
17. Decision recorded in the audit log → `#/admin/safeguarding`

Use **Controls → Reset data** to start again. Details: [docs/user-journeys.md](docs/user-journeys.md).

## 9. Design tokens

| Token | Value | Use |
|---|---|---|
| `navy` | `#061A3A` | Brand primary, sidebars, hero |
| `emerald` | `#00D46A` | Primary actions, success fills |
| `cyan` | `#00AEEF` | Focus, info, AI |
| `gold` | `#FFB800` | Discovery spark, featured, prototype labels |
| `canvas` | `#F4F7F9` | App background |
| `surface` | `#FFFFFF` | Cards |
| `ink` / `ink-2` | `#0B1220` / `#566880` | Main / secondary text |
| `line` | `#DCE4EA` | Borders |
| `success` / `warning` / `error` | `#16A34A` / `#D97706` / `#DC2626` | Status |
| `emerald-ink` / `cyan-ink` | `#007A3D` / `#00668C` | AA-contrast text variants |

Typography: Cairo (Arabic, default) and Inter (English). Radius 12–16 px, soft navy-tinted shadows. Full reference: [docs/design-system.md](docs/design-system.md) and the live `#/design-system` route.

## 10. Mock-data approach

- `src/lib/seed.ts` defines fictional academies, branches, teams, 17 players, guardians, staff, invitations, consent requests, videos, clips, shortlists, contact requests, notifications, audit entries, tournaments, tickets, moderation reports and organizations. Names are invented Arabic names; phone numbers are masked placeholders; domains use `.example`.
- Player statistics come from a seeded deterministic generator, so numbers stay stable across reloads.
- AI clip suggestions are generated locally (`generateClips`) from the team squad — no model, upload or network call is involved.
- State changes persist in `localStorage` and can be reset from the toolbar.

## 11. GitHub Pages deployment

- `vite.config.ts` sets `base: '/mohibino-prototype/'`.
- `.github/workflows/deploy.yml` runs on pushes to `main` and on `workflow_dispatch`: `npm ci` → lint → type-check → tests → `vite build` → `actions/upload-pages-artifact` → `actions/deploy-pages` (permissions `pages: write`, `id-token: write`). The job summary prints the deployed URL.
- Repository **Settings → Pages → Source** must be **GitHub Actions**.

## 12. Known prototype limitations

- No authentication, authorization server, database or API — roles are switched locally and all data lives in the browser.
- YouTube publishing is simulated (`sim-…` IDs); no video is uploaded and no embed is loaded.
- AI processing, player identification and confidence scores are simulated with timers and deterministic data.
- OTP codes, SMS/WhatsApp invitations, file uploads, exports and payments are simulated.
- Only one fictional journey player (Selim) is wired end to end; other players have seeded states.
- Arabic copy is product-quality draft text and needs review by a native copywriter and legal team.
- Charts are lightweight SVG illustrations, not a charting library.

## 13. From prototype to production

See [docs/production-handoff.md](docs/production-handoff.md). In short: keep the **design tokens**, **UI primitives** and **screen patterns**; replace `lib/store.tsx` and `lib/seed.ts` with a real API layer (e.g. typed client + server state cache), add real auth with role/organization scoping, move consent, audit and contact workflows to the backend as the source of truth, integrate the YouTube Data API through a server-side service account per academy, run AI/video processing as asynchronous jobs with human-review gates, and put the consent/safeguarding flows through legal review (PDPL, minors' data, retention) before launch.
