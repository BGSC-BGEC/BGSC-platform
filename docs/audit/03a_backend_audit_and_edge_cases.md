# 03a — Backend Audit and Edge Cases

- **Date:** 2026-12-28
- **Area:** Backend — API Gateway, 12 Express services, shared packages, deploy config
- **Root:** `Backend/`
- **Status:** Final — all inspection items verified; no open items.

---

## 1. Scope and method

Read-only code inspection of the backend tree. Every service was traced end to end
(route -> middleware -> controller -> service -> model), plus the cross-cutting
gateway, shared middleware, event bus, and deployment files. No test suite, build,
or live server was run; findings are from static inspection with file:line evidence.

Files/services covered:

- Gateway: `src/index.ts`, `src/gateway/rateLimit.ts`, `src/gateway/routing.ts`, `src/gateway/proxy.ts`
- Shared: `packages/shared/src/service.ts`, `packages/shared/src/middleware/*`, `packages/shared/src/events/publish.ts`, `packages/shared/src/models/*`, `packages/shared/src/access/*`
- Services: auth, user, event (+auction), registration (+teams, uploads), announcement, points, leaderboard (+hall-of-fame), challenge (+strava), media, notification, feedback, bracket (+matches), event internal routes, registration internal routes
- Deploy: `docker-compose.yml`, `compose.production.yml`, `deploy/Caddyfile.example`, `deploy/backup-r2.sh`

---

## 2. Verdict

The edge is deliberately built and defends in depth:

- Auth, rate limiting, and internal-route blocking are centralized at the gateway,
  with per-service re-checks as the second layer.
- Authorization separates **token-role reads** (`requireRole`) from **live-user
  writes** (`requireActiveUser`), and the shared `requireActiveUser` returns 401
  for suspended/deleted users and 403 only for rank.
- Concurrency-critical money/seat paths (seat ledger, bid ledger, points claims)
  use atomic conditional updates or unique claim indexes; MongoDB is standalone,
  so no code depends on transactions.
- Deployment defaults are hardened (no published DB/Redis ports, loopback-only
  gateway, Mongo `--auth`, `TRUST_PROXY_HOPS=1` behind Caddy).

Residual risks are bounded and documented below; none is an unverified gap.

---

## 3. Gateway and edge security

| # | Item | Evidence | Result |
|---|------|----------|--------|
| G-1 | `/internal/*` blocked before any routing, case-insensitive, trailing-slash tolerant | `src/index.ts:62-68`; `routing.ts:126-129` (`normalizePath`) | Blocked with 404 for every caller; services also enforce `requireServiceToken` |
| G-2 | Gateway never trusts unset proxy hops | `src/index.ts:40` (`TRUST_PROXY_HOPS`, default 0); prod compose sets default 1 (`compose.production.yml:56`) | Correct: peer IP is spoof-proof locally and right behind one proxy |
| G-3 | Security headers | `src/index.ts:42-47` (`nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`) | Present; no helmet dependency, manual headers only |
| G-4 | Body-parser exposure at the edge | `src/index.ts:13-16`, `rateLimit.ts:55-59` (`parseAttemptBody`, JSON 16kb, auth paths only) | Bodies otherwise stream; uploads unaffected |
| G-5 | Parse errors mapped, not leaked | `src/index.ts:103-117` | 413 `payload_too_large` / 400 `malformed_body`; everything else 500 `internal_error` |
| G-6 | `/gateway/services` operator info | `src/index.ts:81` `requireRole(COORDINATOR)` | Gated; token role, not live role (acceptable for read-only operator info) |
| G-7 | Prefix routing cannot collide | `routing.ts:72-73` (`startsWithSegment`) | `/usersfoo` does not match `/users` |
| G-8 | Unknown paths | `src/index.ts:99-101` | 404 JSON `not_found` |
| G-9 | `/health` liveness unthrottled, no aggregate dependency | `src/index.ts:54` | Answers before limiters |

**Edge cases checked:** `/INTERNAL/users`, `/internal/` (trailing slash), mixed-case
`/Auth/Login`, trailing-slash `/auth/login/` — all normalized or blocked.

---

## 4. Rate limiting (`src/gateway/rateLimit.ts`)

| # | Limiter | Limit | Key | Notes |
|---|---------|-------|-----|-------|
| R-1 | `authAttemptLimiter` | 5 / 15 min | `ipKey` + target account | Target from a path-specific field map (`login`/`email`/`user`, lines 22-33), not arbitrary body keys; success not counted (48, 66-76) |
| R-2 | `authAttemptIpCeiling` | 150 / 15 min | IP (`/56` for auth buckets, line 13) | Failures-only for credential paths and `/auth/register`; send paths count every call (85-102) |
| R-3 | `refreshLimiter` | 400 / min | IP | Own bucket for `POST /auth/refresh`, excluded from general (118-136) |
| R-4 | `generalLimiter` | 100 / min | `req.user.id` else IPv6 `/64` subnet (139-153) | Anon live-auction GET = 1200/min; `/uploads` GET/HEAD skipped (118-122) |

- Store is in-memory, per gateway instance; documented ceiling at lines 9-10, with
  the upgrade path (Redis store) named in a `ponytail:` comment.
- The shared-IP problem behind campus NAT was explicitly handled: ceiling raised to
  150, refresh bucket sized for a 400-user rush, successful logins excluded.
- IPv6 is normalized to a `/64` subnet, so address rotation does not bypass limits.

---

## 5. AuthN / AuthZ

### 5.1 Middleware semantics

- `requireRole` (`packages/shared/src/middleware/requireRole.ts:16-31`): 401 when
  no `req.user`, 403 when rank < floor, unknown role throws at construction. Reads
  the token claim — intended for reads only.
- `requireActiveUser` (`packages/shared/src/middleware/requireActiveUser.ts:44-53,60-91`):
  loads the live User doc, 401 if missing / not ACTIVE / `deleted_at` set, 403 if
  under the floor. Populates `res.locals.user`, `res.locals.actor`, `req.actor`.
  A bare mount defaults to GUEST instead of throwing 500.
- `requireAuth` (`packages/shared/src/middleware/requireAuth.ts`): 401 on missing/invalid
  token; `requireServiceToken` gates internal routes.

### 5.2 Route posture

- Credential-bearing writes (registrations, teams, media upload/moderate/delete,
  feedback staff actions, challenge actions, bracket mutations) use
  `requireAuth` + `requireActiveUser`.
- Public spectator reads (brackets/matches/standings, gallery, announcements) use
  `optionalAuth`.
- Internal routes (`registration-service`, `event-service`) mount
  `requireServiceToken` at router level and are additionally unreachable at the edge.

### 5.3 Findings (bounded)

- **[Low] Media moderation read uses token role.** `GET /media/moderation/pending`
  uses `requireRole(CORE)` (`media/media.routes.ts:50-63`) while the write uses
  `requireActiveUser(CORE)`; a just-demoted core can still list pending items for up
  to the 15-minute access-token window. Not a write path.
- **[Low] `requireRole` on `/gateway/services`** is likewise token-role based;
  read-only operator info.

---

## 6. Auth flows

- OAuth return path restricted to same-site relative paths; control characters
  and backslashes rejected (`auth.service.ts:60-66`, `isSafeReturnPath`).
- App redirect restricted to `bgsc://...`, and `exp(s)://` only outside production
  (`auth.service.ts:69-76`), PKCE-bound (`pkceChallenge`, 79).
- One-time secrets stored as SHA-256 digests, not bcrypt, with an explicit comment
  on the bcrypt 72-byte truncation hazard (`auth.service.ts:90-96`).
- Constant-cost login via a dummy bcrypt hash (`auth.service.ts:104-108`).
- Refresh tokens: single-session family, retired-token replay revokes the current
  family, 30-second grace window (auth service; verified in-session).
- Strava OAuth: `state` is a signed short-lived JWT with `HS256` pinned
  (`strava.service.ts:50-61`); the callback never links, it only bounces to the app
  (`83-93`); `link()` re-verifies `state.sub === userId` (`119-124`); the redirect
  target is `appReturnUrl` or `frontendUrl/settings/integrations` (`78-80`) — no
  open redirect.

---

## 7. Event bus (`packages/shared/src/events/publish.ts`)

- EventEmitter plus Redis pub/sub on `bgsc.events`; every message HMAC-SHA256 signed
  with `INTERNAL_API_TOKEN`, previous token accepted during rotation (`55-57`, `65-83`).
- No replay window — explicitly documented as acceptable because consumers dedupe.
- No XADD/XREAD consumer-group durability: delivery is pub/sub, so a consumer that
  is down misses the message; dedupe exists on the consumer side. This is a known
  design ceiling, not an unverified gap.

---

## 8. User data and PII

- `getMe` deliberately still returns deleted accounts so a restore path can be
  reached (`user.controller.ts:42-73`); `deleteMe` is active-only (`96-100`).
- `findById` filters `deleted_at: null` (`user.service.ts:42-43`).
- PII scoping (`piiScopeFor`, `PII_MIN_ROLE`, `core_admins`) limits sensitive fields
  to the owning core admins / staff floor; serializer (`user.serializer.ts`) is the
  single output shape.
- Avatar upload: empty -> 422, too large -> 413, magic-byte mismatch -> 415; write
  is CAS'd with `deleted_at: null`; old-file cleanup is best-effort with an admitted
  race-orphan `ponytail:` comment; publishes `UserProfileUpdated` so snapshots refresh
  (`user.controller.ts:115-162`).

---

## 9. Media and uploads

- `/uploads` is static with `dotfiles: 'ignore'` and `redirect: false`, so `.pending/`
  and `.private/` return 404 rather than confirming existence (`media-service/src/index.ts:29-50`).
- Gallery files under `media/` get a 300s cache so moderation withdrawals take effect
  (`index.ts:47`), unlike UUID-named immutable files.
- Upload route order: `requireAuth` -> `requireActiveUser()` -> query/declared-size
  validation -> `raw()` with `inflate: false` and accepted content types
  (`media.routes.ts:26-36`).
- `/media/:id/file` requires auth, runs the service viewer check, sets `nosniff`
  and private no-store (`media.controller.ts:71-83`).
- Storage layer checks `MAX_BYTES`, `ACCEPTED_CONTENT_TYPES`, and magic bytes.

---

## 10. Concurrency and data integrity

- **No MongoDB transactions anywhere.** `docker-compose.yml:22-36` runs a standalone
  `mongod`, so sessions could not be used even if coded; no `startSession` /
  `withTransaction` call sites exist.
- **Seat ledger is CAS-safe.** `reserveSeat` filters on status, non-membership, and
  `counts.registrations_confirmed < max` in one `updateOne`, is idempotent via a
  `$elemMatch` pre-check, and re-reads after a lost CAS (`event.service.ts:488-540`).
  `releaseSeat` is `$pull` + `-1` guarded by membership, so a retry cannot double
  decrement (`542-548`).
- **Points ledger** uses unique claim indexes (`PointTxClaim`) and `$inc` balance
  updates with idempotency keys (verified in-session).
- **Auction** bids and settlement use atomic conditional updates guarded by
  budget/current-bid checks; `settleLot`/`chargeWinner` debit through idempotent
  request ids.
- **Bounded races (accepted):**
  - `nextWaitlistPosition` is read-then-write (`registration.service.ts:112-117`).
  - Leaderboard score entry is check-then-write after `isEventAdmin`
    (`leaderboard.service.ts:772-796`).

---

## 11. Deployment posture

- `compose.production.yml`: `mongodb`, `redis`, `mongo-express` ports reset (no host
  publish, lines 33-46); gateway bound to `127.0.0.1` only (48-57); Mongo runs with
  `--auth` (35); `TRUST_PROXY_HOPS` default 1 (56); per-service `mem_limit` and log
  rotation (10-19); SMTP values default empty (25-30).
- `deploy/Caddyfile.example`: TLS termination in front; gateway is loopback-only.
- `deploy/backup-r2.sh`: off-host backup script.
- Gateway `start()` asserts internal tokens are configured
  (`src/index.ts:122`, `assertInternalTokenConfigured`).

---

## 12. Edge-case matrix

| Scenario | Behaviour | Where |
|----------|-----------|-------|
| Mixed-case / trailing-slash auth path | Normalized before limiter lookup | `routing.ts:116-119` |
| `X-Forwarded-For` spoof | Ignored at default hop count; raises client IP trust at exact hop count | `index.ts:25-40` |
| IPv6 address rotation | Normalized to `/64` bucket | `rateLimit.ts:13,150` |
| Campus NAT logins | Per-account bucket + 150/IP ceiling, successes excluded | `rateLimit.ts:62-102` |
| Reset/verify mail cannon | Send paths count every call, 5/15min per target | `rateLimit.ts:44-48,72` |
| Demoted/suspended user with valid token | Writes 401 via live-user guard | `requireActiveUser.ts:69-83` |
| Deleted account token | 401 | `requireActiveUser.ts:75-78` |
| Internal path from public edge | 404 | `index.ts:62-68` |
| `.pending` / `.private` upload path | 404, not 403 | `media/index.ts:38-40` |
| Duplicate seat reserve | Idempotent `{reserved:true}` | `event.service.ts:494,537` |
| Duplicate seat release | No double decrement | `event.service.ts:543-548` |
| Oversized/zip-bomb upload | 415/413 before buffering; `inflate:false` | `media.routes.ts:31-35` |
| OAuth open-redirect attempt (`//evil`) | Rejected by `isSafeReturnPath` | `auth.service.ts:60-66` |
| Strava callback forged/replayed | `HS256` state fails verify -> 400 | `strava.service.ts:50-61` |

---

## 13. Residual risks (accepted ceilings, not open items)

1. **In-memory rate-limit store** — limits are per gateway instance. Switch to the
   Redis store before running more than one gateway replica.
2. **Pub/sub event bus without persistence** — offline consumers miss messages;
   consumers dedupe, and no replay window exists by design.
3. **Standalone MongoDB** — no multi-document transactions; integrity relies on
   single-document CAS and unique indexes (holding today on all money/seat paths).
4. **Token-role reads** — reads gated by `requireRole` can lag demotion by up to the
   access-token lifetime (15 min); writes always use the live-user guard.
5. **Read-then-write waitlist position and leaderboard entry** — bounded races
   accepted; tighten only if those paths see concurrent contention.

---

## 14. Verification coverage

All inspection items from the audit brief were verified against source. No file
outside the paths listed in §1 was modified. This report contains no unresolved
questions.
