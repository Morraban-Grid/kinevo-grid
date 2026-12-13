import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Polyline, Rect } from 'react-native-svg';

import { GradientFill } from '@/components/ui';
import { shadow } from '@/theme';

export type Glyph = 'dumbbell' | 'bottle' | 'heart' | 'apple' | 'stopwatch' | 'flame' | 'trophy' | 'shoe';

const PALETTES: Record<Glyph, { colors: readonly [string, string]; glow: string }> = {
  dumbbell: { colors: ['#F9994C', '#E8572A'], glow: '#E8572A' },
  bottle: { colors: ['#5AA8F9', '#1F4FD8'], glow: '#1F4FD8' },
  heart: { colors: ['#FF7A8A', '#E0283E'], glow: '#E0283E' },
  apple: { colors: ['#B9EE6A', '#5DB02B'], glow: '#4E9F2A' },
  stopwatch: { colors: ['#FFD861', '#F29A1F'], glow: '#F29A1F' },
  flame: { colors: ['#FFA24C', '#F0552A'], glow: '#F0552A' },
  trophy: { colors: ['#FFD861', '#E9A011'], glow: '#E9A011' },
  shoe: { colors: ['#6B7280', '#2B2F3A'], glow: '#1B2230' },
};

function Drawn({ glyph, size, tint }: { glyph: 'dumbbell' | 'bottle' | 'heart'; size: number; tint: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {glyph === 'dumbbell' ? (
        <>
          <Rect x="1" y="9" width="3.2" height="6" rx="1.2" fill="#FFFFFF" />
          <Rect x="4.4" y="6.2" width="3.4" height="11.6" rx="1.4" fill="#FFFFFF" />
          <Rect x="7.8" y="10.6" width="8.4" height="2.8" rx="1.4" fill="#FFFFFF" />
          <Rect x="16.2" y="6.2" width="3.4" height="11.6" rx="1.4" fill="#FFFFFF" />
          <Rect x="19.8" y="9" width="3.2" height="6" rx="1.2" fill="#FFFFFF" />
        </>
      ) : glyph === 'bottle' ? (
        <>
          <Rect x="9.4" y="1.2" width="5.2" height="3" rx="1.2" fill="#FFFFFF" />
          <Path
            d="M9 4.6 H15 V7 C17.2 8.4 17.6 10 17.6 12 V20 a2.2 2.2 0 0 1 -2.2 2.2 H8.6 a2.2 2.2 0 0 1 -2.2 -2.2 V12 C6.4 10 6.8 8.4 9 7 Z"
            fill="#FFFFFF"
          />
          <Rect x="6.4" y="12.4" width="11.2" height="4.2" fill={tint} opacity="0.35" />
        </>
      ) : (
        <>
          <Path d="M12 21.5 C3 15 1.6 9.6 4.6 6.3 C7 3.8 10.6 4.6 12 7.2 C13.4 4.6 17 3.8 19.4 6.3 C22.4 9.6 21 15 12 21.5 Z" fill="#FFFFFF" />
          <Polyline points="4.6,12.4 8.8,12.4 10.4,9 12.6,15.6 14.4,11 15.4,12.4 19.4,12.4" stroke={tint} strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </Svg>
  );
}

const IONICONS: Record<'apple' | 'stopwatch' | 'flame' | 'trophy' | 'shoe', React.ComponentProps<typeof Ionicons>['name']> = {
  apple: 'nutrition',
  stopwatch: 'stopwatch',
  flame: 'flame',
  trophy: 'trophy',
  shoe: 'footsteps',
};

/**
 * Rounded-square "app icon" with a gradient, a gloss highlight and a soft coloured drop
 * shadow, like iOS home-screen icons.
 */
export function AppIcon({ glyph, size = 64, rotate = 0 }: { glyph: Glyph; size?: number; rotate?: number }) {
  const palette = PALETTES[glyph];
  const inner = size * 0.58;
  return (
    <View
      style={[
        { width: size, height: size, borderRadius: size * 0.3, transform: [{ rotate: `${rotate}deg` }] },
        shadow(palette.glow, 2.4),
      ]}
    >
      <View style={[StyleSheet.absoluteFill, { borderRadius: size * 0.3, overflow: 'hidden' }]}>
        <GradientFill colors={palette.colors} />
        <View style={styles.gloss} />
      </View>
      <View style={styles.center}>
        {glyph === 'dumbbell' || glyph === 'bottle' || glyph === 'heart' ? (
          <Drawn glyph={glyph} size={inner} tint={palette.colors[1]} />
        ) : (
          <Ionicons name={IONICONS[glyph]} size={inner} color="#FFFFFF" />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gloss: { position: 'absolute', top: 0, left: 0, right: 0, height: '48%', backgroundColor: 'rgba(255,255,255,0.18)' },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
