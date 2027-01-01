import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Reanimated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { ROTATING_CLUBS, type ClubBrandEntry } from '../../config/clubs';
import { Typography } from '../../typography/Typography';
import { FONT_FAMILIES } from '../../theme/typography';
import { useTheme } from '../../theme/ThemeProvider';

const SIZE_MAP = {
  header: { logo: 28, text: 19, gap: 8 },
  sm: { logo: 34, text: 22, gap: 10 },
  md: { logo: 44, text: 28, gap: 12 },
  lg: { logo: 72, text: 42, gap: 14 },
} as const;

const TRANSITION_MS = 380;

export interface RotatingBrandLogoProps {
  size?: keyof typeof SIZE_MAP;
  /** Interval in ms each club stays visible before rotating to the next. */
  intervalMs?: number;
  /** Override text color (e.g., white on solid brand header bands). */
  textColor?: string;
  /** Hide the logo icon while keeping the rotating wordmark (e.g. home hero before scroll). */
  showLogo?: boolean;
  /** Disable rotation and pin to BITS Play when needed. */
  staticOnly?: boolean;
}

function ClubIcon({ club, size }: { club: ClubBrandEntry; size: number }) {
  if (club.logo.kind === 'svg') {
    const Comp = club.logo.Component;
    return <Comp size={size} showTile />;
  }
  const ratio = club.logo.aspectRatio ?? 1;
  const width = ratio > 1.15 ? Math.round(size * 1.25) : size;
  return (
    <Image
      source={club.logo.source}
      style={{ width, height: size }}
      contentFit="contain"
      accessibilityLabel={`${club.name} logo`}
    />
  );
}

/**
 * Animated stacked layer — stays mounted so images never flicker and height never jumps.
 */
function AnimatedLayer({
  active,
  align = 'flex-start',
  children,
}: {
  active: boolean;
  align?: 'center' | 'flex-start';
  children: React.ReactNode;
}) {
  const opacity = useSharedValue(active ? 1 : 0);
  const translateY = useSharedValue(active ? 0 : 8);

  useEffect(() => {
    const cfg = { duration: TRANSITION_MS, easing: Easing.out(Easing.cubic) };
    opacity.value = withTiming(active ? 1 : 0, cfg);
    translateY.value = withTiming(active ? 0 : -6, cfg);
  }, [active, opacity, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Reanimated.View
      pointerEvents="none"
      style={[styles.absoluteLayer, { alignItems: align }, animStyle]}
    >
      {children}
    </Reanimated.View>
  );
}

/**
 * Animated rotating brand + participating campus clubs mark.
 * Cycles smoothly in exact order through `ROTATING_CLUBS` (BITS Play → BGEC → BGSC → future clubs)
 * with zero layout jump or image reload flicker.
 */
export function RotatingBrandLogo({
  size = 'md',
  intervalMs = 2600,
  textColor,
  showLogo = true,
  staticOnly = false,
}: RotatingBrandLogoProps) {
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const spec = SIZE_MAP[size];
  const lineHeight = Math.round(spec.text * 1.2);
  const logoSlotWidth = Math.round(spec.logo * 1.25);

  const longestName = useMemo(
    () =>
      ROTATING_CLUBS.reduce(
        (best, c) => (c.name.length > best.length ? c.name : best),
        ROTATING_CLUBS[0]?.name ?? 'BITS Play',
      ),
    [],
  );

  useEffect(() => {
    if (staticOnly || ROTATING_CLUBS.length < 2) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % ROTATING_CLUBS.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs, staticOnly]);

  const activeIndex = staticOnly ? 0 : index;
  const active = ROTATING_CLUBS[activeIndex] ?? ROTATING_CLUBS[0];
  const color = textColor ?? colors.text;

  const textStyle = {
    color,
    fontFamily: FONT_FAMILIES.bodyBold,
    fontSize: spec.text,
    lineHeight,
    letterSpacing: size === 'header' ? -0.4 : -0.9,
  } as const;

  return (
    <View
      style={[styles.row, { gap: spec.gap }]}
      accessible
      accessibilityRole="header"
      accessibilityLabel={active.name}
    >
      {showLogo ? (
        <View style={[styles.logoSlot, { width: logoSlotWidth, height: spec.logo }]}>
          {ROTATING_CLUBS.map((club, idx) => (
            <AnimatedLayer key={club.id} active={idx === activeIndex} align="center">
              <ClubIcon club={club} size={spec.logo} />
            </AnimatedLayer>
          ))}
        </View>
      ) : null}

      <View style={[styles.textSlot, { height: lineHeight }]}>
        {/* Invisible sizer locks the horizontal width to the widest club name so siblings never shift */}
        <Typography style={[textStyle, styles.sizer]} numberOfLines={1} aria-hidden>
          {longestName}
        </Typography>
        {ROTATING_CLUBS.map((club, idx) => (
          <AnimatedLayer key={club.id} active={idx === activeIndex}>
            <Typography style={textStyle} numberOfLines={1}>
              {club.name}
            </Typography>
          </AnimatedLayer>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoSlot: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textSlot: {
    position: 'relative',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  absoluteLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  sizer: {
    opacity: 0,
  },
});
