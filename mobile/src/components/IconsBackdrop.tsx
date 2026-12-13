import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';

import { AppIcon, type Glyph } from '@/components/AppIcon';
import { GradientFill } from '@/components/ui';
import { gradients } from '@/theme';

/** Positions are fractions of the screen so the scene adapts to any size. */
const ICONS: { glyph: Glyph; left: number; top: number; size: number; rotate: number }[] = [
  { glyph: 'dumbbell', left: 0.07, top: 0.09, size: 76, rotate: -12 },
  { glyph: 'heart', left: 0.72, top: 0.07, size: 68, rotate: 10 },
  { glyph: 'bottle', left: 0.8, top: 0.24, size: 56, rotate: 8 },
  { glyph: 'flame', left: 0.04, top: 0.25, size: 54, rotate: -8 },
  { glyph: 'apple', left: 0.08, top: 0.86, size: 62, rotate: -10 },
  { glyph: 'stopwatch', left: 0.4, top: 0.9, size: 58, rotate: 6 },
  { glyph: 'trophy', left: 0.74, top: 0.85, size: 64, rotate: 12 },
];

/** Login background: confetti shapes plus floating app-style fitness icons. */
export function IconsBackdrop() {
  const { width: w, height: h } = useWindowDimensions();
  const sw = Math.min(w, 480);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants">
      <View style={styles.orb}>
        <GradientFill colors={gradients.orange} />
      </View>
      <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
        <Path d={`M0 ${h * 0.4} A${h * 0.07} ${h * 0.07} 0 0 1 0 ${h * 0.54} Z`} fill="#FFD25A" />
        <Path d={`M${w * 0.86} ${h * 0.16} C${w * 0.98} ${h * 0.1} ${w * 1.04} ${h * 0.2} ${w * 0.92} ${h * 0.23}`} stroke="#14161A" strokeWidth="2" fill="none" strokeLinecap="round" />
        <Rect x={w * 0.55} y={h * 0.16} width="26" height="9" rx="4.5" fill="#4DA3FF" transform={`rotate(-35 ${w * 0.55 + 13} ${h * 0.16 + 4})`} />
        <Polygon points={`${w * 0.3},${h * 0.62} ${w * 0.3 + 16},${h * 0.62 + 4} ${w * 0.3 + 5},${h * 0.62 + 16}`} fill="#F8AE2E" />
        <Circle cx={w * 0.92} cy={h * 0.5} r="6" fill="#3B5BDB" />
        <Circle cx={w * 0.06} cy={h * 0.7} r="5" fill="#F8AE2E" />
        <Circle cx={w * 0.3} cy={h * 0.78} r="3.5" fill="#EE6A2B" />
        <Circle cx={w * 0.66} cy={h * 0.72} r="3" fill="#14161A" />
      </Svg>
      {ICONS.map((icon) => (
        <View key={icon.glyph} style={{ position: 'absolute', left: icon.left * sw + (w - sw) / 2, top: icon.top * h }}>
          <AppIcon glyph={icon.glyph} size={icon.size} rotate={icon.rotate} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  orb: { position: 'absolute', top: 0, left: '40%', width: 80, height: 40, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, overflow: 'hidden' },
});
