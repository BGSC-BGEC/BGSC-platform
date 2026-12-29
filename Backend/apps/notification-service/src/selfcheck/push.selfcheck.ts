import assert from 'assert';
import { PushToken, UserRole } from '@bgsc/shared';
import {
    ExpoPushMessage,
    registerPushToken,
    removeAllPushTokensForUser,
    sendPushForNotifications,
    unregisterPushToken,
    usePushTransport,
} from '../broadcast/expoPush';
import * as svc from '../notifications/notification.service';
import { closeScratchDb, mute, openScratchDb, seedUser } from './seed';

/**
 * Verifies lock-screen Expo Push delivery:
 * 1. Device token registration, cross-user transfer on shared device, per-user cap, and unregister.
 * 2. `createOne` and `createMany` push only for genuinely newly created inbox rows (never replays
 *    and never muted categories).
 * 3. `DeviceNotRegistered` tickets automatically prune stale tokens from MongoDB.
 */

const flushPush = () => new Promise((r) => setTimeout(r, 80));

async function main(): Promise<void> {
    await openScratchDb();

    const alice = await seedUser('Alice', UserRole.USER);
    const bob = await seedUser('Bob', UserRole.USER);
    const sharedToken = 'ExponentPushToken[sharedDeviceToken0001]';
    const deadToken = 'ExponentPushToken[deadDeviceToken000002]';
    const bobToken = 'ExponentPushToken[bobDeviceToken00000003]';

    /* ---- token registration & account switch ---------------------------- */
    await registerPushToken(alice._id, sharedToken, 'android');
    let row = await PushToken.findOne({ token: sharedToken }).lean();
    assert.strictEqual(row?.user_id, alice._id, 'token belongs to alice initially');

    await registerPushToken(bob._id, sharedToken, 'ios');
    row = await PushToken.findOne({ token: sharedToken }).lean();
    assert.strictEqual(row?.user_id, bob._id, 'same device token moves to bob when bob logs in');
    assert.strictEqual(row?.platform, 'ios', 'platform updates with transfer');
    assert.strictEqual(await PushToken.countDocuments({ token: sharedToken }), 1, 'no duplicate token row');

    // Re-bind back to alice and give bob his own token.
    await registerPushToken(alice._id, sharedToken, 'android');
    await registerPushToken(alice._id, deadToken, 'android');
    await registerPushToken(bob._id, bobToken, 'ios');
    console.log('✓ push token registration and shared-device transfer work cleanly');

    /* ---- createOne & createMany push delivery + replay suppression ------ */
    const sent: ExpoPushMessage[] = [];
    usePushTransport(async (messages) => {
        sent.push(...messages);
        return messages.map((m) =>
            m.to === deadToken
                ? { status: 'error', message: 'not registered', details: { error: 'DeviceNotRegistered' } }
                : { status: 'ok', id: 'ticket-ok' }
        );
    });

    await svc.createOne({
        user_id: alice._id,
        category: 'event',
        type: 'registration.confirmed',
        title: 'Seat confirmed',
        body: 'You are in.',
        data: { event_id: 'ev-1' },
        dedupe_key: 'push:one:1',
    });
    await flushPush();

    assert.strictEqual(sent.length, 2, 'alice gets push on both registered tokens');
    assert.strictEqual(
        await PushToken.countDocuments({ token: deadToken }),
        0,
        'DeviceNotRegistered automatically deletes the dead token'
    );
    assert.strictEqual(
        await PushToken.countDocuments({ token: sharedToken }),
        1,
        'healthy token remains stored'
    );

    // Replay of the exact same dedupe_key must NOT send another push.
    sent.length = 0;
    const replay = await svc.createOne({
        user_id: alice._id,
        category: 'event',
        type: 'registration.confirmed',
        title: 'Seat confirmed',
        body: 'You are in.',
        dedupe_key: 'push:one:1',
    });
    await flushPush();
    assert.strictEqual(replay, false);
    assert.strictEqual(sent.length, 0, 'duplicate notification does not re-send push');

    // Muted category must NOT send push.
    await mute(alice._id, 'challenge');
    await svc.createOne({
        user_id: alice._id,
        category: 'challenge',
        type: 'challenge.completed',
        title: 'Muted',
        body: 'Should not push',
        dedupe_key: 'push:muted:1',
    });
    await flushPush();
    assert.strictEqual(sent.length, 0, 'muted category suppresses push as well as inbox');

    // createMany partial-duplicate batch: only the newly inserted recipient gets pushed.
    const created = await svc.createMany([
        {
            user_id: alice._id,
            category: 'event',
            type: 'registration.confirmed',
            title: 'Already sent',
            body: 'Duplicate for alice',
            dedupe_key: 'push:one:1',
        },
        {
            user_id: bob._id,
            category: 'announcement',
            type: 'announcement.published',
            title: 'BGSC Finals',
            body: 'Starts at 5pm',
            data: { announcement_id: 'ann-1' },
            dedupe_key: 'push:many:1',
        },
    ]);
    await flushPush();
    assert.strictEqual(created, 1, 'only bob inserted');
    assert.strictEqual(sent.length, 1, 'only bob receives push');
    assert.strictEqual(sent[0].to, bobToken);
    assert.strictEqual(sent[0].title, 'BGSC Finals');
    assert.strictEqual(sent[0].channelId, 'bgsc-default');
    console.log('✓ createOne & createMany push only new notifications and prune dead tokens');

    /* ---- unregister & removeAll cleanup --------------------------------- */
    assert.strictEqual(await unregisterPushToken(alice._id, bobToken), false, 'cannot unregister another user token');
    assert.strictEqual(await unregisterPushToken(bob._id, bobToken), true, 'bob unregisters own token');
    assert.strictEqual(await removeAllPushTokensForUser(alice._id), 1, 'UserDeleted wipes remaining tokens');

    // No tokens left -> transport is not even invoked.
    sent.length = 0;
    await sendPushForNotifications([
        { user_id: alice._id, category: 'system', type: 't', title: 'Hi', body: 'No token' },
    ]);
    assert.strictEqual(sent.length, 0);

    // Per-user token cap (10).
    for (let i = 0; i < 12; i++) {
        await registerPushToken(alice._id, `ExponentPushToken[capTokenNumber_${String(i).padStart(4, '0')}]`, 'android');
    }
    assert.strictEqual(await PushToken.countDocuments({ user_id: alice._id }), 10, 'capped at 10 tokens per user');
    console.log('✓ unregister, full user wipe, and per-user token cap verified');

    usePushTransport(null);
    console.log('\npush selfcheck: all checks passed');
}

main()
    .catch((err) => {
        console.error('\npush selfcheck failed:', err);
        process.exitCode = 1;
    })
    .finally(async () => {
        usePushTransport(null);
        await closeScratchDb();
    });
