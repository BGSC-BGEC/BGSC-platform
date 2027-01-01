import React from 'react'
import { PhoneMockup } from './PhoneMockup'

export const AboutSection: React.FC = () => {
  return (
    <section
      id="overview"
      className="relative z-10 w-full bg-white py-20 lg:py-[8vw] px-[7%] lg:px-[5vw]"
    >
      <div className="max-w-[1600px] mx-auto">
        {/* Top split intro */}
        <div className="flex flex-col min-[1026px]:flex-row justify-between items-start gap-6 min-[1026px]:gap-[6vw]">
          <h2 className="text-[8.5vw] sm:text-[6vw] min-[1026px]:text-[3.8vw] font-normal leading-[1.06] tracking-[-0.02em] text-black min-[1026px]:w-[38vw]">
            Sports, Esports &amp; Campus Competitions in One Place
          </h2>

          <p className="text-[4vw] sm:text-[2.4vw] min-[1026px]:text-[1.35vw] leading-[1.6] text-black/80 min-[1026px]:w-[34vw] min-[1026px]:text-right">
            From football, basketball, and cricket to Valorant, Counter-Strike, and Tekken — BGSC keeps every registration, match, auction bid, and point in sync.
          </p>
        </div>

        {/* 3-phone showcase row */}
        <div className="mt-14 lg:mt-[8vw] flex flex-col min-[1026px]:flex-row items-center justify-center gap-8 min-[1026px]:gap-[3vw]">
          <div className="w-[78%] max-w-[320px] min-[1026px]:w-[22vw] min-[1026px]:max-w-[340px]">
            <PhoneMockup variant="room" />
          </div>
          <div className="w-[78%] max-w-[320px] min-[1026px]:w-[23vw] min-[1026px]:max-w-[360px] min-[1026px]:-translate-y-[2vw]">
            <PhoneMockup variant="dashboard" />
          </div>
          <div className="w-[78%] max-w-[320px] min-[1026px]:w-[22vw] min-[1026px]:max-w-[340px]">
            <PhoneMockup variant="search" />
          </div>
        </div>
      </div>
    </section>
  )
}
