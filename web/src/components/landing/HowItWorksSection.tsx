import React, { useEffect, useRef, useState } from 'react'
import { PillButton } from './PillButton'

const STEPS = [
  {
    title: 'Create your account',
    description: 'Sign up with email, verify your address, and pick your sports or games.',
  },
  {
    title: 'Register for an event',
    description: 'Join solo or link up with a team inside any open tournament.',
  },
  {
    title: 'Play & track progress',
    description: 'Follow schedules, brackets, live auctions, and active challenges.',
  },
  {
    title: 'Earn points & climb',
    description: 'Verified results automatically update leaderboards and your player card.',
  },
]

export const HowItWorksSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null)
  const [activeStep, setActiveStep] = useState(0)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    let rafId = 0
    const update = () => {
      rafId = 0
      const rect = section.getBoundingClientRect()
      const progress = Math.max(
        0,
        Math.min(1, (window.innerHeight * 0.65 - rect.top) / Math.max(rect.height * 0.85, 1))
      )
      setActiveStep(Math.min(STEPS.length - 1, Math.floor(progress * (STEPS.length + 0.3))))
    }

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative z-10 w-full bg-white py-20 lg:py-[7vw] px-[7%] lg:px-[5vw]"
    >
      <div className="max-w-[1600px] mx-auto text-center">
        <h2 className="text-[8.5vw] sm:text-[6vw] min-[1026px]:text-[3.8vw] font-normal leading-[1.06] tracking-[-0.02em] text-black">
          How BGSC Works
        </h2>
        <p className="mt-4 text-[4vw] sm:text-[2.4vw] min-[1026px]:text-[1.35vw] leading-[1.55] text-black/75 max-w-[680px] min-[1026px]:w-[60vw] mx-auto">
          Four simple steps to go from signing up on your phone to competing in campus tournaments, auctions, and challenges.
        </p>

        {/* Vertical Timeline */}
        <div className="mt-12 lg:mt-[5vw] flex flex-col items-center">
          {STEPS.map((step, idx) => {
            const isActive = idx <= activeStep
            return (
              <div key={step.title} className="flex flex-col items-center">
                {/* Connector SVG line + circle node */}
                <svg
                  width="20"
                  height="110"
                  viewBox="0 0 20 110"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <line
                    x1="10"
                    y1="0"
                    x2="10"
                    y2="92"
                    stroke="#d1d5db"
                    strokeWidth="2"
                  />
                  <line
                    x1="10"
                    y1="0"
                    x2="10"
                    y2="92"
                    stroke="#ea580c"
                    strokeWidth="2"
                    strokeDasharray="92"
                    strokeDashoffset={isActive ? 0 : 92}
                    className="transition-[stroke-dashoffset] duration-500 ease-out"
                  />
                  <circle
                    cx="10"
                    cy="98"
                    r="6"
                    fill={isActive ? '#ea580c' : '#f8f8f8'}
                    stroke={isActive ? '#ea580c' : '#d1d5db'}
                    strokeWidth="2"
                    className="transition-colors duration-300"
                  />
                </svg>

                <div className="mt-3 mb-2 max-w-md px-4">
                  <h3
                    className={`text-xl sm:text-2xl min-[1026px]:text-[1.65vw] font-medium tracking-[-0.015em] transition-colors duration-300 ${
                      isActive ? 'text-[#c2410c]' : 'text-black'
                    }`}
                  >
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm sm:text-base min-[1026px]:text-[1.15vw] text-[#333333]">
                    {step.description}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-12 lg:mt-[4vw]">
          <PillButton
            label="Get the BGSC App"
            href="#cta"
            variant="primary"
            className="px-7 py-3.5 lg:px-[2.2vw] lg:py-[1vw] text-sm lg:text-[1.1vw]"
          />
        </div>
      </div>
    </section>
  )
}
