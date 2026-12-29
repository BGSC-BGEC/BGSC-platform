# Stage 3C — Mobile Frontend Audit & Edge-Case Hunt

- **Scope:** `mobile/` Expo SDK 56 / RN 0.85 app (screens, navigation, store, repositories, API client, notifications, build config)
- **Baseline:** `docs/audit/02_verified_design_matrix.md` (Work Order B, Q-01…Q-73)
- **Method:** read-only inspection of current source; every claim below was re-verified with a direct read of the cited line(s). No application source was modified.
- **Maps to matrix items:** Q-06 (Google sign-in end-to-end), Q-13 (refresh & keep-signed-in), Q-34 (bracket polling load), Q-35 (rank below 500), Q-51 (push), Q-57 (push live-refresh), Q-68 (request budget)

---

## Verified Findings

### [MOB-01] P1 [MOBILE] Profile "My registrations" opens EventDetails with the wrong param name → `/events/undefined`
- **Location:** `mobile/screens/drawer/profile.tsx:321` vs `mobile/screens/events/event-details.tsx:54,81`
- **Issue:** `profile.tsx:321` navigates with `navigation.navigate('EventDetails', { ref: eventId })`, but `EventDetails` declares `type Params = { EventDetails: { eventId: string } }` (`event-details.tsx:54`) and destructures `eventId` (`:81`). Every other caller passes `eventId` (`drawer/events.tsx:113`, `drawer/home.tsx:378`, `events/auction.tsx:554`, `announcements/announcement-detail.tsx:131`); this row is the lone outlier.
- **Impact:** `eventRef` is `undefined`; the load effect calls `eventsRepository.get(undefined)` → `GET /events/undefined` → 404 error state on every "My registrations" row tap in Profile.
- **Minimal fix:** change `profile.tsx:321` to `navigation.navigate('EventDetails', { eventId })`.

### [MOB-02] P1 [MOBILE] `notificationTarget()` returns wrong param names for EventDetails and TeamJoin
- **Location:** `mobile/src/utils/account.ts:6-14` vs `mobile/screens/events/event-details.tsx:54,81` and `mobile/screens/events/team-join.tsx:26,38`
- **Issue:** `notificationTarget()` emits `{ route: 'TeamJoin', params: { ref: owner.id } }` (`account.ts:8`) and `{ route: 'EventDetails', params: { ref: data.event_id } }` (`:11`). `TeamJoin` expects `{ eventId, code? }` and reads `eventId` (`team-join.tsx:26,38`); `EventDetails` reads `eventId` (`event-details.tsx:54,81`). The other branches match (`ChallengeDetail`→`key`, `AnnouncementDetail`→`id`, `Points`, `FeedbackSuccess`→`ticket_no`). The function is consumed by the in-app inbox at `profile/notifications.tsx:77-78`.
- **Impact:** tapping any event or team notification in the inbox navigates to a screen that immediately requests `/events/undefined` and lands in the error state.
- **Minimal fix:** use `params: { eventId: owner.id }` at `account.ts:8` and `params: { eventId: data.event_id }` at `account.ts:11`.

### [MOB-03] P1 [MOBILE] Push notifications are never routed and never refresh anything
- **Location:** `mobile/src/notifications/pushRegistration.ts:12-21`; `mobile/src/utils/account.ts:6-14`; `mobile/screens/profile/notifications.tsx:77-78`
- **Issue:** the only `expo-notifications` behaviour wired is the foreground display handler (`pushRegistration.ts:12-21`). A repo-wide search of `mobile/` finds **zero** uses of `addNotificationResponseReceivedListener`, `useLastNotificationResponse` or `getLastNotificationResponse`; `notificationTarget()` is only ever called from the in-box tap handler (`notifications.tsx:77`). There is likewise no push-triggered refresh of the dashboard/announcements: the Home screen's only live signal is a 30 s `getUnreadCount()` poll (`drawer/home.tsx:357-372`).
- **Impact:** tapping a system push notification opens the app with no navigation to the referenced event/team/challenge/announcement. Together with Q-57, announcements and dashboard cards never update from a push. (Direct answers to Q-51/Q-57: push tap-routing and silent-push refresh are **not implemented** on mobile.)
- **Minimal fix:** register a single `Notifications.addNotificationResponseReceivedListener` (plus `getLastNotificationResponseAsync` for cold start) inside `layout.tsx` next to `useGoogleCallbackLinks` (`layout.tsx:192-211`), feed `response.notification.request.content.data` into `notificationTarget()` and `navigationRef.navigate(...)`; on receipt, also reload the focused screen or invalidate the inbox resource.

### [MOB-04] P1 [MOBILE] All EAS build profiles point at `.example` API hosts
- **Location:** `mobile/eas.json:14,23,31`; `mobile/app.json:1-32`
- **Issue:** `development` sets `EXPO_PUBLIC_API_URL=https://api.bgsc.example`, `preview` sets `https://api-staging.bgsc.example` (`eas.json:23`), and `production` sets `https://api.bgsc.example` (`:31`). `app.json` carries no corrections and no `extra` block. `config.ts:14-18` only guards the URL is `https://` in production, so the placeholder passes validation.
- **Impact:** any build produced from this config targets a non-existent host — every request fails at the network layer (sign-in, Home, uploads). Release blocker independent of code quality.
- **Minimal fix:** replace the three URLs with the real gateway origins (or move them to an EAS environment variable) before any build.

### [MOB-05] P2 [MOBILE] Push token can never be obtained: no EAS projectId, and no retry after a failed attempt
- **Location:** `mobile/src/notifications/pushRegistration.ts:23-27,55-61`; `mobile/app.json:1-32`; `mobile/store/auth.tsx:229-233`
- **Issue:** `getEasProjectId()` reads `Constants.expoConfig.extra.eas.projectId` or `Constants.easConfig?.projectId` (`pushRegistration.ts:23-27`). `app.json` has no `extra.eas.projectId` (file is 32 lines, keys are name/slug/version/scheme/orientation/userInterfaceStyle/icon/splash/android/ios/plugins only), and the repo has not run `eas init`; the function logs and returns `null` when the id is missing (`:55-61`). Separately, `registerDeviceForPushNotifications()` is called only from one effect keyed on `[isLoggedIn, user?.id, authToken]` (`auth.tsx:229-233`) — a transient failure (offline, server 5xx) is swallowed (`pushRegistration.ts:72-76`) and never retried until the next login/token change.
- **Impact:** with a real API host (MOB-04 fixed), push registration still no-ops on every build: `getExpoPushTokenAsync` (`:63`) is unreachable, `registerPushToken` is never called. This is a second, independent blocker stacked behind MOB-03.
- **Minimal fix:** add `extra.eas.projectId` (or `eas init`), and re-attempt registration on app foreground / next screen focus when a token is not yet stored.

### [MOB-06] P2 [MOBILE] "Keep me logged in" off is silently undone by the first token refresh; the switch also defaults to ON
- **Location:** `mobile/src/api/client.ts:177-186`; `mobile/src/api/tokenStorage.ts:38-59`; `mobile/screens/login/login.tsx:42`
- **Issue:** `tokenStorage.set(accessToken, refreshToken, persist = true)` keeps a non-persisted session in memory only by deleting the stored keys when `persist=false` (`tokenStorage.ts:45-52`). But the refresh path calls `tokenStorage.set(tokens.access_token, tokens.refresh_token)` with no third argument (`client.ts:185`), so `persist` falls back to `true` and both rotated tokens are written to SecureStore. Nothing records the user's original choice. Additionally, `login.tsx:42` initialises `keepLoggedIn` to `true`, so the switch is opt-out.
- **Impact:** on a shared device a member who turns the switch off gets their refresh token persisted again as soon as the access token expires and refreshes, and stays signed in on the next launch — exactly the behaviour the toggle promises to avoid (Q-13).
- **Minimal fix:** store a `persist` flag alongside the token cache in `tokenStorage` (set once by the login `persist` argument) and pass it through in `refreshAccessToken`, or have `set()` default to the last chosen mode instead of `true`.

### [MOB-07] P2 [MOBILE] Registration "file" fields are image-only (no PDF) and have no size guard
- **Location:** `mobile/src/forms/DynamicFormField.tsx:201-235`; `mobile/src/repositories/RegistrationRepository.ts:88-101,104-118`; `mobile/src/api/client.ts:101-102`
- **Issue:** the `file` field launches the image picker only: `ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], ... })` (`DynamicFormField.tsx:206`) with `mimeType` defaulting to `image/jpeg` (`:214`) and helper copy "Image up to 10MB (JPG, PNG or WEBP)" (`:225`). The upload repository and the backend contract document `jpeg, png, webp or pdf up to 10MB` (`RegistrationRepository.ts:90`), and the client's own error copy tells the user "Use JPG, PNG, WEBP or PDF" (`client.ts:101-102`). There is no client-side byte check before `readFileBlob()` reads the whole picked file into memory (`RegistrationRepository.ts:104-118`, 120 s timeout at `:97`); `expo-document-picker` is not in `package.json`.
- **Impact:** any registration form field whose server rules require a PDF cannot be satisfied on mobile; an oversized image is uploaded in full before the server rejects it, on a 120 s timeout.
- **Minimal fix:** add `expo-document-picker` for `application/pdf` alongside the image picker, and reject `asset.fileSize > 10 * 1024 * 1024` before upload.

### [MOB-08] P2 [MOBILE] `findMyGlobalRank` scans at most 5×100 standings, hides "my rank" below 500, and fans out on Home/Drawer mount
- **Location:** `mobile/src/repositories/LeaderboardRepository.ts:27-40`; `mobile/screens/drawer/home.tsx:190-202`; `mobile/screens/drawer/leaderboard.tsx:110-119`; `mobile/src/navigation/DrawerContent.tsx:64-75`
- **Issue:** with no per-user endpoint the repository walks pages at `limit: 100`, `maxPages = 5` (`LeaderboardRepository.ts:31-39`), so only the top 500 can ever be found; `null` is returned otherwise and all three callers swallow errors with `.catch(() => null)` (`DrawerContent.tsx:73`, `home.tsx:193`, `leaderboard.tsx:118`). It runs at Home load inside the ten-call `Promise.all` (`home.tsx:190-202`) and again on drawer mount (`DrawerContent.tsx:72-75`), each run issuing up to five sequential global leaderboard requests.
- **Impact:** a member ranked below 500 silently loses their rank/podium card on Home and in the drawer (Q-35); a cold Home + drawer mount adds up to ~10 sequential leaderboard page requests on top of the dashboard load (feeds Q-68). Same scan workaround noted under Q-27.
- **Minimal fix:** add a backend `/leaderboards/global/me` (or return the caller's row from page 1), or at minimum cache one scan result per session and show an explicit "not in top 500" affordance instead of a missing card.

### [MOB-09] P2 [MOBILE] Home dashboard pulls up to 500 registrations and 50 challenge participations just to show two counters
- **Location:** `mobile/screens/drawer/home.tsx:190-202`
- **Issue:** `loadHome()` fetches `GET /registrations?status=confirmed&limit=500` (`home.tsx:195`) and `GET /challenges/me/participations?limit=50` (`:196`) inside the dashboard's ten-request `Promise.all` to derive the `eventsJoined` and `activeChallenges` counters; on top of that it issues up to three extra `GET /events/:ref` title lookups for recent transactions (`:210-215`).
- **Impact:** every Home load moves hundreds of registration rows over the wire for a single integer; combined with MOB-08's rank scan, cold Home is ~15-18 HTTP requests (relevant to Q-68's 100 req/min budget).
- **Minimal fix:** have the backend expose counts (or cap to `limit=1` with `total` from the paginated responses) instead of fetching 500 rows.

### [MOB-10] P2 [MOBILE] Mobile-web build stores the refresh token in `localStorage`
- **Location:** `mobile/src/api/tokenStorage.ts:12-33,45-58`
- **Issue:** when `Platform.OS === 'web'` the storage helpers read/write `globalThis.localStorage` (`tokenStorage.ts:14,23-26`) using keys `bgsc_access_token` / `bgsc_refresh_token` (`:4-5`), including the `googleSignInStorage` verifier (`:66-104`). The file otherwise notes SecureStore for native (`:15,28-29`).
- **Impact:** any XSS in the Expo web target can exfiltrate a long-lived refresh token (and the in-flight PKCE verifier). Native is unaffected (`expo-secure-store`).
- **Minimal fix:** for web sessions keep tokens in memory only (or HttpOnly cookie session if a web build is shipped); if web is dev-only, gate the localStorage branch behind `__DEV__`.

### [MOB-11] P3 [MOBILE] Notifications inbox never refreshes on focus, and two duplicate 30 s unread pollers exist
- **Location:** `mobile/screens/profile/notifications.tsx:50-58,115`; `mobile/src/components/AppHeader.tsx:30,49-65`; `mobile/screens/drawer/home.tsx:357-372`
- **Issue:** the inbox resource is keyed only on `tab` (`notifications.tsx:58`) with no focus effect and no interval; it only reloads on pull-to-refresh (`:115`) or after an in-app action (`:66`). Separately, the unread badge is polled every 30 s in `AppHeader` (`AppHeader.tsx:30,49-65`) and again in Home with a second hand-rolled copy (`home.tsx:357-372`).
- **Impact:** a member parked on the Notifications screen never sees new items arrive without pulling; the badge query runs twice on screens that combine both (and the two copies can drift out of sync). Cosmetic/low.
- **Minimal fix:** add the same `useFocusEffect` + 30 s poll to `notifications.tsx`, and delete the Home copy in favour of `AppHeader` (or a shared hook).

### [MOB-12] P3 [MOBILE] Drawer badges/rank are computed once at mount and go stale
- **Location:** `mobile/src/navigation/DrawerContent.tsx:64-75`
- **Issue:** `openCount` (`:64-71`) and `myRank` (`:72-75`) are `useAsyncResource(..., [])` with empty deps — loaded once when the drawer content mounts, never refreshed on drawer open/focus. `findMyGlobalRank` adds its up-to-5-page scan to that mount (MOB-08).
- **Impact:** "Events · N open" and the sidebar rank stay stale after registering, cancelling, or a rank change until the app restarts.
- **Minimal fix:** reload both in `useIsDrawerOpen()`/focus effect, or pass the counts down from a shared query.

### [MOB-13] P3 [MOBILE] Strava callback dedupe uses a module-global `lastHandledCallback` that survives remounts
- **Location:** `mobile/screens/strava/strava-connect.tsx:73-76,90-95`
- **Issue:** `handleCallback` early-returns when `lastHandledCallback === url` (`:75`), with `lastHandledCallback` declared at module scope and never reset. The URL listeners (`:90-95`) and route-param effect (`:95`) all feed this same guard.
- **Impact:** if the same callback URL is legitimately replayed later in the process lifetime (re-authorize flow returning an identical URL, or a retried link after an error), it is silently ignored; the screen shows the previous state.
- **Minimal fix:** scope the guard to the screen instance (a `useRef`) and reset it when the user starts a new `connect()`/`reauthorize`.

---

## Verified-clean checks (no defect found)

- **Token refresh single-flight & transient-error handling:** concurrent 401s share one `refreshing` promise (`client.ts:170-198,230-239`); transient refresh failure returns an `ApiError` and keeps the session (`:240-241`); only a rejected refresh clears tokens and fires the handler (`:242-246`); auth endpoints and `/account/reactivate` are excluded from refresh (`NO_REFRESH_PATHS`, `:202-214`).
- **Production URL guard:** a non-`https://` or missing `EXPO_PUBLIC_API_URL` throws at module load in production, refusing the localhost fallback (`config.ts:14-18`).
- **Google sign-in code path:** PKCE verifier saved before the browser opens (`AuthRepository.ts:259-277`), single-use serialized take with 15 min TTL (`tokenStorage.ts:66-104`), deep-link fallback on cold start and `dismiss` (`layout.tsx:192-211`), callback filtered out of navigation (`layout.tsx:64`). Code-complete for Q-06; device verification remains a QA task, and MOB-04 blocks any real build until the API host is fixed.
- **Bootstrap session restore:** only a 401/403 clears stored tokens; offline launch keeps them for the next start (`store/auth.tsx:80-100`).
- **Push token cleanup on logout runs before session clear** (`store/auth.tsx:235-239`) and removes the stored token on the device (`pushRegistration.ts:84-95`).
- **Polling lifecycle:** the auction poll and its 250 ms clock are created and cleared in one focus effect (`auction.tsx:187-202`); match and standings polls are gated on focus/blur and on the match being live / the bracket being `active` (`match.tsx:33-49`, `event-leaderboard.tsx:82-98`). Auction's countdown is re-anchored on every 2 s poll (`POLL_MS = 2000`, `auction.tsx:32,173,213-214`), so it cannot drift beyond one poll cycle.
- **`useAsyncResource` correctness:** stale responses are dropped by request id, silent failures keep last good data, errors are cleared on a later success (`useAsyncResource.ts:35-53`).
- **Registration submit flow:** CTA is disabled while `submitting` via Button's `loading` → `isDisabled` (`registration.tsx:490`, `Button.tsx:81,117-120`); `validation_failed` maps server field errors back to the details step (`registration.tsx:234-244`); team-creation failures degrade to an explanatory note instead of losing the registration (`:221-230`).
- **Delete-account guards:** requires typed `DELETE`, blocks re-entry on `busy`, shows deletion preview errors with retry (`delete-account.tsx:20,26-29,42`).
- **Phone OTP states:** `sms_not_configured`, `too_many_attempts`, `otp_expired`, `phone_number_taken` all mapped to readable copy; verify disabled until 6 digits / not locked / code unexpired (`phone-otp.tsx:34,41,56-58`); countdown timer cleaned on unmount (`:27`).
- **Route-param matrix:** every other `navigate()` target matches its consumer — EventRegistration `{ eventId, role? }` (`events.tsx:264,266`, `home.tsx:394-396`, `event-details.tsx:219,258`, `announcement-detail.tsx:155`), Auction/AuctionLots/MyBids `{ eventRef }` (`event-details.tsx:290`, `events.tsx:204`, `auction.tsx:329,562`), EventStandings/EventLeaderboard `{ ref }` or `{ eventRef }` (`leaderboard.tsx:218`, `hall-of-fame-detail.tsx:133`, `match.tsx:102`, `event-details.tsx:403`; consumer accepts `ref ?? eventRef`, `event-leaderboard.tsx:55`), Match `{ id }` (`event-leaderboard.tsx:38`, `match.tsx:28`), ChallengeDetail `{ key }` (`challenges.tsx:99`, `challenge-detail.tsx:51`), AnnouncementDetail `{ id }` (`home.tsx:703,733`, `drawer/announcement.tsx:143`).
- **Guest auction view:** no-team viewers get `AuctionLots` instead of `MyBids` (`auction.tsx:329`), and `canBid` gates bidding on live status, `on_block`, not-high, not-self, roster room and remaining seconds (`auction.tsx:219-220`).

---

## Work-Order-B question hand-off (frontend-relevant)

| Matrix Q | Status from this audit |
|---|---|
| Q-06 Google sign-in end-to-end | Code path complete (see clean checks); cannot be executed in a read-only audit; blocked for real builds by MOB-04 |
| Q-13 Refresh-token & keep me logged in | MOB-06 — persistence flag lost on refresh; wrong copy in web/console separation unaffected |
| Q-34 Bracket/standings polling load | Match 10 s + standings 10 s, both focus-gated and bracket-state-gated (`match.tsx:33-49`, `event-leaderboard.tsx:82-98`); no AppState gating, but intervals stop on blur |
| Q-35 "My rank" below 500 | MOB-08 — capped by `maxPages=5 × 100`, silently `null` |
| Q-51 Is push in Launch 1 | Partially wired: token registration exists (`pushRegistration.ts:33-78`, `store/auth.tsx:229-233`) but cannot obtain a token (MOB-05); tap-routing absent (MOB-03) |
| Q-57 Push live-refresh of Home/Announcements | Not implemented (MOB-03); only 30 s unread poll on Home (`home.tsx:357-372`) |
| Q-68 Loaded Home + auction under 100 req/min | Steady-state auction ≈30 req/min + unread 2 req/min ✓; cold Home ≈15–18 requests (MOB-08, MOB-09) — spike, not steady-state |

---

## Summary

| Severity | Count | Findings |
|---|---|---|
| P0 | 0 | — |
| P1 | 4 | MOB-01, 02, 03, 04 |
| P2 | 6 | MOB-05, 06, 07, 08, 09, 10 |
| P3 | 3 | MOB-11, 12, 13 |

Total: 13 findings. Highest-value fixes by impact-to-diff ratio: MOB-01 and MOB-02
(three one-word param corrections), MOB-04 (three real URLs in `eas.json`), MOB-06
(pass the stored `persist` flag into the refresh write), and MOB-03/MOB-05 together
(one response listener + one `eas init`).

All items have been verified against the current source. No open items remain.
