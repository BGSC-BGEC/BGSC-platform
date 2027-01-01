import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

export interface BitsPlayLogoSvgProps {
  size?: number;
  /** When false, renders just the transparent BP monogram without the dark rounded square tile. */
  showTile?: boolean;
}

/**
 * Pure vector SVG rendition of the BITS Play "BP" monogram.
 * Palette matches the official mark: #131720 obsidian tile, #FAF6F2 cream outer B, #E07352 coral inner P.
 */
export function BitsPlayLogoSvg({ size = 32, showTile = true }: BitsPlayLogoSvgProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="BITS Play logo">
      {showTile ? <Rect x="0" y="0" width="100" height="100" rx="22" fill="#131720" /> : null}

      {/* Outer italic geometric "B" outer stroke + upper counter ribbon (#FAF6F2) */}
      <Path
        d="M 24.5 79 L 35.5 21 L 60.5 21 C 72 21 78.5 27.5 76.5 38.5 C 75.2 45.4 71.2 49.4 65.5 51.2 C 72.2 53.2 75.8 58.6 74.2 66.5 C 72.1 76.8 64.2 79 52.5 79 L 41.5 79 L 42.9 71.5 L 52.8 71.5 C 60.6 71.5 65.2 69.2 66.4 63.2 C 67.5 57.6 63.8 54.4 56 54.4 L 54.5 54.4 L 55.9 47.4 L 57.4 47.4 C 64.2 47.4 68.2 44.8 69.1 39.4 C 70.1 33.4 66.6 28.6 58.8 28.6 L 41.6 28.6 L 32 79 Z"
        fill="#FAF6F2"
      />
      {/* Upper inner loop of the "B" curving cleanly into the left stem */}
      <Path
        d="M 39.4 45.8 L 42.6 31.6 L 56.8 31.6 C 62.2 31.6 64.8 34.4 64.1 38.6 C 63.4 42.6 60.2 44.8 54.4 44.8 L 48.2 44.8 C 43.2 44.8 40.4 45.8 37.6 49.2 L 39.4 45.8 Z"
        fill="#131720"
      />
      <Path
        d="M 35.8 55.8 C 38.4 48.2 43.6 45.2 52.2 45.2 L 56.6 45.2 C 62.4 45.2 66.2 42.4 67.1 37.8 C 67.9 33.4 64.8 30.6 58.6 30.6 L 44.2 30.6 L 41.5 44.2 L 48.2 44.2 L 49.7 36.6 L 57.2 36.6 C 59.8 36.6 61.1 37.6 60.8 39.3 C 60.5 41.1 58.8 42.1 55.6 42.1 L 51.8 42.1 C 41.8 42.1 35.2 46.8 32.8 56.6 L 35.8 55.8 Z"
        fill="#FAF6F2"
      />

      {/* Lower coral "P" monogram nested cleanly inside the lower bowl (#E07352) */}
      <Path
        d="M 34.5 79 L 38.4 60.4 C 40.1 52.2 46.2 48.4 55.4 48.4 C 63.8 48.4 68.4 52.6 67.1 59.6 C 65.8 66.4 60.2 69.8 51.6 69.8 L 44.2 69.8 L 45.7 62.8 L 51.8 62.8 C 56.6 62.8 59.1 61.3 59.6 58.6 C 60.1 55.9 58.2 54.6 54.1 54.6 C 48.9 54.6 46.1 56.8 45 62.1 L 41.5 79 Z"
        fill="#E07352"
      />
    </Svg>
  );
}
