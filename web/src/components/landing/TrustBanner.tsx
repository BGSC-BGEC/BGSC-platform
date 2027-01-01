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
    <section className="relative z-10 w-full bg-black py-16 lg:py-[6vw] px-[7%] lg:px-[10vw] flex items-center justify-center min-[1026px]:min-h-screen">
      <div className="relative w-full max-w-[1440px] min-[1026px]:h-[74vh] min-h-[480px] rounded-[20px] lg:rounded-[1.6vw] overflow-hidden border border-white/10">
        {/* Lightweight layered editorial photo-style backdrop (no heavy blur or external image) */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 70% at 80% 20%, rgba(249, 115, 22, 0.52) 0%, transparent 60%), linear-gradient(135deg, #1c0f08 0%, #2a1409 45%, #0d0704 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-black/25"
        />
        <BDomeLineArt
          color="#fb923c"
          strokeWidth={1.6}
          opacity={0.14}
          className="absolute -bottom-2 right-0 w-[85%] max-w-[680px] h-auto"
        />

        {/* Overlay content */}
        <div className="relative z-10 h-full p-7 sm:p-10 lg:p-[3.5vw] flex flex-col justify-between gap-12">
          <h2 className="text-[9vw] sm:text-[6vw] min-[1026px]:text-[3.8vw] font-normal leading-[1.06] tracking-[-0.02em] text-white min-[1026px]:w-[50%]">
            Built for BITS Goa
          </h2>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-8 lg:gap-[2.5vw]">
            {STATS.map((stat) => (
              <div key={stat.label}>
                <div className="kl-heading text-4xl sm:text-5xl lg:text-[4vw] font-medium tracking-[-0.03em] text-white pb-3 border-b border-white/30">
                  {stat.value}
                </div>
                <p className="mt-3 text-sm lg:text-[1.15vw] text-white/80 font-medium">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
