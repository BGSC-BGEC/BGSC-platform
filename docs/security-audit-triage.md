# Security audit triage

**Date:** 2026-11-23
**Input:** the team's static security audit of the backend, web and mobile clients
**Method:** each medium finding was re-checked against the current code on `start`, and `npm audit --omit=dev` was run in `Backend/`. Nothing was exploited against a running stack and no code was changed.

## TL;DR

- **The audit holds up.** There are no critical findings. The base hardening is solid: the gateway is the only public port, JWTs are pinned to HS256, writes re-check the live role, inputs go through zod validation, upload types are checked from their bytes, and the bus is signed.
- **Fix now (5 items, all small):**
  - sign-up takeover (#1)
  - demoted staff keeping event admin (#2)
  - uncapped event points (#3)
  - vulnerable dependencies (#7)
  - dead CI (#8)
- **Owner decision (1 item):** can event admins compete in their own events (#6)?
- **Defer or accept:** everything else. These findings are either already covered by audit logging, need an attacker who already holds an internal secret, or cost far more to fix than they reduce risk.

## Decision summary

| # | Finding | Verdict | Action | Size |
|---|---|---|---|---|
| 1 | Re-registration overwrites a pending sign-up's password | **Confirmed** | Fix now | S |
| 2 | Demoted staff keep event-admin rights | **Confirmed** | Fix now | XS |
| 3 | `points_pool` values have no upper bound | **Confirmed** | Fix now | XS |
| 4 | Coordinator can adjust their own points | Confirmed, low impact | Optional guard | XS |
| 5 | Challenge payout trusts the bus payload | Confirmed, needs a leaked secret | Defer | S |
| 6 | Event admins can score or win their own events | Product question | Owner decision | S–M |
| 7 | Vulnerable dependencies | **Confirmed, list incomplete** | Fix now | XS |
| 8 | CI and staging deploy never trigger | **Confirmed** | Fix now | S |
| 9 | Web tokens in localStorage, no CSP | Hardening only | Defer (CSP optional) | L |
| Low | Nine minor items | Mostly accept | See below | — |

---

## Fix now

### 1. Account takeover during sign-up (outsider-exploitable)

**Where:** `Backend/apps/auth-service/src/auth/auth.service.ts`, `register()`

**Confirmed.** `register()` upserts the pending row by email and `$set`s `password_hash`, `username` and `full_name` on every call. The attack:

1. The victim signs up and receives a code.
2. Within 10 minutes the attacker submits the same email with their own password. The row is overwritten and a new code is mailed to the victim.
3. The victim enters the newest code. `verify` creates the account with the attacker's password and logs the victim in, so they notice nothing.
4. The attacker logs in later with their own password.

The attacker needs only the victim's email address and the timing. This is the only finding an outside attacker can use, so it goes first.

**Fix:** if a live (unexpired) pending row already exists for the email, rotate and resend the code but keep the stored password hash, username and name. Someone who mistyped their password can finish sign-up and then use password reset, or wait for the row to expire.

**Check:** register A with password P1, re-register A with P2, verify with the latest code, then confirm a login with P1 succeeds and a login with P2 fails.

### 2. Demoted staff keep admin rights over their events

**Where:** `Backend/packages/shared/src/access/eventAdmin.ts`, `isEventAdmin()`

**Confirmed.** `isEventAdmin` grants admin to `created_by`, to anyone in `core_admins`, or to coordinator and above. It sets no minimum rank. Only event-service applies a core floor, and only on one read path (`hasAdminRead`). Registration, leaderboard and bracket services all use the bare check.

A core member who is later demoted to user therefore keeps the ability to:
- read every registrant's answers and ID-proof files
- confirm or reject registrations and lock teams
- submit scores and report bracket results

People leaving the club makes this a realistic scenario, not a hypothetical one.

**Fix:** one line in the shared function that requires `rank(actor.role) >= rank('core')`. Every service goes through this function, so one change covers them all. Cleaning up `core_admins` when a role changes isn't needed because the floor already covers it.

**Check:** extend the existing assertions in `event-service/src/selfcheck/event.selfcheck.ts` so that a creator with role `user` is not an admin.

### 3. Uncapped event points

**Where:** `Backend/apps/event-service/src/events/event.schemas.ts`, `points_pool`

**Confirmed.** `participation` and `sponsor_bonus` are only `nonnegative()`, and `podium_multipliers` are only `positive()`. Points-service pays `points_pool.participation` directly through `resolve()`, which doesn't clamp the value. A core member could create an event with `participation: 1e12`, register for it, and get credited when attendance is marked.

**Fix:** add `.max()` to `participation`, `sponsor_bonus` and each multiplier, plus `.max()` on the multiplier array's length. The product owner should pick the exact limits. Suggested starting values: participation ≤ 1000, multipliers ≤ 10.

The audit also suggested blocking self-attendance. That's skipped because with the cap in place the remaining abuse is small and shows up in the audit log.

### 7. Vulnerable dependencies

**Where:** `Backend/package-lock.json`

**Confirmed. The audit's list was incomplete.** Current `npm audit --omit=dev` output:

| Package | Installed | Severity | Relevance |
|---|---|---|---|
| body-parser | 2.3.0 | high | DoS through a compressed body. Reachable without login on every JSON route. **Main one.** |
| follow-redirects | 1.16.x | high | Credential headers can leak across redirects. *Not in the original audit.* |
| mongoose | 9.9.5 | high | Prototype-pollution and sanitizeFilter advisories. Hard to reach here, but cheap to clear. |
| ip-address | ≤10.7.3 | moderate | Subnet check and parsing DoS. *Not in the original audit.* |
| nodemailer | 9.1.1 | high | The advisory is cross-tenant SMTP credential reuse. We run one SMTP transport, so it doesn't apply to us. |

**Fix:** run `npm audit fix` in `Backend/` and rerun the self-checks. Nodemailer 9 → 10 is a major version bump. Do it as a separate change because mail is already a launch blocker, and test the verification and reset mails afterwards.

### 8. CI and staging deploy never run

**Where:** `.github/workflows/backend-ci.yml` and `.github/workflows/deploy-staging.yml`

**Confirmed.** Both workflows filter on `backend/**` and use `working-directory: backend`, but the directory is `Backend/`. GitHub path filters are case-sensitive, so neither workflow has ever triggered. The CI job is also stale: it starts a Postgres service and sets `DATABASE_URL` for Postgres, but the stack runs on MongoDB and Redis. That is why the `npm audit` gate never caught finding 7.

**Fix:**
- correct the paths and working directories
- replace the Postgres service with Mongo and Redis
- add `permissions: contents: read`

Pinning Actions to commit SHAs can wait.

---

## Needs an owner decision

### 6. Event admins scoring or winning their own events

**Where:** leaderboard `submitScores`, bracket `reportResult`, points `payPodium`

Nothing stops an event's admin from also registering for it, and then scoring themselves or reporting their own results. On bracket events, podium payouts aren't checked against the bracket's actual champion.

**This is a product rule, not a code bug.** In a small club, core members may well run and play in the same event. Two questions for the owner:

1. Can an event admin also be a participant in that event?
2. If yes, does a second admin have to enter that person's score or result?

The podium-versus-bracket-champion check is worth adding whatever the answer, since it's a pure data-consistency check.

---

## Defer or accept

### 4. Coordinator self-adjustment
`adjust()` doesn't compare `user_id` with `actor.id`. Each call is capped at ±100k, and every adjustment is written to the audit log. Coordinators are the second-highest trust tier. Detection through the audit log is enough for now. A one-line `user_id !== actor.id → 403` guard is harmless if anyone wants it.

### 5. Challenge payout trusts the bus payload
`creditChallenge` pays `member_user_ids` and `award_points` straight from the message. Exploiting this requires `INTERNAL_API_TOKEN`, and anyone holding that token can already call `/internal/*` directly, so the change wouldn't reduce real risk. **Defer.** Later, for consistency with the other consumers, load the participation record, require `approved`, and pay from its stored snapshot. Per-service bus keys are the real long-term fix, and they're a separate project.

### 9. Web tokens in localStorage, no CSP
No XSS sink exists in the web app today. Moving the refresh token into an HttpOnly cookie means reworking auth across the gateway, auth-service and the web client, which is too large for the risk. **Defer.** A basic CSP header at the gateway is cheap and worth adding if someone has time.

### Low-severity items

| Item | Decision | Reason |
|---|---|---|
| Account enumeration through the 409 on `/auth/register` | Accept | Intentional and documented in `register()`. The sign-up UX depends on it. |
| No per-account login lockout | Accept | The per-IP limit plus bcrypt is proportionate at our scale. Revisit if credential stuffing shows up. |
| Avatars keep EXIF/GPS data | **Do if cheap** | Users are students, so their location is real privacy exposure. Re-encode the upload if an image library is already installed; otherwise defer. |
| 15-minute stale role on some admin reads | Accept | Reads only, bounded by the access-token TTL. Finding 2 covers the write side. |
| Captain sets their own budget / `purse_total` uncapped | Accept for now | Same family as #6. Add a `.max()` alongside the #3 caps if convenient. |
| Registrants see admin-filled answers on their own submission | Accept | Low sensitivity. Revisit if admin-only fields start carrying internal notes. |
| `/contact` notifies every staff member, limited per IP only | Defer | Add a global cap if spam appears. |
| mongo-express runs with auth disabled | Accept | Bound to loopback, and only starts with the `tools` profile. |
| Actions pinned by tag, not SHA | Defer | Do it after #8 is working. |

---

## Proposed order

1. **#8 + #7:** fix the CI paths and Mongo/Redis job, then run `npm audit fix`. This turns the gate back on and closes the body-parser DoS.
2. **#1:** stop re-registration from overwriting a pending sign-up.
3. **#2:** core floor in shared `isEventAdmin`.
4. **#3:** caps on `points_pool`, once the owner confirms the limits.
5. **#6:** take the questions to the owner and implement whatever they decide.
6. **Later:** nodemailer 10 upgrade, avatar EXIF strip, CSP header, #5 consistency fix, SHA-pinned Actions.

Steps 1–4 are four small, independent changes, and each can ship on its own.

## Scope and limits

- Static review only. No live exploitation.
- Business rules in individual web and mobile screens weren't traced.
- Bus integrity still depends on one shared `INTERNAL_API_TOKEN` across all services.
- Already checked and fine:
  - auth codes and refresh-token rotation
  - Google OAuth (state, PKCE, exchange code)
  - Strava linking and token encryption
  - object-level access across services
  - protected fields blocked by zod
  - NoSQL and regex injection
  - upload handling
  - race safety in auctions, seats and the ledger
  - container and deploy config
  - no secrets in git history
