import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp } from 'lucide-react'
import { StoreButtons } from './StoreButtons'
import { PhoneMockup } from './PhoneMockup'

export const RevealFooter: React.FC = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      {/* Desktop spacer that reveals the fixed drawer footer underneath #faq */}
      <div
        aria-hidden="true"
        className="hidden min-[1026px]:block h-[80vh] w-full pointer-events-none"
      />

      <footer className="relative min-[1026px]:fixed min-[1026px]:bottom-0 min-[1026px]:inset-x-0 z-0 w-full min-[1026px]:h-[80vh] bg-[#ea580c] text-white px-[7%] lg:px-[5%] pt-16 lg:pt-[5vw] pb-0 overflow-hidden flex flex-col justify-between">
        {/* Top Row: Brand left, 2 link columns right */}
        <div className="max-w-[1600px] w-full mx-auto flex flex-col min-[1026px]:flex-row justify-between items-start gap-12">
          <div className="min-[1026px]:w-[34vw] space-y-5">
            <div className="inline-flex items-center gap-3.5 kl-heading text-4xl sm:text-5xl min-[1026px]:text-[4.6vw] font-bold tracking-[-0.04em] leading-none text-white select-none">
              <img
                src="/bits-play-logo.webp"
                alt="BITS Play"
                className="w-12 h-12 sm:w-14 sm:h-14 min-[1026px]:w-[4.2vw] min-[1026px]:h-[4.2vw] rounded-2xl object-cover shrink-0 shadow-md"
                draggable={false}
              />
              <span>BITS Play</span>
            </div>
            <p className="text-sm sm:text-base min-[1026px]:text-[1.15vw] leading-[1.55] text-white/90 max-w-sm min-[1026px]:w-[24vw]">
              BITS Goa Sports Community &amp; BGEC — events, auctions, challenges, and rankings in one app.
            </p>
            <div className="pt-1 origin-left min-[1026px]:scale-90">
              <StoreButtons compact onOrange />
            </div>
          </div>

          <div className="flex gap-14 sm:gap-20 min-[1026px]:gap-[7vw]">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-widest text-white/70 mb-4">
                App
              </h4>
              <ul className="space-y-2.5 text-sm sm:text-base min-[1026px]:text-[1.1vw]">
                <li>
                  <a href="#faq" className="kl-link-underline text-white/95 hover:text-white">
                    FAQ
                  </a>
                </li>
                <li>
                  <a
                    href="https://bgec.in/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="kl-link-underline text-white/95 hover:text-white"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href="https://bgec.in/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="kl-link-underline text-white/95 hover:text-white"
                  >
                    Terms &amp; Conditions
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-widest text-white/70 mb-4">
                Organizers
              </h4>
              <ul className="space-y-2.5 text-sm sm:text-base min-[1026px]:text-[1.1vw]">
                <li>
                  <Link to="/login" className="kl-link-underline text-white/95 hover:text-white">
                    Admin Console
                  </Link>
                </li>
                <li>
                  <a href="#how-it-works" className="kl-link-underline text-white/95 hover:text-white">
                    How It Works
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Meta Row */}
        <div className="relative z-10 max-w-[1600px] w-full mx-auto flex items-end justify-between text-xs sm:text-sm py-6 lg:pb-[2vw]">
          <div className="text-white/90">
            <span>&copy; 2026 BGSC &middot; BGEC</span>{' '}
            <span className="block sm:inline text-white/75">
              <span className="hidden sm:inline">&middot; </span>Built by Chaitanya Ahuja
            </span>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="kl-link-underline inline-flex items-center gap-1.5 text-white/95 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Back To Top</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Centered cropped phone mockup */}
        <div className="relative min-[1026px]:absolute min-[1026px]:bottom-0 min-[1026px]:left-1/2 min-[1026px]:-translate-x-1/2 w-[78%] max-w-[340px] min-[1026px]:w-[22vw] min-[1026px]:max-w-[360px] mx-auto mt-2 min-[1026px]:mt-0 z-0">
          <PhoneMockup variant="splash" cropBottom />
        </div>
      </footer>
    </>
  )
}
