import React, { useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'

const STORIES = [
  {
    author: 'Sports Tournaments',
    tenure: 'Football · Basketball · Cricket · Badminton · TT',
    initials: 'SP',
    quote:
      'Clean registrations, team rosters, match fixtures, and checked-in attendance — so players know when and where to show up without chasing group messages.',
  },
  {
    author: 'Esports (BGEC)',
    tenure: 'Valorant · CS · Tekken · Minecraft',
    initials: 'EC',
    quote:
      'Double-elimination brackets, live scores, and squad management built directly into the same app you already use for campus sports.',
  },
  {
    author: 'Live Player Auctions',
    tenure: 'Lots · Purses · Real-Time Bids',
    initials: 'AU',
    quote:
      'Watch lots go live, track every bid from the My Bids tab, and see team purses update instantly during draft night.',
  },
  {
    author: 'Challenges & Strava',
    tenure: 'Quests · Streaks · Auto-Sync',
    initials: 'CH',
    quote:
      'Connect your Strava account to verify fitness challenges automatically and earn points directly toward the season leaderboard.',
  },
  {
    author: 'Hall of Fame',
    tenure: 'Player Cards · Honors · Archive',
    initials: 'HF',
    quote:
      'Every season leaves a mark. Customize your BGSC or BGEC player card tier and look back on past champions anytime.',
  },
]

export const StoriesCarousel: React.FC = () => {
  const [index, setIndex] = useState(0)
  const slide = STORIES[index]

  const prev = () => setIndex((i) => (i - 1 + STORIES.length) % STORIES.length)
  const next = () => setIndex((i) => (i + 1) % STORIES.length)

  return (
    <section
      id="stories"
      className="relative z-10 w-full bg-white py-20 lg:py-[7vw] px-[7%] lg:px-[5vw]"
    >
      <div className="max-w-[1600px] mx-auto">
        <div className="mb-10 lg:mb-[3.5vw] space-y-3">
          <h2 className="text-[8.5vw] sm:text-[6vw] min-[1026px]:text-[3.8vw] font-normal leading-[1.06] tracking-[-0.02em] text-black min-[1026px]:w-[48vw]">
            One App Across Every Arena
          </h2>
          <p className="text-[4vw] sm:text-[2.4vw] min-[1026px]:text-[1.35vw] leading-[1.55] text-black/75 max-w-[600px] min-[1026px]:max-w-[42vw]">
            Whether you are playing on the field, competing in LT-1, or bidding on draft night, everything lives under one roof.
          </p>
        </div>

        <div className="grid grid-cols-1 min-[1026px]:grid-cols-[minmax(0,1fr)_auto] gap-6 min-[1026px]:gap-[2.5vw] items-end">
          {/* Testimonial Card */}
          <div className="rounded-[20px] lg:rounded-[1.6vw] border border-[#ea580c] p-6 sm:p-8 lg:px-[3vw] lg:py-[3.2vw] min-h-[260px] lg:min-h-[23.5vw] flex flex-col sm:flex-row gap-6 lg:gap-[3vw] items-start sm:items-center bg-white">
            {/* Grayscale editorial portrait placeholder */}
            <div className="w-24 h-24 sm:w-40 sm:h-40 lg:w-[17vw] lg:h-[17vw] rounded-2xl lg:rounded-[1.1vw] bg-gradient-to-br from-neutral-200 via-neutral-300 to-neutral-500 flex items-center justify-center shrink-0 select-none">
              <span className="kl-heading text-2xl sm:text-4xl lg:text-[3.6vw] font-medium text-neutral-700/80 tracking-tight">
                {slide.initials}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              {/* Double quote SVG */}
              <svg
                viewBox="0 0 36 28"
                fill="none"
                aria-hidden="true"
                className="w-7 h-5 lg:w-[2.4vw] lg:h-[1.9vw] text-[#ea580c] mb-4"
              >
                <path
                  d="M0 28V16.8C0 7.2 5.4 1.6 15.2 0l1.4 3.4C11.4 4.8 8.6 8 8.2 13H15v15H0zm20 0V16.8C20 7.2 25.4 1.6 35.2 0l1.4 3.4C31.4 4.8 28.6 8 28.2 13H35v15H20z"
                  fill="currentColor"
                />
              </svg>

              <p className="text-base sm:text-lg lg:text-[1.45vw] leading-[1.55] text-black">
                &ldquo;{slide.quote}&rdquo;
              </p>

              <div className="mt-6">
                <p className="text-base lg:text-[1.25vw] font-semibold text-[#ea580c]">
                  {slide.author}
                </p>
                <p className="text-xs lg:text-[0.95vw] text-neutral-500 mt-0.5">
                  {slide.tenure}
                </p>
              </div>
            </div>
          </div>

          {/* Circular Nav Buttons */}
          <div className="flex items-center gap-3 justify-start min-[1026px]:justify-end">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous slide"
              className="kl-circle-btn w-11 h-11 lg:w-[3.2vw] lg:h-[3.2vw] rounded-full flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 lg:w-[1.2vw] lg:h-[1.2vw]" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next slide"
              className="kl-circle-btn w-11 h-11 lg:w-[3.2vw] lg:h-[3.2vw] rounded-full flex items-center justify-center cursor-pointer"
            >
              <ArrowRight className="w-4 h-4 lg:w-[1.2vw] lg:h-[1.2vw]" />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
