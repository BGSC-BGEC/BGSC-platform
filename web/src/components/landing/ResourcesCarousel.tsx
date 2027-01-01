import React, { useRef } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { PillButton } from './PillButton'

const ARTICLES = [
  {
    title: 'How Player Auctions & Team Purses Work',
    gradient: 'linear-gradient(160deg, #2b1810 0%, #1d100b 55%, #0c0705 100%)',
  },
  {
    title: 'Completing Campus Fitness & Esports Challenges',
    gradient: 'linear-gradient(160deg, #ea580c 0%, #9a3412 60%, #1a0902 100%)',
  },
  {
    title: 'Customizing Your BGSC & BGEC Player Card',
    gradient: 'linear-gradient(160deg, #27272a 0%, #18181b 55%, #09090b 100%)',
  },
  {
    title: 'How Season Points & Leaderboards Are Calculated',
    gradient: 'linear-gradient(160deg, #431407 0%, #260d05 60%, #0d0502 100%)',
  },
  {
    title: 'Registering a Squad & Checking In on Match Day',
    gradient: 'linear-gradient(160deg, #7c2d12 0%, #3b1206 60%, #0f0502 100%)',
  },
]

export const ResourcesCarousel: React.FC = () => {
  const scrollerRef = useRef<HTMLDivElement>(null)

  const scrollByCard = (dir: -1 | 1) => {
    const el = scrollerRef.current
    if (!el) return
    const step = Math.max(el.clientWidth * 0.6, 280)
    el.scrollBy({ left: dir * step, behavior: 'smooth' })
  }

  return (
    <section
      id="resources"
      className="relative z-10 w-full bg-white py-20 lg:py-[7vw] overflow-x-clip"
    >
      <div className="max-w-[1600px] mx-auto px-[7%] lg:px-[5vw]">
        <div className="space-y-3">
          <h2 className="text-[8.5vw] sm:text-[6vw] min-[1026px]:text-[3.8vw] font-normal leading-[1.06] tracking-[-0.02em] text-black min-[1026px]:w-[55vw]">
            Guides &amp; Highlights from BITS Play
          </h2>
          <p className="text-[4vw] sm:text-[2.4vw] min-[1026px]:text-[1.35vw] leading-[1.55] text-black/75 max-w-[540px] min-[1026px]:max-w-[30vw]">
            Quick walkthroughs covering auctions, challenges, player cards, and how scoring works.
          </p>
        </div>

        <div className="mt-10 lg:mt-[4vw] flex flex-col min-[1026px]:flex-row items-stretch gap-8 min-[1026px]:gap-[3vw]">
          {/* Left column: CTA + nav arrows */}
          <div className="min-[1026px]:w-[22%] flex flex-row min-[1026px]:flex-col items-center min-[1026px]:items-start justify-between shrink-0 gap-4">
            <PillButton
              label="View Highlights"
              href="#resources"
              variant="primary"
              className="px-6 py-3 lg:px-[1.8vw] lg:py-[0.9vw] text-sm lg:text-[1.05vw]"
            />

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => scrollByCard(-1)}
                aria-label="Previous slide"
                className="kl-circle-btn w-11 h-11 lg:w-[3.2vw] lg:h-[3.2vw] rounded-full flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 lg:w-[1.2vw] lg:h-[1.2vw]" />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard(1)}
                aria-label="Next slide"
                className="kl-circle-btn w-11 h-11 lg:w-[3.2vw] lg:h-[3.2vw] rounded-full flex items-center justify-center cursor-pointer"
              >
                <ArrowRight className="w-4 h-4 lg:w-[1.2vw] lg:h-[1.2vw]" />
              </button>
            </div>
          </div>

          {/* Right horizontal card track */}
          <div
            ref={scrollerRef}
            className="flex-1 overflow-x-auto kl-no-scrollbar snap-x snap-mandatory flex gap-4 lg:gap-[1.6vw] pb-2"
          >
            {ARTICLES.map((article, idx) => (
              <article
                key={article.title}
                className="group relative snap-start shrink-0 w-[80vw] sm:w-[44vw] min-[1026px]:w-[26vw] min-[1026px]:max-w-[400px] h-[96vw] sm:h-[52vw] min-[1026px]:h-[30vw] min-[1026px]:max-h-[440px] rounded-[20px] lg:rounded-[1.4vw] overflow-hidden cursor-pointer"
                style={{ background: article.gradient }}
              >
                {/* Subtle editorial number */}
                <div
                  aria-hidden="true"
                  className="absolute top-5 left-6 kl-heading text-sm font-medium tracking-widest text-white/45"
                >
                  0{idx + 1}
                </div>

                {/* Frosted bottom drawer (always visible on touch, slides up on desktop hover) */}
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 bg-black/45 backdrop-blur-md transition-all duration-300 ease-out min-[1026px]:translate-y-full min-[1026px]:opacity-0 min-[1026px]:group-hover:translate-y-0 min-[1026px]:group-hover:opacity-100">
                  <h3 className="text-lg sm:text-xl min-[1026px]:text-[1.4vw] font-medium text-white leading-snug">
                    {article.title}
                  </h3>
                  <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-white/80">
                    Learn more <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>

                {/* Always-visible title fallback on desktop before hover */}
                <div className="hidden min-[1026px]:block absolute inset-x-0 bottom-0 p-6 transition-opacity duration-200 group-hover:opacity-0">
                  <h3 className="text-[1.35vw] font-medium text-white leading-snug">
                    {article.title}
                  </h3>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
