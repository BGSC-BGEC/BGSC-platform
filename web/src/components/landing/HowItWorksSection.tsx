import React, { useEffect, useRef } from 'react'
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

const LINE_LENGTH = 94

export const HowItWorksSection: React.FC = () => {
  const stepRefs = useRef<(HTMLDivElement | null)[]>([])
  const lineRefs = useRef<(SVGLineElement | null)[]>([])
  const dotRefs = useRef<(SVGCircleElement | null)[]>([])
  const textRefs = useRef<(HTMLDivElement | null)[]>([])
  const titleRefs = useRef<(HTMLHeadingElement | null)[]>([])

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) {
      lineRefs.current.forEach((l) => l?.setAttribute('stroke-dashoffset', '0'))
      dotRefs.current.forEach((d) => {
        d?.setAttribute('fill', '#ea580c')
        d?.setAttribute('stroke', '#ea580c')
      })
      titleRefs.current.forEach((t) => {
        if (t) t.style.color = '#c2410c'
      })
      textRefs.current.forEach((b) => {
        if (b) {
          b.style.opacity = '1'
          b.style.transform = ''
        }
      })
      return
    }

    const current = STEPS.map(() => 0)
    const target = STEPS.map(() => 0)
    let rafId = 0

    const applyStep = (i: number, p: number) => {
      const line = lineRefs.current[i]
      if (line) {
        line.setAttribute('stroke-dashoffset', `${(LINE_LENGTH * (1 - p)).toFixed(2)}`)
      }

      // Node & text activate smoothly right as the drawn line arrives (0.82 -> 1.0)
      const arrival = Math.max(0, Math.min(1, (p - 0.8) / 0.2))
      const dot = dotRefs.current[i]
      if (dot) {
        const done = arrival > 0.25
        dot.setAttribute('fill', done ? '#ea580c' : '#f8f8f8')
        dot.setAttribute('stroke', done ? '#ea580c' : '#d1d5db')
        dot.style.transform = `scale(${(1 + Math.sin(arrival * Math.PI) * 0.28).toFixed(3)})`
      }

      const title = titleRefs.current[i]
      if (title) {
        const r = Math.round(0 + 194 * arrival)
        const g = Math.round(0 + 65 * arrival)
        const b = Math.round(0 + 12 * arrival)
        title.style.color = `rgb(${r}, ${g}, ${b})`
      }

      const block = textRefs.current[i]
      if (block) {
        block.style.opacity = `${(0.32 + arrival * 0.68).toFixed(3)}`
        block.style.transform = `translate3d(0, ${((1 - arrival) * 8).toFixed(2)}px, 0)`
      }
    }

    const tick = () => {
      let moving = false
      const damp = window.innerWidth >= 1026 ? 0.045 : 0.14
      for (let i = 0; i < STEPS.length; i++) {
        current[i] += (target[i] - current[i]) * damp
        if (Math.abs(target[i] - current[i]) < 0.002) {
          current[i] = target[i]
        } else {
          moving = true
        }
        applyStep(i, current[i])
      }
      rafId = moving ? requestAnimationFrame(tick) : 0
    }

    const updateTargets = () => {
      // Draw each line strictly as it passes through the lower-middle reading zone of the viewport
      const triggerY = window.innerHeight * 0.68
      for (let i = 0; i < STEPS.length; i++) {
        const el = stepRefs.current[i]
        if (!el) continue
        const rect = el.getBoundingClientRect()
        const drawStart = rect.top
        const drawSpan = window.innerWidth >= 1026
          ? Math.max(LINE_LENGTH + 180, 300)
          : Math.max(LINE_LENGTH + 50, 140)
        target[i] = Math.max(0, Math.min(1, (triggerY - drawStart) / drawSpan))
      }
      if (!rafId) rafId = requestAnimationFrame(tick)
    }

    updateTargets()
    for (let i = 0; i < STEPS.length; i++) {
      current[i] = target[i]
      applyStep(i, current[i])
    }

    window.addEventListener('scroll', updateTargets, { passive: true })
    window.addEventListener('resize', updateTargets, { passive: true })
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', updateTargets)
      window.removeEventListener('resize', updateTargets)
    }
  }, [])

  return (
    <section
      id="how-it-works"
      className="relative z-10 w-full bg-white py-20 lg:py-[7vw] px-[7%] lg:px-[5vw]"
    >
      <div className="max-w-[1600px] mx-auto text-center">
        <h2 className="text-[8.5vw] sm:text-[6vw] min-[1026px]:text-[3.8vw] font-normal leading-[1.06] tracking-[-0.02em] text-black">
          How BITS Play Works
        </h2>
        <p className="mt-4 text-[4vw] sm:text-[2.4vw] min-[1026px]:text-[1.35vw] leading-[1.55] text-black/75 max-w-[680px] min-[1026px]:w-[60vw] mx-auto">
          Four simple steps to go from signing up on your phone to competing in campus tournaments, auctions, and challenges.
        </p>

        {/* Scroll-scrubbed vertical timeline */}
        <div className="mt-12 lg:mt-[5vw] flex flex-col items-center">
          {STEPS.map((step, idx) => (
            <div
              key={step.title}
              ref={(el) => {
                stepRefs.current[idx] = el
              }}
              className="flex flex-col items-center"
            >
              {/* Connector SVG line + circle node */}
              <svg
                width="28"
                height="120"
                viewBox="0 0 28 120"
                aria-hidden="true"
                className="shrink-0 overflow-visible"
              >
                <line
                  x1="14"
                  y1="0"
                  x2="14"
                  y2={LINE_LENGTH}
                  stroke="#d1d5db"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <line
                  ref={(el) => {
                    lineRefs.current[idx] = el
                  }}
                  x1="14"
                  y1="0"
                  x2="14"
                  y2={LINE_LENGTH}
                  stroke="#ea580c"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeDasharray={LINE_LENGTH}
                  strokeDashoffset={LINE_LENGTH}
                />
                <circle
                  ref={(el) => {
                    dotRefs.current[idx] = el
                  }}
                  cx="14"
                  cy={LINE_LENGTH + 8}
                  r="6"
                  fill="#f8f8f8"
                  stroke="#d1d5db"
                  strokeWidth="2.2"
                  style={{ transformOrigin: `14px ${LINE_LENGTH + 8}px` }}
                />
              </svg>

              <div
                ref={(el) => {
                  textRefs.current[idx] = el
                }}
                style={{ opacity: 0.32 }}
                className="mt-3 mb-4 max-w-md px-4 will-change-[transform,opacity]"
              >
                <h3
                  ref={(el) => {
                    titleRefs.current[idx] = el
                  }}
                  style={{ color: 'rgb(0, 0, 0)' }}
                  className="text-xl sm:text-2xl min-[1026px]:text-[1.65vw] font-medium tracking-[-0.015em]"
                >
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm sm:text-base min-[1026px]:text-[1.15vw] text-[#333333]">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 lg:mt-[4vw]">
          <PillButton
            label="Get BITS Play"
            href="#top"
            variant="primary"
            className="px-7 py-3.5 lg:px-[2.2vw] lg:py-[1vw] text-sm lg:text-[1.1vw]"
          />
        </div>
      </div>
    </section>
  )
}
