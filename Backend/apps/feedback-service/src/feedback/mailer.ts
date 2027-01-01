import nodemailer, { type Transporter } from 'nodemailer';
import { config } from '@bgsc/shared';

let transport: Transporter | null = null;

/** Lazy so a missing/invalid SMTP config only matters when a production mail is actually sent. */
function getTransport(): Transporter | null {
    if (!config.smtp.host) return null;
    if (!transport) {
        transport = nodemailer.createTransport({
            host: config.smtp.host,
            port: config.smtp.port,
            // 465 is implicit TLS; 587 upgrades with STARTTLS.
            secure: config.smtp.port === 465,
            auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
            connectionTimeout: 10_000,
            greetingTimeout: 10_000,
            socketTimeout: 15_000,
        });
    }
    return transport;
}

/** Mail failures never fail a ticket: log ticket number + error kind only (no addresses/recipients). */
async function sendProd(ticketNo: string, toEmail: string, subject: string, text: string): Promise<void> {
    const t = getTransport();
    if (!t) {
        console.warn(`[feedback-service] SMTP_HOST not set; mail for ticket ${ticketNo} not sent`);
        return;
    }
    try {
        await t.sendMail({ from: config.smtp.from, to: toEmail, subject, text });
        console.log(`[feedback-service] ticket ${ticketNo} mail sent`);
    } catch (err) {
        const e = err as { name?: string; code?: string };
        console.error(`[feedback-service] ticket ${ticketNo} mail failed (${e.name ?? 'Error'}${e.code ? `/${e.code}` : ''})`);
    }
}

/**
 * Outgoing mail for feedback (Spec §5.12's auto-reply).
 *
 * Development/test print to the console; production sends over SMTP (`config.smtp`), mirroring
 * `auth-service/src/auth/mailer.service.ts` rather than sharing a module.
 */
export class FeedbackMailer {
    /** Spec §5.12: the submitter is told their ticket id, whoever they are. */
    /** `subject` is null for an anonymous ticket: no caller-written text to an unverified address. */
    static async sendTicketReceipt(toEmail: string, ticketNo: string, subject: string | null): Promise<void> {
        const body = `We have your message. Your ticket is ${ticketNo} — quote it if you write back.`;

        if (config.nodeEnv === 'development' || config.nodeEnv === 'test') {
            console.log('----------------------------------------------------');
            console.log(`📧 [DEV EMAIL] To: ${toEmail}`);
            console.log(`Subject: [${ticketNo}] ${subject ?? 'We received your message'}`);
            console.log(body);
            console.log('----------------------------------------------------');
            return;
        }

        await sendProd(ticketNo, toEmail, `[${ticketNo}] ${subject ?? 'We received your message'}`, body);
    }

    /** A reply from staff, which is the other half of a ticket system that is worth having. */
    static async sendResponse(toEmail: string, ticketNo: string, response: string): Promise<void> {
        if (config.nodeEnv === 'development' || config.nodeEnv === 'test') {
            console.log('----------------------------------------------------');
            console.log(`📧 [DEV EMAIL] To: ${toEmail}`);
            console.log(`Subject: Re: [${ticketNo}]`);
            console.log(response);
            console.log('----------------------------------------------------');
            return;
        }

        await sendProd(ticketNo, toEmail, `Re: [${ticketNo}]`, response);
    }
}
