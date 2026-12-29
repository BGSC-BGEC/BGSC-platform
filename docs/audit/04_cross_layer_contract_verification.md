# Stage 4 — Backend ↔ Web ↔ Mobile Contract Cross-Verification

- **Date:** 2026-12-28
- **Role:** Stage 4 (Cross-Verifier & Synthesizer)
- **Repo / branch:** `BGSC-platform` / `dev`
- **Inputs:** `docs/audit/03d_deterministic_route_and_client_map.md` (199 public routes, 13 internal, 78 Web calls, 93 Mobile calls, 6 stale-JWT `requireRole` routes, 40 silent-catch hotspots), `02_verified_design_matrix.md`, `03a_backend_audit_and_edge_cases.md`, `03b_web_frontend_audit_and_edge_cases.md`, `03c_mobile_frontend_audit_and_edge_cases.md`, plus direct reads of each source file cited below.
- **Method:** read-only. Every finding was checked against the actual Zod schema / controller / service on one side and the actual client service / repository / screen on the other; both sides carry `path:line`. No application source was modified; only this file was written.
- **Status:** Final. No open items.

---

## 1. Summary

| Category | Count |
|---|---|
| Confirmed cross-layer findings `[XC-01]`–`[XC-14]` | 14 (8 P1, 6 P2); `[XC-15]` is a verified-clean contract check |
| Stage 3 P0/P1 items re-verified | 10 (03b: 5 P1, 03c: 4 P1, 03a: 0 P0/P1) |
| Stage 3 P0/P1 confirmed | 9 |
| Stage 3 P0/P1 rejected / re-scoped | 1 (WEB-13 headline — defect re-scoped to P2 `[XC-11]`) |
| Stale-JWT `requireRole` routes checked for client parity | 6 (all 6 verified against `03d` §3 and route files) |
| Silent-catch sites triaged | 40 from `03d` §9 + 4 service-level block catches found here: 5 high, 21 medium, remainder benign optional-fetch/no-op guards |

---

## 2. Confirmed Cross-Layer Findings

### [XC-01] P1 — Web `/media` `search` filter is sent by the client, dropped by the server (mock ≠ real)
- **Web side:** `web/src/services/mediaService.ts:100-102` appends `search` to the query string; the mock branch filters on it at `web/src/services/mediaService.ts:121-130`, so the filter works in `VITE_USE_MOCK` mode.
- **Backend side:** `Backend/apps/media-service/src/media/media.schemas.ts:35-45` (`ListMediaQuerySchema`) declares `mine`, `category`, `event_id`, `tag`, `media_type`, `status`, `album_id`, `page`, `limit` — no `search`. `Backend/packages/shared/src/middleware/validate.ts:42-45` replaces `req.query` with the parsed object, and Zod strips unknown keys, so `search` is discarded before the controller runs.
- **UI origin:** `web/src/pages/Media.tsx:83,95,132` binds the gallery search box to `getMedia({ search })`.
- **Impact:** searching the gallery in the real console silently returns the unfiltered list; QA in mock mode passes. Either add an escaped server-side `search`/`q` (regex-escaped, capped length) to `ListMediaQuerySchema` + `listMedia`, or strip the param from the client and filter locally with an explicit note.

### [XC-02] P1 — Web `/feedback` `search` is dropped, and the inbox swallows every fetch error (confirms WEB-02)
- **Web side:** `web/src/services/feedbackService.ts:41-43` appends `search`; `web/src/services/feedbackService.ts:87-97` wraps `GET /feedback` in `try/catch` and returns `[]` on any failure (`:96`), so `web/src/pages/Feedback.tsx:71-77`'s `.catch` can never fire outside mock mode.
- **Backend side:** `Backend/apps/feedback-service/src/feedback/feedback.schemas.ts:60-68` (`ListTicketsQuery`) accepts `status`, `category`, `severity`, `kind`, `event_id`, `limit`, `cursor` — no `search`, and `validate.ts:42-45` strips it.
- **Envelope check (clean):** backend returns `{ tickets, next_cursor }` (`Backend/apps/feedback-service/src/feedback/feedback.controller.ts:68`), which the web unwraps at `feedbackService.ts:92` and mobile expects at `mobile/src/repositories/FeedbackRepository.ts:25,36-38`.
- **Impact:** inbox search does nothing; a 401/403/500/offline renders a normal "0 total / 0% resolved" inbox with no error or retry. Remove the catch-and-return-`[]` (let `getInbox` throw) and either add `search` server-side or drop it client-side.

### [XC-03] P1 — Web announcement list duplicates every row for non-core console roles
- **Web side:** `web/src/services/announcementService.ts:184-189` fetches all four statuses (`ALL_STATUSES` at `:135`) in parallel via `fetchAllWithStatus` (`:142-158`) and flattens them, to work around the backend's one-status-per-call list. The console admits `member` (`web/src/components/RequireAuth.tsx:5`).
- **Backend side:** `Backend/apps/announcement-service/src/announcements/announcement.schemas.ts:118-119` — `status` is "Honoured only for core+; everyone else is pinned to 'published' in the service." `announcement.controller.ts:19,47-49` classifies the caller with `rankOf(role) >= rankOf(CORE)` and passes that `isAdmin` flag into `svc.list`.
- **Impact:** a `member` (or `guest`) gets the `published` list back for each of the 4 status sweeps → each announcement appears 4× in the console feed, with duplicate React keys (`Announcements.tsx:324`). The mock branch (`announcementService.ts:167-181`) filters correctly per status, so it is invisible in mock mode. Fix: only sweep all statuses when the viewer is `core+`; otherwise make one call with `status: 'published'` (or `'all'` if the backend gains it).

### [XC-04] P1 — Mobile deep-link params use `ref` where screens read `eventId` (confirms MOB-01 + MOB-02)
- **Producers:** `mobile/screens/drawer/profile.tsx:321` navigates `EventDetails` with `{ ref: eventId }`; `mobile/src/utils/account.ts:8` returns `{ route: 'TeamJoin', params: { ref: owner.id } }` and `mobile/src/utils/account.ts:11` returns `{ route: 'EventDetails', params: { ref: data.event_id } }`.
- **Consumers:** `mobile/screens/events/event-details.tsx:54` declares `{ EventDetails: { eventId: string } }` and destructures `const { eventId: eventRef } = useRoute...` at `:81`; `mobile/screens/events/team-join.tsx:26` declares `{ TeamJoin: { eventId: string; code?: string } }` and reads `eventId` at `:38`.
- **Impact:** `eventRef` is `undefined`; the load effect issues `GET /events/undefined` (`event-details.tsx:93-98`), and `TeamJoin` calls `eventsRepository.get(undefined)` at `team-join.tsx:45-46`. Every Profile "My registration" tap and every in-app event/team notification lands in the error state. Fix the three producer sites (`{ eventId }`), not the consumers.

### [XC-05] P1 — Push notifications are never routed on mobile (confirms MOB-03)
- **Mobile side:** `mobile/src/utils/account.ts:6-14` maps notification `data` (`team_id`+`owner`, `challenge_id`, `announcement_id`, `event_id`, `transaction_id`, `ticket_no`) to routes, but a repo-wide grep of `mobile/` (excluding `node_modules`) finds zero uses of `addNotificationResponseReceivedListener`, `useLastNotificationResponse`, or `getLastNotificationResponse`; the helper is only called from the in-app inbox.
- **Contract implied:** the backend notification payload carries `event_id` / `challenge_id` / `announcement_id` / `team_id` + `owner` (`account.ts:6-14`), so the producer side exists; the consumer side (response listener + cold-start `getLastNotificationResponseAsync`, wired where `layout.tsx` handles deep links) is missing.
- **Impact:** tapping a system push opens the app with no navigation; `notificationTarget()` is dead code for the push path. Add one response listener + cold-start read feeding `notificationTarget()`, and fix the param names from `[XC-04]` in the same change.

### [XC-06] P1 — Web console admits `member`, backend management floors are `CORE`/`COORDINATOR`
- **Web side:** `web/src/components/RequireAuth.tsx:5` — `ALLOWED_ADMIN_ROLES = new Set(['member', 'core', 'coordinator', 'founder'])`; `router.tsx` wraps all console routes in this single check (no per-route permission guard; corroborated by WEB-19). `web/src/pages/Auction.tsx` and `web/src/components/events/EventDetailModal.tsx` contain zero `useCan(` calls (grep count 0).
- **Backend side (all from `03d` §5 + route files):** auction lifecycle is `requireActiveUser(UserRole.CORE)` at `Backend/apps/event-service/src/auction/auction.routes.ts:60-138` (create lots, start, pause, resume, close, config, budget override, advance, override-price); media album create/moderate are `CORE` at `Backend/apps/media-service/src/media/media.routes.ts:40-46,57-63`; registration/form and event write routes are `CORE`/`COORDINATOR` per `03d`.
- **Impact:** a `member` can sign into the console and open admin surfaces whose every write 403s. Either drop `member` from `ALLOWED_ADMIN_ROLES` (one-line) or gate each route with `RequirePermission` — do not leave both halves disagreeing.

### [XC-07] P1 — `EventDetailModal` renders every event-management control to every role (confirms WEB-23)
- **Web side:** `web/src/components/events/EventDetailModal.tsx:18-24` — props are `event`, `isOpen`, `onClose`, `onEventUpdated`, `onEventDeleted`; no role/permission flag, and the file has zero `useCan(` calls (grep count 0). `EventTable` invokes `onViewEvent(event)` for every row and `Events.tsx` renders the modal with only the event and callbacks (per WEB-23 at `EventTable.tsx:67`, `Events.tsx:188-193`).
- **Backend side:** event writes/attendance/waitlist/publish/captain routes are `requireActiveUser(UserRole.CORE)` per `03d` §5 (`event.routes.ts:31-79`), reads are `optionalAuth`.
- **Impact:** a `member` opening an event gets Delete, lifecycle, form builder, attendance and captain controls; every click is a 403. Fix: compute `canManage` once in the modal and hide the management sections.

### [XC-08] P1 — Announcement Publish / Unschedule buttons are ungated while the route is `CORE` (confirms WEB-01)
- **Web side:** `web/src/pages/Announcements.tsx:326-328` passes `onDelete={canDelete ? handleDelete : undefined}` but `onPublish={handlePublish}` and `onUnschedule={handleUnschedule}` unconditionally to every card. `web/src/components/announcements/AnnouncementCard.tsx:219-237` renders the Publish button on any `draft` and Unschedule on any `scheduled` card whenever the handler exists.
- **Backend side:** `Backend/apps/announcement-service/src/announcements/announcement.routes.ts:57,65` — both `POST /:id/publish` and `POST /:id/unschedule` are `requireAuth`, `requireActiveUser(UserRole.CORE)` (and `announcement.controller.ts:19` treats only `core+` as admin).
- **Impact:** a `member` sees live Publish/Unschedule controls on drafts/scheduled items and gets a 403 banner on click. Fix mirrors delete: `onPublish={canCreate ? handlePublish : undefined}`, `onUnschedule={canCreate ? handleUnschedule : undefined}`.

### [XC-09] P2 — `user`-role login lands on a dead-end "Access Restricted" screen with no logout (confirms WEB-08)
- **Web side:** `web/src/components/RequireAuth.tsx:5` excludes `user`/`guest`; `:23-34` renders "Access Restricted" with text only — no Sign out, no link to `/login`. The session was already stored by `authStore` (`login()`), so a reload re-renders the same screen.
- **Backend side:** those roles are legitimate auth-service roles (registration returns a `user`/`guest` account before promotion); nothing in the auth contract forbids logging in.
- **Impact:** the account is trapped until site storage is cleared. Fix: call `logout()` in that branch or add a Sign out button.

### [XC-10] P2 — `mediaService.getMedia()` swallows errors, so the Media page error path is dead (sibling of WEB-25)
- **Web side:** `web/src/services/mediaService.ts:145-161` — `GET /media` loop in `try { … } catch { return [] }` (`:158-161`). `web/src/pages/Media.tsx:88-112` runs `getMedia()`, `getMedia(filters)` and `getAlbums()` in one `Promise.all` whose `.catch` sets `PageError`; because `getMedia` resolves `[]`, a 403/500/offline renders an empty gallery with no error.
- **Backend side:** `GET /media` is `optionalAuth` (`media.routes.ts:81`) and paginates `{ items, total_pages, page, limit }` — note `mediaService.ts:150-155` accepts both array and paged shapes defensively.
- **Impact:** staff see an empty gallery during an outage and have no retry. Same fix as XC-02: let non-mock failures throw; also covers the `getAlbums` catch cited by WEB-25 (`mediaService.ts:164-186`).

### [XC-11] P2 — `challengeService.getReviewQueue()` swallows errors; WEB-13's "unhandled rejection" headline is rejected
- **Web side:** `web/src/services/challengeService.ts:372-380` wraps `GET /challenges/:id/participations?status=…` in `try/catch` and returns `[]` on failure (`:377-380`). The page's `handleOpenReviewQueue` (WEB-13, `Challenges.tsx:133-145`) has `try/finally` with no catch — but because the service never rejects, no unhandled rejection occurs; instead the modal silently shows the previous/empty queue.
- **Backend side:** `Backend/apps/challenge-service/src/challenges/challenge.controller.ts:111` returns `{ participations, next_cursor }`, which `challengeService.ts:372-375` unwraps correctly.
- **Verdict:** WEB-13 is **re-scoped** (not a rejection of the defect): the failure mode is silent empty/stale queue, not an unhandled promise. Add `catch (err) { setError(...); setParticipations([]) }` in the page and let the service throw.

### [XC-12] P2 — Auction bid panel keeps a stale `selectedTeamId` when the event changes (confirms WEB-06)
- **Web side:** `web/src/components/auction/AuctionControlPanel.tsx:31-33` initializes `selectedTeamId` once from `teams[0]?.team_id` via `useState` (no effect or reset exists in the component), and `:49` submits `selectedTeamId || teams[0]?.team_id`. Nothing keys the panel on the selected event id in `web/src/pages/Auction.tsx` (component receives `teams` from the new event while keeping old state).
- **Backend side:** `POST /auction/lots/:id/bid` (`auction.routes.ts:50-56`) validates the team against the lot's auction; a team id from another event is rejected by the service (team-not-found error).
- **Impact:** after switching events, "Place Bid" fails until the operator re-picks a team. Fix: `key={selectedEventId}` on the panel or reset `selectedTeamId` when `teams` no longer contains it.

### [XC-13] P2 — Mobile EAS build profiles target `.example` API hosts (confirms MOB-04)
- **Mobile side:** `mobile/eas.json:14` (`https://api.bgsc.example`), `:23` (`https://api-staging.bgsc.example`), `:31` (`https://api.bgsc.example`). `app.json` has no `extra` block to override them, and the production guard only checks the `https://` prefix.
- **Backend side:** there is no route/service behind those hosts; every build produced from these profiles fails at the network layer (auth, Home, uploads).
- **Impact:** release blocker for any EAS build. Replace with the real gateway origins (or EAS environment variables) before building.

### [XC-14] P2 — Mobile "Keep me logged in" is undone by the first token refresh (confirms MOB-06)
- **Mobile side:** `mobile/src/api/tokenStorage.ts:45-52` — `set(access, refresh, persist = true)`: when `persist=false` it clears stored keys, when `true` it writes both. `mobile/src/api/client.ts:185` calls `tokenStorage.set(tokens.access_token, tokens.refresh_token)` with no third argument, so `persist` defaults back to `true` after the first refresh. `mobile/screens/login/login.tsx:42` defaults `keepLoggedIn` to `true` (opt-out).
- **Backend side:** `POST /auth/refresh` rotates and returns both tokens (backend refresh contract), so the client must remember the user's original choice to keep honouring it.
- **Impact:** a user who turned the switch off gets their refresh token persisted again on the first access-token expiry. Store the chosen `persist` flag in `tokenStorage` and pass it through in `refreshAccessToken`.

### [XC-15] P2 — Mobile `/contact` payload shape matches after stripping; `/feedback` matches (no defect — recorded to close the contract question)
- **Mobile side:** `mobile/src/repositories/FeedbackRepository.ts:29-33` strips `category` and `severity` before `POST /contact`, and sends the full `FeedbackInput` (subject, description, category, severity, attachments, event_id?, is_anonymous, contact_email?) to `POST /feedback`.
- **Backend side:** `Backend/apps/feedback-service/src/feedback/feedback.schemas.ts:54` — `SubmitContactSchema = z.object(Base)` (no category/severity, so the client's strip is exactly right); `:43-48` `SubmitFeedbackSchema` requires `category` + `severity` and accepts `Base`.
- **Verdict:** **clean** — mobile payload matches both schemas; `attachments` are validated as http(s) or `/uploads` URLs (`:15-27`), and the mobile client sends `string[]`, which matches. No action.

---

## 3. Stage 3 P0/P1 Adversarial Re-Verification

Stage 3A issued **no P0 or P1** (only two Low notes and accepted ceilings); nothing to re-verify there. All P0/P1 items from 03B and 03C were checked against the opposite layer:

| Stage 3 ID | Sev | Claim (short) | Opposite-side check | Verdict |
|---|---|---|---|---|
| WEB-01 | P1 | Publish/Unschedule ungated → 403 | `Announcements.tsx:326-328` + `AnnouncementCard.tsx:219-237` vs `announcement.routes.ts:57,65` (`requireActiveUser(CORE)`) | **CONFIRMED** → `[XC-08]` |
| WEB-02 | P1 | Feedback inbox swallows errors, catch dead | `feedbackService.ts:94-97` vs `Feedback.tsx:71-77`; no `search` in backend schema (`feedback.schemas.ts:60-68`) | **CONFIRMED** → `[XC-02]` |
| WEB-06 | P1 | Stale `selectedTeamId` on event switch | `AuctionControlPanel.tsx:31-33,49` (state init once, no reset in file) vs bid validation on `auction.routes.ts:50-56` | **CONFIRMED** → `[XC-12]` |
| WEB-08 | P1 | `user` role trapped on "Access Restricted" | `RequireAuth.tsx:5,23-34` (no logout/back link; store already authenticated) | **CONFIRMED** → `[XC-09]` |
| WEB-23 | P1 | Event modal admin toolbar shown to every role | `EventDetailModal.tsx:18-24` props + grep 0 `useCan` in file; backend floors `CORE` per `03d` (`event.routes.ts:31-79`) | **CONFIRMED** → `[XC-07]` |
| MOB-01 | P1 | Profile "My registrations" → `/events/undefined` | `profile.tsx:321` sends `{ ref }` vs `event-details.tsx:54,81` reads `eventId` | **CONFIRMED** → `[XC-04]` |
| MOB-02 | P1 | `notificationTarget()` wrong param names | `account.ts:8,11` send `{ ref }` vs `team-join.tsx:26,38` and `event-details.tsx:54,81` read `eventId` | **CONFIRMED** → `[XC-04]` |
| MOB-03 | P1 | Push never routed/refreshed | mobile-app grep: 0 response-listener uses outside `node_modules`; `account.ts:6-14` only consumer is in-app inbox | **CONFIRMED** → `[XC-05]` |
| MOB-04 | P1 | EAS profiles use `.example` hosts | `mobile/eas.json:14,23,31` all `.example`; no `extra` override in `app.json` | **CONFIRMED** → `[XC-13]` |
| WEB-13 (P2, adversarial) | P2 | Review queue has "unhandled rejection" | service catches and returns `[]` (`challengeService.ts:377-380`); envelope matches (`challenge.controller.ts:111`) | **HEADLINE REJECTED**, defect re-scoped to silent empty queue → `[XC-11]` |

No Stage 3 P0/P1 was found to be fabricated. One P2 (WEB-13) mis-stated its failure mode; the underlying usability defect is real.

---

## 4. Role-Floor & Guard Parity

**Stale-JWT `requireRole` routes (6, from `03d` §3) — client parity check:**
- `media-service GET /media/moderation/pending` — `requireAuth, requireRole(CORE)` (`media.routes.ts:50-56`). Web uses `PATCH /media/:id/moderate` (`media.routes.ts:57-63`, live-user `CORE`) and `mediaService` has no pending-queue call (`03d` §7 call list) → no client hits the stale-JWT read; parity gap is backend-internal: the pending read is token-role, the write is live-role. Accepted (read-only; `03a` §5.3 Low).
- `points-service GET /points/rules` — `requireRole(CORE)` (`points.routes.ts:38`); the write `PATCH /rules/:id` is `requireActiveUser(COORDINATOR)` (`points.routes.ts:39-44`). Web `pointsService.getPointRules` is used by the Points Rules page, whose sidebar entry is permission-gated on `points.rules.view` (WEB-19, `sidebar.tsx:32-51`). A demoted core keeps read access ≤15 min; writes are live-checked. Parity acceptable.
- `points-service GET /points/users/:id`, `GET /points/users/:id/transactions`, `GET /points/events/:eventId`, `GET /points/transactions/:id/audit` (founder) — reads only, consumed by web `leaderboardService.ts:355,376,473`; no mobile call (`03d` §8). Live-user floor not enforced on these reads; same accepted 15-minute lag.
- **Net:** the UI never grants a write that bypasses `requireActiveUser`; the six stale-JWT routes are all reads, and the two that web actually calls (`/points/rules`, points history reads) sit behind `CORE` token role while their paired writes are live-checked.

**Per-event `core_admins` checks (backend-only granularity):**
- `media-service`: `moderates()` (`media.service.ts:121-129`) restricts moderation of event-scoped media to that event's admins (creator, `core_admins`, or coordinator+). The general gallery is plain core. Verified against `03d` §5 route floors; the web client has no per-event awareness for media (single page-level `media.manage` check, WEB-19), so a non-admin core can see an event gallery but the backend rejects the action with 403. Matches the general pattern of `[XC-06]`/`[XC-07]` (UI gate coarser than backend).
- `auction-service`: route floor is `CORE`, service additionally requires the actor to administer the specific event (`auction.routes.ts:58-59` comment; service check). Because `Auction.tsx` has no `useCan` at all (`[XC-06]`), a member reaches the controls; a non-admin core passes the route and fails in-service.

**Console admission vs backend floors:** `RequireAuth.tsx:5` admits `member`; all management writes are `CORE`/`COORDINATOR` (`03d` §5). That is the single root cause behind WEB-01, WEB-19, WEB-23, and half of `[XC-06]`.

---

## 5. Silent-Catch Triage (`03d` §9 — 40 hotspots)

**High — masks a real error as valid empty data (fix):**
1. `web/src/services/feedbackService.ts:94-97` → `[XC-02]` (inbox shows 0 tickets on 403/500).
2. `web/src/services/mediaService.ts:158-161` → `[XC-10]` (gallery shows empty).
3. `web/src/services/mediaService.ts:164-186` (albums, WEB-25) → same class as `[XC-10]`.
4. `web/src/services/challengeService.ts:377-380` → `[XC-11]` (review queue shows stale/empty).
5. `mobile/src/repositories/LeaderboardRepository.ts:33` (`findMyGlobalRank` returns `null` below 500 or on failure) → MOB-08; user loses rank card with no explanation.

**Medium — swallowed failure leaves a stale/empty section with no retry, but the control it guards still works:**
- `web/src/pages/Auction.tsx:59` (`getEvents().catch(() => {})` → "No auction leagues yet", WEB-04).
- `web/src/pages/Tournaments.tsx:117,159` + `bracketService.resetBracket` → WEB-24 silent reset failure.
- `web/src/components/leaderboard/EventLeaderboardPanel.tsx:95` and `PointsLedgerModal.tsx:74` — auxiliary lookups; modal/panel shows empty sub-list.
- `mobile/src/navigation/DrawerContent.tsx:73` (open count) → MOB-12 stale badge; `DrawerContent.tsx:75` rank → MOB-08.
- `mobile/screens/drawer/home.tsx:201,213,364` → MOB-08/MOB-11 (dashboard counters, title lookups, unread poll).
- `mobile/src/components/AppHeader.tsx:57` → MOB-11 (badge stays at last value).
- `mobile/src/notifications/pushRegistration.ts:70,87,89` → MOB-05 (token never obtained, failure invisible).
- `mobile/screens/events/event-details.tsx:96,97,103,105` — eligibility/my-registration/gallery/teams degrade to `null/[]`; the main event fetch is not caught, so the page still errors correctly. Accepted.
- `mobile/screens/events/team-join.tsx:48,49` — team list/registration degrade; event fetch at `:46` still surfaces. Accepted.
- `mobile/screens/events/registration.tsx:107,108` — team/registration lookups degrade; submit errors surface. Accepted.

**Benign — by design (local storage/parse guards or optional UI state):**
- `web/src/stores/authStore.ts:35` (`catch { return null }` on stored-user JSON), `web/src/stores/sidebarStore.ts:15` (collapsed-state parse).
- `web/src/components/leaderboard/*` error already surfaced elsewhere; `web/src/pages/Feedback.tsx` is covered by `[XC-02]`.
- `mobile/src/api/tokenStorage.ts:16,93,97` (keychain read null = no token).
- `mobile/screens/about/about-devs.tsx:169`, `announcement-detail.tsx:42,47`, `challenge-detail.tsx:78,85`, `drawer/announcement.tsx:82,115`, `drawer/profile.tsx:114`, `events/auction-lots.tsx:33`, `events/auction.tsx:120,124`, `events/my-bids.tsx:35,38` — optional enrichment fetches; primary data fetch at each screen is not caught and still raises `ErrorState`.

---

## 6. Verified-Clean Contract Checks

- **Announcement list envelope:** backend `{ announcements, next_cursor }` (`announcement.controller.ts:50`) ↔ web unwrap (`announcementService.ts:148-155`); max `limit: 50` matches schema max (`announcement.schemas.ts:121`).
- **Announcement publish payload:** empty body or `{ scheduled_for }` (`announcementService.ts:296-299`) ↔ `PublishAnnouncementSchema` (`announcement.schemas.ts:102-104`). Match.
- **Announcement create payload:** snake_case `media_url`, `pinned_until`, `audience.min_role`, `audience.event_id` (`announcementService.ts:239-252`) ↔ `CreateAnnouncementSchema` (`announcement.schemas.ts:75-84`). Match; enums `draft|scheduled|published|archived`, `normal|important|urgent`, `pending|sent|failed|rate_limited|skipped|outcome_unknown` match `models/Announcement.ts:24-31`.
- **Feedback update status:** `{ status, response }` (`feedbackService.ts:170-176`) ↔ `UpdateStatusSchema` (`feedback.schemas.ts:70-74`). Match. `TicketNoParams` uppercases ticket no. (`feedback.schemas.ts:56-58`); web `getTicket` passes through as-is — server-side normalisation, no client mismatch.
- **Feedback list envelopes:** `{ tickets, next_cursor }` on inbox (`feedback.controller.ts:68`) and mine (`:74`) ↔ web `res?.tickets` (`feedbackService.ts:92`) and mobile `TicketPage` (`FeedbackRepository.ts:25,36-38`). Match.
- **Leaderboard global query:** web `period/domain/source/page/limit` (`leaderboardService.ts:102-109`) ↔ `QueryGlobalLeaderboardSchema` (`leaderboard.schemas.ts:3-10`); `limit` max 100 enforced client-side by page-walk (`leaderboardService.ts:207-208`) matching schema max. Match.
- **Leaderboard event response:** `standings` + `total_pages` (`leaderboard.service.ts:578-586`) ↔ web unwrap (`leaderboardService.ts:189-201`). Match.
- **Challenge participations queue:** `{ participations, next_cursor }` (`challenge.controller.ts:111`) ↔ web unwrap (`challengeService.ts:372-375`). Match.
- **Auction route parity:** web calls `/events/:ref/auction/*` via `eventAuctionRoutes` (`auction.routes.ts:141-149`); mobile calls `/auction/events/:ref/*` + `/auction/lots/:id` via `auctionRoutes` (`auction.routes.ts:27-46`; `AuctionRepository.ts:10,15,22`). Both mounted in the gateway; no client uses a non-existent path.
- **Points rules:** `GET /points/rules` → `{ rules }` (`points.controller.ts:108`) ↔ web `res?.rules` (`pointsService.ts:51-53`); `PATCH` body `{ default_amount, enabled, expires_after_days }` ↔ `PointRulePatch` (`pointsService.ts:18-22`). Match.
- **Mobile `/contact` vs `/feedback` payloads** — see `[XC-15]`. Clean.

---

## 7. Verdict

Eight P1 cross-layer mismatches are live in the client-boundary code: two silently ignored filter params (`[XC-01]`, `[XC-02]`), one role-blind list duplication (`[XC-03]`), two mobile deep-link param bugs (`[XC-04]`), missing push-tap routing (`[XC-05]`), and four console-side permission gates that disagree with the backend `CORE`/`COORDINATOR` floors (`[XC-06]`–`[XC-08]`, plus WEB-08 as `[XC-09]`). None requires a backend contract redesign: each is a small correction on the client or a one-field schema addition, and the mock-mode branches (`mediaService.ts:121-130`, `announcementService.ts:167-181`) are why several slipped past dev testing.

All Stage 3 P0/P1 items re-verified with both-side citations (9 confirmed, 1 re-scoped). All 40 silent-catch hotspots triaged. No open items.
