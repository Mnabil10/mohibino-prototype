# Review preview — cinematic redesign (round 2)

| | |
|---|---|
| **Review preview** | https://mnabil10.github.io/mohibino-prototype-preview/ (separate repository, `noindex`) |
| **Draft PR** | https://github.com/Mnabil10/mohibino-prototype/pull/2 — `redesign/cinematic-experience` → `main`, **draft, not merged** |
| **Production (unchanged)** | https://mnabil10.github.io/mohibino-prototype/ — still v1 + approved logo (`main` @ `7cff73e`) |
| Preview repository | https://github.com/Mnabil10/mohibino-prototype-preview (built files only; delete after the decision) |

The preview is a static build of the PR branch with `BASE_PATH=/mohibino-prototype-preview/`. Nothing was merged into `main`, and the production Pages deployment was not triggered.

## What changed in this round

1. **Branch preserved and rebased.** It was pushed, the Draft PR was opened, then it was rebased on `main` (`7cff73e`, approved logo).
2. **Official logo only.**
   - `LogoMark` renders `public/brand/mohibino-app-icon.svg`, which is also the favicon.
   - The new `LogoLockup` renders `public/brand/mohibino-primary-bilingual.svg` on light surfaces.
   - Every remaining prototype-mark reference in code and docs was removed.
3. **Hybrid themes.**
   - Night (cinematic): public site, player, coach, media, scout, tournament.
   - Day (calm): guardian, platform admin, support, academy operations, auth forms, academy onboarding.
   - The academy keeps a dark Spotlight Hero over light content, and role accents are kept in both themes.
   - See `02-experience-system.md` §4.
4. **Tiered Talent Passport privacy.**
   - Public visitors see a sealed teaser.
   - Verified scouts see full evidence only while guardian scout-visibility consent is active.
   - Family and academy staff see the full passport.
   - Contact details are never shown, and contact always goes academy → guardian.
   - Four new tests cover these rules.
5. **Egypt-first fictional content.**
   - Places: Cairo, Giza, Alexandria, Damanhour, Kafr El Sheikh, Tanta, El Mahalla El Kubra, Mansoura, Ismailia.
   - `+20` masked numbers, illustrative EGP pricing, `ar-EG` locale.
   - The structure stays GCC-ready.

## Before / after

`before-after/` — production `main` (before) vs. this branch (after), clean seed, Arabic RTL, 1280×800 unless noted.

| Screen | Before | After |
|---|---|---|
| Landing | `01-landing-before.jpg` | `01-landing-after.jpg` |
| Player home | `02-player-home-before.jpg` | `02-player-home-after.jpg` |
| Talent Passport (scout view) | `03-talent-passport-scout-before.jpg` | `03-talent-passport-scout-after.jpg` |
| Scout search / discovery | `04-scout-search-before.jpg` | `04-scout-search-after.jpg` |
| Coach home | `05-coach-before.jpg` | `05-coach-after.jpg` |
| Academy home (hybrid) | `06-academy-before.jpg` | `06-academy-after.jpg` |
| Guardian home (day theme) | `07-guardian-before.jpg` | `07-guardian-after.jpg` |
| Player home, mobile 390 px | `08-player-mobile-before.jpg` | `08-player-mobile-after.jpg` |
| Public visitor teaser (new) | — | `09-passport-public-teaser-after.jpg` |

## 17-step journey — manual browser runs

Each run started from a clean seed and went from academy onboarding to audit-log completion.

| Run | How | Result | Console errors | Horizontal overflow |
|---|---|---|---|---|
| Arabic RTL desktop (1280) | Pointer clicks and typing through the UI | 17/17 | Only stale dev-server HMR messages from edits made during the session; no runtime errors | None (checked on every screen) |
| English LTR desktop (1280) | The app's own buttons and fields driven by in-page DOM events (click, input) in a fresh tab | 17/17 | **0** | One found on the contact-request page and fixed (`minmax(0,1fr)` columns) |
| Arabic mobile (390) | Same as English, fresh tab | 17/17 | **0** | None (31 checkpoints) |

All three runs verified guardian consent with OTP, AI processing (run to completion), coach approve, reject and annotate, highlight build, simulated YouTube publishing, the highlight on the player profile, scout discovery (consent-gated), Scout Lens and shortlist (Spotlight Moment), the contact request with safeguarding acknowledgements, academy forward, guardian approval, and audit-log entries. The journey map showed 17/17 each time.

Bugs found by the runs and fixed:
- Overflow on the contact page.
- Spotlight Moments that stayed open after navigation now close on route change.
- Published-video thumbnails showed the full match length.
- The stadium-rail role card was squashed on short viewports.

## Validation

| Check | Result |
|---|---|
| `npm run lint` (oxlint `--deny-warnings`) | Pass, 0 warnings |
| `npm run typecheck` | Pass |
| `npm test` | **70 / 70** pass (66 previous + 4 privacy-tier tests) |
| `npm run build` | Pass (initial JS 148 kB gzip; routes lazy-loaded) |
| Live preview | `index.html`, JS, CSS and brand SVGs return 200. Rendered in Chrome with no console errors and no failed requests. |

## Changed files (vs `main`, excluding screenshots)

71 files, about +5,840 / −1,500 lines.

* **New (11):**
  * `src/components/signature/{core,talent,moment}.tsx`
  * `src/components/layout/command.tsx`
  * `src/lib/experience.ts`
  * `src/pages/auth/PlayerOnboarding.tsx`
  * `src/pages/system/SignatureGallery.tsx`
  * `docs/redesign/01–04*.md`
* **Foundation:**
  * `src/index.css` (night and day tokens, role light, motion)
  * `src/components/ui/{primitives,domain,data,feedback}.tsx`
  * `src/components/layout/{shell,prototype}.tsx`
  * `src/App.tsx`
  * `src/lib/{roles,routes,types,store,seed,i18n}.ts(x)`
  * `vite.config.ts` (configurable `BASE_PATH`)
* **North Star screens:**
  * `pages/public/{Landing,PublicPlayer}.tsx`
  * `pages/player/{Dashboard,Videos}.tsx`
  * `pages/coach/Dashboard.tsx`
  * `pages/academy/Dashboard.tsx`
  * `pages/scout/{Search,Compare,_shared}.tsx`
* **Token, copy and Egypt-content touch-ups:** about 35 small edits across the other pages.
* **Tests:** `src/test/routes.test.tsx` (privacy tiers), `src/test/store.test.tsx`.
* **Docs:** `README.md`, `docs/{design-system,production-handoff,user-journeys}.md`, `docs/redesign/*`.

## Remaining limitations

* **Phase 5 not started.** About 48 screens use the new shell, themes, logo and Egypt content, but keep v1 layouts: guardian pages, media studio, admin, tournament, scout dashboard, and the academy sub-pages. See `03-rollout-plan.md`.
* **Simulated services.** YouTube, AI, OTP, uploads and messaging are simulated. All data is fictional and lives in `localStorage`.
* **Mixed-script titles.** The upload form auto-fills the English title with the Arabic opponent name until edited.
* **How runs 2–3 were driven.** The English and mobile runs used in-page DOM events rather than OS pointer events. The Arabic desktop run used real clicks.
* **Arabic copy.** It is a strong draft; a native Egyptian copywriter and legal review of the consent wording are still needed.
* **Preview repository.** It is public, so anyone with the link can view the fictional demo. Delete it after review, or make it private (Pages on private repositories needs a paid plan).

## Decisions still open

1. Approve the cinematic and hybrid direction, so Phase 5 can start (Wave 1: family trust).
2. Whether non-cinematic roles should get a light rail too (currently the rail is always dark).
3. Whether platform admin and support should see full passports on the public site for moderation (currently teaser only; they use their own tools).
4. Merge plan: merging PR #2 redeploys production. Keep the PR in draft until approval.
