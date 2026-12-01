# Mohibino Experience System — "From the tunnel to the spotlight"

Status: **North Star direction for review** (Phase 2–3). Nothing here is deployed; the redesign lives on the local branch `redesign/cinematic-experience`.

---

## 1. Experience vision

Mohibino is the corridor between a hidden talent and the people who can open a door for them. Every screen sits somewhere on that corridor:

| Zone | Feeling | Where it shows up |
|---|---|---|
| **The tunnel** | Focus, preparation, trust | Onboarding, consent, private profiles, locker-room tasks (data entry, settings) |
| **The pitch** | Effort, progress, evidence | Training, assessments, coach feedback, highlight review |
| **The spotlight** | Recognition, possibility | Talent Passport, Highlight Reel, scout discovery, achievements |

**Emotional promise:** «كل موهبة تستحق فرصة للظهور» — *Every talent deserves a stage.*

**Design stance.** Cinematic at meaningful moments, invisible during frequent work. The cinematic layer (spotlight, depth, reveal) is spent only where something real happened. Daily tasks such as filtering, reviewing and approving stay fast, dense and calm.

### Ten principles → concrete rules

| Principle | Rule in this system |
|---|---|
| Cinematic at meaningful moments | Spotlight Moment only for the 10 listed milestones; max one per action; always skippable |
| Fast during frequent tasks | No entrance animation over 320 ms on task screens; no motion blocks input |
| Emotional progress over static dashboards | Every home opens with a Spotlight Hero that has an *objective*, not a KPI row |
| Football atmosphere without clutter | Pitch lines at ≤ 22 % opacity and one spotlight per hero; no decorative balls, boots or trophies |
| Metrics explain themselves | `MeaningStat` / `StageSection meaning=` — each number carries a one-line consequence |
| Motion communicates state | Count-ups for scores, sweeps for progress, depth-in for new context — nothing purely decorative loops on task screens |
| Mobile = premium native app | Action Dock with role primary action, snap-scrolling mission and timeline strips, 44 px targets |
| Desktop = command centre | Stadium rail + Command Bar (objective, Ctrl/⌘ K search, priority tray) + 2-column stage |
| Accessibility & reduced motion | AA contrast on every token pair, focus rings, `prefers-reduced-motion` honoured globally and in JS hooks |
| Role identity in one product | Same structure everywhere; role sets the *light* (`data-role` → `--role-a`, `--role-b`) and the vocabulary |

---

## 2. Role-based emotional arcs

| Role | Arc (start → peak) | Core question the home answers | Light (`--role-a`) | Signature focus |
|---|---|---|---|---|
| Player | Unseen → *"someone can discover me"* | "What is my next step and am I improving?" | Emerald | Career Command Center, Talent Passport, Highlight Reel, Momentum Ring, Mission Cards |
| Guardian | Cautious → *proud and in control* | "Is my child safe, progressing, and what do I need to decide?" | Sky (calm cyan) | Child progress story, action centre, consent, celebrations without pressure |
| Coach | Busy → *"I am shaping players"* | "Who needs me today?" | Cyan | Training Command Center, readiness board, evaluation queue, quick feedback |
| Scout / club | Searching → *confident discovery* | "Who is worth a closer look, and how strong is the evidence?" | Gold (discovery star) | Scout Lens, discovery feed, notebook, watchlist, prospect reveal |
| Academy | Operating → *talent-production pride* | "Is the talent pipeline healthy?" | Emerald → gold | Academy Command Center, development funnel, squad health, alerts |
| Media manager | Production → *storytelling* | "Which moment is ready to publish?" | Cyan → gold | Moments studio (Phase 5) |
| Organizer | Logistics → *showcase* | "Is matchday ready?" | Gold | Matchday control (Phase 5) |
| Platform admin / support | Vigilant → *in control* | "What needs escalation?" | Cyan | Mission Control (Phase 5) |

The full step-by-step arc for the 17-step primary journey is in `01-audit.md §4`.

---

## 3. Information architecture & navigation

### Model

```
Command Bar (sticky)  ─ objective pill · command search (Ctrl/⌘ K) · priority tray · identity
Stadium rail (≥1024)  ─ role card (persona, role light, organisation)
                        role navigation (renamed around outcomes)
                        notifications
                        ── Prototype reference (journey map, experience system, public site, switch role)
Stage (content)       ─ Spotlight Hero → primary work column + context column
Action Dock (<1024)   ─ 2 nav · role PRIMARY ACTION (raised) · 1 nav · More
```

* **Role-specific home**: unchanged routes (`/player`, `/coach`, `/scout`, `/academy`, …).
* **Current mission**: the Command Bar shows the role's next step everywhere *except* the home, where the hero owns it (no triple repetition).
* **Command search**: actions → role navigation → players → every screen; arrow keys, Enter, Esc; ARIA combobox + listbox.
* **Notifications by required action**: tray splits *Needs your action* (warn, unread) from *Latest updates*; badge turns gold when something needs a decision.
* **Reference links** (journey map, design system) moved out of the role navigation into a labelled "Prototype" group.
* No gesture-only navigation. Everything reachable by tab order and by visible controls.

### Navigation vocabulary (examples)

| Role | v1 label | Redesigned label |
|---|---|---|
| Player | لوحتي · My dashboard | مركز مسيرتي · Career Command Center |
| Player | ملفي الرياضي · Sports profile | جواز الموهبة · Talent Passport |
| Player | فيديوهاتي · My videos | شريط لقطاتي · Highlight Reel |
| Player | الإنجازات والتطور | رحلة تطوري · My development |
| Coach | لوحة المدرب | مركز التدريب · Training Command Center |
| Coach | مراجعة مقاطع الذكاء الاصطناعي | قائمة التقييم · Evaluation queue |
| Scout | البحث المتقدم | اكتشاف المواهب · Talent discovery |
| Scout | مقارنة اللاعبين | المقارنة تحت العدسة · Compare under the lens |
| Academy | لوحة الأكاديمية | مركز القيادة · Command Center |
| Admin | نظرة عامة | غرفة التحكم · Mission Control |

Routes are unchanged; only labels moved. One route was added: `/onboarding/player`.

---

## 4. Hybrid theme system (approved decision)

| Theme | Where | Why |
|---|---|---|
| **Night**, cinematic (default) | Public website, player, coach, media, scout, tournament, player onboarding | Emotional, stage-like experiences |
| **Day**, calm light | Guardian, platform admin, support & compliance, academy operations, sign-in / sign-up / OTP forms, academy onboarding | Trust, long reading, decisions, dense data |
| **Hybrid** | Academy Command Center and every day-theme screen | Dark cinematic Spotlight Hero, with light operational content below |

* `html[data-theme]` is set by each layout (`useDocumentTheme`), so portals (modals, drawers, OTP) follow the theme.
* `[data-theme="night"]` re-applies the cinematic layer inside a day page: the stadium rail, the Spotlight Hero and the Talent Passport cover.
* Every role keeps its accent light in both themes. `--role-ink` resolves to a dark tint on day surfaces and a light tint on night surfaces, so accent text stays AA.
* The mapping lives in `themeForRole()` in `src/lib/roles.ts`.

## 4b. Talent Passport privacy tiers (approved decision)

| Viewer | Sees |
|---|---|
| Public visitors (and organisers or platform roles on the public site) | A safe sealed teaser: first name and last initial, position, age group, academy, development level |
| Verified scouts | Full sporting evidence (skills, clips, assessments, potential) **only while guardian scout-visibility consent is active**; otherwise the sealed passport |
| Family and academy staff (player, guardian, owner, ops, coach, media) | Full passport, with a preview banner while it isn't live |

Personal contact details are never shown at any tier. Contact requests always go scout → academy review → guardian decision, and every step is audit-logged. Covered by tests in `src/test/routes.test.tsx`.

## 4c. Market content

Prototype content is **Egypt-first**:
* Places: Cairo, Giza, Alexandria, Damanhour, Kafr El Sheikh, Tanta, El Mahalla El Kubra, Mansoura, Ismailia.
* Fictional Egyptian names; `+20` masked numbers; illustrative EGP pricing; `ar-EG` locale with Latin digits.
* The data model, copy tone and locale handling stay market-neutral, so GCC launch content is a seed swap, not a redesign.

## 5. Design tokens

Defined in `src/index.css` (`@theme`, plus `[data-theme]` overrides). **Token names are unchanged from v1.** The default (night) values are listed below; the day values swap the surfaces, text and inks for light equivalents. Every one of the 58 existing screens therefore inherits the new atmosphere without per-page rewrites. Phase 5 then replaces structure, not colours.

### Colour & lighting layers

| Layer | Token | Value | Use |
|---|---|---|---|
| Night | `night` | `#020a1a` | Page edge, stadium rail, dialogs backdrop |
| Canvas | `canvas` | `#04102a` | App background |
| Surface | `surface` | `#0a1d3f` | Panels, cards |
| Surface 2 | `surface-2` | `#0f2650` | Inset rows, chips, secondary buttons |
| Surface 3 | `surface-3` | `#16315f` | Hover, selected rows |
| Line | `line` / `line-strong` | `#1d3866` / `#2b4c82` | Hairlines, outlines |
| Brand | `navy` `emerald` `cyan` `gold` | approved palette | Identity, primary actions, achievement |
| Text | `ink` / `ink-2` / `ink-3` | `#edf3fb` / `#9fb3cf` / `#7389ab` | 15.4 : 1 · 7.6 : 1 · 4.6 : 1 on `surface` |
| Accent inks | `emerald-ink` `cyan-ink` `gold-ink` `sky` | light tints | Accent **text** on dark (all ≥ 7 : 1) |
| Soft fills | `*-soft` | 14 % alpha | Badges, status backgrounds |
| Semantic | `success` `warning` `error` (+ `-ink`, `-soft`) | | Status only, never decoration |

**Lighting recipes** (utility classes):

* `tunnel-bg`: night-to-navy vertical gradient with a role-coloured floor glow.
* `spotlight-cone`: a conic white cone from above, masked to fade, placed over the identity.
* `pitch-lines`: a 56 px grid at 3.5 % for tactical surfaces.
* `pitch-bg`: the legacy hero band, now floodlit.
* `panel`: a surface with a 3.5 % top light edge (replaces glassmorphism).

**Role light:** `[data-role]` sets `--role-a`, `--role-b`, `--role-a-rgb` and `--role-ink`. The shell sets it from the signed-in role, and onboarding sets it locally.

### Typography

| Style | Arabic (Cairo) | English (Inter) |
|---|---|---|
| Display (`.display`) | 900, line-height 1.35, no tracking | 900, line-height 1.08, −0.02 em |
| H1 hero | 28 / 36 / 40 px (mobile / tablet / desktop) | same |
| Section title | 17–18 px / 800 | same |
| Body | 13–15 px / 400–600 | same |
| Meta | 11–12 px / 700 | same |
| Kicker | 11.5 px / 800, uppercase tracking (Latin only, ignored by Arabic) | |

Arabic rules: never letter-space Arabic, and keep line-height ≥ 1.35 for display sizes because of diacritics. Numbers are always rendered through `n()` (Arabic-Indic in AR) with `.num` tabular figures. Latin identifiers (IDs, URLs, times) are wrapped in `<bdi dir="ltr">`.

### Surface hierarchy

1. **Stage**: the Spotlight Hero (night with light), one per screen.
2. **Panels**: `panel` / `StageSection` (surface).
3. **Rows and chips**: surface-2.
4. **Focus / selected**: surface-3 plus a role-light outline.
5. **Overlays**: Spotlight Moment and Command search (night at 80–95 %).

### Iconography

Lucide only, at 18 px in navigation and 16 px inline. Forward arrows are always `ArrowRight` with `rtl:-scale-x-100`. Football meaning comes from layout (pitch lines, jersey numbers, broadcast bugs), never from decorative ball or trophy icons sprinkled around. Trophy and Medal are used only for actual achievements.

### Imagery & illustration

* No stock photos of identifiable minors. Players are represented by **jersey identity** (number, colour derived from their seeded hue, surname), which is privacy-safe and consistent.
* Video stages use abstract pitch-line art until a real thumbnail is available (lazy, with a fixed aspect ratio, so no layout shift).
* Brand: only the approved assets are used. `public/brand/mohibino-app-icon.svg` (the mark, rendered by `LogoMark`, also used as `public/favicon.svg`) and `public/brand/mohibino-primary-bilingual.svg` (the full bilingual lockup with navy artwork, rendered by `LogoLockup` on light surfaces). On dark surfaces `Logo inverted` shows the app icon with the brand name beside it, following the approved-logo commit `7cff73e`. No code-drawn marks remain.

---

## 6. Motion system

| Token | Value | Use |
|---|---|---|
| `--dur-instant` | 120 ms | Hover, press |
| `--dur-quick` | 200 ms | Menus, tray, chips |
| `--dur-base` | 320 ms | Card focus, rise |
| `--dur-scene` | 600 ms | Depth-in of a new context (hero aside, reel change) |
| `--dur-cinematic` | 1200 ms | Progress sweeps, ring fill, Spotlight Moment |
| `--ease-out` | `cubic-bezier(.16,1,.3,1)` | Default |
| `--ease-spot` | `cubic-bezier(.2,.8,.2,1)` | Spotlight reveal |
| `--ease-in-out` | `cubic-bezier(.65,0,.35,1)` | Loops (beams) |

| Motion | Implementation | Communicates |
|---|---|---|
| Spotlight reveal | `animate-spotlight` on `.spotlight-cone` | "You are on stage now" |
| Camera-depth transition | `animate-depth-in` (translateZ, GPU) | New context entered (reel moment, aside) |
| Pitch-line drawing | `.draw-line` (stroke-dashoffset) | Place, atmosphere — once on mount |
| Scoreboard count-up | `useCountUp()` (rAF, ease-out cubic) | A score was computed |
| Card focus | hover lift −2 px, `animate-card-focus` | Selectable |
| Progress sweep | `.sweep` (width / dashoffset transition) | Progress was earned |
| Timeline movement | `stagger` with `--i` | Order of events |
| Achievement reveal | `animate-reveal` + `animate-confirm` | A milestone landed |
| Video transition | keyed `depth-in` on moment change | Different moment |
| Success confirmation | `animate-confirm` | Action accepted |

Rules:

* Only transform and opacity are animated, plus stroke-dashoffset on small SVGs.
* `useInView` defers sweeps until visible.
* `prefers-reduced-motion` gives near-zero durations globally. `useReducedMotion()` makes count-ups jump to the value, removes beams and confetti, and turns off auto-continue in Spotlight Moments.

---

## 7. Signature component library

Code: `src/components/signature/core.tsx`, `talent.tsx` and `moment.tsx`, plus `src/components/layout/command.tsx`. Data meaning: `src/lib/experience.ts`.

| # | Component | Purpose | Key props | States |
|---|---|---|---|---|
| 1 | `SpotlightHero` | Role or player introduction with light, identity, **current objective** and meaningful stats | `identity`, `eyebrow`, `title`, `objective`, `stats[{label,value,hint}]`, `aside`, `compact` | loading (skeleton), ready |
| 2 | `JourneyRail` | Completed / current / upcoming stages, with locked steps | `stages[{label,caption,state,locked,to}]` | loading, empty, error, ready; horizontal snap on mobile |
| 3 | `TalentPassport` | A living player identity: level, skills evolution, evidence, readiness, consent | `player`, `academy`, `team`, `readiness`, `limited` | loading, empty, error, ready, limited (scouts-only) |
| 4 | `HighlightReel` | Broadcast-style stage, moment timeline, tagged moments with coach / AI context | `video`, `clips`, `playersById`, `focusPlayerId`, `emptyAction` | loading, empty (with CTA), error, ready |
| 5 | `MomentumRing` | Weekly signal from attendance, assessment, evidence and minutes (never app usage) | `score`, `delta`, `segments`, `onDark`, `showLegend` | loading, empty, error, ready |
| 6 | `MissionCard` | The next real step, with why, reward, outcome, owner and progress | `mission`, `primary`, `onAction` | loading, waiting (owned by someone else), ready |
| 7 | `ScoutLens` | Overlay radar, current vs potential, evidence strength, lens reading | `players (≤3)`, `onRemove` | loading, empty, error, ready |
| 8 | `ProgressStory` | How the player changed over time, with season start → now | `chapters`, `from`, `to` | loading, empty, error, ready |
| 9 | `SpotlightMoment` | ~1.4 s celebration for meaningful milestones, then the next action | `celebrate({id,kind,eyebrow,title,body,stat,identity,next})` | animated, reduced-motion (static, no auto-continue), skip, Esc |
| 10 | `MatchdayTimeline` | Sessions, assessments, matches and deadlines, with "Next up" | `items`, `variant: list / strip`, `limit` | loading, empty, error, ready |
| 11 | `CommandBar` (+ `CommandPalette`, priority tray) | Objective, search, notifications by required action | — (reads the role) | — |
| 12 | `ActionDock` | Mobile dock with the role's primary action raised | — (reads the role) | active, inactive |

Supporting pieces: `StageGate` (permission-denied demo state), `SigFrame` (the shared loading / empty / error frame), `StageSection` (a section with a *meaning* line), `MeaningStat`, `JerseyBadge` and `PitchMarkings`.

**Component-level states.** On redesigned screens the toolbar's *loading / empty / error* switch is passed to each signature component as `status`. Each component shows its own skeleton, explanatory empty state or recoverable error, so the page keeps its structure instead of being replaced by a generic skeleton. *Permission denied* is handled by `StageGate`.

### Gamification rules (enforced in `experience.ts`)

* Rewarded: guardian consent, a complete football identity, verified coach evaluations, published highlights, coach-approved clips, training attendance, and minutes played.
* Never rewarded: logins, streaks of app opens, clicks, profile views, or likes.
* Rewards are expressed as consequences ("+25 % scouting readiness", "updates your Talent Passport"), not points or badges.

### Spotlight Moment triggers

| Milestone | Where | Trigger |
|---|---|---|
| First successful onboarding | `/onboarding/player` | completing the reveal step |
| Player profile reveal | `/p/:id` | a scout opens a prospect for the first time (`reveal-<id>`) |
| First highlight / skill-level improvement / major achievement | `/player` | "Replay moment" on achievements, and level changes |
| Completing an evaluation | `/coach` | first quick feedback of the session (`first-evaluation`) |
| Scout shortlist addition | `/scout/search` | first shortlist add (`first-shortlist`) |
| Trial invitation, academy acceptance, coach recognition | Phase 5 | guardian approval of a trial request, academy consent, coach recognition note |

Moments shown are stored in `state.experience.seenMoments`, so they appear once and can be replayed on purpose.

---

## 8. Responsive rules

| Width | Layout |
|---|---|
| < 640 (390 reference) | Single column. Hero stacks with identity on top. Missions and timeline become horizontal snap strips. Action Dock with raised primary action. Tables become stacked cards (existing `DataTable`). |
| 640 – 1023 (768 reference) | Two-column grids inside sections. Dock remains. The menu drawer holds the stadium rail. |
| ≥ 1024 (1440 reference) | Stadium rail (256 px), Command Bar with objective pill, stage with a 360 px context column. |

Container: `max-w-[1400px]`. Hero padding is 20 / 28 / 36 px. Touch targets are ≥ 44 px on mobile, and dock items are 56 px tall.

## 9. Accessibility rules

* Contrast: all text tokens are ≥ 4.5 : 1 on their surfaces, and accent inks are ≥ 7 : 1.
* Focus: a 3 px cyan outline on everything focusable, never removed.
* Structure: one `h1` per screen (inside the Spotlight Hero), labelled `section`s, `nav` landmarks for rail, dock and reference, and a skip link.
* Dialogs (Spotlight Moment, Command search, notification tray): role, label, focus moved in and returned, Esc to close, and a focus trap.
* Journey Rail uses `aria-current="step"` plus a screen-reader summary. Rings and bars use `role="img"` or `progressbar` with values.
* Motion: see §6. No information is conveyed by motion or colour alone. Status always has text.
* Bidi: numbers via `n()`, Latin fragments in `<bdi>`, logical properties only.

## 10. Empty / loading / error language

| State | Rule | Example |
|---|---|---|
| Empty | Explain how to create the first meaningful result | «شريط لقطاتك ينتظر أول لحظة — بعد أن يراجع المدرب لقطات مباراتك ويعتمدها، تُعرض هنا مرتبة كقصة أداء.» |
| Loading | Skeleton in the component's own shape. No spinners for content. | — |
| Error | Local, recoverable, says the rest of the page works | «تعذّر تحميل هذا الجزء — بقية الصفحة تعمل.» |
| Waiting on someone | Say who owns the step, and offer a polite nudge through the academy | «بيد ولي الأمر · ذكّر عبر الأكاديمية» |

## 11. Microcopy direction

Professional, warm, credible. Prefer verbs and consequences over nouns and labels.

| Generic | Mohibino |
|---|---|
| Complete profile | جهّز ملفك ليكون جاهزًا للكشّافين |
| Upload video | أضف لحظة تُظهر موهبتك |
| Next task | خطوتك التالية |
| Progress | رحلة تطورك |
| No data | (explain the first meaningful action) |
| Dashboard | مركز مسيرتك / مركز التدريب / مركز القيادة |

Avoid exaggerated promises: never "you will be signed" or "go pro", and never imply the platform contacts families directly.
