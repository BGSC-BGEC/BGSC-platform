import React, { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../stores/authStore'
import { useThemeStore } from '../../stores/themeStore'
import { useSidebarStore } from '../../stores/sidebarStore'
import {
  LogOut,
  Sun,
  Moon,
  User,
  Bell,
  Menu,
  Search,
  ChevronDown,
  Shield,
  Layers,
  Calendar,
  Trophy,
  Megaphone,
  Gavel,
  Users as UsersIcon,
  Command,
  SlidersHorizontal,
  Image as ImageIcon,
  MessageSquare,
  Award,
  Crown,
  Target,
  CheckCheck,
} from 'lucide-react'

const PAGE_META: Record<string, { title: string; category: string; icon: React.ComponentType<{ className?: string }> }> = {
  dashboard:     { title: 'Dashboard',             category: 'Overview',    icon: Layers },
  events:        { title: 'Events & Tournaments',  category: 'Competition', icon: Calendar },
  announcements: { title: 'Announcements',         category: 'Broadcasts',  icon: Megaphone },
  users:         { title: 'Users Directory',       category: 'Community',   icon: UsersIcon },
  tournaments:   { title: 'Tournaments & Brackets',category: 'Competition', icon: Trophy },
  auction:       { title: 'Auctions Console',      category: 'Marketplace', icon: Gavel },
  media:         { title: 'Media Library',         category: 'Assets',      icon: ImageIcon },
  leaderboard:   { title: 'Leaderboards & Points', category: 'Rankings',    icon: Award },
  'points-rules':{ title: 'Points Rules',          category: 'Rankings',    icon: SlidersHorizontal },
  challenges:    { title: 'Challenges',            category: 'Activities',  icon: Target },
  'hall-of-fame':{ title: 'Hall of Fame',          category: 'Heritage',    icon: Crown },
  feedback:      { title: 'Feedback & Support',    category: 'System',      icon: MessageSquare },
}

const NOTIFICATIONS = [
  { id: '1', title: 'New registration in Valorant Invitational', time: '5m ago', unread: true },
  { id: '2', title: 'Player lot bid updated: Kabir Sen (54,000 pts)', time: '22m ago', unread: true },
  { id: '3', title: 'Inclement weather notice published to feed', time: '1h ago', unread: false },
]

interface SearchEntry {
  id: string
  label: string
  description: string
  group: 'Pages' | 'Actions'
  path?: string
  icon: React.ComponentType<{ className?: string }>
  keywords: string[]
}

const SEARCH_PAGES: SearchEntry[] = [
  {
    id: 'page-dashboard',
    label: 'Dashboard',
    description: 'Overview stats, recent activity, quick metrics',
    group: 'Pages',
    path: '/dashboard',
    icon: Layers,
    keywords: ['home', 'overview', 'stats', 'analytics', 'summary', 'metrics', 'kpi'],
  },
  {
    id: 'page-events',
    label: 'Events',
    description: 'Create, schedule, and manage events and registrations',
    group: 'Pages',
    path: '/events',
    icon: Calendar,
    keywords: ['event', 'schedule', 'registration', 'attendance', 'create', 'calendar', 'forms', 'venue'],
  },
  {
    id: 'page-announcements',
    label: 'Announcements',
    description: 'Broadcast notices and updates to members',
    group: 'Pages',
    path: '/announcements',
    icon: Megaphone,
    keywords: ['notice', 'broadcast', 'post', 'news', 'update', 'alert', 'message', 'whatsapp', 'feed'],
  },
  {
    id: 'page-users',
    label: 'Users Directory',
    description: 'Members, roles, permissions, and account management',
    group: 'Pages',
    path: '/users',
    icon: UsersIcon,
    keywords: ['user', 'member', 'account', 'role', 'permission', 'coordinator', 'core', 'founder', 'profile', 'ban', 'directory'],
  },
  {
    id: 'page-tournaments',
    label: 'Tournaments',
    description: 'Brackets, fixtures, match scores, and standings',
    group: 'Pages',
    path: '/tournaments',
    icon: Trophy,
    keywords: ['tournament', 'bracket', 'match', 'score', 'fixture', 'standings', 'team', 'knockout', 'results'],
  },
  {
    id: 'page-auction',
    label: 'Auctions',
    description: 'Live player lots, team purses, and bidding controls',
    group: 'Pages',
    path: '/auction',
    icon: Gavel,
    keywords: ['auction', 'lot', 'bid', 'purse', 'player', 'team', 'live', 'bidding', 'sale'],
  },
  {
    id: 'page-media',
    label: 'Media Library',
    description: 'Albums, photos, uploads, and gallery assets',
    group: 'Pages',
    path: '/media',
    icon: ImageIcon,
    keywords: ['media', 'photo', 'image', 'album', 'gallery', 'upload', 'assets', 'video', 'file'],
  },
  {
    id: 'page-leaderboard',
    label: 'Leaderboards',
    description: 'Rankings, podiums, points ledger, and adjustments',
    group: 'Pages',
    path: '/leaderboard',
    icon: Award,
    keywords: ['leaderboard', 'ranking', 'points', 'podium', 'ledger', 'score', 'csv', 'export', 'adjustment', 'standings'],
  },
  {
    id: 'page-points-rules',
    label: 'Points Rules',
    description: 'Configure automated point awards and scoring rules',
    group: 'Pages',
    path: '/points-rules',
    icon: SlidersHorizontal,
    keywords: ['points', 'rule', 'scoring', 'reward', 'multiplier', 'config', 'settings', 'weight'],
  },
  {
    id: 'page-challenges',
    label: 'Challenges',
    description: 'Active challenges, participation, and Strava sync',
    group: 'Pages',
    path: '/challenges',
    icon: Target,
    keywords: ['challenge', 'strava', 'fitness', 'activity', 'participation', 'quest', 'streak', 'goal'],
  },
  {
    id: 'page-hall-of-fame',
    label: 'Hall of Fame',
    description: 'Past winners, legends, and curated honors',
    group: 'Pages',
    path: '/hall-of-fame',
    icon: Crown,
    keywords: ['hall', 'fame', 'hof', 'winner', 'champion', 'legend', 'award', 'heritage', 'archive'],
  },
  {
    id: 'page-feedback',
    label: 'Feedback & Support',
    description: 'Member tickets, contact messages, and bug reports',
    group: 'Pages',
    path: '/feedback',
    icon: MessageSquare,
    keywords: ['feedback', 'support', 'ticket', 'contact', 'bug', 'report', 'issue', 'help', 'inbox'],
  },
]

function scoreSearchEntry(entry: SearchEntry, query: string): number {
  const q = query.toLowerCase().trim()
  if (!q) return 1

  const tokens = q.split(/\s+/).filter(Boolean)
  const label = entry.label.toLowerCase()
  const desc = entry.description.toLowerCase()
  const keywords = entry.keywords.join(' ').toLowerCase()
  const haystack = `${label} ${desc} ${keywords} ${entry.path ?? ''}`

  if (!tokens.every((t) => haystack.includes(t))) return 0

  let score = 0
  if (label === q) score += 100
  else if (label.startsWith(q)) score += 60
  else if (label.includes(q)) score += 35

  for (const t of tokens) {
    if (label.startsWith(t)) score += 15
    else if (label.includes(t)) score += 10
    if (entry.keywords.some((k) => k === t)) score += 12
    else if (entry.keywords.some((k) => k.startsWith(t))) score += 6
    if (desc.includes(t)) score += 2
  }
  return score
}

export const Header: React.FC = () => {
  const { user, logout } = useAuthStore()
  const { theme, toggleTheme } = useThemeStore()
  const { toggleMobileOpen } = useSidebarStore()
  const navigate = useNavigate()
  const location = useLocation()

  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [recentPaths, setRecentPaths] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('bgsc_recent_pages')
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isNotifOpen, setIsNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState(NOTIFICATIONS)

  const profileRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])

  const segment = location.pathname.replace('/', '').trim()
  const meta = PAGE_META[segment] ?? { title: 'Admin Console', category: 'Platform', icon: Layers }
  const PageIcon = meta.icon

  // Track recently visited pages for quick jumping in Ctrl+K
  useEffect(() => {
    const path = location.pathname
    if (!SEARCH_PAGES.some((p) => p.path === path)) return
    setRecentPaths((prev) => {
      const next = [path, ...prev.filter((p) => p !== path)].slice(0, 4)
      try {
        localStorage.setItem('bgsc_recent_pages', JSON.stringify(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }, [location.pathname])

  // Global Ctrl+K / Cmd+K shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setIsSearchOpen((prev) => !prev)
      }
      if (e.key === 'Escape') {
        setIsSearchOpen(false)
        setIsProfileOpen(false)
        setIsNotifOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Focus search input when modal opens
  useEffect(() => {
    if (isSearchOpen) {
      setActiveIndex(0)
      setTimeout(() => searchInputRef.current?.focus({ preventScroll: true }), 50)
    } else {
      setSearchQuery('')
      setActiveIndex(0)
    }
  }, [isSearchOpen])

  // Keep active item visible when moving with arrow keys
  useEffect(() => {
    if (isSearchOpen) {
      itemRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' })
    }
  }, [activeIndex, isSearchOpen])

  // Click outside listener for dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false)
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = async () => {
    setIsProfileOpen(false)
    await logout()
    navigate('/login')
  }

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
  }

  const unreadCount = notifications.filter((n) => n.unread).length

  const actionEntries: SearchEntry[] = [
    {
      id: 'action-theme',
      label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
      description: 'Toggle console appearance theme',
      group: 'Actions',
      icon: theme === 'dark' ? Sun : Moon,
      keywords: ['theme', 'dark', 'light', 'mode', 'appearance', 'color'],
    },
    ...(unreadCount > 0
      ? [
          {
            id: 'action-mark-read',
            label: 'Mark all notifications read',
            description: `Clear ${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`,
            group: 'Actions' as const,
            icon: CheckCheck,
            keywords: ['notification', 'notifications', 'read', 'clear', 'unread', 'bell'],
          },
        ]
      : []),
    {
      id: 'action-logout',
      label: 'Sign out',
      description: 'Log out of the admin console',
      group: 'Actions',
      icon: LogOut,
      keywords: ['logout', 'signout', 'sign out', 'exit', 'leave'],
    },
  ]

  const rankedResults = [...SEARCH_PAGES, ...actionEntries]
    .map((entry) => ({ entry, score: scoreSearchEntry(entry, searchQuery) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ entry }) => entry)

  const pageResults = rankedResults.filter((e) => e.group === 'Pages')
  const actionResults = rankedResults.filter((e) => e.group === 'Actions')

  // When search is empty, surface recently visited pages first (excluding current page)
  const recentEntries = !searchQuery.trim()
    ? recentPaths
        .filter((p) => p !== location.pathname)
        .map((p) => SEARCH_PAGES.find((e) => e.path === p))
        .filter((e): e is SearchEntry => Boolean(e))
        .slice(0, 3)
    : []
  const recentIds = new Set(recentEntries.map((e) => e.id))
  const remainingPageResults = recentEntries.length
    ? pageResults.filter((e) => !recentIds.has(e.id))
    : pageResults
  const orderedResults = [...recentEntries, ...remainingPageResults, ...actionResults]

  const runSearchEntry = (entry: SearchEntry) => {
    setIsSearchOpen(false)
    if (entry.path) {
      navigate(entry.path)
      return
    }
    if (entry.id === 'action-theme') toggleTheme()
    else if (entry.id === 'action-mark-read') markAllRead()
    else if (entry.id === 'action-logout') handleLogout()
  }

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((prev) => (orderedResults.length ? (prev + 1) % orderedResults.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((prev) =>
        orderedResults.length ? (prev - 1 + orderedResults.length) % orderedResults.length : 0
      )
    } else if (e.key === 'Enter' && orderedResults[activeIndex]) {
      e.preventDefault()
      runSearchEntry(orderedResults[activeIndex])
    }
  }

  const roleName = user?.role ?? 'coordinator'
  const isFounder = roleName === 'founder'
  const isCore = roleName === 'core'

  return (
    <>
      <header className="sticky top-0 z-30 h-14 md:h-[60px] w-full border-b border-border bg-background/85 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70 transition-colors">
        <div className="flex h-full items-center justify-between px-3.5 sm:px-6 gap-3">
          {/* ── Left: Breadcrumb Navigation & Mobile Toggle ────────── */}
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Mobile menu button */}
            <button
              type="button"
              onClick={toggleMobileOpen}
              aria-label="Open sidebar drawer"
              className="flex md:hidden p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Breadcrumb path */}
            <div className="flex items-center gap-1.5 text-xs select-none min-w-0">
              <span className="hidden sm:inline font-medium text-muted-foreground/75">
                BITS Play
              </span>
              <span className="hidden sm:inline text-muted-foreground/40">/</span>
              <span className="hidden lg:inline text-muted-foreground/75 font-medium">
                {meta.category}
              </span>
              <span className="hidden lg:inline text-muted-foreground/40">/</span>

              {/* Active Page */}
              <div className="inline-flex items-center gap-1.5 text-foreground font-semibold text-xs tracking-tight truncate">
                <PageIcon className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                <span className="truncate">{meta.title}</span>
              </div>
            </div>
          </div>

          {/* ── Center: Search / Command Bar Trigger ───────────────── */}
          <div className="flex-1 max-w-md mx-auto hidden md:flex items-center justify-center">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="w-full flex items-center justify-between gap-3 px-3 py-1.5 text-xs text-muted-foreground bg-muted/40 hover:bg-muted/65 rounded-md transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Search className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
                <span className="truncate">Search platform or jump to...</span>
              </div>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 text-[10px] font-mono text-muted-foreground/70">
                <Command className="w-2.5 h-2.5" /> K
              </kbd>
            </button>
          </div>

          {/* ── Right: Theme, Notifications & Profile ─────────────── */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {/* Mobile Search Button */}
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Open search"
              className="flex md:hidden p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Theme Toggle Button */}
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-foreground" />
              )}
            </button>

            {/* Notifications Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setIsNotifOpen((prev) => !prev)}
                aria-label="Notifications"
                className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer relative"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-orange-500 ring-2 ring-background" />
                )}
              </button>

              {/* Notification Dropdown Menu */}
              {isNotifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-88 rounded-xl border border-border bg-card dark:bg-[#0d0d0d] shadow-xl p-0 z-50 overflow-hidden fade-in">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/20">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-foreground uppercase tracking-wider">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-orange-500/10 text-orange-500 border border-orange-500/20 text-[10px] font-mono font-bold">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-[11px] text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <ul className="divide-y divide-border/60 max-h-72 overflow-y-auto">
                    {notifications.map((n) => (
                      <li
                        key={n.id}
                        className={`p-3 text-xs flex items-start gap-2.5 transition-colors hover:bg-muted/30 ${
                          n.unread ? 'bg-orange-500/[0.04]' : ''
                        }`}
                      >
                        <span
                          className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                            n.unread ? 'bg-orange-500' : 'bg-muted-foreground/40'
                          }`}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-foreground font-medium leading-relaxed truncate">
                            {n.title}
                          </p>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {n.time}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="p-2 border-t border-border bg-muted/10 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNotifOpen(false)
                        navigate('/announcements')
                      }}
                      className="text-xs font-medium text-orange-500 hover:text-orange-600 transition-colors cursor-pointer"
                    >
                      View All Announcements →
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Vertical Divider */}
            <div className="w-px h-5 mx-0.5 sm:mx-1 bg-border" />

            {/* Profile Menu Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setIsProfileOpen((prev) => !prev)}
                className="flex items-center gap-2 p-1 sm:px-2 sm:py-1 rounded-md hover:bg-muted/50 transition-colors cursor-pointer group"
              >
                {/* User Avatar with gradient border */}
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 font-mono text-[11px] font-bold text-white shadow-xs ${
                    isFounder
                      ? 'bg-gradient-to-tr from-purple-600 to-indigo-500'
                      : isCore
                      ? 'bg-gradient-to-tr from-orange-500 to-amber-500'
                      : 'bg-gradient-to-tr from-sky-500 to-blue-600'
                  }`}
                >
                  {(user?.username || 'A')[0].toUpperCase()}
                </div>

                {/* User Info (Hidden on small screens) */}
                <div className="leading-tight hidden sm:block text-left">
                  <div className="text-xs font-semibold text-foreground truncate max-w-[100px]">
                    {user?.username ?? 'Admin'}
                  </div>
                  <div className="text-[9px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                    {roleName}
                  </div>
                </div>

                <ChevronDown className="w-3 h-3 text-muted-foreground group-hover:text-foreground transition-transform duration-200 hidden sm:block" />
              </button>

              {/* Profile Popover Menu */}
              {isProfileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-card dark:bg-[#0d0d0d] shadow-xl p-1.5 z-50 fade-in">
                  <div className="px-3 py-2 border-b border-border mb-1">
                    <p className="text-xs font-bold text-foreground truncate">
                      {user?.username ?? 'Admin Member'}
                    </p>
                    <p className="text-[10px] text-muted-foreground font-mono truncate">
                      {user?.email ?? 'admin@bgsc.campus'}
                    </p>
                    <div className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                      <Shield className="w-2.5 h-2.5 text-orange-500" />
                      <span>{roleName}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false)
                      navigate('/users')
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors cursor-pointer text-left"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>User Directory & Permissions</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false)
                      toggleTheme()
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-2">
                      {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
                      <span>Theme Mode</span>
                    </div>
                    <span className="text-[10px] font-mono uppercase text-muted-foreground">
                      {theme}
                    </span>
                  </button>

                  <div className="my-1 border-t border-border" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer text-left font-medium"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out of Console</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ── Command Palette / Quick Search Modal (Ctrl+K) ──────────── */}
      {isSearchOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-start justify-center pt-20 px-4 bg-black/60 backdrop-blur-xs animate-in fade-in-50 duration-150"
            onClick={() => setIsSearchOpen(false)}
          >
            <div
              className="w-full max-w-lg rounded-xl border border-border bg-card dark:bg-[#0d0d0d] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Search Input Bar */}
              <div className="flex items-center gap-3.5 px-5 py-4 border-b border-border">
                <Search className="w-4 h-4 text-muted-foreground shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  data-plain-input
                  placeholder="Search pages, keywords, or actions..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setActiveIndex(0)
                  }}
                  onKeyDown={handleSearchKeyDown}
                  className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none border-0 p-0"
                />
                <kbd className="text-[11px] font-mono text-muted-foreground/70 shrink-0">
                  ESC
                </kbd>
              </div>

              {/* Search Results */}
              <div className="px-3 py-3 max-h-96 overflow-y-auto space-y-3">
                {recentEntries.length > 0 && (
                  <div>
                    <div className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
                      Recent
                    </div>
                    <ul className="space-y-0.5">
                      {recentEntries.map((item, idx) => {
                        const Icon = item.icon
                        const isActive = idx === activeIndex
                        return (
                          <li key={`recent-${item.id}`}>
                            <button
                              ref={(el) => {
                                itemRefs.current[idx] = el
                              }}
                              type="button"
                              onMouseEnter={() => setActiveIndex(idx)}
                              onClick={() => runSearchEntry(item)}
                              className={`w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                                isActive ? 'bg-muted/70 text-foreground' : 'text-muted-foreground hover:bg-muted/40'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <Icon
                                  className={`w-4 h-4 shrink-0 transition-colors ${
                                    isActive ? 'text-orange-500' : 'text-muted-foreground'
                                  }`}
                                />
                                <span className="text-sm font-medium text-foreground truncate">
                                  {item.label}
                                </span>
                              </div>
                              <span
                                className={`text-xs text-muted-foreground shrink-0 transition-opacity ${
                                  isActive ? 'opacity-100' : 'opacity-0'
                                }`}
                              >
                                →
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}

                {remainingPageResults.length > 0 && (
                  <div>
                    <div className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
                      Pages
                    </div>
                    <ul className="space-y-0.5">
                      {remainingPageResults.map((item, offset) => {
                        const idx = recentEntries.length + offset
                        const Icon = item.icon
                        const isActive = idx === activeIndex
                        return (
                          <li key={item.id}>
                            <button
                              ref={(el) => {
                                itemRefs.current[idx] = el
                              }}
                              type="button"
                              onMouseEnter={() => setActiveIndex(idx)}
                              onClick={() => runSearchEntry(item)}
                              className={`w-full flex items-center justify-between gap-3 px-2.5 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                                isActive ? 'bg-muted/70 text-foreground' : 'text-muted-foreground hover:bg-muted/40'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <Icon
                                  className={`w-4 h-4 shrink-0 transition-colors ${
                                    isActive ? 'text-orange-500' : 'text-muted-foreground'
                                  }`}
                                />
                                <div className="min-w-0">
                                  <div className="text-sm font-medium text-foreground truncate">
                                    {item.label}
                                  </div>
                                  <div className="text-xs text-muted-foreground truncate">
                                    {item.description}
                                  </div>
                                </div>
                              </div>
                              <span
                                className={`text-xs text-muted-foreground shrink-0 transition-opacity ${
                                  isActive ? 'opacity-100' : 'opacity-0'
                                }`}
                              >
                                →
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}

                {actionResults.length > 0 && (
                  <div>
                    <div className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
                      Actions
                    </div>
                    <ul className="space-y-0.5">
                      {actionResults.map((item, offset) => {
                        const idx = recentEntries.length + remainingPageResults.length + offset
                        const Icon = item.icon
                        const isActive = idx === activeIndex
                        return (
                          <li key={item.id}>
                            <button
                              ref={(el) => {
                                itemRefs.current[idx] = el
                              }}
                              type="button"
                              onMouseEnter={() => setActiveIndex(idx)}
                              onClick={() => runSearchEntry(item)}
                              className={`w-full flex items-center justify-between gap-3 px-2.5 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                                isActive ? 'bg-muted/70 text-foreground' : 'text-muted-foreground hover:bg-muted/40'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <Icon
                                  className={`w-4 h-4 shrink-0 transition-colors ${
                                    isActive ? 'text-orange-500' : 'text-muted-foreground'
                                  }`}
                                />
                                <div className="min-w-0">
                                  <div className="text-sm font-medium text-foreground truncate">
                                    {item.label}
                                  </div>
                                  <div className="text-xs text-muted-foreground truncate">
                                    {item.description}
                                  </div>
                                </div>
                              </div>
                              <span
                                className={`text-xs text-muted-foreground shrink-0 transition-opacity ${
                                  isActive ? 'opacity-100' : 'opacity-0'
                                }`}
                              >
                                ↵
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}

                {orderedResults.length === 0 && (
                  <div className="py-10 text-center text-sm text-muted-foreground">
                    No matches found for "{searchQuery}"
                  </div>
                )}
              </div>

              {/* Footer Shortcut Hints */}
              <div className="px-5 py-3 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground/80">
                <span>
                  {orderedResults.length} result{orderedResults.length === 1 ? '' : 's'}
                </span>
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <kbd className="font-mono text-[10px] text-foreground/80">↑↓</kbd>
                    <span>Move</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <kbd className="font-mono text-[10px] text-foreground/80">↵</kbd>
                    <span>Open</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <kbd className="font-mono text-[10px] text-foreground/80">esc</kbd>
                    <span>Close</span>
                  </span>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}

export default Header
