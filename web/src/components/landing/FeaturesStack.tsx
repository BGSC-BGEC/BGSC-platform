import React, { useRef, useState } from 'react'
import {
  Home,
  BarChart3,
  Zap,
  Layers,
  Headphones,
  Calendar,
  Compass,
  ShieldCheck,
  Award,
  BadgeCheck,
  Lock,
  History,
  CreditCard,
  FileText,
  PieChart,
  Receipt,
  Cpu,
  Wifi,
  Cloud,
  Code2,
} from 'lucide-react'
import { PillButton } from './PillButton'

interface FeatureCard {
  title: string
  description: string
  items: { label: string; icon: React.ComponentType<{ className?: string }> }[]
}

const FEATURES: FeatureCard[] = [
  {
    title: 'Events & Registration',
    description:
      'Browse upcoming campus tournaments, fill dynamic forms, join teams, and keep track of your spots and check-ins.',
    items: [
      { label: 'Solo & Team Signups', icon: Calendar },
      { label: 'Live Brackets', icon: Layers },
      { label: 'Match Schedules', icon: BarChart3 },
      { label: 'Event History', icon: History },
    ],
  },
  {
    title: 'Live Auctions & Bids',
    description:
      'Follow player lots live, place bids in real time, monitor your bids, and track team rosters as drafts unfold.',
    items: [
      { label: 'Lot Queue', icon: Compass },
      { label: 'Real-Time Bidding', icon: Zap },
      { label: 'My Bids Tracker', icon: Receipt },
      { label: 'Team Rosters', icon: ShieldCheck },
    ],
  },
  {
    title: 'Leaderboards & Cards',
    description:
      'Track your points balance, view every ledger transaction, climb season rankings, and customize your BGSC or BGEC player card.',
    items: [
      { label: 'Season Rankings', icon: Award },
      { label: 'Points Ledger', icon: CreditCard },
      { label: 'Player Cards', icon: BadgeCheck },
      { label: 'Hall of Fame', icon: Lock },
    ],
  },
  {
    title: 'Challenges & Quests',
    description:
      'Take on active campus sports, esports, and fitness challenges, submit verified proof, and earn points toward Hall of Fame honours.',
    items: [
      { label: 'Active Challenges', icon: Home },
      { label: 'Verified Proofs', icon: Wifi },
      { label: 'Progress Tracking', icon: PieChart },
      { label: 'Reward Points', icon: FileText },
    ],
  },
  {
    title: 'Updates & Support',
    description:
      'Stay updated with pinned announcements, browse event media galleries, get in-app alerts, and raise support tickets anytime.',
    items: [
      { label: 'Announcements', icon: Headphones },
      { label: 'Media Gallery', icon: Cloud },
      { label: 'Notifications', icon: Cpu },
      { label: 'Feedback Tickets', icon: Code2 },
    ],
  },
]

export const FeaturesStack: React.FC = () => {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [activeIdx, setActiveIdx] = useState(0)

  const handleScroll = () => {
    const el = scrollerRef.current
    if (!el) return
    const firstCard = el.firstElementChild as HTMLElement | null
    if (!firstCard) return
    const step = firstCard.offsetWidth + 16
    if (step <= 0) return
    const idx = Math.round(el.scrollLeft / step)
    const clamped = Math.max(0, Math.min(FEATURES.length - 1, idx))
    setActiveIdx((prev) => (prev === clamped ? prev : clamped))
  }

  const scrollToCard = (idx: number) => {
    const el = scrollerRef.current
    if (!el) return
    const firstCard = el.firstElementChild as HTMLElement | null
    if (!firstCard) return
    el.scrollTo({ left: idx * (firstCard.offsetWidth + 16), behavior: 'smooth' })
  }

  return (
    <section
      id="features"
      className="relative z-10 w-full bg-white py-14 sm:py-20 lg:py-[7vw]"
    >
      <div className="max-w-[1600px] mx-auto">
        {/* Section header */}
        <div className="px-[7%] lg:px-[5vw] mb-8 lg:mb-[5vw] flex flex-col min-[1026px]:flex-row justify-between items-start gap-4 min-[1026px]:gap-[6vw]">
          <h2 className="text-[8.5vw] sm:text-[6vw] min-[1026px]:text-[3.8vw] font-normal leading-[1.06] tracking-[-0.02em] text-black max-w-[780px] min-[1026px]:max-w-[46vw]">
            Everything Inside BITS Play
          </h2>
          <p className="text-[4vw] sm:text-[2.4vw] min-[1026px]:text-[1.35vw] leading-[1.55] text-black/75 max-w-[540px] min-[1026px]:max-w-[32vw] min-[1026px]:text-right">
            Built around how BITS Goa players actually compete, draft, and stay connected across every season.
          </p>
        </div>

        {/* Mobile horizontal swipe carousel; Desktop sticky scroll-stacking cards */}
        <div
          ref={scrollerRef}
          onScroll={handleScroll}
          className="px-[7%] lg:px-[5vw] pb-4 min-[1026px]:pb-6 max-[1025px]:flex max-[1025px]:items-stretch max-[1025px]:gap-4 max-[1025px]:overflow-x-auto max-[1025px]:kl-no-scrollbar max-[1025px]:snap-x max-[1025px]:snap-mandatory max-[1025px]:scroll-pl-[7%] min-[1026px]:space-y-[2.5vw]"
        >
          {FEATURES.map((card, idx) => (
            <div
              key={card.title}
              style={{
                zIndex: idx + 1,
                top: `calc(5rem + ${idx * 14}px)`,
              }}
              className="max-[1025px]:snap-start max-[1025px]:w-[82vw] sm:max-[1025px]:w-[66vw] max-[1025px]:shrink-0 min-[1026px]:sticky rounded-[24px] lg:rounded-[28px] border border-black bg-white p-6 sm:p-8 lg:p-[3.2vw] shadow-[0_12px_36px_-18px_rgba(0,0,0,0.16)]"
            >
              <div className="h-full flex flex-col min-[1026px]:flex-row items-start min-[1026px]:items-center justify-between gap-6 sm:gap-8 min-[1026px]:gap-[4vw]">
                {/* Left: Title + 2x2 icon badges */}
                <div className="w-full min-[1026px]:w-[46%]">
                  <h3 className="text-2xl sm:text-3xl min-[1026px]:text-[2.5vw] font-medium tracking-[-0.02em] text-[#ea580c] mb-5 sm:mb-6 lg:mb-[2.2vw]">
                    {card.title}
                  </h3>
                  <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:gap-[1.4vw]">
                    {card.items.map((item) => {
                      const Icon = item.icon
                      return (
                        <div key={item.label} className="flex items-center gap-2.5 sm:gap-3">
                          <div className="w-9 h-9 sm:w-10 sm:h-10 lg:w-[3.1vw] lg:h-[3.1vw] rounded-xl bg-[#ea580c]/10 text-[#ea580c] flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4 sm:w-5 sm:h-5 lg:w-[1.4vw] lg:h-[1.4vw]" />
                          </div>
                          <span className="text-xs sm:text-sm lg:text-[1.1vw] font-medium text-black leading-tight">
                            {item.label}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Right: Description + Discover More CTA */}
                <div className="w-full min-[1026px]:w-[48%] flex-1 flex flex-col items-start justify-between min-[1026px]:justify-center gap-5 sm:gap-6 lg:gap-[2vw]">
                  <p className="text-sm sm:text-lg min-[1026px]:text-[1.45vw] leading-[1.55] text-black/80 min-[1026px]:w-[90%]">
                    {card.description}
                  </p>
                  <PillButton
                    label="Discover More"
                    href="#how-it-works"
                    variant="primary"
                    className="px-6 py-3 lg:px-[1.8vw] lg:py-[0.9vw] text-sm lg:text-[1.05vw]"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile carousel dot indicators */}
        <div
          className="mt-3 flex min-[1026px]:hidden items-center justify-center gap-2 px-[7%]"
          aria-label="Feature slides"
        >
          {FEATURES.map((card, idx) => (
            <button
              key={card.title}
              type="button"
              onClick={() => scrollToCard(idx)}
              aria-label={`Show ${card.title}`}
              aria-current={activeIdx === idx ? 'true' : undefined}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                activeIdx === idx ? 'w-6 bg-[#ea580c]' : 'w-1.5 bg-black/20'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
