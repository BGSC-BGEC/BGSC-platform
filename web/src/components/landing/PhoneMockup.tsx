import React from 'react'

export type PhoneScreenVariant = 'dashboard' | 'room' | 'splash' | 'search'

interface PhoneMockupProps {
  variant?: PhoneScreenVariant
  /** Drop a real app screenshot path here later (e.g. "/screens/home.webp") */
  src?: string
  alt?: string
  className?: string
  cropBottom?: boolean
  /** Adds a crisp subtle rim highlight so dark side buttons pop on dark backgrounds. */
  rimLight?: boolean
}

const PLACEHOLDER_LABELS: Record<PhoneScreenVariant, string> = {
  dashboard: 'App Screenshot',
  room: 'Screen Preview',
  search: 'Screen Preview',
  splash: 'BITS Play',
}

/**
 * Renders the crisp WebP iPhone bezel (/phone-frame.webp, ~31 KB, cached once across all phones).
 * Pass `src` to display a real mobile app screenshot inside the frame; otherwise shows a clean placeholder.
 */
export const PhoneMockup: React.FC<PhoneMockupProps> = ({
  variant = 'dashboard',
  src,
  alt = 'App screen preview',
  className = '',
  cropBottom = false,
  rimLight = false,
}) => {
  return (
    <div
      className={`relative mx-auto w-full select-none ${cropBottom ? 'overflow-hidden' : ''} ${className}`}
      style={{ aspectRatio: cropBottom ? '673 / 740' : '673 / 1377' }}
    >
      <div className="relative w-full" style={{ aspectRatio: '673 / 1377' }}>
        {/* Inner screen window */}
        <div
          className={`absolute z-10 overflow-hidden flex flex-col items-center justify-center ${
            variant === 'dashboard' ? 'bg-[#111111] text-white/45' : 'bg-[#f4f4f5] text-neutral-400'
          }`}
          style={{
            top: '2.1%',
            bottom: '2.2%',
            left: '4.9%',
            right: '4.6%',
            borderRadius: '11% / 5.4%',
          }}
        >
          {src ? (
            <img
              src={src}
              alt={alt}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover object-top"
            />
          ) : variant === 'splash' ? (
            <div className="flex flex-col items-center justify-center -mt-[35%] px-6 text-center">
              <img
                src="/bits-play-logo.webp"
                alt="BITS Play"
                className="w-16 h-16 rounded-2xl object-cover shadow-md mb-3"
                draggable={false}
              />
              <div className="kl-heading text-3xl sm:text-4xl font-bold tracking-tight text-black">
                BITS Play
              </div>
              <p className="mt-1 text-[10px] font-medium text-neutral-500">
                by BGSC &amp; BGEC
              </p>
            </div>
          ) : (
            <span className="px-2 text-center text-[8px] sm:text-[10px] min-[1026px]:text-[11px] leading-tight font-medium tracking-wide uppercase">
              {PLACEHOLDER_LABELS[variant]}
            </span>
          )}
        </div>

        {/* Real metallic iPhone bezel + Dynamic Island WebP overlay */}
        <img
          src="/phone-frame.webp"
          alt=""
          aria-hidden="true"
          decoding="async"
          draggable={false}
          className={`absolute inset-0 z-20 w-full h-full object-contain pointer-events-none select-none ${
            rimLight
              ? 'brightness-125 drop-shadow-[0_0_2px_rgba(255,255,255,0.45)] drop-shadow-[0_24px_48px_rgba(0,0,0,0.42)]'
              : 'drop-shadow-[0_24px_48px_rgba(0,0,0,0.32)]'
          }`}
        />
      </div>
    </div>
  )
}
