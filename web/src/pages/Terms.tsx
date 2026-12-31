import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Trophy, UserCheck, HeartHandshake, Scale, Mail } from 'lucide-react'

const SECTIONS = [
  {
    icon: UserCheck,
    title: 'Eligibility & Accounts',
    body: 'BGSC accounts are intended for BITS Goa students and club members. You are responsible for keeping your sign-in credentials secure and for all activity under your account. Impersonation or sharing accounts to gain event advantage is not permitted.',
  },
  {
    icon: Trophy,
    title: 'Event Registrations & Fair Play',
    body: 'By registering for a tournament, league, or auction, you agree to play fairly and follow the rules of each event. Match results and awarded points are recorded by coordinators and are final unless a dispute is raised through the support contact below.',
  },
  {
    icon: HeartHandshake,
    title: 'Club Conduct',
    body: 'All participants must treat teammates, opponents, coordinators, and spectators with respect. Harassment, cheating, match-fixing, or abusive behavior in chat or in person may lead to point deductions, disqualification, or removal from BGSC platforms and events.',
  },
  {
    icon: Scale,
    title: 'Content & Platform Use',
    body: 'Information available on BGSC is provided for club coordination and campus competition. Do not attempt to disrupt the platform, scrape private data, or misuse administrative tools. The core team may update these terms as club operations evolve.',
  },
  {
    icon: Mail,
    title: 'Support Contact',
    body: 'For questions about these terms, event disputes, or account issues, reach out to the BGSC core team via the club support contact or any club coordinator on campus.',
  },
]

export const Terms: React.FC = () => {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen w-full bg-[#03060f] text-white selection:bg-amber-500/30 selection:text-amber-200">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-400 hover:text-amber-400 transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to BGSC
        </button>

        <img
          src="/bgsc-logo.png"
          alt="BGSC"
          className="w-12 h-12 object-contain mb-4 select-none"
          draggable={false}
        />
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white mb-2">
          Terms of Service
        </h1>
        <p className="text-sm text-neutral-400 mb-10">
          BITS Goa Sports &amp; Gaming Club (BGSC) — rules for using the platform and participating in events.
        </p>

        <div className="space-y-4">
          {SECTIONS.map(({ icon: Icon, title, body }) => (
            <section
              key={title}
              className="rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-5 sm:p-6"
            >
              <div className="flex items-center gap-2.5 mb-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <h2 className="text-base font-bold text-white">{title}</h2>
              </div>
              <p className="text-sm text-neutral-400 leading-relaxed">{body}</p>
            </section>
          ))}
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/40">
          <span>&copy; 2025 BGSC &bull; BITS Goa</span>
          <button
            type="button"
            onClick={() => navigate('/privacy')}
            className="hover:text-amber-400 transition-colors cursor-pointer"
          >
            Privacy Policy
          </button>
        </div>
      </div>
    </div>
  )
}

export default Terms
