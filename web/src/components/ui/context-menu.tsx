import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'

export interface ContextMenuEntry {
  type?: 'item' | 'separator'
  label?: string
  icon?: React.ComponentType<{ className?: string }>
  onSelect?: () => void
  destructive?: boolean
  disabled?: boolean
}

export interface ContextMenuState<T> {
  x: number
  y: number
  data: T
}

export function useContextMenu<T>() {
  const [menu, setMenu] = useState<ContextMenuState<T> | null>(null)

  const openMenu = (e: React.MouseEvent, data: T) => {
    e.preventDefault()
    e.stopPropagation()
    setMenu({ x: e.clientX, y: e.clientY, data })
  }

  const closeMenu = () => setMenu(null)

  return { menu, openMenu, closeMenu }
}

export interface ContextMenuProps {
  x: number
  y: number
  header?: string
  items: ContextMenuEntry[]
  onClose: () => void
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  x,
  y,
  header,
  items,
  onClose,
}) => {
  const menuRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ left: x, top: y })

  // Keep menu inside the viewport
  useLayoutEffect(() => {
    const el = menuRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pad = 8
    const left = Math.max(pad, Math.min(x, window.innerWidth - rect.width - pad))
    const top = Math.max(pad, Math.min(y, window.innerHeight - rect.height - pad))
    setPos({ left, top })
  }, [x, y])

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const handleDismiss = () => onClose()

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('scroll', handleDismiss, true)
    window.addEventListener('resize', handleDismiss)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('scroll', handleDismiss, true)
      window.removeEventListener('resize', handleDismiss)
    }
  }, [onClose])

  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      style={{ left: pos.left, top: pos.top }}
      onContextMenu={(e) => e.preventDefault()}
      className="fixed z-[120] min-w-[196px] max-w-[260px] rounded-lg border border-border bg-card dark:bg-[#0d0d0d] py-1.5 shadow-xl"
    >
      {header && (
        <div className="px-3 py-1.5 mb-1 border-b border-border text-[11px] font-medium text-muted-foreground truncate">
          {header}
        </div>
      )}
      {items.map((item, idx) => {
        if (item.type === 'separator') {
          return <div key={`sep-${idx}`} className="my-1 border-t border-border" />
        }
        const Icon = item.icon
        return (
          <button
            key={`${item.label}-${idx}`}
            type="button"
            role="menuitem"
            disabled={item.disabled}
            onClick={() => {
              if (item.disabled) return
              onClose()
              item.onSelect?.()
            }}
            className={cn(
              'w-full flex items-center gap-2.5 px-3 py-1.5 text-xs text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
              item.destructive
                ? 'text-rose-500 hover:bg-rose-500/10'
                : 'text-foreground hover:bg-muted/60'
            )}
          >
            {Icon && (
              <Icon
                className={cn(
                  'w-3.5 h-3.5 shrink-0',
                  item.destructive ? 'text-rose-500' : 'text-muted-foreground'
                )}
              />
            )}
            <span className="truncate">{item.label}</span>
          </button>
        )
      })}
    </div>,
    document.body
  )
}

export function copyText(text: string) {
  if (!text) return
  navigator.clipboard?.writeText(text).catch(() => {
    // Fallback ignored in restricted contexts
  })
}
