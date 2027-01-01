import React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  FileText,
  UserCheck,
  Trophy,
  Camera,
  ShieldAlert,
  Scale,
  Mail,
} from 'lucide-react'

const LAST_UPDATED = 'January 2, 2027'

interface TermSection {
  id?: string
  icon: React.ComponentType<{ className?: string }>
  title: string
  paragraphs: string[]
  bullets?: string[]
}

const SECTIONS: TermSection[] = [
  {
    id: 'acceptance',
    icon: FileText,
    title: '1. Acceptance of Terms',
    paragraphs: [
      'Welcome to BITS Play (https://bgec.in and the BITS Play mobile applications), the official campus sports, esports, leagues, and community platform operated by the BITS Goa Esports Club (BGEC) and BITS Goa Sports Club (BGSC) at BITS Pilani, K.K. Birla Goa Campus, Goa, India.',
      'These Terms of Service constitute a legally binding electronic contract under the Indian Contract Act, 1872 and the Information Technology Act, 2000. By registering for an account or using BITS Play, you agree to be bound by these Terms and our Privacy Policy.',
    ],
  },
  {
    id: 'eligibility',
    icon: UserCheck,
    title: '2. Eligibility & Account Responsibilities',
    paragraphs: [
      'BITS Play is built for members of the BITS Pilani Goa community and authorized invited participants in campus festivals and inter-college events.',
    ],
    bullets: [
      'You must provide accurate registration information and maintain only one personal account unless explicitly authorized by coordinators.',
      'You are responsible for safeguarding your password, OTP codes, and logged-in devices, and for all activity conducted through your account.',
      'Accounts with elevated roles (Member, Core, Coordinator, Founder) are granted solely for legitimate club operations and may be modified or revoked by club leadership.',
    ],
  },
  {
    id: 'fair-play',
    icon: Trophy,
    title: '3. Tournaments, Auctions, Challenges & Virtual Points',
    paragraphs: [
      'BITS Play hosts campus tournaments, team auctions, fitness and esports challenges, leaderboards, and Hall of Fame records.',
    ],
    bullets: [
      'Virtual Points Only: All BGSC/BITS Play points, auction purses, leaderboard investments, and player ratings are strictly virtual, non-monetary, non-transferable, and hold zero real-world cash value. BITS Play does not offer real-money gaming, wagering, or gambling.',
      'Fair Play & Integrity: Match-fixing, account sharing, falsifying challenge proofs, exploiting bugs, or disrupting live auctions is strictly prohibited and may result in disqualification, point reversal, or account suspension.',
      'Coordinator Decisions: Event schedules, eligibility rules, tiebreakers, and match dispute rulings issued by authorized club coordinators and referees are final.',
    ],
  },
  {
    id: 'ugc',
    icon: Camera,
    title: '4. User-Generated Content & IT Rules, 2021 Compliance',
    paragraphs: [
      'When you upload photos, videos, bios, challenge submissions, or feedback to BITS Play, you retain ownership of your content while granting BGEC and BGSC a non-exclusive, royalty-free campus license to display it within the platform and official club highlights.',
      'In compliance with Rule 3(1)(b) of the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, you agree NOT to host, display, upload, modify, publish, transmit, or share any content that:',
    ],
    bullets: [
      'Is defamatory, obscene, pornographic, invasive of another person’s privacy, harassing, hateful, or harmful to minors.',
      'Infringes any patent, trademark, copyright, or proprietary rights of another party.',
      'Contains malware, automated scraping scripts, unauthorized API bots, or attempts to overload or compromise platform security.',
      'Impersonates another student, faculty member, club official, or organization, or spreads knowingly false information.',
    ],
  },
  {
    id: 'moderation',
    icon: ShieldAlert,
    title: '5. Moderation, Suspension & Termination',
    paragraphs: [
      'Club Core organizers, Coordinators, and Founders reserve the right to reject or remove uploaded media, reverse fraudulent points, or suspend accounts that violate these Terms, the BITS Pilani Goa student code of conduct, or applicable Indian law.',
      'You may delete your own account at any time via Profile → Settings & Privacy → Delete Account (subject to the 45-day self-service restore window detailed in our Privacy Policy).',
    ],
  },
  {
    id: 'disclaimer',
    icon: Scale,
    title: '6. Disclaimers, Limitation of Liability & Governing Law',
    paragraphs: [
      'BITS Play is a student-built, non-commercial campus platform provided on an "as is" and "as available" basis without warranties of uninterrupted availability. Participation in physical sports, running events, and campus activities is voluntary and at your own risk; please follow campus safety guidelines and medical advice.',
      'To the maximum extent permitted by Indian law, BGEC, BGSC, its student developers, and BITS Pilani Goa shall not be liable for indirect, incidental, or consequential damages arising from platform downtime, schedule changes, or user disputes.',
      'These Terms are governed by the laws of the Republic of India. Any disputes arising out of or relating to BITS Play shall fall under the exclusive jurisdiction of the competent courts in Goa, India.',
    ],
  },
  {
    id: 'contact',
    icon: Mail,
    title: '7. Grievance Redressal & Contact',
    paragraphs: [
      'For questions about these Terms, tournament disputes, content takedown requests, or legal notices under the IT Rules, 2021, contact our Grievance Officer at support@bgec.in (BGEC & BGSC Technical Committee, BITS Pilani K.K. Birla Goa Campus, Zuarinagar, Goa 403726, India).',
    ],
  },
]

export const Terms: React.FC = () => {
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
              Terms of Service
            </h1>
          </div>
        </div>
        <p className="text-sm text-neutral-400 mb-2 leading-relaxed">
          Terms governing campus accounts, tournaments, virtual points, and user content on BITS Play under Indian law (Indian Contract Act, 1872 &amp; IT Act, 2000).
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
            onClick={() => navigate('/privacy')}
            className="hover:text-[#E07352] transition-colors cursor-pointer"
          >
            Privacy Policy
          </button>
        </div>
      </div>
    </div>
  )
}

export default Terms
