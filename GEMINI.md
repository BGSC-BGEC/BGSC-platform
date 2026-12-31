# BGSC Platform — Agent Memory (`GEMINI.md`)

> Persistent project context for Gemini / Antigravity sessions working on BGSC Platform. Keep concise and factual; never store secrets here.

## 1. Architecture Summary
- **Monorepo root:** `BGSC-platform/` (`Backend/`, `web/`, `mobile/`, `docs/`, `.github/workflows/`).
- **Backend (`Backend/`):** API Gateway (`:3000`) + **12 Node.js/TypeScript Express microservices** (`auth`, `user`, `registration`, `event`, `announcement`, `points`, `leaderboard`, `challenge`, `media`, `notification`, `feedback`, `bracket`) sharing one Docker image (`ghcr.io/<owner>/bgsc-backend`), backed by private **MongoDB 7** (`--wiredTigerCacheSizeGB 0.5`) and **Redis 7** (pub/sub event bus), fronted by **Caddy** (`127.0.0.1:3000`).
- **Web (`web/`):** Static Vite/React admin panel + public pages (`/`, `/landing`, `/login`, `/auth/callback`, `/privacy`, `/terms`) — built for **Cloudflare Pages Free** (`web/public/_headers`, `web/public/_redirects`).
- **Mobile (`mobile/`):** Expo / React Native app (`in.bgsc.platform`, `mobile/app.json`, `mobile/eas.json`).
- **Email:** Real SMTP via `nodemailer` in `auth-service/src/auth/mailer.service.ts` (6-digit codes, enforces `SMTP_HOST` in prod) and `feedback-service/src/feedback/mailer.ts`.
- **Media & Uploads:** Shared `/app/uploads` volume served via `media-service` (`/uploads`), with `.pending/` (unapproved gallery) and `.private/` (registration docs) hidden from static serving. Enforces 20 GB total cap + 500 MB free-disk guard (`Backend/apps/media-service/src/storage/storage.ts`).
- **Auction Scaling:** `Backend/apps/event-service/src/auction/cache.ts` caches live auction state in memory for `750ms`, collapsing 400-user 2s polling (`200 RPS`) to ~1.3 MongoDB queries/sec.

## 2. Hosting & Specs Baseline (Target: 400 Concurrent Users, 10-Min Peak)
- **Recommended VPS Spec:** **2–4 vCPU, 8 GB RAM, 80–100 GB NVMe SSD**, Ubuntu 24.04 LTS, Docker Engine + Compose (`>= 2.24.4`), Caddy, 2 GB swap, >= 1 TB/mo bandwidth.
- **Minimum Viable Spec (prod-only, tight):** **2 vCPU, 4 GB RAM + 2 GB swap, 50 GB SSD** (no staging on same box; watch upload concurrency and backup scratch space). Avoid 1 vCPU.
- **Chosen All-In Cheapest Stack (Full Features Enabled — Indian GST Invoice Compliant):**
  - **Regular Domestic Indian GST (Forward Charge, Indian Pvt Ltd entity, GSTR-2B, zero RCM — safest for college/institute accounts):**
    - **Domain (`.in` / `.org` / `.com`):** BigRock India (`Endurance International Group (India) Pvt. Ltd.`) pointed to Cloudflare Free DNS + DNSSEC.
    - **VPS:** MilesWeb SM-L2 Mumbai (`MilesWeb Internet Services Pvt. Ltd.`, 2 vCPU, 8 GB, 100 GB NVMe, ~₹799–₹1,149/mo + 18% GST) — or AWS India (`Amazon Web Services India Pvt. Ltd.` / AISPL Mumbai `t4g.medium`, $0/4mo w/ $200 credits + IRN/GSTR-2B).
    - **Email:** Brevo Free (300/day, ₹0) or AWS SES India (AISPL domestic GST) / Zoho ZeptoMail (`Zoho Corp Pvt. Ltd.` domestic GST) for >300/day launch day.
    - **SMS OTP & WhatsApp:** 2Factor.in / MSG91 (`Walkover Web Solutions Pvt. Ltd.`, domestic GST) + Meta Cloud API in INR billing (`Facebook India Online Services Pvt. Ltd.`, domestic GST) or MSG91 WhatsApp BSP.
  - **OIDAR / Foreign (only if institute accepts `99...` OIDAR / RCM):** Hostinger India bills via `Hostinger Pte. Ltd.` (Singapore, `99...` OIDAR GSTIN — B2B shifts to RCM, no GSTR-2B auto-populate); Porkbun / Hetzner / Google Play `$25` are foreign/RCM.
  - **Cloudflare Free (₹0):** DNS + DNSSEC, Proxy/CDN (`/uploads/*` caching), Cloudflare Pages (`web/`), R2 off-server backups (10 GB free), Email Routing (`support@`).
  - **Other Free Integrations (₹0):** Google OAuth, Strava, Expo EAS Free + Firebase Spark FCM v1, UptimeRobot.
  - **Mobile Distribution:** Direct signed APK on website (₹0) first; Google Play Console ($25 foreign/RCM) / iOS ($99/yr or institute fee waiver) later if needed.
- **Cloudflare Hybrid Boundary:**
  - **Use Cloudflare (Free / R2) for:** DNS + DNSSEC, Proxy/CDN (caching public `/uploads/*`), `web/` on Cloudflare Pages Free, incoming Email Routing (`support@`), encrypted off-server backups on R2 (10 GB free tier).
  - **Keep on the Linux VPS (do NOT force onto Cloudflare Workers/D1/KV):** The 13 Express microservices, MongoDB 7, Redis 7 pub/sub, and local `/uploads` volume (moving those to Cloudflare requires a full architecture rewrite or expensive managed DB/Redis).

## 3. Current Project Phase (Updated: 2026-12-31 16:15 IST)
- **Phase:** **Live Production Provisioning (`bgec.in`) — Stage 1 (Cloudflare Free) & Stage 2 (BigRock `NVMe 8` VPS `64.247.191.169`, AlmaLinux 8.10) COMPLETE; currently in Stage 3 (External Credentials: Zoho ZeptoMail CPaaS, 2Factor.in, Google OAuth, Strava) → Stage 4 (Production `.env` + Deploy Backend).**
- **Live Hosting State (`bgec.in`):**
  - **Domain & Cloudflare Free (DONE):** `bgec.in` bought on BigRock India (domestic GST), active on Cloudflare Free (`Full (strict)` SSL/TLS, `support@bgec.in` Email Routing, R2 bucket `bgsc-prod-backups` + Account API Token + 8-day auto-prune + billing alert, `api.bgec.in` A record → `64.247.191.169` DNS-only until post-deploy proxy flip).
  - **VPS (DONE):** BigRock India Self-Managed `NVMe 8` (`64.247.191.169`, AlmaLinux 8.10, 4 vCPU / 7.5 GiB RAM + 2 GB swap / 196 GB NVMe, domestic GST). Hardened `bgsc` deploy user (`~/.ssh/bgsc_vps_ed25519`), `PermitRootLogin no`, `PasswordAuthentication no`, `firewalld` (`22/80/443` only), Docker CE `26.1.3` + Compose `v2.27.0`, Caddy `v2.11.9` (`httpd_can_network_connect=1`, valid Let's Encrypt TLS cert already issued for `https://api.bgec.in`), `rclone v1.76.1`, repo cloned at `/srv/bgsc/platform`.
  - **Day-1 Scope Note:** WhatsApp Announcements **skipped for Day 1** (Meta Cloud API does not support WhatsApp Communities; free Expo Push Notifications cover all students on Day 1).
- **Production Domain:** `bgec.in` (`https://bgec.in` web, `https://api.bgec.in` API gateway, `https://api-staging.bgec.in` staging).
- **Signed-Off `/grill-me` Decisions (`D-01`–`D-15`, 2026-12-29):**
  - Full Launch 1 scope (`D-01`, `D-09`); 400 concurrent / ~500–1,000 campus users (`D-03`); 6-role ladder without Founder TOTP (`D-08`) + 6-digit email codes (`D-06`).
  - `member` allowed read-only across all 9 non-admin web pages (`Dashboard` w/o admin user counts, `Events`, `Announcements`, `Tournaments`, `Auctions`, `Leaderboards`, `Challenges`, `Media Library`, `Hall of Fame`); `Users`, `Points Rules`, `Feedback` route-blocked for `member` (`D-07`).
  - Mobile = Email + Google PKCE; Web = Username/Email + Password only (`D-05`).
  - Day-1 Email: Zoho ZeptoMail / AWS SES (`D-04`); SMS OTP: **2Factor.in**; WhatsApp: **Meta Cloud API INR** + 1 approved Utility template + `coordinator+` WhatsApp Settings UI in `web/` (`D-15`, `F-14`).
  - Strava mobile-primary + `/settings/integrations` status page in `web/` (`D-14`); Challenges keep Strava-assisted manual review + participant self-withdraw (`D-13`); manual event completion (`D-10`); `GET /leaderboards/global/me` (`D-12`); raised anon live-auction NAT bucket backed by 750ms cache (`D-11`, `F-12`).
  - **Post-Launch Roadmap (`Launch 1.1+` via CI/CD):** Dedicated Strava Fitness Activity Leaderboard (`fitness` tag), Steam Gaming Level Leaderboard + quick interested-games card, automatic per-challenge Strava distance leaderboards, Bucket B bracket features (`double_elim`, `ongoing`/`cancelled`, manual seed UI, slot swap), remaining P2 polish.
- **Git state:** Active branch `dev` (HEAD `7b7b5b2` — `to prod v1`, with uncommitted Expo Push + Bucket A + full Launch-1 pre-launch fix batch verified in working tree), ready to commit & merge to `main`.
- **Completed & Verified in Code (`7b7b5b2` + Bucket A + Launch-1 Fix Batch):**
  - Production compose override (`Backend/compose.production.yml` — raised `mem_limit`: `media-service` 512m, `registration-service`/`gateway`/`event-service` 320m), Caddy config (`Backend/deploy/Caddyfile.example`), streaming encrypted R2 backup script (`Backend/deploy/backup-r2.sh`).
  - CI/CD workflows (`.github/workflows/backend-ci.yml`, `deploy-production.yml`, `deploy-staging.yml`) using GHCR + SSH + healthcheck rollback.
  - Real SMTP mailers in `auth-service` and `feedback-service`, plus `P0-02` hardened (`MAIL_FROM` non-localhost prod guard, `try/catch` around `sendMail` in `resendVerification` & `forgotPassword` eliminating 500s / existence oracle).
  - Campus NAT rate-limit tuning (`Backend/src/gateway/rateLimit.ts`: `refreshLimiter` 400/min/IP, `authAttemptIpCeiling` 150/15m/IP, anonymous live auction reads `15000/min/IP` backed by 750ms cache — `F-12`).
  - `P2-35` fixed: all 6 stale-JWT `requireRole` routes (`points-service` ×5, `media-service` ×1) upgraded to live-DB `requireActiveUser` (`0` stale-JWT routes remaining).
  - `F-07` & `F-08` fixed: `search` query filtering implemented on `media-service` & `feedback-service`, and `web/src/services/feedbackService.ts` rethrows non-mock API errors.
  - `D-12` (`GET /leaderboards/global/me` + Redis `ZREVRANK` + mobile `LeaderboardRepository`) and `D-13` (participant self-withdraw on `POST /participations/:id/withdraw`) implemented.
  - **2Factor.in SMS OTP** wired in `Backend/apps/auth-service/src/auth/auth.service.ts` (`SMS_2FACTOR_API_KEY`, `SMS_2FACTOR_TEMPLATE`).
  - **WhatsApp Meta Utility Template (`F-14`) + `coordinator+` Settings UI (`D-15`)**: `WhatsAppConfig` MongoDB singleton + `GET/PATCH /notifications/whatsapp/config` (`AuditTargetType` includes `'whatsapp_config'`) + `WhatsAppSettingsModal.tsx` in `web/src/pages/Announcements.tsx`.
  - **Web Console RBAC & UX (`F-01`–`F-06`, `D-07`, `D-14`)**: `<RequirePermission>` route guards on `/users`, `/points-rules`, `/feedback`; logout escape on `user`-role Access Restricted screen; `EventDetailModal` & `Auction.tsx` gated with `useCan('events.manage')`; `AuctionControlPanel` synced on event switch + respects `minIncrement`; `Announcements` Publish/Unschedule gated & non-core 4× duplication fixed; `Dashboard` hides admin user cards for `member`; `/settings/integrations` Strava callback page added.
  - **Mobile Fixes (`P0-01`, `F-09`–`F-11`)**: `mobile/eas.json` updated to `https://api.bgec.in` / `https://api-staging.bgec.in`; deep links fixed (`eventId` instead of `ref`); Expo Push tap routing wired in `layout.tsx`; `tokenStorage.ts` preserves `persistSession=false` across token refreshes.
  - Bracket live polling (10s on active brackets in `web/` `Tournaments.tsx` and `mobile/` `event-leaderboard.tsx` & `match.tsx`), web post-score full bracket re-fetch, and broken `manual` seeding option hidden in `GenerateBracketModal.tsx`.
  - Expo Push Notifications (`Backend/apps/notification-service/src/broadcast/expoPush.ts`, `push.selfcheck.ts`, `mobile/src/notifications/`, `expo-notifications` plugin).
- **DeepSeek Hybrid Audit COMPLETE (`2026-12-29 07:59 IST`, 9 reports / `349 KB` in `docs/audit/`):**
  - Master report: `docs/audit/FINAL_MVP_DESIGN_AUDIT.md` (`37 KB`, adversarially re-verified against HEAD `7b7b5b2` + dirty tree). All 2 P0s, 14 P1s (`F-01`–`F-14`), `P2-35`, and all 15 `/grill-me` decisions (`D-01`–`D-15`) are now resolved in code.
  - Contract map re-verified (`docs/audit/03d_deterministic_route_and_client_map.md`): `202` public routes, `13` internal routes, `80` web calls (`0` unmatched), `94` mobile calls (`0` unmatched), `0` stale-JWT `requireRole` routes.
- **Remaining before public end-user launch (`bgec.in`):**
  - Commit cleanly on `dev` and merge `dev` → `main`.
  - Provision GST-compliant production accounts (`docs/BGSC_Production_Accounts_and_GST_Guide.pdf`): BigRock `bgec.in` + Cloudflare Free (DNS/Pages/R2/Email Routing) + MilesWeb/AWS Mumbai VPS + Zoho ZeptoMail/SES SMTP + 2Factor.in SMS + Meta Cloud API INR WhatsApp (1 approved Utility template) + Google OAuth + Strava + Expo EAS + Firebase FCM (`google-services.json`).
  - Configure `/etc/bgsc/backend.production.env` (remember **`TRUST_PROXY_HOPS=2`** when Cloudflare Proxy is enabled!) + GitHub Actions deploy secrets → deploy backend & web → run `seed:founder` → build signed Android APK (`eas init`) & test live on `bgec.in`.

## 4. Known Pre-Launch Gotchas & Remaining Items
1. **Proxy Hops (`TRUST_PROXY_HOPS`):** Defaults to `1` (`Client -> Caddy -> Gateway`). Must be set to `2` in `/etc/bgsc/backend.production.env` once Cloudflare Proxy is enabled (`Client -> Cloudflare -> Caddy -> Gateway`).
2. **Email Quota:** Brevo Free caps at **300 emails/day** — use **Zoho ZeptoMail** or **AWS SES India** for launch day (`>300/day`).
3. **Brackets (Bucket B — Post-Launch via CI/CD):** `double_elim` generator, `ongoing` ("LIVE") / `cancelled` (forfeit) match status endpoints, manual seed ordering UI, and pre-play slot swapping are queued for `Launch 1.1+`.
4. **Full Integrations (All Wired in Code):**
   - **Google OAuth (`₹0`):** Built on backend + mobile PKCE + web `/auth/callback` (web `Login.tsx` renders username/email + password only).
   - **Strava (`₹0`):** Built in `challenge-service/src/strava/` + web `/settings/integrations` callback page.
   - **Expo Push (`₹0`):** Built on `dev` + notification tap routing; Android requires Firebase Spark FCM v1 (`google-services.json`).
   - **Phone SMS OTP (2Factor.in):** Wired in `auth.service.ts:sendPhoneOtp` (`SMS_2FACTOR_API_KEY`, optional `SMS_2FACTOR_TEMPLATE`); mobile gated by `EXPO_PUBLIC_ENABLE_PHONE_OTP=true`.
   - **WhatsApp Broadcast (Meta Cloud API INR):** Wired in `notification-service/src/broadcast/whatsapp.ts` with Meta Utility Template support (`WHATSAPP_TEMPLATE_NAME` / `WHATSAPP_TEMPLATE_LANG`) + live `coordinator+` Settings modal in `web/` (persisted in MongoDB `whatsapp_configs`, audited).

## 5. Key Paths & Verification Commands
- Backend production compose: `Backend/compose.production.yml`
- Gateway & rate limiter: `Backend/src/index.ts`, `Backend/src/gateway/rateLimit.ts`
- Deploy artifacts: `Backend/deploy/Caddyfile.example`, `Backend/deploy/backup-r2.sh`, `.github/workflows/deploy-production.yml`
- Launch docs (baseline, slightly older than `7b7b5b2`): `docs/PUBLIC_LAUNCH_CHECKLIST.md`, `docs/STUDENT_HOSTING_SETUP.md`
- Local verification:
  - `Backend/`: `npm run build && npm run typecheck && npm test` (and `npm run live-check` only against disposable local DB)
  - `web/`: `npm run build && npm run lint`
  - `mobile/`: `npx tsc --noEmit`
