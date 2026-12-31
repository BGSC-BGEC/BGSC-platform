# Stage 6 — Final Master MVP Design Audit

- **Date:** 2026-12-29
- **Repo / branch / HEAD:** `BGSC-platform` · `dev` · `7b7b5b2` (working tree dirty at audit time: 40 modified/untracked entries — see §1 caveat)
- **Role:** Stage 6 (Final Master Synthesizer & Adversarial Verifier)
- **Inputs (all read in full):** `01_mvp_scope_and_questions.md`, `02_verified_design_matrix.md`, `03a_backend_audit_and_edge_cases.md`, `03b_web_frontend_audit_and_edge_cases.md`, `03c_mobile_frontend_audit_and_edge_cases.md`, `03d_deterministic_route_and_client_map.md`, `04_cross_layer_contract_verification.md`, `05c_e2e_operational_edge_cases.md`
- **Method:** read-only synthesis; every P0/P1 item below was re-checked against the current working tree with a direct file read/grep (exact `path:line` in each entry). No application source was modified; this file is the only write.
- **Status:** Final. No open items remain.

---

## 1. Executive Summary

### Audit verdict

**NOT launch-ready as configured.** No data-loss, auth-bypass, or money-integrity P0 was found in the audited paths — the backend edge (gateway, rate limits, CAS seat/bid ledgers, PKCE/session hygiene) holds up under adversarial re-read, matching Stage 3A's and Stage 5C's verdict. The blockers are **shipping/configuration and client-side role/feature wiring**: a mobile build that cannot reach any API, a mail-failure path that breaks account recovery exactly when the launch-day email quota runs out, and a console whose role gates disagree with the backend's floors.

### Verified counts (deduplicated across stages 01–05c)

| Severity | Count | Items |
|---|---|---|
| P0 — launch blockers | 2 | P0-01 (EAS `.example` API hosts), P0-02 (mail-failure 500 + existence oracle) |
| P1 — fix before first 400-user event / auction / tournament | 14 | F-01 … F-14 |
| P2 — medium / post-launch or via CI/CD | 36 | P2-01 … P2-36 |
| Open product/theoretical decisions | 15 | §5 |
| Dropped / re-scoped / already-fixed claims | 11 | §6 |

### Caveats that qualify all evidence

1. **Dirty tree (G-27).** `git status --short` at this synthesis reports 40 entries on `dev` (HEAD `7b7b5b2`). "All checks passed" from any earlier session was run against an uncommitted tree. Commit the release set and re-run `Backend` build/typecheck/test, `web` build+lint, `mobile` `npx tsc --noEmit` on that exact commit before treating it as release evidence.
2. **Contradictory Launch-1 definitions (G-01).** Spec Phase 1, the timeline, the launch checklist and `GEMINI.md` disagree on what is in Launch 1 (§5 D-01). The counts above audit what the code does today, not a signed scope.

### Top 5 fixes, in order

1. `mobile/eas.json` real API hosts (P0-01), then `eas init` + Firebase FCM for Android standalone builds.
2. Catch mail-send errors in `resendVerification`/`forgotPassword` and assert `MAIL_FROM` (P0-02).
3. Resolve the console role-gate cluster in one pass: `RequireAuth` admits `member` while every management write is `CORE`/`COORDINATOR` (F-01…F-06).
4. Fix mobile deep-link param names (`ref` → `eventId`) and add the push response listener (F-09, F-10).
5. Before launching an auction: raise/handle the anonymous live-read bucket for campus NAT and set `TRUST_PROXY_HOPS=2` if the Cloudflare proxy is enabled (F-12, F-13).

---

## 2. P0 — Launch Blockers

### [P0-01] Mobile EAS build profiles point at `.example` API hosts — every shipped build is dead on arrival
- **Evidence:** `mobile/eas.json:14` (`https://api.bgsc.example`), `:23` (`https://api-staging.bgsc.example`), `:31` (`https://api.bgsc.example`). `mobile/app.json` has no `extra` override; `mobile/src/api/config.ts:14-18` only guards the `https://` prefix, so the placeholder passes validation.
- **Trigger:** any EAS `development`/`preview`/`production` build is installed and opened.
- **Impact:** every request (sign-in, Home, uploads, notifications) fails at the network layer. Release blocker independent of code quality.
- **Minimal fix:** replace the three hosts with the real gateway origins (or move to EAS environment variables) before the next build.

### [P0-02] Password-reset / resend-verification await mail without catch → 500 for real accounts, 200 for unknown (account-existence oracle) when SMTP fails or Brevo's 300/day cap is hit
- **Evidence:** `Backend/apps/auth-service/src/auth/mailer.service.ts:45-54` awaits `transport.sendMail(...)` with no try/catch; `Backend/apps/auth-service/src/auth/auth.service.ts:659,669,682` await the send in `resendVerification`/`forgotPassword`; registration is fire-and-forget (`auth.service.ts:236-239`). `env.ts:117` defaults `MAIL_FROM` to `BGSC <no-reply@localhost>` and nothing asserts it in production (`mailer.service.ts:26-30` only checks host). Launch checklist itself caps Brevo at 300 sends/day (`docs/PUBLIC_LAUNCH_CHECKLIST.md:27,39,283`).
- **Trigger:** 400-user onboarding against a 300/day mail quota, or any SMTP outage. Real address → SMTP rejects → 500. Unknown address → early 200.
- **Impact:** account recovery and verification fail with hard 500s exactly during the launch rush, and the 500-vs-200 difference is an email-existence oracle for anyone probing. Unset `MAIL_FROM` additionally fails Brevo/DKIM domain auth.
- **Minimal fix:** wrap the send in `resendVerification`/`forgotPassword` in try/catch + log (mirror `register`), keeping the generic 200; assert `MAIL_FROM` is non-empty and non-localhost in production next to `assertMailConfigured`.

---

## 3. P1 — High Priority (fix before first 400-user event / auction / tournament)

### [F-01] Web console admits `member` and has no per-route permission guards; every management write is `CORE`/`COORDINATOR`
- **Evidence:** `web/src/components/RequireAuth.tsx:5` (`ALLOWED_ADMIN_ROLES = ['member','core','coordinator','founder']`); `web/src/app/router.tsx:43-62` wraps all console pages in this single check, no per-route guard; `web/src/services/permissions.ts:36-53` mirrors `CORE`/`COORDINATOR` floors for `events.manage`, `announcements.create`, `media.manage`, etc.; `web/src/pages/Auction.tsx` has zero `useCan(` calls (grep count 0).
- **Trigger:** a `member` signs in to the admin console (login succeeds).
- **Impact:** the main console surfaces (Events, Auction, Media, Tournaments, Leaderboard, Hall of Fame, Challenges) render admin UIs whose writes all answer 403. Misleading controls plus avoidable failing requests on every main screen.
- **Minimal fix:** drop `member` from `ALLOWED_ADMIN_ROLES` (one line) **or** add a `RequirePermission` route wrapper per page and page-level `useCan` in `Auction.tsx`/`EventDetailModal`; do not leave both halves disagreeing.

### [F-02] `EventDetailModal` renders the full event-management toolbar to every role
- **Evidence:** `web/src/components/events/EventDetailModal.tsx:18-24` props (`event`, `isOpen`, `onClose`, `onEventUpdated`, `onEventDeleted`) carry no role flag and the file has zero `useCan(` calls; rendered for every row (`web/src/pages/Events.tsx:188-193`); backend event writes/attendance/waitlist/publish/captain are `requireActiveUser(UserRole.CORE)` (`Backend/apps/event-service/src/events/event.routes.ts:31-79`).
- **Trigger:** any non-`core` user opens an event from Events.
- **Impact:** Delete event, lifecycle switch, Save points, form builder, attendance, waitlist promote and captain approvals are visible/enabled; each click is a 403 banner in the modal. Delete is destructive-looking and disconcerting.
- **Minimal fix:** `const canManage = useCan('events.manage')` inside the modal; hide the management sections when false.

### [F-03] Auction console has no role gate; bid panel keeps a stale team across events and hard-codes the increment
- **Evidence:** `web/src/pages/Auction.tsx` zero `useCan`; `web/src/components/auction/AuctionControlPanel.tsx:31-34` (`selectedTeamId` initialized once from first-render `teams[0]`; `increment` fixed at `1000`), `:49` submits `selectedTeamId || teams[0]?.team_id`; `Auction.tsx:443-453` renders the panel without `key={selectedEventId}` and never passes `minBidIncrement` (loaded at `:39,78`); backend default `min_bid_increment` is `100` (`Backend/apps/event-service/src/events/event.schemas.ts:57`) and default `oc_override_quota` etc. are `CORE` (`auction.routes.ts:60-138`).
- **Trigger:** (a) a `member` opens `/auction`; (b) an operator switches auction event in the dropdown; (c) league configured with `min_bid_increment > 1000`.
- **Impact:** (a) full auction admin UI visible, every action 403; (b) quick bid submits a team id from the previous event → server rejects until the operator re-picks; (c) quick-bid amount can be below the configured minimum → `bid_below_minimum`.
- **Minimal fix:** gate the page with `useCan(...)`; `<AuctionControlPanel key={selectedEventId} …>` (or reset `selectedTeamId` when `teams` changes); pass `minIncrement={minBidIncrement}` and use `Math.max(increment, minIncrement)`.

### [F-04] Announcement Publish / Unschedule buttons are ungated while the routes are `CORE`
- **Evidence:** `web/src/pages/Announcements.tsx:326-328` — `onDelete={canDelete ? handleDelete : undefined}` but `onPublish={handlePublish}` and `onUnschedule={handleUnschedule}` unconditional; card renders both when handlers exist (`web/src/components/announcements/AnnouncementCard.tsx:219-237`); routes are `requireActiveUser(UserRole.CORE)` (`Backend/apps/announcement-service/src/announcements/announcement.routes.ts:57,65`); page already computes `canCreate` (`Announcements.tsx:17`).
- **Trigger:** a `member` opens `/announcements` with any draft or scheduled item.
- **Impact:** live Publish/Unschedule controls on items the role cannot touch → 403 error banner on click.
- **Minimal fix:** `onPublish={canCreate ? handlePublish : undefined}` and `onUnschedule={canCreate ? handleUnschedule : undefined}`.

### [F-05] Announcement list duplicates every row 4× for non-core console roles
- **Evidence:** `web/src/services/announcementService.ts:135` (`ALL_STATUSES = ['draft','scheduled','published','archived']`), `:142-158` (`fetchAllWithStatus` walks the cursor per status), `:184-189` flattens all four calls; backend pins non-core callers to `published` (`Backend/apps/announcement-service/src/announcements/announcement.schemas.ts:118-119`; `announcement.controller.ts:19,47-49`); console admits `member` (`RequireAuth.tsx:5`); React keys collide (`Announcements.tsx:324`).
- **Trigger:** a `member` (or any non-`core`) opens `/announcements` against the real backend.
- **Impact:** each published announcement appears 4× with duplicate React keys. Invisible in `VITE_USE_MOCK` mode (mock filters per status).
- **Minimal fix:** only sweep all statuses when the viewer is `core+` (rank check like `permissions.ts`); otherwise issue one request with `status: 'published'`.

### [F-06] `user`-role login succeeds, then hits a dead-end "Access Restricted" screen with no sign-out
- **Evidence:** `web/src/components/RequireAuth.tsx:23-34` renders text only (no logout, no link to `/login`); the session is already stored by `login()`; `web/src/pages/Login.tsx:30-47` navigates to `/dashboard` on success.
- **Trigger:** a valid account whose role is `user` (or `guest`) logs into the console.
- **Impact:** trapped until site storage is cleared; reloading re-renders the same screen.
- **Minimal fix:** call `logout()` in that branch (or render a Sign out button), or reject the role inside `login()`.

### [F-07] Web `/media` `search` is sent by the client and dropped by the server (works only in mock mode)
- **Evidence:** `web/src/services/mediaService.ts:100-102` appends `search`; `Backend/apps/media-service/src/media/media.schemas.ts:35-45` (`ListMediaQuerySchema`) has no `search` field; `Backend/packages/shared/src/middleware/validate.ts:42-45` replaces `req.query` with the Zod-parsed object, stripping unknown keys.
- **Trigger:** typing in the Media gallery search box against the real backend.
- **Impact:** searching returns the unfiltered gallery; QA in mock mode passes.
- **Minimal fix:** add an escaped, length-capped `search` to `ListMediaQuerySchema` + `listMedia`, or drop the param client-side and filter locally.

### [F-08] Web `/feedback` `search` is dropped, and the inbox swallows every fetch error so the page's error path is dead
- **Evidence:** `web/src/services/feedbackService.ts:41-43` appends `search`; `:87-97` wraps `GET /feedback` in try/catch and returns `[]` on failure (`:96`); `Backend/apps/feedback-service/src/feedback/feedback.schemas.ts:60-68` (`ListTicketsQuery`) has no `search`; the dead `.catch` lives at `web/src/pages/Feedback.tsx:71-77`.
- **Trigger:** searching the inbox, or any 401/403/500/offline while the inbox loads.
- **Impact:** search does nothing; an outage renders a normal "0 total / 0% resolved" inbox with no error or retry.
- **Minimal fix:** let `getInbox` throw when not in mock mode; add `search` server-side or remove it client-side.

### [F-09] Mobile deep-link params use `ref` where the screens read `eventId` → `/events/undefined`
- **Evidence (producers):** `mobile/screens/drawer/profile.tsx:321` → `{ ref: eventId }`; `mobile/src/utils/account.ts:8` → `TeamJoin { ref: owner.id }`; `:11` → `EventDetails { ref: data.event_id }`.
  **Evidence (consumers):** `mobile/screens/events/event-details.tsx:54` (`{ eventId: string }`), `:81` (`const { eventId: eventRef } = useRoute…`); `mobile/screens/events/team-join.tsx:26` (`{ eventId: string; code?: string }`), `:38`.
- **Trigger:** tapping any row in Profile → "My registrations", or any event/team notification in the in-app inbox.
- **Impact:** `eventRef` is `undefined` → `GET /events/undefined` → error state every time.
- **Minimal fix:** change the three producers to `{ eventId }` — not the consumers (all other callers already pass `eventId`).

### [F-10] Push notifications are never routed on mobile
- **Evidence:** repo-wide grep of `mobile/` (excluding `node_modules`) for `addNotificationResponseReceivedListener`, `useLastNotificationResponse`, `getLastNotificationResponse` returns **0** hits; `mobile/src/utils/account.ts:6-14` is only called from the in-app inbox tap handler.
- **Trigger:** user taps a system push notification (app backgrounded or cold-started).
- **Impact:** the app opens with no navigation to the referenced event, team, challenge, announcement or ticket; push is silent.
- **Minimal fix:** one `Notifications.addNotificationResponseReceivedListener` plus `getLastNotificationResponseAsync()` for cold start, wired beside the deep-link handling in `mobile/screens/drawer/layout.tsx`, feeding `data` into `notificationTarget()` and `navigationRef.navigate(...)`.

### [F-11] Mobile "Keep me logged in" off is undone by the first token refresh; the switch also defaults to ON
- **Evidence:** `mobile/src/api/tokenStorage.ts:45-52` (`set(access, refresh, persist = true)` deletes persisted keys only when `persist=false`); `mobile/src/api/client.ts:185` calls `tokenStorage.set(tokens.access_token, tokens.refresh_token)` with no third argument → `persist` falls back to `true`; `mobile/screens/login/login.tsx:42` initialises `keepLoggedIn` to `true`.
- **Trigger:** user turns "keep logged in" off, then the 15-minute access token expires and refreshes.
- **Impact:** the refresh token is written to SecureStore again; the user stays signed in on the next launch — the exact behaviour the toggle promises to avoid (shared device).
- **Minimal fix:** store the chosen `persist` flag inside `tokenStorage` (set by the login call) and have `refreshAccessToken` pass it; consider defaulting the switch to off.

### [F-12] Anonymous auction viewers behind one campus NAT exceed the raised live-read cap (400 guests × 30/min = 12,000 vs 1,200/min/IP)
- **Evidence:** mobile polls the live endpoint every 2 s (`mobile/screens/events/auction.tsx:32`, focus-scoped `:187-202`); gateway: `Backend/src/gateway/rateLimit.ts:104-108` (`isAuctionLiveRead`), `:143-144` (`limit: (req) => (!req.user?.id && isAuctionLiveRead(req) ? 1200 : 100)`), anonymous callers keyed per IP (`:150`).
- **Trigger:** launch-night auction with hundreds of signed-out students on the campus NAT.
- **Impact:** anon viewers meet 429 within minutes; signed-in viewers (per-user bucket, ~30/min of 100) are fine.
- **Minimal fix:** require sign-in for the live auction view at launch, or raise/split the anonymous live bucket for the campus NAT (or cache the live state at the edge for anonymous callers).

### [F-13] `TRUST_PROXY_HOPS` default is wrong the moment the Cloudflare proxy is enabled
- **Evidence:** `Backend/compose.production.yml:56` (`TRUST_PROXY_HOPS: ${TRUST_PROXY_HOPS:-1}`); `Backend/src/index.ts:40` applies `trust proxy` only when > 0; `Backend/packages/shared/src/config/env.ts:206` parses it (garbage → 0); `docs/PUBLIC_LAUNCH_CHECKLIST.md:241` plans to enable Cloudflare's web proxy after the origin certificate works; `Backend/deploy/Caddyfile.example:2` confirms DNS-only first, proxy later.
- **Trigger:** Cloudflare proxy is switched on while hops is still 1 (real chain: Cloudflare → Caddy → gateway = 2).
- **Impact:** `req.ip` collapses to the Caddy loopback for everyone: the general limiter becomes one shared 100/min bucket and the 150/15min IP auth ceiling (`rateLimit.ts:90-102`) locks out the whole campus after 150 failed attempts from anywhere.
- **Minimal fix:** set `TRUST_PROXY_HOPS=2` in `/etc/bgsc/backend.production.env` in the same change that enables the Cloudflare proxy; leave 1 for Caddy-only.

### [F-14] WhatsApp broadcasts are free-form text; outside the 24-hour window Meta rejects every send
- **Evidence:** `Backend/apps/notification-service/src/broadcast/whatsapp.ts:113-120` (`type: 'text'`, `text: { preview_url: false, body }`); `templates.ts:8-9,39` documents the template upgrade path and renders plain string text; `dispatch.ts:334-337` retries and `tick.ts:96-107` ends the row `failed` after the attempt cap.
- **Trigger:** business-initiated group broadcast to a group with no inbound message in the last 24 hours.
- **Impact:** the channel silently delivers nothing for idle groups; the pipeline looks correct but the announcement never arrives.
- **Minimal fix:** register one Meta-approved Utility template and send a `template` payload, or explicitly accept and document the 24h constraint (warm-up message in each group before the broadcast).

---

## 4. P2 — Medium / Post-Launch via CI/CD

| ID | Area | Finding | Evidence |
|---|---|---|---|
| P2-01 | Web / Media | `getMedia` and `getAlbums` catch-and-return `[]`, so the Media page error path (`Promise.all` catch) is dead | `web/src/services/mediaService.ts:145-161,164-186`; `web/src/pages/Media.tsx:88-112` |
| P2-02 | Web / Challenges | `getReviewQueue` swallows errors; `handleOpenReviewQueue` has `try/finally` with no catch → modal silently shows stale/empty queue | `web/src/services/challengeService.ts:372-380`; `web/src/pages/Challenges.tsx:133-145` |
| P2-03 | Web | "Reset Demo" buttons render in production and no-op outside mock mode | `web/src/pages/Feedback.tsx:183-186,233-241`; `web/src/pages/Auction.tsx:282-296,398-410` |
| P2-04 | Web / Auction | Event-list fetch `.catch(() => {})` → false "No auction leagues yet" on 401/403/500 | `web/src/pages/Auction.tsx:47-60` |
| P2-05 | Web / Auction | Countdown is client-only, drifts, never resyncs against `timer_ends_at`, no visibility refresh | `web/src/pages/Auction.tsx:126-136,448` |
| P2-06 | Backend / Auction | Override quota check-then-write (own `ponytail:` comment) — two concurrent overrides of different lots can both pass | `Backend/apps/event-service/src/auction/auction.service.ts:849-852,901-904` |
| P2-07 | Web / Events | `points_table` is selectable for org events but Generate Bracket answers 422 `format_not_supported` | `web/src/types/event.ts:155`; `CreateEventModal.tsx:438-440`; `Backend/apps/bracket-service/src/brackets/bracket.service.ts:36,60` |
| P2-08 | Web | Delete without confirm or busy guard: Hall of Fame; Challenges | `web/src/pages/HallOfFame.tsx:88-95`; `web/src/pages/Challenges.tsx:123-131` |
| P2-09 | Web / HallOfFame | Search fires a fetch per keystroke, no cancellation/`ignore` guard | `web/src/pages/HallOfFame.tsx:31-49,126-133` |
| P2-10 | Web / Users | Filter calls `.toLowerCase()` on `name`/`email`/`username`; one null row blanks the page | `web/src/pages/Users.tsx:68-72` |
| P2-11 | Web / Announcements | Event-title lookup `getEvents().then(...)` has no `.catch` | `web/src/pages/Announcements.tsx:58-65` |
| P2-12 | Web / Feedback | Two inbox fetches per keystroke, no debounce, no refetch spinner | `web/src/pages/Feedback.tsx:42-61` |
| P2-13 | Web / Auction | Lot timer formats >59 s as `00:75s`; config input has `min` but no `max` | `web/src/components/auction/CurrentLotCard.tsx:38,75`; `Auction.tsx:521-527` |
| P2-14 | Web / Nav | Sidebar attaches permissions to only 3 of 12 entries; header `QUICK_LINKS` unfiltered | `web/src/components/layout/sidebar.tsx:32-51`; `header.tsx:47-54` |
| P2-15 | Web / apiClient | 401 after a successful refresh retry falls through as a normal error; session not cleared | `web/src/services/apiClient.ts:136-174` |
| P2-16 | Web / Login | `oauthError` initialised once from `location.state`; goes stale on re-entry | `web/src/pages/Login.tsx:23-25` |
| P2-17 | Web / Session | Remember-me off can inherit an older `localStorage` refresh token | `web/src/services/sessionStore.ts:17-31` |
| P2-18 | Web / Session | Cross-tab logout not synced when tokens live in `sessionStorage` (remember off) | `web/src/services/sessionStore.ts:22-39` |
| P2-19 | Web / Header | Notification bell renders a hardcoded sample array as live alerts | `web/src/components/layout/header.tsx:41-45,67,127,264` |
| P2-20 | Web / AuthCallback | `isSafePath` allows `/auth/*` (callback loop); `state` dropped on OAuth failure | `web/src/pages/AuthCallback.tsx:12-13,24-27` |
| P2-21 | Mobile / Push | `projectId` only via `Constants.easConfig` fallback (EAS builds only); no retry after a failed registration | `mobile/src/notifications/pushRegistration.ts:23-27,55-61,72-77` |
| P2-22 | Mobile / Forms | `file` field launches image picker only (no PDF); no 10 MB client pre-check | `mobile/src/forms/DynamicFormField.tsx:206,225`; `RegistrationRepository.ts:88-118` |
| P2-23 | Mobile / Leaderboard | "My rank" scan capped at 5×100 = 500 and fans out on Home + Drawer mount | `mobile/src/repositories/LeaderboardRepository.ts:31-39`; `DrawerContent.tsx:72-75` |
| P2-24 | Mobile / Home | Fetches up to 500 registrations + 50 challenge participations to derive two counters | `mobile/screens/drawer/home.tsx:190-202` |
| P2-25 | Mobile / Web target | Expo-web build stores access/refresh tokens in `localStorage` | `mobile/src/api/tokenStorage.ts:14,23-26` |
| P2-26 | Mobile | Duplicate 30 s unread pollers (AppHeader + Home); inbox never refreshes on focus | `mobile/src/components/AppHeader.tsx:30,49-65`; `home.tsx:357-372`; `profile/notifications.tsx:50-58` |
| P2-27 | Mobile / Drawer | Open-event count and rank loaded once at mount and go stale | `mobile/src/navigation/DrawerContent.tsx:64-75` |
| P2-28 | Mobile / Strava | Module-global callback dedupe survives remounts and blocks legitimate replays | `mobile/screens/strava/strava-connect.tsx:73-76,90-95` |
| P2-29 | Backend / Push | Expo receipts never fetched; batch errors `console.warn` only; dead tokens not pruned | `Backend/apps/notification-service/src/broadcast/expoPush.ts:175-190` |
| P2-30 | CI/CD | Healthcheck probes gateway `/health` only (does not aggregate services); no `concurrency:` group in any workflow; rollback not healthchecked | `.github/workflows/deploy-production.yml:89-102`; grep `concurrency` in `.github/workflows/*` = 0 |
| P2-31 | Ops / Backup | `backup-r2.sh` is manual-only, unmonitored, and restore is only documented in a comment | `Backend/deploy/backup-r2.sh:4-5,9-11` |
| P2-32 | Ops / Event bus | Publish buffer can burst on Redis reconnect (180 MB service caps); replay sweeps exist for only 4 services | `Backend/packages/shared/src/events/publish.ts:139-140,154-155` |
| P2-33 | Backend / Media | Storage quota checks are read-then-act (soft overshoot possible under concurrent uploads) | `Backend/apps/media-service/src/storage/storage.ts:31-44`; `media.service.ts:176-182` |
| P2-34 | Backend / Config | CORS production guard uses raw `process.env.NODE_ENV` while Mongo guard uses the normalized value | `Backend/packages/shared/src/config/env.ts:63,71` vs `:253-258` |
| P2-35 | Backend / RBAC | 6 read routes trust the token role (≤15 min stale after demotion): 5 points reads, media moderation list | `Backend/apps/points-service/src/points/points.routes.ts:38,58-61,71,77`; `Backend/apps/media-service/src/media/media.routes.ts:50`; `03d` §3 |
| P2-36 | Mobile / Errors | `FRIENDLY_MESSAGES` lacks `storage_quota_exceeded`, `pending_quota_exceeded`, `sms_not_configured` | `mobile/src/api/client.ts:28-108` |

---

## 5. Open Product / Theoretical Decisions for `/grill-me`

These are not code defects; each needs one signed answer before launch. Evidence references the audit stage that carries the full argument.

| ID | Decision needed | Why it blocks | Evidence |
|---|---|---|---|
| D-01 | Which document is the single Launch-1 scope authority? (spec Phase 1 = solo only/no teams/no auction/no challenges/no Strava; timeline includes all; checklist email-first; GEMINI all-on) | No test plan or go/no-go can be written | G-01; `01` §3 |
| D-02 | Launch date + go/no-go owner (all dates in the timeline are already past) | No re-baseline exists | G-02 |
| D-03 | Capacity target: 400 concurrent / 500 registered / 1,000 load-test / 100 beta? | Sizing and rate-limit tuning depend on it | Q-03 |
| D-04 | Budget tier & email onboarding plan: Brevo free 300/day vs SES; stagger >200/day? | 400 signups in one day exhaust verification mail | G-25; `PUBLIC_LAUNCH_CHECKLIST.md:27,39,283` |
| D-05 | Sign-in matrix: email+password only, or Google too? Is mobile Google OAuth shippable, or hide the button? | "All integrations enabled" fails on Android unless finished and tested in a real build | G-05; Q-05/Q-06 |
| D-06 | Email verification contract: 6-digit code (what ships: `/register` → code → `/register/verify`) vs link/token (what checklist says) | QA/docs expect a link; code says code | G-04; Q-07; `Backend/apps/auth-service/src/auth/auth.routes.ts:30-33` |
| D-07 | `member` console access: can members open the console read-only, or is the guard `core+`? | Resolves the F-01…F-06 cluster in one decision | Q-10; `RequireAuth.tsx:5` |
| D-08 | Role model single source: Founder-only coordinator grants + TOTP for promotion (implement or strike from spec); spec's `admin`/`referee` are not in `UserRole` | Privilege expectations disagree between spec, UI, server | G-07; Q-11 |
| D-09 | Teams in Launch 1? (spec says solo only; model supports ALL/teams/roster lock) | Determines which event types are testable | Q-14 |
| D-10 | Event completion owner/SLA (scheduler never flips `ongoing→past`; podium points depend on `EventCompleted`) | Users can be left without results/points after an event | G-17; Q-18 |
| D-11 | Auction rules: anti-snipe/pause-resume timer behaviour; 3/7 override quota single-operator accept?; single-instance 750 ms cache accepted? | Operator runbook + correctness proof for auction night | Q-24/Q-25/Q-26/Q-29 |
| D-12 | "My rank" below 500 (direct API, or hide below cap) and 5 s global-board staleness acceptance | Rank cliff coincides with the 400–500 user target | G-13; Q-35/Q-36 |
| D-13 | Points balance ownership/reconciliation and point-expiry policy; challenges: withdraw CORE-only, auto-approve abuse bounds, team payout rules | Money-path governance | Q-37/Q-38/Q-43/Q-45/Q-46 |
| D-14 | Strava in Launch 1? (browser return route `/settings/integrations` does not exist on web; mobile-only?) and activity-proof validation | Either launch mobile-only with a web message or add the page | G-22; Q-47/Q-48/Q-49 |
| D-15 | Push in or out? WhatsApp in or out (Cloud API messages phone numbers, not groups; spec §9.4 assumes group IDs; 24h text window — F-14) | Determines whether the broadcast/push UI ships at all | G-23; Q-50/Q-51; `05c` E2E-EDGE-03; `templates.ts:8-9` |

Also on the `/grill-me` plate (doc hygiene, not blocking): stale spec anchors and "Not yet built" sections still describe Postgres/pre-Redis plans (G-09, G-10, G-28); registry §4 verification paths disagree with the real routes (G-11).

---

## 6. Verified Healthy Areas & Dropped False Positives

### Verified healthy (adversarially re-checked)

- **Gateway edge:** `/internal/*` blocked 404 before routing (`Backend/src/index.ts:62-68`); security headers (`:42-47`); `/health` before limiters (`:54`); malformed/oversized bodies mapped not leaked (`:103-117`); `trust proxy` applied only when hops > 0 (`:40`); segment-prefix routing prevents `/usersfoo` collisions (`routing.ts:72-73`).
- **Rate limiting design:** per-user 100/min general, 1200/min anon live-auction reads, 400/min/IP refresh bucket, 5/15min per-(IP,account) auth attempts, 150/15min IP ceiling for campus NAT, `/uploads` GET/HEAD excluded (`Backend/src/gateway/rateLimit.ts:66-152`).
- **Auth hygiene:** PKCE-bound one-time login codes, SHA-256 digests for one-time secrets, dummy-bcrypt constant-cost login, refresh rotation family with 30 s grace and revoke-on-replay, Strava signed short-lived state + CAS token refresh (`03a` §6; `05c` healthy list).
- **Money/seat concurrency:** CAS `reserveSeat`/`releaseSeat` (`event.service.ts:488-548`), atomic bid/settlement conditional updates, idempotent claim indexes on the points ledger, no code assumes Mongo transactions (`03a` §10).
- **Feedback ticket number:** `BG-` + 8 chars from a 28-symbol alphabet with `crypto.randomInt` (2^38.5), strict regex-validated param, stranger lookups answer 404 (`ticketNo.ts:7-29`; `feedback.service.ts:234-244`); gateway 100/min/IP bucket is the effective throttle.
- **Media/PII:** `.pending`/`.private` upload trees 404, `/media/:id/file` viewer check + no-store, magic-byte sniffing incl. MP4 brand allowlist, PII serializer scoping (`03a` §8-9; `storage.ts:84-121`).
- **Contracts:** `03d` diff — 78 web API calls and 93 mobile API calls match mounted backend routes, zero unmatched URLs.
- **Web:** Tournaments gating is correct (`useCan('brackets.manage')`/`useCan('brackets.reset')` at `web/src/pages/Tournaments.tsx:23-24,135,281,312`); announcement page already computes `canCreate`/`canDelete` (`Announcements.tsx:17-18,326`); manual seeding option is hidden (`GenerateBracketModal.tsx:17-32` offers only registration/random); **forgot/reset password IS wired** in the login modal (`Login.tsx:50-60`; `SpaceLogin` modes `space-login.tsx:597-598,689-724`), and mobile has `screens/login/forgot-password.tsx`.
- **Mobile:** token refresh single-flight and transient-error handling (`client.ts:170-198,230-239`); auction poll + 250 ms clock cleaned up in one focus effect (`auction.tsx:187-202`); guest auction view intentionally routes no-team viewers to `AuctionLots` (`auction.tsx:329`); bootstrap keeps tokens on offline launch; delete-account, phone-OTP and registration submit guards all hold (`03c` clean list).
- **Ops mechanics:** deploy scripts use `set -euo pipefail`, rollback to previous tag, 60 s health window; prod compose resets DB/Redis/express ports and pins the gateway to loopback (`compose.production.yml:34-57`); backup is stream-encrypted with required passphrase and post-upload prune (`backup-r2.sh:18-48`).

### Dropped / downgraded / re-scoped claims

1. **"Web has no forgot/reset-password flow"** — **dropped.** `Login.tsx:50-60` posts `/auth/forgot-password` and `/auth/reset-password`; `space-login.tsx:689-724` drives the modal. Only the missing *public deep-link route* for emailed links stays open (D-06).
2. **"Five event formats exposed; `double_elim`/`elim_after_n` selectable"** — **fixed.** `SELECTABLE_LEADERBOARD_FORMATS = ['points_table','round_robin','single_elim']` (`web/src/types/event.ts:155`; `CreateEventModal.tsx:438-440`). Narrow leak remains: `points_table` still 422s at Generate Bracket (P2-07).
3. **"Every quick bid is rejected because the panel defaults to 1000"** — **downgraded.** Backend default `min_bid_increment` is 100 (`event.schemas.ts:57`), so a 1000 increment is valid for default events; it breaks only for leagues configured above 1000. Kept as one symptom of F-03.
4. **"WEB-13: unhandled rejection in the Challenges review queue"** — **re-scoped.** The service catches and returns `[]` (`challengeService.ts:372-380`), so no unhandled rejection occurs; the defect is the silently stale/empty queue (P2-02).
5. **"Push token can never be obtained (no projectId)"** — **partially dropped.** The code falls back to `Constants.easConfig.projectId` (`pushRegistration.ts:23-27`), which EAS injects at build time; only bare dev builds without `eas init` skip. Silent failure + no retry remains (P2-21).
6. **"X-Forwarded-For is spoofable / proxy trust is misconfigured by default"** — **rejected as stated.** `trust proxy` is applied only when hops > 0 (`index.ts:40`; `env.ts:206`) and the prod default of 1 is exactly right behind Caddy alone; the problem only appears if Cloudflare's proxy is enabled without raising hops (F-13).
7. **"Feedback ticket is a guessable credential (P0)"** — **downgraded.** 28^8 ≈ 2^38.5 with `crypto.randomInt` behind the gateway's 100/min/IP bucket makes brute force infeasible. Note: `ticketNo.ts:9` says "rate-limited lookup" but the route itself has no dedicated limiter (`feedback.routes.ts:55` = `optionalAuth` + `validate` only); the gateway bucket is the only throttle.
8. **"Backend has P0/P1 findings"** — **none.** Stage 3A produced only two Low token-role read items, filed as P2-35.
9. **"Mobile guests could reach admin/auction screens"** — **dropped.** Mobile's root gate is auth-aware (`screens/drawer/layout.tsx:214-221`) and guest auction viewing is the intended `AuctionLots` layout (`auction.tsx:329`), per `03c` verified-clean.
10. **"Campus Wi-Fi locks everyone out of auth"** — **not at the default topology.** Auth-attempt ceiling was raised to 150/15min/IP and successes are excluded (`rateLimit.ts:90-102`); only the collapsed-IP case (F-13) reintroduces the lockout.
11. **"Mobile-web build leaks refresh token"** — **kept but downgraded to P2/P3** (`tokenStorage.ts:14,23-26` is real; the Expo-web target is dev-only).

---

## 7. Compact `GEMINI.md` Memory Section (≤ 35 lines)

```markdown
## Stage 6 — Final MVP Design Audit (2026-12-29) → `docs/audit/FINAL_MVP_DESIGN_AUDIT.md`
- Synthesized stages 01–05c + adversarial re-check against HEAD `7b7b5b2` + dirty tree (40 entries). Commit the release set, then re-run checks on that commit before treating results as release evidence.
- Verdict: NOT launch-ready as configured. 0 data-loss/auth-bypass P0s; 2 P0, 14 P1, 36 P2, 15 open product decisions.
- P0-01: `mobile/eas.json:14,23,31` still points at `.example` hosts — every EAS build is dead.
- P0-02: `resendVerification`/`forgotPassword` await unguarded `sendMail` (`mailer.service.ts:45-54`; `auth.service.ts:659,669,682`) → 500 on real addresses vs 200 on unknown when SMTP/Brevo 300/day fails; assert `MAIL_FROM`.
- P1 console cluster: `RequireAuth.tsx:5` admits `member`; `router.tsx:43-62` has no per-route guards; `EventDetailModal`, `Auction.tsx` have zero `useCan`; `Announcements.tsx:327-328` Publish/Unschedule ungated; non-core announcements list 4× duplicated (`announcementService.ts:135,184-189`); `user` role dead-ends at "Access Restricted".
- P1 contracts: `/media` + `/feedback` `search` dropped by Zod schemas; feedback inbox swallows errors (`feedbackService.ts:87-97`).
- P1 mobile: deep-link params use `ref` not `eventId` (`profile.tsx:321`, `account.ts:8,11`); push tap-routing missing (0 response listeners); "keep me logged in" undone by refresh (`client.ts:185`).
- P1 auction-night: anon live-read 1200/min/IP vs campus NAT (`rateLimit.ts:143-144`); `TRUST_PROXY_HOPS=2` when Cloudflare proxy enabled; WhatsApp free-form text vs 24h window (`whatsapp.ts:113-120`); bid panel stale team + hard-coded increment.
- Dropped/re-scoped: web forgot/reset IS wired in the login modal; `double_elim`/`elim_after_n` already hidden (`event.ts:155`); WEB-13 is a silent service catch, not an unhandled rejection; ticket brute-force impractical (2^38.5); trust-proxy spoof rejected at default hops.
- `/grill-me` still open (§5): Launch-1 scope authority, launch date, capacity target, `member` console access, email code vs link, teams in Launch 1, event completion owner/SLA, auction anti-snipe/pause rules, rank >500, points reconciliation, Strava/push/WhatsApp in-or-out, WhatsApp groups vs phone numbers.
- Local verification commands: `Backend`: `npm run build && npm run typecheck && npm test`; `web`: `npm run build && npm run lint`; `mobile`: `npx tsc --noEmit`.
```
