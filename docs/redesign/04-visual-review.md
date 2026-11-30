# Phase 4 — North Star visual review

Branch: `redesign/cinematic-experience` (local only, **not pushed, not deployed**).
Run locally: `npm install` then `npm run dev`, and open `http://localhost:5173/mohibino-prototype/`.

Screenshots are in [`screenshots/`](screenshots/). They were captured from the running app at 1440 × 900 (desktop) and 390 × 844 (mobile), in Arabic RTL and English LTR, and they show the settled frame after motion. Some captures use a demo state fast-forwarded to the end of the 17-step journey, which gives Salman a consented profile and a published highlight, so the reel and readiness show real content. The "before journey" captures (onboarding, the first player home) use the clean seed.

## Screenshot index

| # | North Star screen | Arabic desktop | English desktop | Mobile |
|---|---|---|---|---|
| 1 | Public landing | `01-landing-ar-desktop.jpg`, `…-story.jpg`, `…-talent.jpg` | `01-landing-en-desktop.jpg` | `01-landing-ar-mobile.jpg` |
| 2 | Player onboarding | `02-onboarding-ar-desktop-identity.jpg`, `…-goals.jpg`, `…-passport.jpg` | — | — |
| 3 | Player Career Command Center | `03-player-command-center-ar-desktop.jpg` | `03-player-command-center-en-desktop-after-journey.jpg` | see 9 |
| 4 | Talent Passport (`/p/:id`) | `04-talent-passport-ar-desktop.jpg`, `…-passport.jpg` | — | `04-talent-passport-ar-mobile.jpg` |
| 5 | Highlight Reel (`/player/videos`) | `05-highlight-reel-ar-desktop.jpg`, `…-moments.jpg` | — | — |
| 6 | Coach Command Center | `06-coach-command-center-ar-desktop.jpg`, `…-readiness.jpg` | — | `06-coach-command-center-ar-mobile.jpg` |
| 7 | Scout discovery + Scout Lens | `07-scout-discovery-ar-desktop.jpg`, `…-feed.jpg`, `07-scout-lens-ar-desktop.jpg`, `…-notebook.jpg` | `07-scout-lens-en-desktop.jpg` | `07-scout-discovery-ar-mobile-feed.jpg`, `07-scout-discovery-en-mobile.jpg` |
| 8 | Academy Command Center | `08-academy-command-center-ar-desktop.jpg`, `…-ops.jpg` | `08-academy-command-center-en-desktop.jpg` | — |
| 9 | Mobile player home | — | — | `09-mobile-player-home-ar.jpg`, `…-ar-missions.jpg`, `09-mobile-player-home-en.jpg` |
| 10 | Spotlight Moment | `10-spotlight-moment-ar-onboarding-reveal.jpg`, `10-spotlight-moment-ar-scout-reveal.jpg` | — | — |

The gallery of every signature component in every state (ready, loading, empty, error, reduced motion), under each role light, lives at `#/design-system` → *Signature*.

## Issues found during review and fixed

| Found | Fix |
|---|---|
| The player's "next step" appeared three times on the home: Command Bar pill, hero objective, first mission | The hero objective is now the *long-term goal* (next development level). The Command Bar pill hides on each role's home. |
| The hero objective icon took its own row on phones | Icon and text are inline on mobile; the call to action sits below |
| Hero stats made the mobile hero very tall | Stats become a horizontal snap row below 640 px |
| Talent Passport evidence labels truncated ("لقطات م…") in narrow columns | Number above, label below, no truncation |
| Highlight Reel duration chip overlapped the play button in RTL (`dir="ltr"` flips the element's own `end`) | The chip keeps the inherited direction; the time is wrapped in `<bdi dir="ltr">`. The same fix was applied to the shared `VideoThumb`. |
| AI clip labels repeated the clip kind ("هدف / هدف") | Moments read as "kind — player" plus "minute N" |
| Play icons were mirrored in RTL | Media controls no longer mirror (platform convention) |
| Academy funnel showed "120 %" (conversion against a stage that isn't nested) | Percentages are a share of all registered players, with a tooltip |
| Academy crest showed "ال" (the Arabic article) as initials | The article is stripped before taking initials |
| English "1 families still to decide" | Pluralised |
| Action Dock labels truncated at 390 px, and scouts saw "Discover" twice | Short dock labels; the raised primary action is never repeated as a tab |
| Focus ring drawn around headings focused by code (onboarding step change) | `[tabindex='-1']` targets get no ring; real controls keep the 3 px cyan ring |
| Closing a Spotlight Moment updated the store during render (React warning) | The `onClose` side effect runs outside the state updater |
| Count-ups stalled at an intermediate number in background tabs | Count-ups show the final value immediately when the page is hidden or reduced motion is on |

## Review against the brief

| Criterion | Assessment |
|---|---|
| **Emotional impact** | Each role home opens on a lit stage with identity and an objective rather than a KPI row. The player hero changes from «مسرحك يُجهَّز» (stage being prepared) to «أنت تحت الأضواء» (in the spotlight) once consent and evidence exist. Spotlight Moments mark onboarding and prospect reveal. |
| **Brand distinctiveness** | Floodlit night palette from the approved navy / emerald / cyan / gold, jersey identity, pitch-line drawing and broadcast bugs. No glassmorphism and no decorative football clip-art. **Logo caveat below.** |
| **Information clarity** | Every metric carries a meaning line, missions say *why / reward / outcome / owner*, and readiness lists who owns each missing step. Coach and academy keep dense, scannable boards. |
| **RTL / LTR** | Logical properties throughout, mirrored rails and sweeps, `<bdi>` for times and IDs, numbers through `n()`. Verified in both directions on desktop and mobile. |
| **Responsive** | 1440: rail plus stage plus context column. 390: Action Dock, snap strips, stacked hero. 768 uses the mobile shell with two-column sections (spot-checked in the gallery, not captured). |
| **Motion quality** | Spotlight cone, depth-in, pitch-line draw, count-ups and progress sweeps. All are transform / opacity, deferred until visible, skippable, and off under reduced motion. |
| **Accessibility** | One `h1` per screen (inside the hero), labelled sections, `aria-current="step"` on rails, dialog semantics with focus trap and return for moments and command search, and AA token contrast. Keyboard: Ctrl/⌘ K → type → Enter navigates (verified). |
| **Performance** | No new dependencies. The signature code is about 7 kB gzipped (`talent` chunk) plus core in the shared chunk, and North Star pages are 7–9 kB gzipped each, all lazy. Initial JS is 148 kB gzipped (shell, store, router, fonts excluded). |
| **Consistency** | One component library drives all ten screens. Role identity comes from `data-role` light, not separate styles. |
| **Still a generic dashboard?** | Not on the North Star screens. The remaining 48 screens inherit the atmosphere and new shell but keep v1 layouts (PageHeader plus card grids) until Phase 5. Examples visible now: `/scout` home, `/guardian`, `/media`. |

## Decisions that need your call before Phase 5

1. **Brand asset.** No approved logo file exists in the repository or in our conversation. Every screen uses the existing inline `LogoMark` (the M-portal mark built from the original brief), and I did not create a new one. If an official SVG exists, drop it in and it swaps in one place.
2. **Dark-only vs. day theme.** The system is dark ("floodlit night"). A light "day" token set is cheap to add for the guardian and admin areas if you want calmer daylight screens.
3. **Scouts-only limited Talent Passport.** For viewers who aren't verified scouts, the profile keeps v1's privacy rule and shows a sealed passport cover instead of skills. Confirm this rule.
4. **Rollout order.** The proposed waves are in `03-rollout-plan.md`, starting with Family trust (guardian).
