import React from 'react'

interface StoreButtonsProps {
  className?: string
  compact?: boolean
  /** Use crisp black App Store styling when placed on a solid orange background (e.g. footer). */
  onOrange?: boolean
  appleHref?: string
  googleHref?: string
}

const AppleMark = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg viewBox="3 1.5 18 20.5" fill="currentColor" className={`shrink-0 ${className}`} aria-hidden="true">
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.37c.68-.83 1.14-1.99 1.01-3.14-.98.04-2.17.65-2.87 1.48-.63.73-1.18 1.9-1.03 3.02 1.09.09 2.21-.55 2.89-1.36z" />
  </svg>
)

const PlayMark = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg viewBox="3 1.5 19 21" fill="currentColor" className={`shrink-0 ${className}`} aria-hidden="true">
    <path d="M3.609 1.814L13.792 12 3.61 22.186a.996.996 0 01-.61-.92V2.734a1 1 0 01.609-.92zm10.89 10.893l2.302 2.302-10.937 6.333 8.635-8.635zm3.199-3.198l2.807 1.626a1 1 0 010 1.73l-2.808 1.626L15.206 12l2.492-2.491zM5.864 2.658L16.8 8.99l-2.302 2.302-8.634-8.634z" />
  </svg>
)

export const StoreButtons: React.FC<StoreButtonsProps> = ({
  className = '',
  compact = false,
  onOrange = false,
  appleHref = '#top',
  googleHref = '#top',
}) => {
  const size = compact
    ? 'h-11 px-4 gap-2 sm:min-w-[144px]'
    : 'h-11 sm:h-[50px] px-4 sm:px-5 gap-2 sm:gap-2.5 sm:min-w-[164px]'
  const iconSize = compact ? 'w-[17px] h-[17px]' : 'w-[18px] h-[18px] sm:w-[20px] sm:h-[20px]'
  const sub = compact ? 'text-[9px]' : 'text-[9px] sm:text-[10px]'
  const main = compact ? 'text-[13px]' : 'text-[13.5px] sm:text-[15px]'

  return (
    <div className={`inline-flex flex-nowrap items-center gap-2.5 sm:gap-3 ${className}`}>
      <a
        href={appleHref}
        onClick={(e) => {
          if (appleHref === '#') e.preventDefault()
        }}
        className={`inline-flex items-center justify-center rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
          onOrange
            ? 'bg-black hover:bg-neutral-900 text-white border border-black shadow-[0_2px_10px_-2px_rgba(0,0,0,0.3)]'
            : 'bg-[#ea580c] hover:bg-[#c2410c] text-white border border-[#c2410c]/30 shadow-[0_2px_10px_-2px_rgba(234,88,12,0.35)]'
        } ${size}`}
      >
        <AppleMark className={iconSize} />
        <span className="flex flex-col leading-none text-left">
          <span className={`${sub} opacity-90 font-normal tracking-tight`}>Download on the</span>
          <span className={`${main} font-semibold tracking-tight mt-[3px]`}>App Store</span>
        </span>
      </a>

      <a
        href={googleHref}
        onClick={(e) => {
          if (googleHref === '#') e.preventDefault()
        }}
        className={`inline-flex items-center justify-center rounded-xl bg-white hover:bg-neutral-50 text-[#1a1a1a] border border-neutral-300 shadow-[0_1px_3px_rgba(0,0,0,0.08)] transition-colors cursor-pointer whitespace-nowrap ${size}`}
      >
        <PlayMark className={iconSize} />
        <span className="flex flex-col leading-none text-left">
          <span className={`${sub} opacity-70 font-normal tracking-tight`}>Get it on</span>
          <span className={`${main} font-semibold tracking-tight mt-[3px]`}>Google Play</span>
        </span>
      </a>
    </div>
  )
}
