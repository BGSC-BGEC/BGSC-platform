# Stage 2 — Verified Design Question Matrix

- **Stage:** 2 (Design Question Verifier)
- **Date:** 2026-12-28
- **Repo / branch / HEAD:** `BGSC-platform` · `dev` · `7b7b5b2` (working tree dirty: 34 modified, 5 untracked per Stage 1; not re-counted here)
- **Inputs:** `docs/audit/01_mvp_scope_and_questions.md` (all 73 questions Q-01..Q-73, plus gap table G-01..G-28), `GEMINI.md`
- **Audit rule honored:** no application source was modified. This file is the only write.
- **Evidence convention:** every claim below cites a real file with `path:line`. `path` is relative to the repo root. Where a fact comes only from Stage 1's reading of a doc (spec / checklist / timeline), it is labelled *"Stage 1 doc ref"* and is **not** counted as code-verified here. Route files are cited by their actual file path in `Backend/apps/...`.

## 0. Classification legend

| Label | Meaning |
|---|---|
| `CONFIRMED_GAP` | The gap/contradiction is real in code or is an unanswered product/ops decision with no code backing. Needs an owner decision or a fix. |
| `NEEDS_BACKEND_AUDIT` | Question is answerable only by deeper backend inspection or a runtime/race test; file-level evidence gathered here narrows it. |
| `NEEDS_FRONTEND_AUDIT` | Answer depends on web-admin or mobile UI behaviour/screens beyond what was checked here. |
| `NEEDS_CONTRACT_CHECK` | Backend and at least one client disagree, or the client/server payload contract must be reconciled. |
| `ALREADY_SOLVED` | Code already implements the expected behaviour; the question is answered (any residual work is documentation). |

## 1. Summary

| Label | Count | Question IDs |
|---|---|---|
| `CONFIRMED_GAP` | 27 | Q-01, Q-02, Q-03, Q-04, Q-08, Q-11, Q-13, Q-14, Q-15, Q-18, Q-24, Q-26, Q-30, Q-35, Q-43, Q-47, Q-49, Q-50, Q-51, Q-61, Q-65, Q-66, Q-69, Q-70, Q-71, Q-72, Q-73 |
| `NEEDS_BACKEND_AUDIT` | 26 | Q-12, Q-16, Q-17, Q-19, Q-20, Q-21, Q-25, Q-28, Q-29, Q-31, Q-32, Q-33, Q-36, Q-37, Q-40, Q-41, Q-45, Q-46, Q-48, Q-52, Q-53, Q-55, Q-58, Q-60, Q-64, Q-67 |
| `NEEDS_FRONTEND_AUDIT` | 5 | Q-06, Q-10, Q-34, Q-57, Q-68 |
| `NEEDS_CONTRACT_CHECK` | 4 | Q-05, Q-07, Q-27, Q-39 |
| `ALREADY_SOLVED` | 11 | Q-09, Q-22, Q-23, Q-38, Q-42, Q-44, Q-54, Q-56, Q-59, Q-62, Q-63 |
| **Total** | **73** | |

**Headline findings from this pass (all code-verified):**

1. **G-21/Q-44 self-review IS blocked** — `participation.service.ts:464-469` throws `403 cannot_review_own_participation`. Stage 1 listed it as undefined; the service already closes it.
2. **G-12/Q-30 is narrower than stated** — web's `SELECTABLE_LEADERBOARD_FORMATS` (`web/src/types/event.ts:155`) is `['points_table', 'round_robin', 'single_elim']`; `double_elim` and `elim_after_n` are *not* selectable at event creation (`CreateEventModal.tsx:438-440` maps over that list). But `points_table` *is* selectable and bracket generation supports only `round_robin` + `single_elim` (`bracket.service.ts:35,59-63`) → a `points_table` event hits `422 format_not_supported` on generate. The concrete leak is `points_table`, plus `EventDetailModal.tsx:610` still renders `elim_after_n` metadata for legacy/imported events.
3. **Q-42 is already implemented** — `ScoreEntryTable` exists (`web/src/components/leaderboard/ScoreEntryTable.tsx:71,170`), is wired into `EventLeaderboardPanel.tsx:400`, and calls `submitEventScores` (`web/src/services/leaderboardService.ts:277`). Registry §4/§5 claim of "no score-entry UI" is stale.
4. **Q-22 eligibility rules are enumerated in code** and are capacity/lifecycle only — no college-email, phone, role or team gate: `already_registered`, `event_cancelled`, `event_past`, `not_yet_open`, `registration_closed`, `capacity_full`, `registration_form_unavailable` (`event.service.ts:605-621`).
5. **Q-08/Q-47 confirmed** — `web/src/app/router.tsx:36-64` has no `/verify-email`, `/reset-password`, or `/settings/integrations`; only `/`, `/landing`, `/login`, `/auth/callback`, `/privacy`, `/terms` are public.
6. **Q-13 confirmed** — refresh-reuse grace is 30 s (`auth.service.ts:53,498-518`), reuse of a retired same-family token outside grace revokes the session (`:509-515`); there is **no** "keep me logged in" field in `auth.schemas.ts` (no `remember`/`keep` matches). Mobile `persist(..., keepSignedIn = true)` (`mobile/src/repositories/AuthRepository.ts:90-93`) is the only "keep" concept found.
7. **Q-24 and Q-26 are documented ceilings in code** — override quota is check-then-write (`auction.service.ts:849-852, 902`); live-state cache is a per-process `Map` with 750 ms TTL (`auction/cache.ts:10,22-23`).
8. **Q-62 is safe by construction** — ticket = `BG-` + 8 chars from a 28-symbol alphabet, generated with `crypto.randomInt` (`ticketNo.ts:8-15,19-25`), validated by strict regex (`ticketNo.ts:29`), submit rate is 5/hour per subject (`Feedback.ts:178`, `feedback.service.ts:116`), lookup route is `optionalAuth` with regex-validated param (`feedback.routes.ts:55`).
9. **Q-54 retention exists** — `announcement-service/src/scheduler/tick.ts:61-83` archives and purges by `expires_at`.
10. **Q-65 arithmetic confirmed** — anonymous live-auction read bucket is 1200/min per IP, everything else 100/min/user (`rateLimit.ts:138-148`); 400 guests × 30 polls/min = 12,000/min against 1,200.

---

## 2. Verified matrix (Q-01 … Q-73)

### A. Launch scope & authority (Q-01..Q-04)

#### Q-01 — Single Launch 1 scope authority — `CONFIRMED_GAP`
- No single source of truth exists; the four competing definitions are all docs (Stage 1 doc refs: spec:3104-3150, MVP_Timeline_Plan_Updated.md:135-150, PUBLIC_LAUNCH_CHECKLIST.md:83, GEMINI.md:56-61). `GEMINI.md` was read this session and still asserts all integrations are enabled.
- Code cannot resolve this: both team paths (`Event.ts:315-316` non-teamed null constraint; `bracket.service.ts:86-93` team participants) and auction path (`Backend/apps/event-service/src/auction/auction.service.ts`) are implemented regardless.
- Resolution: product sign-off list. No code work.

#### Q-02 — Launch date & go/no-go owner — `CONFIRMED_GAP`
- Docs only (Stage 1 doc refs: timeline dates Sep 27 / Oct 15 / Oct 18 2026; GEMINI.md:45-50 provisioning remaining). Today 2026-12-28; all dates past. No code artifact can fix this.

#### Q-03 — Capacity gate number — `CONFIRMED_GAP`
- Product/ops decision (400 concurrent vs 500 registered vs 1,000 load-test vs 100 beta; Stage 1 doc refs). Related code constants are tuning knobs, not a gate: `rateLimit.ts:92-94` (150 auth IP ceiling raised for 400 students), `rateLimit.ts:129-130` (refresh 400/min), `scheduler.ts:29-32` (`EVENT_TICK_MS`/`LOT_TICK_MS`/`SEAT_TICK_MS`).

#### Q-04 — Budget / stack — `CONFIRMED_GAP`
- Ops decision. Code is provider-optional: SMTP is lazy (`Backend/apps/feedback-service/src/feedback/mailer.ts:6-8,25-30`; `Backend/apps/auth-service/src/auth/mailer.service.ts:34-42`), SMS is gated (`auth.service.ts:1210-1213`), Strava returns `503 strava_not_configured` (`Backend/apps/challenge-service/src/strava/tokens.ts:80`). Whether those providers are funded is not decidable from code.

### B. Auth & RBAC (Q-05..Q-13)

#### Q-05 — Guaranteed launch sign-in matrix (email+password vs Google) — `NEEDS_CONTRACT_CHECK`
- Backend has both: email/password `POST /auth/register`, `/auth/register/verify`, `/auth/login`, `/auth/refresh` (`auth.routes.ts:32-35`), Google `GET /auth/google`, `GET /auth/google/callback`, `POST /auth/google/exchange` (`auth.routes.ts:72-74`).
- Web login page has **no** Google entry point — search for `google|Google` in `web/src/pages/Login.tsx` returned 0 matches; the only Google-related web path is the callback route (`web/src/app/router.tsx:40`, `AuthCallback.tsx`).
- Mobile maps Google errors, including `google_oauth_not_configured` (`mobile/src/repositories/AuthRepository.ts:94-95`), so mobile has a Google surface with a defined "not set up" message.
- Contract to reconcile: which platform promises Google on day one (web clearly does not offer it); align checklist/spec/GEMINI.

#### Q-06 — Does Google sign-in complete end-to-end on installed Android and web? — `NEEDS_FRONTEND_AUDIT`
- Backend routes verified present (`auth.routes.ts:72-74`); mobile deep-link handling and the `bgsc://` PKCE path are described in the controller comment (`auth.controller.ts:106-107`) and the callback builds `login_code` with `URLSearchParams` (`auth.controller.ts:142`).
- Web callback route exists (`web/src/app/router.tsx:40`) and `web/src/pages/AuthCallback.tsx` exists.
- Cannot be closed from file reads: requires a real device build → Google button → account created. `GOOGLE_ERRORS.google_oauth_not_configured` (`mobile/src/repositories/AuthRepository.ts:95`) is evidence that the failure mode is still a defined runtime state.

#### Q-07 — Email verification: code vs link — `NEEDS_CONTRACT_CHECK`
- Code is now **code-based two-step**: `POST /auth/register` returns 202 and creates nothing (`auth.routes.ts:30-32`; `auth.controller.ts:35-37`); `POST /auth/register/verify` creates account + tokens (`auth.routes.ts:33`).
- The legacy token-based `POST /auth/verify-email` still exists and its comment says it is for accounts created before verify-before-create (`auth.routes.ts:41-43`); `/auth/resend-verification` serves both (`auth.routes.ts:44-48`).
- Mailer sends a numeric code: `mailer.service.ts:34-42` builds body with `code` and logs `Code: ${code}` in dev. Email is a code, not a link.
- Web has no verify/reset route (`web/src/app/router.tsx:36-64`) — see Q-08.
- Resolution: pick code-based as Launch 1 contract, update checklist (`PUBLIC_LAUNCH_CHECKLIST.md:112` per Stage 1) and tests.

#### Q-08 — Web `/verify-email`, `/reset-password` routes — `CONFIRMED_GAP`
- `web/src/app/router.tsx:36-42` public routes: `/`, `/landing`, `/login`, `/auth/callback`, `/privacy`, `/terms`.
- Authenticated admin routes are `/dashboard` … `/hall-of-fame` (`router.tsx:49-62`). `/settings/integrations` is absent (`router.tsx:36-64`).
- Backend supports password reset over API (`auth.routes.ts:51-60`) and verification (`:43-48`) — so a web signup has **no web page** to finish verification or reset. Email flows are mobile-only at present.

#### Q-09 — Is `is_phone_verified` required by any Launch 1 server action? — `ALREADY_SOLVED`
- `sendPhoneOtp` throws `503 sms_not_configured` whenever `config.nodeEnv === 'production'` (`Backend/apps/auth-service/src/auth/auth.service.ts:1210-1213`). OTP routes sit behind `requireAuth + requireActiveUser()` (`auth.routes.ts:78-91`).
- `is_phone_verified` appears only in user/auth services, the model, serializer, schemas and tests (`user.service.ts:82`, `user.serializer.ts:72,133`, `auth.service.ts:25,153,428-429,1265-1342`, `User.ts`). Grep across `Backend/apps` excluding those returned **no** occurrence in event-service, registration-service, bracket, auction, points or leaderboard. No event/registration/profile action checks it.
- UI gate is env-controlled: `PHONE_OTP_ENABLED = process.env.EXPO_PUBLIC_ENABLE_PHONE_OTP === 'true'` (`mobile/screens/profile/phone-otp.tsx:14`).
- Residual (docs): strike Phone OTP from the spec MVP auth stack.

#### Q-10 — Should `member` have web console access? — `NEEDS_FRONTEND_AUDIT`
- Guard allows member: `ALLOWED_ADMIN_ROLES = new Set(['member','core','coordinator','founder'])` (`web/src/components/RequireAuth.tsx:5`), enforced at `:23`.
- A client-side floor mirror exists: `web/src/services/permissions.ts:9-16` ranks roles; 16 permission keys are declared at `:18-34` with floors assigned from `:36` onward (e.g. `events.manage` core, `brackets.reset` coordinator, `feedback.view` core, `points.rules.view` core, `users.view` coordinator).
- Remaining: per-page check that every mutating control consults `permissions.ts` (only inspection can confirm no member-visible button hits a CORE+ route and gets 403). Also decide which read-only pages member should see (registry claim vs `RequireAuth`).

#### Q-11 — Coordinator role grants & Founder TOTP — `CONFIRMED_GAP`
- Grant rule is founder-only by design: `assertOutranks(actor, role)` refuses unless the actor strictly outranks the target role (`Backend/apps/user-service/src/users/user.service.ts:344-346`), and `changeRole` requires outranking both current and new role, with a comment that granting/removing coordinator is founder-only (`user.service.ts:362-366`). This matches the founder-only rule; the spec text (Stage 1 doc ref: spec:2287) is what disagrees.
- **TOTP is not implemented.** Search for `TOTP|totp|totp_secret|two_factor|2fa` across `Backend` (excluding `node_modules`/`dist`) found only the gateway dead-path comments: `Backend/src/gateway/routing.ts:86` and `Backend/src/gateway/gateway.selfcheck.ts:29` ("dead paths are gone", `/auth/totp/verify`). No route, service, schema or model field exists.
- Resolution: either implement a second factor before coordinator promotion or strike it from the spec.

#### Q-12 — Do privileged routes trust a stale JWT role? — `NEEDS_BACKEND_AUDIT`
- `requireRole` ranks `req.user.role`, which is the access-token claim populated by `requireAuth` (`Backend/packages/shared/src/middleware/requireRole.ts:20-30`; `requireAuth.ts:85`).
- `requireActiveUser` is the live-document guard; its header explicitly says `requireRole` stays for reads and `requireActiveUser` is for writes (`requireActiveUser.ts:5-12`). It loads the user and sets `res.locals.user`, `res.locals.actor`, `req.actor` (`requireActiveUser.ts:20-22,44-53`).
- `points.routes.ts` states the policy at `:23-25` (writes take live role; reads may keep token) and uses plain `requireRole` on exactly these reads: `GET /points/rules` (`:38`), `GET /points/users/:id` (`:58`), `GET /points/users/:id/transactions` (`:59-64`), `GET /points/events/:eventId` (`:71-76`), `GET /points/transactions/:id/audit` (`:77-82`, FOUNDER). That is 5 read routes in points alone; `requireRole(` appears 7 times across `Backend/apps/**/*.routes.ts` per search.
- Backend auditor should enumerate the remaining 2 `requireRole` call sites outside points and confirm none is a write. Fork: accept the documented 15-minute stale-read window for `GET`s or swap those five reads to `requireActiveUser(UserRole.CORE)`.

#### Q-13 — Refresh-token semantics & "Keep me logged in" — `CONFIRMED_GAP`
- Grace & theft handling verified: reuse of a retired token is tolerated only for `REFRESH_REUSE_GRACE_MS = 30 * 1000` when it equals `refresh_previous_hash` within 30 s of rotation (`auth.service.ts:53,498-508`). A retired token of the **same family** outside grace wipes `refresh_token_hash` and `refresh_session_id` (session ended, `auth.service.ts:509-515`), and returns 401 (`:517`). Rotation itself is CAS on the presented digest (`auth.service.ts:522-531`).
- No "Keep me logged in" toggle: search of `auth.schemas.ts` for `keep|remember` returned 0; `LogoutSchema` and login schema have only credentials (`auth.schemas.ts:38,42`). Mobile defaults `persist(..., keepSignedIn = true)` (`AuthRepository.ts:90-93`). So 7-day refresh is always on, no user choice.
- Resolution: decide whether to implement the toggle (client-side token storage choice would be the cheap route) or drop it from spec.

### C. Events, registrations & teams (Q-14..Q-22)

#### Q-14 — Are teams in Launch 1? — `CONFIRMED_GAP`
- Code supports teamed events: `Event.ts:315-316` requires non-teamed events to leave `team_size_min/max`, `max_teams`, `roster_finalizes_at` null; `Event.ts:335` validation; bracket pulls `teams` when `event.teaming.is_teamed` (`bracket.service.ts:86-93`); `requireTeam`/purse logic lives in auction (`auction.service.ts` `debitTeamPurse`, `:605-614`).
- Product decision required: spec Phase 1 says solo-only (Stage 1 doc ref: spec:3130). Pick the signed-off reference event type if teams are in.

#### Q-15 — "Form required" invariant — `CONFIRMED_GAP`
- Confirmed in model validation: `Event.ts:335` — a non-draft/non-cancelled event with `reg.form_id === null` is rejected unless it is non-teamed, uncapped, and `type === 'DE'`. So a capped `DE`, any teed event with a cap, and any `LE/ALL/DLL` all need a form.
- This is undocumented product behaviour (Stage 1 G-18). Resolution: document in the admin form (client-side hint) and in the spec, or relax validation.

#### Q-16 — Last-seat registration concurrency — `NEEDS_BACKEND_AUDIT`
- `reserveSeat` is CAS-based with explicit non-reserved reasons: `capacity_full | waitlist_disabled | event_closed | not_open | event_not_found` (`event.service.ts:475,493-539`). Re-checks `SEAT_OPEN_STATUSES` after the update (`:536-539`) and returns `capacity_full` or `waitlist_disabled`.
- Reconcile sweep cadence & grace verified: `SEAT_TICK_MS = 5 * 60_000`, `SEAT_GRACE_MS = 10 * 60_000`, seatless statuses `cancelled/rejected/waitlisted` (`scheduler.ts:29-32`).
- Remaining: prove the promote-vs-reconcile race cannot double-promote/double-release (needs reading the promote handler + writing a concurrent test).

#### Q-17 — Team rules at lock — `NEEDS_BACKEND_AUDIT`
- `roster_finalizes_at` must fall in `[closes_at, start_at]` and non-teamed events must keep it null (`Event.ts:309-316`). `Team.ts` carries invite/lock/size fields (the scope doc cites 72 h invite expiry at Team.ts:22).
- Remaining: what happens to a team under `size_min` at `roster_finalizes_at`, captain removal/repair/disband UI path.

#### Q-18 — Who completes events, and by when? — `CONFIRMED_GAP`
- Scheduler only flips `upcoming → ongoing` and skips ended-but-upcoming events, logging them for an admin (`scheduler.ts:10-14`, query filters `end_at: { $gt: now }` `:36-38`). `ongoing → past` is explicitly manual per the header comment (`scheduler.ts:14`).
- Attendance recording is CORE (`event.routes.ts:44-50`), waitlist promote is CORE (`:32-37`). There is no automated completion owner/SLA. Resolution: name an operator and decide whether stale events auto-complete.

#### Q-19 — What authority does an "assigned" event admin get? — `NEEDS_BACKEND_AUDIT`
- Event-level admin helper exists: `Backend/packages/shared/src/access/eventAdmin.ts` ranks the actor — `rank(actor.role) < rank('core')` returns false (`:26`), coordinator+ returns true via rank check (`:30`), and `core_admins` is consulted (scope doc ref line 19-30).
- Event writes are CORE+ via `requireActiveUser(UserRole.CORE)` with the comment that the service checks event-level right (`event.routes.ts:70-90, 78-79`).
- Remaining: verify each route that claims "event admin" (event update/delete, attendance, waitlist, auction admin, bracket generate/reset, media upload) calls the event-level check, and confirm an assigned member has no write route (floors are CORE+).

#### Q-20 — Cancellation after ongoing / live auction — `NEEDS_BACKEND_AUDIT`
- Cancelled event is refused by bracket generation (`bracket.service.ts:56`), match reporting (`match.service.ts:44`), and eligibility (`event.service.ts:608` `event_cancelled`). Auction helpers call `adminEvent` (`auction.service.ts:384,395,413`).
- Remaining: read the cancel path for sold-lot handling, roster cascade, investment refunds; confirm whether cancel is allowed from `ongoing`/`auction.status === 'live'`.

#### Q-21 — Private registration file access — `NEEDS_BACKEND_AUDIT`
- Route exists: `GET /registrations/:id/files/:field_key` — comment says "download a file answer (owner, or admin of the owner)" (`Backend/apps/registration-service/src/registrations/registration.routes.ts:72-78`); handler is `downloadFileHandler` (`controller.ts:41`). Route middleware around `:74-79` includes `requireAuth` and `requireActiveUser()` (see `registration.routes.ts:82` neighbour pattern).
- Remaining: read `downloadFileHandler` and the service to confirm the owner/admin check per form, that the path is never returned to clients, and which admin scope ("admin of the owner" vs event admin) is enforced.

#### Q-22 — Eligibility rules encoded in `GET /events/:ref/eligibility` — `ALREADY_SOLVED`
- Full rule list verified in `getEventEligibility` (`Backend/apps/event-service/src/events/event.service.ts:555-621`), in evaluation order:
  1. `already_registered` — active submission exists (`:605`, query excludes cancelled/rejected `:580-588`)
  2. `event_cancelled` (`:608`)
  3. `event_past` (`:609`)
  4. `not_yet_open` — before `registration.opens_at` (`:610`)
  5. `registration_closed` — after `registration.closes_at` (`:611`)
  6. `capacity_full` — full and waitlist disabled (`:612`)
  7. `registration_form_unavailable` — no form id (`:614`) or `assertEventForm` fails (`:615-619`)
  8. otherwise `eligible: true` (`:621`)
- No college-email, phone, role, role-floor or team-membership rule is present. Response also carries `capacity_status`, `seats_remaining`, `form_id`, `waitlist_enabled`, `requires_approval`, `is_teamed`, `captain_application_required`, `existing_registration_id` (`:566-576`). Route is `requireAuth` (`event.routes.ts:23`).
- Residual (docs): list these rules in the API/product docs.

### D. Live auctions (Q-23..Q-29)

#### Q-23 — Real role enum values allowed to run an auction — `ALREADY_SOLVED` (code); spec doc fix noted
- Real enum: `guest`, `user`, `member`, `core`, `coordinator`, `founder` (`Backend/packages/shared/src/models/User.ts:15-21`). No `admin`, no `referee`.
- Auction admin routes take `requireAuth` + `requireActiveUser(UserRole.CORE)` (`Backend/apps/event-service/src/auction/auction.routes.ts:60-130`), and the service comment states the CORE floor is only the first gate — the actor must also administer **this** event (`core_admins` / creator / coordinator+; `auction.routes.ts:58-59`, policy helper in `eventAdmin.ts:26-30`).
- Bid route is any active user (`requireActiveUser()`, `auction.routes.ts:50-56`); spectator reads are `optionalAuth` (`:27-46`) but the service enforces captain/team rules (`auction.service.ts` bid path).
- Resolution: rewrite spec role tables using the five real enum values only.

#### Q-24 — Is the 3/7 override quota atomic? — `CONFIRMED_GAP`
- Check-then-write confirmed and admitted: `auction.service.ts:844-852` computes current overridden count then calls `overrideQuotaAllows`; comment at `:849-850`: *"ponytail: check-then-write — two concurrent overrides of different lots can both pass. A per-event override counter CAS would close it if OCs ever race each other."* Same ceiling on captain budget override (`:901-904`, comment `:902`).
- Quota ceiling enforced at model level: `oc_override_quota` max 3/7 rejected if exceeded (`Event.ts:255,329-330`); predicate is `(overridden + 1) / total <= quota` (`auction.service.ts:868-870`).
- Resolution: either single-operator control documented as the mitigation or a CAS counter before any public auction.

#### Q-25 — Timer / extension rules — `NEEDS_BACKEND_AUDIT`
- Bid CAS requires `timer_ends_at: { $gt: now }` (`auction.service.ts:561`); an accepted bid sets `timer_ends_at = now + (bid_timer_seconds || 5) * 1000` (`:558-560,566-568`) — i.e. **every bid restarts the full timer**; no separate anti-snipe cap is visible in the bid path.
- Expired lots settle on the 2 s tick (`scheduler.ts:9-10,29`); settlement re-reads and retries on `lot_changed_retry` (`auction.service.ts:428-433,635-638`).
- Remaining: exact T-0.1 s / T+0.1 s behaviour, whether a bid extension sequence is unbounded, and what the UI renders in the ≤2 s expiry gap. Needs a selfcheck case.

#### Q-26 — Is the 750 ms live-state cache safe across instances? — `CONFIRMED_GAP`
- Per-process cache confirmed: header says "per-process. Two instances each serve up to 750ms of their own staleness" (`Backend/apps/event-service/src/auction/cache.ts:10`); `LIVE_STATE_TTL_MS = 750` and `LIVE_STATE_CACHE = new Map()` (`:22-23`); explicit invalidation on pause/resume/close (`auction.service.ts:392,408,435`).
- No multi-instance coordination exists. Code-side safety: bid CAS on version (`auction.service.ts:561-568`) means a stale cache cannot corrupt a bid, it can only show stale state to a spectator. Resolution: pin event-service to one instance for Launch 1 or document the accepted ≤750 ms divergence.

#### Q-27 — Does "My Bids" rely on a scan workaround? — `NEEDS_CONTRACT_CHECK`
- Client fetches **all** lots in one request: `my-bids.tsx:32-39` calls `auctionRepository.lots(eventRef)`; `AuctionRepository.lots` returns `Promise<AuctionLot[]>` from `GET /auction/events/:ref/lots` with a status filter only (`mobile/src/repositories/AuctionRepository.ts:13-16`); the screen then filters/maps the full array client-side (`my-bids.tsx:45-61`). There is no pagination loop in the repository.
- Server-side pagination of `/lots` is not verified here (`QueryLotsSchema`). If the endpoint is bounded, the user's lot can fall outside the page the client trusts; if it is unbounded, payload grows with lot count. Contract check: read `QueryLotsSchema` + `listLots` and decide whether a per-user bids endpoint is needed before the screen ships.

#### Q-28 — Are purse invariants enforced server-side? — `NEEDS_BACKEND_AUDIT`
- Idempotency keys present: `keyOf(lotId, teamId, op)` = `${lotId}:${teamId}:${op}` (`auction.service.ts:605`); settle calls `debitTeamPurse(teamId, amount, keyOf(lot._id, teamId, 'debit'))` (`:614`); refunds on post-debit failure (`:623`); hammer is a CAS on version (`:635-638`).
- Budget/quota fields on the event: `k_multiplier`, `oc_override_quota` (`Event.ts:252-255`), ceiling check `Event.ts:329-330`. Budgets unchangeable once live — service comment at `auction.service.ts:535` says overrides are closed once live; `input.k_multiplier` etc. flagged as admin-tier at `:452`.
- Remaining: prove retried lot advance debits exactly once, refund-once, and that a second advance of a settled lot returns settled state without a second debit.

#### Q-29 — Pause/resume effect on timers and current bid — `NEEDS_BACKEND_AUDIT`
- Verified deterministic behaviour in code:
  - `pauseAuction`: CAS `auction.status: live → paused`, then bumps `version` on `on_block` lots so in-flight bids miss CAS (409) (`auction.service.ts:384-393`); invalidates cache (`:392`).
  - `resumeAuction`: CAS `paused → live`, then **resets** `timer_ends_at = now + (bid_timer_seconds || 5) * 1000` on the on-block lot, and raises the next lot if none is on block (`:395-411`); invalidates cache (`:408`).
  - `closeAuction`: allowed regardless of live/paused (`live → paused` update at `:420`; if already paused, modifiedCount 0 does not throw), settles the on-block lot with `raiseNext:false, ignoreTimer:true`, retries `lot_changed_retry` up to 2 extra attempts, refuses to finish with `409 settlement_incomplete` (`:413-436`).
- Remaining: confirm there is a selfcheck test asserting the resume timer reset and paused-close path (not found in this pass); UI spectator state for paused.

### E. Brackets & matches (Q-30..Q-34)

#### Q-30 — Can admin UI create a format the bracket service cannot draw? — `CONFIRMED_GAP`
- Event model advertises 5 formats (`Event.ts:15-30`); web type mirrors 5 (`web/src/types/event.ts:5`) with labels at `:62-67`.
- Web **create** UI lists only `SELECTABLE_LEADERBOARD_FORMATS = ['points_table', 'round_robin', 'single_elim']` (`web/src/types/event.ts:155`), rendered via `.map` in `CreateEventModal.tsx:438-440`; default state is `'points_table'` (`CreateEventModal.tsx:83`).
- Bracket service supports only `['round_robin','single_elim']` (`Backend/apps/bracket-service/src/brackets/bracket.service.ts:35-36`); `assertDrawable` throws `422 format_not_supported` with `{ format }` for anything else (`:56-63`). A `points_table` event (web default, and the natural choice for a league night) is therefore creatable but not bracket-drawable.
- `double_elim`/`elim_after_n` are not selectable at creation; `EventDetailModal.tsx:610` still renders `elim_after_n` N metadata for events that carry it. Web does **not** reference `format_not_supported` anywhere (search of `web/src`, `mobile/src`, `mobile/screens` returned 0), so the 422 message is not specially handled in the client.
- Resolution: hide `points_table` from event-creation/selection for bracket events, or add a `points_table` pass-through in bracket UI, and surface a clear message.

#### Q-31 — How are byes and seeding assigned? — `NEEDS_BACKEND_AUDIT`
- Round-robin uses the circle method with a `null` ghost for odd fields; the player against the ghost sits out and no fixture is created (`Backend/apps/bracket-service/src/brackets/generate.ts:51-61,78-79`).
- Single-elim: `nextPowerOfTwo`; absent seeds leave explicit `bye` rows (`generate.ts:107,140-141,177`).
- Seeding input is passed through: `GenerateBracketModal.tsx:41` defaults `seeding` to `'registration'` and calls `bracketService.generateBracket(eventId, seeding)` (`:51`); no literal `manual` option exists in the modal file. Server validates seeding + seeds count (`bracket.service.ts:149-152`, `seeds_must_match_participants`).
- Remaining: byes allocation rule for non-power-of-two single-elim, determinism of participant order, and whether an admin can swap slots before play.

#### Q-32 — Where do bracket participants come from, and at what status? — `NEEDS_BACKEND_AUDIT`
- Entries are built from teams when `event.teaming.is_teamed` (`bracket.service.ts:86-93`) or from unique registrations otherwise (`:74,116`); field size bounds `not_enough_participants` (<2, `:138-139`) and `too_many_participants` (> `MAX_FIELD`, `:142-143`).
- Remaining: whether generation is gated on `roster_finalizes_at`/event status, what happens to completed matches/standings on regenerate or `DELETE /brackets/:event_id`, and which role may delete. (`web/src/services/permissions.ts:21` labels `brackets.reset` = `DELETE /brackets/:event_id` as coordinator+; `bracket.routes.ts:29-30` uses `requireActiveUser(UserRole.COORDINATOR)` for the second route — confirm which route is delete.)

#### Q-33 — Can a match be live, forfeited or cancelled in Launch 1? — `NEEDS_BACKEND_AUDIT`
- Status set in code: `scheduled`, `ongoing`, `completed`, `cancelled` (`match.service.ts:44,85-87,126,138-146`). `isCorrection` reports from `completed`, otherwise from `['scheduled','ongoing']` (`:126`). Cancel/bye are treated as unplayed (`:85-87`).
- Route floors: `PATCH /matches/:id/schedule` and `PATCH /matches/:id` both `requireAuth + requireActiveUser(UserRole.CORE)` (`Backend/apps/bracket-service/src/matches/match.routes.ts:19-33`); reads are `optionalAuth` (`:17,35`).
- No forfeit-specific endpoint or status was found; `cancelled` exists as a status but the transition path was not located. Remaining: how a no-show is recorded in Launch 1 and whether `ongoing` is reachable.

#### Q-34 — Bracket/standings polling load at 400 concurrent — `NEEDS_FRONTEND_AUDIT`
- Server cap verified: general bucket is 100 req/min per user, or per IP for anonymous callers, raised to 1200 only for anonymous live-auction reads (`rateLimit.ts:138-148`).
- Poll counts live on the clients (web Tournaments, mobile bracket/match screens) — needs a request-per-minute tally on a cold-launch + open-bracket session.

### F. Points, investments & leaderboards (Q-35..Q-42)

#### Q-35 — What does a user ranked below 500 see as "my rank"? — `CONFIRMED_GAP`
- No direct "my global rank" route: `Backend/apps/leaderboard-service/src/leaderboard/leaderboard.routes.ts:16-46` serves `/global`, `/events/:ref`, `/podium`, `/snapshots`, then authenticated `/events/:ref/me` (`:41-46`), `/project` (`:48-53`). No `/global/me`.
- Client walks pages: `LeaderboardRepository.findMyGlobalRank` loops `page = 1..maxPages (default 5)` with `limit: 100` and returns `null` if not found (`mobile/src/repositories/LeaderboardRepository.ts:27-40`). Hard ceiling = ranks 1..500 inclusive. Server allows `limit` max 100 (`leaderboard.schemas.ts:8,17`).
- At the 400–500 registered-user target this cliff is reachable. `null` rendering ("Unranked") is a mobile UI question, but the API gap is confirmed.

#### Q-36 — Is 5-second global-board staleness acceptable everywhere? — `NEEDS_BACKEND_AUDIT`
- Leaderboard routes are public reads (`leaderboard.routes.ts:16-38`). Replay sweep window verified: `REPLAY_MS = 5 * 60_000` and `EVENT_PAGE = 50` in `Backend/apps/leaderboard-service/src/leaderboard/sweeps.ts:11-13`.
- The 5 s ZSET debounce described in Stage 1 (`relationships.md:312`) is not in the lines inspected; `sweeps.ts` is the 5-minute replay, not a 5 s debounce. Backend auditor must locate the actual cache/debounce and measure the window.

#### Q-37 — Who owns writes to `users.points_balance`? — `NEEDS_BACKEND_AUDIT`
- The points ledger implementation lives in `Backend/apps/points-service/src/points/ledger.ts` (imported by expiry as `record`, `expiry.ts:2`); `points_balance` also appears in user-service (`user.service.ts`, `user.serializer.ts`, `playerCard.ts`) and `points-service/src/scheduler/expiry.ts`.
- Remaining: check whether user-service only reads/projects or writes `points_balance`; identify reconciliation (`POST /points/users/:id/recalculate` exists — `points.routes.ts:65-70`) and whether any transactions are used or everything is idempotency-key compensation.

#### Q-38 — Point-expiry policy and runner — `ALREADY_SOLVED` (policy is "inert until a rule opts in")
- Runner: `points-service/src/scheduler/expiry.ts`; `INTERVAL_MS = 60_000`, `BATCH = 200`, cursor id `'expiry'`, pages 200 per tick (`expiry.ts:15-17`). Header: write side always stamps `expires_at` when a rule sets `expires_after_days`; every seeded rule has `expires_after_days: null`, so the sweep is inert until an admin enables it (`expiry.ts:6-12`).
- FIFO unspent calculation prevents newer non-expiring points being consumed by an old credit's expiry (`expiry.ts:19-34`).
- Residual: behaviour of invested points at expiry (spent points leave the balance; refunds count separately per comment `:25-27`) and whether rule edits are audited — check `PATCH /points/rules/:id` (`points.routes.ts:39-44`).

#### Q-39 — Is investment idempotency enforced for web as well as mobile? — `NEEDS_CONTRACT_CHECK`
- Mobile is durable and strict: `InvestmentRepository` stores `{amount, request_id}` per `{userId, eventId}`, validates the uuid v4 regex on read, reuses pending request for the same event, and rejects amounts outside 10..100000 (`mobile/src/repositories/InvestmentRepository.ts:10-35`), posting to `/leaderboards/events/:ref/invest` (`:36`).
- Web service has `request_id` only in the admin adjust path (`web/src/services/leaderboardService.ts:30` and `:447 request_id: payload.requestId || newRequestId()`). No web invest function with a stored pending `request_id` was found in `leaderboardService.ts` (grep of `request_id|invest` shows only comment at `:30`, field at `:141`, and adjust at `:447`).
- Server-side: `POST /leaderboards/events/:ref/invest` is `requireAuth + requireActiveUser()` (`leaderboard.routes.ts:55-62`) with body `InvestPointsSchema`; whether that schema requires `request_id` and returns `409 request_in_flight` was not read here.
- Resolution: read `InvestPointsSchema` + invest service; confirm the web console even exposes investing (if not, contract is mobile-only and should be documented).

#### Q-40 — When exactly are investments open and eligible? — `NEEDS_BACKEND_AUDIT`
- Route verified (`leaderboard.routes.ts:55-62`) and projection route `/events/:ref/project` (`:48-53`). Eligibility rules (ongoing only, self-invest ban, freeze on completion, max amount, refunds on cancellation) are inside the service and were not read in this pass. Mobile client max is 100,000 (`InvestmentRepository.ts:22`).

#### Q-41 — Are manual points writes bounded and idempotent? — `NEEDS_BACKEND_AUDIT`
- Routes: `POST /points/adjust` requires `requireActiveUser(UserRole.COORDINATOR)` (`points.routes.ts:48-53`); `POST /points/award` requires `requireActiveUser(UserRole.CORE)` (`:54`); `PATCH /points/rules/:id` coordinator (`:39-44`); `POST /points/users/:id/recalculate` coordinator (`:65-70`).
- Idempotency: both `AdjustBody` and `AwardBody` carry a `request_id` field constrained as a uuid (`points.schemas.ts:40-51,54-70`, typed `UserId`), so a client-supplied idempotency key is accepted on both.
- Podium double-pay guard: rules limited to seeded podium places (`points.service.ts:53`), controller returns `podium_conflicts` (`points.controller.ts:77`), and e2e asserts a second place conflicts `409` naming the standing place (`points.e2e.ts:322-324`), keyed `event.podium.1..3` (`points.e2e.ts:309`).
- Remaining: confirm `reason` is required non-empty on adjust (schema field check not done) and that every adjust writes an audit row.

#### Q-42 — Score-entry path for a non-bracket `LE` event — `ALREADY_SOLVED`
- Server: `PUT` and `POST /leaderboards/events/:ref/scores`, `requireAuth + requireActiveUser(UserRole.CORE)`, `SubmitScoresSchema` (`leaderboard.routes.ts:64-79`).
- Web UI exists: `ScoreEntryTable` (`web/src/components/leaderboard/ScoreEntryTable.tsx:71`) with service call at `:170`; mounted in `EventLeaderboardPanel` (`:400`, `key={scoring.id}`). It refuses draft events with a user-facing message (`ScoreEntryTable.tsx:33`) and shows save errors (`:179`). Score context comes from `getEventScoringContext` (`leaderboardService.ts:227`) and `submitEventScores` (`:277`).
- Registry claim of no score-entry UI is stale. Residual: confirm it is reachable for the non-bracket `LE` flow (panel composition is in `EventLeaderboardPanel.tsx:400`).

### G. Challenges & Strava (Q-43..Q-49)

#### Q-43 — How does a participant withdraw from an accepted challenge? — `CONFIRMED_GAP`
- Accept is open to any active user: `POST /:id/accept` uses `requireActiveUser(UserRole.GUEST)` (`challenge.routes.ts:85`).
- Withdraw requires CORE: `POST /participations/:id/withdraw` uses `requireActiveUser(UserRole.CORE)` (`challenge.routes.ts:61-65`).
- So a participant cannot self-withdraw; only staff can move the row out. Whether intentional is undocumented. Quota release / team-captain withdraw flows therefore have no client path.

#### Q-44 — Can a reviewer approve their own (or a teammate's) participation? — `ALREADY_SOLVED` (self-review is blocked)
- `mayReview(challenge, userId, role)` returns true if in `challenge.reviewers[]` or `rankOf(role) >= rankOf(CORE)` (`Backend/apps/challenge-service/src/challenges/participation.service.ts:403-405`).
- Self-review is blocked in `review()`: if `existing.member_user_ids.includes(actor.id)` → `403 cannot_review_own_participation` (`participation.service.ts:464-469`), with a comment describing the author→accept→approve self-payout path it closes.
- Reviewers are fetched live: `STAFF_ROLES` from the enum and `hasStaffMember` queries `User.exists` on live roles (`:407-413`); route uses `requireActiveUser(UserRole.GUEST)` so the actor document is live (`challenge.routes.ts:51-59`).
- Residual: a listed reviewer who is also a teammate of the submitter (not in `member_user_ids` themselves) is not blocked by this check — product rule TBD.

#### Q-45 — Is auto-approve abuse bounded? — `NEEDS_BACKEND_AUDIT`
- `auto_approve` requires proof: validation fails `auto_approve_needs_proof` when `!requires_proof` (`challenge.service.ts:108-110`); proof types required (`:111-113`); normalizer at `:55-69`.
- On submit, an auto-approve pays via `settleApproval` (`participation.service.ts:393-396`).
- Uniqueness: one participation per `{challenge_id, participant.id}` via unique index (`Challenge.ts:395`); unique member ids enforced on the row (`Challenge.ts:382`).
- Remaining: duplicate-proof detection, URL/text validation, max file/attempt bounds on resubmission.

#### Q-46 — Team challenge payouts & `max_participants` atomicity — `NEEDS_BACKEND_AUDIT`
- `member_user_ids` uniqueness validation and index at `Challenge.ts:382,396`; `hasStaffMember` reads `member_user_ids` (`participation.service.ts:411-413`).
- Remaining: fan-out keying per user, membership-change-after-accept semantics, atomic `max_participants` enforcement on accept. Not read in this pass.

#### Q-47 — Strava linking in a browser — `CONFIRMED_GAP`
- Return URL defaults to `config.strava.appReturnUrl || config.frontendUrl + '/settings/integrations'` (`Backend/apps/challenge-service/src/strava/strava.service.ts:80`).
- Web router has no `/settings/integrations` (`web/src/app/router.tsx:36-64`); unmatched paths fall to `* → /` (`:64`). So a browser Strava connect ends on the landing redirect, not a completion page.
- Unconfigured Strava returns `503 strava_not_configured` (`strava/tokens.ts:80`); upstream 429 is surfaced as `503 strava_rate_limited` with `retry_after` (`:103,190`).
- Resolution: launch Strava as mobile-only with a web message, or add the handoff route.

#### Q-48 — Is Strava activity proof server-validated? — `NEEDS_BACKEND_AUDIT`
- Only the OAuth/token side was verified (`strava.service.ts:80`, `tokens.ts:80,103`). Server-side ownership validation of a submitted activity URL, challenge-window checks, disconnect invalidation, and the token encryption key config were not read in this pass.

#### Q-49 — Is Strava in Launch 1 at all? — `CONFIRMED_GAP`
- Product/scope decision (spec excludes, timeline includes, GEMINI says built, checklist conditional — Stage 1 doc refs). Code is present including DB-touching token storage and a 503-when-unconfigured gate (`tokens.ts:80`).

### H. Announcements, notifications, push & WhatsApp (Q-50..Q-57)

#### Q-50 — Which delivery channels are in Launch 1? — `CONFIRMED_GAP`
- Product decision. Code supports in-app announcements (`announcement.routes.ts`), notifications inbox (`notification.routes.ts:31-42`), and push-token registration (`:35-36`). Whether Expo push and WhatsApp are turned on is a scope/ops decision, not settled in code.

#### Q-51 — Is push in or out? — `CONFIRMED_GAP`
- Backend push-token routes exist: `POST /notifications/push-token` and `DELETE /notifications/push-token` (`notification.routes.ts:35-36`), behind router-wide `requireAuth` (`:28`).
- Stage 1 records the push implementation files as untracked in the working tree and Firebase `google-services.json` still to do; that means a release from HEAD `7b7b5b2` would not carry push. Decide in/out; if out, hide permission prompt and consider gating/removing the routes.

#### Q-52 — Is audience scoping enforced on every read path? — `NEEDS_BACKEND_AUDIT`
- `audienceFilter(viewer)` builds `{ alive, status:'published', ...rankFilter(viewer.role), $or: [{audience.event_id:null}, {audience.event_id:{$in: viewer.confirmed_event_ids}}] }` (`Backend/apps/announcement-service/src/announcements/audience.ts:72-88`); `rankFilter` allows every `min_role` at or below the viewer's rank (`:60-62`); `confirmedEventIds` is a live lookup (`:38`).
- The filter is used by the list path (`announcement.service.ts:351` non-admin branch, `:423` author grouping). Direct-by-id `getAnnouncement` comment/check at `:595` shows published/archived branch — must verify it applies `audienceFilter`, not just status, and that `/heads` (`announcement.routes.ts:32`, `optionalAuth`) uses the same filter. `GET /announcements/:id` is `optionalAuth` (`:110`).
- Remaining: confirm both direct-read paths and unread-count (`announcement.routes.ts:33-34`) use `audienceFilter`, and that registration/role changes take effect on the next read (implied by live `confirmedEventIds`/rank, needs test).

#### Q-53 — Can read/unread state diverge? — `NEEDS_BACKEND_AUDIT`
- Mechanism verified in `Backend/apps/announcement-service/src/announcements/reads.ts`:
  - `READ_IDS_CAP = 200` enforced by Mongo `$slice: -200`, not read-modify-write (`:16-17,41`).
  - `read-all` sets watermark `announcements.last_seen_at = now` (`:21-23`).
  - Per-card read: `$addToSet` guarded by `$ne`, with `$slice` in the same update (`:29-41`).
  - Unread count: everything published after `last_seen_at` minus individually opened ids (`:51-60`).
  - Comment at `:73`: at the 200 cap an old entry falls off `read_ids`, but the watermark still covers it.
- Remaining: verify agreement between unread-count and list under scheduled publish, archived/deleted items, and back-dated publish (if publish sets `published_at` in the past it would be below the watermark and count as read). Needs tests.

#### Q-54 — Which job enforces the 4-month active / 12-month archive retention? — `ALREADY_SOLVED`
- `announcement-service/src/scheduler/tick.ts`:
  - archive by `expires_at` (`:61-63`, `status: 'archived'`).
  - purge archived past expiry (`:67-70`).
  - purge soft-deleted draft/scheduled items that never get `expires_at` (`:72-79`).
  - returns counts `{ archived, purged }` (`:82-83`).
- Residual: cadence/owner and exact 4/12-month constants live in the model/service (not verified here); direct-ID readability of archived items depends on the Q-52 check.

#### Q-55 — WhatsApp feasibility — `NEEDS_BACKEND_AUDIT`
- Not re-verified in this pass. Stage 1 says `whatsapp.ts` header states Cloud API has no group-posting endpoint and the owner decision was post-MVP. Need to read the provider file + any settings toggle in mobile (`settings.notifications.whatsapp`, spec:643) before classifying. Code elsewhere has no WhatsApp route in the gateway prefix list observed.

#### Q-56 — Notification fan-out at 400 — `ALREADY_SOLVED` (batching + dedupe verified)
- `INSERT_BATCH = 500` (`Backend/apps/notification-service/src/notifications/notification.service.ts:122`) and insertion loops in 500-row slices (`:136-137`).
- `dedupe_key` on the input (`:78`) with a `(dedupe_key, user_id)` unique index collision handled (`:36,48`); delivery-cleanup by `dedupe_key` (`:176-179,197`).
- Residual: push retry/provider timeout duplicate behaviour is a runtime test.

#### Q-57 — Do Announcements/Home live-refresh via silent push? — `NEEDS_FRONTEND_AUDIT`
- Stage 1 says no silent-push handler is documented and `mobile/src/notifications/` is untracked. Needs a mobile-side read of the notification handler and screen focus/refresh behaviour.

### I. Media & moderation (Q-58..Q-61)

#### Q-58 — Does any public `/uploads/*` path expose pending or private files? — `NEEDS_BACKEND_AUDIT`
- Static serving is `express.static(UPLOAD_DIR, { dotfiles: 'ignore', ... })` mounted at `/uploads` (`Backend/apps/media-service/src/index.ts:30-40`). Pending lives under `UPLOAD_DIR/.pending` (`Backend/apps/media-service/src/storage/storage.ts:22`). With `dotfiles: 'ignore'`, dot-prefixed segments are not served, which covers `.pending` / `.private` **as long as** the private tree lives under a dot-prefixed directory.
- Per-item route `GET /media/:id/file` uses `requireAuth` only at the route (`media.routes.ts:69`) — owner/admin authorisation for pending items must be in `getMediaFile`. Not verified here.

#### Q-59 — What happens at the disk ceiling? — `ALREADY_SOLVED`
- Size limits: image 10 MB, video 50 MB (`storage.ts:24-25`); total upload root cap 20 GB (`UPLOAD_MAX_TOTAL_BYTES`, `:29`) and 500 MB free-disk guard (`UPLOAD_MIN_FREE_BYTES`, `:28`); the total check is `(row?.total ?? 0) + incomingSize > UPLOAD_MAX_TOTAL_BYTES` (`:41`).
- Per-user pending cap: `MAX_PENDING_ITEMS = 20`, `MAX_PENDING_BYTES = 200 MB` (`media.service.ts:51-52`), and overflow returns **429 `pending_quota_exceeded`** with `{max_items, max_bytes}` (`:181-182`).
- Residual: the exact error code when the global 20 GB cap is hit (read the throw at storage.ts after `:41`) and whether any pruning exists.

#### Q-60 — Who moderates and to what SLA? — `NEEDS_BACKEND_AUDIT`
- Pending cap constants exist (`media.service.ts:51-52,181-182`); all writes take `requireActiveUser` per the router comment (`media.routes.ts:18-20`), uploads are `requireAuth + requireActiveUser()` (`:26-36`), album create/moderation are CORE+ (`:40-43,57-60`).
- Remaining: read the auto-approve rule (CORE+ auto-published vs others pending), the "moderates" scope helper, rejected-upload re-submission path, and named moderator/SLA (ops).

#### Q-61 — Media lifecycle gaps (likes/files/reports) — `CONFIRMED_GAP`
- No report endpoint exists in media routes (`media.routes.ts:26-81` lists upload, albums, like, file, get, patch, delete, list — no `report`); search for `report` inside `Backend/apps/media-service/src/media/*.ts` returned 0 matches.
- So any "report link" in the media viewer has no backend; route it through Feedback or remove the UI. Deletion cleanup of likes/files/gallery refs still to audit (`DELETE /media/:id` at `media.routes.ts:78`).

### J. Feedback & contact (Q-62..Q-64)

#### Q-62 — Is ticket-number lookup safe for anonymous users? — `ALREADY_SOLVED`
- Ticket format: prefix `BG-`, 8 chars from a 28-symbol alphabet (`23456789BCDFGHJKMNPQRSTVWXYZ`), generated with `crypto.randomInt` → 28^8 ≈ 2^38.5 (`Backend/apps/feedback-service/src/feedback/ticketNo.ts:8-15,19-25`). Lookup param is validated against a strict anchor regex (`ticketNo.ts:29`).
- Throttle: `FEEDBACK_RATE_PER_HOUR = 5` (`Backend/packages/shared/src/models/Feedback.ts:178`), enforced in the service (`feedback.service.ts:116`); selfcheck proves the 6th ticket in an hour is refused (`feedback.selfcheck.ts:106-113`).
- Routes: `POST /feedback` and `GET /feedback/:ticket_no` are `optionalAuth` (`feedback.routes.ts:23,55`), which is the designed anonymous access; the ticket number is the credential (`:53` comment).
- Residual: confirm the lookup route's throttle is also applied per ticket/IP (the service check at `:116` is a submit-side per-subject hourly count; a GET throttle, if any, is separate).

#### Q-63 — Does feedback email delivery work in production, and how is failure visible? — `ALREADY_SOLVED` (stub claim stale)
- `FeedbackMailer` uses nodemailer lazily via `config.smtp.host`; if SMTP is unset it only `console.warn`s and returns, so a ticket still succeeds (`Backend/apps/feedback-service/src/feedback/mailer.ts:6-8,25-30`).
- Dev/test prints the receipt to console (`mailer.ts:52-59`); staff response email exists (`:65-76`). Send failures log ticket number + error kind only, no addresses (`:31-37`).
- Residual: whether a quota rejection is surfaced to staff (it is only a console error) and the shared Brevo quota plan — backend/ops follow-up.

#### Q-64 — What is the staff workflow and privacy model? — `NEEDS_BACKEND_AUDIT`
- Route floors: list/tickets and both `PATCH` handlers are `requireAuth + requireActiveUser(UserRole.CORE)` (`feedback.routes.ts:29-51`); the user's own list is `GET /feedback/me` (`:26`); contact-submit route is `optionalAuth` (`:59`). Web permission `feedback.view` floor core (`web/src/services/permissions.ts:29`).
- Remaining: assignment/ownership fields, official-response flow, SLA, anonymous-ticket reply handling, email anonymisation on user deletion.

### K. 400-user campus scale & operations (Q-65..Q-73)

#### Q-65 — What stops anonymous auction spectators behind campus NAT from getting 429? — `CONFIRMED_GAP`
- Limiter: `limit: (req) => (!req.user?.id && isAuctionLiveRead(req) ? 1200 : 100)` per minute (`Backend/src/gateway/rateLimit.ts:138-148`), keyed per user when signed in and per IP when anonymous (`:147`).
- 400 guests × 30 polls/min (2 s cadence) = 12,000 req/min from one NAT IP vs 1,200 → 10× over cap. No edge cache or auth requirement exists in the gateway. Confirmed arithmetic gap; fix is a design choice (auth-for-live-read, per-device key, raise cap with load test, or static edge cache).

#### Q-66 — How many gateway instances run? — `CONFIRMED_GAP`
- Limiter default store is in-memory; the code's own comment says limits are per gateway instance and names the upgrade path — `rateLimit.ts:9-10` ("ponytail: the default in-memory store, so limits are per gateway instance. Fine at one instance; …"). Other buckets: auth 5/15m (per account+IP), IP ceiling 150/15m (`:92-94`), refresh 400/min/IP (`:129-130`), general 100/min/user (`:138-148`).
- No shared store config was observed. Launch 1 must pin one gateway instance or move the store to Redis; neither is documented (ops decision).

#### Q-67 — Is the 750 ms cache plus scheduler safe with more than one event-service instance? — `NEEDS_BACKEND_AUDIT`
- Cache is explicitly per-process (`auction/cache.ts:10,22-23`); scheduler ticks are CAS-safe by comment (`scheduler.ts:24-26`), with the LOT tick running every 2 s (`:29`).
- Topology is the unknown (compose/production files not compared here). Backend auditor/DevOps: confirm single event-service container or quantify spectator staleness with N instances.

#### Q-68 — Does a loaded Home + live-auction screen stay under 100 req/min per user? — `NEEDS_FRONTEND_AUDIT`
- Cap verified (`rateLimit.ts:142-143`). Client worst-case request count needs a mobile-side tally including the `findMyGlobalRank` page walk (up to 5 requests of `limit=100`, `LeaderboardRepository.ts:31-40`), live-auction poll (`AuctionRepository.ts:7` says poll ~2 s), bracket polls, plus home card calls.

#### Q-69 — Launch-day email onboarding throughput — `CONFIRMED_GAP`
- Ops decision (Brevo 300/day vs 400 users; Stage 1 doc refs). Code-side: every auth code email goes through nodemailer (`mailer.service.ts:34-42`), there is no queue/stagger logic in the inspected code, so throughput is entirely the provider's quota.

#### Q-70 — Real infrastructure measurements — `CONFIRMED_GAP`
- Ops/measurement question. Repo has compose files (`Backend/docker-compose.yml`, `Backend/docker-compose.fake.yml`) and CI workflows (`.github/workflows/backend-ci.yml`, `deploy-staging.yml`, `deploy-production.yml`) but no load/soak or restore rehearsal evidence was verified here.

#### Q-71 — What inconsistency window does the Redis pub/sub bus accept? — `CONFIRMED_GAP`
- Code-side sweeps: leaderboard replay `REPLAY_MS = 5 * 60_000` (`sweeps.ts:11`); auction expired lots settle from DB on the 2 s tick (`scheduler.ts:29`); registration seat reconcile every 5 min with 10 min grace (`scheduler.ts:31-32`). The accepted inconsistency window is a design sign-off, not code-settled; Stage 1's Redis restart question is answered for auctions by the 2 s DB-settle tick but not for points/notifications.

#### Q-72 — What is the real value of `TRUST_PROXY_HOPS` in production? — `CONFIRMED_GAP`
- Code applies it at the gateway only: `if (config.trustProxyHops > 0) app.set('trust proxy', config.trustProxyHops)` (`Backend/src/index.ts:37-40`); domain services behind it hard-set `trust proxy: 1` (comment at `:37-38`).
- GEMINI says 1 default / 2 behind Cloudflare; checklist says untrusted proxy; compose/Caddy topology not verified here. This is a deployment decision + two-IP spoof test. Risk: auth IP bucket (`rateLimit.ts:92-94`) and anonymous auction bucket both key on `req.ip`, so a wrong hop count breaks both.

#### Q-73 — Can the launch build be produced from committed `dev` HEAD `7b7b5b2` alone? — `CONFIRMED_GAP`
- Stage 1's working-tree state (34 modified, 5 untracked) and the untracked push files mean HEAD alone lacks them (`GEMINI.md:30`). CI presence verified by directory listing only (`.github/workflows/backend-ci.yml`, `deploy-staging.yml`, `deploy-production.yml`), not their contents; whether they target current paths/Mongo is unverified. No clean-checkout build was run here.

---

## 3. Stage 1 gap table — verification status from this pass

| Gap | Stage 2 status | Verified note |
|---|---|---|
| G-01 | Confirmed (decision) | See Q-01. |
| G-02 | Carried from Stage 1 (docs) | Q-02. |
| G-03 | Partially re-verified | Mailers are real nodemailer (Q-63); web `/auth/callback` route exists (`router.tsx:40`). Rest of checklist claims not re-audited. |
| G-04 | Confirmed, reframed | Backend registration is 2-step code (`auth.routes.ts:30-33`); legacy token `/verify-email` still present (`:41-43`); mailer sends code (`mailer.service.ts:34-42`). Q-07. |
| G-05 | Partially re-verified | Backend Google routes exist (`auth.routes.ts:72-74`); mobile has `google_oauth_not_configured` error mapping (`AuthRepository.ts:95`); web Login has no Google button; web callback route exists. Q-05/Q-06. |
| G-06 | Re-verified | `503 sms_not_configured` in production (`auth.service.ts:1210-1213`); no event/registration gate on `is_phone_verified`; UI env-gated (`phone-otp.tsx:14`). Q-09. |
| G-07 | Re-verified | `RequireAuth.tsx:5` allows member; `permissions.ts:18-54` has floors; `UserRole` has 6 values (`User.ts:15-21`) — no `admin`/`referee`; founder-only coordinator grant (`user.service.ts:344-366`); TOTP absent (Q-11). Q-10/Q-11/Q-23. |
| G-08 | Re-verified | `requireRole` reads `req.user.role` claim (`requireRole.ts:20-30`); policy documented at `requireActiveUser.ts:5-12` and `points.routes.ts:23-25`; 5 token-policy point reads enumerated. Q-12. |
| G-09 | Carried from Stage 1 (docs) | Not re-read here. |
| G-10 | Carried from Stage 1 (docs) | Not re-read here. |
| G-11 | Partially re-verified | Some Stage 1 "missing" paths are present: `/leaderboards/events/:ref` (`leaderboard.routes.ts:22`), `/leaderboards/events/:ref/me` (`:41-46`), score entry (`leaderboard.routes.ts:64-79`, `ScoreEntryTable.tsx`). Rest of registry §4 not re-checked. |
| G-12 | Confirmed, narrowed | Only `points_table` leaks into bracket-unrenderable territory via web create (Q-30); `double_elim`/`elim_after_n` are hidden from selectable list (`event.ts:155`). |
| G-13 | Confirmed | Q-35 (`LeaderboardRepository.ts:27-40`, no `/global/me`). |
| G-14 | Confirmed | Q-26 (cache per-process), Q-66 (limiter per instance). |
| G-15 | Confirmed | Q-65 (1200/min/IP vs 12,000 needed). |
| G-16 | Confirmed | Q-24 (`auction.service.ts:849-852,902`). |
| G-17 | Confirmed | Q-18 (`scheduler.ts:10-14`). |
| G-18 | Confirmed | Q-15 (`Event.ts:335`). |
| G-19 | Needs backend audit | Q-37 (`ledger.ts` owner read not completed). |
| G-20 | **Downgraded / resolved** | Ticket entropy + regex + 5/hr submit throttle verified (Q-62). Residual: GET throttle check. |
| G-21 | **Partially resolved** | Self-review blocked (`participation.service.ts:464-469`); withdraw CORE-only remains real (`challenge.routes.ts:61-65`); auto-approve proof pair enforced (`challenge.service.ts:108-113`). Q-43/Q-44/Q-45. |
| G-22 | Confirmed | Q-47 (`strava.service.ts:80`; `router.tsx:36-64`). |
| G-23 | Needs backend audit | Q-55 — not re-read this pass. |
| G-24 | Confirmed (artefact) | Q-51; push-token routes exist (`notification.routes.ts:35-36`), working-tree/untracked status per Stage 1. |
| G-25 | Confirmed (ops) | Q-69. |
| G-26 | Confirmed | Q-72 (`Backend/src/index.ts:37-40`). |
| G-27 | Confirmed (artefact) | Q-73. CI file names exist; contents not checked. |
| G-28 | Carried from Stage 1 (docs) | Not re-read here. |

---

## 4. Prioritized work orders

### Work Order A — Backend Auditor (read-only deep verification; highest-risk first)

1. **A-1 — Limiter & cache topology (P0).** Confirm single-gateway / single-event-service assumption or quantify:
   - `Backend/src/gateway/rateLimit.ts:9-10` in-memory store; `:92-94,129-130,138-148` buckets.
   - `Backend/apps/event-service/src/auction/cache.ts:10,22-23` per-process cache; `Backend/apps/event-service/src/events/scheduler.ts:24-32` CAS tick claims.
   - Check `Backend/docker-compose.yml` / deploy workflows for replica counts. Resolves Q-26/Q-66/Q-67.
2. **A-2 — `requireRole` vs `requireActiveUser` route inventory (P0/P1).** Enumerate all 7 `requireRole(` call sites in `Backend/apps/**/*.routes.ts`; confirm none is a write; record the 5 known point reads (`points.routes.ts:38,58-64,71-76,77-82`). Resolves Q-12.
3. **A-3 — Anonymous auction-read NAT maths (P0).** Verify `isAuctionLiveRead` scope in `rateLimit.ts` and whether any route-level cache/edge layer exists; confirm the 1,200 vs 12,000 arithmetic holds for all live-read paths. Resolves Q-65.
4. **A-4 — Auction quota + timer + settle semantics (P0/P1).**
   - 3/7 quota race (`auction.service.ts:844-852,901-904`) — decide CAS counter vs single-OC control (Q-24).
   - Bid timer restart on every bid and expiry gap (`:558-568`; `scheduler.ts:29`) — write/read a selfcheck for T-0.1/T+0.1 and pause/resume timer reset (`:384-411`) and paused close (`:413-436`). Resolves Q-25/Q-29.
   - Purse idempotency (`:605-623`) — prove retry-debit-once and refund-once. Q-28.
   - Cancel-while-live: read the cancellation path (`EventCancelled`) for sold lots. Q-20.
5. **A-5 — Public/private media + registration file auth (P0/P1).**
   - Read `getMediaFile` (`media.routes.ts:69`) for owner/admin check on pending items; verify `express.static` dotfiles ignore (`media-service/src/index.ts:30-40`) covers `.private` too. Q-58.
   - Read `downloadFileHandler` (`registration.controller.ts:41`, route `registration.routes.ts:72-79`) for owner/admin check; Q-21.
   - Global disk-cap error and any pruning (`storage.ts:41` onward). Q-59 residual.
6. **A-6 — Registration seat / ticket races (P1).** `event.service.ts:475-539` reserveSeat and promote-vs-reconcile against `scheduler.ts:29-32`; Q-16. `Team.ts` lock/under-min behaviour, Q-17. Event-level admin coverage per route, Q-19. Media moderation scopes, Q-60.
7. **A-7 — Points & ledger authority (P1).**
   - Locate the writer(s) of `users.points_balance` (`points-service/src/points/ledger.ts` vs user-service) and reconciliation (`points.routes.ts:65-70`). Q-37.
   - `AdjustBody.reason` non-empty + audit row; `PATCH /points/rules/:id` audit/versioning. Q-41/Q-38 residual.
   - Leaderboard 5 s debounce/eviction (not found in `sweeps.ts:11` which is the 5-min replay) — find actual cache and staleness. Q-36.
8. **A-8 — Announcements direct-ID scoping + read-state edges (P1).** `getAnnouncement` (`announcement.service.ts:595`, route `announcement.routes.ts:110`), `/heads` (`:32`), unread-count (`:33`) all use `audienceFilter` (`audience.ts:72-88`)? Back-dated publish vs `last_seen_at` (`reads.ts:51-60,73`). Q-52/Q-53.
9. **A-9 — Challenges & Strava (P1/P2).**
   - Auto-approve proof validation and resubmission bounds (`challenge.service.ts:108-113`, `participation.service.ts:393-396`); team payout fan-out and `max_participants` accept atomicity; Q-45/Q-46.
   - Strava proof ownership validation, disconnect invalidation, token key config, `whatsapp.ts` header and push provider status (`strava/tokens.ts:80,103,190`; `strava.service.ts:80`). Q-48/Q-55/Q-51.
10. **A-10 — Bracket generation & match state (P1/P2).** Bye allocation and seeding determinism (`generate.ts:51-61,107,140-141,177`; `bracket.service.ts:138-152`), roster_finalizes gating and regenerate/delete behaviour, match `ongoing`/`cancelled`/forfeit paths (`match.service.ts:44,85-87,126-146`). Q-31/Q-32/Q-33.
11. **A-11 — Feedback GET throttle & failure surfacing (P2).** Confirm lookup throttle per ticket/IP, and whether SMTP/quota failures are visible to staff (now only console, `feedback/mailer.ts:31-37`); staff workflow fields. Q-62 residual/Q-63 residual/Q-64.
12. **A-12 — Investment contract (P2).** `InvestPointsSchema` `request_id` requirement, `409 request_in_flight`, eligibility rules (ongoing, self-invest, freeze, max). Q-39/Q-40.

### Work Order B — Web & Mobile Frontend Auditors

1. **B-1 — Missing web routes (P0).** `web/src/app/router.tsx:36-64` lacks `/verify-email`, `/reset-password`, `/settings/integrations`; add or explicitly declare web signup email-only/mobile-only. Q-08/Q-47.
2. **B-2 — Unsupported format leak (P0).** `web/src/types/event.ts:155` includes `points_table` in selectable formats while bracket 422s (`bracket.service.ts:59-63`); decide hide vs support; surface server `format_not_supported` message in `GenerateBracketModal.tsx` (current seeding state at `:41`, call at `:51`). Q-30/Q-31.
3. **B-3 — Member-visible forbidden actions (P1).** Audit each web page component under `web/src/pages` against `web/src/services/permissions.ts:18-54`; `RequireAuth.tsx:5,23` admits member. Q-10.
4. **B-4 — Mobile Google + phone surfaces (P1).** `AuthRepository.ts:90-95` Google error map; `phone-otp.tsx:14` env gate. Verify Android build flow or hide button. Q-06.
5. **B-5 — Mobile rank cliff (P1).** `LeaderboardRepository.findMyGlobalRank` (`:27-40`) returns `null` at rank >500; check render as "Unranked" and stop using the page walk where a direct route would do. Q-35.
6. **B-6 — Request budget audit (P1).** Count cold-launch Home + live auction + bracket polling vs 100/min/user (`rateLimit.ts:142-143`): includes 5×`limit=100` page walk, 2 s auction poll (`AuctionRepository.ts:7`), 10 s bracket polls. Q-68/Q-34.
7. **B-7 — My Bids client fetch (P1).** `mobile/screens/events/my-bids.tsx:32-39,45-61` consumes complete lot list from `AuctionRepository.lots` (`:13-16`); coordinate with Work Order C on pagination/C-2. Q-27.
8. **B-8 — Push / silent-refresh handler (P2).** Verify mobile notification handler + focus refresh (Q-57), and whether push permission prompt / push-token registration is hidden when push is out (Q-51).
9. **B-9 — Confirmed already built — do not schedule work:** score entry (`ScoreEntryTable.tsx:71`, `EventLeaderboardPanel.tsx:400`), web Google callback route (`router.tsx:40`, `AuthCallback.tsx`). Q-42/Q-06.

### Work Order C — Cross-Layer Contract Verifier

1. **C-1 — Auth contract (P0).** Reconcile: two-step code registration (`auth.routes.ts:30-33`, `auth.controller.ts:36-37`, `mailer.service.ts:34-42`) vs legacy `/verify-email` token route (`auth.routes.ts:41-43`) vs checklist text vs missing web verify/reset pages (`router.tsx:36-64`). Produce one sign-in/verify/reset matrix per platform. Q-05/Q-07/Q-08.
2. **C-2 — Investment idempotency parity (P0).** Compare mobile durable `request_id` (`InvestmentRepository.ts:10-36`) with web (`leaderboardService.ts` only has adjust request_id at `:447`) and server `InvestPointsSchema` (`leaderboard.routes.ts:55-62`). Decide whether web invests at all. Q-39.
3. **C-3 — Auction lots shape (P1).** `AuctionRepository.lots` returns a plain array (`:13-16`, used as full list in `my-bids.tsx:32-39`) vs server `QueryLotsSchema`/`listLots`; pin response envelope + pagination. Q-27.
4. **C-4 — Stale registry/API doc reconciliation (P1).** Stage 1 G-11: registry §4 lists paths that now exist in a different shape or exist already (`leaderboard.routes.ts:22,41-46,64-79`); registry says no score-entry UI but `ScoreEntryTable` is wired (`EventLeaderboardPanel.tsx:400`). Rewrite §4 after re-verification. Q-42/Q-30.
5. **C-5 — Scope contract for contested features (P1).** Translate Stage 1 gaps into one signed per-feature list (teams, auctions, challenges, Strava, WhatsApp, push, score entry) and stamp each against the code paths cited in this matrix. Q-01/Q-14/Q-49/Q-50/Q-51.
6. **C-6 — Role capability matrix (P1).** Produce the single table from real enum values (`User.ts:15-21`) covering web floors (`permissions.ts:9-54`), route floors (`event.routes.ts`, `points.routes.ts`, `challenge.routes.ts`, `auction.routes.ts`, `match.routes.ts`, `announcement.routes.ts`) and the founder-only coordinator grant (`user.service.ts:344-366`). Q-10/Q-11/Q-12/Q-23.
7. **C-7 — Release-artefact baseline (P0 for go/no-go).** Pin downstream work to a committed tree (HEAD `7b7b5b2` + the dirty working-tree items, Q-73), then re-run CI from clean checkout and verify workflow files (`.github/workflows/backend-ci.yml`, `deploy-staging.yml`, `deploy-production.yml`) against current `Backend/` paths. Q-73.
8. **C-8 — Ops decisions to close before sign-off (P0/P1).** `TRUST_PROXY_HOPS` value with test two client IPs (`Backend/src/index.ts:37-40`, Q-72), single-instance gateway/event-service statement (Q-66/Q-67), email provider throughput/fallback (Q-69), load/restore evidence (Q-70).
