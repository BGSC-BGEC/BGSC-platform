import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

export const FinalCta: React.FC = () => {
  return (
    <section
      id="cta"
      className="relative z-10 w-full h-[68vh] min-[1026px]:h-screen bg-[#f5f5f5] flex flex-col items-center justify-center px-[7%] lg:px-[5vw] text-center"
    >
      <a
        href="#top"
        className="kl-pill-btn w-[84vw] max-w-[460px] min-[1026px]:w-[45vw] min-[1026px]:max-w-[720px] py-6 sm:py-7 min-[1026px]:py-[2.5vw] px-8 rounded-full bg-black hover:bg-neutral-900 text-white kl-heading text-2xl sm:text-3xl min-[1026px]:text-[2.7vw] font-medium tracking-[-0.02em] inline-flex items-center justify-center gap-3 transition-colors cursor-pointer"
      >
        <span>Download BGSC App</span>
        <ArrowRight className="kl-pill-arrow w-6 h-6 min-[1026px]:w-[2.2vw] min-[1026px]:h-[2.2vw]" />
      </a>

      <p className="mt-6 lg:mt-[2vw] text-base sm:text-lg min-[1026px]:text-[1.4vw] text-black/75 max-w-lg">
        Available for BITS Goa players on iOS and Android.
      </p>

      <Link
        to="/login"
        className="mt-4 text-xs sm:text-sm font-medium text-black/55 hover:text-[#ea580c] transition-colors"
      >
        Organizer? Sign in to Admin Console &rarr;
      </Link>
    </section>
  )
}
