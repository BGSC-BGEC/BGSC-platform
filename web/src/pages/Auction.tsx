import React, { useState, useEffect, useCallback } from 'react'
import { Modal } from '../components/ui/modal'
import {
  Gavel,
  RotateCcw,
  RefreshCw,
  AlertCircle,
  Radio,
  Clock,
  CheckCircle,
  Play,
  Square,
  Settings,
} from 'lucide-react'
import type { LiveAuctionState, AuctionLot } from '../types/auction'
import type { ClubEvent } from '../types/event'
import { auctionService } from '../services/auctionService'
import { eventService } from '../services/eventService'
import { useCan } from '../services/permissions'
import { CurrentLotCard } from '../components/auction/CurrentLotCard'
import { AuctionControlPanel } from '../components/auction/AuctionControlPanel'
import { TeamPurseGrid } from '../components/auction/TeamPurseGrid'
import { LotQueueTable } from '../components/auction/LotQueueTable'
import { PageError } from '../components/ui/page-error'

export const Auction: React.FC = () => {
  const canManage = useCan('events.manage')
  const showDemoReset = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true'
  const [events, setEvents] = useState<ClubEvent[]>([])
  const [selectedEventId, setSelectedEventId] = useState<string>('')

  const [auctionState, setAuctionState] = useState<LiveAuctionState | null>(null)
  const [lots, setLots] = useState<AuctionLot[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [timerSeconds, setTimerSeconds] = useState<number>(30)

  // Config / Seed Lots Modal
  const [isConfigOpen, setIsConfigOpen] = useState(false)
  const [minBidIncrement, setMinBidIncrement] = useState(100)
  const [bidTimerSeconds, setBidTimerSeconds] = useState(15)
  const [pursePerTeam, setPursePerTeam] = useState(10000)
  const [lotRegId, setLotRegId] = useState('')
  const [lotUserId, setLotUserId] = useState('')
  const [lotBasePrice, setLotBasePrice] = useState(500)

  // Load events for dropdown
  useEffect(() => {
    eventService
      .getEvents()
      .then((list) => {
        // Only ALL (Auction Leaderboard League) events have an auction; any other type is refused
        // by the API (event_is_not_an_auction_league), so they are not offered here.
        const auctionEvents = list.filter((e) => e.type === 'ALL')
        setEvents(auctionEvents)
        const requested = new URLSearchParams(window.location.search).get('event')
        const preferred = auctionEvents.find((e) => e.id === requested) ?? auctionEvents[0]
        if (preferred) setSelectedEventId(preferred.id)
      })
      .catch(() => {})
  }, [])

  // Initial data load when selectedEventId changes
  useEffect(() => {
    let ignore = false
    // No auction league selected (or none exist yet): nothing to load; the empty state renders.
    if (!selectedEventId) return
    setIsLoading(true)

    Promise.all([
      auctionService.getLiveAuction(selectedEventId),
      auctionService.getLots(selectedEventId),
    ])
      .then(([liveState, catalogLots]) => {
        if (!ignore) {
          setAuctionState(liveState)
          setLots(catalogLots)
          setTimerSeconds(liveState.active_lot?.seconds_remaining ?? 30)
          setMinBidIncrement(liveState.config?.min_bid_increment ?? 100)
          setBidTimerSeconds(liveState.config?.bid_timer_seconds ?? 15)
          setPursePerTeam(liveState.config?.purse_per_team ?? 10000)
          setError(null)
          setIsLoading(false)
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to connect to live auction console.'
          )
          setIsLoading(false)
        }
      })

    return () => {
      ignore = true
    }
  }, [selectedEventId])

  // Explicit refresh action handler
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true)
    setError(null)

    try {
      const [liveState, catalogLots] = await Promise.all([
        auctionService.getLiveAuction(selectedEventId),
        auctionService.getLots(selectedEventId),
      ])
      setAuctionState(liveState)
      setLots(catalogLots)
      setTimerSeconds(liveState.active_lot?.seconds_remaining ?? 30)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to connect to live auction console.'
      )
    } finally {
      setIsRefreshing(false)
    }
  }, [selectedEventId])

  // Countdown timer interval for active lot
  useEffect(() => {
    if (auctionState?.status !== 'live' || !auctionState?.active_lot) {
      return
    }

    const interval = setInterval(() => {
      setTimerSeconds((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)

    return () => clearInterval(interval)
  }, [auctionState?.status, auctionState?.active_lot])

  const handleStartAuction = async () => {
    setIsSubmitting(true)
    setError(null)
    try {
      const updated = await auctionService.startAuction(selectedEventId)
      setAuctionState(updated)
      await handleRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start auction')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCloseAuction = async () => {
    setIsSubmitting(true)
    setError(null)
    try {
      const updated = await auctionService.closeAuction(selectedEventId)
      setAuctionState(updated)
      await handleRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to close auction')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)
    try {
      await auctionService.updateConfig(selectedEventId, {
        min_bid_increment: minBidIncrement,
        bid_timer_seconds: bidTimerSeconds,
        purse_per_team: pursePerTeam,
      })
      setIsConfigOpen(false)
      await handleRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update auction config')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAddLot = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!lotRegId.trim() || !lotUserId.trim()) return
    setIsSubmitting(true)
    setError(null)
    try {
      await auctionService.createLots(selectedEventId, [
        {
          registration_id: lotRegId.trim(),
          user_id: lotUserId.trim(),
          base_price: lotBasePrice,
          order: lots.length + 1,
        },
      ])
      setLotRegId('')
      setLotUserId('')
      setIsConfigOpen(false)
      await handleRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to seed player lot')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Bid submission handler
  const handlePlaceBid = async (teamId: string, amount: number) => {
    if (!auctionState?.active_lot) return

    setIsSubmitting(true)
    setError(null)

    try {
      const updatedState = await auctionService.placeBid(
        auctionState.active_lot.id,
        teamId,
        amount,
        auctionState.active_lot.version
      )
      setAuctionState(updatedState)
      setTimerSeconds(updatedState.active_lot?.seconds_remaining ?? 30)

      const updatedLots = await auctionService.getLots(selectedEventId)
      setLots(updatedLots)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit bid')
      throw err
    } finally {
      setIsSubmitting(false)
    }
  }

  // Advance lot handler (Hammer down / Pass lot)
  const handleAdvanceLot = async () => {
    if (!auctionState?.active_lot) return

    setIsSubmitting(true)
    setError(null)

    try {
      const result = await auctionService.advanceLot(auctionState.active_lot.id)
      setAuctionState(result.state)
      setTimerSeconds(result.nextLot?.seconds_remaining ?? 0)

      const updatedLots = await auctionService.getLots(selectedEventId)
      setLots(updatedLots)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to advance auction block')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Pause / Resume toggle handler
  const handleTogglePause = async () => {
    if (!auctionState) return

    setIsSubmitting(true)
    setError(null)

    try {
      let updated: LiveAuctionState
      if (auctionState.status === 'paused') {
        updated = await auctionService.resumeAuction(selectedEventId)
      } else {
        updated = await auctionService.pauseAuction(selectedEventId)
      }
      setAuctionState(updated)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to toggle auction timer'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  // Demo state reset handler
  const handleResetDemo = async () => {
    setIsSubmitting(true)
    setError(null)

    try {
      auctionService.resetMockAuction()
      await handleRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset demo auction')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* 1. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-black uppercase tracking-tight text-foreground flex items-center gap-2">
              <Gavel className="w-5 h-5 text-primary" />
              Live Auction Console
            </h1>

            {/* Auction Status Pill */}
            {auctionState?.status === 'live' ? (
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Auction
              </span>
            ) : auctionState?.status === 'paused' ? (
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Clock className="w-3 h-3 text-amber-500" />
                Auction Paused
              </span>
            ) : auctionState?.status === 'finished' ? (
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground shadow-xs">
                <CheckCircle className="w-3 h-3" />
                Auction Concluded
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-border bg-muted/40 text-muted-foreground">
                <Radio className="w-3 h-3 text-muted-foreground" />
                Draft / Not Started
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {auctionState?.title || 'Valorant Spring Championship 2026'} &bull; Real-time bidding block, franchise purse ledgers, and player allocation.
          </p>
        </div>

        {/* Global Director Action Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {events.length > 0 && (
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-border bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all cursor-pointer"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
          )}

          {canManage &&
            (auctionState?.status === 'not_started' ||
              auctionState?.status === 'draft') && (
            <button
              type="button"
              onClick={handleStartAuction}
              disabled={isSubmitting || isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-primary bg-primary text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer shadow-xs disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Start Auction</span>
            </button>
          )}

          {canManage &&
            (auctionState?.status === 'live' ||
              auctionState?.status === 'paused') && (
            <button
              type="button"
              onClick={handleCloseAuction}
              disabled={isSubmitting || isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-destructive/40 text-destructive bg-destructive/10 hover:bg-destructive hover:text-destructive-foreground transition-all cursor-pointer disabled:opacity-50"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Close Auction</span>
            </button>
          )}

          {canManage && (
            <button
              type="button"
              onClick={() => setIsConfigOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-border bg-card text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Configure / Lots</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing || isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-border bg-card text-foreground hover:bg-muted transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-muted-foreground ${isRefreshing ? 'animate-spin' : ''}`}
            />
            <span>Refresh</span>
          </button>

          {showDemoReset && (
            <button
              type="button"
              onClick={handleResetDemo}
              disabled={isSubmitting || isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Reset Demo</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Error Banner */}
      {error && <PageError message={error} onRetry={handleRefresh} />}

      {!isLoading && events.length === 0 && (
        <div className="py-20 text-center space-y-2 border border-border rounded">
          <p className="text-sm font-bold text-foreground">No auction leagues yet</p>
          <p className="text-xs text-muted-foreground">
            Auctions exist only for ALL (Auction Leaderboard League) events. Create one on the Events page.
          </p>
        </div>
      )}

      {/* 3. Loading State */}
      {events.length === 0 ? null : isLoading ? (
        <div className="py-20 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-primary animate-spin mx-auto" />
          <p className="text-xs uppercase font-bold tracking-wider text-muted-foreground">
            Connecting to Live Auction Block...
          </p>
        </div>
      ) : auctionState ? (
        <>
          {/* 4. Live Block Spotlight & Director Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className={canManage ? 'lg:col-span-7' : 'lg:col-span-12'}>
              <CurrentLotCard
                lot={auctionState.active_lot}
                auctionStatus={auctionState.status}
                timerSeconds={timerSeconds}
              />
            </div>
            {canManage && (
              <div className="lg:col-span-5">
                <AuctionControlPanel
                  key={selectedEventId}
                  activeLot={auctionState.active_lot}
                  teams={auctionState.teams}
                  status={auctionState.status}
                  minIncrement={minBidIncrement}
                  isSubmitting={isSubmitting}
                  timerRunning={auctionState.status === 'live' && timerSeconds > 0}
                  onAdvance={handleAdvanceLot}
                  onTogglePause={handleTogglePause}
                  onPlaceBid={handlePlaceBid}
                  onReset={showDemoReset ? handleResetDemo : undefined}
                />
              </div>
            )}
          </div>

          {/* 5. Franchise Squads & Purse Balances */}
          <div>
            <TeamPurseGrid
              teams={auctionState.teams}
              leadingTeamId={auctionState.active_lot?.current_bidder?.team_id}
            />
          </div>

          {/* 6. Auction Lot Queue & Completed History */}
          <div>
            <LotQueueTable
              lots={lots}
              activeLotId={auctionState.active_lot?.id}
            />
          </div>
        </>
      ) : (
        <div className="p-12 text-center rounded-2xl border border-border bg-card space-y-2 text-foreground shadow-xs">
          <AlertCircle className="w-8 h-8 text-muted-foreground mx-auto" />
          <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">
            No Auction Data Found
          </h3>
          <p className="text-xs text-muted-foreground">
            Please make sure the tournament event has an auction enabled.
          </p>
        </div>
      )}

      {/* Configure / Seed Lots Modal */}
      <Modal isOpen={isConfigOpen} onClose={() => setIsConfigOpen(false)} className="max-w-lg p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-border pb-3.5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
            Auction Parameters & Lot Seeding
          </h2>
          <button
            type="button"
            onClick={() => setIsConfigOpen(false)}
            className="w-7 h-7 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center text-xs font-bold transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSaveConfig} className="space-y-3.5 text-left">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            1. Update Bidding Rules
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1">
                Min Increment
              </label>
              <input
                type="number"
                min={1}
                value={minBidIncrement}
                onChange={(e) => setMinBidIncrement(Number(e.target.value))}
                className="w-full px-3 py-1.5 text-xs border border-border rounded-xl text-foreground bg-card focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1">
                Timer (Sec)
              </label>
              <input
                type="number"
                min={5}
                value={bidTimerSeconds}
                onChange={(e) => setBidTimerSeconds(Number(e.target.value))}
                className="w-full px-3 py-1.5 text-xs border border-border rounded-xl text-foreground bg-card focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1">
                Team Purse
              </label>
              <input
                type="number"
                min={100}
                value={pursePerTeam}
                onChange={(e) => setPursePerTeam(Number(e.target.value))}
                className="w-full px-3 py-1.5 text-xs border border-border rounded-xl text-foreground bg-card focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-bold rounded-xl border border-primary bg-primary text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer shadow-xs disabled:opacity-50"
            >
              Save Config
            </button>
          </div>
        </form>

        <form
          onSubmit={handleAddLot}
          className="space-y-3.5 pt-4 border-t border-border text-left"
        >
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            2. Add Player Lot to Queue
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1">
                Registration ObjectId
              </label>
              <input
                type="text"
                required
                placeholder="24-char hex ID"
                value={lotRegId}
                onChange={(e) => setLotRegId(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-border rounded-xl text-foreground bg-card font-mono focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1">
                Player User UUID
              </label>
              <input
                type="text"
                required
                placeholder="User UUID"
                value={lotUserId}
                onChange={(e) => setLotUserId(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-border rounded-xl text-foreground bg-card font-mono focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1">
              Base Price (Pts)
            </label>
            <input
              type="number"
              min={0}
              value={lotBasePrice}
              onChange={(e) => setLotBasePrice(Number(e.target.value))}
              className="w-full px-3 py-1.5 text-xs border border-border rounded-xl text-foreground bg-card focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-bold rounded-xl border border-border bg-card text-foreground hover:bg-muted transition-all cursor-pointer shadow-xs disabled:opacity-50"
            >
              Seed Player Lot
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default Auction
