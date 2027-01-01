import React from 'react'
import { ArrowRight } from 'lucide-react'

interface PillButtonProps {
  label: string
  href?: string
  onClick?: () => void
  variant?: 'primary' | 'white' | 'black'
  className?: string
  arrow?: boolean
}

export const PillButton: React.FC<PillButtonProps> = ({
  label,
  href,
  onClick,
  variant = 'primary',
  className = '',
  arrow = true,
}) => {
  const styles =
    variant === 'white'
      ? 'bg-white text-black hover:bg-neutral-100'
      : variant === 'black'
      ? 'bg-black text-white hover:bg-neutral-900'
      : 'bg-[#ea580c] text-white hover:bg-[#c2410c]'

  const base = `kl-pill-btn inline-flex items-center justify-center gap-2.5 rounded-full font-medium transition-colors cursor-pointer ${styles} ${className}`

  if (href) {
    return (
      <a href={href} onClick={onClick} className={base}>
        <span>{label}</span>
        {arrow && <ArrowRight className="kl-pill-arrow w-[1.1em] h-[1.1em] shrink-0" />}
      </a>
    )
  }

  return (
    <button type="button" onClick={onClick} className={base}>
      <span>{label}</span>
      {arrow && <ArrowRight className="kl-pill-arrow w-[1.1em] h-[1.1em] shrink-0" />}
    </button>
  )
}
