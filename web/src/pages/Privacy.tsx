import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ShieldCheck, Calendar, Activity, Trash, Users, Mail } from 'lucide-react'

const SECTIONS = [
  {
    icon: ShieldCheck,
    title: 'Account & Profile Data',
    body: 'BGSC stores the information you provide when you sign in — your name, BITS email address, profile photo, department, and role within the club. This data is used solely to operate club events, verify eligibility, and display your profile to coordinators and fellow participants.',
  },
  {
    icon: Calendar,
    title: 'Event Registrations',
    body: 'When you register for a tournament, league, or campus event, we record your team affiliation, participation status, match results, and awarded points. These records power brackets, leaderboards, and the Hall of Fame.',
  },
  {
    icon: Activity,
    title: 'Optional Strava Activity Sync',
    body: 'If you choose to connect Strava, we access only the activity data needed to verify fitness challenges and award points. Connecting is entirely optional; you can disconnect at any time from your profile, after which syncing stops. We never post to Strava on your behalf.',
  },
  {
    icon: Trash,
    title: 'Account Deletion & Grace Period',
    body: 'You may request deletion of your account at any time. After a request, your account enters a short grace period (7 days) during which you can cancel the deletion by signing back in. Once the grace period ends, your personal profile data is removed, while anonymized historical match results may be retained for leaderboard integrity.',
  },
  {
    icon: Users,
    title: 'Sharing & Club Conduct',
    body: 'Your data is visible to BGSC coordinators and organizers for event administration. We do not sell personal information to third parties. All members are expected to follow the club code of conduct; violations may result in suspension or removal from club activities.',
  },
  {
    icon: Mail,
    title: 'Support Contact',
    body: 'Questions about your data, privacy requests, or account deletion can be sent to the BGSC core team through the club support email or by reaching out to any coordinator on campus.',
  },
]

export const Privacy: React.FC = () => {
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
          Privacy Policy
        </h1>
        <p className="text-sm text-neutral-400 mb-10">
          BITS Goa Sports &amp; Gaming Club (BGSC) — how we handle your information.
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
            onClick={() => navigate('/terms')}
            className="hover:text-amber-400 transition-colors cursor-pointer"
          >
            Terms of Service
          </button>
        </div>
      </div>
    </div>
  )
}

export default Privacy
