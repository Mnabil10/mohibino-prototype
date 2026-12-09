# Live mode (pilot)

The same repository builds two apps. The choice is made at build time and never inside a session.

| | `VITE_APP_MODE=demo` (default) | `VITE_APP_MODE=live` |
|---|---|---|
| Data | fictional seed in `localStorage` | the pilot API (`mohibino-backend`) |
| Roles | role switcher in the prototype toolbar | from the server (`GET /me`); a place picker, no switcher |
| On error | n/a | the real error with a retry. Never demo data |
| Code | `src/App.tsx`, `src/pages/**` | `src/live/**` only (the demo bundle is not loaded) |

`src/main.tsx` reads the mode with `readMode()` (`src/live/config.ts`) and lazy-loads only that app.
A live build without a valid `VITE_API_URL` shows a configuration error instead of falling back.

## Run locally

```powershell
# 1) API (mohibino-backend), development only: PGlite file, local disk storage, console OTP
$env:DATABASE_URL = "pglite:./.data/pg"; $env:STORAGE = "local"; $env:OTP_DELIVERY_PROVIDER = "console"
$env:CORS_ORIGINS = "http://localhost:5173"; $env:APP_BASE_URL = "http://localhost:5173"
npm run db:migrate; npm run seed -- exercises; npm run seed -- demo; npm run dev

# 2) This app
$env:VITE_APP_MODE = "live"; $env:VITE_API_URL = "http://localhost:3000"; $env:BASE_PATH = "/"
npm run dev
```

The demo seed prints invitation links and uses `+999` numbers (no real country). With console OTP
the login code is printed in the API log; nothing is sent to Telegram.

## Screens

| Path | Who | |
|---|---|---|
| `/login` | anyone | phone + Telegram OTP; consent to receive the code on Telegram |
| `/invite/:token` | invited adult | preview (academy name, masked phone, no child data) → log in → accept → consent |
| `/choose` | signed in | academies (with role) and linked children; pending invitations |
| `/academy/:id` | staff | players with consent state, add a player and copy the invite link, team (owner) |
| `/academy/:id/players/:playerId` | staff | training clips (upload), exercises (assign/cancel), notes (visibility), reports, guardians (new link) |
| `/academy/:id/review` | staff | approve/reject clips; the other-children check is required, approval refused for "not permitted" |
| `/academy/:id/submissions` | staff | exercise videos: rating, required note, done/redo |
| `/academy/:id/reports/:reportId` | staff | facts from records, summary/strengths/next step, send (confirm), read receipts, new version |
| `/child/:playerId` | guardian | consent gate first; then highlights, home exercises (upload), coach notes, reports |
| `/child/:playerId/consent` | guardian | draft wording notice, grant with a checkbox, withdraw with a confirmation |
| `/child/:playerId/reports/:reportId` | guardian | the frozen report; opening it records the read |
| `/notifications` | signed in | in-app only; mark read, mark all, load more |

The API sends no message (no SMS, WhatsApp or e-mail). Academies share invitation links themselves.

## Session storage model

- The API token (JWT) is kept **in memory** and mirrored to **`sessionStorage`** (`mohibino.live.token`)
  so reloading the same tab keeps you signed in. The chosen place is stored next to it
  (`mohibino.live.context`) and re-checked against `/me` on every load.
- It is **not** stored in `localStorage` or a cookie: closing the tab ends the session, other tabs do
  not share it, and the browser never attaches it to a request by itself (no CSRF surface). Requests
  are sent with `credentials: 'omit'`.
- Trade-off: a script injected into this origin could read the token while the tab is open, as with
  any token a page can use. Mitigations: no third-party scripts, React escaping, short token lifetime
  (`JWT_EXPIRES_IN` on the API), and **Log out everywhere** (`POST /auth/logout-all`) which invalidates
  every token of the user on the server.
- Any `401` clears the token and the stored place and returns to `/login` with the reason
  (`session_expired`, `session_revoked`, logged out everywhere).
- An httpOnly cookie session would remove the script-readable token but needs the API and app on the
  same site plus CSRF protection; it is a candidate before a wider launch, not needed for the pilot.

## Data loading rules

- `useResource(key, load)` (`src/live/useResource.ts`): data is returned only for the current key; a
  response for a previous key (another child, academy or report) is aborted and dropped.
- Pages that depend on an id are remounted when the id changes (`keyedBy` in `LiveApp.tsx`), so no
  form state, video or request survives a switch.
- Guards check the id against `/me` before any request: a coach never requests another academy's
  data, a revoked guardian sees "not linked".

## Uploads

`src/live/upload.ts` follows the API's resumable contract: start with a file fingerprint (same file →
same open upload), ask the server which parts it has, PUT only the missing parts straight to storage
(retries with backoff; an expired part URL is requested again), then complete. **Pause** aborts the
transfer; choosing the same file again resumes it, also after a reload or on another network.

## Tests

`src/test/live.test.tsx` runs the screens against an in-memory fake of the API
(`src/test/live/fakeBackend.ts`): the three pilot journeys, 401/403/revoked/withdrawn, no seed on
error, switching child mid-request, Arabic RTL and English, keyboard tabs and OTP, and interrupted
uploads. The demo's own suites are the demo regression. The real API and storage are exercised by the
backend's tests and by the browser run described in `mohibino-backend/docs/TEST_REPORT.md`.
