import React, { useEffect, useRef } from 'react'

const STATEMENT =
  'Every match, bid, and challenge counts toward your season. BGSC keeps your history, standings, and squads together from day one to the finals.'
const WORDS = STATEMENT.split(' ')

export const SectionBreak: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null)
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([])

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    let rafId = 0

    const update = () => {
      rafId = 0
      const rect = section.getBoundingClientRect()
      const scrollable = Math.max(rect.height - window.innerHeight * 0.25, 1)
      const progress = Math.max(0, Math.min(1, (-rect.top + window.innerHeight * 0.15) / scrollable))

      const activeCount = progress * WORDS.length
      for (let i = 0; i < wordRefs.current.length; i++) {
        const el = wordRefs.current[i]
        if (!el) continue
        const t = Math.max(0, Math.min(1, activeCount - i))
        // Direct DOM update (zero React re-renders per scroll frame — silky smooth on mobile)
        el.style.opacity = `${0.28 + t * 0.72}`
        el.style.color = t > 0.45 ? 'rgb(234, 88, 12)' : 'rgb(190, 194, 204)'
      }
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
      id="statement"
      ref={sectionRef}
      className="relative z-10 h-[135vh] min-[1026px]:h-[165vh] bg-white"
    >
      <div className="sticky top-0 h-screen flex items-center justify-center px-[7%] lg:px-[5vw]">
        <h3 className="w-full max-w-[1200px] min-[1026px]:w-[78%] text-[8.5vw] sm:text-[6vw] min-[1026px]:text-[4.6vw] font-medium leading-[1.32] tracking-[-0.03em] text-center">
          {WORDS.map((word, idx) => (
            <span
              key={`${word}-${idx}`}
              ref={(el) => {
                wordRefs.current[idx] = el
              }}
              style={{ color: 'rgb(190, 194, 204)', opacity: 0.28 }}
              className="inline-block mr-[0.26em] transition-[color,opacity] duration-300 ease-out"
            >
              {word}
            </span>
          ))}
        </h3>
      </div>
    </section>
  )
}
