import type React from 'react';
import type { ImageProps } from 'expo-image';
import { BitsPlayLogoSvg } from '../components/brand/BitsPlayLogoSvg';

/**
 * Single source of truth for the rotating platform + campus clubs list on Mobile.
 *
 * Order ALWAYS begins with the platform brand ("BITS Play"), followed by participating
 * BITS Pilani Goa clubs (BGEC, BGSC, and future clubs).
 *
 * Supports BOTH pure vector SVG components (`kind: 'svg'`) and transparent raster PNG/WebP
 * assets (`kind: 'image'`). See `docs/ADDING_A_CLUB.md` for how to add a new club.
 */
export type ClubLogoAsset =
  | { kind: 'svg'; Component: React.ComponentType<{ size?: number; showTile?: boolean }> }
  | { kind: 'image'; source: ImageProps['source']; aspectRatio?: number };

export interface ClubBrandEntry {
  id: string;
  name: string;
  fullName: string;
  logo: ClubLogoAsset;
  accentColor: string;
}

export const ROTATING_CLUBS: readonly ClubBrandEntry[] = [
  {
    id: 'bits-play',
    name: 'BITS Play',
    fullName: 'BITS Play — Campus Sports & Esports',
    logo: { kind: 'svg', Component: BitsPlayLogoSvg },
    accentColor: '#E07352',
  },
  {
    id: 'bgec',
    name: 'BGEC',
    fullName: 'BITS Goa Esports Club',
    logo: {
      kind: 'image',
      source: require('../../assets/images/clubs/bgec.png'),
      aspectRatio: 983 / 623,
    },
    accentColor: '#7354BF',
  },
  {
    id: 'bgsc',
    name: 'BGSC',
    fullName: 'BITS Goa Sports Community',
    logo: {
      kind: 'image',
      source: require('../../assets/images/clubs/bgsc.png'),
      aspectRatio: 1,
    },
    accentColor: '#EA580C',
  },
] as const;
