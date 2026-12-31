import crypto from 'crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { AuditLog, IPendingRegistration, IUser, PendingRegistration, RESERVED_USERNAMES, ServiceError, TOKEN_ALGORITHMS, User, UserRole, UserStatus, config, publish, recordAudit, restorableUntil, roleRank } from '@bgsc/shared';
import { MAIL_CODE_TTL_MIN, MailerService } from './mailer.service';
import {
  RegisterInput,
  LoginInput,
  ResetPasswordInput,
} from './auth.schemas';

export interface TokenPair {
  access_token: string;
  refresh_token: string;
}

export interface AuthResult {
  user: {
    id: string;
    email: string;
    username: string;
    role: UserRole;
    status: UserStatus;
    is_email_verified: boolean;
    is_phone_verified: boolean;
    profile: IUser['profile'];
  };
  tokens: TokenPair;
}

/** What `register` answers: no account and no tokens until the mailed code is confirmed. */
export interface PendingRegistrationResult {
  status: 'verification_required';
  email: string;
  /** Seconds the mailed code stays valid. */
  expires_in: number;
}

/** Wrong guesses allowed per OTP window. A resend does not buy more (see sendPhoneOtp). */
export const OTP_MAX_ATTEMPTS = 3;
const OTP_TTL_MS = 5 * 60 * 1000;
const MAIL_CODE_TTL_MS = MAIL_CODE_TTL_MIN * 60 * 1000;
/** Wrong guesses per mailed code. Same rule as the phone OTP: a resend does not buy more. */
export const MAIL_CODE_MAX_ATTEMPTS = 5;
/** The Google callback's one-time login code: long enough for one redirect, no longer. */
const LOGIN_CODE_TTL_MS = 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
/**
 * How long the token a rotation just retired is still treated as a benign late arrival. Two tabs
 * (or a retry) refreshing with the same token: the loser can read the account after the winner's
 * rotation, and without this it looked like a replay and logged the user out.
 */
export const REFRESH_REUSE_GRACE_MS = 30 * 1000;
const GOOGLE_TIMEOUT_MS = 10_000;

/** Replay window and page for the UserRestored sweep. */
export const RESTORE_REPLAY_WINDOW_MS = 7 * DAY_MS;
const RESTORE_REPLAY_PAGE = 500;

/**
 * A caller-supplied OAuth return path must be a same-site relative path. Anything else — a full
 * URL, `//evil.example`, `/\evil.example` — would turn the frontend's post-login redirect into an
 * open redirect carrying a fresh session. Control characters and backslashes are refused anywhere:
 * browsers strip tab/CR/LF while parsing, so `/\t/evil.example` would otherwise become `//evil.example`.
 */
export const isSafeReturnPath = (p: string): boolean => p.length <= 200 && /^\/(?![/\\])[^\x00-\x1f\x7f\\]*$/.test(p);

/**
 * Where an app sign-in may send its login code: the app's own scheme, and Expo Go's outside
 * production. Not an open redirect even if another app claims the scheme: the code is bound to
 * the PKCE challenge, so it is worthless without the verifier only the real app holds.
 */
export const isAppRedirect = (uri: string): boolean =>
  uri.length <= 300 &&
  /^[a-z][a-z0-9+.-]*:\/\/[^\x00-\x20\x7f\\]*$/.test(uri) &&
  (uri.startsWith('bgsc://') || (config.nodeEnv !== 'production' && /^exps?:\/\//.test(uri)));

/** RFC 7636 S256: base64url(sha256(verifier)), no padding. */
export const pkceChallenge = (verifier: string): string => crypto.createHash('sha256').update(verifier).digest('base64url');

/** The two mailed codes and the fields each lives in. The `*_token` fields hold a bcrypt digest of the code. */
const MAIL_CODES = {
  verify: { hash: 'email_verification_token', expires: 'email_verification_expires', attempts: 'email_verification_attempts' },
  reset: { hash: 'password_reset_token', expires: 'password_reset_expires', attempts: 'password_reset_attempts' },
} as const;
type MailCodeKind = keyof typeof MAIL_CODES;

const sixDigits = (): string => crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');

/**
 * One-time secrets are stored as sha256 digests. sha256, not bcrypt: every one of these is 256
 * random bits (or a signed JWT), so there is nothing to slow down, and bcrypt silently ignores
 * everything past byte 72 — which for a refresh JWT is the header plus half the user id, so every
 * refresh token a user was ever issued matched the stored hash.
 */
export const sha256 = (value: string): string => crypto.createHash('sha256').update(value).digest('hex');

export function digestsMatch(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/**
 * Compared against when there is no real hash, so "no such user" costs the same bcrypt round as
 * "wrong password". Otherwise response time alone says which logins exist.
 */
const TIMING_DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 10);

export class AuthService {
  /**
   * Access token (15m, accessSecret) and refresh token (7d, refreshSecret). The refresh token
   * carries a random `jti`: without one, two tokens minted for one user in the same second are
   * byte-identical, and rotation would hand back the token it was meant to retire.
   *
   * `sid` names the session family: minted fresh at every sign-in, carried unchanged through every
   * rotation. Replay detection revokes only when the replayed token belongs to the CURRENT family —
   * an old device's leftover token is a plain 401, not a reason to log out the newer device.
   */
  static generateTokenPair(user: IUser, sid: string = crypto.randomUUID()): TokenPair {
    const access_token = jwt.sign(
      { sub: user._id, role: user.role },
      config.jwt.accessSecret,
      { expiresIn: config.jwt.accessExpiresIn } as jwt.SignOptions
    );

    const refresh_token = jwt.sign(
      { sub: user._id, sid, jti: crypto.randomUUID() },
      config.jwt.refreshSecret,
      { expiresIn: config.jwt.refreshExpiresIn } as jwt.SignOptions
    );

    return { access_token, refresh_token };
  }

  /** The fields that make `tokens` the account's current session. */
  static sessionSet(tokens: TokenPair): { refresh_token_hash: string; refresh_session_id: string } {
    const { sid } = jwt.decode(tokens.refresh_token) as { sid: string };
    return { refresh_token_hash: sha256(tokens.refresh_token), refresh_session_id: sid };
  }

  /**
   * Formats the public user response (excluding internal secrets).
   */
  static formatUser(user: IUser) {
    return {
      id: user._id,
      email: user.email,
      username: user.username,
      role: user.role,
      status: user.status,
      is_email_verified: user.is_email_verified,
      is_phone_verified: user.is_phone_verified,
      profile: user.profile,
    };
  }

  /**
   * Every path that mints a token pair runs this first.
   *
   * `login` and `reactivateAccount` checked account status and the others did not, so a suspended
   * user could keep minting access tokens from a refresh token indefinitely — suspension did
   * nothing — and a soft-deleted one could skip the grace-period flow entirely by refreshing or by
   * clicking their email-verification link. One guard, called from every minting path, so a new
   * one cannot quietly forget.
   */
  private static assertUsable(user: IUser): void {
    if (user.status === UserStatus.DELETED) {
      throw new ServiceError(403, 'account_deactivated');
    }
    if (user.status === UserStatus.SUSPENDED) {
      throw new ServiceError(403, 'forbidden');
    }
  }

  /**
   * Starts an email + password sign-up. Creates NO account: the details wait in a
   * PendingRegistration until the mailed code comes back to `verifyRegistration`. An account that
   * existed before its address was proven could log in, and held its email and username against
   * the real owner, for as long as nobody verified it.
   *
   * Same 409s as an account would get (a live or restorable account on the email or username), plus
   * one for a username a live pending sign-up of another address is holding. Registering the same
   * email again replaces its pending row: new details, new code, guesses back to zero. That is a
   * way to buy fresh guesses, which the gateway's per-(IP, email) send limit on this path bounds.
   */
  static async register(input: RegisterInput): Promise<PendingRegistrationResult> {
    await this.assertKeysFree(input.email, input.username);
    const reserved = await PendingRegistration.exists({
      username: input.username,
      email: { $ne: input.email },
      expires_at: { $gt: new Date() },
    });
    if (reserved) {
      throw new ServiceError(409, 'conflict');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const verificationCode = sixDigits();

    // A live pending row keeps the details it was created with (audit #1): a second POST for the
    // same email must not swap in an attacker's password, username or name. It only rotates the code.
    const live = await PendingRegistration.findOne({ email: input.email, expires_at: { $gt: new Date() } }).select('+password_hash');
    let pending: IPendingRegistration;
    try {
      pending = (await PendingRegistration.findOneAndUpdate(
        { email: input.email },
        live
          ? {
              $set: {
                code_hash: await bcrypt.hash(verificationCode, 10),
                attempts: 0,
                expires_at: new Date(Date.now() + MAIL_CODE_TTL_MS),
              },
            }
          : {
              $set: {
                username: input.username,
                full_name: input.full_name,
                password_hash: passwordHash,
                code_hash: await bcrypt.hash(verificationCode, 10),
                attempts: 0,
                expires_at: new Date(Date.now() + MAIL_CODE_TTL_MS),
              },
              $setOnInsert: { _id: crypto.randomUUID() },
            },
        { upsert: true, returnDocument: 'after' }
      ))!;
    } catch (err) {
      // Two sign-ups for one email in the same instant: the unique index decides, and the loser gets
      // a 409 rather than a 500.
      if ((err as { code?: number }).code === 11000) throw new ServiceError(409, 'conflict');
      throw err;
    }

    // Not awaited: an SMTP hiccup must not turn a sign-up into a 500. The user resends.
    MailerService.sendVerificationEmail(pending._id, pending.email, verificationCode).catch((err) =>
      console.error(`[auth-service] verification mail for pending sign-up ${pending._id} failed:`, err)
    );

    return { status: 'verification_required', email: pending.email, expires_in: MAIL_CODE_TTL_MIN * 60 };
  }

  /**
   * Finishes a sign-up: the mailed code for `email`'s pending registration becomes the account,
   * verified, and its first session.
   *
   * A guess is spent (atomic $inc) before the compare, so parallel guesses cannot share one, and
   * the row is claimed by a delete conditional on the code just checked — a resend in between, or a
   * parallel verify that already won, leaves this one a 400. The email and username are re-checked
   * against `users` here, because the pending row reserves nothing there: either can have been
   * taken (a Google sign-in, another sign-up) since the code was sent.
   */
  static async verifyRegistration(email: string, code: string): Promise<AuthResult> {
    const address = email.toLowerCase();
    const now = new Date();
    const pending = await PendingRegistration.findOneAndUpdate(
      { email: address, expires_at: { $gt: now }, attempts: { $lt: MAIL_CODE_MAX_ATTEMPTS } },
      { $inc: { attempts: 1 } },
      { returnDocument: 'after' }
    ).select('+code_hash +password_hash');

    if (!pending) {
      const live = await PendingRegistration.exists({ email: address, expires_at: { $gt: now } });
      if (live) throw new ServiceError(429, 'too_many_attempts');
      throw new ServiceError(400, 'no_pending_registration');
    }
    if (!(await bcrypt.compare(code, pending.code_hash))) {
      throw new ServiceError(400, 'invalid_otp');
    }

    await this.assertKeysFree(pending.email, pending.username);
    const claimed = await PendingRegistration.findOneAndDelete({ _id: pending._id, code_hash: pending.code_hash });
    if (!claimed) {
      throw new ServiceError(400, 'invalid_otp');
    }

    // Only an account past its restore window gives way (assertKeysFree refused anything else).
    const existing = await User.find({
      $or: [{ email: pending.email }, { username: pending.username }],
    }).select('+google_id');
    for (const u of existing) await this.releaseKeys(u);

    let user: IUser;
    try {
      user = await User.create({
        email: pending.email,
        username: pending.username,
        password_hash: pending.password_hash,
        role: UserRole.USER,
        status: UserStatus.ACTIVE,
        // The code just proved the address: no verification token is ever put on the account.
        is_email_verified: true,
        profile: {
          full_name: pending.full_name,
          avatar_url: null,
          phone_number: null,
          bio: '',
          interests: [],
          social_links: {
            strava_id: null,
            instagram: null,
            linkedin: null,
            steam_id: null,
          },
        },
        player_card: {
          card_tier: 'Rookie',
          stats: {},
        },
        settings: {
          notifications: { email: true, whatsapp: true },
          privacy: { is_profile_public: true },
          theme: 'system',
        },
      });
    } catch (err) {
      // Lost a race for the email or username since the re-check: the unique index decides, and the
      // loser gets the same 409 the re-check would have given it, not a 500.
      if ((err as { code?: number }).code === 11000) throw new ServiceError(409, 'conflict');
      throw err;
    }

    const tokens = this.generateTokenPair(user);
    await User.updateOne({ _id: user._id }, { $set: this.sessionSet(tokens) });

    // Id only: no consumer needs the address, and the bus is not a place for PII.
    publish('UserRegistered', 'auth-service', { user_id: user._id });

    return {
      user: this.formatUser(user),
      tokens,
    };
  }

  /**
   * 409 when a live or restorable account holds `email` or `username`. An account past its restore
   * window does not count: its keys are released when the new account is actually created.
   */
  private static async assertKeysFree(email: string, username: string): Promise<void> {
    const existing = await User.find({
      $or: [{ email }, { username }],
    }).select('+google_id');
    if (existing.some((u) => !this.pastRestore(u))) {
      throw new ServiceError(409, 'conflict');
    }
  }

  /**
   * Logs in a user via email or username.
   *
   * The password is checked before anything about the account is disclosed. This used to answer a
   * deleted account's countdown and a suspended account's 403 to anyone who typed the username,
   * and skipped bcrypt entirely for unknown users — a status oracle and a timing oracle.
   */
  static async login(
    input: LoginInput
  ): Promise<AuthResult | { account_status: string; days_remaining: number }> {
    const loginQuery = input.login.toLowerCase();
    const user = await User.findOne({
      $or: [{ email: loginQuery }, { username: loginQuery }],
    }).select('+password_hash');

    const isMatch = await bcrypt.compare(input.password, user?.password_hash ?? TIMING_DUMMY_HASH);
    if (!user || !user.password_hash || !isMatch) {
      throw new ServiceError(401, 'unauthorized');
    }

    // Soft-deleted: the owner (password proven) is told how long a restore remains possible.
    if (user.status === UserStatus.DELETED) {
      const until = restorableUntil(user);
      if (until && Date.now() <= until.getTime()) {
        return {
          account_status: 'scheduled_for_deletion',
          days_remaining: Math.max(0, Math.ceil((until.getTime() - Date.now()) / DAY_MS)),
        };
      }
      throw new ServiceError(401, 'unauthorized');
    }

    // DELETED is handled above with a countdown, which is why login does not simply delegate.
    this.assertUsable(user);

    // Web console is staff only. Checked after the password, so the refusal reveals nothing
    // about the account to someone who doesn't know its password. Same generic 403 for every role
    // below member, so a guest and a user can't tell each other apart.
    if (input.client === 'web' && roleRank(user.role) < roleRank('member')) {
      throw new ServiceError(403, 'forbidden');
    }

    // Conditional on the password hash and status just checked. A password reset (or a suspension)
    // landing between the compare and this write used to be overwritten by a fresh session minted
    // from the OLD password — the reset's session revocation silently undone.
    const tokens = this.generateTokenPair(user);
    const now = new Date();
    const started = await User.updateOne(
      { _id: user._id, password_hash: user.password_hash, status: user.status, deleted_at: null },
      { $set: { ...this.sessionSet(tokens), last_login_at: now, last_active_at: now } }
    );
    if (started.matchedCount === 0) {
      throw new ServiceError(401, 'unauthorized');
    }
    user.last_login_at = now;

    publish('UserLoggedIn', 'auth-service', {
      user_id: user._id,
    });

    return {
      user: this.formatUser(user),
      tokens,
    };
  }

  /** Deleted and past its restore window: it can never come back. */
  private static pastRestore(user: IUser): boolean {
    const until = restorableUntil(user);
    return user.status === UserStatus.DELETED && until !== null && Date.now() > until.getTime();
  }

  /**
   * An account past its restore window must not hold its email, username and verified phone
   * against every future sign-up. They are rewritten to values nobody can register and the phone
   * badge is dropped. The originals are kept in the audit row — nothing is erased — so a failed
   * audit write puts them back and refuses. Call only for accounts `pastRestore` accepted.
   */
  private static async releaseKeys(user: IUser): Promise<void> {
    const released = { email: `deleted+${user._id}@invalid`, username: `deleted_${user._id}`, google_id: null, is_phone_verified: false };
    const original = { email: user.email, username: user.username, google_id: user.google_id ?? null, is_phone_verified: user.is_phone_verified };
    // Conditional on the keys just read: of two sign-ups racing for one tombstone, one releases it.
    const claimed = await User.updateOne(
      { _id: user._id, status: UserStatus.DELETED, email: user.email, username: user.username },
      { $set: released }
    );
    if (claimed.matchedCount === 0) return;
    try {
      await recordAudit({
        actor_id: null,
        action: 'user.keys_released',
        target_type: 'user',
        target_id: user._id,
        previous_value: original,
        new_value: released,
        reason: 'restore window over; unique keys released for a new account',
      });
    } catch (err) {
      // A sign-up may already hold the released email, so the put-back can itself fail; the audit
      // failure is what the caller must see either way.
      await User.updateOne({ _id: user._id, email: released.email }, { $set: original }).catch((e) =>
        console.error(`[auth-service] CRITICAL: keys of ${user._id} released without an audit row and not restored:`, e)
      );
      throw err;
    }
  }

  /** Signature and shape of a refresh token. Anything wrong with either is a plain 401. */
  private static verifyRefresh(token: string): { sub: string; sid?: string } {
    let payload: { sub?: unknown; sid?: string };
    try {
      // Algorithms pinned, exactly as the access-token verifier pins them: an unpinned verifier
      // would accept a token an attacker signed with HS256 using the public key, if this ever
      // moves to RS256. The refresh token is the long-lived one, so it is the worse one to leave open.
      payload = jwt.verify(token, config.jwt.refreshSecret, { algorithms: TOKEN_ALGORITHMS }) as typeof payload;
    } catch {
      throw new ServiceError(401, 'unauthorized');
    }
    if (typeof payload.sub !== 'string') throw new ServiceError(401, 'unauthorized');
    return payload as { sub: string; sid?: string };
  }

  /**
   * Refreshes access token with single-use token rotation.
   *
   * One session per account (the stored digest + its family `sid`). A presented token of the
   * CURRENT family that is not the current token is a rotated-out token being replayed — possible
   * theft — so the session is ended. A token of an older family (another device, since replaced by
   * a newer sign-in) is just stale: plain 401, and the newer session survives. Rotation is a
   * compare-and-swap on the digest: of two refreshes racing on the same token, exactly one wins.
   * The token the last rotation retired is not a replay for REFRESH_REUSE_GRACE_MS: the losing tab
   * of that race may read the account after the winner rotated it, and must not end the session.
   *
   * ponytail: one refresh digest per user, so a second device's login retires the first device's
   * session. Store a digest per device when multi-device sessions are wanted.
   */
  static async refreshToken(oldRefreshToken: string): Promise<TokenPair> {
    const payload = this.verifyRefresh(oldRefreshToken);

    const user = await User.findById(payload.sub).select(
      '+refresh_token_hash +refresh_session_id +refresh_previous_hash +refresh_rotated_at'
    );
    if (!user || !user.refresh_token_hash) {
      throw new ServiceError(401, 'unauthorized');
    }

    // A refresh token outlives the session that made it, so status is re-checked on every use.
    this.assertUsable(user);

    const presented = sha256(oldRefreshToken);
    if (!digestsMatch(presented, user.refresh_token_hash)) {
      const sameFamily =
        typeof payload.sid === 'string' &&
        typeof user.refresh_session_id === 'string' &&
        digestsMatch(payload.sid, user.refresh_session_id);
      const justRetired =
        !!user.refresh_previous_hash &&
        digestsMatch(presented, user.refresh_previous_hash) &&
        !!user.refresh_rotated_at &&
        Date.now() - user.refresh_rotated_at.getTime() < REFRESH_REUSE_GRACE_MS;
      if (sameFamily && !justRetired) {
        // Replay of a retired token of the live session: end it. Conditional on the digest we
        // read, so this cannot wipe a session that rotated again in the meantime.
        await User.updateOne(
          { _id: user._id, refresh_token_hash: user.refresh_token_hash },
          { $set: { refresh_token_hash: null, refresh_session_id: null } }
        );
      }
      throw new ServiceError(401, 'unauthorized');
    }

    // Same family carries on; a legacy token without a sid starts one.
    const tokens = this.generateTokenPair(user, payload.sid ?? crypto.randomUUID());
    const rotated = await User.updateOne(
      { _id: user._id, refresh_token_hash: presented },
      {
        $set: {
          ...this.sessionSet(tokens),
          refresh_previous_hash: presented,
          refresh_rotated_at: new Date(),
          last_active_at: new Date(),
        },
      }
    );
    if (rotated.matchedCount === 0) {
      // Lost the race to a concurrent refresh with the same token.
      throw new ServiceError(401, 'unauthorized');
    }

    return tokens;
  }

  /**
   * Terminates active session.
   */
  static async logout(userId: string): Promise<void> {
    await User.findByIdAndUpdate(userId, {
      $set: { refresh_token_hash: null, refresh_session_id: null },
    });
  }

  /**
   * Logout for a client whose access token has expired: the refresh token names the session. Ends
   * it only while that token is still the current one — a stale token ends nothing.
   */
  static async logoutWithRefreshToken(refreshToken: string): Promise<void> {
    const { sub } = this.verifyRefresh(refreshToken);
    await User.updateOne(
      { _id: sub, refresh_token_hash: sha256(refreshToken) },
      { $set: { refresh_token_hash: null, refresh_session_id: null } }
    );
  }

  /**
   * Puts a fresh code on the account and returns it, or null while the current code's guesses are
   * spent. A resend inside a live window replaces the code but keeps the attempt count — resetting
   * it made "resend" a way to buy fresh guesses on demand. Conditional updates, never
   * read-then-save, so a racing guess's $inc is not overwritten.
   */
  private static async issueMailCode(userId: string, kind: MailCodeKind): Promise<string | null> {
    const f = MAIL_CODES[kind];
    const code = sixDigits();
    const now = new Date();
    const fresh = { [f.hash]: await bcrypt.hash(code, 10), [f.expires]: new Date(now.getTime() + MAIL_CODE_TTL_MS) };

    const kept = await User.updateOne(
      { _id: userId, [f.expires]: { $gt: now }, [f.attempts]: { $lt: MAIL_CODE_MAX_ATTEMPTS } },
      { $set: fresh }
    );
    if (kept.matchedCount > 0) return code;
    const reopened = await User.updateOne(
      { _id: userId, $or: [{ [f.expires]: null }, { [f.expires]: { $lte: now } }] },
      { $set: { ...fresh, [f.attempts]: 0 } }
    );
    return reopened.matchedCount > 0 ? code : null;
  }

  /**
   * `issueMailCode` for a pending sign-up: a fresh code on the live row, keeping its attempt count,
   * with a new deadline (which is also the row's TTL, so a resend keeps the sign-up alive). `code`
   * is null while the current code's guesses are spent. Null overall when no live row exists — an
   * expired one is the TTL sweeper's, and registering again is how it starts over.
   */
  private static async reissuePendingCode(email: string): Promise<{ id: string; email: string; code: string | null } | null> {
    const now = new Date();
    const live = await PendingRegistration.findOne({ email, expires_at: { $gt: now } });
    if (!live) return null;

    const code = sixDigits();
    const kept = await PendingRegistration.updateOne(
      { _id: live._id, expires_at: { $gt: now }, attempts: { $lt: MAIL_CODE_MAX_ATTEMPTS } },
      { $set: { code_hash: await bcrypt.hash(code, 10), expires_at: new Date(now.getTime() + MAIL_CODE_TTL_MS) } }
    );
    return { id: live._id, email: live.email, code: kept.matchedCount > 0 ? code : null };
  }

  /**
   * Spends one guess on `email`'s code (atomic $inc before the compare, so parallel guesses cannot
   * share an attempt) and, when it matches, consumes the code and applies `onMatch` in the same
   * conditional write. Every failure — no account, no code, expired, spent, wrong — is the same 400
   * after the same bcrypt round: which one it was would tell a stranger the address has an account.
   */
  private static async consumeMailCode(email: string, kind: MailCodeKind, code: string, onMatch: Record<string, unknown>): Promise<IUser> {
    const f = MAIL_CODES[kind];
    const now = new Date();
    const user = await User.findOneAndUpdate(
      { email: email.toLowerCase(), [f.hash]: { $type: 'string' }, [f.expires]: { $gt: now }, [f.attempts]: { $lt: MAIL_CODE_MAX_ATTEMPTS } },
      { $inc: { [f.attempts]: 1 } },
      { returnDocument: 'after' }
    ).select(`+${f.hash}`);

    const digest = (user?.get(f.hash) as string | undefined) ?? null;
    const isMatch = await bcrypt.compare(code, digest ?? TIMING_DUMMY_HASH);
    if (!user || !digest || !isMatch) {
      throw new ServiceError(400, 'invalid_or_expired_code');
    }

    // Conditional on the digest just checked: a resend in between voids this success.
    const done = await User.findOneAndUpdate(
      { _id: user._id, [f.hash]: digest },
      { $set: { [f.hash]: null, [f.expires]: null, [f.attempts]: 0, ...onMatch } },
      { returnDocument: 'after' }
    );
    if (!done) throw new ServiceError(400, 'invalid_or_expired_code');
    return done;
  }

  /**
   * Verifies the account's email with the 6-digit code mailed to it.
   *
   * Marks the address verified and nothing else — no tokens: a code sitting in an inbox must not
   * be a password-free login.
   */
  static async verifyEmail(email: string, code: string): Promise<{ is_email_verified: true }> {
    const user = await this.consumeMailCode(email, 'verify', code, { is_email_verified: true });

    publish('UserEmailVerified', 'auth-service', {
      user_id: user._id,
    });

    return { is_email_verified: true };
  }

  /**
   * Mails a new verification code: to the pending sign-up for the address if there is one, else to
   * a legacy account created (before verify-before-create) and never verified.
   */
  static async resendVerification(email: string): Promise<void> {
    const pending = await this.reissuePendingCode(email.toLowerCase());
    if (pending) {
      if (pending.code) {
        try {
          await MailerService.sendVerificationEmail(pending.id, pending.email, pending.code);
        } catch (err) {
          console.error(`[auth-service] verification email failed for pending ${pending.id}:`, err);
        }
      }
      return;
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || user.is_email_verified) {
      return; // Generic success to prevent email enumeration
    }

    const code = await this.issueMailCode(user._id, 'verify');
    if (code) {
      try {
        await MailerService.sendVerificationEmail(user._id, user.email, code);
      } catch (err) {
        console.error(`[auth-service] verification email failed for user ${user._id}:`, err);
      }
    }
  }

  /**
   * Mails a password reset code.
   */
  static async forgotPassword(email: string): Promise<void> {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return; // Generic success to prevent email enumeration
    }

    const code = await this.issueMailCode(user._id, 'reset');
    if (code) {
      try {
        await MailerService.sendPasswordResetEmail(user._id, user.email, code);
      } catch (err) {
        console.error(`[auth-service] password reset email failed for user ${user._id}:`, err);
      }
    }
  }

  /**
   * Resets the password with the mailed code, and ends every session. One code resets once.
   */
  static async resetPassword(input: ResetPasswordInput): Promise<void> {
    const passwordHash = await bcrypt.hash(input.new_password, 10);
    await this.consumeMailCode(input.email, 'reset', input.otp, {
      password_hash: passwordHash,
      refresh_token_hash: null, // Revoke active sessions
      refresh_session_id: null,
    });
  }

  /**
   * Reactivates account within the 45-day grace period.
   *
   * Restores the status the account had when it was deleted (`deletion.prior_status`), and refuses
   * outright when that was `suspended`: otherwise a suspended user could delete with a still-valid
   * access token and come straight back as active, which made suspension optional.
   */
  static async reactivateAccount(login: string, password: string, ip: string | null = null): Promise<AuthResult> {
    const loginQuery = login.toLowerCase();
    const user = await User.findOne({
      $or: [{ email: loginQuery }, { username: loginQuery }],
      status: UserStatus.DELETED,
    }).select('+password_hash');

    // Password first, always a bcrypt round: neither existence nor the window leaks to a stranger.
    const isMatch = await bcrypt.compare(password, user?.password_hash ?? TIMING_DUMMY_HASH);
    if (!user || !user.deleted_at || !user.password_hash || !isMatch) {
      throw new ServiceError(401, 'unauthorized');
    }

    const until = restorableUntil(user)!;
    if (new Date() > until) {
      throw new ServiceError(410, 'account_permanently_deleted');
    }

    const prior = await this.priorStatusOf(user);
    if (prior === null) {
      // No stamped status and no deletion audit row to read it from: a human decides.
      throw new ServiceError(403, 'admin_review_required');
    }
    if (prior === UserStatus.SUSPENDED) {
      throw new ServiceError(403, 'forbidden');
    }
    const restoredStatus = UserStatus.ACTIVE;

    const previous = { status: user.status, deleted_at: user.deleted_at };
    const deletionBlock = user.toObject().deletion ?? null;
    const tokens = this.generateTokenPair(user);

    // Claim the restore atomically. Read-then-save would let two simultaneous reactivations both
    // succeed and write two audit rows for one event; whoever flips deleted_at back wins.
    const claimed = await User.findOneAndUpdate(
      // password_hash pinned too: a reset landing mid-request must not be undone by this session.
      { _id: user._id, status: UserStatus.DELETED, deleted_at: { $ne: null }, password_hash: user.password_hash },
      {
        $set: {
          status: restoredStatus,
          deleted_at: null,
          // Cleared with the restore — a stale block would leave the account reading as
          // pending-deletion to every serializer that checks it.
          deletion: null,
          // What the UserRestored replay sweep keys on.
          restored_at: new Date(),
          ...this.sessionSet(tokens),
        },
      },
      { returnDocument: 'after' }
    );

    if (!claimed) {
      // Someone else restored it between the read and the write.
      throw new ServiceError(409, 'not_deleted');
    }

    // Restoring an account is an auditable lifecycle event, exactly as deleting one is. Claim,
    // audit, and roll the claim back if the audit cannot be written — never a restore with no trail.
    try {
      await recordAudit({
        actor_id: claimed._id,
        action: 'user.restored',
        target_type: 'user',
        target_id: claimed._id,
        previous_value: previous,
        new_value: { status: restoredStatus, deleted_at: null },
        reason: 'self-service reactivation within the window',
        ip,
      });
    } catch (auditErr) {
      await User.updateOne(
        { _id: user._id },
        { $set: { status: UserStatus.DELETED, deleted_at: user.deleted_at, deletion: deletionBlock, restored_at: user.restored_at ?? null, refresh_token_hash: null, refresh_session_id: null } }
      ).catch((rollbackErr) =>
        console.error('CRITICAL: restore audit failed and rollback failed. Unaudited restore.', { auditErr, rollbackErr })
      );
      throw auditErr;
    }

    publish('UserRestored', 'auth-service', { user_id: claimed._id });

    return {
      user: this.formatUser(claimed),
      tokens,
    };
  }

  /**
   * The status an account had when it was deleted. Stamped on `deletion.prior_status` since Sep 26;
   * older deletion blocks predate it, and a default of `active` would have waved every pre-existing
   * suspended-then-deleted account back in. For those, the deletion's own audit row recorded the
   * status it replaced. No stamp and no row: `null`, and the caller refuses.
   */
  static async priorStatusOf(user: IUser): Promise<UserStatus | null> {
    const stamped = user.deletion?.prior_status;
    if (stamped) return stamped;

    const row = await AuditLog.findOne({ target_type: 'user', target_id: user._id, action: 'user.deleted' })
      .sort({ created_at: -1 })
      .lean();
    const recorded = (row?.previous_value as { status?: unknown } | null | undefined)?.status;
    return typeof recorded === 'string' && (Object.values(UserStatus) as string[]).includes(recorded)
      ? (recorded as UserStatus)
      : null;
  }

  /**
   * Replay sweep. There is no outbox: a `UserRestored` lost between the claim and a
   * consumer (bus down, consumer restarting) left that user anonymised in every service holding a
   * snapshot. Re-publishing every restore of the last 7 days is safe because consumers re-snapshot
   * from `users` — idempotent by construction.
   *
   * ponytail: bounded page, newest first, every instance. Paginate if >500 restores a week happens.
   */
  static async replayRestored(now: Date = new Date()): Promise<number> {
    const users = await User.find({
      restored_at: { $gte: new Date(now.getTime() - RESTORE_REPLAY_WINDOW_MS) },
      deleted_at: null,
    })
      .select('_id')
      .sort({ restored_at: -1 })
      .limit(RESTORE_REPLAY_PAGE)
      .lean();
    for (const u of users) publish('UserRestored', 'auth-service', { user_id: u._id });
    return users.length;
  }

  /**
   * Generates Google OAuth consent URL.
   *
   * `nonce` is the value the controller also puts in an HttpOnly cookie. The callback accepts the
   * state only when the two agree, which ties the flow to the browser that started it.
   */
  static getGoogleAuthUrl(nonce: string, state?: string, app?: AppTarget): string {
    if (!config.google.clientId || !config.google.clientSecret) {
      throw new ServiceError(503, 'google_oauth_not_configured');
    }

    const rootUrl = 'https://accounts.google.com/o/oauth2/v2/auth';
    const params = new URLSearchParams({
      client_id: config.google.clientId,
      redirect_uri: config.google.callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      state: this.signState(nonce, state, app),
    });

    return `${rootUrl}?${params.toString()}`;
  }

  /**
   * OAuth CSRF protection (RFC 6749 §10.12).
   *
   * A signed state alone proved nothing: anyone could mint one by visiting `/auth/google`, finish
   * consent with their own Google account, and hand a victim the callback URL — logging the victim
   * into the attacker's account. The nonce inside the signed state must now equal the
   * nonce cookie set on the browser that started the flow, and an attacker cannot plant that cookie.
   *
   * The caller's own `state` (a return path, typically) rides along and comes back out.
   */
  static signState(nonce: string, caller?: string, app?: AppTarget): string {
    if (caller !== undefined && !isSafeReturnPath(caller)) {
      throw new ServiceError(400, 'invalid_return_path');
    }
    if (app && (!isAppRedirect(app.redirect) || !/^[A-Za-z0-9_-]{43}$/.test(app.challenge))) {
      throw new ServiceError(400, 'invalid_app_redirect');
    }
    return jwt.sign({ typ: 'oauth_state', nonce, s: caller ?? null, app: app ?? null }, config.jwt.accessSecret, {
      algorithm: 'HS256',
      expiresIn: '10m',
    });
  }

  static verifyState(state: string | undefined, cookieNonce: string | undefined): string | null {
    if (!state || !cookieNonce) {
      throw new ServiceError(400, 'invalid_oauth_state');
    }
    let payload: { typ?: string; nonce?: string; s?: string | null };
    try {
      payload = jwt.verify(state, config.jwt.accessSecret, {
        algorithms: TOKEN_ALGORITHMS,
      }) as typeof payload;
    } catch {
      // Expired or forged: both mean this callback did not start here.
      throw new ServiceError(400, 'invalid_oauth_state');
    }
    if (payload.typ !== 'oauth_state' || typeof payload.nonce !== 'string' || !digestsMatch(payload.nonce, cookieNonce)) {
      throw new ServiceError(400, 'invalid_oauth_state');
    }
    // Re-checked on the way out, so a state signed before the rule existed cannot smuggle one through.
    return typeof payload.s === 'string' && isSafeReturnPath(payload.s) ? payload.s : null;
  }

  /**
   * The app a state was signed for, if any. Expiry ignored, signature not: a failed or late sign-in
   * still goes back to the app that started it, carrying only an error.
   */
  static appTargetOf(state: string | undefined): AppTarget | null {
    if (!state) return null;
    try {
      const { app } = jwt.verify(state, config.jwt.accessSecret, { algorithms: TOKEN_ALGORITHMS, ignoreExpiration: true }) as {
        app?: AppTarget | null;
      };
      return app && isAppRedirect(app.redirect) ? app : null;
    } catch {
      return null;
    }
  }

  /**
   * Exchanges the authorization code and resolves (links or creates) the local account. Mints nothing.
   */
  private static async resolveGoogleUser(code: string): Promise<IUser> {
    if (!config.google.clientId || !config.google.clientSecret) {
      throw new ServiceError(503, 'google_oauth_not_configured');
    }

    // A hung Google must not hold this request open: bounded, and a clean 502 when it trips.
    const googleDown = (): never => {
      throw new ServiceError(502, 'google_unreachable');
    };

    // 1. Exchange code for Google tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: config.google.clientId,
        client_secret: config.google.clientSecret,
        redirect_uri: config.google.callbackUrl,
        grant_type: 'authorization_code',
      }),
    }).catch(googleDown);

    if (!tokenResponse.ok) {
      throw new ServiceError(401, 'google_token_exchange_failed');
    }

    const tokenData = (await tokenResponse.json()) as { access_token: string };

    // 2. Fetch user profile from Google
    const userinfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
    }).catch(googleDown);

    if (!userinfoResponse.ok) {
      throw new ServiceError(401, 'google_userinfo_failed');
    }

    return this.upsertGoogleUser(
      (await userinfoResponse.json()) as GoogleProfile
    );
  }

  /**
   * Links or creates the account for a Google profile. Split out so the linking rules are
   * checkable without Google.
   *
   * Only a Google-VERIFIED email may match an existing account. Google lets an account carry an
   * address it never verified, so matching on the bare email let anyone who registered a Google
   * account with a victim's address sign in as the victim.
   */
  static async upsertGoogleUser(googleUser: GoogleProfile): Promise<IUser> {
    if (!googleUser.id || typeof googleUser.email !== 'string' || !googleUser.email) {
      throw new ServiceError(401, 'google_userinfo_failed');
    }
    if (googleUser.verified_email !== true) {
      throw new ServiceError(401, 'google_email_unverified');
    }

    const email = googleUser.email.toLowerCase();
    // Google just proved who owns the address, so a password sign-up waiting on it — the owner's
    // abandoned one, or a squatter's — has nothing left to prove and must not complete later.
    await PendingRegistration.deleteOne({ email });
    // google_id first: it is the stable identity. Email only when no account holds this google_id.
    // An account past its restore window is gone for good: its keys go to the account made below.
    const unlessExpired = async (u: IUser | null): Promise<IUser | null> =>
      u && this.pastRestore(u) ? (await this.releaseKeys(u), null) : u;

    let user = await unlessExpired(await User.findOne({ google_id: googleUser.id }).select('+google_id +password_hash'));
    let linkingByEmail = false;
    if (!user) {
      user = await unlessExpired(await User.findOne({ email }).select('+google_id +password_hash'));
      // Already linked to a different Google account: never re-link by email.
      if (user && user.google_id && user.google_id !== googleUser.id) {
        throw new ServiceError(409, 'conflict');
      }
      linkingByEmail = !!user;
    }

    if (user?.status === UserStatus.DELETED) {
      // Google just proved who this is, so say how to come back. Reactivation takes a password,
      // which an account made by Google sign-in never had: that one sets one by reset first.
      throw new ServiceError(403, 'account_deactivated', {
        account_status: 'scheduled_for_deletion',
        restore_with: user.password_hash
          ? 'POST /account/reactivate'
          : 'POST /auth/forgot-password, then POST /account/reactivate',
      });
    }

    if (user) {
      // Without this, Google sign-in was a way around the gates entirely: a soft-deleted account
      // got a fresh token pair and stayed `deleted`, and a suspended one simply logged in.
      this.assertUsable(user);

      if (linkingByEmail && !user.is_email_verified) {
        await this.evictUnprovenCredentials(user);
      }

      if (!user.google_id) {
        user.google_id = googleUser.id;
      }
      user.is_email_verified = true;
      user.last_login_at = new Date();
      user.last_active_at = new Date();
      await user.save();
      return user;
    }

    // Held to the register rules: [a-z0-9_], 3–30 chars with room for a suffix, never reserved.
    let baseUsername = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 20);
    if (baseUsername.length < 3 || RESERVED_USERNAMES.includes(baseUsername)) baseUsername = `user_${baseUsername}`;
    let candidate = baseUsername;
    let counter = 1;
    while (await User.findOne({ username: candidate })) {
      candidate = `${baseUsername}_${counter++}`;
    }

    // The probe above races other first sign-ins. Losing it on the USERNAME is not a conflict —
    // retry with a random suffix (3 tries). Losing it on the EMAIL is: same person, two tabs.
    let created: IUser;
    for (let attempt = 0; ; attempt++) {
      try {
        created = await this.createGoogleUser(googleUser, email, candidate);
        break;
      } catch (err) {
        const dup = err as { code?: number; keyPattern?: Record<string, unknown> };
        if (dup.code === 11000 && dup.keyPattern?.username && attempt < 3) {
          candidate = `${baseUsername}_${crypto.randomBytes(3).toString('hex')}`;
          continue;
        }
        if (dup.code === 11000) throw new ServiceError(409, 'conflict');
        throw err;
      }
    }

    publish('UserRegistered', 'auth-service', { user_id: created._id });
    return created;
  }

  /**
   * Pre-account takeover: someone registers with the victim's address (never verifying it) and a
   * password of their choosing, then waits. When the real owner signs in with Google, the account
   * is linked to them — and before this, the squatter's password (and any live session, reset or
   * verification link) kept working on it. Linking to an unverified account therefore clears every
   * credential the email's owner did not prove, and audits it.
   */
  private static async evictUnprovenCredentials(user: IUser): Promise<void> {
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          password_hash: null,
          refresh_token_hash: null,
          refresh_session_id: null,
          password_reset_token: null,
          password_reset_expires: null,
          email_verification_token: null,
          email_verification_expires: null,
          oauth_login_code_hash: null,
          oauth_login_code_expires: null,
          oauth_login_code_challenge: null,
        },
      }
    );
    await recordAudit({
      actor_id: user._id,
      action: 'user.google_linked_unverified',
      target_type: 'user',
      target_id: user._id,
      previous_value: { is_email_verified: false, password: 'set-by-unverified-registrant' },
      new_value: { is_email_verified: true, password: null },
      reason: 'Google-verified email linked to an unverified account; prior credentials cleared',
    });
  }

  private static async createGoogleUser(googleUser: GoogleProfile, email: string, candidate: string): Promise<IUser> {
    return await User.create({
      email,
      username: candidate,
      google_id: googleUser.id,
      role: UserRole.USER,
      status: UserStatus.ACTIVE,
      is_email_verified: true,
      profile: {
        full_name: googleUser.name || candidate,
        avatar_url: googleUser.picture || null,
        phone_number: null,
        bio: '',
        interests: [],
        social_links: {
          strava_id: null,
          instagram: null,
          linkedin: null,
          steam_id: null,
        },
      },
      player_card: {
        card_tier: 'Rookie',
        stats: {},
      },
      settings: {
        notifications: { email: true, whatsapp: true },
        privacy: { is_profile_public: true },
        theme: 'system',
      },
    });
  }

  /** Mints a session for an account whose identity is already established. */
  private static async startSession(user: IUser): Promise<AuthResult> {
    const tokens = this.generateTokenPair(user);
    // Conditional on the account still being usable: a suspension or deletion landing after the
    // status check must not be answered with a live session.
    const started = await User.updateOne(
      { _id: user._id, deleted_at: null, status: { $nin: [UserStatus.DELETED, UserStatus.SUSPENDED] } },
      { $set: this.sessionSet(tokens) }
    );
    if (started.matchedCount === 0) throw new ServiceError(401, 'unauthorized');

    publish('UserLoggedIn', 'auth-service', {
      user_id: user._id,
    });

    return {
      user: this.formatUser(user),
      tokens,
    };
  }

  /**
   * Handles Google OAuth callback and returns tokens (non-browser callers, which receive them in
   * the response body rather than a URL).
   */
  static async handleGoogleCallback(code: string): Promise<AuthResult> {
    return this.startSession(await this.resolveGoogleUser(code));
  }

  /**
   * Browser callers get a one-time login code instead of the tokens. Tokens in a redirect URL land
   * in browser history, proxy and access logs; this code is single-use, lives 60 seconds, and is
   * worthless once the frontend has swapped it at POST /auth/google/exchange.
   */
  static async googleLoginCode(code: string, challenge: string | null = null): Promise<string> {
    const user = await this.resolveGoogleUser(code);
    const loginCode = crypto.randomBytes(32).toString('hex');
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          oauth_login_code_hash: sha256(loginCode),
          oauth_login_code_expires: new Date(Date.now() + LOGIN_CODE_TTL_MS),
          oauth_login_code_challenge: challenge,
        },
      }
    );
    return loginCode;
  }

  /**
   * An app's code only exchanges with the PKCE verifier behind its challenge; a browser's code (no
   * challenge) only without one. Matched in the query, so a wrong verifier does not burn the code.
   */
  static async exchangeLoginCode(loginCode: string, codeVerifier?: string): Promise<AuthResult> {
    // Consumed atomically: a replayed code finds nothing.
    const user = await User.findOneAndUpdate(
      {
        oauth_login_code_hash: sha256(loginCode),
        oauth_login_code_expires: { $gt: new Date() },
        oauth_login_code_challenge: codeVerifier ? pkceChallenge(codeVerifier) : null,
      },
      { $set: { oauth_login_code_hash: null, oauth_login_code_expires: null, oauth_login_code_challenge: null } },
      { returnDocument: 'after' }
    );
    if (!user) throw new ServiceError(401, 'unauthorized');
    // Status can change inside the minute between callback and exchange.
    this.assertUsable(user);
    return this.startSession(user);
  }

  /**
   * Generates and dispatches a 6-digit Phone verification OTP.
   *
   * A resend inside a live window replaces the code but keeps the attempt count: resetting it made
   * "resend" a way to buy three fresh guesses on demand. Once the window is spent (three wrong
   * guesses), no new code until it expires.
   */
  static async sendPhoneOtp(
    userId: string,
    phoneNumber: string
  ): Promise<{ message: string; expires_in: number }> {
    const apiKey = config.sms.twoFactorApiKey;
    if (config.nodeEnv === 'production' && !apiKey) {
      // No SMS provider configured: fail loudly instead of storing a code nobody can receive.
      throw new ServiceError(503, 'sms_not_configured');
    }

    const exists = await User.exists({ _id: userId });
    if (!exists) {
      throw new ServiceError(401, 'unauthorized');
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const now = new Date();
    const fresh = {
      pending_phone_number: phoneNumber,
      phone_verification_otp_hash: await bcrypt.hash(otp, 10),
      phone_verification_expires: new Date(now.getTime() + OTP_TTL_MS),
    };

    // Window still open and guesses left: new code, same count. Conditional updates, not a
    // read-then-save, so a racing verify's $inc is never overwritten with a stale count.
    const kept = await User.updateOne(
      { _id: userId, phone_verification_expires: { $gt: now }, phone_verification_attempts: { $lt: OTP_MAX_ATTEMPTS } },
      { $set: fresh }
    );
    if (kept.matchedCount === 0) {
      const reopened = await User.updateOne(
        { _id: userId, $or: [{ phone_verification_expires: null }, { phone_verification_expires: { $lte: now } }] },
        { $set: { ...fresh, phone_verification_attempts: 0 } }
      );
      if (reopened.matchedCount === 0) {
        throw new ServiceError(429, 'too_many_attempts');
      }
    }

    if (apiKey) {
      // 2Factor.in SMS OTP API: normalise Indian 10-digit numbers to 91XXXXXXXXXX (or keep E.164 digits).
      const digits = phoneNumber.replace(/\D/g, '');
      const target = digits.length === 10 ? `91${digits}` : digits;
      const tpl = config.sms.twoFactorTemplate
        ? `/${encodeURIComponent(config.sms.twoFactorTemplate)}`
        : '';
      const url = `${config.sms.apiBase}/${encodeURIComponent(apiKey)}/SMS/${encodeURIComponent(target)}/${encodeURIComponent(otp)}${tpl}`;

      let res: Response;
      try {
        res = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(8_000) });
      } catch (err) {
        console.error(`[auth-service] 2Factor SMS unreachable for user ${userId}:`, (err as Error).message);
        throw new ServiceError(502, 'sms_delivery_failed');
      }
      const body = await res.text().catch(() => '');
      let ok = res.ok;
      if (ok) {
        try {
          const parsed = JSON.parse(body) as { Status?: string };
          if (parsed.Status && parsed.Status.toLowerCase() !== 'success') ok = false;
        } catch {
          // Non-JSON 2xx accepted
        }
      }
      if (!ok) {
        console.error(`[auth-service] 2Factor SMS failed (${res.status}) for user ${userId}`);
        throw new ServiceError(502, 'sms_delivery_failed');
      }
      console.log(`[auth-service] 2Factor SMS OTP dispatched for user ${userId}`);
    } else {
      console.log('----------------------------------------------------');
      console.log(`📱 [DEV SMS/WhatsApp OTP] To: ${phoneNumber}`);
      console.log(`Your BGSC verification OTP is: ${otp} (valid for 5 mins)`);
      console.log('----------------------------------------------------');
    }

    return {
      message: 'otp_sent',
      expires_in: OTP_TTL_MS / 1000,
    };
  }

  /**
   * Verifies the 6-digit Phone OTP and marks phone verified.
   *
   * The attempt is spent with an atomic `$inc` BEFORE the guess is compared. The old
   * read-check-save let N parallel requests all read `attempts = 0` and all get a guess.
   */
  static async verifyPhoneOtp(
    userId: string,
    phoneNumber: string,
    otp: string
  ): Promise<{ message: string; is_phone_verified: boolean }> {
    const now = new Date();
    const user = await User.findOneAndUpdate(
      {
        _id: userId,
        phone_verification_otp_hash: { $type: 'string' },
        phone_verification_expires: { $gt: now },
        phone_verification_attempts: { $lt: OTP_MAX_ATTEMPTS },
      },
      { $inc: { phone_verification_attempts: 1 } },
      { returnDocument: 'after' }
    ).select('+phone_verification_otp_hash +pending_phone_number');

    if (!user) {
      // Say which precondition failed; the attempt was not spent.
      const current = await User.findById(userId).select(
        '+phone_verification_otp_hash +phone_verification_expires +phone_verification_attempts'
      );
      if (!current || !current.phone_verification_otp_hash || !current.phone_verification_expires) {
        throw new ServiceError(400, 'no_otp_pending');
      }
      if (current.phone_verification_expires <= now) {
        throw new ServiceError(400, 'otp_expired');
      }
      throw new ServiceError(429, 'too_many_attempts');
    }

    if (user.pending_phone_number !== phoneNumber) {
      throw new ServiceError(400, 'phone_number_mismatch');
    }

    const otpHash = user.phone_verification_otp_hash!;
    if (!(await bcrypt.compare(otp, otpHash))) {
      throw new ServiceError(400, 'invalid_otp');
    }

    // The unique index is the real guard; this turns losing that race into a clear refusal
    // instead of a duplicate-key error surfacing as a 500.
    const taken = await User.findOne({
      _id: { $ne: user._id },
      'profile.phone_number': phoneNumber,
      is_phone_verified: true,
    }).select('+google_id');
    if (taken) {
      // A holder past its restore window can never use the number again; it gives the number up.
      if (!this.pastRestore(taken)) throw new ServiceError(409, 'phone_number_taken');
      await this.releaseKeys(taken);
    }

    try {
      // Conditional on the code just checked: a resend in between voids this success.
      const done = await User.updateOne(
        { _id: user._id, phone_verification_otp_hash: otpHash },
        {
          $set: {
            'profile.phone_number': phoneNumber,
            is_phone_verified: true,
            pending_phone_number: null,
            phone_verification_otp_hash: null,
            phone_verification_expires: null,
            phone_verification_attempts: 0,
          },
        }
      );
      if (done.matchedCount === 0) throw new ServiceError(400, 'no_otp_pending');
    } catch (err: unknown) {
      if ((err as { code?: number }).code === 11000) {
        throw new ServiceError(409, 'phone_number_taken');
      }
      throw err;
    }

    // Id only: the number is PII and no consumer needs it on the bus.
    publish('UserPhoneVerified', 'auth-service', { user_id: user._id });

    return {
      message: 'phone_verified',
      is_phone_verified: true,
    };
  }
}

/** An app sign-in: where its login code goes, and the PKCE challenge the code is bound to. */
export interface AppTarget {
  redirect: string;
  challenge: string;
}

/** The fields of Google's v2 userinfo response this service reads. */
export interface GoogleProfile {
  id: string;
  email?: string;
  verified_email?: boolean;
  name?: string;
  picture?: string;
}
