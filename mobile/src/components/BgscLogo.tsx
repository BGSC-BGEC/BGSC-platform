import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';
import { BitsPlayLogoSvg } from './brand/BitsPlayLogoSvg';

/** Vector SVG BITS Play mark. Square; `size` is its width and height in points. */
export function BgscLogo({ size = 32, style }: { size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      <BitsPlayLogoSvg size={size} showTile />
    </View>
  );
}
