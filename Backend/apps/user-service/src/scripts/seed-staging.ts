/**
 * Dev-only staging mock data seeder: `npm run seed:staging`
 *
 * Populates a rich, human-touch BITS Goa campus dataset exercising EVERY screen, tab, status,
 * event type, bracket format, auction outcome, and moderation workflow across Web & Mobile:
 *   - 24 unique campus users (24 distinct PFPs, 1 founder, 3 coordinators, 4 core, 6 members,
 *     9 active users, 1 suspended user) + real append-only point ledger across all domains
 *   - 10 events covering ALL types (LE, DE, ALL, DLL), ALL statuses (draft, upcoming, ongoing,
 *     past, cancelled), ALL categories (bgec, leagues, fitsoc, general), ALL leaderboard formats
 *   - 4 brackets (16-player active Valorant single-elim, 6-player active Badminton round-robin,
 *     8-player completed CS2 single-elim, 4-team completed 3v3 Streetball knockout) = 40 matches!
 *   - 1 live Futsal Auction League (4 franchise teams + 12 lots: 5 sold, 1 live on_block, 1 unsold, 5 queued)
 *   - 6 challenges + 8 participations across every status (accepted/submitted/under_review/approved/rejected/withdrawn)
 *   - 8 announcements (published/pinned/core-teams/scheduled/draft/archived)
 *   - 6 Hall of Fame entries (solo & team winners + challenge legends across 2025 & 2026)
 *   - 3 media albums + 12 gallery photos (10 approved + 2 pending moderation)
 *   - 4 feedback tickets (submitted, under_review, resolved, anonymous)
 *
 * SAFETY GUARD: Hard-refuses to run unless the connected MongoDB database name explicitly contains
 * "staging" (e.g. `bgsc_staging`) and never "prod".
 *
 * Usage (inside staging Docker container):
 *   docker compose --project-name bgsc-staging --env-file /etc/bgsc/backend.staging.env \
 *     -f docker-compose.yml -f compose.production.yml run --rm user-service \
 *     node apps/user-service/dist/scripts/seed-staging.js --reset
 */
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import {
    Announcement,
    AuctionLot,
    Bracket,
    Challenge,
    ChallengeParticipation,
    Event,
    FeedbackTicket,
    FormDefinition,
    FormDefinitionVersion,
    FormSubmission,
    HallOfFameEntry,
    LeaderboardEntry,
    LeaderboardSnapshot,
    Match,
    Media,
    MediaAlbum,
    PointRule,
    PointTransaction,
    Team,
    User,
    UserRole,
    UserStatus,
    config,
    connectDB,
    expiryFor,
} from '@bgsc/shared';

const STAGING_PASSWORD = process.env.STAGING_SEED_PASSWORD || 'StagingPass#2026';

/** Deterministic RFC-4122-shaped UUIDs scoped to staging seed (`57a6` = "STAG"). */
function stgId(group: string, index: number): string {
    const g = group.padStart(4, '0').slice(0, 4);
    const n = index.toString(16).padStart(12, '0');
    return `57a60000-${g}-4000-8000-${n}`;
}

interface PersonaSeed {
    idx: number;
    username: string;
    fullName: string;
    role: UserRole;
    status?: UserStatus;
    bio: string;
    interests: string[];
    points: number;
    cardTier: string;
    instagram?: string;
    linkedin?: string;
    steamId?: string;
    avatarFile: string;
}

const PERSONAS: PersonaSeed[] = [
    { idx: 1, username: 'kabir_v', fullName: 'Kabir Verma', role: UserRole.FOUNDER, bio: '3am Valorant IGL, 7am Mess-C poha believer. Running BGSC & losing RR since 2024.', interests: ['Valorant', 'Basketball', 'Esports'], points: 1640, cardTier: 'Legend', instagram: 'kabir.v.goa', steamId: 'kabir_igl', avatarFile: 'avatar-01.jpg' },
    { idx: 2, username: 'ananya_r', fullName: 'Ananya Rao', role: UserRole.COORDINATOR, bio: 'Badminton captain & FitSoc early bird. Will outrun you on the B-Dome loop.', interests: ['Badminton', 'Running', 'Fitness'], points: 1490, cardTier: 'Gold', instagram: 'ananya.runs', linkedin: 'ananya-rao-bitsg', avatarFile: 'avatar-02.jpg' },
    { idx: 3, username: 'rohan_k', fullName: 'Rohan Kulkarni', role: UserRole.COORDINATOR, bio: 'CS2 AWPer, mechanical keyboard nerd, and chief auctioneer for Spree leagues.', interests: ['Counter-Strike', 'Esports', 'Cricket'], points: 1380, cardTier: 'Gold', steamId: 'rohan_awp', avatarFile: 'avatar-03.jpg' },
    { idx: 4, username: 'aditi_v', fullName: 'Aditi Varma', role: UserRole.COORDINATOR, bio: 'Streetball captain, tournament scheduler, and ruthless auction strategist.', interests: ['Basketball', 'Volleyball', 'Running'], points: 1290, cardTier: 'Gold', instagram: 'aditi.courts', avatarFile: 'avatar-04.jpg' },
    { idx: 5, username: 'meera_n', fullName: 'Meera Nair', role: UserRole.CORE, bio: 'Basketball point guard & 3+0 chess blitz addict. Fueled exclusively by Nescafe cold coffee.', interests: ['Basketball', 'Chess', 'Table Tennis'], points: 1180, cardTier: 'Gold', instagram: 'meera.hoops', avatarFile: 'avatar-05.jpg' },
    { idx: 6, username: 'arjun_m', fullName: 'Arjun Menon', role: UserRole.CORE, bio: 'FIFA 1v1 merchant & football left-back. Never skips a Friday night SAC floodlight match.', interests: ['Football', 'FIFA', 'Futsal'], points: 1090, cardTier: 'Silver', instagram: 'arjun.leftback', steamId: 'arjun_ut', avatarFile: 'avatar-06.jpg' },
    { idx: 7, username: 'diya_s', fullName: 'Diya Sen', role: UserRole.CORE, bio: 'Table tennis spin specialist & indie game dev. Currently debugging my backhand.', interests: ['Table Tennis', 'Game Dev', 'Valorant'], points: 1010, cardTier: 'Silver', linkedin: 'diya-sen-dev', avatarFile: 'avatar-07.jpg' },
    { idx: 8, username: 'varun_b', fullName: 'Varun Bansal', role: UserRole.CORE, bio: 'OBS stream producer, LAN cable wrangler, and weekend badminton doubles menace.', interests: ['Badminton', 'Streaming', 'Valorant'], points: 940, cardTier: 'Silver', steamId: 'varun_obs', avatarFile: 'avatar-08.jpg' },
    { idx: 9, username: 'vikram_d', fullName: 'Vikram Deshmukh', role: UserRole.MEMBER, bio: 'Track sprinter, 10k weekend runner, and reluctantly decent at Rocket League.', interests: ['Athletics', 'Running', 'Rocket League'], points: 880, cardTier: 'Silver', avatarFile: 'avatar-09.jpg' },
    { idx: 10, username: 'tanya_b', fullName: 'Tanya Bhatia', role: UserRole.MEMBER, bio: 'Valorant Sentinel main (Sage wall specialist). Volleyball setter on weekends.', interests: ['Valorant', 'Volleyball', 'Esports'], points: 820, cardTier: 'Silver', steamId: 'tanya_sentinel', avatarFile: 'avatar-10.jpg' },
    { idx: 11, username: 'siddharth_p', fullName: 'Siddharth Pillai', role: UserRole.MEMBER, bio: 'Minecraft redstone architect & BGEC bracket nerd. Yes, I actually read patch notes.', interests: ['Minecraft', 'Esports', 'Chess'], points: 770, cardTier: 'Bronze', steamId: 'sid_redstone', avatarFile: 'avatar-11.jpg' },
    { idx: 12, username: 'ishaan_j', fullName: 'Ishaan Joshi', role: UserRole.MEMBER, bio: 'Cricket leg-spinner & fantasy auction shark. Always bidding +20 at 1 second left.', interests: ['Cricket', 'Futsal', 'FIFA'], points: 720, cardTier: 'Bronze', instagram: 'ishaan.googly', avatarFile: 'avatar-12.jpg' },
    { idx: 13, username: 'priya_i', fullName: 'Priya Iyer', role: UserRole.MEMBER, bio: 'Chess FIDE 1700, squash regular, and self-proclaimed C-Mess chai critic.', interests: ['Chess', 'Squash', 'Valorant'], points: 680, cardTier: 'Bronze', avatarFile: 'avatar-13.jpg' },
    { idx: 14, username: 'kunal_s', fullName: 'Kunal Sharma', role: UserRole.MEMBER, bio: 'Badminton drop-shot spammer and CS2 entry fragger. Mostly misses both.', interests: ['Badminton', 'Counter-Strike', 'Futsal'], points: 630, cardTier: 'Bronze', avatarFile: 'avatar-14.jpg' },
    { idx: 15, username: 'dev_m', fullName: 'Dev Malhotra', role: UserRole.USER, bio: 'Overcaffeinated iced-coffee coder. Plays Apex until the Rust compiler finishes.', interests: ['Apex Legends', 'Fitness', 'Coding'], points: 580, cardTier: 'Bronze', steamId: 'dev_rust_apex', avatarFile: 'avatar-15.jpg' },
    { idx: 16, username: 'zoya_k', fullName: 'Zoya Khan', role: UserRole.USER, bio: 'Cyberpunk aesthetic enjoyer, F1 sim racer, and campus sports photography volunteer.', interests: ['F1', 'Photography', 'Cyberpunk'], points: 530, cardTier: 'Bronze', instagram: 'zoya.frames', avatarFile: 'avatar-16.jpg' },
    { idx: 17, username: 'pranav_g', fullName: 'Pranav Gupta', role: UserRole.USER, bio: 'Varsity futsal goalie & hoodie hoarder. Please do not ask about my sleep schedule.', interests: ['Futsal', 'Football', 'Counter-Strike'], points: 480, cardTier: 'Rookie', avatarFile: 'avatar-17.jpg' },
    { idx: 18, username: 'nisha_c', fullName: 'Nisha Chatterjee', role: UserRole.USER, bio: '4am hackathon survivor & badminton doubles partner. Powered entirely by hostel Maggi.', interests: ['Badminton', 'Hackathons', 'Minecraft'], points: 430, cardTier: 'Rookie', avatarFile: 'avatar-18.jpg' },
    { idx: 19, username: 'aaditya_t', fullName: 'Aaditya Tiwari', role: UserRole.USER, bio: 'First-year rookie trying every sport & esports lobby on campus at least once.', interests: ['Valorant', 'Running', 'Cricket'], points: 390, cardTier: 'Rookie', avatarFile: 'avatar-19.jpg' },
    { idx: 20, username: 'riya_m', fullName: 'Riya Mukherjee', role: UserRole.USER, bio: '3v3 streetball shooter and casual Tekken button masher. Surprisingly undefeated.', interests: ['Basketball', 'Tekken', 'Fitness'], points: 340, cardTier: 'Rookie', avatarFile: 'avatar-20.jpg' },
    { idx: 21, username: 'nikhil_r', fullName: 'Nikhil Reddy', role: UserRole.USER, bio: 'Dota 2 support main trapped in campus Wi-Fi ping spikes. Still shows up to every LAN.', interests: ['Dota 2', 'Chess', 'Futsal'], points: 290, cardTier: 'Rookie', avatarFile: 'avatar-21.jpg' },
    { idx: 22, username: 'shruti_p', fullName: 'Shruti Patel', role: UserRole.USER, bio: '5K dawn runner, table tennis enthusiast, and official team hype squad.', interests: ['Running', 'Table Tennis', 'Volleyball'], points: 240, cardTier: 'Rookie', avatarFile: 'avatar-22.jpg' },
    { idx: 23, username: 'harsh_a', fullName: 'Harsh Agarwal', role: UserRole.USER, bio: 'Casual FIFA career mode player convinced he can beat anyone on campus.', interests: ['FIFA', 'Cricket', 'Football'], points: 180, cardTier: 'Rookie', avatarFile: 'avatar-23.jpg' },
    { idx: 24, username: 'troll_bot99', fullName: 'Raghav (Suspended Test)', role: UserRole.USER, status: UserStatus.SUSPENDED, bio: 'Test suspended account so admins can verify suspension badges and reactivate flows.', interests: ['Valorant'], points: 90, cardTier: 'Rookie', avatarFile: 'avatar-24.jpg' },
];

function resolveSeedAssetsDir(): string {
    const candidates = [
        path.resolve(__dirname, '../../seed-assets/avatars'),
        path.resolve(process.cwd(), 'apps/user-service/seed-assets/avatars'),
        path.resolve(process.cwd(), 'seed-assets/avatars'),
    ];
    for (const dir of candidates) {
        if (fs.existsSync(dir)) return dir;
    }
    throw new Error(`seed-assets/avatars directory not found (checked: ${candidates.join(', ')})`);
}

function assertStagingDatabase(): string {
    const dbName = mongoose.connection.db?.databaseName ?? '';
    if (!dbName || !/staging/i.test(dbName) || /prod/i.test(dbName)) {
        throw new Error(
            `SAFETY ABORT: Connected database "${dbName}" is not a staging database. ` +
            'seed:staging only runs when the database name contains "staging" (e.g. bgsc_staging) and never "prod".'
        );
    }
    return dbName;
}

function copyStagingAssets(assetsDir: string) {
    const uploadRoot = config.uploadDir;
    const avatarsDir = path.join(uploadRoot, 'avatars');
    const mediaDir = path.join(uploadRoot, 'media');
    fs.mkdirSync(avatarsDir, { recursive: true });
    fs.mkdirSync(mediaDir, { recursive: true });

    const avatarUrl = (username: string, file: string): string => {
        const src = path.join(assetsDir, file);
        const destName = `staging-${username}.jpg`;
        const dest = path.join(avatarsDir, destName);
        if (fs.existsSync(src)) fs.copyFileSync(src, dest);
        return `/uploads/avatars/${destName}`;
    };

    const galleryPicks = [
        { src: 'avatar-01.jpg', out: 'staging-gallery-valorant-finals.jpg' },
        { src: 'avatar-03.jpg', out: 'staging-gallery-cs2-lan.jpg' },
        { src: 'avatar-06.jpg', out: 'staging-gallery-futsal-scrim.jpg' },
        { src: 'avatar-02.jpg', out: 'staging-gallery-fitsoc-dawn.jpg' },
        { src: 'avatar-04.jpg', out: 'staging-gallery-streetball-cup.jpg' },
        { src: 'avatar-08.jpg', out: 'staging-gallery-badminton-league.jpg' },
        { src: 'avatar-11.jpg', out: 'staging-gallery-bracket-night.jpg' },
        { src: 'avatar-12.jpg', out: 'staging-gallery-auction-room.jpg' },
        { src: 'avatar-13.jpg', out: 'staging-gallery-chess-blitz.jpg' },
        { src: 'avatar-16.jpg', out: 'staging-gallery-lan-mixer.jpg' },
        { src: 'avatar-19.jpg', out: 'staging-gallery-pending-1.jpg' },
        { src: 'avatar-20.jpg', out: 'staging-gallery-pending-2.jpg' },
    ];
    const mediaFiles = galleryPicks.map(({ src, out }) => {
        const srcPath = path.join(assetsDir, src);
        const destPath = path.join(mediaDir, out);
        fs.copyFileSync(srcPath, destPath);
        return { url: `/uploads/media/${out}`, size: fs.statSync(destPath).size, filename: out };
    });

    return { avatarUrl, mediaFiles };
}

async function resetStagingCollections(dbName: string): Promise<void> {
    const db = mongoose.connection.db!;
    const collections = [
        'users', 'pending_registrations', 'events', 'auction_lots', 'teams',
        'form_definitions', 'form_definition_versions', 'form_submissions',
        'brackets', 'matches', 'leaderboard_entries', 'leaderboard_snapshots',
        'challenges', 'challenge_participations', 'announcements',
        'hall_of_fame_entries', 'media', 'media_albums', 'media_likes',
        'point_transactions', 'point_rules', 'audit_logs', 'notifications',
        'feedback_tickets',
    ];
    console.log(`[seed:staging] --reset enabled on "${dbName}": clearing staging collections...`);
    for (const name of collections) {
        await db.collection(name).deleteMany({}).catch(() => {});
    }
    for (const sub of ['avatars', 'media']) {
        const dir = path.join(config.uploadDir, sub);
        if (!fs.existsSync(dir)) continue;
        for (const f of fs.readdirSync(dir)) {
            if (f.startsWith('staging-')) fs.rmSync(path.join(dir, f), { force: true });
        }
    }
}

async function seedStaging(reset: boolean): Promise<void> {
    const dbName = assertStagingDatabase();
    const assetsDir = resolveSeedAssetsDir();

    if (reset) {
        await resetStagingCollections(dbName);
    } else if ((await User.countDocuments({ _id: stgId('0001', 1) })) > 0) {
        console.log(`[seed:staging] Staging seed already present in "${dbName}". Re-run with --reset to recreate.`);
        return;
    }

    const { avatarUrl, mediaFiles } = copyStagingAssets(assetsDir);
    const passwordHash = await bcrypt.hash(STAGING_PASSWORD, 10);
    const now = new Date();
    const hours = (h: number) => new Date(now.getTime() + h * 3600_000);
    const days = (d: number) => new Date(now.getTime() + d * 86400_000);

    // 1. 24 Campus Users
    const users = await Promise.all(
        PERSONAS.map((p) => {
            const id = stgId('0001', p.idx);
            const av = avatarUrl(p.username, p.avatarFile);
            return User.create({
                _id: id,
                email: `${p.username}@staging.bgec.in`,
                username: p.username,
                password_hash: passwordHash,
                role: p.role,
                status: p.status ?? UserStatus.ACTIVE,
                is_email_verified: true,
                is_phone_verified: p.idx <= 10,
                profile: {
                    full_name: p.fullName,
                    avatar_url: av,
                    bio: p.bio,
                    interests: p.interests,
                    social_links: {
                        instagram: p.instagram ?? null,
                        linkedin: p.linkedin ?? null,
                        steam_id: p.steamId ?? null,
                        strava_id: null,
                    },
                },
                player_card: { card_tier: p.cardTier, stats: {} },
                points_balance: p.points,
                settings: {
                    notifications: { email: true, whatsapp: false },
                    privacy: { is_profile_public: p.idx !== 22 },
                    theme: 'dark',
                },
                last_login_at: hours(-p.idx),
                last_active_at: hours(-Math.max(1, Math.floor(p.idx / 2))),
            });
        })
    );

    const byIdx = (i: number) => users[i - 1];
    const snap = (i: number) => ({
        user_id: byIdx(i)._id,
        display_name: byIdx(i).profile.full_name,
        avatar_url: byIdx(i).profile.avatar_url ?? null,
        deleted: false,
    });
    const sideOf = (seed: number, userIdx: number) => ({
        seed,
        id: byIdx(userIdx)._id,
        display_name: byIdx(userIdx).profile.full_name,
    });

    const founder = byIdx(1);
    const coordSports = byIdx(2);
    const coordEsports = byIdx(3);
    const coordLeagues = byIdx(4);
    const core1 = byIdx(5);

    // Pre-allocated IDs for cross-references
    const evValorantId = stgId('0010', 1);
    const evFutsalId = stgId('0010', 2);
    const evBadmintonId = stgId('0010', 3);
    const evRunId = stgId('0010', 4);
    const evCs2Id = stgId('0010', 5);
    const evStreetballId = stgId('0010', 6);
    const evChessId = stgId('0010', 7);
    const evMixerId = stgId('0010', 8);
    const evCancelledId = stgId('0010', 9);
    const evDraftId = stgId('0010', 10);

    const chIds = [1, 2, 3, 4, 5, 6].map((n) => stgId('0050', n));

    // 2. Point Rules & Append-Only Point Ledger (backs Global Leaderboard across ALL domains!)
    const defaultRules = [
        { _id: 'event.participation', label: 'Event Participation', source: 'event' as const, default_amount: 50, overridable_by: 'event' as const },
        { _id: 'event.podium.1', label: '1st Place Podium', source: 'event' as const, default_amount: 300, overridable_by: 'event' as const },
        { _id: 'event.podium.2', label: '2nd Place Podium', source: 'event' as const, default_amount: 200, overridable_by: 'event' as const },
        { _id: 'event.podium.3', label: '3rd Place Podium', source: 'event' as const, default_amount: 150, overridable_by: 'event' as const },
        { _id: 'challenge.approved', label: 'Challenge Completed', source: 'challenge' as const, default_amount: 120, overridable_by: 'challenge' as const },
        { _id: 'leaderboard.investment', label: 'Leaderboard Point Investment', source: 'leaderboard' as const, default_amount: -50, overridable_by: null },
        { _id: 'admin.bonus', label: 'Community Contribution Bonus', source: 'admin' as const, default_amount: 100, overridable_by: null },
    ];
    for (const r of defaultRules) {
        await PointRule.updateOne(
            { _id: r._id },
            { $setOnInsert: { ...r, enabled: true, expires_after_days: null, updated_by: founder._id } },
            { upsert: true }
        );
    }

    const domainEventRefs = [evValorantId, evBadmintonId, evRunId, evCs2Id, evStreetballId, evChessId];
    for (const p of PERSONAS) {
        const uid = stgId('0001', p.idx);
        const evPts = Math.floor(p.points * 0.65);
        const chPts = p.points - evPts + (p.idx <= 4 ? 50 : 0);
        await PointTransaction.create({
            _id: stgId('0002', p.idx * 3 - 2),
            user_id: uid,
            amount: evPts,
            type: 'earn',
            source: 'event',
            reason: p.idx <= 6 ? 'event.podium.1' : 'event.participation',
            reference: { type: 'event', id: domainEventRefs[p.idx % domainEventRefs.length] },
            idempotency_key: `staging:seed:pts:${uid}:ev`,
            balance_after: evPts,
            actor: { type: 'system', user_id: null },
            note: 'Campus tournament performance credit',
        });
        await PointTransaction.create({
            _id: stgId('0002', p.idx * 3 - 1),
            user_id: uid,
            amount: chPts,
            type: 'earn',
            source: 'challenge',
            reason: 'challenge.approved',
            reference: { type: 'challenge', id: chIds[p.idx % chIds.length] },
            idempotency_key: `staging:seed:pts:${uid}:ch`,
            balance_after: evPts + chPts,
            actor: { type: 'admin', user_id: founder._id },
            note: 'Challenge & seasonal activity reward',
        });
        if (p.idx <= 4) {
            await PointTransaction.create({
                _id: stgId('0002', p.idx * 3),
                user_id: uid,
                amount: -50,
                type: 'spend',
                source: 'leaderboard',
                reason: 'leaderboard.investment',
                reference: { type: 'event', id: evValorantId },
                idempotency_key: `staging:seed:pts:${uid}:inv`,
                balance_after: p.points,
                actor: { type: 'user', user_id: uid },
                note: 'Invested 50 pts on BGEC Valorant leaderboard',
            });
        }
    }

    // Helper for published event registration forms
    const makeForm = async (
        idx: number,
        eventId: string,
        title: string,
        fields: { key: string; label: string; type: 'short_text' | 'select'; required: boolean; options?: { value: string; label: string }[] }[]
    ) => {
        const formId = stgId('0011', idx);
        const mapped = fields.map((f, order) => ({
            key: f.key, label: f.label, help_text: null, type: f.type, required: f.required,
            placeholder: null, options: f.options ?? null,
            validation: { min: null, max: null, pattern: null, accept: null, max_size_bytes: null },
            visible_if: null, admin_only: false, order,
        }));
        await FormDefinition.create({
            _id: formId, owner: { type: 'event', id: eventId }, title,
            description: 'Staging event registration form', version: 1, status: 'published',
            fields: mapped, settings: { allow_edit_until: 'closes_at', confirmation_message: 'You are registered!' },
            created_by: founder._id, published_at: days(-15),
        });
        await FormDefinitionVersion.create({
            _id: stgId('0012', idx), form_id: formId, version: 1, fields: mapped, published_at: days(-15),
        });
        return formId;
    };

    const formValId = await makeForm(1, evValorantId, 'BGEC Valorant 1v1 Registration', [
        { key: 'riot_id', label: 'Riot ID (Name#TAG)', type: 'short_text', required: true },
        { key: 'peak_rank', label: 'Peak Rank', type: 'select', required: true, options: [
            { value: 'gold', label: 'Gold / Platinum' }, { value: 'diamond', label: 'Diamond / Ascendant' }, { value: 'immortal', label: 'Immortal+' },
        ] },
    ]);
    const formFutsalId = await makeForm(2, evFutsalId, 'Spree Futsal Auction Pool', [
        { key: 'position', label: 'Preferred Position', type: 'select', required: true, options: [
            { value: 'forward', label: 'Forward' }, { value: 'midfield', label: 'Midfield' }, { value: 'defender', label: 'Defender' }, { value: 'gk', label: 'Goalkeeper' },
        ] },
        { key: 'hostel', label: 'Hostel', type: 'short_text', required: true },
    ]);
    const formBadmintonId = await makeForm(3, evBadmintonId, 'BGSC Badminton Singles League', [
        { key: 'handedness', label: 'Playing Hand', type: 'select', required: true, options: [{ value: 'right', label: 'Right' }, { value: 'left', label: 'Left' }] },
    ]);
    const formRunId = await makeForm(4, evRunId, 'Goa Dawn 5K FitSoc Run Entry', [
        { key: 'tshirt_size', label: 'T-Shirt Size', type: 'select', required: true, options: [{ value: 's', label: 'S' }, { value: 'm', label: 'M' }, { value: 'l', label: 'L' }, { value: 'xl', label: 'XL' }] },
    ]);
    const formCs2Id = await makeForm(5, evCs2Id, 'BGEC CS2 Wingman Cup Registration', [
        { key: 'steam_profile', label: 'Steam ID', type: 'short_text', required: true },
    ]);
    const formStreetballId = await makeForm(6, evStreetballId, 'Spree 3v3 Streetball Registration', [
        { key: 'jersey_no', label: 'Preferred Jersey #', type: 'short_text', required: true },
    ]);
    const formChessId = await makeForm(7, evChessId, 'B-Dome Chess Blitz Survival', [
        { key: 'lichess_handle', label: 'Lichess / Chess.com Handle', type: 'short_text', required: true },
    ]);
    const formCancelledId = await makeForm(8, evCancelledId, 'Monsoon Midnight Marathon', [
        { key: 'tshirt_size', label: 'T-Shirt Size', type: 'short_text', required: false },
    ]);

    // =========================================================================
    // EVENT 1: Ongoing BGEC Valorant Showdown (16-player Single-Elim Bracket!)
    // =========================================================================
    const valRegIds: string[] = [];
    for (let i = 1; i <= 16; i++) {
        const regId = stgId('0020', i);
        valRegIds.push(regId);
        await FormSubmission.create({
            _id: regId, form_id: formValId, form_version: 1, owner: { type: 'event', id: evValorantId },
            user: snap(i), answers: { riot_id: `${byIdx(i).username}#BGEC`, peak_rank: i <= 4 ? 'immortal' : i <= 10 ? 'diamond' : 'gold' },
            files: [],
            context: { event: { role: 'solo', team_id: null, team_visibility: 'open', base_price: null, captain_application: { status: 'none', reviewed_by: null, reviewed_at: null, note: null }, attended: true } },
            status: 'confirmed', status_history: [{ from: 'draft', to: 'confirmed', by: byIdx(i)._id, at: days(-6) }],
            submitted_at: days(-6), confirmed_at: days(-6),
        });
    }

    await Event.create({
        _id: evValorantId, slug: 'bgec-valorant-campus-showdown',
        title: 'BGEC Valorant Campus Showdown',
        description: 'Flagship 16-player 1v1 aim-duel LAN championship on Ascent & Haven. Round of 16 and Quarterfinals are wrapped — Semifinals tip off tonight in LTC-102!',
        cover_media_url: mediaFiles[0].url, category: 'bgec', type: 'LE', domain: 'esports',
        tags: ['valorant', 'esports', 'bgec', 'lan'], status: 'ongoing', visibility: 'public',
        start_at: hours(-8), end_at: hours(18), venue: 'LTC-102 Gaming Arena, BITS Goa',
        registration: { opens_at: days(-14), closes_at: hours(-10), roster_finalizes_at: null, form_id: formValId, max_participants: 16, waitlist_enabled: true, requires_approval: false },
        teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
        rules_summary: 'First to 13 rounds on custom Skirmish lobby. Standard tournament mode, max 2-min tactical pause.',
        awards: [
            { place: 1, title: 'Campus Aim King', description: '300 BGSC Points + Hall of Fame Induction' },
            { place: 2, title: 'Runner-Up', description: '200 BGSC Points' },
            { place: 3, title: 'Semifinalist', description: '150 BGSC Points' },
        ],
        contacts: [{ user_id: coordEsports._id, display_name: coordEsports.profile.full_name, role_label: 'Esports Coordinator', contact: 'esports@bgec.in' }],
        created_by: founder._id, core_admins: [founder._id, coordEsports._id, core1._id],
        points_pool: { participation: 50, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: true, investment_cap: 200 },
        scoring: { parameters: [{ key: 'rounds_won', label: 'Rounds Won', kind: 'int', weight: 10 }, { key: 'headshot_pct', label: 'Headshot %', kind: 'float', weight: 2 }], normalization: { lower: 0, upper: 1000 } },
        leaderboard: { format: 'single_elim', elim_after_n: null, min_participants: 2 },
        auction: null, counts: { registrations_confirmed: valRegIds.length }, seat_holders: valRegIds, started_at: hours(-8),
    });

    // 16-player Single Elimination Bracket (15 matches: 8 R16 done, 4 QF done, 2 SF scheduled, 1 Final waiting)
    const brValId = stgId('0030', 1);
    const valR2 = [9, 10, 11, 12].map((n) => stgId('0031', n));
    const valR3 = [13, 14].map((n) => stgId('0031', n));
    const valFinal = stgId('0031', 15);
    await Bracket.create({
        _id: brValId, event_id: evValorantId, format: 'single_elim', participant_type: 'user', seeding: 'registration',
        participants: Array.from({ length: 16 }, (_, k) => ({
            seed: k + 1, id: byIdx(k + 1)._id, display_name: byIdx(k + 1).profile.full_name, avatar_url: byIdx(k + 1).profile.avatar_url ?? null,
        })),
        rounds: 4, status: 'active', generated_by: coordEsports._id,
    });
    await Match.insertMany([
        // Round 1 (R16 - completed)
        { _id: stgId('0031', 1), event_id: evValorantId, bracket_id: brValId, round: 1, slot: 0, a: sideOf(1, 1), b: sideOf(16, 16), score_a: 13, score_b: 5, winner: 'a', status: 'completed', venue: 'Station A', advances_to: { match_id: valR2[0], slot: 'a' }, reported_by: coordEsports._id },
        { _id: stgId('0031', 2), event_id: evValorantId, bracket_id: brValId, round: 1, slot: 1, a: sideOf(8, 8), b: sideOf(9, 9), score_a: 13, score_b: 10, winner: 'a', status: 'completed', venue: 'Station B', advances_to: { match_id: valR2[0], slot: 'b' }, reported_by: coordEsports._id },
        { _id: stgId('0031', 3), event_id: evValorantId, bracket_id: brValId, round: 1, slot: 2, a: sideOf(4, 4), b: sideOf(13, 13), score_a: 13, score_b: 9, winner: 'a', status: 'completed', venue: 'Station C', advances_to: { match_id: valR2[1], slot: 'a' }, reported_by: coordEsports._id },
        { _id: stgId('0031', 4), event_id: evValorantId, bracket_id: brValId, round: 1, slot: 3, a: sideOf(5, 5), b: sideOf(12, 12), score_a: 11, score_b: 13, winner: 'b', status: 'completed', venue: 'Station D', advances_to: { match_id: valR2[1], slot: 'b' }, reported_by: coordEsports._id },
        { _id: stgId('0031', 5), event_id: evValorantId, bracket_id: brValId, round: 1, slot: 4, a: sideOf(2, 2), b: sideOf(15, 15), score_a: 13, score_b: 6, winner: 'a', status: 'completed', venue: 'Station A', advances_to: { match_id: valR2[2], slot: 'a' }, reported_by: coordEsports._id },
        { _id: stgId('0031', 6), event_id: evValorantId, bracket_id: brValId, round: 1, slot: 5, a: sideOf(7, 7), b: sideOf(10, 10), score_a: 13, score_b: 11, winner: 'a', status: 'completed', venue: 'Station B', advances_to: { match_id: valR2[2], slot: 'b' }, reported_by: coordEsports._id },
        { _id: stgId('0031', 7), event_id: evValorantId, bracket_id: brValId, round: 1, slot: 6, a: sideOf(3, 3), b: sideOf(14, 14), score_a: 13, score_b: 4, winner: 'a', status: 'completed', venue: 'Station C', advances_to: { match_id: valR2[3], slot: 'a' }, reported_by: coordEsports._id },
        { _id: stgId('0031', 8), event_id: evValorantId, bracket_id: brValId, round: 1, slot: 7, a: sideOf(6, 6), b: sideOf(11, 11), score_a: 13, score_b: 8, winner: 'a', status: 'completed', venue: 'Station D', advances_to: { match_id: valR2[3], slot: 'b' }, reported_by: coordEsports._id },
        // Round 2 (Quarterfinals - completed)
        { _id: valR2[0], event_id: evValorantId, bracket_id: brValId, round: 2, slot: 0, a: sideOf(1, 1), b: sideOf(8, 8), score_a: 13, score_b: 9, winner: 'a', status: 'completed', venue: 'Main Stage A', advances_to: { match_id: valR3[0], slot: 'a' }, reported_by: coordEsports._id },
        { _id: valR2[1], event_id: evValorantId, bracket_id: brValId, round: 2, slot: 1, a: sideOf(4, 4), b: sideOf(12, 12), score_a: 10, score_b: 13, winner: 'b', status: 'completed', venue: 'Main Stage B', advances_to: { match_id: valR3[0], slot: 'b' }, reported_by: coordEsports._id },
        { _id: valR2[2], event_id: evValorantId, bracket_id: brValId, round: 2, slot: 2, a: sideOf(2, 2), b: sideOf(7, 7), score_a: 13, score_b: 8, winner: 'a', status: 'completed', venue: 'Main Stage A', advances_to: { match_id: valR3[1], slot: 'a' }, reported_by: coordEsports._id },
        { _id: valR2[3], event_id: evValorantId, bracket_id: brValId, round: 2, slot: 3, a: sideOf(3, 3), b: sideOf(6, 6), score_a: 13, score_b: 11, winner: 'a', status: 'completed', venue: 'Main Stage B', advances_to: { match_id: valR3[1], slot: 'b' }, reported_by: coordEsports._id },
        // Round 3 (Semifinals - scheduled tonight!)
        { _id: valR3[0], event_id: evValorantId, bracket_id: brValId, round: 3, slot: 0, a: sideOf(1, 1), b: sideOf(12, 12), score_a: null, score_b: null, winner: null, status: 'scheduled', scheduled_at: hours(2), venue: 'Main Stage A', advances_to: { match_id: valFinal, slot: 'a' }, reported_by: null },
        { _id: valR3[1], event_id: evValorantId, bracket_id: brValId, round: 3, slot: 1, a: sideOf(2, 2), b: sideOf(3, 3), score_a: null, score_b: null, winner: null, status: 'scheduled', scheduled_at: hours(3), venue: 'Main Stage B', advances_to: { match_id: valFinal, slot: 'b' }, reported_by: null },
        // Round 4 (Grand Final)
        { _id: valFinal, event_id: evValorantId, bracket_id: brValId, round: 4, slot: 0, a: null, b: null, score_a: null, score_b: null, winner: null, status: 'scheduled', scheduled_at: hours(5), venue: 'Main Stage A', advances_to: null, reported_by: null },
    ]);

    const valSemifinalists = new Set([1, 2, 3, 12]);
    const valQflosers = new Set([4, 6, 7, 8]);
    const valOrdered = [1, 3, 2, 12, 6, 4, 8, 7, 5, 10, 9, 13, 11, 15, 16, 14];
    for (let r = 0; r < valOrdered.length; r++) {
        const idx = valOrdered[r];
        const isSf = valSemifinalists.has(idx);
        const isQf = valQflosers.has(idx);
        const rw = isSf ? 26 - r : isQf ? 20 - (r % 4) : 11 - (r % 6);
        const hs = Number((38 - r * 1.1).toFixed(1));
        const norm = Math.max(120, 1000 - r * 55);
        const inv = idx <= 4 ? 50 : 0;
        await LeaderboardEntry.create({
            _id: stgId('0032', idx), event_id: evValorantId,
            participant: { type: 'user', id: byIdx(idx)._id, display_name: byIdx(idx).profile.full_name, avatar_url: byIdx(idx).profile.avatar_url ?? null },
            registration_id: valRegIds[idx - 1],
            raw: { rounds_won: rw, headshot_pct: hs }, raw_score: rw * 10 + hs * 2,
            normalized_score: norm, invested_points: inv, final_score: norm + inv,
            stats: { played: isSf || isQf ? 2 : 1, won: isSf ? 2 : isQf ? 1 : 0, lost: isSf ? 0 : 1, drawn: 0, round_reached: isSf ? 3 : isQf ? 2 : 1, fails: null, eliminated: !isSf },
            rank: r + 1, previous_rank: Math.min(16, Math.max(1, r + (r % 2 === 0 ? 2 : 0))),
            last_scored_at: hours(-1), scored_by: coordEsports._id,
        });
    }
    await LeaderboardSnapshot.create({
        _id: stgId('0033', 1), event_id: evValorantId, taken_at: hours(-1), reason: 'score_update', frozen: false,
        ranks: valOrdered.map((idx, r) => ({ participant_id: byIdx(idx)._id, rank: r + 1, final_score: Math.max(120, 1000 - r * 55) + (idx <= 4 ? 50 : 0) })),
    });

    // =========================================================================
    // EVENT 2: Spree Futsal Auction League (ALL — Live Auction: 4 Teams, 12 Lots)
    // =========================================================================
    const futsalTeams = [
        { idx: 1, name: 'B-Dome Blitzers', capIdx: 1, code: 'STGBLT01', spent: 540, bought: [5, 9] },
        { idx: 2, name: 'Zuari Strikers', capIdx: 2, code: 'STGZUA02', spent: 470, bought: [6, 10] },
        { idx: 3, name: 'SAC Midnight FC', capIdx: 3, code: 'STGSAC03', spent: 260, bought: [7] },
        { idx: 4, name: 'Vasco Vipers', capIdx: 4, code: 'STGVAS04', spent: 0, bought: [] },
    ];
    const futsalRegIds: string[] = [];
    for (let i = 1; i <= 16; i++) {
        const regId = stgId('0021', i);
        futsalRegIds.push(regId);
        const isCap = i <= 4;
        const ownerTeam = futsalTeams.find((t) => t.capIdx === i || t.bought.includes(i));
        await FormSubmission.create({
            _id: regId, form_id: formFutsalId, form_version: 1, owner: { type: 'event', id: evFutsalId },
            user: snap(i), answers: { position: ['forward', 'midfield', 'defender', 'gk'][i % 4], hostel: `DH-${(i % 6) + 1}` },
            files: [],
            context: {
                event: {
                    role: isCap ? 'captain' : 'member',
                    team_id: ownerTeam ? stgId('0040', ownerTeam.idx) : null,
                    team_visibility: 'open',
                    base_price: isCap ? null : 100 + (i % 3) * 50,
                    captain_application: isCap
                        ? { status: 'approved', reviewed_by: founder._id, reviewed_at: days(-3), note: 'Approved franchise captain' }
                        : { status: 'none', reviewed_by: null, reviewed_at: null, note: null },
                    attended: null,
                },
            },
            status: 'confirmed', status_history: [{ from: 'draft', to: 'confirmed', by: byIdx(i)._id, at: days(-4) }],
            submitted_at: days(-4), confirmed_at: days(-4),
        });
    }

    await Event.create({
        _id: evFutsalId, slug: 'spree-futsal-auction-league',
        title: 'Spree Futsal Auction League',
        description: '4 franchise captains, 1,000-point purses, live bidding war! Watch players go under the hammer tonight before kickoff on SAC Floodlight Turf.',
        cover_media_url: mediaFiles[2].url, category: 'leagues', type: 'ALL', domain: 'sports',
        tags: ['futsal', 'auction', 'spree', 'football'], status: 'upcoming', visibility: 'public',
        start_at: days(3), end_at: days(6), venue: 'SAC Floodlight Futsal Court',
        registration: { opens_at: days(-10), closes_at: days(1), roster_finalizes_at: days(2), form_id: formFutsalId, max_participants: 40, waitlist_enabled: true, requires_approval: false },
        teaming: { is_teamed: true, team_size_min: 3, team_size_max: 7, max_teams: 4, captain_application_required: true },
        rules_summary: '5-a-side rolling subs, 20-minute halves. Every franchise must draft at least 1 goalkeeper.',
        awards: [
            { place: 1, title: 'League Champions', description: 'Trophy + 300 BGSC Points each' },
            { place: 2, title: 'Finalists', description: '200 BGSC Points each' },
            { place: 3, title: 'Golden Boot', description: '150 BGSC Points' },
        ],
        contacts: [{ user_id: coordSports._id, display_name: coordSports.profile.full_name, role_label: 'Sports Coordinator', contact: 'sports@bgec.in' }],
        created_by: founder._id, core_admins: [founder._id, coordSports._id, coordLeagues._id],
        points_pool: { participation: 60, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
        scoring: { parameters: [{ key: 'goals', label: 'Goals Scored', kind: 'int', weight: 5 }, { key: 'wins', label: 'Matches Won', kind: 'int', weight: 15 }], normalization: { lower: 0, upper: 1000 } },
        leaderboard: { format: 'round_robin', elim_after_n: null, min_participants: 2 },
        auction: { k_multiplier: 1.2, min_bid_increment: 20, bid_timer_seconds: 15, oc_override_quota: 0.4, oc_captain_override_quota: 0.4, status: 'live', captain_user_ids: futsalTeams.map((t) => byIdx(t.capIdx)._id), purse_per_team: 1000 },
        counts: { registrations_confirmed: futsalRegIds.length }, seat_holders: futsalRegIds,
    });

    for (const t of futsalTeams) {
        const cap = byIdx(t.capIdx);
        await Team.create({
            _id: stgId('0040', t.idx), owner: { type: 'event', id: evFutsalId },
            name: t.name, name_lower: t.name.toLowerCase(), captain_user_id: cap._id,
            members: [
                { user_id: cap._id, display_name: cap.profile.full_name, avatar_url: cap.profile.avatar_url ?? null, registration_id: futsalRegIds[t.capIdx - 1], joined_at: days(-3), acquired_via: 'created' },
                ...t.bought.map((mIdx) => ({
                    user_id: byIdx(mIdx)._id, display_name: byIdx(mIdx).profile.full_name, avatar_url: byIdx(mIdx).profile.avatar_url ?? null,
                    registration_id: futsalRegIds[mIdx - 1], joined_at: hours(-1), acquired_via: 'auction' as const,
                })),
            ],
            join_policy: 'closed', invite_code: t.code, size_min: 3, size_max: 7, status: 'forming',
            auction: { purse_total: 1000, purse_spent: t.spent, version: 2, applied_ops: [] },
        });
    }

    // 12 Auction Lots: 5 sold, 1 unsold, 1 LIVE on_block, 5 queued
    await AuctionLot.insertMany([
        { _id: stgId('0041', 1), event_id: evFutsalId, player: snap(5), registration_id: futsalRegIds[4], base_price: 150, order: 0, status: 'sold', current_bid: 320, current_bidder: { user_id: byIdx(1)._id, team_id: stgId('0040', 1) }, sold_to_team_id: stgId('0040', 1), sold_amount: 320, closed_at: hours(-2), version: 3, bids: [{ bid_id: stgId('0042', 1), bidder_user_id: byIdx(2)._id, team_id: stgId('0040', 2), amount: 240, placed_at: hours(-2) }, { bid_id: stgId('0042', 2), bidder_user_id: byIdx(1)._id, team_id: stgId('0040', 1), amount: 320, placed_at: hours(-2) }] },
        { _id: stgId('0041', 2), event_id: evFutsalId, player: snap(6), registration_id: futsalRegIds[5], base_price: 150, order: 1, status: 'sold', current_bid: 280, current_bidder: { user_id: byIdx(2)._id, team_id: stgId('0040', 2) }, sold_to_team_id: stgId('0040', 2), sold_amount: 280, closed_at: hours(-2), version: 2, bids: [{ bid_id: stgId('0042', 3), bidder_user_id: byIdx(2)._id, team_id: stgId('0040', 2), amount: 280, placed_at: hours(-2) }] },
        { _id: stgId('0041', 3), event_id: evFutsalId, player: snap(7), registration_id: futsalRegIds[6], base_price: 150, order: 2, status: 'sold', current_bid: 260, current_bidder: { user_id: byIdx(3)._id, team_id: stgId('0040', 3) }, sold_to_team_id: stgId('0040', 3), sold_amount: 260, closed_at: hours(-1), version: 2, bids: [{ bid_id: stgId('0042', 4), bidder_user_id: byIdx(3)._id, team_id: stgId('0040', 3), amount: 260, placed_at: hours(-1) }] },
        { _id: stgId('0041', 4), event_id: evFutsalId, player: snap(8), registration_id: futsalRegIds[7], base_price: 200, order: 3, status: 'unsold', current_bid: null, current_bidder: null, sold_to_team_id: null, sold_amount: null, closed_at: hours(-1), version: 1, bids: [] },
        { _id: stgId('0041', 5), event_id: evFutsalId, player: snap(9), registration_id: futsalRegIds[8], base_price: 100, order: 4, status: 'sold', current_bid: 220, current_bidder: { user_id: byIdx(1)._id, team_id: stgId('0040', 1) }, sold_to_team_id: stgId('0040', 1), sold_amount: 220, closed_at: hours(-1), version: 2, bids: [{ bid_id: stgId('0042', 5), bidder_user_id: byIdx(1)._id, team_id: stgId('0040', 1), amount: 220, placed_at: hours(-1) }] },
        { _id: stgId('0041', 6), event_id: evFutsalId, player: snap(10), registration_id: futsalRegIds[9], base_price: 100, order: 5, status: 'sold', current_bid: 190, current_bidder: { user_id: byIdx(2)._id, team_id: stgId('0040', 2) }, sold_to_team_id: stgId('0040', 2), sold_amount: 190, closed_at: hours(-1), version: 1, bids: [{ bid_id: stgId('0042', 6), bidder_user_id: byIdx(2)._id, team_id: stgId('0040', 2), amount: 190, placed_at: hours(-1) }] },
        { _id: stgId('0041', 7), event_id: evFutsalId, player: snap(11), registration_id: futsalRegIds[10], base_price: 150, order: 6, status: 'on_block', current_bid: 240, current_bidder: { user_id: byIdx(4)._id, team_id: stgId('0040', 4) }, timer_ends_at: hours(12), version: 3, bids: [{ bid_id: stgId('0042', 7), bidder_user_id: byIdx(3)._id, team_id: stgId('0040', 3), amount: 180, placed_at: now }, { bid_id: stgId('0042', 8), bidder_user_id: byIdx(4)._id, team_id: stgId('0040', 4), amount: 240, placed_at: now }] },
        ...[12, 13, 14, 15, 16].map((pIdx, k) => ({
            _id: stgId('0041', 8 + k), event_id: evFutsalId, player: snap(pIdx), registration_id: futsalRegIds[pIdx - 1],
            base_price: 100 + (k % 3) * 50, order: 7 + k, status: 'queued' as const, version: 0, bids: [],
        })),
    ]);

    // =========================================================================
    // EVENT 3: Ongoing Badminton Round-Robin League (6 players, 15 fixtures!)
    // =========================================================================
    const badPlayers = [2, 8, 14, 18, 22, 6];
    const badRegIds: string[] = [];
    for (let k = 0; k < badPlayers.length; k++) {
        const uIdx = badPlayers[k];
        const regId = stgId('0022', k + 1);
        badRegIds.push(regId);
        await FormSubmission.create({
            _id: regId, form_id: formBadmintonId, form_version: 1, owner: { type: 'event', id: evBadmintonId },
            user: snap(uIdx), answers: { handedness: k === 2 ? 'left' : 'right' }, files: [],
            context: { event: { role: 'solo', team_id: null, team_visibility: 'open', base_price: null, captain_application: { status: 'none', reviewed_by: null, reviewed_at: null, note: null }, attended: true } },
            status: 'confirmed', status_history: [{ from: 'draft', to: 'confirmed', by: byIdx(uIdx)._id, at: days(-7) }],
            submitted_at: days(-7), confirmed_at: days(-7),
        });
    }

    await Event.create({
        _id: evBadmintonId, slug: 'bgsc-badminton-round-robin-league',
        title: 'BGSC Badminton Singles Round-Robin',
        description: 'Every player faces every other player in best-of-3 sets to 21 inside SAC Indoor Courts. 10 fixtures completed, final round this evening!',
        cover_media_url: mediaFiles[5].url, category: 'leagues', type: 'LE', domain: 'sports',
        tags: ['badminton', 'round-robin', 'sac', 'sports'], status: 'ongoing', visibility: 'public',
        start_at: days(-2), end_at: days(2), venue: 'SAC Indoor Badminton Courts 1-3',
        registration: { opens_at: days(-12), closes_at: days(-3), roster_finalizes_at: null, form_id: formBadmintonId, max_participants: 8, waitlist_enabled: false, requires_approval: false },
        teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
        rules_summary: 'BWF 21-point rally scoring. 3 pts per match win, tiebreak by point differential.',
        awards: [{ place: 1, title: 'Court Champion', description: '250 BGSC Points' }, { place: 2, title: 'Runner-Up', description: '175 BGSC Points' }, { place: 3, title: '3rd Place', description: '125 BGSC Points' }],
        contacts: [{ user_id: coordSports._id, display_name: coordSports.profile.full_name, role_label: 'Badminton Lead', contact: 'sports@bgec.in' }],
        created_by: coordSports._id, core_admins: [coordSports._id, founder._id],
        points_pool: { participation: 40, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
        scoring: { parameters: [{ key: 'wins', label: 'Matches Won', kind: 'int', weight: 10 }, { key: 'sets_won', label: 'Sets Won', kind: 'int', weight: 2 }], normalization: { lower: 0, upper: 1000 } },
        leaderboard: { format: 'round_robin', elim_after_n: null, min_participants: 2 },
        auction: null, counts: { registrations_confirmed: badRegIds.length }, seat_holders: badRegIds, started_at: days(-2),
    });

    const brBadId = stgId('0030', 2);
    await Bracket.create({
        _id: brBadId, event_id: evBadmintonId, format: 'round_robin', participant_type: 'user', seeding: 'registration',
        participants: badPlayers.map((uIdx, k) => ({ seed: k + 1, id: byIdx(uIdx)._id, display_name: byIdx(uIdx).profile.full_name, avatar_url: byIdx(uIdx).profile.avatar_url ?? null })),
        rounds: 5, status: 'active', generated_by: coordSports._id,
    });
    // 5 rounds × 3 matches = 15 fixtures (Rounds 1-3 + 1 of R4 completed = 10 done, 5 scheduled)
    const rrPairs: [number, number, number, number, number, number | null, number | null][] = [
        // [round, slot, seedA, seedB, matchNum, scoreA, scoreB]
        [1, 0, 1, 6, 1, 21, 14], [1, 1, 2, 5, 2, 21, 17], [1, 2, 3, 4, 3, 19, 21],
        [2, 0, 1, 5, 4, 21, 12], [2, 1, 6, 4, 5, 16, 21], [2, 2, 2, 3, 6, 21, 18],
        [3, 0, 1, 4, 7, 21, 19], [3, 1, 5, 3, 8, 15, 21], [3, 2, 6, 2, 9, 14, 21],
        [4, 0, 1, 3, 10, 21, 16], [4, 1, 4, 2, 11, null, null], [4, 2, 5, 6, 12, null, null],
        [5, 0, 1, 2, 13, null, null], [5, 1, 3, 6, 14, null, null], [5, 2, 4, 5, 15, null, null],
    ];
    await Match.insertMany(rrPairs.map(([round, slot, sa, sb, mNum, scA, scB]) => ({
        _id: stgId('0034', mNum), event_id: evBadmintonId, bracket_id: brBadId, round, slot,
        a: sideOf(sa, badPlayers[sa - 1]), b: sideOf(sb, badPlayers[sb - 1]),
        score_a: scA, score_b: scB,
        winner: scA === null ? null : scA > scB! ? 'a' : 'b',
        status: scA === null ? 'scheduled' : 'completed',
        scheduled_at: scA === null ? hours(round) : hours(-round * 4),
        venue: `Court ${(slot % 3) + 1}`, advances_to: null,
        reported_by: scA === null ? null : coordSports._id,
    })));

    const badStats = [
        { k: 0, w: 4, l: 0, sets: 8, norm: 1000 },
        { k: 1, w: 3, l: 0, sets: 6, norm: 810 },
        { k: 3, w: 2, l: 1, sets: 5, norm: 620 },
        { k: 2, w: 1, l: 3, sets: 3, norm: 410 },
        { k: 4, w: 0, l: 3, sets: 1, norm: 190 },
        { k: 5, w: 0, l: 3, sets: 1, norm: 160 },
    ];
    for (let r = 0; r < badStats.length; r++) {
        const bs = badStats[r];
        const uIdx = badPlayers[bs.k];
        await LeaderboardEntry.create({
            _id: stgId('0035', r + 1), event_id: evBadmintonId,
            participant: { type: 'user', id: byIdx(uIdx)._id, display_name: byIdx(uIdx).profile.full_name, avatar_url: byIdx(uIdx).profile.avatar_url ?? null },
            registration_id: badRegIds[bs.k],
            raw: { wins: bs.w, sets_won: bs.sets }, raw_score: bs.w * 10 + bs.sets * 2,
            normalized_score: bs.norm, invested_points: 0, final_score: bs.norm,
            stats: { played: bs.w + bs.l, won: bs.w, lost: bs.l, drawn: 0, round_reached: null, fails: null, eliminated: false },
            rank: r + 1, previous_rank: r + 1, last_scored_at: hours(-2), scored_by: coordSports._id,
        });
    }

    // =========================================================================
    // EVENT 4: Upcoming FitSoc 5K Run (Open for registration + waitlist test!)
    // =========================================================================
    const runConfirmedIds: string[] = [];
    for (let i = 1; i <= 12; i++) {
        const uIdx = i + 8; // users 9..20
        const regId = stgId('0023', i);
        const isWaitlist = i > 10;
        if (!isWaitlist) runConfirmedIds.push(regId);
        await FormSubmission.create({
            _id: regId, form_id: formRunId, form_version: 1, owner: { type: 'event', id: evRunId },
            user: snap(uIdx), answers: { tshirt_size: ['s', 'm', 'l', 'xl'][i % 4] }, files: [],
            context: { event: { role: 'solo', team_id: null, team_visibility: 'open', base_price: null, captain_application: { status: 'none', reviewed_by: null, reviewed_at: null, note: null }, attended: null } },
            status: isWaitlist ? 'waitlisted' : 'confirmed',
            waitlist_position: isWaitlist ? i - 10 : null,
            status_history: [{ from: 'draft', to: isWaitlist ? 'waitlisted' : 'confirmed', by: byIdx(uIdx)._id, at: days(-2) }],
            submitted_at: days(-2), confirmed_at: isWaitlist ? null : days(-2),
        });
    }

    await Event.create({
        _id: evRunId, slug: 'goa-dawn-5k-fitsoc-run',
        title: 'Goa Dawn 5K FitSoc Run',
        description: 'Early morning 5K around the B-Dome, Academic Block & Hostel Loop. Pacers for 22m, 26m, and 30m groups plus cold electrolyte counter at the finish line.',
        cover_media_url: mediaFiles[3].url, category: 'fitsoc', type: 'LE', domain: 'fitness',
        tags: ['running', 'fitsoc', '5k', 'campus'], status: 'upcoming', visibility: 'public',
        start_at: days(5), end_at: days(5.2), venue: 'B-Dome Main Gate, BITS Goa',
        registration: { opens_at: days(-4), closes_at: days(4), roster_finalizes_at: null, form_id: formRunId, max_participants: 150, waitlist_enabled: true, requires_approval: false },
        teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
        rules_summary: 'Bib pickup starts at 5:45 AM. Flag-off strictly at 6:15 AM.',
        awards: [{ place: 1, title: 'Fastest Finisher', description: '250 BGSC Points + FitSoc Medal' }, { place: 2, title: 'Runner-Up', description: '175 BGSC Points' }, { place: 3, title: '3rd Place', description: '125 BGSC Points' }],
        contacts: [{ user_id: coordSports._id, display_name: coordSports.profile.full_name, role_label: 'FitSoc Lead', contact: 'fitsoc@bgec.in' }],
        created_by: coordSports._id, core_admins: [coordSports._id, founder._id],
        points_pool: { participation: 40, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
        scoring: { parameters: [{ key: 'finish_seconds', label: 'Finish Time (sec)', kind: 'int', weight: -1 }], normalization: { lower: 0, upper: 1000 } },
        leaderboard: { format: 'points_table', elim_after_n: null, min_participants: 2 },
        auction: null, counts: { registrations_confirmed: runConfirmedIds.length }, seat_holders: runConfirmedIds,
    });

    // =========================================================================
    // EVENT 5: Past CS2 Wingman Cup (COMPLETED 8-player bracket + champion!)
    // =========================================================================
    const csPlayers = [3, 1, 14, 17, 6, 11, 15, 21];
    const csRegIds: string[] = [];
    for (let k = 0; k < csPlayers.length; k++) {
        const regId = stgId('0024', k + 1);
        csRegIds.push(regId);
        await FormSubmission.create({
            _id: regId, form_id: formCs2Id, form_version: 1, owner: { type: 'event', id: evCs2Id },
            user: snap(csPlayers[k]), answers: { steam_profile: `steamcommunity.com/id/${byIdx(csPlayers[k]).username}` }, files: [],
            context: { event: { role: 'solo', team_id: null, team_visibility: 'open', base_price: null, captain_application: { status: 'none', reviewed_by: null, reviewed_at: null, note: null }, attended: true } },
            status: 'confirmed', status_history: [{ from: 'draft', to: 'confirmed', by: byIdx(csPlayers[k])._id, at: days(-18) }],
            submitted_at: days(-18), confirmed_at: days(-18),
        });
    }

    await Event.create({
        _id: evCs2Id, slug: 'bgec-cs2-wingman-cup',
        title: 'BGEC CS2 Wingman Cup',
        description: 'Completed 8-player CS2 LAN cup across Inferno, Nuke, and Overpass. Rohan Kulkarni clinched the trophy in a 9-7 overtime final!',
        cover_media_url: mediaFiles[1].url, category: 'bgec', type: 'LE', domain: 'esports',
        tags: ['cs2', 'esports', 'bgec', 'completed'], status: 'past', visibility: 'public',
        start_at: days(-14), end_at: days(-12), venue: 'CC Lab 2, BITS Goa',
        registration: { opens_at: days(-25), closes_at: days(-15), roster_finalizes_at: null, form_id: formCs2Id, max_participants: 32, waitlist_enabled: false, requires_approval: false },
        teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
        rules_summary: 'MR8 Wingman, overtime enabled.',
        awards: [{ place: 1, title: 'Wingman Champion', description: '300 BGSC Points' }, { place: 2, title: 'Finalist', description: '200 BGSC Points' }, { place: 3, title: '3rd Place', description: '150 BGSC Points' }],
        contacts: [{ user_id: coordEsports._id, display_name: coordEsports.profile.full_name, role_label: 'Esports Coordinator', contact: 'esports@bgec.in' }],
        created_by: coordEsports._id, core_admins: [coordEsports._id, founder._id],
        points_pool: { participation: 50, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
        scoring: { parameters: [{ key: 'kills', label: 'Total Kills', kind: 'int', weight: 5 }], normalization: { lower: 0, upper: 1000 } },
        leaderboard: { format: 'single_elim', elim_after_n: null, min_participants: 2 },
        auction: null, counts: { registrations_confirmed: csRegIds.length }, seat_holders: csRegIds, started_at: days(-14), completed_at: days(-12),
    });

    const brCsId = stgId('0030', 3);
    const csSf1 = stgId('0036', 5);
    const csSf2 = stgId('0036', 6);
    const csFinal = stgId('0036', 7);
    await Bracket.create({
        _id: brCsId, event_id: evCs2Id, format: 'single_elim', participant_type: 'user', seeding: 'registration',
        participants: csPlayers.map((uIdx, k) => ({ seed: k + 1, id: byIdx(uIdx)._id, display_name: byIdx(uIdx).profile.full_name, avatar_url: byIdx(uIdx).profile.avatar_url ?? null })),
        rounds: 3, status: 'completed', generated_by: coordEsports._id,
    });
    await Match.insertMany([
        { _id: stgId('0036', 1), event_id: evCs2Id, bracket_id: brCsId, round: 1, slot: 0, a: sideOf(1, csPlayers[0]), b: sideOf(8, csPlayers[7]), score_a: 9, score_b: 3, winner: 'a', status: 'completed', venue: 'Lab PC 1', advances_to: { match_id: csSf1, slot: 'a' }, reported_by: founder._id },
        { _id: stgId('0036', 2), event_id: evCs2Id, bracket_id: brCsId, round: 1, slot: 1, a: sideOf(4, csPlayers[3]), b: sideOf(5, csPlayers[4]), score_a: 9, score_b: 6, winner: 'a', status: 'completed', venue: 'Lab PC 2', advances_to: { match_id: csSf1, slot: 'b' }, reported_by: founder._id },
        { _id: stgId('0036', 3), event_id: evCs2Id, bracket_id: brCsId, round: 1, slot: 2, a: sideOf(2, csPlayers[1]), b: sideOf(7, csPlayers[6]), score_a: 9, score_b: 4, winner: 'a', status: 'completed', venue: 'Lab PC 3', advances_to: { match_id: csSf2, slot: 'a' }, reported_by: founder._id },
        { _id: stgId('0036', 4), event_id: evCs2Id, bracket_id: brCsId, round: 1, slot: 3, a: sideOf(3, csPlayers[2]), b: sideOf(6, csPlayers[5]), score_a: 9, score_b: 7, winner: 'a', status: 'completed', venue: 'Lab PC 4', advances_to: { match_id: csSf2, slot: 'b' }, reported_by: founder._id },
        { _id: csSf1, event_id: evCs2Id, bracket_id: brCsId, round: 2, slot: 0, a: sideOf(1, csPlayers[0]), b: sideOf(4, csPlayers[3]), score_a: 9, score_b: 5, winner: 'a', status: 'completed', venue: 'Main Desk', advances_to: { match_id: csFinal, slot: 'a' }, reported_by: founder._id },
        { _id: csSf2, event_id: evCs2Id, bracket_id: brCsId, round: 2, slot: 1, a: sideOf(2, csPlayers[1]), b: sideOf(3, csPlayers[2]), score_a: 9, score_b: 7, winner: 'a', status: 'completed', venue: 'Main Desk', advances_to: { match_id: csFinal, slot: 'b' }, reported_by: founder._id },
        { _id: csFinal, event_id: evCs2Id, bracket_id: brCsId, round: 3, slot: 0, a: sideOf(1, csPlayers[0]), b: sideOf(2, csPlayers[1]), score_a: 9, score_b: 7, winner: 'a', status: 'completed', venue: 'Main Desk', advances_to: null, reported_by: founder._id },
    ]);
    for (let r = 0; r < csPlayers.length; r++) {
        const norm = 1000 - r * 115;
        await LeaderboardEntry.create({
            _id: stgId('0037', r + 1), event_id: evCs2Id,
            participant: { type: 'user', id: byIdx(csPlayers[r])._id, display_name: byIdx(csPlayers[r]).profile.full_name, avatar_url: byIdx(csPlayers[r]).profile.avatar_url ?? null },
            registration_id: csRegIds[r],
            raw: { kills: 42 - r * 4 }, raw_score: (42 - r * 4) * 5, normalized_score: norm, invested_points: 0, final_score: norm,
            stats: { played: r < 2 ? 3 : r < 4 ? 2 : 1, won: r === 0 ? 3 : r === 1 ? 2 : r < 4 ? 1 : 0, lost: r === 0 ? 0 : 1, drawn: 0, round_reached: r < 2 ? 3 : r < 4 ? 2 : 1, fails: null, eliminated: r !== 0 },
            rank: r + 1, previous_rank: r + 1, last_scored_at: days(-12), scored_by: founder._id,
        });
    }

    // =========================================================================
    // EVENT 6: Past Spree 3v3 Streetball Knockout (DLL — 4 Teams of 3 + Bracket!)
    // =========================================================================
    const sbTeams = [
        { idx: 1, name: 'B-Dome Ballers', code: 'STGSB001', members: [4, 5, 20] },
        { idx: 2, name: 'Zuari Dunkers', code: 'STGSB002', members: [1, 9, 12] },
        { idx: 3, name: 'Hostel-D Hustlers', code: 'STGSB003', members: [6, 17, 23] },
        { idx: 4, name: 'SAC Rim Rattlers', code: 'STGSB004', members: [10, 14, 19] },
    ];
    const sbRegIds: string[] = [];
    for (const t of sbTeams) {
        const teamId = stgId('0045', t.idx);
        const memberDocs = [];
        for (let m = 0; m < t.members.length; m++) {
            const uIdx = t.members[m];
            const regId = stgId('0025', (t.idx - 1) * 3 + m + 1);
            sbRegIds.push(regId);
            await FormSubmission.create({
                _id: regId, form_id: formStreetballId, form_version: 1, owner: { type: 'event', id: evStreetballId },
                user: snap(uIdx), answers: { jersey_no: String(uIdx) }, files: [],
                context: { event: { role: m === 0 ? 'captain' : 'member', team_id: teamId, team_visibility: 'closed', base_price: null, captain_application: { status: 'none', reviewed_by: null, reviewed_at: null, note: null }, attended: true } },
                status: 'confirmed', status_history: [{ from: 'draft', to: 'confirmed', by: byIdx(uIdx)._id, at: days(-22) }],
                submitted_at: days(-22), confirmed_at: days(-22),
            });
            memberDocs.push({
                user_id: byIdx(uIdx)._id, display_name: byIdx(uIdx).profile.full_name, avatar_url: byIdx(uIdx).profile.avatar_url ?? null,
                registration_id: regId, joined_at: days(-21), acquired_via: (m === 0 ? 'created' : 'invite') as 'created' | 'invite',
            });
        }
        await Team.create({
            _id: teamId, owner: { type: 'event', id: evStreetballId }, name: t.name, name_lower: t.name.toLowerCase(),
            captain_user_id: byIdx(t.members[0])._id, members: memberDocs,
            join_policy: 'closed', invite_code: t.code, size_min: 3, size_max: 3, status: 'locked', auction: null,
        });
    }

    await Event.create({
        _id: evStreetballId, slug: 'spree-3v3-streetball-knockout',
        title: 'Spree 3v3 Streetball Knockout',
        description: 'Half-court FIBA 3x3 knockout under the SAC floodlights. B-Dome Ballers took the title 21-17 in the final!',
        cover_media_url: mediaFiles[4].url, category: 'leagues', type: 'DLL', domain: 'sports',
        tags: ['basketball', '3v3', 'teamed', 'spree'], status: 'past', visibility: 'public',
        start_at: days(-20), end_at: days(-19), venue: 'SAC Outdoor Basketball Court',
        registration: { opens_at: days(-30), closes_at: days(-21), roster_finalizes_at: days(-20.5), form_id: formStreetballId, max_participants: 24, waitlist_enabled: false, requires_approval: false },
        teaming: { is_teamed: true, team_size_min: 3, team_size_max: 3, max_teams: 8, captain_application_required: false },
        rules_summary: 'FIBA 3x3 rules: first to 21 points or highest score at 10 minutes.',
        awards: [{ place: 1, title: 'Streetball Kings', description: '300 BGSC Points each' }, { place: 2, title: 'Finalists', description: '200 BGSC Points each' }],
        contacts: [{ user_id: coordLeagues._id, display_name: coordLeagues.profile.full_name, role_label: 'Leagues Coordinator', contact: 'sports@bgec.in' }],
        created_by: coordLeagues._id, core_admins: [coordLeagues._id, founder._id],
        points_pool: { participation: 50, podium_multipliers: [3, 2], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
        scoring: { parameters: [{ key: 'points_scored', label: 'Points Scored', kind: 'int', weight: 2 }], normalization: { lower: 0, upper: 1000 } },
        leaderboard: { format: 'single_elim', elim_after_n: null, min_participants: 2 },
        auction: null, counts: { registrations_confirmed: sbRegIds.length }, seat_holders: sbRegIds, started_at: days(-20), completed_at: days(-19),
    });

    const brSbId = stgId('0030', 4);
    const sbFinal = stgId('0038', 3);
    const sbSide = (seed: number) => ({ seed, id: stgId('0045', seed), display_name: sbTeams[seed - 1].name });
    await Bracket.create({
        _id: brSbId, event_id: evStreetballId, format: 'single_elim', participant_type: 'team', seeding: 'registration',
        participants: sbTeams.map((t) => ({ seed: t.idx, id: stgId('0045', t.idx), display_name: t.name, avatar_url: null })),
        rounds: 2, status: 'completed', generated_by: coordLeagues._id,
    });
    await Match.insertMany([
        { _id: stgId('0038', 1), event_id: evStreetballId, bracket_id: brSbId, round: 1, slot: 0, a: sbSide(1), b: sbSide(4), score_a: 21, score_b: 14, winner: 'a', status: 'completed', venue: 'Court A', advances_to: { match_id: sbFinal, slot: 'a' }, reported_by: coordLeagues._id },
        { _id: stgId('0038', 2), event_id: evStreetballId, bracket_id: brSbId, round: 1, slot: 1, a: sbSide(2), b: sbSide(3), score_a: 21, score_b: 18, winner: 'a', status: 'completed', venue: 'Court B', advances_to: { match_id: sbFinal, slot: 'b' }, reported_by: coordLeagues._id },
        { _id: sbFinal, event_id: evStreetballId, bracket_id: brSbId, round: 2, slot: 0, a: sbSide(1), b: sbSide(2), score_a: 21, score_b: 17, winner: 'a', status: 'completed', venue: 'Court A', advances_to: null, reported_by: coordLeagues._id },
    ]);
    for (let r = 0; r < sbTeams.length; r++) {
        const norm = 1000 - r * 230;
        await LeaderboardEntry.create({
            _id: stgId('0039', r + 1), event_id: evStreetballId,
            participant: { type: 'team', id: stgId('0045', r + 1), display_name: sbTeams[r].name, avatar_url: null },
            registration_id: null,
            raw: { points_scored: 42 - r * 8 }, raw_score: (42 - r * 8) * 2, normalized_score: norm, invested_points: 0, final_score: norm,
            stats: { played: r < 2 ? 2 : 1, won: r === 0 ? 2 : r === 1 ? 1 : 0, lost: r === 0 ? 0 : 1, drawn: 0, round_reached: r < 2 ? 2 : 1, fails: null, eliminated: r !== 0 },
            rank: r + 1, previous_rank: r + 1, last_scored_at: days(-19), scored_by: coordLeagues._id,
        });
    }

    // =========================================================================
    // EVENT 7: Ongoing Chess Blitz Survival (`elim_after_n`: 2 strikes = out!)
    // =========================================================================
    const chessPlayers = [13, 5, 11, 21, 15, 7, 18, 22];
    const chessRegIds: string[] = [];
    for (let k = 0; k < chessPlayers.length; k++) {
        const regId = stgId('0026', k + 1);
        chessRegIds.push(regId);
        await FormSubmission.create({
            _id: regId, form_id: formChessId, form_version: 1, owner: { type: 'event', id: evChessId },
            user: snap(chessPlayers[k]), answers: { lichess_handle: byIdx(chessPlayers[k]).username }, files: [],
            context: { event: { role: 'solo', team_id: null, team_visibility: 'open', base_price: null, captain_application: { status: 'none', reviewed_by: null, reviewed_at: null, note: null }, attended: true } },
            status: 'confirmed', status_history: [{ from: 'draft', to: 'confirmed', by: byIdx(chessPlayers[k])._id, at: days(-4) }],
            submitted_at: days(-4), confirmed_at: days(-4),
        });
    }

    await Event.create({
        _id: evChessId, slug: 'bdome-chess-blitz-survival',
        title: 'B-Dome Chess Blitz Survival (2-Strikes)',
        description: '3+0 Blitz survival arena — lose twice and you are eliminated! 4 players remain alive heading into Round 5.',
        cover_media_url: mediaFiles[8].url, category: 'general', type: 'LE', domain: 'general',
        tags: ['chess', 'blitz', 'survival'], status: 'ongoing', visibility: 'public',
        start_at: hours(-4), end_at: hours(8), venue: 'D-Wing Seminar Hall',
        registration: { opens_at: days(-8), closes_at: hours(-5), roster_finalizes_at: null, form_id: formChessId, max_participants: 32, waitlist_enabled: false, requires_approval: false },
        teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
        rules_summary: 'FIDE 3+0 blitz rules. 2 losses eliminate a player.',
        awards: [{ place: 1, title: 'Blitz Survivor', description: '200 BGSC Points' }],
        contacts: [{ user_id: core1._id, display_name: core1.profile.full_name, role_label: 'Chess Core', contact: 'support@bgec.in' }],
        created_by: core1._id, core_admins: [core1._id, founder._id],
        points_pool: { participation: 30, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
        scoring: { parameters: [{ key: 'wins', label: 'Wins', kind: 'int', weight: 10 }], normalization: { lower: 0, upper: 1000 } },
        leaderboard: { format: 'elim_after_n', elim_after_n: 2, min_participants: 2 },
        auction: null, counts: { registrations_confirmed: chessRegIds.length }, seat_holders: chessRegIds, started_at: hours(-4),
    });

    for (let k = 0; k < chessPlayers.length; k++) {
        const fails = k < 2 ? 0 : k < 4 ? 1 : 2;
        const wins = Math.max(0, 4 - Math.floor(k / 2));
        const norm = Math.max(100, 1000 - k * 120);
        await LeaderboardEntry.create({
            _id: stgId('003a', k + 1), event_id: evChessId,
            participant: { type: 'user', id: byIdx(chessPlayers[k])._id, display_name: byIdx(chessPlayers[k]).profile.full_name, avatar_url: byIdx(chessPlayers[k]).profile.avatar_url ?? null },
            registration_id: chessRegIds[k],
            raw: { wins }, raw_score: wins * 10, normalized_score: norm, invested_points: 0, final_score: norm,
            stats: { played: wins + fails, won: wins, lost: fails, drawn: 0, round_reached: null, fails, eliminated: fails >= 2 },
            rank: k + 1, previous_rank: k + 1, last_scored_at: hours(-1), scored_by: core1._id,
        });
    }

    // =========================================================================
    // EVENTS 8, 9, 10: Open DE Mixer, Cancelled Event, Draft Event (Admin-only)
    // =========================================================================
    await Event.create({
        _id: evMixerId, slug: 'bgsc-open-game-night-mixer',
        title: 'BGSC Open Game Night & LAN Mixer',
        description: 'Casual Friday FIFA, Tekken 8, chess blitz boards, and board games in the SAC Lounge. Zero registration needed — just pull up!',
        cover_media_url: mediaFiles[9].url, category: 'general', type: 'DE', domain: 'general',
        tags: ['mixer', 'casual', 'fifa', 'tekken'], status: 'upcoming', visibility: 'public',
        start_at: days(2), end_at: days(2.2), venue: 'SAC Common Lounge',
        registration: { opens_at: days(-2), closes_at: days(2), roster_finalizes_at: null, form_id: null, max_participants: null, waitlist_enabled: false, requires_approval: false },
        teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
        rules_summary: 'House DualSense controllers available; bring your own if you prefer.',
        awards: [], contacts: [{ user_id: founder._id, display_name: founder.profile.full_name, role_label: 'Founder', contact: 'support@bgec.in' }],
        created_by: founder._id, core_admins: [founder._id],
        points_pool: { participation: 25, podium_multipliers: [], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
        scoring: { parameters: [], normalization: { lower: 0, upper: 1000 } },
        leaderboard: null, auction: null, counts: { registrations_confirmed: 0 }, seat_holders: [],
    });

    await Event.create({
        _id: evCancelledId, slug: 'monsoon-midnight-marathon-cancelled',
        title: 'Monsoon Midnight Marathon',
        description: 'Cancelled due to coastal rain alert — rescheduled for next semester. All registered participants were notified.',
        cover_media_url: null, category: 'fitsoc', type: 'LE', domain: 'fitness',
        tags: ['running', 'fitsoc', 'cancelled'], status: 'cancelled', visibility: 'public',
        start_at: days(-3), end_at: days(-2.8), venue: 'Main Auditorium Road',
        registration: { opens_at: days(-15), closes_at: days(-4), roster_finalizes_at: null, form_id: formCancelledId, max_participants: 100, waitlist_enabled: false, requires_approval: false },
        teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
        rules_summary: 'Cancelled due to weather advisory.', awards: [],
        contacts: [{ user_id: coordSports._id, display_name: coordSports.profile.full_name, role_label: 'FitSoc Lead', contact: 'fitsoc@bgec.in' }],
        created_by: coordSports._id, core_admins: [coordSports._id, founder._id],
        points_pool: { participation: 40, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
        scoring: { parameters: [], normalization: { lower: 0, upper: 1000 } },
        leaderboard: { format: 'points_table', elim_after_n: null, min_participants: 2 },
        auction: null, counts: { registrations_confirmed: 0 }, seat_holders: [], cancelled_at: days(-4),
    });

    await Event.create({
        _id: evDraftId, slug: 'waves-2027-mega-esports-draft',
        title: 'Waves 2027 Mega Esports Auction (Draft)',
        description: 'Unpublished draft visible ONLY to Core/Coordinators/Founder in the Web Console to test editing & publishing workflows.',
        cover_media_url: null, category: 'bgec', type: 'ALL', domain: 'esports',
        tags: ['waves', 'draft', 'auction'], status: 'draft', visibility: 'unlisted',
        start_at: days(30), end_at: days(33), venue: 'Main Auditorium, BITS Goa',
        registration: { opens_at: days(10), closes_at: days(25), roster_finalizes_at: days(28), form_id: null, max_participants: 64, waitlist_enabled: true, requires_approval: false },
        teaming: { is_teamed: true, team_size_min: 5, team_size_max: 6, max_teams: 8, captain_application_required: true },
        rules_summary: 'Draft ruleset under core review.', awards: [],
        contacts: [{ user_id: coordEsports._id, display_name: coordEsports.profile.full_name, role_label: 'Esports Coordinator', contact: 'esports@bgec.in' }],
        created_by: coordEsports._id, core_admins: [coordEsports._id, founder._id],
        points_pool: { participation: 100, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: true, investment_cap: 300 },
        scoring: { parameters: [{ key: 'acs', label: 'Average Combat Score', kind: 'float', weight: 1 }], normalization: { lower: 0, upper: 1000 } },
        leaderboard: { format: 'single_elim', elim_after_n: null, min_participants: 4 },
        auction: { k_multiplier: 1.5, min_bid_increment: 25, bid_timer_seconds: 15, oc_override_quota: 0.4, oc_captain_override_quota: 0.4, status: 'not_started', captain_user_ids: [], purse_per_team: 1500 },
        counts: { registrations_confirmed: 0 }, seat_holders: [],
    });

    // =========================================================================
    // 6 CHALLENGES + 8 PARTICIPATIONS (EVERY STATUS!)
    // =========================================================================
    await Challenge.insertMany([
        {
            _id: chIds[0], slug: 'sub-25-bdome-5k', title: 'Sub-25 B-Dome 5K Sprint',
            description: 'Complete a verified 5 km run around the BITS Goa campus loop in under 25 minutes. Submit your watch split summary as proof.',
            domain: 'sports', kind: 'physical', difficulty: 'hard', tags: ['running', 'fitsoc', '5k'],
            award_points: 180, grants_hall_of_fame: true,
            window: { opens_at: days(-7), closes_at: days(20), submissions_close_at: days(21), time_limit_minutes: null },
            location: { name: 'B-Dome Campus Loop', details: 'Start & finish at B-Dome archway' },
            teaming: { enabled: false, team_size_min: null, team_size_max: null, max_teams: null },
            submission: { requires_proof: true, proof_types: ['url', 'text'], max_files: 3, auto_approve: false },
            status: 'active', counts: { accepted: 4, submitted: 3, approved: 1 }, created_by: coordSports._id, reviewers: [coordSports._id, founder._id],
        },
        {
            _id: chIds[1], slug: 'valorant-clutch-clip-week', title: 'Valorant 1v3 Clutch Highlight',
            description: 'Pull off a 1v3 (or better) clutch in Competitive or Premier and drop the unlisted clip URL to earn BGEC points.',
            domain: 'esports', kind: 'digital', difficulty: 'medium', tags: ['valorant', 'bgec', 'clutch'],
            award_points: 120, grants_hall_of_fame: false,
            window: { opens_at: days(-5), closes_at: days(14), submissions_close_at: days(15), time_limit_minutes: null },
            location: null, teaming: { enabled: false, team_size_min: null, team_size_max: null, max_teams: null },
            submission: { requires_proof: true, proof_types: ['url', 'text'], max_files: 2, auto_approve: false },
            status: 'active', counts: { accepted: 2, submitted: 2, approved: 1 }, created_by: coordEsports._id, reviewers: [coordEsports._id],
        },
        {
            _id: chIds[2], slug: 'chess-10-win-streak-blitz', title: '10-Game Blitz Streak (3+0)',
            description: 'String together 10 consecutive rated 3+0 blitz wins on Lichess or Chess.com and submit your profile link.',
            domain: 'general', kind: 'digital', difficulty: 'legend', tags: ['chess', 'blitz', 'legend'],
            award_points: 250, grants_hall_of_fame: true,
            window: { opens_at: days(-10), closes_at: days(30), submissions_close_at: days(31), time_limit_minutes: null },
            location: null, teaming: { enabled: false, team_size_min: null, team_size_max: null, max_teams: null },
            submission: { requires_proof: true, proof_types: ['url', 'text'], max_files: 2, auto_approve: false },
            status: 'active', counts: { accepted: 1, submitted: 1, approved: 1 }, created_by: core1._id, reviewers: [core1._id, founder._id],
        },
        {
            _id: chIds[3], slug: 'open-source-pr-orbit-docs', title: 'Ship a Campus Tooling PR',
            description: 'Open a merged PR improving any BGEC / BITS Goa student club repo or documentation.',
            domain: 'dev', kind: 'digital', difficulty: 'easy', tags: ['dev', 'opensource', 'github'],
            award_points: 100, grants_hall_of_fame: false,
            window: { opens_at: days(-3), closes_at: days(25), submissions_close_at: days(26), time_limit_minutes: null },
            location: null, teaming: { enabled: false, team_size_min: null, team_size_max: null, max_teams: null },
            submission: { requires_proof: true, proof_types: ['url'], max_files: 1, auto_approve: false },
            status: 'active', counts: { accepted: 2, submitted: 1, approved: 0 }, created_by: founder._id, reviewers: [founder._id],
        },
        {
            _id: chIds[4], slug: 'sac-50-pullups-week', title: '50 Pull-Ups in One Week',
            description: 'Log 50 strict pull-ups across 7 days at the SAC Gym with a FitSoc volunteer witness.',
            domain: 'sports', kind: 'physical', difficulty: 'medium', tags: ['fitness', 'gym', 'fitsoc'],
            award_points: 140, grants_hall_of_fame: false,
            window: { opens_at: days(-4), closes_at: days(18), submissions_close_at: days(19), time_limit_minutes: null },
            location: { name: 'SAC Gym Calisthenics Rig', details: 'Check in with FitSoc volunteer 5-8 PM' },
            teaming: { enabled: false, team_size_min: null, team_size_max: null, max_teams: null },
            submission: { requires_proof: true, proof_types: ['text'], max_files: 1, auto_approve: false },
            status: 'active', counts: { accepted: 1, submitted: 0, approved: 0 }, created_by: coordSports._id, reviewers: [coordSports._id],
        },
        {
            _id: chIds[5], slug: 'autumn-cs2-aim-challenge-completed', title: 'Autumn CS2 100-Bot Aim Sprint',
            description: 'Completed seasonal challenge — sub-55s Aim Botz 100-kill benchmark.',
            domain: 'esports', kind: 'digital', difficulty: 'hard', tags: ['cs2', 'aim', 'completed'],
            award_points: 160, grants_hall_of_fame: false,
            window: { opens_at: days(-40), closes_at: days(-15), submissions_close_at: days(-14), time_limit_minutes: null },
            location: null, teaming: { enabled: false, team_size_min: null, team_size_max: null, max_teams: null },
            submission: { requires_proof: true, proof_types: ['url'], max_files: 1, auto_approve: false },
            status: 'completed', counts: { accepted: 2, submitted: 2, approved: 2 }, created_by: coordEsports._id, reviewers: [coordEsports._id],
        },
    ]);

    await ChallengeParticipation.insertMany([
        { _id: stgId('0051', 1), challenge_id: chIds[0], challenge_snapshot: { title: 'Sub-25 B-Dome 5K Sprint', difficulty: 'hard', award_points: 180 }, participant: { type: 'user', id: byIdx(2)._id, display_name: byIdx(2).profile.full_name, avatar_url: byIdx(2).profile.avatar_url ?? null }, member_user_ids: [byIdx(2)._id], status: 'approved', accepted_at: days(-5), progress: { percent: 100, steps: [], notes: 'Clocked 23:18 at 6:10 AM' }, submission: { proofs: [{ type: 'text', value: '5.02 km in 23:18 around B-Dome loop', name: null, size_bytes: null, mime: null }], notes: 'Verified with FitSoc pacer', submitted_at: days(-4), version: 1 }, review: { reviewer_user_id: founder._id, decision: 'approved', reason: 'Clean split!', reviewed_at: days(-3) }, reward: { points_awarded: 180, point_transaction_ids: [], hall_of_fame_entry_id: stgId('0070', 4), grants_hall_of_fame: true }, status_history: [{ from: 'accepted', to: 'approved', by: founder._id, at: days(-3) }] },
        { _id: stgId('0051', 2), challenge_id: chIds[0], challenge_snapshot: { title: 'Sub-25 B-Dome 5K Sprint', difficulty: 'hard', award_points: 180 }, participant: { type: 'user', id: byIdx(9)._id, display_name: byIdx(9).profile.full_name, avatar_url: byIdx(9).profile.avatar_url ?? null }, member_user_ids: [byIdx(9)._id], status: 'under_review', accepted_at: days(-2), progress: { percent: 100, steps: [], notes: 'Finished 24:05' }, submission: { proofs: [{ type: 'text', value: '5.0 km in 24:05 — Garmin watch lap screenshot verified by pacer', name: null, size_bytes: null, mime: null }], notes: 'Ready for review!', submitted_at: hours(-4), version: 1 }, status_history: [{ from: 'accepted', to: 'under_review', by: byIdx(9)._id, at: hours(-4) }] },
        { _id: stgId('0051', 3), challenge_id: chIds[0], challenge_snapshot: { title: 'Sub-25 B-Dome 5K Sprint', difficulty: 'hard', award_points: 180 }, participant: { type: 'user', id: byIdx(19)._id, display_name: byIdx(19).profile.full_name, avatar_url: byIdx(19).profile.avatar_url ?? null }, member_user_ids: [byIdx(19)._id], status: 'rejected', accepted_at: days(-4), progress: { percent: 100, steps: [], notes: 'Submitted 4.1km partial run' }, submission: { proofs: [{ type: 'text', value: '4.1 km in 22:00', name: null, size_bytes: null, mime: null }], notes: 'Oops short by 900m', submitted_at: days(-3), version: 1 }, review: { reviewer_user_id: coordSports._id, decision: 'rejected', reason: 'Distance must be >= 5.0 km — feel free to re-run and resubmit!', reviewed_at: days(-2) }, status_history: [{ from: 'under_review', to: 'rejected', by: coordSports._id, at: days(-2) }] },
        { _id: stgId('0051', 4), challenge_id: chIds[0], challenge_snapshot: { title: 'Sub-25 B-Dome 5K Sprint', difficulty: 'hard', award_points: 180 }, participant: { type: 'user', id: byIdx(22)._id, display_name: byIdx(22).profile.full_name, avatar_url: byIdx(22).profile.avatar_url ?? null }, member_user_ids: [byIdx(22)._id], status: 'withdrawn', accepted_at: days(-3), progress: { percent: 20, steps: [], notes: 'Twisted ankle, sitting this week out' }, status_history: [{ from: 'accepted', to: 'withdrawn', by: byIdx(22)._id, at: days(-1) }] },
        { _id: stgId('0051', 5), challenge_id: chIds[1], challenge_snapshot: { title: 'Valorant 1v3 Clutch Highlight', difficulty: 'medium', award_points: 120 }, participant: { type: 'user', id: byIdx(10)._id, display_name: byIdx(10).profile.full_name, avatar_url: byIdx(10).profile.avatar_url ?? null }, member_user_ids: [byIdx(10)._id], status: 'submitted', accepted_at: days(-2), progress: { percent: 100, steps: [], notes: 'Sage 1v3 on Ascent B-site' }, submission: { proofs: [{ type: 'url', value: 'https://youtu.be/dQw4w9WgXcQ', name: null, size_bytes: null, mime: null }], notes: 'Timestamp 0:18', submitted_at: hours(-2), version: 1 }, status_history: [{ from: 'accepted', to: 'submitted', by: byIdx(10)._id, at: hours(-2) }] },
        { _id: stgId('0051', 6), challenge_id: chIds[2], challenge_snapshot: { title: '10-Game Blitz Streak (3+0)', difficulty: 'legend', award_points: 250 }, participant: { type: 'user', id: byIdx(13)._id, display_name: byIdx(13).profile.full_name, avatar_url: byIdx(13).profile.avatar_url ?? null }, member_user_ids: [byIdx(13)._id], status: 'approved', accepted_at: days(-6), progress: { percent: 100, steps: [], notes: '10/10 rated wins' }, submission: { proofs: [{ type: 'url', value: 'https://lichess.org/@/priya_bitsg', name: null, size_bytes: null, mime: null }], notes: 'All 3+0 rated', submitted_at: days(-5), version: 1 }, review: { reviewer_user_id: core1._id, decision: 'approved', reason: 'Insane streak!', reviewed_at: days(-4) }, reward: { points_awarded: 250, point_transaction_ids: [], hall_of_fame_entry_id: stgId('0070', 5), grants_hall_of_fame: true }, status_history: [{ from: 'accepted', to: 'approved', by: core1._id, at: days(-4) }] },
        { _id: stgId('0051', 7), challenge_id: chIds[3], challenge_snapshot: { title: 'Ship a Campus Tooling PR', difficulty: 'easy', award_points: 100 }, participant: { type: 'user', id: byIdx(15)._id, display_name: byIdx(15).profile.full_name, avatar_url: byIdx(15).profile.avatar_url ?? null }, member_user_ids: [byIdx(15)._id], status: 'under_review', accepted_at: days(-2), progress: { percent: 100, steps: [], notes: 'Fixed docs typo + added runbook' }, submission: { proofs: [{ type: 'url', value: 'https://github.com/BGSC-BGEC/BGSC-platform/pull/1', name: null, size_bytes: null, mime: null }], notes: 'Merged on dev', submitted_at: hours(-5), version: 1 }, status_history: [{ from: 'accepted', to: 'under_review', by: byIdx(15)._id, at: hours(-5) }] },
        { _id: stgId('0051', 8), challenge_id: chIds[4], challenge_snapshot: { title: '50 Pull-Ups in One Week', difficulty: 'medium', award_points: 140 }, participant: { type: 'user', id: byIdx(17)._id, display_name: byIdx(17).profile.full_name, avatar_url: byIdx(17).profile.avatar_url ?? null }, member_user_ids: [byIdx(17)._id], status: 'accepted', accepted_at: days(-1), progress: { percent: 60, steps: [], notes: '30/50 done so far!' }, status_history: [{ from: 'accepted', to: 'accepted', by: byIdx(17)._id, at: days(-1) }] },
    ]);

    // =========================================================================
    // 8 ANNOUNCEMENTS (PUBLISHED, PINNED, TEAMS-ONLY, SCHEDULED, DRAFT, ARCHIVED)
    // =========================================================================
    const pubAt = (hAgo: number) => {
        const d = hours(-hAgo);
        return { published_at: d, expires_at: expiryFor(d) };
    };
    await Announcement.insertMany([
        { _id: stgId('0060', 1), title: 'Valorant Semifinals Live Tonight at 8:00 PM in LTC-102', body: 'Round of 16 and Quarterfinals are wrapped! Kabir vs Ishaan and Ananya vs Rohan face off tonight on the main stage. Pull up for live seating and invest your BGSC points before lock.', categories: ['bgec', 'highlight'], tags: ['valorant', 'semifinals', 'lan'], priority: 'urgent', audience: { min_role: 'guest', event_id: evValorantId }, author: { user_id: coordEsports._id, display_name: coordEsports.profile.full_name, role_label: 'Esports Coordinator', avatar_url: coordEsports.profile.avatar_url ?? null }, status: 'published', ...pubAt(2), pinned_until: days(2), delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: true, status: 'sent', sent_count: 23, revision: 1 } } },
        { _id: stgId('0060', 2), title: 'Spree Futsal Auction Room is LIVE — 4 Franchises Bidding!', body: 'Captains have 1,000-point purses and 5 players are already sold! Open the Live Auction screen right now to watch Siddharth Pillai on the block.', categories: ['offside', 'highlight'], tags: ['futsal', 'auction', 'spree'], priority: 'important', audience: { min_role: 'guest', event_id: evFutsalId }, author: { user_id: coordSports._id, display_name: coordSports.profile.full_name, role_label: 'Sports Coordinator', avatar_url: coordSports.profile.avatar_url ?? null }, status: 'published', ...pubAt(4), pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'skipped', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 3), title: 'Badminton Round-Robin Final Fixtures Tonight at SAC', body: 'Ananya leads 4-0 while Varun is undefeated at 3-0. Come watch the decider on Court 1 at 7:30 PM!', categories: ['around_the_net'], tags: ['badminton', 'sac'], priority: 'normal', audience: { min_role: 'guest', event_id: evBadmintonId }, author: { user_id: coordSports._id, display_name: coordSports.profile.full_name, role_label: 'Sports Coordinator', avatar_url: coordSports.profile.avatar_url ?? null }, status: 'published', ...pubAt(10), pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'skipped', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 4), title: 'Goa Dawn 5K Registrations Open — Free Pace Groups', body: 'Grab your spot for Sunday morning 5K around the B-Dome loop. First 100 finishers get FitSoc bands + 40 participation points.', categories: ['fitsoc'], tags: ['running', '5k', 'fitsoc'], priority: 'normal', audience: { min_role: 'guest', event_id: evRunId }, author: { user_id: coordSports._id, display_name: coordSports.profile.full_name, role_label: 'FitSoc Lead', avatar_url: coordSports.profile.avatar_url ?? null }, status: 'published', ...pubAt(18), pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'skipped', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 5), title: '[Core Team] LTC-102 Setup Checklist & Power Strips', body: 'Core & coordinators: please report to LTC-102 by 6:45 PM with Ethernet cables and spare mousepads before the Valorant semifinals stream check.', categories: ['teams'], tags: ['ops', 'internal'], priority: 'important', audience: { min_role: 'core', event_id: null }, author: { user_id: founder._id, display_name: founder.profile.full_name, role_label: 'Founder', avatar_url: founder.profile.avatar_url ?? null }, status: 'published', ...pubAt(6), pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'skipped', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 6), title: 'Friday SAC Game Night Reminder (Scheduled)', body: 'Scheduled announcement to test the Scheduled tab in Web Console.', categories: ['bgec', 'airball'], tags: ['mixer'], priority: 'normal', audience: { min_role: 'guest', event_id: evMixerId }, author: { user_id: founder._id, display_name: founder.profile.full_name, role_label: 'Founder', avatar_url: founder.profile.avatar_url ?? null }, status: 'scheduled', scheduled_for: days(1), published_at: null, expires_at: null, pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'pending', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 7), title: 'Waves 2027 Esports Teaser (Draft)', body: 'Draft announcement visible only to admins for testing edit & publish.', categories: ['bgec'], tags: ['waves', 'draft'], priority: 'normal', audience: { min_role: 'guest', event_id: null }, author: { user_id: coordEsports._id, display_name: coordEsports.profile.full_name, role_label: 'Esports Coordinator', avatar_url: coordEsports.profile.avatar_url ?? null }, status: 'draft', scheduled_for: null, published_at: null, expires_at: null, pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'pending', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 8), title: 'Autumn Semester Kickoff Recap (Archived)', body: 'Archived announcement from last semester to verify Archive filters.', categories: ['highlight'], tags: ['recap'], priority: 'normal', audience: { min_role: 'guest', event_id: null }, author: { user_id: founder._id, display_name: founder.profile.full_name, role_label: 'Founder', avatar_url: founder.profile.avatar_url ?? null }, status: 'archived', ...pubAt(240), pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'skipped', sent_count: null, revision: 0 } } },
    ]);

    // =========================================================================
    // 6 HALL OF FAME ENTRIES (SOLO + TEAM WINNERS + CHALLENGE LEGENDS, 2025–2026)
    // =========================================================================
    await HallOfFameEntry.insertMany([
        { _id: stgId('0070', 1), slug: 'cs2-wingman-champion-rohan', category: 'event_winner', title: 'BGEC CS2 Wingman Cup Champion', description: 'Clutched a 1v2 on Inferno overtime match point to seal the Spring title.', quote: 'Never re-peek an AWP on banana.', honoree: { type: 'user', id: byIdx(3)._id, display_name: byIdx(3).profile.full_name, avatar_url: byIdx(3).profile.avatar_url ?? null }, source: { type: 'event', id: evCs2Id, title: 'BGEC CS2 Wingman Cup' }, achievement: { domain: 'esports', season: 'Spring', year: 2026, award_points: 300 }, cover_url: mediaFiles[1].url, tags: ['cs2', 'bgec', 'champion'], featured: true, featured_order: 1, created_by: founder._id },
        { _id: stgId('0070', 2), slug: 'spree-3v3-streetball-bdome-ballers', category: 'event_winner', title: 'Spree 3v3 Streetball Champions', description: 'Went unbeaten under the SAC floodlights, winning the final 21-17 with clutch corner threes.', quote: 'Defense wins championships, threes end them early.', honoree: { type: 'team', id: stgId('0045', 1), display_name: 'B-Dome Ballers', avatar_url: byIdx(4).profile.avatar_url ?? null }, members: [4, 5, 20].map((i) => ({ user_id: byIdx(i)._id, display_name: byIdx(i).profile.full_name, avatar_url: byIdx(i).profile.avatar_url ?? null })), source: { type: 'event', id: evStreetballId, title: 'Spree 3v3 Streetball Knockout' }, achievement: { domain: 'sports', season: 'Spring', year: 2026, award_points: 300 }, cover_url: mediaFiles[4].url, tags: ['basketball', '3v3', 'team'], featured: true, featured_order: 2, created_by: coordLeagues._id },
        { _id: stgId('0070', 3), slug: 'waves-valorant-mvp-kabir', category: 'event_winner', title: 'Waves Invitational Valorant MVP', description: 'Led the campus roster to an undefeated 5-0 LAN run with a 1.42 tournament rating.', quote: 'Eco round Sheriff is a state of mind.', honoree: { type: 'user', id: byIdx(1)._id, display_name: byIdx(1).profile.full_name, avatar_url: byIdx(1).profile.avatar_url ?? null }, source: { type: 'manual', id: null, title: 'Waves Esports Invitational' }, achievement: { domain: 'esports', season: 'Autumn', year: 2025, award_points: 350 }, cover_url: mediaFiles[0].url, tags: ['valorant', 'waves', 'mvp'], featured: true, featured_order: 3, created_by: coordEsports._id },
        { _id: stgId('0070', 4), slug: 'fitsoc-sub25-legend-ananya', category: 'challenge_legend', title: 'Sub-25 B-Dome 5K Legend', description: 'First campus runner of the season to break 23:30 on the hilly B-Dome loop.', quote: 'Goa humidity builds character.', honoree: { type: 'user', id: byIdx(2)._id, display_name: byIdx(2).profile.full_name, avatar_url: byIdx(2).profile.avatar_url ?? null }, source: { type: 'challenge', id: chIds[0], title: 'Sub-25 B-Dome 5K Sprint' }, achievement: { domain: 'sports', season: 'Spring', year: 2026, difficulty: 'hard', award_points: 180 }, cover_url: mediaFiles[3].url, tags: ['fitsoc', '5k', 'legend'], featured: false, featured_order: null, created_by: founder._id },
        { _id: stgId('0070', 5), slug: 'blitz-chess-streak-priya', category: 'challenge_legend', title: 'Unbeaten 10-Game Blitz Streak', description: '10 straight rated 3+0 victories without dropping a single draw.', quote: 'Always sacrifice the exchange.', honoree: { type: 'user', id: byIdx(13)._id, display_name: byIdx(13).profile.full_name, avatar_url: byIdx(13).profile.avatar_url ?? null }, source: { type: 'challenge', id: chIds[2], title: '10-Game Blitz Streak (3+0)' }, achievement: { domain: 'general', season: 'Spring', year: 2026, difficulty: 'legend', award_points: 250 }, cover_url: mediaFiles[8].url, tags: ['chess', 'blitz', 'legend'], featured: false, featured_order: null, created_by: core1._id },
        { _id: stgId('0070', 6), slug: 'spree-2025-futsal-golden-boot-arjun', category: 'event_winner', title: 'Spree 2025 Futsal Golden Boot', description: 'Netted 11 goals across 5 knockout matches in last year\'s floodlight futsal cup.', quote: 'Left foot only.', honoree: { type: 'user', id: byIdx(6)._id, display_name: byIdx(6).profile.full_name, avatar_url: byIdx(6).profile.avatar_url ?? null }, source: { type: 'manual', id: null, title: 'Spree Futsal Cup 2025' }, achievement: { domain: 'sports', season: 'Autumn', year: 2025, award_points: 280 }, cover_url: mediaFiles[2].url, tags: ['futsal', 'spree', 'golden-boot'], featured: false, featured_order: null, created_by: coordSports._id },
    ]);

    // =========================================================================
    // 3 MEDIA ALBUMS + 12 GALLERY PHOTOS (10 APPROVED + 2 PENDING MODERATION)
    // =========================================================================
    const albumIds = [stgId('0080', 1), stgId('0080', 2), stgId('0080', 3)];
    const mediaSpec = [
        { idx: 1, up: 16, file: mediaFiles[0], cat: 'event' as const, ev: evValorantId, alb: albumIds[0], cap: 'LTC-102 Quarterfinals stage lights & warmups', tags: ['valorant', 'lan'], likes: 24, views: 118, status: 'approved' as const },
        { idx: 2, up: 3, file: mediaFiles[1], cat: 'event' as const, ev: evCs2Id, alb: albumIds[0], cap: 'CS2 Wingman overtime huddle', tags: ['cs2', 'bgec'], likes: 19, views: 91, status: 'approved' as const },
        { idx: 3, up: 16, file: mediaFiles[2], cat: 'event' as const, ev: evFutsalId, alb: albumIds[1], cap: 'SAC floodlights futsal scrimmage before auction night', tags: ['futsal', 'spree'], likes: 31, views: 145, status: 'approved' as const },
        { idx: 4, up: 2, file: mediaFiles[3], cat: 'community' as const, ev: evRunId, alb: albumIds[1], cap: '6 AM B-Dome dawn pace squad', tags: ['fitsoc', 'running'], likes: 17, views: 78, status: 'approved' as const },
        { idx: 5, up: 4, file: mediaFiles[4], cat: 'event' as const, ev: evStreetballId, alb: albumIds[1], cap: 'B-Dome Ballers lifting the 3v3 Streetball trophy', tags: ['basketball', '3v3'], likes: 28, views: 132, status: 'approved' as const },
        { idx: 6, up: 8, file: mediaFiles[5], cat: 'event' as const, ev: evBadmintonId, alb: albumIds[1], cap: 'Court 1 smash rally during Round 3', tags: ['badminton', 'sac'], likes: 14, views: 67, status: 'approved' as const },
        { idx: 7, up: 11, file: mediaFiles[6], cat: 'memories' as const, ev: evValorantId, alb: albumIds[2], cap: '3 AM bracket seeding & Maggi run', tags: ['community', 'behind-the-scenes'], likes: 35, views: 162, status: 'approved' as const },
        { idx: 8, up: 12, file: mediaFiles[7], cat: 'community' as const, ev: evFutsalId, alb: albumIds[2], cap: 'Captains arguing over base prices in the auction room', tags: ['auction', 'hype'], likes: 22, views: 109, status: 'approved' as const },
        { idx: 9, up: 13, file: mediaFiles[8], cat: 'memories' as const, ev: evChessId, alb: albumIds[2], cap: 'Clock-slapping final 10 seconds of Blitz Survival', tags: ['chess', 'blitz'], likes: 16, views: 73, status: 'approved' as const },
        { idx: 10, up: 16, file: mediaFiles[9], cat: 'community' as const, ev: evMixerId, alb: albumIds[2], cap: 'SAC Lounge Tekken & FIFA couch crowd', tags: ['mixer', 'casual'], likes: 21, views: 96, status: 'approved' as const },
        { idx: 11, up: 19, file: mediaFiles[10], cat: 'community' as const, ev: evValorantId, alb: null, cap: '[Pending Moderation] First LAN night selfie from the bleachers', tags: ['lan', 'pending'], likes: 0, views: 0, status: 'pending' as const },
        { idx: 12, up: 20, file: mediaFiles[11], cat: 'event' as const, ev: evStreetballId, alb: null, cap: '[Pending Moderation] Post-game team photo at SAC', tags: ['basketball', 'pending'], likes: 0, views: 0, status: 'pending' as const },
    ];
    for (const m of mediaSpec) {
        await Media.create({
            _id: stgId('0081', m.idx), uploader: snap(m.up), url: m.file.url, thumbnail_url: m.file.url,
            original_filename: m.file.filename, mime_type: 'image/jpeg', media_type: 'image', size_bytes: m.file.size,
            category: m.cat, event_id: m.ev, album_id: m.alb, caption: m.cap, tags: m.tags, status: m.status,
            approved_by: m.status === 'approved' ? founder._id : null,
            approved_at: m.status === 'approved' ? hours(-m.idx) : null,
            metadata: { width: 512, height: 512 }, views_count: m.views, likes_count: m.likes,
        });
    }

    await MediaAlbum.insertMany([
        { _id: albumIds[0], title: 'BGEC LAN Nights 2026', slug: 'bgec-lan-nights-2026', description: 'Valorant, CS2, and late-night bracket moments from LTC-102.', category: 'event', cover_media_id: stgId('0081', 1), event_id: evValorantId, created_by: coordEsports._id, media_count: 2, is_public: true },
        { _id: albumIds[1], title: 'Spree & FitSoc Campus Action', slug: 'spree-fitsoc-campus-action', description: 'Dawn runs, floodlight futsal, badminton & 3v3 streetball.', category: 'event', cover_media_id: stgId('0081', 3), event_id: evFutsalId, created_by: coordSports._id, media_count: 4, is_public: true },
        { _id: albumIds[2], title: 'Campus Community & Behind the Scenes', slug: 'campus-community-bts', description: 'Auction chaos, blitz chess, and 3am ops.', category: 'community', cover_media_id: stgId('0081', 7), event_id: null, created_by: founder._id, media_count: 4, is_public: true },
    ]);

    // =========================================================================
    // 4 FEEDBACK TICKETS (SUBMITTED, UNDER_REVIEW, RESOLVED, ANONYMOUS)
    // =========================================================================
    await FeedbackTicket.insertMany([
        {
            _id: stgId('0090', 1), ticket_no: 'BGSC-STG-0001', kind: 'feedback', category: 'feature', severity: 'medium',
            subject: 'Add dark mode toggle on Sign Up screen',
            description: 'Login screen looks awesome in dark mode, would love Sign Up to match the exact same cosmic theme.',
            attachments: [], event_id: null, is_anonymous: false, reporter: snap(15), contact_email: byIdx(15).email,
            status: 'submitted', response: null, status_history: [{ from: 'submitted', to: 'submitted', by: byIdx(15)._id, at: hours(-6) }],
        },
        {
            _id: stgId('0090', 2), ticket_no: 'BGSC-STG-0002', kind: 'feedback', category: 'bug', severity: 'high',
            subject: 'Avatar not showing inside Player Card on Android',
            description: 'Uploaded a new profile picture — it shows in the top-right header, but inside the Player Card it stays blank.',
            attachments: [], event_id: null, is_anonymous: false, reporter: snap(10), contact_email: byIdx(10).email,
            status: 'under_review', response: null, status_history: [{ from: 'submitted', to: 'under_review', by: founder._id, at: hours(-3) }],
        },
        {
            _id: stgId('0090', 3), ticket_no: 'BGSC-STG-0003', kind: 'feedback', category: 'complaint', severity: 'low',
            subject: 'Station C headset mic crackling in LTC-102',
            description: 'Heads up for tonight\'s semifinals: Station C left earcup works fine but the mic cable is loose.',
            attachments: [], event_id: evValorantId, is_anonymous: true, reporter: null, contact_email: 'anon.student@staging.bgec.in',
            status: 'submitted', response: null, status_history: [{ from: 'submitted', to: 'submitted', by: 'anonymous', at: hours(-2) }],
        },
        {
            _id: stgId('0090', 4), ticket_no: 'BGSC-STG-0004', kind: 'contact', category: 'general', severity: 'low',
            subject: 'Can FitSoc & Chess Club onboard events onto Orbit?',
            description: 'Hey BGEC team! We would love to host our upcoming Chess & Athletics leagues here too.',
            attachments: [], event_id: null, is_anonymous: false, reporter: snap(13), contact_email: byIdx(13).email,
            status: 'resolved', response: { body: 'Absolutely! Ping Kabir or Ananya and we will set up Coordinator access for your club.', by_user_id: founder._id, at: days(-1) },
            status_history: [{ from: 'submitted', to: 'resolved', by: founder._id, at: days(-1) }],
        },
    ]);

    console.log('');
    console.log(`✅ [seed:staging] Seeded "${dbName}" successfully!`);
    console.log('   - 24 campus users (24 unique real PFPs under /uploads/avatars/staging-*.jpg; 1 suspended)');
    console.log('   - 10 events covering ALL types (LE, DE, ALL, DLL), statuses (draft, upcoming, ongoing, past, cancelled), categories & domains');
    console.log('   - 4 brackets (16p active Valorant, 6p active Badminton round-robin, 8p completed CS2, 4-team completed 3v3 Streetball) = 40 matches');
    console.log('   - 1 live Futsal Auction (4 franchise teams, 12 lots: 5 sold, 1 live on_block, 1 unsold, 5 queued)');
    console.log('   - 6 challenges + 8 participations (all statuses), 8 announcements, 6 Hall of Fame entries, 3 albums + 12 photos (2 pending), 4 feedback tickets');
    console.log('');
    console.log('   Dev login accounts (password for all: ' + STAGING_PASSWORD + '):');
    console.log('     Founder     : kabir_v@staging.bgec.in   (kabir_v)');
    console.log('     Coordinator : ananya_r@staging.bgec.in  (ananya_r)');
    console.log('     Core        : meera_n@staging.bgec.in   (meera_n)');
    console.log('     Member      : vikram_d@staging.bgec.in  (vikram_d)');
    console.log('     User        : dev_m@staging.bgec.in     (dev_m)');
}

if (require.main === module) {
    const reset = process.argv.includes('--reset');
    (async () => {
        await connectDB();
        try {
            await seedStaging(reset);
        } finally {
            await mongoose.disconnect();
        }
    })().catch((err) => {
        console.error(`[seed:staging] failed: ${(err as Error).message}`);
        process.exit(1);
    });
}
