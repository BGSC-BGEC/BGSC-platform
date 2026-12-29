# Stage 3D — Deterministic Route, Middleware & Client Contract Map

> Generated programmatically from source across all 12 backend services, `web/src/`, and `mobile/`. Zero guesses — 100% exact `path:line` anchors for Stage 4 & Stage 6.

## Summary Counts
- **Public Backend Routes:** 202
- **Internal Backend Routes (`/internal/*`):** 13
- **Web API Calls Extracted:** 80 (**Unmatched:** 0)
- **Mobile API Calls Extracted:** 94 (**Unmatched:** 0)
- **Public Routes Using Stale-JWT `requireRole` Without Live-DB `requireActiveUser`:** 0
- **Silent Catch Hotspots:** Web=8, Mobile=34

## 1. Automatic Diff — Unmatched Web API Calls (HIGH PRIORITY FOR STAGE 4)
_None — every extracted Web call matched a mounted Backend route._

## 2. Automatic Diff — Unmatched Mobile API Calls (HIGH PRIORITY FOR STAGE 4)
_None — every extracted Mobile call matched a mounted Backend route._

## 3. Stale-JWT `requireRole` Without Live-DB `requireActiveUser` (RBAC Check)
_None — all role-gated routes use `requireActiveUser`._

## 4. Service Mounts (`Backend/apps/*/src/index.ts`)
- `announcement-service`: `/announcements` -> `Backend/apps/announcement-service/src/announcements/announcement.routes.ts`
- `announcement-service`: `/internal` -> `Backend/apps/announcement-service/src/internal/internal.routes.ts`
- `auth-service`: `/auth` -> `Backend/apps/auth-service/src/auth/auth.routes.ts`
- `auth-service`: `/account` -> `Backend/apps/auth-service/src/auth/auth.routes.ts`
- `bracket-service`: `/brackets` -> `Backend/apps/bracket-service/src/brackets/bracket.routes.ts`
- `bracket-service`: `/matches` -> `Backend/apps/bracket-service/src/matches/match.routes.ts`
- `challenge-service`: `/challenges` -> `Backend/apps/challenge-service/src/challenges/challenge.routes.ts`
- `challenge-service`: `/strava` -> `Backend/apps/challenge-service/src/strava/strava.routes.ts`
- `event-service`: `/events` -> `Backend/apps/event-service/src/events/event.routes.ts`
- `event-service`: `/auction` -> `Backend/apps/event-service/src/auction/auction.routes.ts`
- `event-service`: `/internal` -> `Backend/apps/event-service/src/internal/internal.routes.ts`
- `feedback-service`: `/feedback` -> `Backend/apps/feedback-service/src/feedback/feedback.routes.ts`
- `feedback-service`: `/contact` -> `Backend/apps/feedback-service/src/feedback/feedback.routes.ts`
- `leaderboard-service`: `/leaderboards` -> `Backend/apps/leaderboard-service/src/leaderboard/leaderboard.routes.ts`
- `leaderboard-service`: `/hall-of-fame` -> `Backend/apps/leaderboard-service/src/hall-of-fame/hallOfFame.routes.ts`
- `media-service`: `/media` -> `Backend/apps/media-service/src/media/media.routes.ts`
- `notification-service`: `/notifications` -> `Backend/apps/notification-service/src/notifications/notification.routes.ts`
- `points-service`: `/points` -> `Backend/apps/points-service/src/points/points.routes.ts`
- `points-service`: `/internal` -> `Backend/apps/points-service/src/internal/internal.routes.ts`
- `registration-service`: `/forms` -> `Backend/apps/registration-service/src/forms/form.routes.ts`
- `registration-service`: `/registrations` -> `Backend/apps/registration-service/src/registrations/registration.routes.ts`
- `registration-service`: `/teams` -> `Backend/apps/registration-service/src/teams/team.routes.ts`
- `registration-service`: `/internal` -> `Backend/apps/registration-service/src/internal/internal.routes.ts`
- `user-service`: `/users` -> `Backend/apps/user-service/src/users/user.routes.ts`

## 5. Complete Public Backend Route Inventory
| Service | Method | Path | Middleware | Source |
|---|---|---|---|---|
| `announcement-service` | `GET` | `/announcements/heads` | `optionalAuth` | `Backend/apps/announcement-service/src/announcements/announcement.routes.ts:32` |
| `announcement-service` | `GET` | `/announcements/unread-count` | `requireAuth` | `Backend/apps/announcement-service/src/announcements/announcement.routes.ts:33` |
| `announcement-service` | `POST` | `/announcements/read-all` | `requireAuth` | `Backend/apps/announcement-service/src/announcements/announcement.routes.ts:34` |
| `announcement-service` | `GET` | `/announcements/stats` | `requireAuth`, `requireActiveUser(UserRole.COORDINATOR)`, `validate({ query: StatsQuery })` | `Backend/apps/announcement-service/src/announcements/announcement.routes.ts:37` |
| `announcement-service` | `GET` | `/announcements` | `optionalAuth`, `validate({ query: ListAnnouncementsQuery })` | `Backend/apps/announcement-service/src/announcements/announcement.routes.ts:46` |
| `announcement-service` | `POST` | `/announcements` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ body: CreateAnnouncementSchema })` | `Backend/apps/announcement-service/src/announcements/announcement.routes.ts:49` |
| `announcement-service` | `POST` | `/announcements/:id/publish` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: IdParams, body: PublishAnnouncementSch...` | `Backend/apps/announcement-service/src/announcements/announcement.routes.ts:57` |
| `announcement-service` | `POST` | `/announcements/:id/unschedule` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: IdParams })` | `Backend/apps/announcement-service/src/announcements/announcement.routes.ts:65` |
| `announcement-service` | `POST` | `/announcements/:id/read` | `requireAuth`, `validate({ params: IdParams })` | `Backend/apps/announcement-service/src/announcements/announcement.routes.ts:73` |
| `announcement-service` | `PATCH` | `/announcements/:id` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: IdParams, body: UpdateAnnouncementSche...` | `Backend/apps/announcement-service/src/announcements/announcement.routes.ts:75` |
| `announcement-service` | `DELETE` | `/announcements/:id` | `requireAuth`, `requireActiveUser(UserRole.COORDINATOR)`, `validate({ params: IdParams })` | `Backend/apps/announcement-service/src/announcements/announcement.routes.ts:83` |
| `announcement-service` | `GET` | `/announcements/:id/audit` | `requireAuth`, `requireActiveUser(UserRole.FOUNDER)`, `validate({ params: IdParams })` | `Backend/apps/announcement-service/src/announcements/announcement.routes.ts:91` |
| `announcement-service` | `GET` | `/announcements/:id/stats` | `requireAuth`, `requireActiveUser(UserRole.COORDINATOR)`, `validate({ params: IdParams })` | `Backend/apps/announcement-service/src/announcements/announcement.routes.ts:101` |
| `announcement-service` | `GET` | `/announcements/:id` | `optionalAuth`, `validate({ params: IdParams })` | `Backend/apps/announcement-service/src/announcements/announcement.routes.ts:110` |
| `auth-service` | `POST` | `/auth/register` | `validate({ body: RegisterSchema })` | `Backend/apps/auth-service/src/auth/auth.routes.ts:32` |
| `auth-service` | `POST` | `/auth/register/verify` | `validate({ body: VerifyRegistrationSchema })` | `Backend/apps/auth-service/src/auth/auth.routes.ts:33` |
| `auth-service` | `POST` | `/auth/login` | `validate({ body: LoginSchema })` | `Backend/apps/auth-service/src/auth/auth.routes.ts:34` |
| `auth-service` | `POST` | `/auth/refresh` | `validate({ body: RefreshTokenSchema })` | `Backend/apps/auth-service/src/auth/auth.routes.ts:35` |
| `auth-service` | `POST` | `/auth/logout` | `optionalAuth`, `validate({ body: LogoutSchema })` | `Backend/apps/auth-service/src/auth/auth.routes.ts:39` |
| `auth-service` | `POST` | `/auth/verify-email` | `validate({ body: VerifyEmailSchema })` | `Backend/apps/auth-service/src/auth/auth.routes.ts:43` |
| `auth-service` | `POST` | `/auth/resend-verification` | `validate({ body: ResendVerificationSchema })` | `Backend/apps/auth-service/src/auth/auth.routes.ts:44` |
| `auth-service` | `POST` | `/auth/forgot-password` | `validate({ body: ForgotPasswordSchema })` | `Backend/apps/auth-service/src/auth/auth.routes.ts:51` |
| `auth-service` | `POST` | `/auth/reset-password` | `validate({ body: ResetPasswordSchema })` | `Backend/apps/auth-service/src/auth/auth.routes.ts:56` |
| `auth-service` | `GET` | `/auth/google` | _public_ | `Backend/apps/auth-service/src/auth/auth.routes.ts:72` |
| `auth-service` | `GET` | `/auth/google/callback` | _public_ | `Backend/apps/auth-service/src/auth/auth.routes.ts:73` |
| `auth-service` | `POST` | `/auth/google/exchange` | `validate({ body: GoogleExchangeSchema })` | `Backend/apps/auth-service/src/auth/auth.routes.ts:74` |
| `auth-service` | `POST` | `/auth/phone/send-otp` | `requireAuth`, `requireActiveUser()`, `validate({ body: SendPhoneOtpSchema })` | `Backend/apps/auth-service/src/auth/auth.routes.ts:78` |
| `auth-service` | `POST` | `/auth/phone/verify-otp` | `requireAuth`, `requireActiveUser()`, `validate({ body: VerifyPhoneOtpSchema })` | `Backend/apps/auth-service/src/auth/auth.routes.ts:85` |
| `auth-service` | `POST` | `/account/reactivate` | `validate({ body: ReactivateAccountSchema })` | `Backend/apps/auth-service/src/auth/auth.routes.ts:65` |
| `bracket-service` | `POST` | `/brackets` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ body: GenerateBracketSchema })` | `Backend/apps/bracket-service/src/brackets/bracket.routes.ts:16` |
| `bracket-service` | `GET` | `/brackets/:event_id/standings` | `optionalAuth`, `validate({ params: EventIdParams })` | `Backend/apps/bracket-service/src/brackets/bracket.routes.ts:24` |
| `bracket-service` | `GET` | `/brackets/:event_id` | `optionalAuth`, `validate({ params: EventIdParams })` | `Backend/apps/bracket-service/src/brackets/bracket.routes.ts:25` |
| `bracket-service` | `DELETE` | `/brackets/:event_id` | `requireAuth`, `requireActiveUser(UserRole.COORDINATOR)`, `validate({ params: EventIdParams })` | `Backend/apps/bracket-service/src/brackets/bracket.routes.ts:27` |
| `bracket-service` | `GET` | `/matches` | `optionalAuth`, `validate({ query: ListMatchesQuery })` | `Backend/apps/bracket-service/src/matches/match.routes.ts:17` |
| `bracket-service` | `PATCH` | `/matches/:id/schedule` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: MatchIdParams, body: ScheduleMatchSche...` | `Backend/apps/bracket-service/src/matches/match.routes.ts:19` |
| `bracket-service` | `PATCH` | `/matches/:id` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: MatchIdParams, body: ReportResultSchem...` | `Backend/apps/bracket-service/src/matches/match.routes.ts:27` |
| `bracket-service` | `GET` | `/matches/:id` | `optionalAuth`, `validate({ params: MatchIdParams })` | `Backend/apps/bracket-service/src/matches/match.routes.ts:35` |
| `challenge-service` | `GET` | `/challenges/me/participations` | `requireAuth`, `validate({ query: MyParticipationsQuery })` | `Backend/apps/challenge-service/src/challenges/challenge.routes.ts:35` |
| `challenge-service` | `GET` | `/challenges/participations/:id` | `requireAuth`, `validate({ params: IdParams })` | `Backend/apps/challenge-service/src/challenges/challenge.routes.ts:37` |
| `challenge-service` | `PATCH` | `/challenges/participations/:id/progress` | `requireAuth`, `validate({ params: IdParams, body: ProgressBody })` | `Backend/apps/challenge-service/src/challenges/challenge.routes.ts:38` |
| `challenge-service` | `POST` | `/challenges/participations/:id/submit` | `requireAuth`, `requireActiveUser(UserRole.GUEST)`, `validate({ params: IdParams, body: SubmitBody })` | `Backend/apps/challenge-service/src/challenges/challenge.routes.ts:45` |
| `challenge-service` | `POST` | `/challenges/participations/:id/review` | `requireAuth`, `requireActiveUser(UserRole.GUEST)`, `validate({ params: IdParams, body: ReviewBody })` | `Backend/apps/challenge-service/src/challenges/challenge.routes.ts:51` |
| `challenge-service` | `POST` | `/challenges/participations/:id/withdraw` | `requireAuth`, `requireActiveUser(UserRole.GUEST)`, `validate({ params: IdParams, body: WithdrawBody })` | `Backend/apps/challenge-service/src/challenges/challenge.routes.ts:61` |
| `challenge-service` | `GET` | `/challenges` | `requireAuth`, `validate({ query: ListChallengesQuery })` | `Backend/apps/challenge-service/src/challenges/challenge.routes.ts:71` |
| `challenge-service` | `POST` | `/challenges` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ body: CreateChallengeBody })` | `Backend/apps/challenge-service/src/challenges/challenge.routes.ts:72` |
| `challenge-service` | `PATCH` | `/challenges/:id` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: IdParams, body: UpdateChallengeBody })` | `Backend/apps/challenge-service/src/challenges/challenge.routes.ts:74` |
| `challenge-service` | `DELETE` | `/challenges/:id` | `requireAuth`, `requireActiveUser(UserRole.COORDINATOR)`, `validate({ params: IdParams })` | `Backend/apps/challenge-service/src/challenges/challenge.routes.ts:80` |
| `challenge-service` | `POST` | `/challenges/:id/activate` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: IdParams })` | `Backend/apps/challenge-service/src/challenges/challenge.routes.ts:82` |
| `challenge-service` | `POST` | `/challenges/:id/complete` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: IdParams })` | `Backend/apps/challenge-service/src/challenges/challenge.routes.ts:83` |
| `challenge-service` | `POST` | `/challenges/:id/archive` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: IdParams })` | `Backend/apps/challenge-service/src/challenges/challenge.routes.ts:84` |
| `challenge-service` | `POST` | `/challenges/:id/accept` | `requireAuth`, `requireActiveUser(UserRole.GUEST)`, `validate({ params: IdParams, body: AcceptBody })` | `Backend/apps/challenge-service/src/challenges/challenge.routes.ts:86` |
| `challenge-service` | `GET` | `/challenges/:id/participations` | `requireAuth`, `validate({ params: IdParams, query: QueueQuery })` | `Backend/apps/challenge-service/src/challenges/challenge.routes.ts:89` |
| `challenge-service` | `GET` | `/challenges/:key` | `requireAuth`, `validate({ params: KeyParams })` | `Backend/apps/challenge-service/src/challenges/challenge.routes.ts:93` |
| `challenge-service` | `GET` | `/strava/callback` | `requireAuth` | `Backend/apps/challenge-service/src/strava/strava.routes.ts:25` |
| `challenge-service` | `GET` | `/strava/connect` | `requireAuth` | `Backend/apps/challenge-service/src/strava/strava.routes.ts:29` |
| `challenge-service` | `POST` | `/strava/link` | `requireAuth`, `requireActiveUser(UserRole.GUEST)`, `validate({ body: LinkBody })` | `Backend/apps/challenge-service/src/strava/strava.routes.ts:31` |
| `challenge-service` | `GET` | `/strava/status` | `requireAuth` | `Backend/apps/challenge-service/src/strava/strava.routes.ts:32` |
| `challenge-service` | `DELETE` | `/strava/disconnect` | `requireAuth` | `Backend/apps/challenge-service/src/strava/strava.routes.ts:33` |
| `challenge-service` | `POST` | `/strava/sync` | `requireAuth`, `requireActiveUser(UserRole.GUEST)` | `Backend/apps/challenge-service/src/strava/strava.routes.ts:36` |
| `challenge-service` | `GET` | `/strava/activities` | `requireAuth`, `validate({ query: ActivitiesQuery })` | `Backend/apps/challenge-service/src/strava/strava.routes.ts:37` |
| `challenge-service` | `GET` | `/strava/users/:id/activities` | `requireAuth`, `validate({ params: UserIdParams, query: ActivitiesQuery })` | `Backend/apps/challenge-service/src/strava/strava.routes.ts:38` |
| `event-service` | `GET` | `/events/:ref/auction/live` | `optionalAuth` | `Backend/apps/event-service/src/events/../auction/auction.routes.ts:143` |
| `event-service` | `GET` | `/events/:ref/auction/lots` | `optionalAuth`, `validate({ query: QueryLotsSchema })` | `Backend/apps/event-service/src/events/../auction/auction.routes.ts:144` |
| `event-service` | `POST` | `/events/:ref/auction/lots` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ body: CreateLotsSchema })` | `Backend/apps/event-service/src/events/../auction/auction.routes.ts:150` |
| `event-service` | `POST` | `/events/:ref/auction/start` | `requireAuth`, `requireActiveUser(UserRole.CORE)` | `Backend/apps/event-service/src/events/../auction/auction.routes.ts:157` |
| `event-service` | `POST` | `/events/:ref/auction/pause` | `requireAuth`, `requireActiveUser(UserRole.CORE)` | `Backend/apps/event-service/src/events/../auction/auction.routes.ts:163` |
| `event-service` | `POST` | `/events/:ref/auction/resume` | `requireAuth`, `requireActiveUser(UserRole.CORE)` | `Backend/apps/event-service/src/events/../auction/auction.routes.ts:169` |
| `event-service` | `POST` | `/events/:ref/auction/close` | `requireAuth`, `requireActiveUser(UserRole.CORE)` | `Backend/apps/event-service/src/events/../auction/auction.routes.ts:175` |
| `event-service` | `PATCH` | `/events/:ref/auction/config` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ body: UpdateAuctionConfigSchema })` | `Backend/apps/event-service/src/events/../auction/auction.routes.ts:181` |
| `event-service` | `PATCH` | `/events/:ref/auction/teams/:teamId/budget` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: TeamIdParamSchema, body: OverrideCapta...` | `Backend/apps/event-service/src/events/../auction/auction.routes.ts:188` |
| `event-service` | `GET` | `/events/:ref/auction/budget-preview` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: EventRefParamSchema })` | `Backend/apps/event-service/src/events/../auction/auction.routes.ts:195` |
| `event-service` | `GET` | `/events` | `optionalAuth`, `validate({ query: QueryEventsSchema })` | `Backend/apps/event-service/src/events/event.routes.ts:19` |
| `event-service` | `GET` | `/events/:ref` | `optionalAuth`, `validate({ params: RefParamSchema })` | `Backend/apps/event-service/src/events/event.routes.ts:20` |
| `event-service` | `GET` | `/events/:ref/eligibility` | `requireAuth`, `validate({ params: RefParamSchema })` | `Backend/apps/event-service/src/events/event.routes.ts:23` |
| `event-service` | `GET` | `/events/:ref/my-registration` | `requireAuth`, `validate({ params: RefParamSchema })` | `Backend/apps/event-service/src/events/event.routes.ts:24` |
| `event-service` | `GET` | `/events/:ref/participants/stats` | `optionalAuth`, `validate({ params: RefParamSchema })` | `Backend/apps/event-service/src/events/event.routes.ts:27` |
| `event-service` | `GET` | `/events/:ref/participants` | `optionalAuth`, `validate({ params: RefParamSchema, query: QueryParticipan...` | `Backend/apps/event-service/src/events/event.routes.ts:28` |
| `event-service` | `GET` | `/events/:ref/waitlist` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: RefParamSchema })` | `Backend/apps/event-service/src/events/event.routes.ts:31` |
| `event-service` | `POST` | `/events/:ref/waitlist/:registrationId/promote` | `requireAuth`, `requireActiveUser(UserRole.CORE)` | `Backend/apps/event-service/src/events/event.routes.ts:32` |
| `event-service` | `GET` | `/events/:ref/attendance` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: RefParamSchema })` | `Backend/apps/event-service/src/events/event.routes.ts:40` |
| `event-service` | `POST` | `/events/:ref/attendance` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: RefParamSchema, body: RecordAttendance...` | `Backend/apps/event-service/src/events/event.routes.ts:44` |
| `event-service` | `GET` | `/events/:ref/captains` | `optionalAuth`, `validate({ params: RefParamSchema })` | `Backend/apps/event-service/src/events/event.routes.ts:53` |
| `event-service` | `POST` | `/events/:ref/captains` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: RefParamSchema, body: ManageCaptainSch...` | `Backend/apps/event-service/src/events/event.routes.ts:54` |
| `event-service` | `DELETE` | `/events/:ref/captains/:userId` | `requireAuth`, `requireActiveUser(UserRole.CORE)` | `Backend/apps/event-service/src/events/event.routes.ts:61` |
| `event-service` | `POST` | `/events` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ body: CreateEventSchema })` | `Backend/apps/event-service/src/events/event.routes.ts:70` |
| `event-service` | `PATCH` | `/events/:ref` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: RefParamSchema, body: UpdateEventSchem...` | `Backend/apps/event-service/src/events/event.routes.ts:71` |
| `event-service` | `DELETE` | `/events/:ref` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: RefParamSchema })` | `Backend/apps/event-service/src/events/event.routes.ts:79` |
| `event-service` | `POST` | `/events/:ref/media` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: RefParamSchema })` | `Backend/apps/event-service/src/events/event.routes.ts:83` |
| `event-service` | `GET` | `/auction/events/:ref/live` | `optionalAuth`, `validate({ params: EventRefParamSchema })` | `Backend/apps/event-service/src/auction/auction.routes.ts:27` |
| `event-service` | `GET` | `/auction/events/:ref/lots` | `optionalAuth`, `validate({ params: EventRefParamSchema, query: QueryLotsS...` | `Backend/apps/event-service/src/auction/auction.routes.ts:34` |
| `event-service` | `GET` | `/auction/lots/:id` | `optionalAuth`, `validate({ params: LotIdParamSchema })` | `Backend/apps/event-service/src/auction/auction.routes.ts:41` |
| `event-service` | `POST` | `/auction/lots/:id/bid` | `requireAuth`, `requireActiveUser()`, `validate({ params: LotIdParamSchema, body: PlaceBidSchema })` | `Backend/apps/event-service/src/auction/auction.routes.ts:50` |
| `event-service` | `POST` | `/auction/events/:ref/lots` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: EventRefParamSchema, body: CreateLotsS...` | `Backend/apps/event-service/src/auction/auction.routes.ts:60` |
| `event-service` | `POST` | `/auction/events/:ref/start` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: EventRefParamSchema })` | `Backend/apps/event-service/src/auction/auction.routes.ts:68` |
| `event-service` | `POST` | `/auction/events/:ref/pause` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: EventRefParamSchema })` | `Backend/apps/event-service/src/auction/auction.routes.ts:76` |
| `event-service` | `POST` | `/auction/events/:ref/resume` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: EventRefParamSchema })` | `Backend/apps/event-service/src/auction/auction.routes.ts:84` |
| `event-service` | `POST` | `/auction/events/:ref/close` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: EventRefParamSchema })` | `Backend/apps/event-service/src/auction/auction.routes.ts:92` |
| `event-service` | `PATCH` | `/auction/events/:ref/config` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: EventRefParamSchema, body: UpdateAucti...` | `Backend/apps/event-service/src/auction/auction.routes.ts:100` |
| `event-service` | `PATCH` | `/auction/events/:ref/teams/:teamId/budget` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: TeamIdParamSchema, body: OverrideCapta...` | `Backend/apps/event-service/src/auction/auction.routes.ts:108` |
| `event-service` | `GET` | `/auction/events/:ref/budget-preview` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: EventRefParamSchema })` | `Backend/apps/event-service/src/auction/auction.routes.ts:116` |
| `event-service` | `POST` | `/auction/lots/:id/advance` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: LotIdParamSchema })` | `Backend/apps/event-service/src/auction/auction.routes.ts:124` |
| `event-service` | `POST` | `/auction/lots/:id/override-price` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: LotIdParamSchema, body: OverridePriceS...` | `Backend/apps/event-service/src/auction/auction.routes.ts:132` |
| `feedback-service` | `POST` | `/feedback` | `optionalAuth`, `validate({ body: SubmitFeedbackSchema })` | `Backend/apps/feedback-service/src/feedback/feedback.routes.ts:23` |
| `feedback-service` | `GET` | `/feedback/me` | `requireAuth`, `validate({ query: ListTicketsQuery })` | `Backend/apps/feedback-service/src/feedback/feedback.routes.ts:26` |
| `feedback-service` | `GET` | `/feedback` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ query: ListTicketsQuery })` | `Backend/apps/feedback-service/src/feedback/feedback.routes.ts:29` |
| `feedback-service` | `PATCH` | `/feedback/:ticket_no/status` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: TicketNoParams, body: UpdateStatusSche...` | `Backend/apps/feedback-service/src/feedback/feedback.routes.ts:37` |
| `feedback-service` | `PATCH` | `/feedback/:ticket_no/severity` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: TicketNoParams, body: UpdateSeveritySc...` | `Backend/apps/feedback-service/src/feedback/feedback.routes.ts:45` |
| `feedback-service` | `GET` | `/feedback/:ticket_no` | `optionalAuth`, `validate({ params: TicketNoParams })` | `Backend/apps/feedback-service/src/feedback/feedback.routes.ts:55` |
| `feedback-service` | `POST` | `/contact` | `optionalAuth`, `validate({ body: SubmitContactSchema })` | `Backend/apps/feedback-service/src/feedback/feedback.routes.ts:59` |
| `leaderboard-service` | `GET` | `/leaderboards/global` | `validate({ query: QueryGlobalLeaderboardSchema })` | `Backend/apps/leaderboard-service/src/leaderboard/leaderboard.routes.ts:16` |
| `leaderboard-service` | `GET` | `/leaderboards/global/me` | `requireAuth`, `validate({ query: QueryGlobalLeaderboardSchema })` | `Backend/apps/leaderboard-service/src/leaderboard/leaderboard.routes.ts:22` |
| `leaderboard-service` | `GET` | `/leaderboards/events/:ref` | `validate({ params: EventRefParamSchema, query: QueryEvent...` | `Backend/apps/leaderboard-service/src/leaderboard/leaderboard.routes.ts:29` |
| `leaderboard-service` | `GET` | `/leaderboards/events/:ref/podium` | `validate({ params: EventRefParamSchema })` | `Backend/apps/leaderboard-service/src/leaderboard/leaderboard.routes.ts:35` |
| `leaderboard-service` | `GET` | `/leaderboards/events/:ref/snapshots` | `validate({ params: EventRefParamSchema })` | `Backend/apps/leaderboard-service/src/leaderboard/leaderboard.routes.ts:41` |
| `leaderboard-service` | `GET` | `/leaderboards/events/:ref/me` | `requireAuth`, `validate({ params: EventRefParamSchema })` | `Backend/apps/leaderboard-service/src/leaderboard/leaderboard.routes.ts:48` |
| `leaderboard-service` | `GET` | `/leaderboards/events/:ref/project` | `requireAuth`, `validate({ params: EventRefParamSchema, query: ProjectInv...` | `Backend/apps/leaderboard-service/src/leaderboard/leaderboard.routes.ts:55` |
| `leaderboard-service` | `POST` | `/leaderboards/events/:ref/invest` | `requireAuth`, `requireActiveUser()`, `validate({ params: EventRefParamSchema, body: InvestPoint...` | `Backend/apps/leaderboard-service/src/leaderboard/leaderboard.routes.ts:62` |
| `leaderboard-service` | `PUT` | `/leaderboards/events/:ref/scores` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: EventRefParamSchema, body: SubmitScore...` | `Backend/apps/leaderboard-service/src/leaderboard/leaderboard.routes.ts:72` |
| `leaderboard-service` | `POST` | `/leaderboards/events/:ref/scores` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: EventRefParamSchema, body: SubmitScore...` | `Backend/apps/leaderboard-service/src/leaderboard/leaderboard.routes.ts:80` |
| `leaderboard-service` | `GET` | `/hall-of-fame` | `validate({ query: schemas.HallOfFameQuerySchema })` | `Backend/apps/leaderboard-service/src/hall-of-fame/hallOfFame.routes.ts:9` |
| `leaderboard-service` | `GET` | `/hall-of-fame/featured` | _public_ | `Backend/apps/leaderboard-service/src/hall-of-fame/hallOfFame.routes.ts:10` |
| `leaderboard-service` | `GET` | `/hall-of-fame/:slugOrId` | `validate({ params: schemas.HallOfFameSlugOrIdParamSchema })` | `Backend/apps/leaderboard-service/src/hall-of-fame/hallOfFame.routes.ts:11` |
| `leaderboard-service` | `POST` | `/hall-of-fame` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ body: schemas.CreateHallOfFameEntrySchema })` | `Backend/apps/leaderboard-service/src/hall-of-fame/hallOfFame.routes.ts:15` |
| `leaderboard-service` | `PATCH` | `/hall-of-fame/:id` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: schemas.HallOfFameIdParamSchema, body:...` | `Backend/apps/leaderboard-service/src/hall-of-fame/hallOfFame.routes.ts:23` |
| `leaderboard-service` | `DELETE` | `/hall-of-fame/:id` | `requireAuth`, `requireActiveUser(UserRole.COORDINATOR)`, `validate({ params: schemas.HallOfFameIdParamSchema })` | `Backend/apps/leaderboard-service/src/hall-of-fame/hallOfFame.routes.ts:31` |
| `media-service` | `POST` | `/media/upload` | `requireAuth`, `requireActiveUser()`, `validate({ query: UploadMediaQuerySchema })` | `Backend/apps/media-service/src/media/media.routes.ts:26` |
| `media-service` | `GET` | `/media/albums` | `optionalAuth`, `validate({ query: ListAlbumsQuerySchema })` | `Backend/apps/media-service/src/media/media.routes.ts:39` |
| `media-service` | `POST` | `/media/albums` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ body: CreateAlbumSchema })` | `Backend/apps/media-service/src/media/media.routes.ts:40` |
| `media-service` | `GET` | `/media/albums/:id` | `optionalAuth`, `validate({ params: AlbumRefParams })` | `Backend/apps/media-service/src/media/media.routes.ts:47` |
| `media-service` | `GET` | `/media/moderation/pending` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ query: PageQuerySchema })` | `Backend/apps/media-service/src/media/media.routes.ts:50` |
| `media-service` | `PATCH` | `/media/:id/moderate` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: MediaIdParams, body: ModerateMediaSche...` | `Backend/apps/media-service/src/media/media.routes.ts:57` |
| `media-service` | `POST` | `/media/:id/like` | `requireAuth`, `requireActiveUser()`, `validate({ params: MediaIdParams })` | `Backend/apps/media-service/src/media/media.routes.ts:66` |
| `media-service` | `GET` | `/media/:id/file` | `requireAuth`, `validate({ params: MediaIdParams })` | `Backend/apps/media-service/src/media/media.routes.ts:69` |
| `media-service` | `GET` | `/media/:id` | `optionalAuth`, `validate({ params: MediaIdParams })` | `Backend/apps/media-service/src/media/media.routes.ts:70` |
| `media-service` | `PATCH` | `/media/:id` | `requireAuth`, `requireActiveUser()`, `validate({ params: MediaIdParams, body: UpdateMediaSchema })` | `Backend/apps/media-service/src/media/media.routes.ts:71` |
| `media-service` | `DELETE` | `/media/:id` | `requireAuth`, `requireActiveUser()`, `validate({ params: MediaIdParams })` | `Backend/apps/media-service/src/media/media.routes.ts:78` |
| `media-service` | `GET` | `/media` | `optionalAuth`, `validate({ query: ListMediaQuerySchema })` | `Backend/apps/media-service/src/media/media.routes.ts:81` |
| `notification-service` | `GET` | `/notifications/unread-count` | `requireAuth` | `Backend/apps/notification-service/src/notifications/notification.routes.ts:32` |
| `notification-service` | `GET` | `/notifications/preferences` | `requireAuth` | `Backend/apps/notification-service/src/notifications/notification.routes.ts:33` |
| `notification-service` | `PATCH` | `/notifications/preferences` | `requireAuth`, `validate({ body: UpdatePreferencesSchema })` | `Backend/apps/notification-service/src/notifications/notification.routes.ts:34` |
| `notification-service` | `POST` | `/notifications/read-all` | `requireAuth` | `Backend/apps/notification-service/src/notifications/notification.routes.ts:35` |
| `notification-service` | `POST` | `/notifications/push-token` | `requireAuth`, `validate({ body: RegisterPushTokenSchema })` | `Backend/apps/notification-service/src/notifications/notification.routes.ts:36` |
| `notification-service` | `DELETE` | `/notifications/push-token` | `requireAuth`, `validate({ body: UnregisterPushTokenSchema })` | `Backend/apps/notification-service/src/notifications/notification.routes.ts:37` |
| `notification-service` | `GET` | `/notifications/whatsapp/config` | `requireAuth`, `requireActiveUser(UserRole.COORDINATOR)` | `Backend/apps/notification-service/src/notifications/notification.routes.ts:40` |
| `notification-service` | `PATCH` | `/notifications/whatsapp/config` | `requireAuth`, `requireActiveUser(UserRole.COORDINATOR)`, `validate({ body: UpdateWhatsAppConfigSchema })` | `Backend/apps/notification-service/src/notifications/notification.routes.ts:41` |
| `notification-service` | `GET` | `/notifications` | `requireAuth`, `validate({ query: ListNotificationsQuery })` | `Backend/apps/notification-service/src/notifications/notification.routes.ts:49` |
| `notification-service` | `POST` | `/notifications/:id/read` | `requireAuth`, `validate({ params: IdParams })` | `Backend/apps/notification-service/src/notifications/notification.routes.ts:51` |
| `notification-service` | `DELETE` | `/notifications/:id` | `requireAuth`, `validate({ params: IdParams })` | `Backend/apps/notification-service/src/notifications/notification.routes.ts:52` |
| `points-service` | `GET` | `/points/me` | `requireAuth` | `Backend/apps/points-service/src/points/points.routes.ts:33` |
| `points-service` | `GET` | `/points/me/transactions` | `requireAuth`, `validate({ query: HistoryQuery })` | `Backend/apps/points-service/src/points/points.routes.ts:34` |
| `points-service` | `GET` | `/points/me/breakdown` | `requireAuth` | `Backend/apps/points-service/src/points/points.routes.ts:35` |
| `points-service` | `GET` | `/points/opportunities` | `requireAuth` | `Backend/apps/points-service/src/points/points.routes.ts:36` |
| `points-service` | `GET` | `/points/rules` | `requireAuth`, `requireActiveUser(UserRole.CORE)` | `Backend/apps/points-service/src/points/points.routes.ts:38` |
| `points-service` | `PATCH` | `/points/rules/:id` | `requireAuth`, `requireActiveUser(UserRole.COORDINATOR)`, `validate({ params: RuleIdParams, body: RulePatchBody })` | `Backend/apps/points-service/src/points/points.routes.ts:39` |
| `points-service` | `POST` | `/points/adjust` | `requireAuth`, `requireActiveUser(UserRole.COORDINATOR)`, `validate({ body: AdjustBody })` | `Backend/apps/points-service/src/points/points.routes.ts:48` |
| `points-service` | `POST` | `/points/award` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ body: AwardBody })` | `Backend/apps/points-service/src/points/points.routes.ts:54` |
| `points-service` | `GET` | `/points/users/:id` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: UserIdParams })` | `Backend/apps/points-service/src/points/points.routes.ts:58` |
| `points-service` | `GET` | `/points/users/:id/transactions` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: UserIdParams, query: HistoryQuery })` | `Backend/apps/points-service/src/points/points.routes.ts:59` |
| `points-service` | `POST` | `/points/users/:id/recalculate` | `requireAuth`, `requireActiveUser(UserRole.COORDINATOR)`, `validate({ params: UserIdParams })` | `Backend/apps/points-service/src/points/points.routes.ts:65` |
| `points-service` | `GET` | `/points/events/:eventId` | `requireAuth`, `requireActiveUser(UserRole.CORE)`, `validate({ params: EventIdParams, query: EventLedgerQuery })` | `Backend/apps/points-service/src/points/points.routes.ts:71` |
| `points-service` | `GET` | `/points/transactions/:id/audit` | `requireAuth`, `requireActiveUser(UserRole.FOUNDER)`, `validate({ params: TransactionIdParams })` | `Backend/apps/points-service/src/points/points.routes.ts:77` |
| `registration-service` | `POST` | `/forms` | `requireAuth`, `requireActiveUser()`, `validate({ body: CreateFormSchema })` | `Backend/apps/registration-service/src/forms/form.routes.ts:21` |
| `registration-service` | `GET` | `/forms` | `requireAuth`, `requireActiveUser()`, `validate({ query: ListFormsQuery })` | `Backend/apps/registration-service/src/forms/form.routes.ts:24` |
| `registration-service` | `GET` | `/forms/:id/versions/:version` | `requireAuth`, `requireActiveUser()`, `validate({ params: FormVersionParams })` | `Backend/apps/registration-service/src/forms/form.routes.ts:28` |
| `registration-service` | `GET` | `/forms/:id` | `requireAuth`, `requireActiveUser()`, `validate({ params: FormIdParams })` | `Backend/apps/registration-service/src/forms/form.routes.ts:37` |
| `registration-service` | `PATCH` | `/forms/:id` | `requireAuth`, `requireActiveUser()`, `validate({ params: FormIdParams, body: UpdateFormSchema })` | `Backend/apps/registration-service/src/forms/form.routes.ts:40` |
| `registration-service` | `POST` | `/forms/:id/publish` | `requireAuth`, `requireActiveUser()`, `validate({ params: FormIdParams })` | `Backend/apps/registration-service/src/forms/form.routes.ts:43` |
| `registration-service` | `DELETE` | `/forms/:id` | `requireAuth`, `requireActiveUser()`, `validate({ params: FormIdParams })` | `Backend/apps/registration-service/src/forms/form.routes.ts:46` |
| `registration-service` | `POST` | `/registrations` | `requireAuth`, `requireActiveUser()`, `validate({ body: SubmitRegistrationSchema })` | `Backend/apps/registration-service/src/registrations/registration.routes.ts:38` |
| `registration-service` | `POST` | `/registrations/upload-file` | `requireAuth`, `requireActiveUser()`, `validate({ query: UploadFileQuery })` | `Backend/apps/registration-service/src/registrations/registration.routes.ts:50` |
| `registration-service` | `GET` | `/registrations/me` | `requireAuth`, `validate({ query: MyRegistrationQuery })` | `Backend/apps/registration-service/src/registrations/registration.routes.ts:61` |
| `registration-service` | `GET` | `/registrations` | `requireAuth`, `requireActiveUser()`, `validate({ query: ListRegistrationsQuery })` | `Backend/apps/registration-service/src/registrations/registration.routes.ts:64` |
| `registration-service` | `GET` | `/registrations/:id/files/:field_key` | `requireAuth`, `requireActiveUser()`, `validate({ params: FileParams })` | `Backend/apps/registration-service/src/registrations/registration.routes.ts:73` |
| `registration-service` | `GET` | `/registrations/:id` | `requireAuth`, `requireActiveUser()`, `validate({ params: IdParams })` | `Backend/apps/registration-service/src/registrations/registration.routes.ts:82` |
| `registration-service` | `PATCH` | `/registrations/:id/captain-application` | `requireAuth`, `requireActiveUser()`, `validate({ params: IdParams, body: UpdateCaptainApplicati...` | `Backend/apps/registration-service/src/registrations/registration.routes.ts:85` |
| `registration-service` | `PATCH` | `/registrations/:id/status` | `requireAuth`, `requireActiveUser()`, `validate({ params: IdParams, body: UpdateStatusSchema })` | `Backend/apps/registration-service/src/registrations/registration.routes.ts:94` |
| `registration-service` | `PATCH` | `/registrations/:id/admin-answers` | `requireAuth`, `requireActiveUser()`, `validate({ params: IdParams, body: AdminAnswersSchema })` | `Backend/apps/registration-service/src/registrations/registration.routes.ts:103` |
| `registration-service` | `PATCH` | `/registrations/:id` | `requireAuth`, `requireActiveUser()`, `validate({ params: IdParams, body: UpdateRegistrationSche...` | `Backend/apps/registration-service/src/registrations/registration.routes.ts:112` |
| `registration-service` | `DELETE` | `/registrations/:id` | `requireAuth`, `requireActiveUser()`, `validate({ params: IdParams, body: CancelRegistrationSche...` | `Backend/apps/registration-service/src/registrations/registration.routes.ts:122` |
| `registration-service` | `POST` | `/teams` | `requireAuth`, `requireActiveUser()`, `validate({ body: CreateTeamSchema })` | `Backend/apps/registration-service/src/teams/team.routes.ts:23` |
| `registration-service` | `GET` | `/teams` | `requireAuth`, `validate({ query: ListTeamsQuery })` | `Backend/apps/registration-service/src/teams/team.routes.ts:26` |
| `registration-service` | `GET` | `/teams/:id` | `requireAuth`, `validate({ params: TeamIdParams })` | `Backend/apps/registration-service/src/teams/team.routes.ts:29` |
| `registration-service` | `POST` | `/teams/:id/invite` | `requireAuth`, `requireActiveUser()`, `validate({ params: TeamIdParams, body: InviteMemberSchema })` | `Backend/apps/registration-service/src/teams/team.routes.ts:32` |
| `registration-service` | `POST` | `/teams/join-by-code` | `requireAuth`, `requireActiveUser()`, `validate({ body: JoinByCodeSchema })` | `Backend/apps/registration-service/src/teams/team.routes.ts:41` |
| `registration-service` | `POST` | `/teams/:id/join` | `requireAuth`, `requireActiveUser()`, `validate({ params: TeamIdParams })` | `Backend/apps/registration-service/src/teams/team.routes.ts:44` |
| `registration-service` | `DELETE` | `/teams/:id/members/:user_id` | `requireAuth`, `requireActiveUser()`, `validate({ params: TeamMemberParams, body: RemoveMemberSc...` | `Backend/apps/registration-service/src/teams/team.routes.ts:47` |
| `registration-service` | `PATCH` | `/teams/:id/lock` | `requireAuth`, `requireActiveUser()`, `validate({ params: TeamIdParams })` | `Backend/apps/registration-service/src/teams/team.routes.ts:56` |
| `registration-service` | `DELETE` | `/teams/:id` | `requireAuth`, `requireActiveUser()`, `validate({ params: TeamIdParams, body: RemoveMemberSchema })` | `Backend/apps/registration-service/src/teams/team.routes.ts:59` |
| `user-service` | `GET` | `/users/me` | `requireAuth` | `Backend/apps/user-service/src/users/user.routes.ts:32` |
| `user-service` | `PATCH` | `/users/me` | `requireAuth`, `validate({ body: UpdateProfileSchema })` | `Backend/apps/user-service/src/users/user.routes.ts:33` |
| `user-service` | `PATCH` | `/users/me/settings` | `requireAuth`, `validate({ body: UpdateSettingsSchema })` | `Backend/apps/user-service/src/users/user.routes.ts:34` |
| `user-service` | `GET` | `/users/me/deletion-preview` | `requireAuth` | `Backend/apps/user-service/src/users/user.routes.ts:35` |
| `user-service` | `DELETE` | `/users/me` | `requireAuth`, `validate({ body: DeleteAccountSchema })` | `Backend/apps/user-service/src/users/user.routes.ts:36` |
| `user-service` | `POST` | `/users/me/avatar` | `requireAuth` | `Backend/apps/user-service/src/users/user.routes.ts:43` |
| `user-service` | `DELETE` | `/users/me/avatar` | `requireAuth` | `Backend/apps/user-service/src/users/user.routes.ts:50` |
| `user-service` | `GET` | `/users/search` | `requireAuth`, `requireActiveUser()`, `validate({ query: SearchQuery })` | `Backend/apps/user-service/src/users/user.routes.ts:55` |
| `user-service` | `GET` | `/users` | `requireAuth`, `requireActiveUser(UserRole.COORDINATOR)`, `validate({ query: ListUsersQuery })` | `Backend/apps/user-service/src/users/user.routes.ts:56` |
| `user-service` | `GET` | `/users/:ref/player-card` | `requireAuth`, `requireActiveUser()`, `validate({ params: RefParams })` | `Backend/apps/user-service/src/users/user.routes.ts:61` |
| `user-service` | `GET` | `/users/:ref/audit` | `requireAuth`, `requireActiveUser(UserRole.COORDINATOR)`, `validate({ params: RefParams })` | `Backend/apps/user-service/src/users/user.routes.ts:63` |
| `user-service` | `PATCH` | `/users/:ref/role` | `requireAuth`, `requireActiveUser(UserRole.COORDINATOR)`, `validate({ params: RefParams, body: ChangeRoleSchema })` | `Backend/apps/user-service/src/users/user.routes.ts:74` |
| `user-service` | `PATCH` | `/users/:ref/status` | `requireAuth`, `requireActiveUser(UserRole.COORDINATOR)`, `validate({ params: RefParams, body: ChangeStatusSchema })` | `Backend/apps/user-service/src/users/user.routes.ts:83` |
| `user-service` | `GET` | `/users/:ref` | `requireAuth`, `requireActiveUser()`, `validate({ params: RefParams })` | `Backend/apps/user-service/src/users/user.routes.ts:91` |

## 6. Internal Backend Route Inventory (`/internal/*`)
| Service | Method | Path | Middleware | Source |
|---|---|---|---|---|
| `announcement-service` | `PATCH` | `/internal/announcements/:id/delivery` | `requireServiceToken`, `validate({ params: IdParams, body: RecordDeliverySchema })` | `Backend/apps/announcement-service/src/internal/internal.routes.ts:21` |
| `event-service` | `POST` | `/internal/events/:eventId/reserve-seat` | `requireServiceToken`, `validate({ body: ReserveSeatSchema })` | `Backend/apps/event-service/src/internal/internal.routes.ts:12` |
| `event-service` | `POST` | `/internal/events/:eventId/release-seat` | `requireServiceToken`, `validate({ body: ReleaseSeatSchema })` | `Backend/apps/event-service/src/internal/internal.routes.ts:21` |
| `points-service` | `POST` | `/internal/points/spend` | `requireServiceToken`, `validate({ body: SpendBody })` | `Backend/apps/points-service/src/internal/internal.routes.ts:17` |
| `points-service` | `POST` | `/internal/points/refund` | `requireServiceToken`, `validate({ body: RefundBody })` | `Backend/apps/points-service/src/internal/internal.routes.ts:30` |
| `registration-service` | `POST` | `/internal/registrations/attendance` | `requireServiceToken`, `validate({ body: z.object({ event_id: Id, marked_by: z.st...` | `Backend/apps/registration-service/src/internal/internal.routes.ts:24` |
| `registration-service` | `POST` | `/internal/registrations/:id/promote` | `requireServiceToken`, `validate({ params: IdParams, body: z.object({ by: z.string()` | `Backend/apps/registration-service/src/internal/internal.routes.ts:40` |
| `registration-service` | `POST` | `/internal/teams/:id/debit-purse` | `requireServiceToken`, `validate({ params: IdParams, body: Amount })` | `Backend/apps/registration-service/src/internal/internal.routes.ts:61` |
| `registration-service` | `POST` | `/internal/teams/:id/refund-purse` | `requireServiceToken`, `validate({ params: IdParams, body: Amount })` | `Backend/apps/registration-service/src/internal/internal.routes.ts:70` |
| `registration-service` | `POST` | `/internal/teams/:id/add-member` | `requireServiceToken`, `validate({ params: IdParams, body: z.object({ user_id: Id...` | `Backend/apps/registration-service/src/internal/internal.routes.ts:79` |
| `registration-service` | `POST` | `/internal/events/:eventId/auction-purses` | `requireServiceToken`, `validate({ params: EventParams, body: z.object({ purse_to...` | `Backend/apps/registration-service/src/internal/internal.routes.ts:96` |
| `registration-service` | `PATCH` | `/internal/teams/:id/auction-budget` | `requireServiceToken`, `validate({ params: IdParams, body: z.object({ purse_total...` | `Backend/apps/registration-service/src/internal/internal.routes.ts:105` |
| `registration-service` | `POST` | `/internal/teams/:id/lock` | `requireServiceToken`, `validate({ params: IdParams })` | `Backend/apps/registration-service/src/internal/internal.routes.ts:130` |

## 7. Complete Web Client Calls (`web/src/`)
| Method | Path | Matched? | Source |
|---|---|---|---|
| `POST` | `/auth/forgot-password` | YES | `web/src/pages/Login.tsx:51` |
| `POST` | `/auth/reset-password` | YES | `web/src/pages/Login.tsx:55` |
| `GET` | `/announcements?${qs.toString()}` | YES | `web/src/services/announcementService.ts:150` |
| `POST` | `/announcements` | YES | `web/src/services/announcementService.ts:260` |
| `DELETE` | `/announcements/${id}` | YES | `web/src/services/announcementService.ts:274` |
| `POST` | `/announcements/${id}/publish` | YES | `web/src/services/announcementService.ts:302` |
| `POST` | `/announcements/${id}/unschedule` | YES | `web/src/services/announcementService.ts:319` |
| `GET` | `/events/${eventId}/auction/live` | YES | `web/src/services/auctionService.ts:111` |
| `GET` | `/events/${eventId}/auction/lots${query}` | YES | `web/src/services/auctionService.ts:132` |
| `POST` | `/auction/lots/${lotId}/bid` | YES | `web/src/services/auctionService.ts:218` |
| `POST` | `/auction/lots/${lotId}/advance` | YES | `web/src/services/auctionService.ts:305` |
| `POST` | `/auction/events/${eventId}/start` | YES | `web/src/services/auctionService.ts:325` |
| `POST` | `/auction/events/${eventId}/close` | YES | `web/src/services/auctionService.ts:339` |
| `POST` | `/auction/events/${eventId}/pause` | YES | `web/src/services/auctionService.ts:354` |
| `POST` | `/auction/events/${eventId}/resume` | YES | `web/src/services/auctionService.ts:369` |
| `PATCH` | `/auction/events/${eventId}/config` | YES | `web/src/services/auctionService.ts:397` |
| `POST` | `/auction/events/${eventId}/lots` | YES | `web/src/services/auctionService.ts:440` |
| `GET` | `/brackets/${eventId}` | YES | `web/src/services/bracketService.ts:246` |
| `GET` | `/matches?event_id=${eventId}` | YES | `web/src/services/bracketService.ts:252` |
| `POST` | `/brackets` | YES | `web/src/services/bracketService.ts:282` |
| `GET` | `/matches?event_id=${eventId}` | YES | `web/src/services/bracketService.ts:287` |
| `PATCH` | `/matches/${matchId}` | YES | `web/src/services/bracketService.ts:337` |
| `PATCH` | `/matches/${matchId}/schedule` | YES | `web/src/services/bracketService.ts:363` |
| `DELETE` | `/brackets/${eventId}` | YES | `web/src/services/bracketService.ts:382` |
| `POST` | `/challenges` | YES | `web/src/services/challengeService.ts:252` |
| `POST` | `/challenges/${id}/${verb}` | YES | `web/src/services/challengeService.ts:281` |
| `PATCH` | `/challenges/${id}` | YES | `web/src/services/challengeService.ts:312` |
| `GET` | `/challenges?${params}` | YES | `web/src/services/challengeService.ts:335` |
| `DELETE` | `/challenges/${id}` | YES | `web/src/services/challengeService.ts:354` |
| `GET` | `/challenges/${challengeId}/participations?status=${status}` | YES | `web/src/services/challengeService.ts:372` |
| `POST` | `/challenges/participations/${participationId}/review` | YES | `web/src/services/challengeService.ts:398` |
| `GET` | `/leaderboards/global?period=all&domain=all&limit=5` | YES | `web/src/services/dashboardService.ts:199` |
| `POST` | `/events/${id}/media?type=${kind}` | YES | `web/src/services/eventService.ts:281` |
| `GET` | `/events?page=${page}&limit=100&sort=date_desc` | YES | `web/src/services/eventService.ts:295` |
| `POST` | `/events` | YES | `web/src/services/eventService.ts:323` |
| `PATCH` | `/events/${id}` | YES | `web/src/services/eventService.ts:359` |
| `DELETE` | `/events/${id}` | YES | `web/src/services/eventService.ts:377` |
| `GET` | `/events/${eventId}/attendance` | YES | `web/src/services/eventService.ts:388` |
| `POST` | `/events/${eventId}/attendance` | YES | `web/src/services/eventService.ts:407` |
| `POST` | `/events/${eventId}/waitlist/${registrationId}/promote` | YES | `web/src/services/eventService.ts:420` |
| `DELETE` | `/events/${eventId}/captains/${userId}` | YES | `web/src/services/eventService.ts:438` |
| `GET` | `/feedback${queryString}` | YES | `web/src/services/feedbackService.ts:89` |
| `GET` | `/feedback/${ticketNo}` | YES | `web/src/services/feedbackService.ts:113` |
| `PATCH` | `/feedback/${ticketNo}/status` | YES | `web/src/services/feedbackService.ts:170` |
| `PATCH` | `/feedback/${ticketNo}/severity` | YES | `web/src/services/feedbackService.ts:238` |
| `POST` | `/hall-of-fame` | YES | `web/src/services/hallOfFameService.ts:259` |
| `PATCH` | `/hall-of-fame/${id}` | YES | `web/src/services/hallOfFameService.ts:278` |
| `DELETE` | `/hall-of-fame/${id}` | YES | `web/src/services/hallOfFameService.ts:290` |
| `GET` | `/users/search?${params}` | YES | `web/src/services/hallOfFameService.ts:310` |
| `GET` | `/leaderboards/global?${params}` | YES | `web/src/services/leaderboardService.ts:109` |
| `GET` | `/events/${enc(ref)}` | YES | `web/src/services/leaderboardService.ts:228` |
| `GET` | `/points/users/${enc(userId)}` | YES | `web/src/services/leaderboardService.ts:355` |
| `GET` | `/points/events/${enc(eventId)}?${params}` | YES | `web/src/services/leaderboardService.ts:376` |
| `GET` | `/users/search?q=${enc(term)}&limit=${limit}` | YES | `web/src/services/leaderboardService.ts:392` |
| `GET` | `/points/users/${encodeURIComponent(userId)}/transactions?limit=50` | YES | `web/src/services/leaderboardService.ts:473` |
| `GET` | `/media${queryString}${sep}page=${page}&limit=50` | YES | `web/src/services/mediaService.ts:150` |
| `GET` | `/media/albums?page=${page}&limit=50` | YES | `web/src/services/mediaService.ts:174` |
| `POST` | `/media/upload?${params.toString()}` | YES | `web/src/services/mediaService.ts:261` |
| `PATCH` | `/media/${id}` | YES | `web/src/services/mediaService.ts:286` |
| `POST` | `/media/albums` | YES | `web/src/services/mediaService.ts:312` |
| `PATCH` | `/media/${id}/moderate` | YES | `web/src/services/mediaService.ts:339` |
| `DELETE` | `/media/${id}` | YES | `web/src/services/mediaService.ts:356` |
| `GET` | `/points/rules` | YES | `web/src/services/pointsService.ts:52` |
| `PATCH` | `/points/rules/${encodeURIComponent(id)}` | YES | `web/src/services/pointsService.ts:58` |
| `GET` | `/forms?owner_type=event&owner_id=${eventId}` | YES | `web/src/services/registrationService.ts:179` |
| `POST` | `/forms` | YES | `web/src/services/registrationService.ts:211` |
| `PATCH` | `/forms/${formId}` | YES | `web/src/services/registrationService.ts:246` |
| `POST` | `/forms/${formId}/publish` | YES | `web/src/services/registrationService.ts:275` |
| `PATCH` | `/registrations/${regId}/status` | YES | `web/src/services/registrationService.ts:328` |
| `PATCH` | `/registrations/${regId}/captain-application` | YES | `web/src/services/registrationService.ts:348` |
| `GET` | `/users?${qs}` | YES | `web/src/services/userService.ts:73` |
| `GET` | `/users/${id}` | YES | `web/src/services/userService.ts:88` |
| `PATCH` | `/users/${id}/role` | YES | `web/src/services/userService.ts:106` |
| `PATCH` | `/users/${id}/status` | YES | `web/src/services/userService.ts:122` |
| `GET` | `/users/${id}/audit` | YES | `web/src/services/userService.ts:129` |
| `GET` | `/notifications/whatsapp/config` | YES | `web/src/services/whatsappConfigService.ts:27` |
| `PATCH` | `/notifications/whatsapp/config` | YES | `web/src/services/whatsappConfigService.ts:30` |
| `POST` | `/auth/login` | YES | `web/src/stores/authStore.ts:95` |
| `POST` | `/auth/google/exchange` | YES | `web/src/stores/authStore.ts:112` |
| `POST` | `/auth/logout` | YES | `web/src/stores/authStore.ts:126` |

## 8. Complete Mobile Client Calls (`mobile/`)
| Method | Path | Matched? | Source |
|---|---|---|---|
| `GET` | `/registrations` | YES | `mobile/screens/drawer/home.tsx:195` |
| `GET` | `/challenges/me/participations` | YES | `mobile/screens/drawer/home.tsx:196` |
| `GET` | `/announcements` | YES | `mobile/src/repositories/AnnouncementsRepository.ts:17` |
| `GET` | `/announcements/${encodeURIComponent(id)}` | YES | `mobile/src/repositories/AnnouncementsRepository.ts:24` |
| `GET` | `/announcements/heads` | YES | `mobile/src/repositories/AnnouncementsRepository.ts:29` |
| `GET` | `/announcements/unread-count` | YES | `mobile/src/repositories/AnnouncementsRepository.ts:34` |
| `POST` | `/announcements/read-all` | YES | `mobile/src/repositories/AnnouncementsRepository.ts:39` |
| `POST` | `/announcements/${encodeURIComponent(id)}/read` | YES | `mobile/src/repositories/AnnouncementsRepository.ts:44` |
| `GET` | `/auction/events/${encodeURIComponent(eventRef)}/live` | YES | `mobile/src/repositories/AuctionRepository.ts:10` |
| `GET` | `/auction/events/${encodeURIComponent(eventRef)}/lots` | YES | `mobile/src/repositories/AuctionRepository.ts:15` |
| `GET` | `/auction/lots/${lotId}` | YES | `mobile/src/repositories/AuctionRepository.ts:22` |
| `POST` | `/auction/lots/${lotId}/bid` | YES | `mobile/src/repositories/AuctionRepository.ts:30` |
| `POST` | `/auth/login` | YES | `mobile/src/repositories/AuthRepository.ts:134` |
| `POST` | `/auth/register/verify` | YES | `mobile/src/repositories/AuthRepository.ts:184` |
| `PATCH` | `/users/me` | YES | `mobile/src/repositories/AuthRepository.ts:207` |
| `GET` | `/users/me` | YES | `mobile/src/repositories/AuthRepository.ts:212` |
| `POST` | `/auth/resend-verification` | YES | `mobile/src/repositories/AuthRepository.ts:217` |
| `POST` | `/auth/verify-email` | YES | `mobile/src/repositories/AuthRepository.ts:223` |
| `POST` | `/account/reactivate` | YES | `mobile/src/repositories/AuthRepository.ts:232` |
| `PATCH` | `/users/me` | YES | `mobile/src/repositories/AuthRepository.ts:250` |
| `POST` | `/auth/google/exchange` | YES | `mobile/src/repositories/AuthRepository.ts:302` |
| `POST` | `/auth/forgot-password` | YES | `mobile/src/repositories/AuthRepository.ts:312` |
| `POST` | `/auth/reset-password` | YES | `mobile/src/repositories/AuthRepository.ts:319` |
| `POST` | `/auth/logout` | YES | `mobile/src/repositories/AuthRepository.ts:332` |
| `GET` | `/brackets/${encodeURIComponent(eventId)}` | YES | `mobile/src/repositories/BracketsRepository.ts:32` |
| `GET` | `/brackets/${encodeURIComponent(eventId)}/standings` | YES | `mobile/src/repositories/BracketsRepository.ts:33` |
| `GET` | `/matches/${encodeURIComponent(id)}` | YES | `mobile/src/repositories/BracketsRepository.ts:34` |
| `GET` | `/challenges` | YES | `mobile/src/repositories/ChallengesRepository.ts:34` |
| `GET` | `/challenges/me/participations` | YES | `mobile/src/repositories/ChallengesRepository.ts:35` |
| `GET` | `/challenges/${encodeURIComponent(key)}` | YES | `mobile/src/repositories/ChallengesRepository.ts:36` |
| `GET` | `/challenges/participations/${id}` | YES | `mobile/src/repositories/ChallengesRepository.ts:37` |
| `POST` | `/challenges/${id}/accept` | YES | `mobile/src/repositories/ChallengesRepository.ts:38` |
| `PATCH` | `/challenges/participations/${id}/progress` | YES | `mobile/src/repositories/ChallengesRepository.ts:39` |
| `POST` | `/challenges/participations/${id}/submit` | YES | `mobile/src/repositories/ChallengesRepository.ts:40` |
| `GET` | `/teams` | YES | `mobile/src/repositories/ChallengesRepository.ts:41` |
| `POST` | `/teams` | YES | `mobile/src/repositories/ChallengesRepository.ts:42` |
| `GET` | `/events` | YES | `mobile/src/repositories/EventsRepository.ts:28` |
| `GET` | `/events/${encodeURIComponent(ref)}` | YES | `mobile/src/repositories/EventsRepository.ts:35` |
| `GET` | `/events/${encodeURIComponent(ref)}/eligibility` | YES | `mobile/src/repositories/EventsRepository.ts:45` |
| `GET` | `/events/${encodeURIComponent(ref)}/my-registration` | YES | `mobile/src/repositories/EventsRepository.ts:50` |
| `POST` | `/contact` | YES | `mobile/src/repositories/FeedbackRepository.ts:31` |
| `POST` | `/feedback` | YES | `mobile/src/repositories/FeedbackRepository.ts:33` |
| `GET` | `/feedback/${encodeURIComponent(ticketNo)}` | YES | `mobile/src/repositories/FeedbackRepository.ts:35` |
| `GET` | `/feedback/me` | YES | `mobile/src/repositories/FeedbackRepository.ts:36` |
| `GET` | `/hall-of-fame` | YES | `mobile/src/repositories/HallOfFameRepository.ts:15` |
| `GET` | `/hall-of-fame/featured` | YES | `mobile/src/repositories/HallOfFameRepository.ts:22` |
| `GET` | `/hall-of-fame/${encodeURIComponent(ref)}` | YES | `mobile/src/repositories/HallOfFameRepository.ts:28` |
| `GET` | `/leaderboards/events/${encodeURIComponent(ref)}/project` | YES | `mobile/src/repositories/InvestmentRepository.ts:12` |
| `POST` | `/leaderboards/events/${encodeURIComponent(ref)}/invest` | YES | `mobile/src/repositories/InvestmentRepository.ts:35` |
| `GET` | `/leaderboards/global` | YES | `mobile/src/repositories/LeaderboardRepository.ts:32` |
| `GET` | `/leaderboards/global/me` | YES | `mobile/src/repositories/LeaderboardRepository.ts:39` |
| `GET` | `/leaderboards/events/${encodeURIComponent(eventRef)}` | YES | `mobile/src/repositories/LeaderboardRepository.ts:78` |
| `GET` | `/leaderboards/events/${encodeURIComponent(eventRef)}/me` | YES | `mobile/src/repositories/LeaderboardRepository.ts:85` |
| `GET` | `/media` | YES | `mobile/src/repositories/MediaRepository.ts:21` |
| `GET` | `/media/${encodeURIComponent(id)}` | YES | `mobile/src/repositories/MediaRepository.ts:24` |
| `GET` | `/media/albums` | YES | `mobile/src/repositories/MediaRepository.ts:27` |
| `POST` | `/media/${mediaId}/like` | YES | `mobile/src/repositories/MediaRepository.ts:32` |
| `GET` | `/notifications/unread-count` | YES | `mobile/src/repositories/NotificationsRepository.ts:70` |
| `GET` | `/notifications/preferences` | YES | `mobile/src/repositories/NotificationsRepository.ts:79` |
| `PATCH` | `/notifications/preferences` | YES | `mobile/src/repositories/NotificationsRepository.ts:83` |
| `POST` | `/notifications/${encodeURIComponent(notificationId)}/read` | YES | `mobile/src/repositories/NotificationsRepository.ts:88` |
| `POST` | `/notifications/read-all` | YES | `mobile/src/repositories/NotificationsRepository.ts:92` |
| `DELETE` | `/notifications/${encodeURIComponent(notificationId)}` | YES | `mobile/src/repositories/NotificationsRepository.ts:96` |
| `POST` | `/notifications/push-token` | YES | `mobile/src/repositories/NotificationsRepository.ts:101` |
| `DELETE` | `/notifications/push-token` | YES | `mobile/src/repositories/NotificationsRepository.ts:106` |
| `GET` | `/points/me/breakdown` | YES | `mobile/src/repositories/PointsRepository.ts:6` |
| `GET` | `/points/opportunities` | YES | `mobile/src/repositories/PointsRepository.ts:10` |
| `GET` | `/points/me` | YES | `mobile/src/repositories/PointsRepository.ts:15` |
| `GET` | `/points/me/transactions` | YES | `mobile/src/repositories/PointsRepository.ts:20` |
| `GET` | `/forms/${formId}` | YES | `mobile/src/repositories/RegistrationRepository.ts:26` |
| `POST` | `/registrations` | YES | `mobile/src/repositories/RegistrationRepository.ts:31` |
| `PATCH` | `/registrations/${registrationId}` | YES | `mobile/src/repositories/RegistrationRepository.ts:48` |
| `GET` | `/registrations` | YES | `mobile/src/repositories/RegistrationRepository.ts:53` |
| `DELETE` | `/registrations/${registrationId}` | YES | `mobile/src/repositories/RegistrationRepository.ts:58` |
| `GET` | `/teams` | YES | `mobile/src/repositories/RegistrationRepository.ts:65` |
| `GET` | `/teams/${teamId}` | YES | `mobile/src/repositories/RegistrationRepository.ts:70` |
| `POST` | `/teams` | YES | `mobile/src/repositories/RegistrationRepository.ts:75` |
| `POST` | `/teams/${teamId}/join` | YES | `mobile/src/repositories/RegistrationRepository.ts:80` |
| `POST` | `/teams/join-by-code` | YES | `mobile/src/repositories/RegistrationRepository.ts:85` |
| `GET` | `/strava/status` | YES | `mobile/src/repositories/StravaRepository.ts:7` |
| `GET` | `/strava/connect` | YES | `mobile/src/repositories/StravaRepository.ts:8` |
| `POST` | `/strava/link` | YES | `mobile/src/repositories/StravaRepository.ts:9` |
| `GET` | `/strava/activities` | YES | `mobile/src/repositories/StravaRepository.ts:10` |
| `DELETE` | `/strava/disconnect` | YES | `mobile/src/repositories/StravaRepository.ts:12` |
| `GET` | `/users/me` | YES | `mobile/src/repositories/UsersRepository.ts:24` |
| `GET` | `/users/${encodeURIComponent(ref)}` | YES | `mobile/src/repositories/UsersRepository.ts:25` |
| `GET` | `/users/${encodeURIComponent(ref)}/player-card` | YES | `mobile/src/repositories/UsersRepository.ts:26` |
| `PATCH` | `/users/me` | YES | `mobile/src/repositories/UsersRepository.ts:27` |
| `PATCH` | `/users/me/settings` | YES | `mobile/src/repositories/UsersRepository.ts:28` |
| `GET` | `/users/me/deletion-preview` | YES | `mobile/src/repositories/UsersRepository.ts:29` |
| `DELETE` | `/users/me` | YES | `mobile/src/repositories/UsersRepository.ts:30` |
| `DELETE` | `/users/me/avatar` | YES | `mobile/src/repositories/UsersRepository.ts:39` |
| `POST` | `/auth/phone/send-otp` | YES | `mobile/src/repositories/UsersRepository.ts:40` |
| `POST` | `/auth/phone/verify-otp` | YES | `mobile/src/repositories/UsersRepository.ts:41` |

## 9. Silent Error-Swallowing Hotspots (Web & Mobile)
| Layer | Source | Snippet |
|---|---|---|
| web | `web/src/components/leaderboard/EventLeaderboardPanel.tsx:95` | `.catch(() => null)` |
| web | `web/src/components/leaderboard/PointsLedgerModal.tsx:74` | `.catch(() => undefined)` |
| web | `web/src/pages/Announcements.tsx:71` | `.catch(() => {})` |
| web | `web/src/pages/Auction.tsx:62` | `.catch(() => {})` |
| web | `web/src/pages/Tournaments.tsx:117` | `.catch(() => undefined)` |
| web | `web/src/pages/Tournaments.tsx:159` | `.catch(() => undefined)` |
| web | `web/src/stores/authStore.ts:35` | `catch { return null }` |
| web | `web/src/stores/sidebarStore.ts:15` | `catch { return false }` |
| mobile | `mobile/src/api/tokenStorage.ts:16` | `catch { return null; }` |
| mobile | `mobile/src/api/tokenStorage.ts:98` | `catch { return null; }` |
| mobile | `mobile/src/api/tokenStorage.ts:102` | `.catch(() => null)` |
| mobile | `mobile/src/components/AppHeader.tsx:57` | `.catch(() => undefined)` |
| mobile | `mobile/src/navigation/DrawerContent.tsx:73` | `.catch(() => null)` |
| mobile | `mobile/src/notifications/pushRegistration.ts:70` | `.catch(() => {})` |
| mobile | `mobile/src/notifications/pushRegistration.ts:87` | `.catch(() => null)` |
| mobile | `mobile/src/notifications/pushRegistration.ts:89` | `.catch(() => {})` |
| mobile | `mobile/src/repositories/LeaderboardRepository.ts:66` | `.catch(() => null)` |
| mobile | `mobile/screens/about/about-devs.tsx:169` | `.catch(() => undefined)` |
| mobile | `mobile/screens/announcements/announcement-detail.tsx:42` | `.catch(() => null)` |
| mobile | `mobile/screens/announcements/announcement-detail.tsx:47` | `.catch(() => undefined)` |
| mobile | `mobile/screens/challenges/challenge-detail.tsx:78` | `.catch(() => null)` |
| mobile | `mobile/screens/challenges/challenge-detail.tsx:85` | `.catch(() => {})` |
| mobile | `mobile/screens/drawer/announcement.tsx:82` | `.catch(() => null)` |
| mobile | `mobile/screens/drawer/announcement.tsx:115` | `.catch(() => undefined)` |
| mobile | `mobile/screens/drawer/home.tsx:201` | `.catch(() => null)` |
| mobile | `mobile/screens/drawer/home.tsx:213` | `.catch(() => null)` |
| mobile | `mobile/screens/drawer/home.tsx:364` | `.catch(() => undefined)` |
| mobile | `mobile/screens/drawer/layout.tsx:208` | `.catch(() => undefined)` |
| mobile | `mobile/screens/drawer/layout.tsx:250` | `.catch(() => undefined)` |
| mobile | `mobile/screens/drawer/profile.tsx:114` | `.catch(() => null)` |
| mobile | `mobile/screens/events/auction-lots.tsx:33` | `.catch(() => null)` |
| mobile | `mobile/screens/events/auction.tsx:120` | `.catch(() => undefined)` |
| mobile | `mobile/screens/events/auction.tsx:124` | `.catch(() => undefined)` |
| mobile | `mobile/screens/events/event-details.tsx:96` | `.catch(() => null)` |
| mobile | `mobile/screens/events/event-details.tsx:97` | `.catch(() => null)` |
| mobile | `mobile/screens/events/event-details.tsx:103` | `.catch(() => [])` |
| mobile | `mobile/screens/events/event-details.tsx:105` | `.catch(() => null)` |
| mobile | `mobile/screens/events/my-bids.tsx:35` | `.catch(() => null)` |
| mobile | `mobile/screens/events/my-bids.tsx:38` | `.catch(() => null)` |
| mobile | `mobile/screens/events/registration.tsx:107` | `.catch(() => null)` |
| mobile | `mobile/screens/events/registration.tsx:108` | `.catch(() => [])` |
| mobile | `mobile/screens/events/team-join.tsx:49` | `.catch(() => null)` |
