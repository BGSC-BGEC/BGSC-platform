/**
 * Single source of truth for the rotating brand & participating campus clubs list on Web.
 *
 * Rotation order ALWAYS starts with the platform brand ("BITS Play"), followed by participating
 * BITS Pilani Goa clubs (BGEC, BGSC, and any future clubs).
 *
 * To add a new club, see `docs/ADDING_A_CLUB.md`.
 */
export interface ClubBrandEntry {
  id: string
  name: string
  fullName: string
  /** Path under `web/public/` (SVG, WebP, or transparent PNG). */
  logoPath: string
  /** True when the logo fills a square tile cleanly (rounded-xl cover). */
  isRoundedTile?: boolean
  accentColor: string
}

export const ROTATING_CLUBS: readonly ClubBrandEntry[] = [
  {
    id: 'bits-play',
    name: 'BITS Play',
    fullName: 'BITS Play — BITS Goa Sports & Esports',
    logoPath: '/bits-play-logo.webp',
    isRoundedTile: true,
    accentColor: '#E07352',
  },
  {
    id: 'bgec',
    name: 'BGEC',
    fullName: 'BITS Goa Esports Club',
    logoPath: '/bgec-logo.png',
    isRoundedTile: false,
    accentColor: '#7354BF',
  },
  {
    id: 'bgsc',
    name: 'BGSC',
    fullName: 'BITS Goa Sports Community',
    logoPath: '/bgsc-logo.webp',
    isRoundedTile: false,
    accentColor: '#EA580C',
  },
] as const
