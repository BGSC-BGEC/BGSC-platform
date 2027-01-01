import React, { useEffect, useRef } from 'react'

interface ParticleGridProps {
  className?: string
  /** Grid rows/columns on desktop (mobile automatically uses a smaller grid). */
  density?: number
  /** HSL hue for particles (defaults to BGSC orange). */
  hue?: number
}

interface Particle {
  baseX: number
  baseY: number
  x: number
  y: number
  radius: number
  alpha: number
  lightness: number
  dampening: number
  follow: number
}

export const ParticleGrid: React.FC<ParticleGridProps> = ({
  className = '',
  density = 13,
  hue = 24,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = 0
    let height = 0
    let lastWidth = 0
    let dpr = 1
    let rafId = 0
    let particles: Particle[] = []

    const target = { x: 0, y: 0 }
    let isAutoMode = true
    let lastPointerMove = 0
    let startTime = performance.now()

    const init = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(rect.width, 1)
      height = Math.max(rect.height, 1)
      dpr = Math.min(window.devicePixelRatio || 1, 2)

      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const isMobile = width < 640
      const rows = isMobile ? Math.min(density, 9) : density
      const spacing = isMobile ? 26 : 30
      const half = ((rows - 1) * spacing) / 2
      const center = (rows - 1) / 2
      const maxDist = Math.sqrt(center * center + center * center) || 1

      particles = []
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < rows; c++) {
          const dist = Math.sqrt((r - center) ** 2 + (c - center) ** 2)
          const norm = dist / maxDist
          const baseX = width / 2 + c * spacing - half
          const baseY = height / 2 + r * spacing - half

          particles.push({
            baseX,
            baseY,
            x: 0,
            y: 0,
            radius: Math.max(1.2, (1 - norm * 0.65) * (isMobile ? 2.6 : 3.2)),
            alpha: Math.max(0.08, (1 - norm * 0.85) * 0.85),
            lightness: Math.round(Math.max(32, 68 - norm * 32)),
            dampening: Math.max(0.28, 1 - norm * 0.72),
            // Closer particles react faster, outer ones lag behind for the wave effect
            follow: Math.max(0.04, 0.14 - norm * 0.095),
          })
        }
      }
    }

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height)
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        ctx.fillStyle = `hsla(${hue}, 92%, ${p.lightness}%, ${p.alpha})`
        ctx.beginPath()
        ctx.arc(p.baseX + p.x, p.baseY + p.y, p.radius, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick)
      if (document.hidden) return

      if (!isAutoMode && now - lastPointerMove > 3500) {
        isAutoMode = true
        startTime = now
      }

      if (isAutoMode) {
        const t = (now - startTime) * 0.001
        const ampX = Math.min(width * 0.18, 180)
        const ampY = Math.min(height * 0.16, 120)
        target.x = Math.sin(t * 0.35) * ampX + Math.sin(t * 0.19) * (ampX * 0.4)
        target.y = Math.cos(t * 0.25) * ampY + Math.cos(t * 0.21) * (ampY * 0.35)
      }

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        const tx = target.x * p.dampening
        const ty = target.y * p.dampening
        p.x += (tx - p.x) * p.follow
        p.y += (ty - p.y) * p.follow
      }

      drawFrame()
    }

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      target.x = (e.clientX - (rect.left + rect.width / 2)) * 0.55
      target.y = (e.clientY - (rect.top + rect.height / 2)) * 0.55
      isAutoMode = false
      lastPointerMove = performance.now()
    }

    const handleResize = () => {
      // Ignore mobile height-only resizes (e.g. URL bar / virtual keyboard)
      if (window.innerWidth === lastWidth) return
      lastWidth = window.innerWidth
      init()
      if (prefersReducedMotion) drawFrame()
    }

    lastWidth = window.innerWidth
    init()
    drawFrame()

    if (!prefersReducedMotion) {
      rafId = requestAnimationFrame(tick)
      window.addEventListener('pointermove', handlePointerMove, { passive: true })
    }
    window.addEventListener('resize', handleResize, { passive: true })

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('resize', handleResize)
    }
  }, [density, hue])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  )
}

export default ParticleGrid
