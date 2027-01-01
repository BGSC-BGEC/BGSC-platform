/**
 * Dev-only staging mock data seeder: `npm run seed:staging`
 *
 * Full BITS Pilani Goa campus-scale dataset exercising EVERY screen, pagination cursor, search
 * filter, event type, bracket format, auction outcome, and moderation queue across Web & Mobile:
 *   - 300 campus users (24 hand-crafted personas w/ 24 unique real internet PFPs + 276 realistic
 *     BITS Goa students across all 6 roles + 6 suspended test accounts + ~610 append-only point
 *     ledger rows backing paginated Global Leaderboards across EVERY domain tab)
 *   - 18 events covering ALL types (LE, DE, ALL, DLL), ALL statuses (draft, upcoming, ongoing,
 *     past, cancelled), ALL categories (bgec, leagues, fitsoc, general), and ALL leaderboard formats
 *   - 5 full brackets (16p active Valorant, 8p active FIFA, 6p active Badminton round-robin,
 *     8p completed CS2, 4-team completed 3v3 Streetball) = 47 matches!
 *   - 2 Auctions (1 LIVE Futsal Auction w/ 4 teams & 12 lots; 1 FINISHED Cricket Auction w/ 4 teams & 8 sold lots)
 *   - 10 challenges + 24 participations across every status (accepted/submitted/under_review/approved/rejected/withdrawn)
 *   - 14 announcements (published/pinned/core-teams/scheduled/draft/archived)
 *   - 10 Hall of Fame entries (solo & team winners + challenge legends across 2024–2026)
 *   - 4 media albums + 16 real tagged sports/esports photos (13 approved + 3 pending moderation)
 *   - 10 feedback tickets (submitted, under_review, resolved, closed, + anonymous tickets)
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
const TOTAL_USERS = 300;
const AVATAR_POOL_SIZE = 24;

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
    avatarIdx: number;
}

const CORE_PERSONAS: PersonaSeed[] = [
    { idx: 1, username: 'kabir_v', fullName: 'Kabir Verma', role: UserRole.FOUNDER, bio: '3am Valorant IGL, 7am Mess-C poha believer. Running BGSC & losing RR since 2024.', interests: ['Valorant', 'Basketball', 'Esports'], points: 1840, cardTier: 'Legend', instagram: 'kabir.v.goa', steamId: 'kabir_igl', avatarIdx: 1 },
    { idx: 2, username: 'ananya_r', fullName: 'Ananya Rao', role: UserRole.COORDINATOR, bio: 'Badminton captain & FitSoc early bird. Will outrun you on the B-Dome loop.', interests: ['Badminton', 'Running', 'Fitness'], points: 1690, cardTier: 'Legend', instagram: 'ananya.runs', linkedin: 'ananya-rao-bitsg', avatarIdx: 2 },
    { idx: 3, username: 'rohan_k', fullName: 'Rohan Kulkarni', role: UserRole.COORDINATOR, bio: 'CS2 AWPer, mechanical keyboard nerd, and chief auctioneer for Spree leagues.', interests: ['Counter-Strike', 'Esports', 'Cricket'], points: 1580, cardTier: 'Gold', steamId: 'rohan_awp', avatarIdx: 3 },
    { idx: 4, username: 'aditi_v', fullName: 'Aditi Varma', role: UserRole.COORDINATOR, bio: 'Streetball captain, tournament scheduler, and ruthless auction strategist.', interests: ['Basketball', 'Volleyball', 'Running'], points: 1490, cardTier: 'Gold', instagram: 'aditi.courts', avatarIdx: 4 },
    { idx: 5, username: 'meera_n', fullName: 'Meera Nair', role: UserRole.CORE, bio: 'Basketball point guard & 3+0 chess blitz addict. Fueled exclusively by Nescafe cold coffee.', interests: ['Basketball', 'Chess', 'Table Tennis'], points: 1380, cardTier: 'Gold', instagram: 'meera.hoops', avatarIdx: 5 },
    { idx: 6, username: 'arjun_m', fullName: 'Arjun Menon', role: UserRole.CORE, bio: 'FIFA 1v1 merchant & football left-back. Never skips a Friday night SAC floodlight match.', interests: ['Football', 'FIFA', 'Futsal'], points: 1290, cardTier: 'Gold', instagram: 'arjun.leftback', steamId: 'arjun_ut', avatarIdx: 6 },
    { idx: 7, username: 'diya_s', fullName: 'Diya Sen', role: UserRole.CORE, bio: 'Table tennis spin specialist & indie game dev. Currently debugging my backhand.', interests: ['Table Tennis', 'Game Dev', 'Valorant'], points: 1210, cardTier: 'Gold', linkedin: 'diya-sen-dev', avatarIdx: 7 },
    { idx: 8, username: 'varun_b', fullName: 'Varun Bansal', role: UserRole.CORE, bio: 'OBS stream producer, LAN cable wrangler, and weekend badminton doubles menace.', interests: ['Badminton', 'Streaming', 'Valorant'], points: 1140, cardTier: 'Silver', steamId: 'varun_obs', avatarIdx: 8 },
    { idx: 9, username: 'vikram_d', fullName: 'Vikram Deshmukh', role: UserRole.MEMBER, bio: 'Track sprinter, 10k weekend runner, and reluctantly decent at Rocket League.', interests: ['Athletics', 'Running', 'Rocket League'], points: 1080, cardTier: 'Silver', avatarIdx: 9 },
    { idx: 10, username: 'tanya_b', fullName: 'Tanya Bhatia', role: UserRole.MEMBER, bio: 'Valorant Sentinel main (Sage wall specialist). Volleyball setter on weekends.', interests: ['Valorant', 'Volleyball', 'Esports'], points: 1020, cardTier: 'Silver', steamId: 'tanya_sentinel', avatarIdx: 10 },
    { idx: 11, username: 'siddharth_p', fullName: 'Siddharth Pillai', role: UserRole.MEMBER, bio: 'Minecraft redstone architect & BGEC bracket nerd. Yes, I actually read patch notes.', interests: ['Minecraft', 'Esports', 'Chess'], points: 970, cardTier: 'Silver', steamId: 'sid_redstone', avatarIdx: 11 },
    { idx: 12, username: 'ishaan_j', fullName: 'Ishaan Joshi', role: UserRole.MEMBER, bio: 'Cricket leg-spinner & fantasy auction shark. Always bidding +20 at 1 second left.', interests: ['Cricket', 'Futsal', 'FIFA'], points: 920, cardTier: 'Silver', instagram: 'ishaan.googly', avatarIdx: 12 },
    { idx: 13, username: 'priya_i', fullName: 'Priya Iyer', role: UserRole.MEMBER, bio: 'Chess FIDE 1700, squash regular, and self-proclaimed C-Mess chai critic.', interests: ['Chess', 'Squash', 'Valorant'], points: 880, cardTier: 'Silver', avatarIdx: 13 },
    { idx: 14, username: 'kunal_s', fullName: 'Kunal Sharma', role: UserRole.MEMBER, bio: 'Badminton drop-shot spammer and CS2 entry fragger. Mostly misses both.', interests: ['Badminton', 'Counter-Strike', 'Futsal'], points: 830, cardTier: 'Bronze', avatarIdx: 14 },
    { idx: 15, username: 'dev_m', fullName: 'Dev Malhotra', role: UserRole.USER, bio: 'Overcaffeinated iced-coffee coder. Plays Apex until the Rust compiler finishes.', interests: ['Apex Legends', 'Fitness', 'Coding'], points: 780, cardTier: 'Bronze', steamId: 'dev_rust_apex', avatarIdx: 15 },
    { idx: 16, username: 'zoya_k', fullName: 'Zoya Khan', role: UserRole.USER, bio: 'Cyberpunk aesthetic enjoyer, F1 sim racer, and campus sports photography volunteer.', interests: ['F1', 'Photography', 'Cyberpunk'], points: 730, cardTier: 'Bronze', instagram: 'zoya.frames', avatarIdx: 16 },
    { idx: 17, username: 'pranav_g', fullName: 'Pranav Gupta', role: UserRole.USER, bio: 'Varsity futsal goalie & hoodie hoarder. Please do not ask about my sleep schedule.', interests: ['Futsal', 'Football', 'Counter-Strike'], points: 680, cardTier: 'Bronze', avatarIdx: 17 },
    { idx: 18, username: 'nisha_c', fullName: 'Nisha Chatterjee', role: UserRole.USER, bio: '4am hackathon survivor & badminton doubles partner. Powered entirely by hostel Maggi.', interests: ['Badminton', 'Hackathons', 'Minecraft'], points: 630, cardTier: 'Bronze', avatarIdx: 18 },
    { idx: 19, username: 'aaditya_t', fullName: 'Aaditya Tiwari', role: UserRole.USER, bio: 'First-year rookie trying every sport & esports lobby on campus at least once.', interests: ['Valorant', 'Running', 'Cricket'], points: 590, cardTier: 'Bronze', avatarIdx: 19 },
    { idx: 20, username: 'riya_m', fullName: 'Riya Mukherjee', role: UserRole.USER, bio: '3v3 streetball shooter and casual Tekken button masher. Surprisingly undefeated.', interests: ['Basketball', 'Tekken', 'Fitness'], points: 540, cardTier: 'Bronze', avatarIdx: 20 },
    { idx: 21, username: 'nikhil_r', fullName: 'Nikhil Reddy', role: UserRole.USER, bio: 'Dota 2 support main trapped in campus Wi-Fi ping spikes. Still shows up to every LAN.', interests: ['Dota 2', 'Chess', 'Futsal'], points: 490, cardTier: 'Rookie', avatarIdx: 21 },
    { idx: 22, username: 'shruti_p', fullName: 'Shruti Patel', role: UserRole.USER, bio: '5K dawn runner, table tennis enthusiast, and official team hype squad.', interests: ['Running', 'Table Tennis', 'Volleyball'], points: 440, cardTier: 'Rookie', avatarIdx: 22 },
    { idx: 23, username: 'harsh_a', fullName: 'Harsh Agarwal', role: UserRole.USER, bio: 'Casual FIFA career mode player convinced he can beat anyone on campus.', interests: ['FIFA', 'Cricket', 'Football'], points: 380, cardTier: 'Rookie', avatarIdx: 23 },
    { idx: 24, username: 'troll_bot99', fullName: 'Raghav (Suspended Test)', role: UserRole.USER, status: UserStatus.SUSPENDED, bio: 'Test suspended account so admins can verify suspension badges and reactivate flows.', interests: ['Valorant'], points: 90, cardTier: 'Rookie', avatarIdx: 24 },
];

const FIRST_NAMES = [
    'Aarav', 'Vivaan', 'Reyansh', 'Aryan', 'Sai', 'Arnav', 'Dhruv', 'Vihaan', 'Shaurya', 'Atharv',
    'Aanya', 'Diya', 'Saanvi', 'Anika', 'Kavya', 'Navya', 'Ishita', 'Rhea', 'Tara', 'Mira',
    'Karan', 'Yash', 'Rishabh', 'Tanmay', 'Omkar', 'Soham', 'Pratik', 'Naman', 'Akshat', 'Shubham',
    'Sneha', 'Pooja', 'Neha', 'Simran', 'Kritika', 'Roshni', 'Vidhi', 'Trisha', 'Palak', 'Mahima',
    'Tejas', 'Chinmay', 'Mayank', 'Harshit', 'Utkarsh', 'Ayush', 'Parth', 'Vedant', 'Samarth', 'Lakshya',
];

const LAST_NAMES = [
    'Sharma', 'Patel', 'Reddy', 'Nair', 'Kulkarni', 'Desai', 'Mehta', 'Joshi', 'Iyer', 'Menon',
    'Kapoor', 'Malhotra', 'Verma', 'Gupta', 'Agarwal', 'Bansal', 'Chatterjee', 'Banerjee', 'Bose', 'Sen',
    'Rao', 'Naidu', 'Choudhary', 'Mishra', 'Tiwari', 'Pandey', 'Saxena', 'Bhatia', 'Khanna', 'Sethi',
    'Gokhale', 'Sawant', 'Naik', 'Kamat', 'Prabhu', 'Shenoy', 'Hegde', 'Shetty', 'Pillai', 'Nambiar',
];

const CAMPUS_BIOS = [
    'DH-3 night owl. Plays Valorant until Mess-A opens for breakfast.',
    'CH-5 cricket regular & Spree volunteer. Always down for a nets session.',
    'B-Dome sunrise 5K club. Trying to break 22 minutes this semester.',
    'SAC badminton court camper. Drop shots > smashes, fight me.',
    'Counter-Strike 2 rifler & mechanical keyboard builder.',
    'Table tennis lefty spin merchant. Catch me at SAC Table 2.',
    '3v3 streetball regular. Plays FIFA on weekends and chess during lectures.',
    'Waves & Spree ops volunteer. Powered by Nescafe iced coffee.',
    'Volleyball middle blocker & FitSoc calisthenics enthusiast.',
    'Chess 1600 rapid, terrible at bullet, still queues 1+0 at 2am.',
    'Futsal midfielder from DH-6. Living for floodlight knockout nights.',
    'Rocket League Diamond trapped in Platinum. Also runs occasional 10Ks.',
    'Campus photographer & Tekken 8 weekend warrior.',
    'First-year BITSian signing up for literally every BGSC event.',
    'Squash & badminton crossover athlete. Loves close tiebreaks.',
    'Indie game dev, Minecraft builder, and BGEC bracket spectator.',
];

const INTEREST_SETS = [
    ['Valorant', 'Esports', 'Basketball'],
    ['Football', 'Futsal', 'FIFA'],
    ['Badminton', 'Running', 'Fitness'],
    ['Cricket', 'Table Tennis', 'Chess'],
    ['Counter-Strike', 'Esports', 'Coding'],
    ['Volleyball', 'Athletics', 'Running'],
    ['Chess', 'Squash', 'Minecraft'],
    ['Basketball', 'Tekken', 'Photography'],
];

function buildAllPersonas(): PersonaSeed[] {
    const list: PersonaSeed[] = [...CORE_PERSONAS];
    for (let idx = 25; idx <= TOTAL_USERS; idx++) {
        const fn = FIRST_NAMES[(idx * 7) % FIRST_NAMES.length];
        const ln = LAST_NAMES[(idx * 11 + Math.floor(idx / 10)) % LAST_NAMES.length];
        const fullName = `${fn} ${ln}`;
        const username = `${fn.toLowerCase()}_${ln.toLowerCase().slice(0, 3)}${idx}`;
        let role = UserRole.USER;
        let status = UserStatus.ACTIVE;
        if (idx <= 28) role = UserRole.CORE;
        else if (idx <= 90) role = UserRole.MEMBER;
        else if (idx >= 296) status = UserStatus.SUSPENDED;

        const pts = Math.max(40, Math.round(960 - (idx - 24) * 3.1 + ((idx * 37) % 95)));
        const cardTier = pts >= 850 ? 'Gold' : pts >= 600 ? 'Silver' : pts >= 300 ? 'Bronze' : 'Rookie';

        list.push({
            idx,
            username,
            fullName,
            role,
            status,
            bio: CAMPUS_BIOS[idx % CAMPUS_BIOS.length],
            interests: INTEREST_SETS[idx % INTEREST_SETS.length],
            points: pts,
            cardTier,
            avatarIdx: ((idx - 1) % AVATAR_POOL_SIZE) + 1,
        });
    }
    return list;
}

function resolveSeedAssetsRoot(): string {
    const candidates = [
        path.resolve(__dirname, '../../seed-assets'),
        path.resolve(process.cwd(), 'apps/user-service/seed-assets'),
        path.resolve(process.cwd(), 'seed-assets'),
    ];
    for (const dir of candidates) {
        if (fs.existsSync(path.join(dir, 'avatars'))) return dir;
    }
    throw new Error(`seed-assets directory not found (checked: ${candidates.join(', ')})`);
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

function copyStagingAssets(assetsRoot: string) {
    const uploadRoot = config.uploadDir;
    const avatarsDir = path.join(uploadRoot, 'avatars');
    const mediaDir = path.join(uploadRoot, 'media');
    fs.mkdirSync(avatarsDir, { recursive: true });
    fs.mkdirSync(mediaDir, { recursive: true });

    // Copy the 24 real internet avatar files once (users 1..24 get unique files; 25..300 share the 24 files -> tiny disk!)
    const avatarSrcDir = path.join(assetsRoot, 'avatars');
    for (let i = 1; i <= AVATAR_POOL_SIZE; i++) {
        const src = path.join(avatarSrcDir, `avatar-${String(i).padStart(2, '0')}.jpg`);
        const dest = path.join(avatarsDir, `staging-avatar-${String(i).padStart(2, '0')}.jpg`);
        if (fs.existsSync(src)) fs.copyFileSync(src, dest);
    }
    const avatarUrlFor = (avatarIdx: number) => `/uploads/avatars/staging-avatar-${String(avatarIdx).padStart(2, '0')}.jpg`;

    // Copy 12 real sports/esports photographs into /uploads/media/
    const gallerySrcDir = path.join(assetsRoot, 'gallery');
    const galleryNames = [
        'esports-lan.jpg',
        'gaming-setup.jpg',
        'futsal-match.jpg',
        'football-pitch.jpg',
        'basketball-court.jpg',
        'badminton-court.jpg',
        'running-track.jpg',
        'chess-blitz.jpg',
        'table-tennis.jpg',
        'cricket-match.jpg',
        'volleyball-game.jpg',
        'trophy-winners.jpg',
    ];
    const gallery: Record<string, { url: string; size: number; filename: string }> = {};
    for (const name of galleryNames) {
        const src = path.join(gallerySrcDir, name);
        const outName = `staging-demo-${name}`;
        const dest = path.join(mediaDir, outName);
        if (fs.existsSync(src)) {
            fs.copyFileSync(src, dest);
            gallery[name] = { url: `/uploads/media/${outName}`, size: fs.statSync(dest).size, filename: outName };
        } else {
            // Safe fallback if a gallery file wasn't present
            const fb = path.join(avatarSrcDir, 'avatar-01.jpg');
            fs.copyFileSync(fb, dest);
            gallery[name] = { url: `/uploads/media/${outName}`, size: fs.statSync(dest).size, filename: outName };
        }
    }

    return { avatarUrlFor, gallery };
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
    const assetsRoot = resolveSeedAssetsRoot();

    if (reset) {
        await resetStagingCollections(dbName);
    } else if ((await User.countDocuments({ _id: stgId('0001', 1) })) > 0) {
        console.log(`[seed:staging] Staging seed already present in "${dbName}". Re-run with --reset to recreate.`);
        return;
    }

    const { avatarUrlFor, gallery } = copyStagingAssets(assetsRoot);
    const passwordHash = await bcrypt.hash(STAGING_PASSWORD, 10);
    const now = new Date();
    const hours = (h: number) => new Date(now.getTime() + h * 3600_000);
    const days = (d: number) => new Date(now.getTime() + d * 86400_000);

    // 1. Bulk-insert 300 Campus Users
    const personas = buildAllPersonas();
    const userDocs = personas.map((p) => ({
        _id: stgId('0001', p.idx),
        email: `${p.username}@staging.bgec.in`,
        username: p.username,
        password_hash: passwordHash,
        role: p.role,
        status: p.status ?? UserStatus.ACTIVE,
        is_email_verified: true,
        is_phone_verified: p.idx <= 80,
        profile: {
            full_name: p.fullName,
            avatar_url: avatarUrlFor(p.avatarIdx),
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
            privacy: { is_profile_public: p.idx % 19 !== 0 },
            theme: 'dark' as const,
        },
        last_login_at: hours(-((p.idx % 96) + 1)),
        last_active_at: hours(-((p.idx % 48) + 1)),
    }));
    await User.insertMany(userDocs);

    const byIdx = (i: number) => userDocs[i - 1];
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

    // Pre-allocated IDs for 18 events & 10 challenges
    const ev = (n: number) => stgId('0010', n);
    const evValorantId = ev(1);
    const evFutsalId = ev(2);
    const evBadmintonId = ev(3);
    const evRunId = ev(4);
    const evCs2Id = ev(5);
    const evStreetballId = ev(6);
    const evChessId = ev(7);
    const evMixerId = ev(8);
    const evCancelledId = ev(9);
    const evDraftId = ev(10);
    const evFifaId = ev(11);
    const evCricketAuctionId = ev(12);
    const evTableTennisId = ev(13);
    const evVolleyballId = ev(14);
    const ev10kPastId = ev(15);
    const evRocketLeagueId = ev(16);
    const evFootballPastId = ev(17);
    const evFreshersDraftId = ev(18);

    const chIds = Array.from({ length: 10 }, (_, k) => stgId('0050', k + 1));

    // 2. Point Rules & ~610 Append-Only Point Transactions (backs paginated Global Leaderboard across all 300 users & all domains!)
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

    const domainEventRefs = [evValorantId, evBadmintonId, evRunId, evCs2Id, evStreetballId, evChessId, evFifaId, ev10kPastId];
    const txDocs: Record<string, unknown>[] = [];
    for (const p of personas) {
        const uid = stgId('0001', p.idx);
        const evPts = Math.floor(p.points * 0.65);
        const chPts = p.points - evPts + (p.idx <= 8 ? 50 : 0);
        txDocs.push({
            _id: stgId('0002', p.idx * 3 - 2),
            user_id: uid, amount: evPts, type: 'earn', source: 'event',
            reason: p.idx <= 12 ? 'event.podium.1' : 'event.participation',
            reference: { type: 'event', id: domainEventRefs[p.idx % domainEventRefs.length] },
            idempotency_key: `staging:seed:pts:${uid}:ev`, balance_after: evPts,
            actor: { type: 'system', user_id: null }, note: 'Campus tournament performance credit',
            expires_at: null, created_at: days(-(p.idx % 25)),
        });
        txDocs.push({
            _id: stgId('0002', p.idx * 3 - 1),
            user_id: uid, amount: chPts, type: 'earn', source: 'challenge',
            reason: 'challenge.approved',
            reference: { type: 'challenge', id: chIds[p.idx % chIds.length] },
            idempotency_key: `staging:seed:pts:${uid}:ch`, balance_after: evPts + chPts,
            actor: { type: 'admin', user_id: founder._id }, note: 'Campus challenge & seasonal reward',
            expires_at: null, created_at: days(-(p.idx % 14)),
        });
        if (p.idx <= 8) {
            txDocs.push({
                _id: stgId('0002', p.idx * 3),
                user_id: uid, amount: -50, type: 'spend', source: 'leaderboard',
                reason: 'leaderboard.investment',
                reference: { type: 'event', id: evValorantId },
                idempotency_key: `staging:seed:pts:${uid}:inv`, balance_after: p.points,
                actor: { type: 'user', user_id: uid }, note: 'Invested 50 pts on BGEC Valorant leaderboard',
                expires_at: null, created_at: hours(-6),
            });
        }
    }
    await PointTransaction.insertMany(txDocs);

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
            description: 'BITS Play staging registration form', version: 1, status: 'published',
            fields: mapped, settings: { allow_edit_until: 'closes_at', confirmation_message: 'You are registered!' },
            created_by: founder._id, published_at: days(-20),
        });
        await FormDefinitionVersion.create({
            _id: stgId('0012', idx), form_id: formId, version: 1, fields: mapped, published_at: days(-20),
        });
        return formId;
    };

    const formValId = await makeForm(1, evValorantId, 'BGEC Valorant 1v1 Registration', [
        { key: 'riot_id', label: 'Riot ID (Name#TAG)', type: 'short_text', required: true },
        { key: 'peak_rank', label: 'Peak Rank', type: 'select', required: true, options: [{ value: 'gold', label: 'Gold / Platinum' }, { value: 'diamond', label: 'Diamond / Ascendant' }, { value: 'immortal', label: 'Immortal+' }] },
    ]);
    const formFutsalId = await makeForm(2, evFutsalId, 'Spree Futsal Auction Pool', [
        { key: 'position', label: 'Preferred Position', type: 'select', required: true, options: [{ value: 'forward', label: 'Forward' }, { value: 'midfield', label: 'Midfield' }, { value: 'defender', label: 'Defender' }, { value: 'gk', label: 'Goalkeeper' }] },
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
    const formFifaId = await makeForm(9, evFifaId, 'BGEC FIFA 26 Knockout Entry', [
        { key: 'ea_id', label: 'EA Sports ID', type: 'short_text', required: true },
    ]);
    const formCricketId = await makeForm(10, evCricketAuctionId, 'BITS Goa Cricket Premier Auction', [
        { key: 'role_pref', label: 'Role', type: 'select', required: true, options: [{ value: 'bat', label: 'Batter' }, { value: 'bowl', label: 'Bowler' }, { value: 'all', label: 'All-Rounder' }] },
    ]);
    const formTTId = await makeForm(11, evTableTennisId, 'SAC Table Tennis Ladder Registration', [
        { key: 'grip', label: 'Grip Style', type: 'select', required: true, options: [{ value: 'shakehand', label: 'Shakehand' }, { value: 'penhold', label: 'Penhold' }] },
    ]);
    const formVolleyId = await makeForm(12, evVolleyballId, 'Spree Volleyball 6v6 Registration', [
        { key: 'position', label: 'Court Position', type: 'short_text', required: true },
    ]);
    const form10kId = await makeForm(13, ev10kPastId, 'FitSoc Zuari 10K Tempo Run', [
        { key: 'bib_no', label: 'Bib Number', type: 'short_text', required: false },
    ]);
    const formFootPastId = await makeForm(14, evFootballPastId, 'Hostel-Cup Football Floodlights', [
        { key: 'hostel', label: 'Hostel', type: 'short_text', required: true },
    ]);

    // =========================================================================
    // EVENT 1: Ongoing BGEC Valorant Showdown (16-player Single-Elim Bracket!)
    // =========================================================================
    const valRegIds: string[] = [];
    await FormSubmission.insertMany(Array.from({ length: 16 }, (_, k) => {
        const i = k + 1;
        const regId = stgId('0020', i);
        valRegIds.push(regId);
        return {
            _id: regId, form_id: formValId, form_version: 1, owner: { type: 'event', id: evValorantId },
            user: snap(i), answers: { riot_id: `${byIdx(i).username}#BGEC`, peak_rank: i <= 4 ? 'immortal' : i <= 10 ? 'diamond' : 'gold' },
            files: [],
            context: { event: { role: 'solo', team_id: null, team_visibility: 'open', base_price: null, captain_application: { status: 'none', reviewed_by: null, reviewed_at: null, note: null }, attended: true } },
            status: 'confirmed', status_history: [{ from: 'draft', to: 'confirmed', by: byIdx(i)._id, at: days(-6) }],
            submitted_at: days(-6), confirmed_at: days(-6),
        };
    }));

    await Event.create({
        _id: evValorantId, slug: 'bgec-valorant-campus-showdown',
        title: 'BGEC Valorant Campus Showdown',
        description: 'Flagship 16-player 1v1 aim-duel LAN championship on Ascent & Haven. Round of 16 and Quarterfinals are wrapped — Semifinals tip off tonight in LTC-102!',
        cover_media_url: gallery['esports-lan.jpg'].url, category: 'bgec', type: 'LE', domain: 'esports',
        tags: ['valorant', 'esports', 'bgec', 'lan'], status: 'ongoing', visibility: 'public',
        start_at: hours(-8), end_at: hours(18), venue: 'LTC-102 Gaming Arena, BITS Goa',
        registration: { opens_at: days(-14), closes_at: hours(-10), roster_finalizes_at: null, form_id: formValId, max_participants: 16, waitlist_enabled: true, requires_approval: false },
        teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
        rules_summary: 'First to 13 rounds on custom Skirmish lobby. Standard tournament mode, max 2-min tactical pause.',
        awards: [{ place: 1, title: 'Campus Aim King', description: '300 Points + Hall of Fame' }, { place: 2, title: 'Runner-Up', description: '200 Points' }, { place: 3, title: 'Semifinalist', description: '150 Points' }],
        contacts: [{ user_id: coordEsports._id, display_name: coordEsports.profile.full_name, role_label: 'Esports Coordinator', contact: 'support@bgec.in' }],
        created_by: founder._id, core_admins: [founder._id, coordEsports._id, core1._id],
        points_pool: { participation: 50, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: true, investment_cap: 200 },
        scoring: { parameters: [{ key: 'rounds_won', label: 'Rounds Won', kind: 'int', weight: 10 }, { key: 'headshot_pct', label: 'Headshot %', kind: 'float', weight: 2 }], normalization: { lower: 0, upper: 1000 } },
        leaderboard: { format: 'single_elim', elim_after_n: null, min_participants: 2 },
        auction: null, counts: { registrations_confirmed: valRegIds.length }, seat_holders: valRegIds, started_at: hours(-8),
    });

    const brValId = stgId('0030', 1);
    const valR2 = [9, 10, 11, 12].map((n) => stgId('0031', n));
    const valR3 = [13, 14].map((n) => stgId('0031', n));
    const valFinal = stgId('0031', 15);
    await Bracket.create({
        _id: brValId, event_id: evValorantId, format: 'single_elim', participant_type: 'user', seeding: 'registration',
        participants: Array.from({ length: 16 }, (_, k) => ({ seed: k + 1, id: byIdx(k + 1)._id, display_name: byIdx(k + 1).profile.full_name, avatar_url: byIdx(k + 1).profile.avatar_url ?? null })),
        rounds: 4, status: 'active', generated_by: coordEsports._id,
    });
    await Match.insertMany([
        { _id: stgId('0031', 1), event_id: evValorantId, bracket_id: brValId, round: 1, slot: 0, a: sideOf(1, 1), b: sideOf(16, 16), score_a: 13, score_b: 5, winner: 'a', status: 'completed', venue: 'Station A', advances_to: { match_id: valR2[0], slot: 'a' }, reported_by: coordEsports._id },
        { _id: stgId('0031', 2), event_id: evValorantId, bracket_id: brValId, round: 1, slot: 1, a: sideOf(8, 8), b: sideOf(9, 9), score_a: 13, score_b: 10, winner: 'a', status: 'completed', venue: 'Station B', advances_to: { match_id: valR2[0], slot: 'b' }, reported_by: coordEsports._id },
        { _id: stgId('0031', 3), event_id: evValorantId, bracket_id: brValId, round: 1, slot: 2, a: sideOf(4, 4), b: sideOf(13, 13), score_a: 13, score_b: 9, winner: 'a', status: 'completed', venue: 'Station C', advances_to: { match_id: valR2[1], slot: 'a' }, reported_by: coordEsports._id },
        { _id: stgId('0031', 4), event_id: evValorantId, bracket_id: brValId, round: 1, slot: 3, a: sideOf(5, 5), b: sideOf(12, 12), score_a: 11, score_b: 13, winner: 'b', status: 'completed', venue: 'Station D', advances_to: { match_id: valR2[1], slot: 'b' }, reported_by: coordEsports._id },
        { _id: stgId('0031', 5), event_id: evValorantId, bracket_id: brValId, round: 1, slot: 4, a: sideOf(2, 2), b: sideOf(15, 15), score_a: 13, score_b: 6, winner: 'a', status: 'completed', venue: 'Station A', advances_to: { match_id: valR2[2], slot: 'a' }, reported_by: coordEsports._id },
        { _id: stgId('0031', 6), event_id: evValorantId, bracket_id: brValId, round: 1, slot: 5, a: sideOf(7, 7), b: sideOf(10, 10), score_a: 13, score_b: 11, winner: 'a', status: 'completed', venue: 'Station B', advances_to: { match_id: valR2[2], slot: 'b' }, reported_by: coordEsports._id },
        { _id: stgId('0031', 7), event_id: evValorantId, bracket_id: brValId, round: 1, slot: 6, a: sideOf(3, 3), b: sideOf(14, 14), score_a: 13, score_b: 4, winner: 'a', status: 'completed', venue: 'Station C', advances_to: { match_id: valR2[3], slot: 'a' }, reported_by: coordEsports._id },
        { _id: stgId('0031', 8), event_id: evValorantId, bracket_id: brValId, round: 1, slot: 7, a: sideOf(6, 6), b: sideOf(11, 11), score_a: 13, score_b: 8, winner: 'a', status: 'completed', venue: 'Station D', advances_to: { match_id: valR2[3], slot: 'b' }, reported_by: coordEsports._id },
        { _id: valR2[0], event_id: evValorantId, bracket_id: brValId, round: 2, slot: 0, a: sideOf(1, 1), b: sideOf(8, 8), score_a: 13, score_b: 9, winner: 'a', status: 'completed', venue: 'Main Stage A', advances_to: { match_id: valR3[0], slot: 'a' }, reported_by: coordEsports._id },
        { _id: valR2[1], event_id: evValorantId, bracket_id: brValId, round: 2, slot: 1, a: sideOf(4, 4), b: sideOf(12, 12), score_a: 10, score_b: 13, winner: 'b', status: 'completed', venue: 'Main Stage B', advances_to: { match_id: valR3[0], slot: 'b' }, reported_by: coordEsports._id },
        { _id: valR2[2], event_id: evValorantId, bracket_id: brValId, round: 2, slot: 2, a: sideOf(2, 2), b: sideOf(7, 7), score_a: 13, score_b: 8, winner: 'a', status: 'completed', venue: 'Main Stage A', advances_to: { match_id: valR3[1], slot: 'a' }, reported_by: coordEsports._id },
        { _id: valR2[3], event_id: evValorantId, bracket_id: brValId, round: 2, slot: 3, a: sideOf(3, 3), b: sideOf(6, 6), score_a: 13, score_b: 11, winner: 'a', status: 'completed', venue: 'Main Stage B', advances_to: { match_id: valR3[1], slot: 'b' }, reported_by: coordEsports._id },
        { _id: valR3[0], event_id: evValorantId, bracket_id: brValId, round: 3, slot: 0, a: sideOf(1, 1), b: sideOf(12, 12), score_a: null, score_b: null, winner: null, status: 'scheduled', scheduled_at: hours(2), venue: 'Main Stage A', advances_to: { match_id: valFinal, slot: 'a' }, reported_by: null },
        { _id: valR3[1], event_id: evValorantId, bracket_id: brValId, round: 3, slot: 1, a: sideOf(2, 2), b: sideOf(3, 3), score_a: null, score_b: null, winner: null, status: 'scheduled', scheduled_at: hours(3), venue: 'Main Stage B', advances_to: { match_id: valFinal, slot: 'b' }, reported_by: null },
        { _id: valFinal, event_id: evValorantId, bracket_id: brValId, round: 4, slot: 0, a: null, b: null, score_a: null, score_b: null, winner: null, status: 'scheduled', scheduled_at: hours(5), venue: 'Main Stage A', advances_to: null, reported_by: null },
    ]);

    const valSemifinalists = new Set([1, 2, 3, 12]);
    const valQflosers = new Set([4, 6, 7, 8]);
    const valOrdered = [1, 3, 2, 12, 6, 4, 8, 7, 5, 10, 9, 13, 11, 15, 16, 14];
    await LeaderboardEntry.insertMany(valOrdered.map((idx, r) => {
        const isSf = valSemifinalists.has(idx);
        const isQf = valQflosers.has(idx);
        const rw = isSf ? 26 - r : isQf ? 20 - (r % 4) : 11 - (r % 6);
        const hs = Number((38 - r * 1.1).toFixed(1));
        const norm = Math.max(120, 1000 - r * 55);
        const inv = idx <= 8 ? 50 : 0;
        return {
            _id: stgId('0032', idx), event_id: evValorantId,
            participant: { type: 'user', id: byIdx(idx)._id, display_name: byIdx(idx).profile.full_name, avatar_url: byIdx(idx).profile.avatar_url ?? null },
            registration_id: valRegIds[idx - 1],
            raw: { rounds_won: rw, headshot_pct: hs }, raw_score: rw * 10 + hs * 2,
            normalized_score: norm, invested_points: inv, final_score: norm + inv,
            stats: { played: isSf || isQf ? 2 : 1, won: isSf ? 2 : isQf ? 1 : 0, lost: isSf ? 0 : 1, drawn: 0, round_reached: isSf ? 3 : isQf ? 2 : 1, fails: null, eliminated: !isSf },
            rank: r + 1, previous_rank: Math.min(16, Math.max(1, r + (r % 2 === 0 ? 2 : 0))),
            last_scored_at: hours(-1), scored_by: coordEsports._id,
        };
    }));
    await LeaderboardSnapshot.create({
        _id: stgId('0033', 1), event_id: evValorantId, taken_at: hours(-1), reason: 'score_update', frozen: false,
        ranks: valOrdered.map((idx, r) => ({ participant_id: byIdx(idx)._id, rank: r + 1, final_score: Math.max(120, 1000 - r * 55) + (idx <= 8 ? 50 : 0) })),
    });

    // =========================================================================
    // EVENT 2: Spree Futsal Auction League (ALL — LIVE Auction: 4 Teams, 12 Lots)
    // =========================================================================
    const futsalTeams = [
        { idx: 1, name: 'B-Dome Blitzers', capIdx: 1, code: 'STGBLT01', spent: 540, bought: [5, 9] },
        { idx: 2, name: 'Zuari Strikers', capIdx: 2, code: 'STGZUA02', spent: 470, bought: [6, 10] },
        { idx: 3, name: 'SAC Midnight FC', capIdx: 3, code: 'STGSAC03', spent: 260, bought: [7] },
        { idx: 4, name: 'Vasco Vipers', capIdx: 4, code: 'STGVAS04', spent: 0, bought: [] },
    ];
    const futsalRegIds: string[] = [];
    await FormSubmission.insertMany(Array.from({ length: 24 }, (_, k) => {
        const i = k + 1;
        const regId = stgId('0021', i);
        futsalRegIds.push(regId);
        const isCap = i <= 4;
        const ownerTeam = futsalTeams.find((t) => t.capIdx === i || t.bought.includes(i));
        return {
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
        };
    }));

    await Event.create({
        _id: evFutsalId, slug: 'spree-futsal-auction-league',
        title: 'Spree Futsal Auction League',
        description: '4 franchise captains, 1,000-point purses, live bidding war! Watch players go under the hammer tonight before kickoff on SAC Floodlight Turf.',
        cover_media_url: gallery['futsal-match.jpg'].url, category: 'leagues', type: 'ALL', domain: 'sports',
        tags: ['futsal', 'auction', 'spree', 'football'], status: 'upcoming', visibility: 'public',
        start_at: days(3), end_at: days(6), venue: 'SAC Floodlight Futsal Court',
        registration: { opens_at: days(-10), closes_at: days(1), roster_finalizes_at: days(2), form_id: formFutsalId, max_participants: 40, waitlist_enabled: true, requires_approval: false },
        teaming: { is_teamed: true, team_size_min: 3, team_size_max: 7, max_teams: 4, captain_application_required: true },
        rules_summary: '5-a-side rolling subs, 20-minute halves. Every franchise must draft at least 1 goalkeeper.',
        awards: [{ place: 1, title: 'League Champions', description: 'Trophy + 300 Points each' }, { place: 2, title: 'Finalists', description: '200 Points each' }, { place: 3, title: 'Golden Boot', description: '150 Points' }],
        contacts: [{ user_id: coordSports._id, display_name: coordSports.profile.full_name, role_label: 'Sports Coordinator', contact: 'support@bgec.in' }],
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
    // EVENT 3: Ongoing Badminton Round-Robin (6 players, 15 fixtures!)
    // =========================================================================
    const badPlayers = [2, 8, 14, 18, 22, 6];
    const badRegIds = badPlayers.map((_, k) => stgId('0022', k + 1));
    await FormSubmission.insertMany(badPlayers.map((uIdx, k) => ({
        _id: badRegIds[k], form_id: formBadmintonId, form_version: 1, owner: { type: 'event', id: evBadmintonId },
        user: snap(uIdx), answers: { handedness: k === 2 ? 'left' : 'right' }, files: [],
        context: { event: { role: 'solo', team_id: null, team_visibility: 'open', base_price: null, captain_application: { status: 'none', reviewed_by: null, reviewed_at: null, note: null }, attended: true } },
        status: 'confirmed', status_history: [{ from: 'draft', to: 'confirmed', by: byIdx(uIdx)._id, at: days(-7) }],
        submitted_at: days(-7), confirmed_at: days(-7),
    })));

    await Event.create({
        _id: evBadmintonId, slug: 'bgsc-badminton-round-robin-league',
        title: 'BGSC Badminton Singles Round-Robin',
        description: 'Every player faces every other player in best-of-3 sets to 21 inside SAC Indoor Courts. 10 fixtures completed, final round this evening!',
        cover_media_url: gallery['badminton-court.jpg'].url, category: 'leagues', type: 'LE', domain: 'sports',
        tags: ['badminton', 'round-robin', 'sac', 'sports'], status: 'ongoing', visibility: 'public',
        start_at: days(-2), end_at: days(2), venue: 'SAC Indoor Badminton Courts 1-3',
        registration: { opens_at: days(-12), closes_at: days(-3), roster_finalizes_at: null, form_id: formBadmintonId, max_participants: 8, waitlist_enabled: false, requires_approval: false },
        teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
        rules_summary: 'BWF 21-point rally scoring. 3 pts per match win, tiebreak by point differential.',
        awards: [{ place: 1, title: 'Court Champion', description: '250 Points' }, { place: 2, title: 'Runner-Up', description: '175 Points' }, { place: 3, title: '3rd Place', description: '125 Points' }],
        contacts: [{ user_id: coordSports._id, display_name: coordSports.profile.full_name, role_label: 'Badminton Lead', contact: 'support@bgec.in' }],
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
    const rrPairs: [number, number, number, number, number, number | null, number | null][] = [
        [1, 0, 1, 6, 1, 21, 14], [1, 1, 2, 5, 2, 21, 17], [1, 2, 3, 4, 3, 19, 21],
        [2, 0, 1, 5, 4, 21, 12], [2, 1, 6, 4, 5, 16, 21], [2, 2, 2, 3, 6, 21, 18],
        [3, 0, 1, 4, 7, 21, 19], [3, 1, 5, 3, 8, 15, 21], [3, 2, 6, 2, 9, 14, 21],
        [4, 0, 1, 3, 10, 21, 16], [4, 1, 4, 2, 11, null, null], [4, 2, 5, 6, 12, null, null],
        [5, 0, 1, 2, 13, null, null], [5, 1, 3, 6, 14, null, null], [5, 2, 4, 5, 15, null, null],
    ];
    await Match.insertMany(rrPairs.map(([round, slot, sa, sb, mNum, scA, scB]) => ({
        _id: stgId('0034', mNum), event_id: evBadmintonId, bracket_id: brBadId, round, slot,
        a: sideOf(sa, badPlayers[sa - 1]), b: sideOf(sb, badPlayers[sb - 1]),
        score_a: scA, score_b: scB, winner: scA === null ? null : scA > scB! ? 'a' : 'b',
        status: scA === null ? 'scheduled' : 'completed',
        scheduled_at: scA === null ? hours(round) : hours(-round * 4),
        venue: `Court ${(slot % 3) + 1}`, advances_to: null, reported_by: scA === null ? null : coordSports._id,
    })));
    const badStats = [{ k: 0, w: 4, l: 0, sets: 8, norm: 1000 }, { k: 1, w: 3, l: 0, sets: 6, norm: 810 }, { k: 3, w: 2, l: 1, sets: 5, norm: 620 }, { k: 2, w: 1, l: 3, sets: 3, norm: 410 }, { k: 4, w: 0, l: 3, sets: 1, norm: 190 }, { k: 5, w: 0, l: 3, sets: 1, norm: 160 }];
    await LeaderboardEntry.insertMany(badStats.map((bs, r) => ({
        _id: stgId('0035', r + 1), event_id: evBadmintonId,
        participant: { type: 'user', id: byIdx(badPlayers[bs.k])._id, display_name: byIdx(badPlayers[bs.k]).profile.full_name, avatar_url: byIdx(badPlayers[bs.k]).profile.avatar_url ?? null },
        registration_id: badRegIds[bs.k],
        raw: { wins: bs.w, sets_won: bs.sets }, raw_score: bs.w * 10 + bs.sets * 2, normalized_score: bs.norm, invested_points: 0, final_score: bs.norm,
        stats: { played: bs.w + bs.l, won: bs.w, lost: bs.l, drawn: 0, round_reached: null, fails: null, eliminated: false },
        rank: r + 1, previous_rank: r + 1, last_scored_at: hours(-2), scored_by: coordSports._id,
    })));

    // =========================================================================
    // EVENT 4: Upcoming FitSoc 5K Run (42 confirmed + 6 waitlisted!)
    // =========================================================================
    const runConfirmedIds: string[] = [];
    await FormSubmission.insertMany(Array.from({ length: 48 }, (_, k) => {
        const uIdx = k + 25;
        const regId = stgId('0023', k + 1);
        const isWaitlist = k >= 42;
        if (!isWaitlist) runConfirmedIds.push(regId);
        return {
            _id: regId, form_id: formRunId, form_version: 1, owner: { type: 'event', id: evRunId },
            user: snap(uIdx), answers: { tshirt_size: ['s', 'm', 'l', 'xl'][k % 4] }, files: [],
            context: { event: { role: 'solo', team_id: null, team_visibility: 'open', base_price: null, captain_application: { status: 'none', reviewed_by: null, reviewed_at: null, note: null }, attended: null } },
            status: isWaitlist ? 'waitlisted' : 'confirmed', waitlist_position: isWaitlist ? k - 41 : null,
            status_history: [{ from: 'draft', to: isWaitlist ? 'waitlisted' : 'confirmed', by: byIdx(uIdx)._id, at: days(-2) }],
            submitted_at: days(-2), confirmed_at: isWaitlist ? null : days(-2),
        };
    }));

    await Event.create({
        _id: evRunId, slug: 'goa-dawn-5k-fitsoc-run',
        title: 'Goa Dawn 5K FitSoc Run',
        description: 'Early morning 5K around the B-Dome, Academic Block & Hostel Loop. Pacers for 22m, 26m, and 30m groups plus cold electrolyte counter at the finish line.',
        cover_media_url: gallery['running-track.jpg'].url, category: 'fitsoc', type: 'LE', domain: 'fitness',
        tags: ['running', 'fitsoc', '5k', 'campus'], status: 'upcoming', visibility: 'public',
        start_at: days(5), end_at: days(5.2), venue: 'B-Dome Main Gate, BITS Goa',
        registration: { opens_at: days(-4), closes_at: days(4), roster_finalizes_at: null, form_id: formRunId, max_participants: 150, waitlist_enabled: true, requires_approval: false },
        teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
        rules_summary: 'Bib pickup starts at 5:45 AM. Flag-off strictly at 6:15 AM.',
        awards: [{ place: 1, title: 'Fastest Finisher', description: '250 Points + FitSoc Medal' }, { place: 2, title: 'Runner-Up', description: '175 Points' }, { place: 3, title: '3rd Place', description: '125 Points' }],
        contacts: [{ user_id: coordSports._id, display_name: coordSports.profile.full_name, role_label: 'FitSoc Lead', contact: 'support@bgec.in' }],
        created_by: coordSports._id, core_admins: [coordSports._id, founder._id],
        points_pool: { participation: 40, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
        scoring: { parameters: [{ key: 'finish_seconds', label: 'Finish Time (sec)', kind: 'int', weight: -1 }], normalization: { lower: 0, upper: 1000 } },
        leaderboard: { format: 'points_table', elim_after_n: null, min_participants: 2 },
        auction: null, counts: { registrations_confirmed: runConfirmedIds.length }, seat_holders: runConfirmedIds,
    });

    // =========================================================================
    // EVENT 5: Past CS2 Wingman Cup (COMPLETED 8-player bracket!)
    // =========================================================================
    const csPlayers = [3, 1, 14, 17, 6, 11, 15, 21];
    const csRegIds = csPlayers.map((_, k) => stgId('0024', k + 1));
    await FormSubmission.insertMany(csPlayers.map((uIdx, k) => ({
        _id: csRegIds[k], form_id: formCs2Id, form_version: 1, owner: { type: 'event', id: evCs2Id },
        user: snap(uIdx), answers: { steam_profile: `steamcommunity.com/id/${byIdx(uIdx).username}` }, files: [],
        context: { event: { role: 'solo', team_id: null, team_visibility: 'open', base_price: null, captain_application: { status: 'none', reviewed_by: null, reviewed_at: null, note: null }, attended: true } },
        status: 'confirmed', status_history: [{ from: 'draft', to: 'confirmed', by: byIdx(uIdx)._id, at: days(-18) }],
        submitted_at: days(-18), confirmed_at: days(-18),
    })));
    await Event.create({
        _id: evCs2Id, slug: 'bgec-cs2-wingman-cup',
        title: 'BGEC CS2 Wingman Cup',
        description: 'Completed 8-player CS2 LAN cup across Inferno, Nuke, and Overpass. Rohan Kulkarni clinched the trophy in a 9-7 overtime final!',
        cover_media_url: gallery['gaming-setup.jpg'].url, category: 'bgec', type: 'LE', domain: 'esports',
        tags: ['cs2', 'esports', 'bgec', 'completed'], status: 'past', visibility: 'public',
        start_at: days(-14), end_at: days(-12), venue: 'CC Lab 2, BITS Goa',
        registration: { opens_at: days(-25), closes_at: days(-15), roster_finalizes_at: null, form_id: formCs2Id, max_participants: 32, waitlist_enabled: false, requires_approval: false },
        teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
        rules_summary: 'MR8 Wingman, overtime enabled.',
        awards: [{ place: 1, title: 'Wingman Champion', description: '300 Points' }, { place: 2, title: 'Finalist', description: '200 Points' }, { place: 3, title: '3rd Place', description: '150 Points' }],
        contacts: [{ user_id: coordEsports._id, display_name: coordEsports.profile.full_name, role_label: 'Esports Coordinator', contact: 'support@bgec.in' }],
        created_by: coordEsports._id, core_admins: [coordEsports._id, founder._id],
        points_pool: { participation: 50, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
        scoring: { parameters: [{ key: 'kills', label: 'Total Kills', kind: 'int', weight: 5 }], normalization: { lower: 0, upper: 1000 } },
        leaderboard: { format: 'single_elim', elim_after_n: null, min_participants: 2 },
        auction: null, counts: { registrations_confirmed: csRegIds.length }, seat_holders: csRegIds, started_at: days(-14), completed_at: days(-12),
    });
    const brCsId = stgId('0030', 3);
    const csSf1 = stgId('0036', 5), csSf2 = stgId('0036', 6), csFinal = stgId('0036', 7);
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
    await LeaderboardEntry.insertMany(csPlayers.map((uIdx, r) => ({
        _id: stgId('0037', r + 1), event_id: evCs2Id,
        participant: { type: 'user', id: byIdx(uIdx)._id, display_name: byIdx(uIdx).profile.full_name, avatar_url: byIdx(uIdx).profile.avatar_url ?? null },
        registration_id: csRegIds[r], raw: { kills: 42 - r * 4 }, raw_score: (42 - r * 4) * 5, normalized_score: 1000 - r * 115, invested_points: 0, final_score: 1000 - r * 115,
        stats: { played: r < 2 ? 3 : r < 4 ? 2 : 1, won: r === 0 ? 3 : r === 1 ? 2 : r < 4 ? 1 : 0, lost: r === 0 ? 0 : 1, drawn: 0, round_reached: r < 2 ? 3 : r < 4 ? 2 : 1, fails: null, eliminated: r !== 0 },
        rank: r + 1, previous_rank: r + 1, last_scored_at: days(-12), scored_by: founder._id,
    })));

    // =========================================================================
    // EVENT 6: Past Spree 3v3 Streetball Knockout (DLL — 4 Teams + Bracket!)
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
        cover_media_url: gallery['basketball-court.jpg'].url, category: 'leagues', type: 'DLL', domain: 'sports',
        tags: ['basketball', '3v3', 'teamed', 'spree'], status: 'past', visibility: 'public',
        start_at: days(-20), end_at: days(-19), venue: 'SAC Outdoor Basketball Court',
        registration: { opens_at: days(-30), closes_at: days(-21), roster_finalizes_at: days(-20.5), form_id: formStreetballId, max_participants: 24, waitlist_enabled: false, requires_approval: false },
        teaming: { is_teamed: true, team_size_min: 3, team_size_max: 3, max_teams: 8, captain_application_required: false },
        rules_summary: 'FIBA 3x3 rules: first to 21 points or highest score at 10 minutes.',
        awards: [{ place: 1, title: 'Streetball Kings', description: '300 Points each' }, { place: 2, title: 'Finalists', description: '200 Points each' }],
        contacts: [{ user_id: coordLeagues._id, display_name: coordLeagues.profile.full_name, role_label: 'Leagues Coordinator', contact: 'support@bgec.in' }],
        created_by: coordLeagues._id, core_admins: [coordLeagues._id, founder._id],
        points_pool: { participation: 50, podium_multipliers: [3, 2], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
        scoring: { parameters: [{ key: 'points_scored', label: 'Points Scored', kind: 'int', weight: 2 }], normalization: { lower: 0, upper: 1000 } },
        leaderboard: { format: 'single_elim', elim_after_n: null, min_participants: 2 },
        auction: null, counts: { registrations_confirmed: sbRegIds.length }, seat_holders: sbRegIds, started_at: days(-20), completed_at: days(-19),
    });
    const brSbId = stgId('0030', 4), sbFinal = stgId('0038', 3);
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
    await LeaderboardEntry.insertMany(sbTeams.map((t, r) => ({
        _id: stgId('0039', r + 1), event_id: evStreetballId,
        participant: { type: 'team', id: stgId('0045', r + 1), display_name: t.name, avatar_url: null }, registration_id: null,
        raw: { points_scored: 42 - r * 8 }, raw_score: (42 - r * 8) * 2, normalized_score: 1000 - r * 230, invested_points: 0, final_score: 1000 - r * 230,
        stats: { played: r < 2 ? 2 : 1, won: r === 0 ? 2 : r === 1 ? 1 : 0, lost: r === 0 ? 0 : 1, drawn: 0, round_reached: r < 2 ? 2 : 1, fails: null, eliminated: r !== 0 },
        rank: r + 1, previous_rank: r + 1, last_scored_at: days(-19), scored_by: coordLeagues._id,
    })));

    // =========================================================================
    // EVENT 7: Ongoing Chess Blitz Survival (`elim_after_n: 2` — 16 players!)
    // =========================================================================
    const chessPlayers = [13, 5, 11, 21, 15, 7, 18, 22, 30, 35, 40, 45, 50, 55, 60, 65];
    const chessRegIds = chessPlayers.map((_, k) => stgId('0026', k + 1));
    await FormSubmission.insertMany(chessPlayers.map((uIdx, k) => ({
        _id: chessRegIds[k], form_id: formChessId, form_version: 1, owner: { type: 'event', id: evChessId },
        user: snap(uIdx), answers: { lichess_handle: byIdx(uIdx).username }, files: [],
        context: { event: { role: 'solo', team_id: null, team_visibility: 'open', base_price: null, captain_application: { status: 'none', reviewed_by: null, reviewed_at: null, note: null }, attended: true } },
        status: 'confirmed', status_history: [{ from: 'draft', to: 'confirmed', by: byIdx(uIdx)._id, at: days(-4) }],
        submitted_at: days(-4), confirmed_at: days(-4),
    })));
    await Event.create({
        _id: evChessId, slug: 'bdome-chess-blitz-survival',
        title: 'B-Dome Chess Blitz Survival (2-Strikes)',
        description: '3+0 Blitz survival arena — lose twice and you are eliminated! 8 players remain alive heading into Round 5.',
        cover_media_url: gallery['chess-blitz.jpg'].url, category: 'general', type: 'LE', domain: 'general',
        tags: ['chess', 'blitz', 'survival'], status: 'ongoing', visibility: 'public',
        start_at: hours(-4), end_at: hours(8), venue: 'D-Wing Seminar Hall',
        registration: { opens_at: days(-8), closes_at: hours(-5), roster_finalizes_at: null, form_id: formChessId, max_participants: 32, waitlist_enabled: false, requires_approval: false },
        teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
        rules_summary: 'FIDE 3+0 blitz rules. 2 losses eliminate a player.',
        awards: [{ place: 1, title: 'Blitz Survivor', description: '200 Points' }],
        contacts: [{ user_id: core1._id, display_name: core1.profile.full_name, role_label: 'Chess Core', contact: 'support@bgec.in' }],
        created_by: core1._id, core_admins: [core1._id, founder._id],
        points_pool: { participation: 30, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
        scoring: { parameters: [{ key: 'wins', label: 'Wins', kind: 'int', weight: 10 }], normalization: { lower: 0, upper: 1000 } },
        leaderboard: { format: 'elim_after_n', elim_after_n: 2, min_participants: 2 },
        auction: null, counts: { registrations_confirmed: chessRegIds.length }, seat_holders: chessRegIds, started_at: hours(-4),
    });
    await LeaderboardEntry.insertMany(chessPlayers.map((uIdx, k) => {
        const fails = k < 4 ? 0 : k < 8 ? 1 : 2;
        const wins = Math.max(0, 5 - Math.floor(k / 3));
        const norm = Math.max(80, 1000 - k * 58);
        return {
            _id: stgId('003a', k + 1), event_id: evChessId,
            participant: { type: 'user', id: byIdx(uIdx)._id, display_name: byIdx(uIdx).profile.full_name, avatar_url: byIdx(uIdx).profile.avatar_url ?? null },
            registration_id: chessRegIds[k], raw: { wins }, raw_score: wins * 10, normalized_score: norm, invested_points: 0, final_score: norm,
            stats: { played: wins + fails, won: wins, lost: fails, drawn: 0, round_reached: null, fails, eliminated: fails >= 2 },
            rank: k + 1, previous_rank: k + 1, last_scored_at: hours(-1), scored_by: core1._id,
        };
    }));

    // =========================================================================
    // EVENT 11: Ongoing BGEC FIFA 26 Knockout (8-player active bracket!)
    // =========================================================================
    const fifaPlayers = [6, 23, 12, 17, 29, 34, 41, 52];
    const fifaRegIds = fifaPlayers.map((_, k) => stgId('0027', k + 1));
    await FormSubmission.insertMany(fifaPlayers.map((uIdx, k) => ({
        _id: fifaRegIds[k], form_id: formFifaId, form_version: 1, owner: { type: 'event', id: evFifaId },
        user: snap(uIdx), answers: { ea_id: byIdx(uIdx).username }, files: [],
        context: { event: { role: 'solo', team_id: null, team_visibility: 'open', base_price: null, captain_application: { status: 'none', reviewed_by: null, reviewed_at: null, note: null }, attended: true } },
        status: 'confirmed', status_history: [{ from: 'draft', to: 'confirmed', by: byIdx(uIdx)._id, at: days(-3) }],
        submitted_at: days(-3), confirmed_at: days(-3),
    })));
    await Event.create({
        _id: evFifaId, slug: 'bgec-fifa-26-campus-knockout',
        title: 'BGEC FIFA 26 Campus Knockout',
        description: 'PS5 DualSense 1v1 knockout cup in SAC TV Room. Quarterfinals completed — Semifinals kick off right after dinner!',
        cover_media_url: gallery['football-pitch.jpg'].url, category: 'bgec', type: 'LE', domain: 'esports',
        tags: ['fifa', 'ps5', 'bgec', 'esports'], status: 'ongoing', visibility: 'public',
        start_at: hours(-5), end_at: hours(10), venue: 'SAC TV Lounge (PS5 Stations 1-4)',
        registration: { opens_at: days(-9), closes_at: hours(-6), roster_finalizes_at: null, form_id: formFifaId, max_participants: 16, waitlist_enabled: false, requires_approval: false },
        teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
        rules_summary: '6-minute halves, Tactical Defending, any club team allowed.',
        awards: [{ place: 1, title: 'FIFA Campus Champ', description: '250 Points' }, { place: 2, title: 'Finalist', description: '150 Points' }],
        contacts: [{ user_id: byIdx(6)._id, display_name: byIdx(6).profile.full_name, role_label: 'FIFA Lead', contact: 'support@bgec.in' }],
        created_by: coordEsports._id, core_admins: [coordEsports._id, founder._id],
        points_pool: { participation: 40, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: true, investment_cap: 150 },
        scoring: { parameters: [{ key: 'goals', label: 'Goals Scored', kind: 'int', weight: 10 }], normalization: { lower: 0, upper: 1000 } },
        leaderboard: { format: 'single_elim', elim_after_n: null, min_participants: 2 },
        auction: null, counts: { registrations_confirmed: fifaRegIds.length }, seat_holders: fifaRegIds, started_at: hours(-5),
    });
    const brFifaId = stgId('0030', 5), fSf1 = stgId('003b', 5), fSf2 = stgId('003b', 6), fFinal = stgId('003b', 7);
    await Bracket.create({
        _id: brFifaId, event_id: evFifaId, format: 'single_elim', participant_type: 'user', seeding: 'registration',
        participants: fifaPlayers.map((uIdx, k) => ({ seed: k + 1, id: byIdx(uIdx)._id, display_name: byIdx(uIdx).profile.full_name, avatar_url: byIdx(uIdx).profile.avatar_url ?? null })),
        rounds: 3, status: 'active', generated_by: coordEsports._id,
    });
    await Match.insertMany([
        { _id: stgId('003b', 1), event_id: evFifaId, bracket_id: brFifaId, round: 1, slot: 0, a: sideOf(1, fifaPlayers[0]), b: sideOf(8, fifaPlayers[7]), score_a: 4, score_b: 1, winner: 'a', status: 'completed', venue: 'PS5 #1', advances_to: { match_id: fSf1, slot: 'a' }, reported_by: coordEsports._id },
        { _id: stgId('003b', 2), event_id: evFifaId, bracket_id: brFifaId, round: 1, slot: 1, a: sideOf(4, fifaPlayers[3]), b: sideOf(5, fifaPlayers[4]), score_a: 2, score_b: 3, winner: 'b', status: 'completed', venue: 'PS5 #2', advances_to: { match_id: fSf1, slot: 'b' }, reported_by: coordEsports._id },
        { _id: stgId('003b', 3), event_id: evFifaId, bracket_id: brFifaId, round: 1, slot: 2, a: sideOf(2, fifaPlayers[1]), b: sideOf(7, fifaPlayers[6]), score_a: 3, score_b: 2, winner: 'a', status: 'completed', venue: 'PS5 #3', advances_to: { match_id: fSf2, slot: 'a' }, reported_by: coordEsports._id },
        { _id: stgId('003b', 4), event_id: evFifaId, bracket_id: brFifaId, round: 1, slot: 3, a: sideOf(3, fifaPlayers[2]), b: sideOf(6, fifaPlayers[5]), score_a: 5, score_b: 0, winner: 'a', status: 'completed', venue: 'PS5 #4', advances_to: { match_id: fSf2, slot: 'b' }, reported_by: coordEsports._id },
        { _id: fSf1, event_id: evFifaId, bracket_id: brFifaId, round: 2, slot: 0, a: sideOf(1, fifaPlayers[0]), b: sideOf(5, fifaPlayers[4]), score_a: null, score_b: null, winner: null, status: 'scheduled', scheduled_at: hours(1), venue: 'Main TV', advances_to: { match_id: fFinal, slot: 'a' }, reported_by: null },
        { _id: fSf2, event_id: evFifaId, bracket_id: brFifaId, round: 2, slot: 1, a: sideOf(2, fifaPlayers[1]), b: sideOf(3, fifaPlayers[2]), score_a: null, score_b: null, winner: null, status: 'scheduled', scheduled_at: hours(2), venue: 'Main TV', advances_to: { match_id: fFinal, slot: 'b' }, reported_by: null },
        { _id: fFinal, event_id: evFifaId, bracket_id: brFifaId, round: 3, slot: 0, a: null, b: null, score_a: null, score_b: null, winner: null, status: 'scheduled', scheduled_at: hours(4), venue: 'Main TV', advances_to: null, reported_by: null },
    ]);

    // =========================================================================
    // EVENT 12: Past Cricket Premier Auction (FINISHED Auction w/ 4 Teams & 8 Sold Lots!)
    // =========================================================================
    const cricTeams = [
        { idx: 1, name: 'Goa Gladiators', capIdx: 12, code: 'STGCRI01', bought: [70, 71] },
        { idx: 2, name: 'Zuari Royals', capIdx: 19, code: 'STGCRI02', bought: [72, 73] },
        { idx: 3, name: 'B-Dome XI', capIdx: 23, code: 'STGCRI03', bought: [74, 75] },
        { idx: 4, name: 'Hostel Titans', capIdx: 31, code: 'STGCRI04', bought: [76, 77] },
    ];
    const cricPool = [12, 19, 23, 31, 70, 71, 72, 73, 74, 75, 76, 77];
    const cricRegIds = cricPool.map((_, k) => stgId('0028', k + 1));
    await FormSubmission.insertMany(cricPool.map((uIdx, k) => ({
        _id: cricRegIds[k], form_id: formCricketId, form_version: 1, owner: { type: 'event', id: evCricketAuctionId },
        user: snap(uIdx), answers: { role_pref: ['bat', 'bowl', 'all'][k % 3] }, files: [],
        context: { event: { role: k < 4 ? 'captain' : 'member', team_id: stgId('0046', (k < 4 ? k : Math.floor((k - 4) / 2)) + 1), team_visibility: 'closed', base_price: k < 4 ? null : 150, captain_application: { status: k < 4 ? 'approved' : 'none', reviewed_by: k < 4 ? founder._id : null, reviewed_at: k < 4 ? days(-35) : null, note: null }, attended: true } },
        status: 'confirmed', status_history: [{ from: 'draft', to: 'confirmed', by: byIdx(uIdx)._id, at: days(-35) }],
        submitted_at: days(-35), confirmed_at: days(-35),
    })));
    await Event.create({
        _id: evCricketAuctionId, slug: 'bits-goa-cricket-premier-auction',
        title: 'BITS Goa Cricket Premier League',
        description: 'Completed 4-franchise T10 floodlight cricket league with full player auction archive.',
        cover_media_url: gallery['cricket-match.jpg'].url, category: 'leagues', type: 'ALL', domain: 'sports',
        tags: ['cricket', 'auction', 't10', 'completed'], status: 'past', visibility: 'public',
        start_at: days(-30), end_at: days(-25), venue: 'Main Cricket Ground, BITS Goa',
        registration: { opens_at: days(-45), closes_at: days(-32), roster_finalizes_at: days(-31), form_id: formCricketId, max_participants: 48, waitlist_enabled: false, requires_approval: false },
        teaming: { is_teamed: true, team_size_min: 3, team_size_max: 11, max_teams: 4, captain_application_required: true },
        rules_summary: '10 overs per innings, powerplay first 3 overs.',
        awards: [{ place: 1, title: 'Premier League Winners', description: '350 Points each' }, { place: 2, title: 'Finalists', description: '200 Points each' }],
        contacts: [{ user_id: coordLeagues._id, display_name: coordLeagues.profile.full_name, role_label: 'Cricket Lead', contact: 'support@bgec.in' }],
        created_by: coordLeagues._id, core_admins: [coordLeagues._id, founder._id],
        points_pool: { participation: 50, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
        scoring: { parameters: [{ key: 'runs', label: 'Team Runs', kind: 'int', weight: 1 }], normalization: { lower: 0, upper: 1000 } },
        leaderboard: { format: 'round_robin', elim_after_n: null, min_participants: 2 },
        auction: { k_multiplier: 1.2, min_bid_increment: 25, bid_timer_seconds: 15, oc_override_quota: 0.4, oc_captain_override_quota: 0.4, status: 'finished', captain_user_ids: cricTeams.map((t) => byIdx(t.capIdx)._id), purse_per_team: 1000 },
        counts: { registrations_confirmed: cricRegIds.length }, seat_holders: cricRegIds, started_at: days(-30), completed_at: days(-25),
    });
    for (const t of cricTeams) {
        await Team.create({
            _id: stgId('0046', t.idx), owner: { type: 'event', id: evCricketAuctionId }, name: t.name, name_lower: t.name.toLowerCase(),
            captain_user_id: byIdx(t.capIdx)._id,
            members: [
                { user_id: byIdx(t.capIdx)._id, display_name: byIdx(t.capIdx).profile.full_name, avatar_url: byIdx(t.capIdx).profile.avatar_url ?? null, registration_id: cricRegIds[t.idx - 1], joined_at: days(-33), acquired_via: 'created' },
                ...t.bought.map((uIdx, bIdx) => ({ user_id: byIdx(uIdx)._id, display_name: byIdx(uIdx).profile.full_name, avatar_url: byIdx(uIdx).profile.avatar_url ?? null, registration_id: cricRegIds[4 + (t.idx - 1) * 2 + bIdx], joined_at: days(-31), acquired_via: 'auction' as const })),
            ],
            join_policy: 'closed', invite_code: t.code, size_min: 3, size_max: 11, status: 'locked',
            auction: { purse_total: 1000, purse_spent: 620, version: 3, applied_ops: [] },
        });
    }
    await AuctionLot.insertMany(cricPool.slice(4).map((uIdx, k) => {
        const teamIdx = Math.floor(k / 2) + 1;
        const capId = byIdx(cricTeams[teamIdx - 1].capIdx)._id;
        return {
            _id: stgId('0047', k + 1), event_id: evCricketAuctionId, player: snap(uIdx), registration_id: cricRegIds[4 + k],
            base_price: 150, order: k, status: 'sold', current_bid: 310, current_bidder: { user_id: capId, team_id: stgId('0046', teamIdx) },
            sold_to_team_id: stgId('0046', teamIdx), sold_amount: 310, closed_at: days(-31), version: 2,
            bids: [{ bid_id: stgId('0048', k + 1), bidder_user_id: capId, team_id: stgId('0046', teamIdx), amount: 310, placed_at: days(-31) }],
        };
    }));

    // =========================================================================
    // EVENTS 8, 9, 10 & 13–18 (Full Spectrum of Categories, Types & Statuses!)
    // =========================================================================
    const ttRegIds = Array.from({ length: 18 }, (_, k) => stgId('0029', k + 1));
    await FormSubmission.insertMany(ttRegIds.map((regId, k) => ({
        _id: regId, form_id: formTTId, form_version: 1, owner: { type: 'event', id: evTableTennisId },
        user: snap(k + 80), answers: { grip: k % 4 === 0 ? 'penhold' : 'shakehand' }, files: [],
        context: { event: { role: 'solo', team_id: null, team_visibility: 'open', base_price: null, captain_application: { status: 'none', reviewed_by: null, reviewed_at: null, note: null }, attended: null } },
        status: 'confirmed', status_history: [{ from: 'draft', to: 'confirmed', by: byIdx(k + 80)._id, at: days(-1) }],
        submitted_at: days(-1), confirmed_at: days(-1),
    })));

    const run10kRegIds = Array.from({ length: 25 }, (_, k) => stgId('002a', k + 1));
    await FormSubmission.insertMany(run10kRegIds.map((regId, k) => ({
        _id: regId, form_id: form10kId, form_version: 1, owner: { type: 'event', id: ev10kPastId },
        user: snap(k + 100), answers: { bib_no: String(101 + k) }, files: [],
        context: { event: { role: 'solo', team_id: null, team_visibility: 'open', base_price: null, captain_application: { status: 'none', reviewed_by: null, reviewed_at: null, note: null }, attended: true } },
        status: 'confirmed', status_history: [{ from: 'draft', to: 'confirmed', by: byIdx(k + 100)._id, at: days(-25) }],
        submitted_at: days(-25), confirmed_at: days(-25),
    })));
    await LeaderboardEntry.insertMany(run10kRegIds.map((regId, k) => ({
        _id: stgId('003c', k + 1), event_id: ev10kPastId,
        participant: { type: 'user', id: byIdx(k + 100)._id, display_name: byIdx(k + 100).profile.full_name, avatar_url: byIdx(k + 100).profile.avatar_url ?? null },
        registration_id: regId, raw: { finish_seconds: 2520 + k * 48 }, raw_score: -(2520 + k * 48),
        normalized_score: Math.max(100, 1000 - k * 36), invested_points: 0, final_score: Math.max(100, 1000 - k * 36),
        stats: { played: 1, won: k === 0 ? 1 : 0, lost: 0, drawn: 0, round_reached: null, fails: null, eliminated: false },
        rank: k + 1, previous_rank: k + 1, last_scored_at: days(-20), scored_by: coordSports._id,
    })));

    await Event.insertMany([
        {
            _id: evMixerId, slug: 'bgsc-open-game-night-mixer', title: 'BGSC Open Game Night & LAN Mixer',
            description: 'Casual Friday FIFA, Tekken 8, chess blitz boards, and board games in the SAC Lounge. Zero registration needed — just pull up!',
            cover_media_url: gallery['gaming-setup.jpg'].url, category: 'general', type: 'DE', domain: 'general',
            tags: ['mixer', 'casual', 'fifa', 'tekken'], status: 'upcoming', visibility: 'public',
            start_at: days(2), end_at: days(2.2), venue: 'SAC Common Lounge',
            registration: { opens_at: days(-2), closes_at: days(2), roster_finalizes_at: null, form_id: null, max_participants: null, waitlist_enabled: false, requires_approval: false },
            teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
            rules_summary: 'House DualSense controllers available; bring your own if you prefer.', awards: [],
            contacts: [{ user_id: founder._id, display_name: founder.profile.full_name, role_label: 'Founder', contact: 'support@bgec.in' }],
            created_by: founder._id, core_admins: [founder._id],
            points_pool: { participation: 25, podium_multipliers: [], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
            scoring: { parameters: [], normalization: { lower: 0, upper: 1000 } }, leaderboard: null, auction: null, counts: { registrations_confirmed: 0 }, seat_holders: [],
        },
        {
            _id: evCancelledId, slug: 'monsoon-midnight-marathon-cancelled', title: 'Monsoon Midnight Marathon',
            description: 'Cancelled due to coastal rain alert — rescheduled for next semester.',
            cover_media_url: gallery['running-track.jpg'].url, category: 'fitsoc', type: 'LE', domain: 'fitness',
            tags: ['running', 'fitsoc', 'cancelled'], status: 'cancelled', visibility: 'public',
            start_at: days(-3), end_at: days(-2.8), venue: 'Main Auditorium Road',
            registration: { opens_at: days(-15), closes_at: days(-4), roster_finalizes_at: null, form_id: formCancelledId, max_participants: 100, waitlist_enabled: false, requires_approval: false },
            teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
            rules_summary: 'Cancelled due to weather advisory.', awards: [],
            contacts: [{ user_id: coordSports._id, display_name: coordSports.profile.full_name, role_label: 'FitSoc Lead', contact: 'support@bgec.in' }],
            created_by: coordSports._id, core_admins: [coordSports._id, founder._id],
            points_pool: { participation: 40, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
            scoring: { parameters: [], normalization: { lower: 0, upper: 1000 } }, leaderboard: { format: 'points_table', elim_after_n: null, min_participants: 2 },
            auction: null, counts: { registrations_confirmed: 0 }, seat_holders: [], cancelled_at: days(-4),
        },
        {
            _id: evDraftId, slug: 'waves-2027-mega-esports-draft', title: 'Waves 2027 Mega Esports Auction (Draft)',
            description: 'Unpublished draft visible ONLY to Core/Coordinators/Founder in the Web Console.',
            cover_media_url: gallery['esports-lan.jpg'].url, category: 'bgec', type: 'ALL', domain: 'esports',
            tags: ['waves', 'draft', 'auction'], status: 'draft', visibility: 'unlisted',
            start_at: days(30), end_at: days(33), venue: 'Main Auditorium, BITS Goa',
            registration: { opens_at: days(10), closes_at: days(25), roster_finalizes_at: days(28), form_id: null, max_participants: 64, waitlist_enabled: true, requires_approval: false },
            teaming: { is_teamed: true, team_size_min: 5, team_size_max: 6, max_teams: 8, captain_application_required: true },
            rules_summary: 'Draft ruleset under core review.', awards: [],
            contacts: [{ user_id: coordEsports._id, display_name: coordEsports.profile.full_name, role_label: 'Esports Coordinator', contact: 'support@bgec.in' }],
            created_by: coordEsports._id, core_admins: [coordEsports._id, founder._id],
            points_pool: { participation: 100, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: true, investment_cap: 300 },
            scoring: { parameters: [{ key: 'acs', label: 'Average Combat Score', kind: 'float', weight: 1 }], normalization: { lower: 0, upper: 1000 } },
            leaderboard: { format: 'single_elim', elim_after_n: null, min_participants: 4 },
            auction: { k_multiplier: 1.5, min_bid_increment: 25, bid_timer_seconds: 15, oc_override_quota: 0.4, oc_captain_override_quota: 0.4, status: 'not_started', captain_user_ids: [], purse_per_team: 1500 },
            counts: { registrations_confirmed: 0 }, seat_holders: [],
        },
        {
            _id: evTableTennisId, slug: 'sac-table-tennis-ladder-cup', title: 'SAC Table Tennis Ladder Cup',
            description: 'Open singles ladder in SAC TT Hall — best of 5 games to 11. 18 players signed up, spots still open!',
            cover_media_url: gallery['table-tennis.jpg'].url, category: 'leagues', type: 'LE', domain: 'sports',
            tags: ['table-tennis', 'sac', 'open'], status: 'upcoming', visibility: 'public',
            start_at: days(4), end_at: days(7), venue: 'SAC Table Tennis Hall',
            registration: { opens_at: days(-5), closes_at: days(3), roster_finalizes_at: null, form_id: formTTId, max_participants: 48, waitlist_enabled: true, requires_approval: false },
            teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
            rules_summary: 'ITTF 11-point scoring, 2 serves alternating.', awards: [{ place: 1, title: 'TT Ladder #1', description: '220 Points' }],
            contacts: [{ user_id: byIdx(7)._id, display_name: byIdx(7).profile.full_name, role_label: 'TT Core', contact: 'support@bgec.in' }],
            created_by: byIdx(7)._id, core_admins: [byIdx(7)._id, founder._id],
            points_pool: { participation: 40, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
            scoring: { parameters: [{ key: 'wins', label: 'Matches Won', kind: 'int', weight: 10 }], normalization: { lower: 0, upper: 1000 } },
            leaderboard: { format: 'round_robin', elim_after_n: null, min_participants: 2 },
            auction: null, counts: { registrations_confirmed: ttRegIds.length }, seat_holders: ttRegIds,
        },
        {
            _id: evVolleyballId, slug: 'spree-volleyball-6v6-invitational', title: 'Spree Volleyball 6v6 Invitational',
            description: 'Inter-hostel 6v6 floodlight volleyball tournament. Form your 6-player hostel squad before rosters lock!',
            cover_media_url: gallery['volleyball-game.jpg'].url, category: 'leagues', type: 'DLL', domain: 'sports',
            tags: ['volleyball', 'teamed', 'spree'], status: 'upcoming', visibility: 'public',
            start_at: days(8), end_at: days(11), venue: 'SAC Volleyball Courts 1-2',
            registration: { opens_at: days(-3), closes_at: days(6), roster_finalizes_at: days(7), form_id: formVolleyId, max_participants: 72, waitlist_enabled: true, requires_approval: false },
            teaming: { is_teamed: true, team_size_min: 6, team_size_max: 8, max_teams: 8, captain_application_required: false },
            rules_summary: 'FIVB rally scoring to 25, best of 3 sets.', awards: [{ place: 1, title: 'Volleyball Champions', description: '300 Points each' }],
            contacts: [{ user_id: coordLeagues._id, display_name: coordLeagues.profile.full_name, role_label: 'Leagues Coordinator', contact: 'support@bgec.in' }],
            created_by: coordLeagues._id, core_admins: [coordLeagues._id, founder._id],
            points_pool: { participation: 50, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
            scoring: { parameters: [{ key: 'sets_won', label: 'Sets Won', kind: 'int', weight: 10 }], normalization: { lower: 0, upper: 1000 } },
            leaderboard: { format: 'single_elim', elim_after_n: null, min_participants: 2 },
            auction: null, counts: { registrations_confirmed: 0 }, seat_holders: [],
        },
        {
            _id: ev10kPastId, slug: 'fitsoc-zuari-10k-tempo-run', title: 'FitSoc Sunday Zuari 10K Tempo Run',
            description: 'Completed 10K endurance tempo run across campus & Zuari view road with 25 verified finishers.',
            cover_media_url: gallery['running-track.jpg'].url, category: 'fitsoc', type: 'LE', domain: 'fitness',
            tags: ['running', '10k', 'fitsoc', 'completed'], status: 'past', visibility: 'public',
            start_at: days(-22), end_at: days(-21.8), venue: 'Main Gate → B-Dome 10K Loop',
            registration: { opens_at: days(-35), closes_at: days(-23), roster_finalizes_at: null, form_id: form10kId, max_participants: 100, waitlist_enabled: false, requires_approval: false },
            teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
            rules_summary: 'Official FitSoc chip timing.', awards: [{ place: 1, title: '10K Finisher #1', description: '300 Points' }],
            contacts: [{ user_id: coordSports._id, display_name: coordSports.profile.full_name, role_label: 'FitSoc Lead', contact: 'support@bgec.in' }],
            created_by: coordSports._id, core_admins: [coordSports._id, founder._id],
            points_pool: { participation: 60, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
            scoring: { parameters: [{ key: 'finish_seconds', label: 'Finish Time (sec)', kind: 'int', weight: -1 }], normalization: { lower: 0, upper: 1000 } },
            leaderboard: { format: 'points_table', elim_after_n: null, min_participants: 2 },
            auction: null, counts: { registrations_confirmed: run10kRegIds.length }, seat_holders: run10kRegIds, started_at: days(-22), completed_at: days(-21.8),
        },
        {
            _id: evRocketLeagueId, slug: 'bgec-rocket-league-2v2-showmatch', title: 'BGEC Rocket League 2v2 Showmatch',
            description: 'Open campus Rocket League exhibition night on the LTC projector! Drop in with a duo partner.',
            cover_media_url: gallery['esports-lan.jpg'].url, category: 'bgec', type: 'DE', domain: 'esports',
            tags: ['rocket-league', 'esports', 'casual'], status: 'upcoming', visibility: 'public',
            start_at: days(6), end_at: days(6.2), venue: 'LTC-101 Projector Hall',
            registration: { opens_at: days(-1), closes_at: days(6), roster_finalizes_at: null, form_id: null, max_participants: null, waitlist_enabled: false, requires_approval: false },
            teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
            rules_summary: 'Best-of-3 Soccar matches, standard arenas.', awards: [],
            contacts: [{ user_id: coordEsports._id, display_name: coordEsports.profile.full_name, role_label: 'Esports Coordinator', contact: 'support@bgec.in' }],
            created_by: coordEsports._id, core_admins: [coordEsports._id, founder._id],
            points_pool: { participation: 30, podium_multipliers: [], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
            scoring: { parameters: [], normalization: { lower: 0, upper: 1000 } }, leaderboard: null, auction: null, counts: { registrations_confirmed: 0 }, seat_holders: [],
        },
        {
            _id: evFootballPastId, slug: 'hostel-cup-football-floodlights', title: 'Hostel-Cup Football Floodlights',
            description: 'Completed autumn inter-hostel 7v7 football league under the main ground floodlights.',
            cover_media_url: gallery['football-pitch.jpg'].url, category: 'leagues', type: 'LE', domain: 'sports',
            tags: ['football', 'hostel-cup', 'completed'], status: 'past', visibility: 'public',
            start_at: days(-45), end_at: days(-40), venue: 'Main Football Ground, BITS Goa',
            registration: { opens_at: days(-60), closes_at: days(-46), roster_finalizes_at: null, form_id: formFootPastId, max_participants: 120, waitlist_enabled: false, requires_approval: false },
            teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
            rules_summary: '7v7, 25-minute halves.', awards: [{ place: 1, title: 'Hostel Cup Champions', description: '300 Points' }],
            contacts: [{ user_id: byIdx(6)._id, display_name: byIdx(6).profile.full_name, role_label: 'Football Core', contact: 'support@bgec.in' }],
            created_by: coordSports._id, core_admins: [coordSports._id, founder._id],
            points_pool: { participation: 50, podium_multipliers: [3, 2, 1.5], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
            scoring: { parameters: [{ key: 'goals', label: 'Goals', kind: 'int', weight: 5 }], normalization: { lower: 0, upper: 1000 } },
            leaderboard: { format: 'points_table', elim_after_n: null, min_participants: 2 },
            auction: null, counts: { registrations_confirmed: 0 }, seat_holders: [], started_at: days(-45), completed_at: days(-40),
        },
        {
            _id: evFreshersDraftId, slug: 'bgsc-freshers-orientation-draft', title: 'BGSC Freshers Sports & Esports Orientation (Draft)',
            description: 'Upcoming freshers orientation showcase draft — hidden from public app until published.',
            cover_media_url: gallery['trophy-winners.jpg'].url, category: 'general', type: 'DE', domain: 'general',
            tags: ['freshers', 'orientation', 'draft'], status: 'draft', visibility: 'unlisted',
            start_at: days(45), end_at: days(45.3), venue: 'Main Auditorium',
            registration: { opens_at: days(35), closes_at: days(44), roster_finalizes_at: null, form_id: null, max_participants: null, waitlist_enabled: false, requires_approval: false },
            teaming: { is_teamed: false, team_size_min: null, team_size_max: null, max_teams: null, captain_application_required: false },
            rules_summary: 'Open to all incoming freshers.', awards: [],
            contacts: [{ user_id: founder._id, display_name: founder.profile.full_name, role_label: 'Founder', contact: 'support@bgec.in' }],
            created_by: founder._id, core_admins: [founder._id],
            points_pool: { participation: 25, podium_multipliers: [], sponsor_bonus: 0, investment_enabled: false, investment_cap: null },
            scoring: { parameters: [], normalization: { lower: 0, upper: 1000 } }, leaderboard: null, auction: null, counts: { registrations_confirmed: 0 }, seat_holders: [],
        },
    ]);

    // =========================================================================
    // 10 CHALLENGES + 24 PARTICIPATIONS (EVERY STATUS!)
    // =========================================================================
    const challengeCatalog = [
        { i: 1, slug: 'sub-25-bdome-5k', title: 'Sub-25 B-Dome 5K Sprint', desc: 'Complete a verified 5 km run around the BITS Goa campus loop in under 25 minutes.', domain: 'sports' as const, kind: 'physical' as const, diff: 'hard' as const, pts: 180, hof: true, status: 'active' as const, loc: { name: 'B-Dome Campus Loop', details: 'Start & finish at B-Dome archway' }, tags: ['running', 'fitsoc', '5k'] },
        { i: 2, slug: 'valorant-clutch-clip-week', title: 'Valorant 1v3 Clutch Highlight', desc: 'Pull off a 1v3 (or better) clutch in Competitive or Premier and drop the unlisted clip URL.', domain: 'esports' as const, kind: 'digital' as const, diff: 'medium' as const, pts: 120, hof: false, status: 'active' as const, loc: null, tags: ['valorant', 'bgec', 'clutch'] },
        { i: 3, slug: 'chess-10-win-streak-blitz', title: '10-Game Blitz Streak (3+0)', desc: 'String together 10 consecutive rated 3+0 blitz wins on Lichess or Chess.com.', domain: 'general' as const, kind: 'digital' as const, diff: 'legend' as const, pts: 250, hof: true, status: 'active' as const, loc: null, tags: ['chess', 'blitz', 'legend'] },
        { i: 4, slug: 'open-source-pr-bitsplay', title: 'Ship a Campus Tooling PR', desc: 'Open a merged PR improving any BGEC / BITS Goa student club repo or documentation.', domain: 'dev' as const, kind: 'digital' as const, diff: 'easy' as const, pts: 100, hof: false, status: 'active' as const, loc: null, tags: ['dev', 'opensource', 'github'] },
        { i: 5, slug: 'sac-50-pullups-week', title: '50 Pull-Ups in One Week', desc: 'Log 50 strict pull-ups across 7 days at the SAC Gym with a FitSoc volunteer witness.', domain: 'sports' as const, kind: 'physical' as const, diff: 'medium' as const, pts: 140, hof: false, status: 'active' as const, loc: { name: 'SAC Gym Calisthenics Rig', details: 'Check in 5-8 PM' }, tags: ['fitness', 'gym', 'fitsoc'] },
        { i: 6, slug: 'autumn-cs2-aim-challenge', title: 'Autumn CS2 100-Bot Aim Sprint', desc: 'Completed seasonal challenge — sub-55s Aim Botz 100-kill benchmark.', domain: 'esports' as const, kind: 'digital' as const, diff: 'hard' as const, pts: 160, hof: false, status: 'completed' as const, loc: null, tags: ['cs2', 'aim', 'completed'] },
        { i: 7, slug: 'badminton-21-0-shutout', title: 'SAC Badminton Clean Sweep', desc: 'Win a verified singles game at SAC Indoor Courts conceding fewer than 8 points.', domain: 'sports' as const, kind: 'physical' as const, diff: 'hard' as const, pts: 175, hof: false, status: 'active' as const, loc: { name: 'SAC Badminton Courts', details: 'Witnessed by court coordinator' }, tags: ['badminton', 'sac'] },
        { i: 8, slug: 'fifa-clean-sheet-hattrick', title: 'FIFA 26 Legendary Clean Sheet', desc: 'Win an online Rivals or LAN friendly 3-0+ with zero shots on target conceded.', domain: 'esports' as const, kind: 'digital' as const, diff: 'easy' as const, pts: 90, hof: false, status: 'active' as const, loc: null, tags: ['fifa', 'bgec'] },
        { i: 9, slug: 'fitsoc-30-day-streak-legend', title: '30-Day Sunrise Movement Legend', desc: 'Log 30 consecutive days of 30+ min campus training, running, or court sports.', domain: 'sports' as const, kind: 'physical' as const, diff: 'legend' as const, pts: 300, hof: true, status: 'active' as const, loc: { name: 'BITS Goa Campus Grounds', details: 'SAC / Track / B-Dome' }, tags: ['fitness', 'streak', 'legend'] },
        { i: 10, slug: 'archived-minecraft-bdome-build', title: 'Build B-Dome in Minecraft (Archived)', desc: 'Archived seasonal build challenge to verify Archive & Restore to Draft workflow.', domain: 'dev' as const, kind: 'digital' as const, diff: 'medium' as const, pts: 150, hof: false, status: 'archived' as const, loc: null, tags: ['minecraft', 'archived'] },
    ];
    await Challenge.insertMany(challengeCatalog.map((c) => ({
        _id: chIds[c.i - 1], slug: c.slug, title: c.title, description: c.desc, domain: c.domain, kind: c.kind, difficulty: c.diff,
        tags: c.tags, award_points: c.pts, grants_hall_of_fame: c.hof,
        window: { opens_at: days(-15), closes_at: c.status === 'completed' ? days(-5) : days(25), submissions_close_at: c.status === 'completed' ? days(-4) : days(26), time_limit_minutes: null },
        location: c.loc, teaming: { enabled: false, team_size_min: null, team_size_max: null, max_teams: null },
        submission: { requires_proof: true, proof_types: ['url', 'text'], max_files: 3, auto_approve: false },
        status: c.status, counts: { accepted: 3, submitted: 2, approved: 1 }, created_by: founder._id, reviewers: [founder._id, coordSports._id, coordEsports._id],
    })));

    const partStatuses = ['approved', 'under_review', 'submitted', 'accepted', 'rejected', 'withdrawn'] as const;
    await ChallengeParticipation.insertMany(Array.from({ length: 24 }, (_, k) => {
        const ch = challengeCatalog[k % 8];
        const uIdx = (k * 5) % 90 + 2;
        const st = partStatuses[k % partStatuses.length];
        const hasSub = st === 'approved' || st === 'under_review' || st === 'submitted' || st === 'rejected';
        const hasRev = st === 'approved' || st === 'rejected';
        return {
            _id: stgId('0051', k + 1), challenge_id: chIds[ch.i - 1],
            challenge_snapshot: { title: ch.title, difficulty: ch.diff, award_points: ch.pts },
            participant: { type: 'user', id: byIdx(uIdx)._id, display_name: byIdx(uIdx).profile.full_name, avatar_url: byIdx(uIdx).profile.avatar_url ?? null },
            member_user_ids: [byIdx(uIdx)._id], status: st, accepted_at: days(-6 + (k % 5)),
            progress: { percent: hasSub ? 100 : st === 'withdrawn' ? 20 : 55, steps: [], notes: `Progress note from ${byIdx(uIdx).username}` },
            submission: hasSub ? { proofs: [{ type: 'text', value: `Verified submission proof #${k + 1} for ${ch.title}`, name: null, size_bytes: null, mime: null }], notes: 'Ready for review', submitted_at: hours(-(k + 1)), version: 1 } : null,
            review: hasRev ? { reviewer_user_id: founder._id, decision: st as 'approved' | 'rejected', reason: st === 'approved' ? 'Verified cleanly!' : 'Needs clearer proof — resubmit anytime.', reviewed_at: hours(-k) } : null,
            reward: st === 'approved' ? { points_awarded: ch.pts, point_transaction_ids: [], hall_of_fame_entry_id: null, grants_hall_of_fame: ch.hof } : null,
            status_history: [{ from: 'accepted', to: st, by: byIdx(uIdx)._id, at: hours(-(k + 1)) }],
        };
    }));

    // =========================================================================
    // 14 ANNOUNCEMENTS (PUBLISHED, PINNED, TEAMS-ONLY, SCHEDULED, DRAFT, ARCHIVED)
    // =========================================================================
    const pubAt = (hAgo: number) => {
        const d = hours(-hAgo);
        return { published_at: d, expires_at: expiryFor(d) };
    };
    await Announcement.insertMany([
        { _id: stgId('0060', 1), title: 'Valorant Semifinals Live Tonight at 8:00 PM in LTC-102', body: 'Round of 16 and Quarterfinals are wrapped! Kabir vs Ishaan and Ananya vs Rohan face off tonight on the main stage. Pull up for live seating and invest your points before lock.', categories: ['bgec', 'highlight'], tags: ['valorant', 'semifinals', 'lan'], priority: 'urgent', audience: { min_role: 'guest', event_id: evValorantId }, author: { user_id: coordEsports._id, display_name: coordEsports.profile.full_name, role_label: 'Esports Coordinator', avatar_url: coordEsports.profile.avatar_url ?? null }, status: 'published', ...pubAt(1), pinned_until: days(2), delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: true, status: 'sent', sent_count: 294, revision: 1 } } },
        { _id: stgId('0060', 2), title: 'Spree Futsal Auction Room is LIVE — 4 Franchises Bidding!', body: 'Captains have 1,000-point purses and 5 players are already sold! Open Live Auction right now to watch Siddharth Pillai on the block.', categories: ['offside', 'highlight'], tags: ['futsal', 'auction', 'spree'], priority: 'important', audience: { min_role: 'guest', event_id: evFutsalId }, author: { user_id: coordSports._id, display_name: coordSports.profile.full_name, role_label: 'Sports Coordinator', avatar_url: coordSports.profile.avatar_url ?? null }, status: 'published', ...pubAt(3), pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'skipped', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 3), title: 'FIFA 26 Semifinals Tipping Off in SAC TV Lounge', body: 'Quarterfinals finished with a 5-0 masterclass by Ishaan! Come watch Arjun vs Dev and Harsh vs Ishaan live on the main TV.', categories: ['bgec'], tags: ['fifa', 'ps5'], priority: 'important', audience: { min_role: 'guest', event_id: evFifaId }, author: { user_id: byIdx(6)._id, display_name: byIdx(6).profile.full_name, role_label: 'FIFA Lead', avatar_url: byIdx(6).profile.avatar_url ?? null }, status: 'published', ...pubAt(5), pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'skipped', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 4), title: 'Badminton Round-Robin Final Fixtures Tonight at SAC', body: 'Ananya leads 4-0 while Varun is undefeated at 3-0. Come watch the decider on Court 1 at 7:30 PM!', categories: ['around_the_net'], tags: ['badminton', 'sac'], priority: 'normal', audience: { min_role: 'guest', event_id: evBadmintonId }, author: { user_id: coordSports._id, display_name: coordSports.profile.full_name, role_label: 'Sports Coordinator', avatar_url: coordSports.profile.avatar_url ?? null }, status: 'published', ...pubAt(8), pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'skipped', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 5), title: 'Goa Dawn 5K — 42 Runners Confirmed, Spots Filling Fast', body: 'Grab your spot for Sunday morning 5K around the B-Dome loop. First 100 finishers get FitSoc bands + 40 participation points.', categories: ['fitsoc'], tags: ['running', '5k', 'fitsoc'], priority: 'normal', audience: { min_role: 'guest', event_id: evRunId }, author: { user_id: coordSports._id, display_name: coordSports.profile.full_name, role_label: 'FitSoc Lead', avatar_url: coordSports.profile.avatar_url ?? null }, status: 'published', ...pubAt(14), pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'skipped', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 6), title: 'SAC Table Tennis Ladder Registrations Open', body: '18 players already locked in for the open singles ladder. Sign up before Friday 11:59 PM!', categories: ['deuce'], tags: ['table-tennis', 'sac'], priority: 'normal', audience: { min_role: 'guest', event_id: evTableTennisId }, author: { user_id: byIdx(7)._id, display_name: byIdx(7).profile.full_name, role_label: 'TT Core', avatar_url: byIdx(7).profile.avatar_url ?? null }, status: 'published', ...pubAt(20), pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'skipped', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 7), title: 'Spree 6v6 Volleyball Squad Formation Now Live', body: 'Gather your 6-player hostel squad and lock rosters in the app before next week!', categories: ['airball'], tags: ['volleyball', 'spree'], priority: 'normal', audience: { min_role: 'guest', event_id: evVolleyballId }, author: { user_id: coordLeagues._id, display_name: coordLeagues.profile.full_name, role_label: 'Leagues Coordinator', avatar_url: coordLeagues.profile.avatar_url ?? null }, status: 'published', ...pubAt(26), pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'skipped', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 8), title: 'B-Dome Chess Blitz Survival — 8 Players Left Alive!', body: 'Two losses and you are out! Round 5 pairings are live in D-Wing Seminar Hall.', categories: ['highlight'], tags: ['chess', 'blitz'], priority: 'normal', audience: { min_role: 'guest', event_id: evChessId }, author: { user_id: core1._id, display_name: core1.profile.full_name, role_label: 'Chess Core', avatar_url: core1.profile.avatar_url ?? null }, status: 'published', ...pubAt(30), pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'skipped', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 9), title: 'Welcome to BITS Play — Campus Sports & Esports Hub', body: 'BGSC and BGEC are now unified under BITS Play. Register for events, track live brackets, bid in auctions, and climb the campus leaderboard!', categories: ['highlight', 'bgec'], tags: ['launch', 'bits-play'], priority: 'important', audience: { min_role: 'guest', event_id: null }, author: { user_id: founder._id, display_name: founder.profile.full_name, role_label: 'Founder', avatar_url: founder.profile.avatar_url ?? null }, status: 'published', ...pubAt(48), pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'skipped', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 10), title: '[Core Team] LTC-102 Setup Checklist & Ethernet Switches', body: 'Core & coordinators: report to LTC-102 by 6:45 PM with Ethernet cables and spare power strips before Valorant semifinals stream check.', categories: ['teams'], tags: ['ops', 'internal'], priority: 'important', audience: { min_role: 'core', event_id: null }, author: { user_id: founder._id, display_name: founder.profile.full_name, role_label: 'Founder', avatar_url: founder.profile.avatar_url ?? null }, status: 'published', ...pubAt(6), pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'skipped', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 11), title: '[Core Team] Spree Budget & Turf Booking Confirmed', body: 'SAC Floodlight Turf is booked 6 PM–10 PM Thu–Sun. Keep referee whistles and bibs in SAC locker #3.', categories: ['teams'], tags: ['spree', 'internal'], priority: 'normal', audience: { min_role: 'core', event_id: null }, author: { user_id: coordLeagues._id, display_name: coordLeagues.profile.full_name, role_label: 'Leagues Coordinator', avatar_url: coordLeagues.profile.avatar_url ?? null }, status: 'published', ...pubAt(18), pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'skipped', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 12), title: 'Friday SAC Game Night Reminder (Scheduled)', body: 'Scheduled announcement to test the Scheduled tab in Web Console.', categories: ['bgec', 'airball'], tags: ['mixer'], priority: 'normal', audience: { min_role: 'guest', event_id: evMixerId }, author: { user_id: founder._id, display_name: founder.profile.full_name, role_label: 'Founder', avatar_url: founder.profile.avatar_url ?? null }, status: 'scheduled', scheduled_for: days(1), published_at: null, expires_at: null, pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'pending', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 13), title: 'Waves 2027 Esports Teaser (Draft)', body: 'Draft announcement visible only to admins for testing edit & publish.', categories: ['bgec'], tags: ['waves', 'draft'], priority: 'normal', audience: { min_role: 'guest', event_id: null }, author: { user_id: coordEsports._id, display_name: coordEsports.profile.full_name, role_label: 'Esports Coordinator', avatar_url: coordEsports.profile.avatar_url ?? null }, status: 'draft', scheduled_for: null, published_at: null, expires_at: null, pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'pending', sent_count: null, revision: 0 } } },
        { _id: stgId('0060', 14), title: 'Autumn Semester Kickoff Recap (Archived)', body: 'Archived announcement from last semester to verify Archive filters.', categories: ['highlight'], tags: ['recap'], priority: 'normal', audience: { min_role: 'guest', event_id: null }, author: { user_id: founder._id, display_name: founder.profile.full_name, role_label: 'Founder', avatar_url: founder.profile.avatar_url ?? null }, status: 'archived', ...pubAt(240), pinned_until: null, delivery: { whatsapp: { requested: false, per_category: [] }, push: { requested: false, status: 'skipped', sent_count: null, revision: 0 } } },
    ]);

    // =========================================================================
    // 10 HALL OF FAME ENTRIES (2024–2026 SOLO, TEAM & CHALLENGE LEGENDS!)
    // =========================================================================
    await HallOfFameEntry.insertMany([
        { _id: stgId('0070', 1), slug: 'cs2-wingman-champion-rohan', category: 'event_winner', title: 'BGEC CS2 Wingman Cup Champion', description: 'Clutched a 1v2 on Inferno overtime match point to seal the Spring title.', quote: 'Never re-peek an AWP on banana.', honoree: { type: 'user', id: byIdx(3)._id, display_name: byIdx(3).profile.full_name, avatar_url: byIdx(3).profile.avatar_url ?? null }, source: { type: 'event', id: evCs2Id, title: 'BGEC CS2 Wingman Cup' }, achievement: { domain: 'esports', season: 'Spring', year: 2026, award_points: 300 }, cover_url: gallery['gaming-setup.jpg'].url, tags: ['cs2', 'bgec', 'champion'], featured: true, featured_order: 1, created_by: founder._id },
        { _id: stgId('0070', 2), slug: 'spree-3v3-streetball-bdome-ballers', category: 'event_winner', title: 'Spree 3v3 Streetball Champions', description: 'Went unbeaten under the SAC floodlights, winning the final 21-17 with clutch corner threes.', quote: 'Defense wins championships, threes end them early.', honoree: { type: 'team', id: stgId('0045', 1), display_name: 'B-Dome Ballers', avatar_url: byIdx(4).profile.avatar_url ?? null }, members: [4, 5, 20].map((i) => ({ user_id: byIdx(i)._id, display_name: byIdx(i).profile.full_name, avatar_url: byIdx(i).profile.avatar_url ?? null })), source: { type: 'event', id: evStreetballId, title: 'Spree 3v3 Streetball Knockout' }, achievement: { domain: 'sports', season: 'Spring', year: 2026, award_points: 300 }, cover_url: gallery['basketball-court.jpg'].url, tags: ['basketball', '3v3', 'team'], featured: true, featured_order: 2, created_by: coordLeagues._id },
        { _id: stgId('0070', 3), slug: 'cricket-premier-goa-gladiators', category: 'event_winner', title: 'BITS Goa Cricket Premier League Winners', description: 'Chased 118 in 9.2 overs in the floodlight T10 final.', quote: 'Smart auction, ruthless powerplay.', honoree: { type: 'team', id: stgId('0046', 1), display_name: 'Goa Gladiators', avatar_url: byIdx(12).profile.avatar_url ?? null }, members: [12, 70, 71].map((i) => ({ user_id: byIdx(i)._id, display_name: byIdx(i).profile.full_name, avatar_url: byIdx(i).profile.avatar_url ?? null })), source: { type: 'event', id: evCricketAuctionId, title: 'BITS Goa Cricket Premier League' }, achievement: { domain: 'sports', season: 'Spring', year: 2026, award_points: 350 }, cover_url: gallery['cricket-match.jpg'].url, tags: ['cricket', 'auction', 'team'], featured: true, featured_order: 3, created_by: coordLeagues._id },
        { _id: stgId('0070', 4), slug: 'fitsoc-sub25-legend-ananya', category: 'challenge_legend', title: 'Sub-25 B-Dome 5K Legend', description: 'First campus runner of the season to break 23:30 on the hilly B-Dome loop.', quote: 'Goa humidity builds character.', honoree: { type: 'user', id: byIdx(2)._id, display_name: byIdx(2).profile.full_name, avatar_url: byIdx(2).profile.avatar_url ?? null }, source: { type: 'challenge', id: chIds[0], title: 'Sub-25 B-Dome 5K Sprint' }, achievement: { domain: 'sports', season: 'Spring', year: 2026, difficulty: 'hard', award_points: 180 }, cover_url: gallery['running-track.jpg'].url, tags: ['fitsoc', '5k', 'legend'], featured: false, featured_order: null, created_by: founder._id },
        { _id: stgId('0070', 5), slug: 'blitz-chess-streak-priya', category: 'challenge_legend', title: 'Unbeaten 10-Game Blitz Streak', description: '10 straight rated 3+0 victories without dropping a single draw.', quote: 'Always sacrifice the exchange.', honoree: { type: 'user', id: byIdx(13)._id, display_name: byIdx(13).profile.full_name, avatar_url: byIdx(13).profile.avatar_url ?? null }, source: { type: 'challenge', id: chIds[2], title: '10-Game Blitz Streak (3+0)' }, achievement: { domain: 'general', season: 'Spring', year: 2026, difficulty: 'legend', award_points: 250 }, cover_url: gallery['chess-blitz.jpg'].url, tags: ['chess', 'blitz', 'legend'], featured: false, featured_order: null, created_by: core1._id },
        { _id: stgId('0070', 6), slug: 'waves-valorant-mvp-kabir', category: 'event_winner', title: 'Waves Invitational Valorant MVP', description: 'Led the campus roster to an undefeated 5-0 LAN run with a 1.42 tournament rating.', quote: 'Eco round Sheriff is a state of mind.', honoree: { type: 'user', id: byIdx(1)._id, display_name: byIdx(1).profile.full_name, avatar_url: byIdx(1).profile.avatar_url ?? null }, source: { type: 'manual', id: null, title: 'Waves Esports Invitational 2025' }, achievement: { domain: 'esports', season: 'Autumn', year: 2025, award_points: 350 }, cover_url: gallery['esports-lan.jpg'].url, tags: ['valorant', 'waves', 'mvp'], featured: false, featured_order: null, created_by: coordEsports._id },
        { _id: stgId('0070', 7), slug: 'spree-2025-futsal-golden-boot-arjun', category: 'event_winner', title: 'Spree 2025 Futsal Golden Boot', description: 'Netted 11 goals across 5 knockout matches in last year\'s floodlight futsal cup.', quote: 'Left foot only.', honoree: { type: 'user', id: byIdx(6)._id, display_name: byIdx(6).profile.full_name, avatar_url: byIdx(6).profile.avatar_url ?? null }, source: { type: 'manual', id: null, title: 'Spree Futsal Cup 2025' }, achievement: { domain: 'sports', season: 'Autumn', year: 2025, award_points: 280 }, cover_url: gallery['futsal-match.jpg'].url, tags: ['futsal', 'spree', 'golden-boot'], featured: false, featured_order: null, created_by: coordSports._id },
        { _id: stgId('0070', 8), slug: 'zuari-10k-record-vikram', category: 'event_winner', title: 'Zuari 10K Tempo Run Record Holder', description: 'Clocked 42:00 flat on the Sunday morning campus 10K.', quote: 'Negative splits all the way.', honoree: { type: 'user', id: byIdx(9)._id, display_name: byIdx(9).profile.full_name, avatar_url: byIdx(9).profile.avatar_url ?? null }, source: { type: 'event', id: ev10kPastId, title: 'FitSoc Sunday Zuari 10K Tempo Run' }, achievement: { domain: 'fitness', season: 'Spring', year: 2026, award_points: 300 }, cover_url: gallery['running-track.jpg'].url, tags: ['10k', 'running', 'record'], featured: false, featured_order: null, created_by: coordSports._id },
        { _id: stgId('0070', 9), slug: 'sac-tt-2025-champ-diya', category: 'event_winner', title: 'SAC Table Tennis Autumn Champion', description: 'Undefeated across 9 straight best-of-5 matches.', quote: 'Backhand topspin beats everything.', honoree: { type: 'user', id: byIdx(7)._id, display_name: byIdx(7).profile.full_name, avatar_url: byIdx(7).profile.avatar_url ?? null }, source: { type: 'manual', id: null, title: 'SAC TT Cup 2025' }, achievement: { domain: 'sports', season: 'Autumn', year: 2025, award_points: 250 }, cover_url: gallery['table-tennis.jpg'].url, tags: ['table-tennis', 'champion'], featured: false, featured_order: null, created_by: coordSports._id },
        { _id: stgId('0070', 10), slug: 'inaugural-bgsc-legend-2024', category: 'custom', title: 'Inaugural BGSC Campus All-Rounder 2024', description: 'Top overall campus points leader across Esports, Athletics, and Leagues in 2024.', quote: 'Show up to every bracket.', honoree: { type: 'user', id: byIdx(8)._id, display_name: byIdx(8).profile.full_name, avatar_url: byIdx(8).profile.avatar_url ?? null }, source: { type: 'manual', id: null, title: 'BGSC Annual Honours 2024' }, achievement: { domain: 'general', season: 'Annual', year: 2024, award_points: 400 }, cover_url: gallery['trophy-winners.jpg'].url, tags: ['all-rounder', '2024', 'legacy'], featured: false, featured_order: null, created_by: founder._id },
    ]);

    // =========================================================================
    // 4 MEDIA ALBUMS + 16 REAL TAGGED SPORTS/ESPORTS PHOTOS (13 APPROVED + 3 PENDING)
    // =========================================================================
    const albumIds = [1, 2, 3, 4].map((n) => stgId('0080', n));
    const mediaSpec = [
        { idx: 1, up: 16, f: 'esports-lan.jpg', cat: 'event' as const, ev: evValorantId, alb: albumIds[0], cap: 'LTC-102 Valorant LAN finals stage & celebration', tags: ['valorant', 'esports', 'lan', 'bgec'], likes: 48, views: 312, status: 'approved' as const },
        { idx: 2, up: 3, f: 'gaming-setup.jpg', cat: 'event' as const, ev: evCs2Id, alb: albumIds[0], cap: 'CS2 Wingman overtime station huddle', tags: ['cs2', 'esports', 'bgec', 'pc'], likes: 34, views: 228, status: 'approved' as const },
        { idx: 3, up: 16, f: 'futsal-match.jpg', cat: 'event' as const, ev: evFutsalId, alb: albumIds[1], cap: 'SAC floodlights futsal scrimmage before auction night', tags: ['futsal', 'sports', 'spree'], likes: 56, views: 390, status: 'approved' as const },
        { idx: 4, up: 2, f: 'running-track.jpg', cat: 'community' as const, ev: evRunId, alb: albumIds[2], cap: '6 AM B-Dome dawn pace squad', tags: ['running', 'fitsoc', '5k', 'fitness'], likes: 41, views: 265, status: 'approved' as const },
        { idx: 5, up: 4, f: 'basketball-court.jpg', cat: 'event' as const, ev: evStreetballId, alb: albumIds[1], cap: 'B-Dome Ballers mid-air rebound in the 3v3 final', tags: ['basketball', '3v3', 'spree', 'sports'], likes: 63, views: 410, status: 'approved' as const },
        { idx: 6, up: 8, f: 'badminton-court.jpg', cat: 'event' as const, ev: evBadmintonId, alb: albumIds[1], cap: 'Court 1 smash rally during Round-Robin Round 3', tags: ['badminton', 'sac', 'sports'], likes: 29, views: 184, status: 'approved' as const },
        { idx: 7, up: 13, f: 'chess-blitz.jpg', cat: 'memories' as const, ev: evChessId, alb: albumIds[3], cap: 'Clock-slapping final 10 seconds of Blitz Survival', tags: ['chess', 'blitz', 'community'], likes: 37, views: 204, status: 'approved' as const },
        { idx: 8, up: 7, f: 'table-tennis.jpg', cat: 'event' as const, ev: evTableTennisId, alb: albumIds[1], cap: 'Backhand topspin practice in SAC TT Hall', tags: ['table-tennis', 'sac', 'sports'], likes: 22, views: 149, status: 'approved' as const },
        { idx: 9, up: 12, f: 'cricket-match.jpg', cat: 'event' as const, ev: evCricketAuctionId, alb: albumIds[1], cap: 'Goa Gladiators last-over chase in Cricket Premier League', tags: ['cricket', 't10', 'auction', 'sports'], likes: 51, views: 342, status: 'approved' as const },
        { idx: 10, up: 10, f: 'volleyball-game.jpg', cat: 'event' as const, ev: evVolleyballId, alb: albumIds[1], cap: 'Net block during Spree Volleyball warmups', tags: ['volleyball', 'spree', 'sports'], likes: 33, views: 195, status: 'approved' as const },
        { idx: 11, up: 6, f: 'football-pitch.jpg', cat: 'event' as const, ev: evFootballPastId, alb: albumIds[1], cap: 'Main ground floodlights kickoff — Hostel Cup', tags: ['football', 'hostel-cup', 'night'], likes: 68, views: 455, status: 'approved' as const },
        { idx: 12, up: 1, f: 'trophy-winners.jpg', cat: 'hall_of_fame' as const, ev: evStreetballId, alb: albumIds[3], cap: 'Championship celebration & medal ceremony', tags: ['champions', 'hall-of-fame', 'trophy'], likes: 79, views: 512, status: 'approved' as const },
        { idx: 13, up: 16, f: 'esports-lan.jpg', cat: 'memories' as const, ev: evFifaId, alb: albumIds[0], cap: 'Crowd hype during FIFA 26 quarterfinal penalties', tags: ['fifa', 'ps5', 'bgec', 'memories'], likes: 44, views: 277, status: 'approved' as const },
        { idx: 14, up: 19, f: 'gaming-setup.jpg', cat: 'community' as const, ev: evValorantId, alb: null, cap: '[Pending Moderation] LAN desk setup before Round of 16', tags: ['lan', 'pending', 'valorant'], likes: 0, views: 0, status: 'pending' as const },
        { idx: 15, up: 20, f: 'basketball-court.jpg', cat: 'event' as const, ev: evStreetballId, alb: null, cap: '[Pending Moderation] Post-game squad shot at SAC court', tags: ['basketball', 'pending'], likes: 0, views: 0, status: 'pending' as const },
        { idx: 16, up: 22, f: 'running-track.jpg', cat: 'community' as const, ev: evRunId, alb: null, cap: '[Pending Moderation] Morning warmup stretch near B-Dome', tags: ['running', 'pending', 'fitsoc'], likes: 0, views: 0, status: 'pending' as const },
    ];
    await Media.insertMany(mediaSpec.map((m) => {
        const gf = gallery[m.f];
        return {
            _id: stgId('0081', m.idx), uploader: snap(m.up), url: gf.url, thumbnail_url: gf.url,
            original_filename: gf.filename, mime_type: 'image/jpeg', media_type: 'image', size_bytes: gf.size,
            category: m.cat, event_id: m.ev, album_id: m.alb, caption: m.cap, tags: m.tags, status: m.status,
            approved_by: m.status === 'approved' ? founder._id : null,
            approved_at: m.status === 'approved' ? hours(-m.idx) : null,
            metadata: { width: 800, height: 500 }, views_count: m.views, likes_count: m.likes,
        };
    }));
    await MediaAlbum.insertMany([
        { _id: albumIds[0], title: 'BGEC LAN Nights 2026', slug: 'bgec-lan-nights-2026', description: 'Valorant, CS2, and FIFA PS5 bracket nights from LTC-102.', category: 'event', cover_media_id: stgId('0081', 1), event_id: evValorantId, created_by: coordEsports._id, media_count: 3, is_public: true },
        { _id: albumIds[1], title: 'Spree & Campus Leagues Action', slug: 'spree-campus-leagues-action', description: 'Floodlight futsal, 3v3 streetball, cricket T10, badminton, volleyball & TT.', category: 'event', cover_media_id: stgId('0081', 5), event_id: evFutsalId, created_by: coordSports._id, media_count: 7, is_public: true },
        { _id: albumIds[2], title: 'FitSoc Dawn Runs & Training', slug: 'fitsoc-dawn-runs', description: 'Early morning 5K & 10K campus loops around B-Dome.', category: 'community', cover_media_id: stgId('0081', 4), event_id: evRunId, created_by: coordSports._id, media_count: 1, is_public: true },
        { _id: albumIds[3], title: 'Campus Legends & Memories', slug: 'campus-legends-memories', description: 'Trophy ceremonies, blitz chess finals, and behind-the-scenes chaos.', category: 'hall_of_fame', cover_media_id: stgId('0081', 12), event_id: null, created_by: founder._id, media_count: 2, is_public: true },
    ]);

    // =========================================================================
    // 10 FEEDBACK TICKETS (EVERY STATUS + ANONYMOUS!)
    // =========================================================================
    await FeedbackTicket.insertMany([
        { _id: stgId('0090', 1), ticket_no: 'BP-STG-0001', kind: 'feedback', category: 'feature', severity: 'medium', subject: 'Add dark cosmic theme on Sign Up screen', description: 'Login looks super clean in dark cosmic theme — matching Sign Up would make onboarding seamless.', attachments: [], event_id: null, is_anonymous: false, reporter: snap(15), contact_email: byIdx(15).email, status: 'submitted', response: null, status_history: [{ from: 'submitted', to: 'submitted', by: byIdx(15)._id, at: hours(-6) }] },
        { _id: stgId('0090', 2), ticket_no: 'BP-STG-0002', kind: 'feedback', category: 'bug', severity: 'high', subject: 'Avatar blank inside Player Card on Android', description: 'Top-right avatar loads fine, but Player Card avatar stays blank after upload.', attachments: [], event_id: null, is_anonymous: false, reporter: snap(10), contact_email: byIdx(10).email, status: 'under_review', response: null, status_history: [{ from: 'submitted', to: 'under_review', by: founder._id, at: hours(-3) }] },
        { _id: stgId('0090', 3), ticket_no: 'BP-STG-0003', kind: 'feedback', category: 'complaint', severity: 'low', subject: 'Station C headset mic crackling in LTC-102', description: 'Heads up for tonight\'s semifinals: Station C mic cable is loose.', attachments: [], event_id: evValorantId, is_anonymous: true, reporter: null, contact_email: 'anon.student@staging.bgec.in', status: 'submitted', response: null, status_history: [{ from: 'submitted', to: 'submitted', by: 'anonymous', at: hours(-2) }] },
        { _id: stgId('0090', 4), ticket_no: 'BP-STG-0004', kind: 'contact', category: 'general', severity: 'low', subject: 'Can Chess Club & FitSoc onboard events onto BITS Play?', description: 'We would love to host our campus tournaments and leaderboards here too!', attachments: [], event_id: null, is_anonymous: false, reporter: snap(13), contact_email: byIdx(13).email, status: 'resolved', response: { body: 'Absolutely! Ping Kabir or Ananya for Coordinator access.', by_user_id: founder._id, at: days(-1) }, status_history: [{ from: 'submitted', to: 'resolved', by: founder._id, at: days(-1) }] },
        { _id: stgId('0090', 5), ticket_no: 'BP-STG-0005', kind: 'feedback', category: 'feature', severity: 'low', subject: 'Allow changing username once per semester', description: 'Google Sign-In gave me an auto username — would love to pick my campus handle.', attachments: [], event_id: null, is_anonymous: false, reporter: snap(19), contact_email: byIdx(19).email, status: 'submitted', response: null, status_history: [{ from: 'submitted', to: 'submitted', by: byIdx(19)._id, at: hours(-12) }] },
        { _id: stgId('0090', 6), ticket_no: 'BP-STG-0006', kind: 'feedback', category: 'feature', severity: 'medium', subject: 'In-app GPS Run tracker + Health Connect sync', description: 'Would be awesome to sync runs directly from Google Fit / Samsung Health without Strava.', attachments: [], event_id: null, is_anonymous: false, reporter: snap(9), contact_email: byIdx(9).email, status: 'under_review', response: null, status_history: [{ from: 'submitted', to: 'under_review', by: coordSports._id, at: hours(-18) }] },
        { _id: stgId('0090', 7), ticket_no: 'BP-STG-0007', kind: 'feedback', category: 'bug', severity: 'high', subject: 'Auction bid button latency on hostel Wi-Fi', description: 'When 200 students watch live bids simultaneously, countdown occasionally lags by 1s.', attachments: [], event_id: evFutsalId, is_anonymous: false, reporter: snap(12), contact_email: byIdx(12).email, status: 'resolved', response: { body: 'Added 750ms server-side auction state cache + raised NAT rate limit!', by_user_id: founder._id, at: days(-2) }, status_history: [{ from: 'submitted', to: 'resolved', by: founder._id, at: days(-2) }] },
        { _id: stgId('0090', 8), ticket_no: 'BP-STG-0008', kind: 'feedback', category: 'complaint', severity: 'medium', subject: 'SAC Badminton Court 2 net height slightly low', description: 'Please tighten the center cable before tonight\'s final fixtures.', attachments: [], event_id: evBadmintonId, is_anonymous: true, reporter: null, contact_email: 'anon.shuttle@staging.bgec.in', status: 'under_review', response: null, status_history: [{ from: 'submitted', to: 'under_review', by: coordSports._id, at: hours(-5) }] },
        { _id: stgId('0090', 9), ticket_no: 'BP-STG-0009', kind: 'contact', category: 'general', severity: 'low', subject: 'Volunteer sign-up for Waves Esports photography', description: 'Have a Sony A7 IV and want to shoot LAN nights for the Media gallery.', attachments: [], event_id: null, is_anonymous: false, reporter: snap(16), contact_email: byIdx(16).email, status: 'closed', response: { body: 'Added you to the media volunteer roster!', by_user_id: coordEsports._id, at: days(-4) }, status_history: [{ from: 'submitted', to: 'closed', by: coordEsports._id, at: days(-4) }] },
        { _id: stgId('0090', 10), ticket_no: 'BP-STG-0010', kind: 'feedback', category: 'feature', severity: 'low', subject: 'Add Steam level & favorite games card on profile', description: 'Would make finding CS2 / Valorant duo partners on campus super easy.', attachments: [], event_id: null, is_anonymous: false, reporter: snap(11), contact_email: byIdx(11).email, status: 'submitted', response: null, status_history: [{ from: 'submitted', to: 'submitted', by: byIdx(11)._id, at: hours(-20) }] },
    ]);

    console.log('');
    console.log(`✅ [seed:staging] Seeded "${dbName}" at FULL CAMPUS SCALE!`);
    console.log('   - 300 campus users (24 unique real PFPs + rotated across 25..300; 6 suspended; ~608 point ledger rows)');
    console.log('   - 18 events covering ALL types (LE, DE, ALL, DLL), statuses (draft, upcoming, ongoing, past, cancelled), categories & formats');
    console.log('   - 5 full brackets (47 matches: 16p Valorant, 8p FIFA, 6p Badminton RR, 8p CS2, 4-team 3v3 Streetball)');
    console.log('   - 2 auctions (LIVE Futsal w/ 4 teams & 12 lots + FINISHED Cricket w/ 4 teams & 8 sold lots)');
    console.log('   - 10 challenges + 24 participations (all statuses), 14 announcements, 10 Hall of Fame entries (2024-2026)');
    console.log('   - 4 media albums + 16 real tagged sports/esports photos (13 approved, 3 pending), 10 feedback tickets');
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
