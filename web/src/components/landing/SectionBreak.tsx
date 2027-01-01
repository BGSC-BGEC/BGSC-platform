import React, { useEffect, useRef } from 'react'

const STATEMENT =
  'Every match, bid, and challenge counts toward your season. BITS Play keeps your history, standings, and squads together from day one to the finals.'
const WORDS = STATEMENT.split(' ')

// Muted silver-grey -> BGSC orange (#ea580c)
const FROM_RGB = [208, 211, 218] as const
const TO_RGB = [234, 88, 12] as const

const smoothstep = (x: number) => {
  const c = Math.max(0, Math.min(1, x))
  return c * c * (3 - 2 * c)
}

export const SectionBreak: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null)
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([])

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) {
      wordRefs.current.forEach((el) => {
        if (!el) return
        el.style.color = `rgb(${TO_RGB[0]}, ${TO_RGB[1]}, ${TO_RGB[2]})`
        el.style.opacity = '1'
        el.style.transform = ''
      })
      return
    }

    let rafId = 0
    let current = 0
    let target = 0

    // Overlapping sweep width (in words) so adjacent words transition fluidly together
    const SPREAD = 2.6

    const renderWords = (progress: number) => {
      const head = progress * (WORDS.length + SPREAD)
      for (let i = 0; i < wordRefs.current.length; i++) {
        const el = wordRefs.current[i]
        if (!el) continue
        const t = smoothstep((head - i) / SPREAD)
        const r = Math.round(FROM_RGB[0] + (TO_RGB[0] - FROM_RGB[0]) * t)
        const g = Math.round(FROM_RGB[1] + (TO_RGB[1] - FROM_RGB[1]) * t)
        const b = Math.round(FROM_RGB[2] + (TO_RGB[2] - FROM_RGB[2]) * t)
        el.style.color = `rgb(${r}, ${g}, ${b})`
        el.style.opacity = `${(0.32 + t * 0.68).toFixed(3)}`
        el.style.transform = `translate3d(0, ${((1 - t) * 4).toFixed(2)}px, 0)`
      }
    }

    const tick = () => {
      current += (target - current) * (window.innerWidth >= 1026 ? 0.04 : 0.1)
      if (Math.abs(target - current) < 0.001) {
        current = target
        renderWords(current)
        rafId = 0
        return
      }
      renderWords(current)
      rafId = requestAnimationFrame(tick)
    }

    const updateTarget = () => {
      const rect = section.getBoundingClientRect()
      // Hold at 100% orange briefly at the end before sticky unpins
      const scrollable = Math.max(rect.height - window.innerHeight * 1.15, 1)
      target = Math.max(0, Math.min(1, (-rect.top) / scrollable))
      if (!rafId) rafId = requestAnimationFrame(tick)
    }

    updateTarget()
    current = target
    renderWords(current)

    window.addEventListener('scroll', updateTarget, { passive: true })
    window.addEventListener('resize', updateTarget, { passive: true })
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', updateTarget)
      window.removeEventListener('resize', updateTarget)
    }
  }, [])

  return (
    <section
      id="statement"
      ref={sectionRef}
      className="relative z-10 h-[155vh] min-[1026px]:h-[420vh] bg-white"
    >
      <div className="sticky top-0 h-screen flex items-center justify-center px-[7%] lg:px-[5vw]">
        <h3 className="w-full max-w-[1200px] min-[1026px]:w-[78%] text-[8.5vw] sm:text-[6vw] min-[1026px]:text-[4.6vw] font-medium leading-[1.32] tracking-[-0.03em] text-center">
          {WORDS.map((word, idx) => (
            <span
              key={`${word}-${idx}`}
              ref={(el) => {
                wordRefs.current[idx] = el
              }}
              style={{ color: `rgb(${FROM_RGB[0]}, ${FROM_RGB[1]}, ${FROM_RGB[2]})`, opacity: 0.32 }}
              className="inline-block mr-[0.26em] will-change-[transform,opacity]"
            >
              {word}
            </span>
          ))}
        </h3>
      </div>
    </section>
  )
}
