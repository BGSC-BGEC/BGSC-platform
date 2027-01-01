import React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ShieldCheck,
  Database,
  Lock,
  Trash2,
  UserCheck,
  Globe,
  Mail,
  Scale,
} from 'lucide-react'

const LAST_UPDATED = 'January 2, 2027'

interface PolicySection {
  id?: string
  icon: React.ComponentType<{ className?: string }>
  title: string
  paragraphs: string[]
  bullets?: string[]
}

const SECTIONS: PolicySection[] = [
  {
    id: 'scope',
    icon: ShieldCheck,
    title: '1. Who We Are & Scope (Data Fiduciary Notice)',
    paragraphs: [
      'BITS Play (accessible at https://bgec.in and through the BITS Play mobile applications for Android and iOS) is operated by the BITS Goa Esports Club (BGEC) and BITS Goa Sports Club (BGSC), student-run campus organizations at Birla Institute of Technology and Science (BITS) Pilani, K.K. Birla Goa Campus, Zuarinagar, Goa 403726, India.',
      'This Privacy Policy is published in accordance with India’s Digital Personal Data Protection Act, 2023 (DPDP Act), the Information Technology Act, 2000, and the Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011, as well as Google Play Store and Apple App Store developer requirements.',
      'By creating an account or using BITS Play, you (the "Data Principal") provide free, specific, informed, and unambiguous consent to the processing of your personal data strictly for the campus sports, esports, and community purposes described below.',
    ],
  },
  {
    id: 'data-collected',
    icon: Database,
    title: '2. Personal Data We Collect & Purpose Limitation',
    paragraphs: [
      'We collect only the minimum personal data strictly necessary to operate campus tournaments, leagues, auctions, challenges, leaderboards, and community galleries:',
    ],
    bullets: [
      'Account & Identity Data: Full name, username, email address, hashed password (or Google Sign-In OAuth identifier), optional verified mobile phone number (for OTP verification), profile picture, bio, interests, and optional social/gaming handles (Instagram, LinkedIn, Steam).',
      'Campus Participation Data: Event registrations, custom form answers, team memberships, live auction bids, match scores, bracket fixtures, challenge proof submissions, points ledger transactions, and Hall of Fame honours.',
      'User-Generated Media & Feedback: Photos or videos you voluntarily upload to the campus Media Gallery (subject to organizer moderation) and feedback or support tickets you submit (which may also be filed anonymously).',
      'Device & Push Notification Data: Expo / Firebase Cloud Messaging (FCM) push tokens when you enable notifications, plus standard server security logs (IP address, request timestamp, user-agent) retained strictly for rate-limiting, abuse prevention, and service reliability.',
    ],
  },
  {
    id: 'use-and-sharing',
    icon: Globe,
    title: '3. How We Use & Share Data (No Sale of Personal Data)',
    paragraphs: [
      'We do NOT sell, rent, trade, or monetize your personal data, and we do NOT serve third-party behavioral advertising.',
      'Your data is processed exclusively to: authenticate accounts and deliver verification/reset OTPs; manage event registrations, teams, brackets, live auctions, challenges, and leaderboards; send club announcements and push notifications; moderate uploaded media; and maintain audit trails for fair tournament governance.',
      'We rely on a small set of infrastructure Data Processors under contractual security obligations: Cloudflare (DNS, CDN, static web hosting, and encrypted off-server backups), Zoho ZeptoMail India (transactional OTP and notification email delivery), 2Factor.in (optional SMS OTP verification), Google LLC (optional Google Sign-In & Firebase Cloud Messaging push delivery), and Expo (mobile push transport).',
    ],
  },
  {
    id: 'security',
    icon: Lock,
    title: '4. Data Security & Storage',
    paragraphs: [
      'We implement industry-standard technical and organizational safeguards aligned with Section 8(5) of the DPDP Act, 2023 and Section 43A of the IT Act, 2000:',
    ],
    bullets: [
      'All network traffic is encrypted in transit using HTTPS / TLS 1.2+ with HSTS enforced.',
      'Passwords are salted and hashed using bcrypt; refresh tokens, OTPs, and password reset codes are stored exclusively as one-way SHA-256 digests.',
      'Database and cache instances are isolated on private internal networks with no public internet exposure; off-server database and media backups are encrypted with AES-256-CBC (PBKDF2) prior to upload.',
      'Access to administrative actions is strictly role-based (Member, Core, Coordinator, Founder) and logged in an immutable audit trail.',
    ],
  },
  {
    id: 'account-deletion',
    icon: Trash2,
    title: '5. Account Deletion, Data Retention & 45-Day Grace Period',
    paragraphs: [
      'You have the right to withdraw consent and request permanent deletion of your BITS Play account at any time — directly inside the app or via email:',
    ],
    bullets: [
      'In-App Deletion (Immediate): Open BITS Play → Profile → Settings & Privacy → Delete Account, confirm your identity, and submit your deletion request.',
      'Web / Email Deletion Request: If you no longer have access to the mobile app, email support@bgec.in from your registered email address with the subject "Account Deletion Request" and your username. We will process verified requests within 7 working days.',
      '45-Day Self-Service Restore Window: Upon submitting a deletion request, your account is immediately deactivated, active sessions and push tokens are revoked, and your profile is removed from public views. Your account enters a 45-day grace period during which you may cancel deletion by signing back in.',
      'Permanent Erasure & Anonymization: After the 45-day window expires, your personal identifiers (email address, username, phone number, password hash, OAuth tokens, and profile avatar) are permanently purged or released. Historical tournament match scores, bracket trees, and point-ledger totals are anonymized ("Deleted user") solely to preserve historical competition integrity, and mandatory security audit logs are retained for compliance.',
    ],
  },
  {
    id: 'rights',
    icon: UserCheck,
    title: '6. Your Rights Under the DPDP Act, 2023',
    paragraphs: [
      'As a Data Principal under Indian law, you have the right to: (a) obtain a summary of the personal data we process about you; (b) correct, complete, or update inaccurate profile information inside the app; (c) request erasure and account deletion as described in Section 5; (d) withdraw consent for optional notifications or profile visibility in Settings; (e) nominate another individual to exercise your rights in the event of death or incapacity; and (f) seek grievance redressal.',
      'BITS Play is intended for college students aged 18 years and older (or students admitted to BITS Pilani Goa with lawful parental/guardian consent if under 18). We do not knowingly collect personal data from children under 13.',
    ],
  },
  {
    id: 'grievance',
    icon: Mail,
    title: '7. Grievance Officer & Contact (IT Rules, 2021 & DPDP Act)',
    paragraphs: [
      'In accordance with the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021 and the Digital Personal Data Protection Act, 2023, any privacy questions, data access/erasure requests, or grievances may be addressed to our designated Grievance Officer:',
    ],
    bullets: [
      'Designation: Grievance Officer — BITS Play (BGEC & BGSC Technical Committee)',
      'Organization: BITS Goa Esports Club (BGEC) & BITS Goa Sports Club (BGSC), BITS Pilani K.K. Birla Goa Campus, Zuarinagar, Goa 403726, India',
      'Email: support@bgec.in',
      'Response Timeline: Grievances are acknowledged within 48 hours and resolved within 15 days (and no later than 30 days) from receipt.',
    ],
  },
  {
    id: 'updates',
    icon: Scale,
    title: '8. Policy Updates & Governing Law',
    paragraphs: [
      'We may update this Privacy Policy periodically as BITS Play evolves or as rules under the DPDP Act, 2023 are notified by the Government of India. Material updates will be communicated via in-app announcements and reflected by the "Last Updated" date below.',
      'This Privacy Policy is governed by the laws of the Republic of India, and any disputes shall be subject to the exclusive jurisdiction of the competent courts in Goa, India.',
    ],
  },
]

export const Privacy: React.FC = () => {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen w-full bg-[#0d1118] text-white selection:bg-[#E07352]/30 selection:text-orange-200">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-400 hover:text-[#E07352] transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to BITS Play
        </button>

        <div className="flex items-center gap-3.5 mb-5">
          <img
            src="/bits-play-logo.webp"
            alt="BITS Play"
            className="w-12 h-12 rounded-xl object-cover select-none border border-white/10"
            draggable={false}
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#E07352]">
              BITS Play &bull; BGEC &amp; BGSC
            </p>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
              Privacy Policy
            </h1>
          </div>
        </div>
        <p className="text-sm text-neutral-400 mb-2 leading-relaxed">
          How BITS Play (operated by BGEC &amp; BGSC at BITS Pilani K.K. Birla Goa Campus) collects, protects, and deletes your personal data in compliance with Indian law (DPDP Act, 2023 &amp; IT Act, 2000).
        </p>
        <p className="text-xs text-neutral-500 mb-10">
          Last Updated: {LAST_UPDATED} &bull; Contact:{' '}
          <a href="mailto:support@bgec.in" className="text-[#E07352] hover:underline">
            support@bgec.in
          </a>
        </p>

        <div className="space-y-4">
          {SECTIONS.map(({ id, icon: Icon, title, paragraphs, bullets }) => (
            <section
              key={title}
              id={id}
              className="scroll-mt-8 rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-5 sm:p-6"
            >
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-8 h-8 rounded-lg bg-[#E07352]/15 border border-[#E07352]/40 flex items-center justify-center text-[#E07352] shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <h2 className="text-base font-bold text-white">{title}</h2>
              </div>
              <div className="space-y-2.5 text-sm text-neutral-300 leading-relaxed">
                {paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
                {bullets && (
                  <ul className="list-disc pl-5 space-y-1.5 text-neutral-300 pt-1">
                    {bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/40">
          <span>&copy; 2027 BITS Play &bull; BGEC &amp; BGSC, BITS Pilani Goa</span>
          <button
            type="button"
            onClick={() => navigate('/terms')}
            className="hover:text-[#E07352] transition-colors cursor-pointer"
          >
            Terms of Service
          </button>
        </div>
      </div>
    </div>
  )
}

export default Privacy
