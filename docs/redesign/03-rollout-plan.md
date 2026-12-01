# Phase 5 — Full application rollout plan

**Gate:** Phase 5 starts only after the North Star direction is approved. Nothing is published or deployed until then: `main` triggers GitHub Pages, so all work stays on `redesign/cinematic-experience`.

**Status (2026-12-01): Phase 5 complete locally.** All waves 1–10 are done. Every one of the 59 routes now uses the experience system: heroes with objectives, metrics that explain themselves, component-level states, hybrid night/day themes, and Egypt-first content. Obsolete v1 components were removed: `StatCard`, `ProgressCard`, `PageHeader`, `ScreenState`, `PlayerCard`, `ConsentCard`, `Stepper`, `Sparkline`.

New Spotlight Moments (each shown once, skippable):

| Moment | Where | Trigger |
|---|---|---|
| Academy acceptance | Academy onboarding | Completion |
| "Your child's stage is open" | Guardian | Granting consent |
| Trial invitation | Guardian | Approving a trial request |
| Review complete | Coach | Finishing a clip review |
| "First moment on stage" | Media | Publishing a player's first highlight |
| Featured talent | Tournament | Featuring a player |

Verification:
- Every route at 1280 px in Arabic and English, and at 390 px in Arabic: one h1, no horizontal overflow, no unexpected permission screen, zero console errors.
- The 17-step journey re-run passed 17/17.
- One English-only duplicate React key on `/admin/plans` was found and fixed.
- Lint passes with 0 warnings; type-check passes; 70/70 tests pass; the build passes.

Pushing the branch or refreshing the review preview needs explicit approval each time.

## What already applies everywhere (done in the North Star foundation)

* **Floodlight tokens.** The token names are unchanged and only the values were remapped, so all 58 screens already render in the new night atmosphere.
* **New shell for every role area.** Stadium rail with role card and role light, a Command Bar with objective pill, Ctrl/⌘ K search and priority notification tray, and the mobile Action Dock with a raised primary action.
* **Outcome-based navigation labels** for player, coach, scout, academy and admin.
* **Shared primitives retuned for dark** (buttons, badges, chips, tabs, stepper, toggles, charts, callouts, toasts).
* **`SpotlightMomentProvider`** is mounted app-wide.

What is **not** done on non-North-Star screens: their *structure* is still v1 (PageHeader plus card grids, KPI rows without meaning, generic empty states, wizards that look like forms).

## Waves

Each wave is one reviewable branch or PR, grouped by journey so every merge leaves a coherent story.

| Wave | Journey | Routes (audit priority) | Signature components applied | Cinematic moment added |
|---|---|---|---|---|
| **1. Family trust** | Invitation → consent → privacy | `/guardian`, `/guardian/consent/:id`, `/guardian/privacy`, `/guardian/activity`, `/invite/:id` (P1) | Spotlight Hero (child progress story), Journey Rail (consent journey), Mission Card (action centre), Matchday Timeline (child's week), Progress Story (pride without pressure) | Consent granted → "Your child's stage is open" (guardian) and trial invitation approved |
| **2. Player depth** | Player beyond the home | `/player/profile` (Talent Passport editor), `/player/achievements` (development story) (P1) | Talent Passport (edit mode), Progress Story, Momentum Ring history | Skill-level improvement, coach recognition |
| **3. Coaching loop** | Evaluate → review → report | `/coach/clips/:id`, `/coach/players/:id/report`, `/coach/performance`, `/coach/notes` (P1/P2) | Highlight Reel (review mode), Progress Story (before → after), quick feedback sheet | Review complete → "N moments ready for the reel" |
| **4. Moments studio** | Upload → AI → edit → publish | `/media`, `/media/upload`, `/media/processing/:id`, `/media/editor/:id`, `/media/publish/:id` (P1) | Highlight Reel (editor), Journey Rail (pipeline), Matchday Timeline (match queue) | First highlight published (to the player, via notification) |
| **5. Academy operations** | Run the academy | `/academy/players`, `/academy/players/:id`, `/academy/invitations`, `/academy/requests`, `/academy/teams/:id`, `/onboarding/academy` (P1); branches, teams, staff (P2) | Talent Passport (internal view), funnel stages, Mission Card (operational alerts) | Academy acceptance (onboarding complete), first player discoverable |
| **6. Scouting depth** | Shortlist → contact | `/scout`, `/scout/shortlists`, `/scout/shortlists/:id`, `/scout/contact/:id` (P1), `/scout/requests` (P2) | Scout Lens (shortlist), watchlist reminders, evaluation notebook | Trial request approved by the family |
| **7. Public stage** | Discovery for visitors | `/discover`, `/search`, `/a/:id`, `/t/:id`, `/auth/role` (P1); sign-in, sign-up, OTP (P2) | Spotlight Hero (academy / tournament identity), broadcast player cards | — |
| **8. Mission Control** | Platform safety | `/admin`, `/admin/organizations`, `/admin/plans`, `/admin/safeguarding`, `/admin/support` (P1/P2) | Mission Control hero, escalation Journey Rail, priority queues | — (no celebration in safety tooling) |
| **9. Matchday** | Tournaments | `/tournament`, `/tournament/setup`, `/tournament/fixtures`, `/tournament/media` (P2) | Matchday Timeline (fixtures), broadcast scoreboard | Featured talent announced |
| **10. Clean-up** | — | `/notifications`, `/journeys`, `/design-system`, 404 | Priority grouping on the notification centre; journey map restyle | — |

## Per-wave definition of done

1. Every screen opens with a Spotlight Hero (task screens use `compact`) that has an objective, or with a focused task header. There are no bare KPI rows: every metric uses `MeaningStat` or a `meaning` line.
2. Component-level loading, empty and error come through `useSigStatus()`, and denied through `StageGate`. `ScreenState` is removed from the migrated screens.
3. Empty states explain the first meaningful action.
4. Arabic RTL and English LTR are verified at 390 / 768 / 1440, plus keyboard, a screen-reader landmark pass, reduced motion and long Arabic names.
5. The primary 17-step journey still reaches 17/17, and `npm run check` is green (lint, typecheck, tests, build).
6. Obsolete v1 pieces are removed once nothing imports them: `StatCard`, `ProgressCard`, `PageHeader` for heroes, `LoadingSkeleton`, and any unused `ui/domain` cards.

## Risks to manage during rollout

* **Dark-only theme.** Guardians and admins may prefer a light "daylight" mode. The tokens make a second theme cheap: add a `[data-theme=day]` value set. Recommend deciding before Wave 1.
* **Legacy `bg-navy` bands** on v1 screens now sit on a dark canvas and look like elevated panels. Acceptable as an interim state, and replaced wave by wave.
* **Bundle growth.** The signature components are about 25 kB gzipped across lazy routes. Keep heavy visuals lazy, and add no animation library unless it proves its value.
