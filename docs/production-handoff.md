# Production handoff

This prototype is a **reference**, not a codebase to ship as-is. This document separates what can be carried forward from what must be rebuilt, and lists the infrastructure, integrations and reviews production needs.

## 1. Prototype-only code (replace)

| Area | File(s) | Why it is prototype-only |
|---|---|---|
| Global state + simulated actions | `src/lib/store.tsx` | Client-side source of truth in `localStorage`; production needs server-authoritative data with optimistic UI |
| Demo data | `src/lib/seed.ts` | Fictional seed; replace with API data and fixtures for tests/storybook |
| Role switching / simulated login | `components/layout/prototype.tsx` (`useSwitchRole`), `#/auth/*` submit handlers | No identity provider, sessions or tokens |
| Prototype toolbar, device preview iframe, demo `ScreenState` switch | `components/layout/prototype.tsx`, `ScreenState` in `ui/feedback.tsx` | Review tooling only; keep `EmptyState`/`ErrorState`/`Skeleton` but drive them from real query state |
| AI processing timer + clip generator | `pages/media/Processing.tsx`, `generateClips` in `seed.ts` | Simulated progress and deterministic clips |
| Simulated YouTube player / IDs | `SimulatedYouTube` in `ui/domain.tsx`, `publishVideo` | No upload, no embed |
| OTP, invitations, exports, downloads | various `toast(...)` simulations | No messaging, file generation or storage |
| Journey map progress | `pages/system/Journeys.tsx` | Derived from demo data for reviewers |

## 2. Reusable design tokens (keep)

- `@theme` block in `src/index.css`: colours (incl. AA `-ink` variants), radius, shadows, animations, font stacks.
- Brand mark `LogoMark` / `Logo` (pending final brand approval) and `public/favicon.svg`.
- RTL conventions: logical utilities, icon flipping, LTR islands for timelines/codes.
- Export the tokens to the design tool (Figma variables) and to any native app theme from the same source.

## 3. Reusable UI patterns (port / harden)

| Pattern | Notes for production |
|---|---|
| `ui/primitives`, `ui/feedback`, `ui/data`, `ui/domain` components | Good starting API. Add Storybook, visual regression, and replace hand-rolled overlays with a headless library (e.g. Radix/React Aria) for full a11y coverage |
| `AppShell` with role-scoped navigation | Drive nav from server permissions, not a static role table |
| `DataTable` → cards on mobile | Add server pagination, sorting, column visibility |
| Consent cards + OTP confirmation | Keep the UX; back it with signed consent records |
| Contact-request timeline | Keep; render from immutable server events |
| Wizard (`Stepper`) flows | Persist drafts server-side |
| Comparison table / radar | Swap SVG charts for a charting library if analytics grow |

## 4. Features requiring a backend

- Identity & access: accounts, phone/email OTP, sessions, organization membership, role-based + attribute-based authorization (academy scope, guardian–child relationship, verified-scout status).
- Domain APIs: academies, branches, teams, players, guardians, staff, invitations, consent requests, videos, clips, highlights, shortlists, comparisons, contact requests, tournaments, fixtures, notifications, tickets, moderation reports, plans/subscriptions.
- **Consent service** as the single source of truth: versioned consent texts, per-scope grants with timestamps, actor, channel and proof (OTP verification), withdrawal handling and propagation (unpublish, hide from search).
- **Audit log**: append-only, tamper-evident storage of consent, contact, publishing, access and moderation events; export for compliance.
- Search & discovery: indexed player search (e.g. OpenSearch/Postgres FTS) that filters by consent and visibility **at query time**.
- Notifications: in-app, push, SMS/WhatsApp (via an approved provider) and email; templating in Arabic/English.
- Media storage: resumable uploads (multi-GB), object storage, CDN, retention policies.
- Billing: plans, quotas (AI minutes, storage), invoices (incl. VAT/ZATCA e-invoicing for KSA).
- Admin & support tooling, rate limiting, abuse prevention, observability.

## 5. Features requiring YouTube integration

- OAuth connection of each academy's (or MOHIBINO-managed) YouTube channel; server-side token storage and refresh.
- Upload of rendered highlights via the YouTube Data API (resumable upload), title/description templates, privacy status (public/unlisted), made-for-kids settings for minors, playlists per academy/team.
- Quota management (YouTube API quota units), retries and status webhooks/polling.
- Embedding with the privacy-enhanced domain (`youtube-nocookie.com`) on profiles.
- Takedown flow: when consent is withdrawn, set video private/delete and detach from profiles; log the action.
- Review YouTube API Services Terms and child-directed content policies with legal.

## 6. Features requiring AI / video infrastructure

- Asynchronous processing pipeline (queue + workers, GPU where needed): transcoding, scene segmentation, event detection (goals, shots, saves, dribbles, tackles), player identification (jersey OCR / tracking), confidence scoring.
- Clip rendering and highlight assembly (FFmpeg or a media service), branded intro/outro, music licensing.
- **Human-in-the-loop gate:** nothing AI-generated is published without coach approval; store reviewer, decision and notes.
- Model governance: evaluation sets, bias checks across age groups and conditions, versioning, and the ability to explain/override identifications.
- Cost controls: per-organization AI-minute quotas (already visualised in `#/admin/plans`).
- Biometric caution: avoid face recognition for minors unless legally cleared; prefer jersey numbers + roster mapping.

## 7. Features requiring consent & safeguarding legal review

| Topic | Prototype behaviour to validate |
|---|---|
| Lawful basis & guardian consent for minors | Separate scopes: profile, publishing, scout visibility (`#/guardian/consent`) |
| Egypt's Personal Data Protection Law (Law 151 of 2020), plus Saudi PDPL / UAE PDPL on GCC expansion; cross-border transfer (YouTube/Google) | Highlights published to YouTube |
| Age thresholds (when a player may consent for themselves) | Player persona sees consent as read-only |
| Verification of guardians and their relationship to the child | Invitation via academy-provided phone |
| Scout verification and code of conduct | Only "verified scouts" see scout-visible profiles |
| No direct contact with minors | Contact requests go academy → guardian; no personal contact data exposed |
| Data minimisation on public profiles | Public profile omits school, exact birthdate, contact info |
| Retention and deletion, consent withdrawal effects | `#/guardian/privacy` withdraw-all flow |
| Content moderation, reporting and escalation | `#/admin/support` moderation queue |
| Audit and record-keeping obligations | `#/admin/safeguarding` audit log |
| Image/video rights of other players appearing in clips | Clips with non-consented players are excluded |
| Terms for academies, scouts/clubs and organizers | Onboarding policy acknowledgement |

## 8. Suggested production architecture

- **Web:** React + TypeScript, keep Tailwind tokens; data fetching with a typed client (OpenAPI-generated) and a query cache; real routing with server-side redirects (no hash routing needed when hosted on a platform with rewrites).
- **API:** modular backend (e.g. NestJS/Fastify or similar) with Postgres, per-organization row-level security, event outbox for audit/notifications.
- **Workers:** media/AI pipeline on a queue; YouTube publisher as an isolated service.
- **Mobile:** guardian and player experiences are mobile-first — consider a native or PWA client sharing tokens.
- **Quality gates:** carry over the route render tests as E2E (Playwright) journeys, add accessibility checks (axe) and RTL visual regression.
