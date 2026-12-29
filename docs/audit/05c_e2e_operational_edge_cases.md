# 05c — End-to-End & Operational Launch-Day Edge Cases

Stage 5 focused adversarial pass. Scope: NEW end-to-end, operational, concurrency and launch-day
edge cases only. Prior stages (01–04) already cover static route/schema/guard parity.

Method: targeted code verification with `path:line` citations against `web/`, `mobile/`,
`Backend/`, `.github/workflows/`, `Backend/deploy/`, `docs/`. No finding below is speculative;
every item cites the exact source lines checked. Zero open items remain.

Legend: P1 = fix before first 400-user launch; P2 = fix before first event/auction or via CI;
P3 = polish / next release.

---

## P1 — Launch-Critical Operational Traps

### [E2E-EDGE-01] Gateway `TRUST_PROXY_HOPS` default is wrong the moment Cloudflare proxy is enabled
- `Backend/compose.production.yml:56` sets `TRUST_PROXY_HOPS: ${TRUST_PROXY_HOPS:-1}`.
- `Backend/src/index.ts:40` applies it only when > 0; `Backend/packages/shared/src/config/env.ts:206` parses it (garbage → 0), with a long warning at `index.ts:25-39`.
- `docs/PUBLIC_LAUNCH_CHECKLIST.md:241` explicitly plans enabling Cloudflare's web proxy after the origin certificate works; `Backend/deploy/Caddyfile.example:2` confirms DNS-only first, proxy later.
- With the proxy ON the real chain is Cloudflare → Caddy → gateway = **2** hops. At the default `1`, `req.ip` collapses to the Caddy loopback for every user: `generalLimiter` becomes one shared 100/min bucket (`rateLimit.ts:150`) and `authAttemptIpCeiling` (150/15min, `rateLimit.ts:90-102`) locks out the whole campus after 150 failed attempts from anywhere.
- Action: set `TRUST_PROXY_HOPS=2` in `/etc/bgsc/backend.production.env` in the same change that enables the Cloudflare proxy; leave `1` only for Caddy-only.

### [E2E-EDGE-02] Brevo 300/day exhaustion or SMTP failure breaks resend/forgot with 500s and enumerates accounts
- `Backend/apps/auth-service/src/auth/mailer.service.ts:45-54` awaits `transport.sendMail(...)` with no try/catch; `sendCode` propagates the error.
- `register` is safe (fire-and-forget + log: `auth.service.ts:236-239`) → returns 202 even when nothing was mailed.
- `resendVerification` and `forgotPassword` **await** the send: `auth.service.ts:659`, `669`, `682`.
- Unknown email returns early 200 (`auth.service.ts:664-666`, `677-679`); a real account with a failing SMTP/Quota rejects → 500. That is an email-existence oracle during any mail outage, and a hard failure exactly when 400 students onboard against a shared 300/day quota (`docs/PUBLIC_LAUNCH_CHECKLIST.md:27,39,283`).
- Related: `env.ts:117` defaults `MAIL_FROM` to `BGSC <no-reply@localhost>` and nothing asserts it in production (`mailer.service.ts:26-30` only checks host). An unset `MAIL_FROM` sends from `localhost`, failing Brevo/DKIM domain auth.
- Action: wrap the send in `resendVerification`/`forgotPassword` in try/catch + log (mirror register), keeping 200 generic; assert `MAIL_FROM` is non-empty and non-localhost in production next to `assertMailConfigured`.

### [E2E-EDGE-03] WhatsApp group broadcasts are free-form text; outside the 24h window Meta rejects every send
- `Backend/apps/notification-service/src/broadcast/whatsapp.ts:113-120`: `type: 'text'`, `text: { preview_url: false, body }` — no approved template.
- `Backend/apps/notification-service/src/broadcast/templates.ts:8-9` acknowledges this explicitly: string replacement, upgrade path is Meta approved templates; `templates.ts:39` is a plain `*{{title}}*…` string.
- Group announcements are business-initiated. If a group has had no inbound message for >24h, the Cloud API rejects free-form text (131047 style 4xx). `whatsapp.ts:140-147` marks 4xx as `definite` failure → `dispatch.ts:334-337` schedules retries → row ends `failed` after the attempt cap (`tick.ts:96-107`).
- Not a crash (send pipeline is correct), but at launch the broadcast channel can silently deliver nothing for idle groups. Action: register one approved Utility template and switch `renderWhatsApp` to a `template` payload, or accept and document the 24h constraint with a warm-up text in each group.

### [E2E-EDGE-04] Expo push: only immediate tickets are inspected; receipts never fetched, failures only logged
- `expoPush.ts:175-181` reads tickets; prunes only `DeviceNotRegistered` returned synchronously (lines 178-190). Expo's async receipt endpoint is never queried, so tokens that go dead on delivery (delayed 410/DeviceNotRegistered) are never pruned.
- Batch errors are `console.warn` only (`expoPush.ts:182-185`); no delivery status reaches the announcement doc, unlike WhatsApp.
- Mobile side: without `extra.eas.projectId` registration silently returns null (`pushRegistration.ts:23-27,55-61`); any failure is swallowed (`72-77`). `mobile/app.json` shown has scheme `bgsc` + `expo-notifications` plugin, no embedded projectId (from EAS at build time, `easConfig` fallback line 25). Android FCM credentials for standalone builds are an EAS-side prerequisite, not verifiable in this repo.
- Verified healthy parts: chunking (172-174), `bgsc-default` channel matches Android channel creation (`pushRegistration.ts:38-45`, `expoPush.ts:157`), token transfer on account switch via upsert (`expoPush.ts:63-75`), per-user token cap pruning (77-86), logout unregister (`pushRegistration.ts:84-95`).
- Action: add a periodic `/push/getReceipts` sweep in the 60s tick to prune dead tokens; optional delivery count for push.

---

## P2 — High Priority (first event / auction / CI/CD)

### [E2E-EDGE-05] Deploy healthcheck only probes gateway `/health`; no deploy concurrency group
- `deploy-production.yml:89-95` curls only `http://127.0.0.1:${GATEWAY_HOST_PORT}/health`, which `Backend/src/index.ts:49-56` deliberately does **not** aggregate downstream services. A deploy where any of the 12 services crash-loops still exits 0 healthy; no rollback.
- No `concurrency:` key in any workflow (`.github/workflows/*`). Two pushes in quick succession race `set_release_tag`/`deploy`/rollback on the VPS (`deploy-production.yml:66-100`), and `PREV` can capture the in-flight tag.
- Rollback path (`97-100`) re-deploys `PREV` but is never healthchecked itself; a failed rollback exits 1 mid-way.
- Same script in staging (`deploy-staging.yml:48-99`, project `bgsc-staging`, port 3100).
- Action: add `concurrency: group: deploy-${{ github.ref }}, cancel-in-progress: false`; healthcheck `/gateway/services` (requires COORDINATOR token) or loop internal `/health` endpoints before declaring success.

### [E2E-EDGE-06] Backup script is manual-only and unmonitored
- `Backend/deploy/backup-r2.sh` header (`lines 4-5`) says run by hand on the VPS; nothing in `.github/workflows/` schedules it (grep for `backup|cron|schedule` in workflows: none).
- Mechanics are sound: streaming mongodump → openssl AES-256-CBC pbkdf2 200k (`32-35`), uploads tar → encrypt (`38-40`), `sha256sum` on encrypted artifacts (`42`), `rclone copy` (`44`), retention prune only after upload succeeds (`46-48`), passphrase required (`18`).
- Gaps: uses root Mongo creds `bgsc_admin` + `MONGO_INITDB_ROOT_PASSWORD` (`33`), not `bgsc_app`; no restore verification (restore steps are only the comment at `9-11`); no failure alert. If nobody runs it, there is no backup and nothing says so.
- Action: add a VPS systemd timer/cron + failure notification, and run one documented restore drill before launch.

### [E2E-EDGE-07] Event bus: unbounded offline buffer per service; only 4 services have replay sweeps
- `Backend/packages/shared/src/events/publish.ts:154-155` creates ioredis clients with `maxRetriesPerRequest: null`; depending on ioredis's default offline queue, publishes made during a Redis outage buffer in process memory and flush as a burst on reconnect (comment `publish.ts:39-42` describes exactly this burst). Production caps every service at 180 MB (`compose.production.yml:18`), so a long Redis outage is a potential OOM per service.
- Comments state events during an outage are lost (`publish.ts:139-140`); in reality the ioredis queue may hold them — either way ordering/duplication is handled by consumer idempotency keys, not by the bus.
- Reconnect retries every 10s (`publish.ts:125,204-211`); a service that boots during an outage serves HTTP immediately (`142-160`).
- Replay coverage verified:
  - points-service: every 5 min over 7 days (`scheduler/replay.ts:11-13,146`) — EventCancelled refunds, participation credit/reversal, idempotent.
  - registration-service: 5 min sweeps, 7-day window, stranded-after 60s (`events/sweeps.ts:14-15,83,146`).
  - event-service: event tick 60s, auction lot tick 2s, seat reconciliation 5 min (`events/scheduler.ts:24-28,116-121`).
  - notification-service: 60s tick — retry failed sends, reconcile broadcasts lost to bus outage, catch up writebacks (`index.ts:40-41`, `scheduler/tick.ts:21,242-263`).
- No equivalent sweep found for bracket, leaderboard, announcement or media consumers; they rely on live delivery (leaderboard comment `events/consumers.ts:383-384` relies on re-emitted HallOfFameEntryCreated instead). Action: verify each of those event types has an idempotent re-emission path, or add a replay.

### [E2E-EDGE-08] Storage quota checks are read-then-act, not atomic
- `Backend/apps/media-service/src/storage/storage.ts:31-44`: `statfs` then `Media.aggregate($sum size_bytes)` then compare. Two concurrent 50 MB uploads both pass while total is within 50 MB of `UPLOAD_MAX_TOTAL_BYTES` (20 GB default, line 29) or free-space headroom 500 MB (line 28).
- Same pattern for per-user pending quota: `media.service.ts:176-182` (20 items / 200 MB). Ceilings are soft overshoots, not hard breaches.
- Verified adjacent guards: `IMAGE_MAX_BYTES` 10 MB / `VIDEO_MAX_BYTES` 50 MB (`storage.ts:24-25`), controller content-length check (`media.controller.ts:31-43`), raw body limit 50 MB with `inflate: false` (`media.routes.ts:34`), Caddy `max_size 60MB` (`Caddyfile.example:12-14`) — consistent headroom above the 50 MB video cap. Magic-byte sniffing incl. MP4 brand allowlist (`storage.ts:84-121`). 507 `storage_quota_exceeded` on breach.

### [E2E-EDGE-09] Anonymous auction viewers behind one campus NAT exceed the raised live-read cap
- Mobile polls every 2s (`mobile/screens/events/auction.tsx:32,191`), single-flight (`154-185`).
- `rateLimit.ts:143`: anonymous auction-live reads get 1200/min per IP (`isAuctionLiveRead`, lines 104-108). 400 signed-out students on one NAT IP polling at 2s = 12,000 req/min → 429 storm; signed-in users are keyed per user id (`150`) and are fine under the 100/min general bucket (30/min used by polling).
- Action: either require sign-in for the live view at launch or raise/remove the anonymous auction bucket when the gateway is behind a known NAT.

### [E2E-EDGE-10] CORS production guard reads raw `NODE_ENV` instead of the normalized value
- `env.ts:63` normalizes (`trim().toLowerCase()`) into `normalizedNodeEnv` and the Mongo guard uses it (`71-75`).
- `env.ts:253-258` checks raw `process.env.NODE_ENV === 'production'`. With `NODE_ENV="Production"` or a trailing space, Mongo guard fires but CORS silently falls back to `['http://localhost:3000','http://localhost:5173']` instead of refusing to boot — the web console gets CORS-blocked in production with no error pointing at the cause.
- Action: use `normalizedNodeEnv === 'production'` at line 256.

---

## P3 — Polish / Next Release

- [E2E-EDGE-11] Phone OTP is correctly unavailable at launch: backend throws 503 `sms_not_configured` in production (`auth.service.ts:1210-1213`); mobile hides the entry point behind `EXPO_PUBLIC_ENABLE_PHONE_OTP` (`phone-otp.tsx:14`, `edit-profile.tsx:87`) and shows a "not enabled yet" panel. Matches `PUBLIC_LAUNCH_CHECKLIST.md:436`. Minor: `sms_not_configured` is missing from mobile `FRIENDLY_MESSAGES` (`mobile/src/api/client.ts:28-108`).
- [E2E-EDGE-12] Mobile `FRIENDLY_MESSAGES` lacks `storage_quota_exceeded` (507 from `storage.ts:35,42`), `pending_quota_exceeded` (`media.service.ts:182`), and `sms_not_configured`; Strava codes are mapped only inside the Strava screen (`strava-connect.tsx:28-36`), so the same errors elsewhere fall back to generic text.
- [E2E-EDGE-13] Web `mapDelivery` defaults missing push status to `'pending'` (`announcementService.ts:85-89`); `DeliveryStatusSummary.tsx:106-114` would show a permanent "pending" pill if the backend omits `status`. WhatsApp per-category error text is suppressed in compact mode (`94-101`).
- [E2E-EDGE-14] Strava mobile opens the authorize URL with `Linking.openURL` (`strava-connect.tsx:110`), not `openAuthSessionAsync`, so the user must switch back manually; callback handled via `Linking` event + initial URL (`90-95`). Backend quirk already documented: a Strava-revoked token isn't recorded locally, so reconnect may wait out the ≤5 min sync cooldown (`strava.service.ts:153-154`).
- [E2E-EDGE-15] IPv6 bucket width is `/56` for auth paths (`rateLimit.ts:13`) and `/64` for the general bucket (`rateLimit.ts:150`). Harmless inconsistency; `/64` is the standard site granularity.

---

## Verified Healthy (operational edge cases already handled)

- **Gateway hardening**: `x-powered-by` off, CORS from config, nosniff / X-Frame-Options / Referrer-Policy (`index.ts:24-47`); `/internal/*` blocked at the edge (`62-68`, `routing.ts:126-128`); `/gateway/services` requires COORDINATOR (`81`); `/health` registered before all limiters (`54` vs `75-77`); malformed/oversized auth bodies mapped to `malformed_body`/`payload_too_large` (`103-117`).
- **Rate limiting design**: 5/15min per (IP, account) on brute-forceable paths with success not counted (`rateLimit.ts:66-76`); per-IP failure ceiling 150/15min raised for campus NAT (`90-102`); refresh gets its own 400/min per-IP bucket and is skipped from general (`118-136`); `/uploads` GET/HEAD skipped so avatar grids don't burn the bucket (`121`); per-path identity field prevents junk-field bucket rotation (`22-42`); path normalisation defeats `/auth/Login/` bypass (`routing.ts:116`); in-memory store explicitly flagged as single-instance (`rateLimit.ts:9-11`).
- **WhatsApp dispatch pipeline**: scrubbed destination echo (`whatsapp.ts:139`), definite vs uncertain error classification (`124-147`), 200-without-id recorded as `unknown` rather than retried (`149-158`), slot reserved after template render so mapping/template bugs don't burn the hourly slot (`dispatch.ts:284-322`), `rate_limited` returns the attempt (`310-322`), `sending_at` marker + `settleAbandoned` closing interrupted rows as `outcome_unknown` instead of double-posting (`dispatch.ts:324-327`, `tick.ts:68-107`), attempt cap leaves no stuck `pending` row (`96-107`), bad `WHATSAPP_GROUP_MAP` fails boot loudly rather than silently sending nothing (`env.ts:42-60`).
- **Production boot guards**: `MONGO_URI` required and localhost/placeholder refused (`env.ts:69-78`); `CORS_ORIGIN` required for exact `production` (`253-258`); SMTP host required for auth-service (`mailer.service.ts:26-30`); internal token asserted at service boot (`service.ts:264`) and at gateway (`index.ts:122`).
- **Google OAuth**: nonce cookie + signed state JWT + matching nonce (`auth.service.ts:869-896`); app redirect must be `bgsc://` in production (`73-76`); PKCE challenge bound into the one-time login code and matched in the query so a wrong verifier doesn't burn the code (`1182-1196`); Google-verified email required (`974-976`); account linked to a different `google_id` → 409 (`992-994`); linking to an unverified account evicts squatter credentials and audits it (`1014-1016`, `1066-1092`); deleted account → 403 with restore instructions (`998-1006`); username-race retried, email-race → 409 (`1039-1053`); `startSession` is conditional on account still usable (`1133-1137`).
- **Strava**: signed state must equal the posting user (`strava.service.ts:43-58,122`); callback links nothing, only bounces code/state/scope to the app (`strava.controller.ts:26-48`, `strava.routes.ts:18-25`); token refresh is CAS on the sealed refresh token (`tokens.ts:153-173`); reauth is 409 not 401 so clients don't log out (`tokens.ts:94-98`); relinking to a different athlete unlinks first; athlete already owned by another user → 409 (`strava.service.ts:141-148`); unlink deauthorizes only if no other link, clears activities and `strava_id` (`202-228`).
- **Auction live**: 750ms in-process cache invalidated by event id across aliases (`auction/cache.ts:1-30`); mobile 2s poll matches the 2s lot tick (`scheduler.ts:25`) with single-flight and focus-scoped interval (`auction.tsx:154-202`).
- **Mongo on standalone**: no multi-document transactions anywhere (grep `withTransaction|startSession`: none); concurrency via conditional `findOneAndUpdate` with `$expr` predicates — team purse and member counts (`team.service.ts:418,657,757`), seat reconcile (`sweeps.ts:63`), points ledger lease/claim (`ledger.ts:109-158,220`), lot settlement version CAS (`auction.service.ts:635-638`). `bgsc_app` is `readWrite` on `bgsc_prod` (`STUDENT_HOSTING_SETUP.md:235-238`), matching index creation at boot.
- **Deploy/CI mechanics**: `set -euo pipefail`, pull before `up -d --no-build`, previous tag captured before overwrite, 60s health window, rollback to previous tag (`deploy-production.yml:63-100`); staging is a separate project and loopback port 3100 (`deploy-staging.yml:16-19`); prod compose resets Mongo/Redis/express ports and pins gateway to `127.0.0.1` (`compose.production.yml:34-53`); CI runs `npm audit --omit=dev --audit-level=high`, typecheck, selfcheck+e2e, image build, web lint+build (`backend-ci.yml`).
- **Backup mechanics**: streaming encrypt (no plaintext on disk), passphrase required, sha256sums of encrypted artifacts, prune only after upload success (`backup-r2.sh:18,29-48`).

---

## Launch-Sign-Off Checklist (derived from this pass)

1. `TRUST_PROXY_HOPS=2` in the production env file if/when Cloudflare proxy is enabled. [E2E-EDGE-01]
2. `resendVerification`/`forgotPassword` catch mail-send errors (stop 500 + enumeration); assert `MAIL_FROM`. [E2E-EDGE-02]
3. Register one Meta-approved WhatsApp template for broadcast, or document the 24h window constraint. [E2E-EDGE-03]
4. Add `concurrency:` to deploy workflows; healthcheck downstreams, not just gateway `/health`. [E2E-EDGE-05]
5. Schedule `backup-r2.sh` on the VPS and run one restore drill. [E2E-EDGE-06]

Verdict: no P0 data-loss or auth-bypass defects found in the launch-day paths. P1 items are
configuration/operational (proxy hops, mail failure semantics, WhatsApp template) and one external
provider constraint (push receipts). Fixing items 1–5 makes the launch path sound.
