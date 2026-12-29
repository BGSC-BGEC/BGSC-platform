import {
    ANNOUNCEMENT_CATEGORY,
    AnnouncementCategory,
    IWhatsAppConfig,
    WhatsAppConfig,
    config,
    recordAudit,
} from '@bgsc/shared';

/**
 * WhatsApp Business (Cloud) API provider (Spec §9.4).
 *
 * One function and one predicate, so the rest of the service never knows which provider is behind
 * it. Unconfigured is a first-class state, not an error: with no credentials every dispatch row
 * resolves `skipped / not_configured` and no HTTP call is made — the same shape as `/strava/*`
 * answering `503 strava_not_configured`, and the state this repo ships in.
 *
 * Note what the Cloud API actually is: it addresses **phone numbers**, and has no
 * public endpoint for posting into a WhatsApp group. Spec §9.4's "tag maps to a group ID" is
 * therefore not implementable as written, so `destinationFor()` returns an **opaque destination**
 * that this module hands to the API unchanged. Swap this file for another provider and the map,
 * the ledger and the rate limit are all still correct.
 *
 * Two hygiene rules this module owns, because nothing downstream can fix them:
 *  - the access token never leaves here — not into a log line, not into a stored `error`;
 *  - destinations are PII (a phone number or group id) and are never written into a message body.
 *
 * DEFERRED (owner decision, Sep 26): WhatsApp and push delivery are post-MVP. The code stays and
 * is tested, but ships unconfigured — every dispatch resolves `skipped / not_configured` and the
 * in-app card is the delivery. Said at boot by `reportConfiguration()` so nobody reads a quiet log
 * as a broken integration.
 */

const TIMEOUT_MS = 8000;
/** Provider failures are stored on a dispatch row, which caps `error` at 300. */
const ERROR_MAX = 240;

/** Failures that happen before a single byte of the request left: the message certainly did not. */
const PRE_SEND_CODES = new Set(['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN']);

export class ProviderError extends Error {
    constructor(
        public readonly status: number | null,
        message: string,
        /**
         * True when the provider certainly did NOT accept the message: it answered 4xx, or the
         * connection was refused before anything was sent. Only these are safe to retry. A timeout,
         * a reset or a 5xx may have been delivered — retrying those is how a group gets it twice.
         */
        public readonly definite: boolean = false
    ) {
        super(message);
        this.name = 'ProviderError';
    }
}

export function isConfigured(): boolean {
    return Boolean(config.whatsapp.accessToken && config.whatsapp.phoneNumberId);
}

const CONFIG_CACHE_MS = 5_000;
let cachedDbConfig: { doc: IWhatsAppConfig | null; fetchedAt: number } | null = null;

export function invalidateWhatsAppConfigCache(): void {
    cachedDbConfig = null;
}

async function loadDbConfig(): Promise<IWhatsAppConfig | null> {
    const now = Date.now();
    if (cachedDbConfig && now - cachedDbConfig.fetchedAt < CONFIG_CACHE_MS) {
        return cachedDbConfig.doc;
    }
    try {
        const doc = await WhatsAppConfig.findById('default').lean<IWhatsAppConfig>();
        cachedDbConfig = { doc: doc ?? null, fetchedAt: now };
        return cachedDbConfig.doc;
    } catch {
        // Fallback cleanly to env-only when DB isn't ready (e.g. unit selfchecks without Mongo).
        return null;
    }
}

export interface EffectiveWhatsAppConfig {
    phoneNumberId: string;
    defaultDestination: string | null;
    categoryDestinations: Record<string, string>;
    templateName: string;
    templateLang: string;
}

export async function getEffectiveConfig(): Promise<EffectiveWhatsAppConfig> {
    const db = await loadDbConfig();
    const mergedMap: Record<string, string> = { ...config.whatsapp.groupMap };
    if (db?.category_destinations && typeof db.category_destinations === 'object') {
        for (const [k, v] of Object.entries(db.category_destinations)) {
            if (typeof v === 'string' && v.trim()) mergedMap[k] = v.trim();
        }
    }
    return {
        phoneNumberId: (db?.phone_number_id || config.whatsapp.phoneNumberId || '').trim(),
        defaultDestination: db?.default_destination?.trim() || null,
        categoryDestinations: mergedMap,
        templateName: (db?.template_name || config.whatsapp.templateName || '').trim(),
        templateLang: (db?.template_lang || config.whatsapp.templateLang || 'en').trim() || 'en',
    };
}

export async function isWhatsAppConfigured(): Promise<boolean> {
    const eff = await getEffectiveConfig();
    return Boolean(config.whatsapp.accessToken && eff.phoneNumberId);
}

/** Coordinator+ safe view (never exposes WHATSAPP_ACCESS_TOKEN). */
export async function getWhatsAppConfigView() {
    const db = await loadDbConfig();
    const eff = await getEffectiveConfig();
    return {
        configured: Boolean(config.whatsapp.accessToken && eff.phoneNumberId),
        has_access_token: Boolean(config.whatsapp.accessToken),
        phone_number_id: db?.phone_number_id ?? null,
        effective_phone_number_id: eff.phoneNumberId || null,
        default_destination: db?.default_destination ?? null,
        category_destinations: eff.categoryDestinations,
        template_name: db?.template_name ?? null,
        effective_template_name: eff.templateName || null,
        template_lang: db?.template_lang ?? eff.templateLang,
        updated_by: db?.updated_by ?? null,
        updated_at: db?.updated_at ?? null,
    };
}

export interface UpdateWhatsAppConfigInput {
    default_destination?: string | null;
    category_destinations?: Record<string, string>;
    phone_number_id?: string | null;
    template_name?: string | null;
    template_lang?: string | null;
}

export async function updateWhatsAppConfig(
    input: UpdateWhatsAppConfigInput,
    actorId: string,
    ip: string | null = null
) {
    const set: Record<string, unknown> = { updated_by: actorId };
    if (input.default_destination !== undefined) {
        set.default_destination = input.default_destination?.trim() || null;
    }
    if (input.phone_number_id !== undefined) {
        set.phone_number_id = input.phone_number_id?.trim() || null;
    }
    if (input.template_name !== undefined) {
        set.template_name = input.template_name?.trim() || null;
    }
    if (input.template_lang !== undefined) {
        set.template_lang = input.template_lang?.trim() || null;
    }
    if (input.category_destinations !== undefined) {
        const cleaned: Record<string, string> = {};
        const known = new Set<string>(ANNOUNCEMENT_CATEGORY);
        for (const [k, v] of Object.entries(input.category_destinations)) {
            if (known.has(k) && typeof v === 'string' && v.trim()) {
                cleaned[k] = v.trim();
            }
        }
        set.category_destinations = cleaned;
    }

    await WhatsAppConfig.findOneAndUpdate(
        { _id: 'default' },
        { $set: set },
        { upsert: true, returnDocument: 'after' }
    );
    invalidateWhatsAppConfigCache();

    await recordAudit({
        actor_id: actorId,
        action: 'whatsapp.config_updated',
        target_type: 'whatsapp_config',
        target_id: 'default',
        new_value: {
            has_default_destination: Boolean(set.default_destination),
            category_count:
                set.category_destinations && typeof set.category_destinations === 'object'
                    ? Object.keys(set.category_destinations as Record<string, string>).length
                    : undefined,
            has_phone_number_id_override:
                set.phone_number_id !== undefined ? Boolean(set.phone_number_id) : undefined,
            template_name: set.template_name,
        },
        ip,
    });

    return getWhatsAppConfigView();
}

/**
 * Say what this deployment can actually do, once, at boot.
 *
 * A key in `WHATSAPP_GROUP_MAP` that is not an announcement category — `bgecc` for `bgec` — is
 * never looked up, so that tag simply never broadcasts and every dispatch row for it reads
 * `no_group_mapped`. Nothing else in the system would ever say why. The map cannot be validated in
 * `config/env.ts` without that shared module importing a model, so it is checked here, by the one
 * service that uses it.
 */
export function reportConfiguration(): void {
    const tag = '[notification-service]';
    if (!isConfigured()) {
        console.log(
            `${tag} WhatsApp env credentials not fully set (accessToken/phoneNumberId); ` +
                `coordinator DB overrides may still provide phoneNumberId if WHATSAPP_ACCESS_TOKEN is set.`
        );
        return;
    }

    const known = new Set<string>(ANNOUNCEMENT_CATEGORY);
    const mapped = Object.keys(config.whatsapp.groupMap);
    const unknown = mapped.filter((c) => !known.has(c));

    console.log(
        `${tag} WhatsApp configured: ${mapped.length - unknown.length} env category destinations, ` +
            `${config.whatsapp.ratePerHour}/hour per tag` +
            `${config.whatsapp.templateName ? `, template=${config.whatsapp.templateName}` : ' (free-form text)'}.`
    );
    if (unknown.length > 0) {
        console.error(
            `${tag} WHATSAPP_GROUP_MAP has ${unknown.length} key(s) that are not announcement ` +
                `categories and will never be used: ${unknown.join(', ')}`
        );
    }
}

/** Sync env-only destination lookup (kept for backwards compatibility / tests). */
export function destinationFor(category: AnnouncementCategory): string | null {
    return config.whatsapp.groupMap[category] ?? null;
}

/** Runtime destination lookup: DB category override -> DB default destination -> env map. */
export async function resolveDestination(category: AnnouncementCategory): Promise<string | null> {
    const eff = await getEffectiveConfig();
    return eff.categoryDestinations[category] ?? eff.defaultDestination ?? null;
}

/** Meta template parameters forbid newlines/tabs and >4 consecutive spaces. */
function cleanTemplateParam(value: string, maxLen: number): string {
    return value
        .replace(/[\r\n\t]+/g, ' ')
        .replace(/ {5,}/g, '    ')
        .trim()
        .slice(0, maxLen) || '-';
}

async function postMessage(phoneNumberId: string, to: string, payload: Record<string, unknown>): Promise<string> {
    const url = `${config.whatsapp.apiBase}/${config.whatsapp.apiVersion}/${phoneNumberId}/messages`;

    let res: Response;
    try {
        res = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${config.whatsapp.accessToken}`,
            },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
    } catch (err) {
        // No response. A refused connection or a failed DNS lookup sent nothing; a timeout or a
        // reset may have been delivered — the provider can accept the message and lose the reply.
        const code = (err as { cause?: { code?: string } }).cause?.code ?? '';
        throw new ProviderError(
            null,
            `unreachable: ${code || (err as Error).message}`.slice(0, ERROR_MAX),
            PRE_SEND_CODES.has(code)
        );
    }

    const text = await res.text().catch(() => '');
    if (!res.ok) {
        // Scrubbed before clipping: a clip only shortens an echoed phone number, and this string
        // ends up on the announcement document every core+ reader is served.
        const scrubbed = text.split(to).join('[destination]');
        // A 4xx is the provider refusing the message: definitely not sent. A 5xx says nothing either
        // way about whether it went out before the error.
        throw new ProviderError(
            res.status,
            `http ${res.status}: ${scrubbed}`.slice(0, ERROR_MAX),
            res.status >= 400 && res.status < 500
        );
    }

    try {
        const parsed = JSON.parse(text) as { messages?: { id?: string }[] };
        const id = parsed.messages?.[0]?.id;
        // A 200 with no message id is a contract the provider broke. Treating it as success would
        // record a send nobody can trace; treating it as failure retries something that may have
        // gone out. Recorded as sent-but-untraceable is the lesser of those, so: id or a marker.
        return id ?? 'unknown';
    } catch {
        return 'unknown';
    }
}

/**
 * Send one free-form text message (24h customer-service window). Kept for backwards compatibility.
 */
export async function sendText(to: string, body: string, phoneNumberIdOverride?: string): Promise<string> {
    const phoneNumberId = phoneNumberIdOverride || config.whatsapp.phoneNumberId;
    return postMessage(phoneNumberId, to, {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'text',
        // The API auto-links URLs when previews are on, which turns an announcement body
        // into a link card. Off, so what we send is what was written.
        text: { preview_url: false, body },
    });
}

/**
 * Send an announcement using an approved Meta Utility Template when configured (works outside
 * Meta's 24-hour customer-service window — F-14), falling back to free-form text otherwise.
 */
export async function sendAnnouncement(
    to: string,
    renderedText: string,
    vars: { title: string; body: string; author: string }
): Promise<string> {
    const eff = await getEffectiveConfig();
    if (eff.templateName) {
        return postMessage(eff.phoneNumberId, to, {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to,
            type: 'template',
            template: {
                name: eff.templateName,
                language: { code: eff.templateLang },
                components: [
                    {
                        type: 'body',
                        parameters: [
                            { type: 'text', text: cleanTemplateParam(vars.title, 140) },
                            { type: 'text', text: cleanTemplateParam(vars.body, 850) },
                            { type: 'text', text: cleanTemplateParam(vars.author, 80) },
                        ],
                    },
                ],
            },
        });
    }
    return sendText(to, renderedText, eff.phoneNumberId);
}
