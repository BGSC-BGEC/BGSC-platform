import React from 'react'
import { PhoneMockup } from './PhoneMockup'
import { StoreButtons } from './StoreButtons'

export const HeroSection: React.FC = () => {
  return (
    <section
      id="top"
      className="relative w-full min-h-0 min-[1026px]:min-h-[112vh] kl-hero-bg overflow-x-clip"
    >
      {/* Giant burnt-orange BITS (vertical) + PLAY watermark — only the bottom edge melts smoothly into the background */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 top-[74px] min-[1026px]:top-[15vh] flex justify-center overflow-hidden z-0 kl-watermark-fade"
      >
        <div className="relative inline-flex items-start">
          <span
            className="kl-heading font-extrabold uppercase leading-[0.8] tracking-[-0.02em] text-[8.8vw] min-[1026px]:text-[6.2vw] mr-[1.6vw] min-[1026px]:mr-[0.9vw] mt-[1.45vw] min-[1026px]:mt-[0.85vw] whitespace-nowrap"
            style={{
              writingMode: 'vertical-rl',
              transform: 'rotate(180deg)',
              background:
                'linear-gradient(0deg, rgba(154, 52, 18, 0.62) 0%, rgba(124, 45, 18, 0.54) 70%, rgba(124, 45, 18, 0.36) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            BITS
          </span>
          <span
            className="kl-heading font-bold uppercase tracking-[-0.03em] leading-[0.84] text-[33.5vw] min-[1026px]:text-[22.5vw] whitespace-nowrap"
            style={{
              background:
                'linear-gradient(180deg, rgba(154, 52, 18, 0.56) 0%, rgba(124, 45, 18, 0.44) 60%, rgba(92, 28, 10, 0.18) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            PLAY
          </span>
        </div>
      </div>

      {/* Foreground 2-column grid */}
      <div className="relative z-10 max-w-[1600px] mx-auto px-[6%] lg:px-[5vw] pt-[196px] sm:pt-[268px] md:pt-[308px] pb-10 min-[1026px]:pt-[34vh] min-[1026px]:pb-[10vh]">
        <div className="flex flex-col-reverse min-[1026px]:flex-row items-center min-[1026px]:items-start gap-8 min-[1026px]:gap-[7vw]">
          {/* Left: Metallic WebP Phone Mockup with subtle backlight halo */}
          <div className="relative w-[78%] max-w-[300px] min-[1026px]:w-[34%] min-[1026px]:max-w-none flex justify-center min-[1026px]:mt-[14vh]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-10 -inset-y-8 -z-10"
              style={{
                background:
                  'radial-gradient(ellipse 62% 58% at 50% 42%, rgba(255, 224, 196, 0.28) 0%, rgba(249, 115, 22, 0.12) 48%, transparent 74%)',
              }}
            />
            <PhoneMockup
              variant="dashboard"
              rimLight
              className="w-full min-[1026px]:w-[23.5vw] min-[1026px]:max-w-[360px]"
            />
          </div>

          {/* Right: Headline, subtitle, store buttons, rating */}
          <div className="w-full min-[1026px]:w-[58%] text-white min-[1026px]:text-black text-center min-[1026px]:text-left min-[1026px]:pt-[26vh]">
            <h1 className="text-white min-[1026px]:text-white text-[11vw] sm:text-[7vw] min-[1026px]:text-[4.5vw] font-normal leading-[1.04] tracking-[-0.025em]">
              One App for
              <br />
              BITS Goa
              <br className="hidden min-[1026px]:inline" />
              {' '}Sports
            </h1>

            <p className="mt-4 lg:mt-[1.6vw] text-[4.1vw] sm:text-[2.4vw] min-[1026px]:text-[1.28vw] leading-[1.52] text-white/85 min-[1026px]:text-black/80 max-w-[340px] sm:max-w-[480px] min-[1026px]:max-w-[30vw] mx-auto min-[1026px]:mx-0">
              Register for tournaments, bid in live player auctions, track challenges, and climb BGSC &amp; BGEC leaderboards.
            </p>

            <StoreButtons className="mt-6 lg:mt-[2vw] mx-auto min-[1026px]:mx-0 justify-center min-[1026px]:justify-start" />

            <div className="mt-4 lg:mt-[1.4vw] text-[3.4vw] sm:text-[2vw] min-[1026px]:text-[1.02vw] font-medium text-white/85 min-[1026px]:text-black/70">
              Built for BITS Goa Sports Community &amp; BGEC
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
