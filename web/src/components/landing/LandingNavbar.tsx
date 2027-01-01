import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { PillButton } from './PillButton'
import { GooeyText } from '@/components/ui/gooey-text-morphing'

const BRAND_TEXTS = ['BGSC', 'BGEC']
const BRAND_LOGOS = ['/bgsc-logo.png', '/bgec-logo.png']

const NAV_LINKS = [
  { label: 'Overview', href: '#overview' },
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Arenas', href: '#stories' },
  { label: 'FAQ', href: '#faq' },
]

export const LandingNavbar: React.FC = () => {
  const [hidden, setHidden] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const logoRefs = useRef<(HTMLImageElement | null)[]>([])

  const handleBrandMorph = useCallback((fromIdx: number, toIdx: number, fraction: number) => {
    logoRefs.current.forEach((img, idx) => {
      if (!img) return
      if (idx === toIdx) {
        img.style.opacity = `${fraction}`
      } else if (idx === fromIdx) {
        img.style.opacity = `${1 - fraction}`
      } else {
        img.style.opacity = '0'
      }
    })
  }, [])

  useEffect(() => {
    let lastY = window.scrollY
    let ticking = false

    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        const y = window.scrollY
        if (y > 90) {
          setHidden(y > lastY)
        } else {
          setHidden(false)
        }
        lastY = y
        ticking = false
      })
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-transform duration-300 ease-out ${
          hidden ? '-translate-y-full' : 'translate-y-0'
        } px-[5%] lg:px-[3vw] py-4 lg:py-[1.1vw] max-[1025px]:bg-black/35 max-[1025px]:kl-glass-mobile lg:bg-transparent`}
      >
        <div className="max-w-[1600px] mx-auto flex items-center justify-between">
          {/* Logo + frame-synced BGSC / BGEC morph */}
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 select-none"
          >
            <div className="relative w-11 h-11 lg:w-[2.9vw] lg:h-[2.9vw] shrink-0">
              {BRAND_LOGOS.map((src, idx) => (
                <img
                  key={`${src}-${idx}`}
                  ref={(el) => {
                    logoRefs.current[idx] = el
                  }}
                  src={src}
                  alt={BRAND_TEXTS[idx]}
                  draggable={false}
                  style={{ opacity: idx === 0 ? 1 : 0 }}
                  className="absolute inset-0 w-full h-full object-contain select-none pointer-events-none"
                />
              ))}
            </div>
            <GooeyText
              texts={BRAND_TEXTS}
              morphTime={1.2}
              cooldownTime={1.4}
              onMorph={handleBrandMorph}
              className="h-9 lg:h-[2.6vw] w-28 lg:w-[7vw] flex items-center"
              textClassName="left-0 text-left kl-heading text-3xl md:text-3xl lg:text-[2.3vw] font-bold tracking-[-0.03em] text-white leading-none"
            />
          </a>

          {/* Desktop nav */}
          <nav className="hidden min-[1026px]:flex items-center gap-[2.4vw] text-[1vw] font-medium text-white/90">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="kl-link-underline hover:text-white transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Desktop CTA */}
          <div className="hidden min-[1026px]:flex items-center gap-[1.5vw]">
            <Link
              to="/login"
              className="kl-link-underline text-[0.95vw] font-medium text-white/85 hover:text-white transition-colors"
            >
              Admin
            </Link>
            <PillButton
              label="Get the App"
              href="#cta"
              variant="white"
              className="px-[1.8vw] py-[0.8vw] text-[0.98vw]"
            />
          </div>

          {/* Mobile hamburger */}
          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="min-[1026px]:hidden p-1 text-white cursor-pointer"
          >
            {menuOpen ? <X className="w-7 h-7" /> : <Menu className="w-7 h-7" />}
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 min-[1026px]:hidden bg-[#1a0a03] text-white pt-24 px-[7%] pb-10 flex flex-col justify-between">
          <nav className="flex flex-col gap-5 text-2xl font-medium kl-heading">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="py-2 border-b border-white/10"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="space-y-3">
            <PillButton
              label="Get the App"
              href="#cta"
              variant="white"
              onClick={() => setMenuOpen(false)}
              className="w-full py-4 text-base"
            />
            <Link
              to="/login"
              onClick={() => setMenuOpen(false)}
              className="block w-full py-3 text-center text-sm font-medium text-white/80 hover:text-white transition-colors"
            >
              Organizer? Sign in to Admin Console &rarr;
            </Link>
          </div>
        </div>
      )}
    </>
  )
}
