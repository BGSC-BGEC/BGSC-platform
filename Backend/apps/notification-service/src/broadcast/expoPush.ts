import { NotificationCategory, PushPlatform, PushToken, config } from '@bgsc/shared';
import { v4 as uuid } from 'uuid';

/**
 * Lock-screen push delivery via Expo Push Service (FCM on Android, APNs on iOS).
 *
 * Design goals:
 * - Zero extra runtime dependencies: uses Node 22 native `fetch` + `AbortSignal.timeout`.
 * - Best-effort side-effect: push failures or timeouts NEVER break in-app inbox creation.
 * - Automatic hygiene: `DeviceNotRegistered` tickets delete stale tokens immediately, and
 *   per-user device tokens are capped at MAX_TOKENS_PER_USER.
 * - Safe in tests: skipped automatically when `NODE_ENV === 'test'` unless a test transport
 *   override is installed via `usePushTransport()`.
 */

export const EXPO_PUSH_TOKEN_REGEX = /^Expo(nent)?PushToken\[[A-Za-z0-9_-]{10,160}\]$/;
const EXPO_PUSH_CHUNK_SIZE = 100;
const EXPO_PUSH_TIMEOUT_MS = 8_000;
const MAX_TOKENS_PER_USER = 10;

export interface PushNotificationPayload {
    user_id: string;
    category: NotificationCategory;
    type: string;
    title: string;
    body: string;
    data?: Record<string, unknown>;
}

export interface ExpoPushMessage {
    to: string;
    title: string;
    body: string;
    sound: 'default';
    channelId: string;
    data: Record<string, unknown>;
}

export interface ExpoPushTicket {
    status: 'ok' | 'error';
    id?: string;
    message?: string;
    details?: { error?: string };
}

export type PushTransport = (messages: ExpoPushMessage[]) => Promise<ExpoPushTicket[]>;

let testTransport: PushTransport | null = null;

/** Test seam for selfchecks: install a stub transport, or pass `null` to restore real HTTP. */
export function usePushTransport(transport: PushTransport | null): void {
    testTransport = transport;
}

export function isExpoPushToken(token: string): boolean {
    return EXPO_PUSH_TOKEN_REGEX.test(token);
}

/**
 * Registers or transfers an Expo push token to `userId`.
 * Upserting on `token` ensures switching accounts on one phone immediately re-binds the device.
 */
export async function registerPushToken(
    userId: string,
    token: string,
    platform: PushPlatform
): Promise<void> {
    await PushToken.findOneAndUpdate(
        { token },
        {
            $set: { user_id: userId, platform },
            $setOnInsert: { _id: uuid(), token },
        },
        { upsert: true, returnDocument: 'after' }
    );

    // Cap stored tokens per user by pruning the oldest entries beyond MAX_TOKENS_PER_USER.
    const extra = await PushToken.find({ user_id: userId })
        .sort({ updated_at: -1, _id: -1 })
        .skip(MAX_TOKENS_PER_USER)
        .select({ _id: 1 })
        .lean<{ _id: string }[]>();

    if (extra.length > 0) {
        await PushToken.deleteMany({ _id: { $in: extra.map((d) => d._id) } });
    }
}

export async function unregisterPushToken(userId: string, token: string): Promise<boolean> {
    const res = await PushToken.deleteOne({ user_id: userId, token });
    return (res.deletedCount ?? 0) > 0;
}

export async function removeAllPushTokensForUser(userId: string): Promise<number> {
    const res = await PushToken.deleteMany({ user_id: userId });
    return res.deletedCount ?? 0;
}

async function sendChunkHttp(messages: ExpoPushMessage[]): Promise<ExpoPushTicket[]> {
    const headers: Record<string, string> = {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
    };
    if (config.expoPush.accessToken) {
        headers.Authorization = `Bearer ${config.expoPush.accessToken}`;
    }

    const res = await fetch(config.expoPush.apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(messages),
        signal: AbortSignal.timeout(EXPO_PUSH_TIMEOUT_MS),
    });

    if (!res.ok) {
        throw new Error(`Expo push API answered HTTP ${res.status}`);
    }

    const payload = (await res.json()) as { data?: ExpoPushTicket[] };
    return Array.isArray(payload?.data) ? payload.data : [];
}

/**
 * Sends lock-screen push alerts for newly created in-app notifications.
 * Caller-safe: errors are logged without exposing push tokens or user PII, and never rethrown.
 */
export async function sendPushForNotifications(items: PushNotificationPayload[]): Promise<void> {
    if (items.length === 0) return;
    if (!config.expoPush.enabled) return;
    if (config.nodeEnv === 'test' && !testTransport) return;

    const userIds = Array.from(new Set(items.map((i) => i.user_id)));
    const rows = await PushToken.find({ user_id: { $in: userIds } })
        .select({ user_id: 1, token: 1 })
        .lean<{ user_id: string; token: string }[]>();

    if (rows.length === 0) return;

    const tokensByUser = new Map<string, string[]>();
    for (const row of rows) {
        const list = tokensByUser.get(row.user_id);
        if (list) list.push(row.token);
        else tokensByUser.set(row.user_id, [row.token]);
    }

    const messages: ExpoPushMessage[] = [];
    for (const item of items) {
        const tokens = tokensByUser.get(item.user_id);
        if (!tokens || tokens.length === 0) continue;
        for (const token of tokens) {
            messages.push({
                to: token,
                title: item.title,
                body: item.body,
                sound: 'default',
                channelId: 'bgsc-default',
                data: {
                    ...(item.data ?? {}),
                    category: item.category,
                    type: item.type,
                },
            });
        }
    }

    if (messages.length === 0) return;

    const transport = testTransport ?? sendChunkHttp;
    const staleTokens: string[] = [];

    for (let i = 0; i < messages.length; i += EXPO_PUSH_CHUNK_SIZE) {
        const chunk = messages.slice(i, i + EXPO_PUSH_CHUNK_SIZE);
        try {
            const tickets = await transport(chunk);
            for (let j = 0; j < tickets.length && j < chunk.length; j++) {
                const ticket = tickets[j];
                if (ticket?.status === 'error' && ticket.details?.error === 'DeviceNotRegistered') {
                    staleTokens.push(chunk[j].to);
                }
            }
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'unknown error';
            console.warn(`[notification-service] Expo push batch (${chunk.length} msgs) failed: ${msg}`);
        }
    }

    if (staleTokens.length > 0) {
        await PushToken.deleteMany({ token: { $in: Array.from(new Set(staleTokens)) } }).catch(() => {});
    }
}
