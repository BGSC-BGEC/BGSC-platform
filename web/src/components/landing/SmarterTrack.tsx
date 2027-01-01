import React, { useEffect, useRef } from 'react'
import { CalendarCheck, UserCheck, ClipboardList, Brain, Sparkles } from 'lucide-react'

const CARDS = [
  {
    title: 'Pick Your Event',
    desc: 'Browse upcoming sports cups, esports tournaments, and challenges across campus in one feed.',
    icon: CalendarCheck,
    dark: false,
  },
  {
    title: 'Join Solo or With a Squad',
    desc: 'Register in seconds, create or join a team with a code, and track your entry status.',
    icon: UserCheck,
    dark: true,
  },
  {
    title: 'Matches & Live Results',
    desc: 'Check fixtures, bracket progressions, and verified results right as rounds wrap up.',
    icon: ClipboardList,
    dark: false,
  },
  {
    title: 'Earn Season Points',
    desc: 'Every tournament run, attendance check-in, and completed challenge updates your ledger.',
    icon: Brain,
    dark: true,
  },
  {
    title: 'Level Up Your Card',
    desc: 'Climb the leaderboard, unlock card tiers, and earn a permanent spot in the Hall of Fame.',
    icon: Sparkles,
    dark: false,
  },
]

export const SmarterTrack: React.FC = () => {
  const wrapperRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const wrapper = wrapperRef.current
    const track = trackRef.current
    if (!wrapper || !track) return

    let rafId = 0
    let currentX = 0
    let targetX = 0

    const step = () => {
      currentX += (targetX - currentX) * 0.035
      if (Math.abs(targetX - currentX) < 0.25) {
        currentX = targetX
        track.style.transform = `translate3d(${currentX}px, 0, 0)`
        rafId = 0
        return
      }
      track.style.transform = `translate3d(${currentX}px, 0, 0)`
      rafId = requestAnimationFrame(step)
    }

    const update = () => {
      // Only run sticky horizontal translation on desktop (>1025px); mobile uses native swipe scroll
      if (window.innerWidth <= 1025) {
        track.style.transform = ''
        currentX = 0
        targetX = 0
        if (rafId) {
          cancelAnimationFrame(rafId)
          rafId = 0
        }
        return
      }
      const rect = wrapper.getBoundingClientRect()
      const scrollable = Math.max(rect.height - window.innerHeight, 1)
      const progress = Math.max(0, Math.min(1, -rect.top / scrollable))
      const maxShift = Math.max(track.scrollWidth - window.innerWidth + window.innerWidth * 0.1, 0)
      targetX = -progress * maxShift
      if (!rafId) rafId = requestAnimationFrame(step)
    }

    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update, { passive: true })
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return (
    <section
      id="smarter"
      ref={wrapperRef}
      className="relative z-10 w-full bg-white min-[1026px]:h-[480vh] py-16 min-[1026px]:py-0"
    >
      <div className="min-[1026px]:sticky min-[1026px]:top-0 min-[1026px]:h-screen flex flex-col justify-center overflow-x-hidden min-[1026px]:py-[5vh]">
        {/* Header — split row matching Overview & Features so everything fits comfortably in 100vh */}
        <div className="max-w-[1600px] w-full mx-auto px-[7%] lg:px-[5vw] mb-8 lg:mb-[3.5vh] flex flex-col min-[1026px]:flex-row justify-between items-start gap-4 min-[1026px]:gap-[6vw]">
          <h2 className="text-[8.5vw] sm:text-[6vw] min-[1026px]:text-[3.4vw] font-normal leading-[1.06] tracking-[-0.02em] text-black min-[1026px]:w-[52%]">
            Every Season Builds Your BITS Play Profile
          </h2>
          <p className="text-[4vw] sm:text-[2.4vw] min-[1026px]:text-[1.25vw] leading-[1.55] text-black/75 max-w-[600px] min-[1026px]:max-w-[32vw] min-[1026px]:text-right">
            Your matches, auction history, challenges, and points stay connected on one profile across every semester.
          </p>
        </div>

        {/* Track: native swipe on mobile, scroll-linked horizontal track on desktop */}
        <div className="max-[1025px]:overflow-x-auto max-[1025px]:kl-no-scrollbar max-[1025px]:snap-x max-[1025px]:snap-mandatory px-[7%] lg:px-[5vw]">
          <div
            ref={trackRef}
            className="flex gap-4 lg:gap-[1.9vw] w-max will-change-transform pb-2"
          >
            {CARDS.map((card) => {
              const Icon = card.icon
              return (
                <article
                  key={card.title}
                  className={`max-[1025px]:snap-start w-[78vw] sm:w-[44vw] min-[1026px]:h-[52vh] min-[1026px]:w-auto min-[1026px]:max-w-[420px] aspect-[440/477] rounded-3xl min-[1026px]:rounded-xl p-6 sm:p-7 min-[1026px]:p-[2vw] flex flex-col justify-between shrink-0 text-white ${
                    card.dark ? 'kl-smarter-dark' : 'bg-[#ea580c]'
                  }`}
                >
                  <div className="h-[34%] flex items-start">
                    <div className="w-12 h-12 min-[1026px]:w-[3vw] min-[1026px]:h-[3vw] rounded-xl bg-white/12 flex items-center justify-center">
                      <Icon className="w-6 h-6 min-[1026px]:w-[1.5vw] min-[1026px]:h-[1.5vw] text-white" />
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    <h3 className="text-2xl sm:text-3xl min-[1026px]:text-[1.9vw] font-normal leading-[1.15] tracking-[-0.02em]">
                      {card.title}
                    </h3>
                    <p className="text-sm sm:text-base min-[1026px]:text-[1vw] leading-[1.5] text-white/85">
                      {card.desc}
                    </p>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
