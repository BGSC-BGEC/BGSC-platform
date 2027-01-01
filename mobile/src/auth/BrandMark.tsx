import React from 'react';
import { RotatingBrandLogo } from '../components/brand/RotatingBrandLogo';

/** Rotating BITS Play → BGEC → BGSC brand crest + wordmark. */
export function BrandMark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return <RotatingBrandLogo size={size} />;
}
