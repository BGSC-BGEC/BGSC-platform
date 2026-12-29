# Stage 3B — Web Frontend Audit & Edge-Case Hunt

Scope: `web/src/` (React/Vite admin console). Read-only audit; no source changes.
All findings below were verified directly against the listed `path:line`. Items that could not be
confirmed against code were dropped.

Severity: **P0** = broken/unsafe for a shipped flow, **P1** = wrong role sees failing action or data
loss / false state, **P2** = edge-case bug / misleading UX / race, **P3** = polish.

---

## Verified Findings

### [WEB-01] P1 [WEB] Member can see Publish / Unschedule buttons for draft & scheduled announcements → 403
- **Location:** `web/src/pages/Announcements.tsx:327-328`; `web/src/components/announcements/AnnouncementCard.tsx:219-237`
- **Issue:** `onPublish={handlePublish}` and `onUnschedule={handleUnschedule}` are passed to every
  `AnnouncementCard` unconditionally. Only `onDelete` is gated (`canDelete ? handleDelete : undefined`,
  line 326). `announcements.create` has floor `core` (`services/permissions.ts:22,40`), yet a `member`
  opening `/announcements` gets a live "Publish" button on every draft and an "Unschedule" button on
  every scheduled announcement.
- **Impact:** Clicking Publish/Unschedule as `member` fires `POST/PATCH /announcements` → 403; the
  page shows `Publish failed: …` inside the action banner.
- **Minimal fix:** Gate both handlers like delete:
  `onPublish={canCreate ? handlePublish : undefined}`
  `onUnschedule={canCreate ? handleUnschedule : undefined}` (and add `canPublish` prop naming).

### [WEB-02] P1 [WEB] `Feedback` page's success path relies on a service that swallows every fetch error
- **Location:** `web/src/services/feedbackService.ts:87-97`; `web/src/pages/Feedback.tsx:52-77`
- **Issue:** `getInbox()` catches all errors and returns `[]` when not in mock mode
  (`return isMock ? applyMockFilters() : []`, line 96). `Feedback.tsx` wraps both calls in
  `Promise.all` and expects `.catch` to set the error banner — which can never fire because the
  service resolves `[]`. A 403/500/network failure renders a normal, empty inbox ("0 total",
  "0% resolved") with no error.
- **Impact:** Staff believe the inbox is empty while the API is down or unauthorized; no retry
  prompt is shown.
- **Minimal fix:** Remove the catch-and-return-`[]` in `getInbox` (let it throw), or
  rethrow when `!isMock`; `Feedback.tsx` already has `.catch` and `PageError`.

### [WEB-03] P2 [WEB] "Reset Demo" controls are rendered in production and do nothing outside mock mode
- **Location:** `web/src/pages/Feedback.tsx:183-186,233-241`; `web/src/pages/Auction.tsx:283-295,399-407`; `web/src/services/feedbackService.ts:266-269`; `web/src/services/auctionService.ts` (`resetMockAuction`)
- **Issue:** Both pages render an always-visible "Reset Demo"/"Reset Demo State" button for every
  console user. `feedbackService.resetMockTickets()` only mutates the in-memory `mockTickets`
  array; with `VITE_USE_MOCK` unset it does nothing, then `handleRefresh()` re-fetches the real
  inbox. `Auction.handleResetDemo` calls `auctionService.resetMockAuction()` unconditionally then
  refreshes. There is no `isMock` guard in the UI or the handler.
- **Impact:** Production users see dead buttons that silently reload the page; demo affordances
  leak into the shipped console.
- **Minimal fix:** Wrap buttons/handlers in `import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true'`
  (same guard as `authStore.ts:7`) or delete them.

### [WEB-04] P2 [WEB] `Auction` event-list fetch swallows failures and lies "No auction leagues yet"
- **Location:** `web/src/pages/Auction.tsx:47-60` (`.catch(() => {})` at line 59)
- **Issue:** `eventService.getEvents().catch(() => {})` discards 401/403/500/network errors. When
  `events` stays `[]`, line 414 renders "No auction leagues yet — Create one on the Events page."
- **Impact:** A member (or a founder with a failing API) is told no auction leagues exist instead of
  seeing the real error; the page offers no retry.
- **Minimal fix:** Set `error` in the catch (and only show the empty state when
  `!error && !isLoading && events.length === 0`).

### [WEB-05] P2 [WEB] Auction quick-bid increment ignores configured `min_bid_increment`
- **Location:** `web/src/components/auction/AuctionControlPanel.tsx:34,39-43,179`; `web/src/pages/Auction.tsx:78` (config loaded but never passed down)
- **Issue:** The bid panel hardcodes increment pills `[1000, 2500, 5000]` and initial
  `increment = 1000`. The event's configured `min_bid_increment` (loaded into `minBidIncrement` at
  `Auction.tsx:78`, editable in the config modal lines 505-516) is never passed to the panel. Any
  league configured with `min_bid_increment > 1000` rejects every quick bid; leagues with a lower
  minimum still jump by 1000.
- **Impact:** "Place Bid of X pts" produces `bid_below_minimum` / 409 errors from the server with
  no client-side warning, and bidding cannot be done at the configured increment.
- **Minimal fix:** Pass `minIncrement={minBidIncrement}` into `AuctionControlPanel`, use
  `Math.max(increment, minIncrement)` for `nextBidAmount`, or compute pills from `minIncrement`.

### [WEB-06] P1 [WEB] Selected franchise team goes stale when switching auction events
- **Location:** `web/src/components/auction/AuctionControlPanel.tsx:31-33,49,159-170`; `web/src/pages/Auction.tsx:339-350,443-453`
- **Issue:** `selectedTeamId` is initialized once from the first render's `teams[0]`. When the user
  changes the event dropdown (`selectedEventId`), `auctionState.teams` changes but the panel is not
  remounted/keyed, so `selectedTeamId` still holds a team id from the previous event. The `<select>`
  `value={selectedTeamId || teams[0]?.team_id}` then points at a non-existent option (renders
  blank), and `handleQuickBid` submits `teamToBid = selectedTeamId` for a team not in the new
  auction.
- **Impact:** Bid fails with a team-not-found error from the server until the operator manually
  re-picks a team in the dropdown.
- **Minimal fix:** Key the panel `<AuctionControlPanel key={selectedEventId} …>` or reset
  `selectedTeamId` in an effect when `teams` changes and the id is no longer present.

### [WEB-07] P2 [WEB] Auction countdown is client-only, drifts, and never re-syncs
- **Location:** `web/src/pages/Auction.tsx:126-136` (interval), `:448` (`timerRunning`), `:225,247` (resets)
- **Issue:** `timerSeconds` is seeded from `seconds_remaining` at load/refresh/bid/advance, then
  decremented locally with `setInterval(…, 1000)` while `status === 'live'`. No
  `document.visibilityState`/focus handling, no resync against `timer_ends_at` (which
  `auctionService.ts:52` exposes). Backgrounded tabs throttle intervals; any network latency
  between refresh and render adds drift.
- **Impact:** `timerRunning` (`status === 'live' && timerSeconds > 0`) disagreees with the server:
  the Hammer button stays disabled after the server has already settled, or the countdown shows
  time left after the server ended the lot.
- **Minimal fix:** Compute remaining from `timer_ends_at`/`Date.now()` each tick, and on
  `visibilitychange` → visible call `handleRefresh()`.

### [WEB-08] P1 [WEB] `user` role authenticates, then hits a dead-end "Access Restricted" screen with no logout
- **Location:** `web/src/components/RequireAuth.tsx:23-34`; `web/src/pages/Login.tsx:30-48`; `web/src/stores/authStore.ts:43-65`
- **Issue:** `ALLOWED_ADMIN_ROLES` (`RequireAuth.tsx:5`) excludes `user`. A valid `user`-role login
  succeeds — `login()` stores tokens and user in session, navigates to `/dashboard` (`Login.tsx:39`)
  — then `RequireAuth` renders "Access Restricted" (lines 23-34). That screen has no logout button,
  no link back to `/login`, and the store is still `authenticated`.
- **Impact:** The user is trapped; the only escape is clearing site storage. Reloading keeps them
  stuck.
- **Minimal fix:** Call `logout()` when `!ALLOWED_ADMIN_ROLES.has(user.role)` (or add a Sign out
  button) before/inside that branch, or reject the role inside `applySession`.

### [WEB-09] P2 [WEB] Cross-tab logout sync is broken when "Remember me" is off
- **Location:** `web/src/services/sessionStore.ts:22-39`; `web/src/stores/authStore.ts:147-169`
- **Issue:** `clearSession()` removes keys from both `localStorage` and `sessionStorage`.
  `storage` events fire in other tabs only for `localStorage` mutations; `sessionStorage` is
  per-tab. With `auth_remember='0'`, tokens/user live in `sessionStorage` only, so a logout in tab
  A never notifies tab B. Tab B stays authenticated until its next 401.
- **Impact:** A shared machine user who logs out in one tab still has an active-looking console
  in another tab (until a request 401s; then `clearSessionAndNotify` logs it out).
- **Minimal fix:** Broadcast logout explicitly over `BroadcastChannel('bgsc-auth')` (also covers
  sessionStorage tabs) and listen in `authStore`.

### [WEB-10] P2 [WEB] `AuthCallback` drops Google `error` context on redirect and allows `state` back into `/auth/`
- **Location:** `web/src/pages/AuthCallback.tsx:22-45`
- **Issue:** On success, `state` is used as a redirect target (`isSafePath(state) ? state : '/dashboard'`).
  On failure (`params.get('error')`) the callback ignores any `state` and always goes to `/login`,
  losing the deep link. `isSafePath` only rejects protocol-relative paths (`//`, `/\`), so a
  `state` equal to `/auth/callback` (or `/auth/...`) passes and bounces the user back through the
  callback route.
- **Impact:** Failed OAuth loses the user's original page; self-referential `state` can loop
  back into `/auth/callback`.
- **Minimal fix:** Reject `state` paths starting with `/auth/` in `isSafePath` and persist the
  sanitized `state` across the failure redirect (e.g. via sessionStorage read on `/login`).

### [WEB-11] P2 [WEB] `HallOfFame` delete has no confirmation and no in-flight guard
- **Location:** `web/src/pages/HallOfFame.tsx:88-95,240-249`
- **Issue:** The trash icon calls `handleDelete(entry.id)` immediately — compare to
  `Announcements.handleDelete` (`Announcements.tsx:96`) which uses `window.confirm`. There is no
  disabled/busy state on the button, so a double-click issues two DELETEs.
- **Impact:** An accidental single click permanently deletes an honoree entry; a double-click can
  show a 404 error on the second call.
- **Minimal fix:** `if (!window.confirm('Delete this Hall of Fame entry?')) return` and track a
  pending id to disable the button.

### [WEB-12] P2 [WEB] `HallOfFame` search fires a request per keystroke with no cancellation
- **Location:** `web/src/pages/HallOfFame.tsx:31-49,126-133`
- **Issue:** `loadEntries` depends on `searchTerm`/`categoryFilter` and runs in `useEffect`;
  every keystroke triggers a `hallOfFameService.getEntries` fetch. There is no `ignore`/abort
  guard (unlike `Announcements.tsx:37-70`), so a slow earlier response can overwrite the latest
  results.
- **Impact:** Out-of-order responses flicker stale results; typing is sluggish over campus
  Wi-Fi.
- **Minimal fix:** Add a `let ignore = false` cleanup in the effect, and debounce `searchTerm`
  (e.g. 250 ms) before setting the query state.

### [WEB-13] P2 [WEB] `Challenges` review queue hides fetch failures and leaves the modal blank
- **Location:** `web/src/pages/Challenges.tsx:133-145`
- **Issue:** `handleOpenReviewQueue` wraps `getReviewQueue` in `try { … } finally { setIsLoadingQueue(false) }`
  with **no catch**. A rejected promise is unhandled, `participations` stays at its previous value
  (possibly another challenge's queue), and no error is surfaced.
- **Impact:** Opening the review queue after a 403/500/offline shows either the wrong challenge's
  participations or an empty list with no explanation and an unhandled rejection in the console.
- **Minimal fix:** Add `catch (err) { setError(...); setParticipations([]) }` and clear the queue
  when the modal closes.

### [WEB-14] P2 [WEB] `Challenges` delete has no confirmation
- **Location:** `web/src/pages/Challenges.tsx:123-131` (called from the actions column, lines ~261+)
- **Issue:** Single click on the delete control permanently deletes a challenge. No
  `window.confirm`, no disabled state while the request is in flight.
- **Impact:** Accidental deletion of a live challenge and its submissions.
- **Minimal fix:** Confirm before calling `challengeService.deleteChallenge`.

### [WEB-15] P2 [WEB] `Users` list assumes `name` is always present
- **Location:** `web/src/pages/Users.tsx:69-73`
- **Issue:** Search filters call `user.name.toLowerCase()`, `user.email.toLowerCase()`,
  `user.username.toLowerCase()`. If any of these is null/undefined in an API row (e.g. a Google
  user created without a local username, or a deleted account), the filter throws and the page
  blanks (error boundary).
- **Impact:** One malformed row makes the whole Users page crash for coordinator+.
- **Minimal fix:** `(user.name ?? '').toLowerCase()` (and the same for email/username).

### [WEB-16] P2 [WEB] `Announcements` event-title lookup has no catch → unhandled rejection
- **Location:** `web/src/pages/Announcements.tsx:57-65`
- **Issue:** `eventService.getEvents().then(...)` has no `.catch`. If the events endpoint fails
  (500/403/network), the rejection is unhandled and the promise never resolves.
- **Impact:** Console error noise; with strict React setups can trigger error overlays in dev.
  No user-visible message is shown (title silently falls back to the id at `AnnouncementCard.tsx:157`).
- **Minimal fix:** Append `.catch(() => {})` with a comment that event titles are best-effort.

### [WEB-17] P2 [WEB] `Feedback` fires two inbox requests per keystroke and never shows a loading state on refetch
- **Location:** `web/src/pages/Feedback.tsx:42,45-82,52-61`
- **Issue:** `searchTerm` is a raw controlled input bound directly into the effect dependency list;
  every keystroke triggers `Promise.all([getInbox(), getInbox(filters)])` — two network requests
  per character, with no debounce. `isLoading` is only set on mount; after mount, the table keeps
  showing old rows while the new request is in flight (no spinner/disabled state).
- **Impact:** ~2×N requests for an N-character search; stale filtered results briefly displayed.
- **Minimal fix:** Split the "all tickets" fetch (mount only) from the filtered fetch, debounce
  `searchTerm` ~300 ms, and set a `isRefreshing`/`isLoading` state during filter fetches.

### [WEB-18] P3 [WEB] Auction lot timer renders `00:75s` for timers over 59 seconds
- **Location:** `web/src/components/auction/CurrentLotCard.tsx:38,75`; config input has no max: `web/src/pages/Auction.tsx:521-527`
- **Issue:** `String(Math.max(0, timerSeconds)).padStart(2, '0')` formats any value > 59 into the
  seconds slot (`00:120s`) and prefixes a hard-coded `00:` minute prefix.
- **Impact:** If a director sets a bid timer above 59s (the `min={5}` input has no `max`), the
  clock reads nonsense.
- **Minimal fix:** `const mm = String(Math.floor(s / 60)).padStart(2,'0'); const ss = String(s % 60).padStart(2,'0');` render `${mm}:${ss}`, and add `max={600}` on the input.

### [WEB-19] P2 [WEB] No per-route permission guard; navigation exposes pages a member cannot use
- **Location:** `web/src/app/router.tsx:43-62`; `web/src/components/layout/sidebar.tsx:32-51`; `web/src/pages/Auction.tsx` (no `useCan`/role usage anywhere in the file); `web/src/components/layout/header.tsx:47-54`
- **Issue:** The router has a single `RequireAuth` wrapper requiring `member+`; there are no
  per-route role guards. The sidebar only attaches a `permission` to three entries — Users
  (`users.view`), Points Rules (`points.rules.view`) and Feedback (`feedback.view`) — and renders
  every other item (`/auction`, `/media`, `/tournaments`, `/leaderboard`, `/events`,
  `/hall-of-fame`, `/challenges`) to every role (`sidebar.tsx:51`). The header's `QUICK_LINKS`
  additionally links `/users` for everyone regardless of `users.view`. Per-page gating is
  inconsistent: Media guards actions with `useCan('media.manage')` (`Media.tsx:46`), Tournaments
  with `brackets.manage`/`brackets.reset` (`Tournaments.tsx:23-24`), Leaderboard with
  `points.adjust` (`Leaderboard.tsx:40`) and Users blocks its content on `canViewUsers`
  (`Users.tsx:23`), but `Auction.tsx` has no page-level gate or `useCan` call at all.
- **Impact:** A plain `member` opens a fully rendered Auction console (and other admin-looking
  pages) whose write actions all fail with 403; the Users quick-link leads to a permission screen
  for members. Sidebar visibility is the only thing standing between a member and those routes.
- **Minimal fix:** Add a route-level `<RequirePermission permission="…">` around each child route
  (or a page-level gate inside `Auction.tsx` and the other admin pages), and filter `QUICK_LINKS`
  by the same `can(role, …)` check.

### [WEB-20] P3 [WEB] `apiClient` treats a 401 after a successful refresh retry as a normal API error
- **Location:** `web/src/services/apiClient.ts:136-158,160-174`
- **Issue:** On a 401, the request refreshes and retries once (`_retry: true`). If the retried
  request is still 401 (deactivated account, revoked role), `!_retry` is false so it just falls
  through to the generic error-throw path; the session is not cleared and the user stays in the
  console receiving 401 error banners on every page.
- **Impact:** A deactivated or suspended user keeps a "logged in" console full of error text
  instead of being bounced to `/login`.
- **Minimal fix:** After a retried request returns 401, call `clearSessionAndNotify()` before
  throwing (e.g. `if (response.status === 401 && _retry) clearSessionAndNotify()`).

### [WEB-21] P3 [WEB] `Login` errorMessage is initialised from `location.state` once and goes stale
- **Location:** `web/src/pages/Login.tsx:23-25`
- **Issue:** `useState(routeState?.oauthError ?? null)` only reads the initial state. Navigating
  back to `/login` from another failed OAuth attempt via the same history entry, or any router
  state update without unmount, leaves the old error string on screen.
- **Impact:** Stale "Google sign-in isn't set up…" banner remains after re-entering `/login`.
- **Minimal fix:** Sync with an effect on `routeState?.oauthError`, or key the sensitive state by
  `location.key`.

### [WEB-22] P3 [WEB] "Remember me" off does not isolate a new login from an existing localStorage session
- **Location:** `web/src/services/sessionStore.ts:17-31`
- **Issue:** `getSession()` reads `localStorage` first, then `sessionStorage` (line 23).
  `setSession()` writes to sessionStorage when `auth_remember='0'` and removes the localStorage
  copy — but only for the keys `setSession` touches. If another tab (or a previous login) had a
  `refresh_token` in localStorage that is not overwritten because the new login response omitted a
  refresh token, `getSession('refresh_token')` returns the stale localStorage token.
- **Impact:** Session confusion: the new non-remembered session can pick up an older persistent
  refresh token.
- **Minimal fix:** On login with `rememberMe === false`, call `clearSession()` first (or
  `localStorage.removeItem(key)` for all `KEYS` inside `setSession`/`setRemember`).

### [WEB-23] P1 [WEB] `EventDetailModal` renders every event-management control to every role
- **Location:** `web/src/components/events/EventDetailModal.tsx:18-24,749,792,807,932,962,1054,1063,1072,1081,1211,1218`; `web/src/pages/Events.tsx:188-193`; `web/src/components/events/EventTable.tsx:67`
- **Issue:** The modal's props interface (`EventDetailModal.tsx:18-24`) carries no role/permission
  flag, and nothing inside calls `useCan`. `EventTable` invokes `onViewEvent(event)` unconditionally
  for every row (`EventTable.tsx:67`), and `Events.tsx:188-193` renders the modal with only the
  event and callbacks. Every action is then rendered present and enabled for a plain `member`:
  Save points (`:749`), Delete event (`:792`), Update lifecycle (`:807`), Add form field (`:932`),
  Publish form (`:962`), attendance checkbox (`:1054`), Promote waitlist (`:1063`), Confirm/Reject
  registration (`:1072`,`:1081`), captain application approve/decline (`:1211`,`:1218`). The only
  thing the frontend gates is the Create Tournament button on the Events page
  (`Events.tsx:12,108`). The corresponding backend routes all require `UserRole.CORE`:
  `event.routes.ts:31` (waitlist read), `:32-38` (promote), `:40` (attendance read), `:44-51`
  (record attendance), `:61` (remove captain), `:70` (create), `:71-74` (patch), `:79` (delete),
  while event reads stay `optionalAuth` (`:19-20`).
- **Impact:** A member opening any event sees a full admin toolbar — including a destructive
  Delete and a lifecycle switcher — and every click produces a 403 error banner inside the modal.
  Misleading controls plus avoidable failing requests on the main Events screen.
- **Minimal fix:** Compute `const canManage = useCan('events.manage')` inside the modal and hide
  (or disable with a reason) the management sections when false; optionally pass a `readOnly`
  prop from `Events.tsx`.

### [WEB-24] P2 [WEB] Tournament "Reset Draw" failure is completely silent
- **Location:** `web/src/pages/Tournaments.tsx:168-181`; `web/src/services/bracketService.ts:374-388`
- **Issue:** `handleResetBracket` does `const success = await bracketService.resetBracket(...)`
  and then only `if (success) setBracket(null)`. There is no `else` branch and no `setError` on
  failure. `resetBracket` itself catches the API error, logs `console.warn`, and resolves `false`
  (`bracketService.ts:384-386`). The confirm dialog at `:169-174` is correctly gated by
  `canResetBrackets` and `window.confirm`, but a server 403/500 leaves the UI unchanged with zero
  feedback.
- **Impact:** An operator clicks Reset Draw, confirms, and nothing happens — no error, no reload —
  while the bracket may still be untouched or partially cleared server-side.
- **Minimal fix:** `if (!success) setError('Failed to reset bracket')` (or have `resetBracket`
  throw and let the page's existing `setError` catch path handle it).

### [WEB-25] P2 [WEB] Media album fetch failures are masked as an empty album list
- **Location:** `web/src/services/mediaService.ts:182-186`; `web/src/pages/Media.tsx:88-112`
- **Issue:** `getAlbums()` wraps its paginated fetch in `try { … } catch` and returns `[]` on any
  error (`mediaService.ts:182-186`), while `Media.tsx` runs `mediaService.getMedia()`,
  `mediaService.getMedia({...})` and `mediaService.getAlbums()` together in one `Promise.all` whose
  `.catch` sets the page error (`Media.tsx:109-111`). Because `getAlbums()` swallows its rejection,
  an albums-only failure (403/500/offline) resolves to an empty array and the page renders "no
  albums" with no `PageError`.
- **Impact:** Staff see an empty album list and may create duplicate albums, unaware the albums API
  failed.
- **Minimal fix:** Let `getAlbums()` throw in non-mock mode (remove the catch-and-return-`[]`),
  matching the `Feedback` fix; the page already has error state and retry.

### [WEB-26] P2 [WEB] Header notifications are hardcoded static data presented as live alerts
- **Location:** `web/src/components/layout/header.tsx:41-45,67,127,264`
- **Issue:** `NOTIFICATIONS` is a module-level constant of three literal objects
  ("New registration in Valorant Invitational", "Player lot bid updated: Kabir Sen (54,000 pts)",
  "Inclement weather notice published to feed"), seeded into component state at `:67` and rendered
  as the notification dropdown at `:264`. `unreadCount` (`:127`) is derived from the same static
  array. Nothing ever fetches or marks notifications read, and the strings are sample data
  (including a fake bid amount) shown to every logged-in role.
- **Impact:** Operators are shown fabricated, stale alerts (a non-existent bid update) and the
  unread badge never clears; the bell appears functional but is a mock.
- **Minimal fix:** Wire the dropdown to a real notifications endpoint, or hide the bell/badge until
  one exists (drop the hardcoded `NOTIFICATIONS` constant).

---

## Verified-clean checks (no defect found)

- **Auction bid gating:** `AuctionControlPanel` receives viewer info and `Auction.tsx` renders
  owner controls; `auctionService` surfaces server errors verbatim, which is what WEB-05/WEB-06
  surface as 403/409s rather than silent failures.
- **Tournaments gating:** Generate and Reset Draw buttons are gated by `useCan('brackets.manage')`
  and `useCan('brackets.reset')` (`Tournaments.tsx:23-24,270,281`), and `handleResetBracket` is
  confirm-guarded and early-returns without permission (`Tournaments.tsx:135,168-174`).
- **Media upload validation:** Client checks (`web/src/types/media.ts:97-121`) enforce the accepted
  MIME list (jpeg/png/webp/mp4/webm), reject empty files, and cap images at 10 MB and video at
  50 MB; `UploadMediaModal.tsx:109-122` runs `validateUploadFile` per file and marks invalid rows
  failed before upload; caption/tag lengths are clamped to `MEDIA_UPLOAD_LIMITS`. Backend upload
  route accepts any active user and enforces the raw body limit (`media.routes.ts:26-35`); create
  album and moderation remain CORE-only (`media.routes.ts:40-46,50-63`).
- **Leaderboard scoring gate:** `EventLeaderboardPanel` limits the score-entry block to
  `type === 'LE' && rank >= core` (`EventLeaderboardPanel.tsx:76,391`), requires the viewer to be
  the scoring context creator or a listed core admin (`:155-158`), and renders a read-only
  explanation for everyone else (`:397-403`). `PointsAdjustmentModal` renders only when
  `isOpen && canAdjust` (`PointsAdjustmentModal.tsx:341-344`) and disables submit while submitting
  or when no member is chosen.
- **Token refresh single-flight and cross-tab rotation:** `apiClient.ts:43-53` shares one
  in-flight refresh promise; `:136-157` retries with a newer token if another request/tab rotated
  it meanwhile, and only clears the session when the rejected token is still the stored one.
- **Auth callback double-fetch guard:** `AuthCallback.tsx:19-24` uses a `started` ref so React
  StrictMode's double effect does not redeem the single-use `login_code` twice, and
  the OAuth error codes are mapped to readable text (`:5-10`).

---

## Summary

| Severity | Count | Findings |
|---|---|---|
| P1 | 5 | WEB-01, 02, 06, 08, 23 |
| P2 | 17 | WEB-03, 04, 05, 07, 09, 10, 11, 12, 13, 14, 15, 16, 17, 19, 24, 25, 26 |
| P3 | 4 | WEB-18, 20, 21, 22 |

Total: 26 findings (P0: 0). Highest-value fixes by impact-to-diff ratio: WEB-23 (one
`useCan('events.manage')` check hides the whole admin toolbar), WEB-01 (two ternary props), and
WEB-02/WEB-25 (delete two catch-and-return-default blocks so the existing `.catch`/`PageError`
paths start working).

All items have been verified against the current source. No open items remain.
