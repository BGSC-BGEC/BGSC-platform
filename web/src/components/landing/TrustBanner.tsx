import React from 'react'
import { BDomeLineArt } from '@/components/ui/bdome-line-art'

const STATS = [
  { value: '2', label: 'Communities (BGSC & BGEC)' },
  { value: '10+', label: 'Sports & Esports Titles' },
  { value: 'Live', label: 'Brackets & Auctions' },
  { value: '1 App', label: 'iOS & Android' },
]

export const TrustBanner: React.FC = () => {
  return (
    <section className="relative z-10 w-full min-[1026px]:min-h-[88vh] min-h-[540px] overflow-hidden bg-black flex flex-col">
      {/* Full-bleed warm dark glow backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 72% at 80% 24%, rgba(249, 115, 22, 0.44) 0%, transparent 62%), linear-gradient(135deg, #0d0704 0%, #1c0f08 45%, #070403 100%)',
        }}
      />

      {/* Full-bleed BITS Goa B-Dome line art anchored bottom-right */}
      <BDomeLineArt
        color="#fb923c"
        strokeWidth={1.6}
        opacity={0.14}
        className="absolute -bottom-3 right-0 lg:right-[2vw] w-[96vw] sm:w-[78vw] max-w-[920px] h-auto"
      />

      {/* Full-width content container aligned with the rest of the page */}
      <div className="relative z-10 flex-1 max-w-[1600px] w-full mx-auto px-[7%] lg:px-[5vw] py-20 lg:py-[7vw] flex flex-col justify-between gap-16">
        <h2 className="text-[10vw] sm:text-[6.5vw] min-[1026px]:text-[4.6vw] font-normal leading-[1.04] tracking-[-0.025em] text-white min-[1026px]:w-[48%]">
          Built for BITS Goa
        </h2>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10 lg:gap-[3vw]">
          {STATS.map((stat) => (
            <div key={stat.label}>
              <div className="kl-heading text-4xl sm:text-5xl lg:text-[4.2vw] font-medium tracking-[-0.03em] text-white pb-3 border-b border-white/25">
                {stat.value}
              </div>
              <p className="mt-3 text-sm lg:text-[1.15vw] text-white/80 font-medium">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
