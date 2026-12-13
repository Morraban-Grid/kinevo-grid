import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { colors } from '@/theme';

const HEIGHT = 190;
const PAD = 14;

type Point = { x: number; y: number };

/** Catmull-Rom spline converted to cubic Béziers: smooth curve through every point. */
function smooth(points: Point[]): string {
  if (points.length < 2) return '';
  let d = `M${points[0]!.x} ${points[0]!.y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${p2.x} ${p2.y}`;
  }
  return d;
}

/** Blue area line with a soft gray companion line and a highlighted peak. */
export function LineChart({ data, secondary, label }: { data: number[]; secondary: number[]; label: string }) {
  const [width, setWidth] = useState(0);
  const max = Math.max(1, ...data, ...secondary);
  const toPoints = (values: number[]): Point[] =>
    values.map((v, i) => ({
      x: PAD + (i * (width - PAD * 2)) / Math.max(1, values.length - 1),
      y: HEIGHT - PAD - (v / max) * (HEIGHT - PAD * 2 - 10),
    }));

  const main = toPoints(data);
  const second = toPoints(secondary);
  const line = smooth(main);
  const peak = main.reduce((best, p) => (p.y < best.y ? p : best), main[0] ?? { x: 0, y: 0 });

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ height: HEIGHT }}
    >
      {width > 0 && main.length > 1 ? (
        <Svg width={width} height={HEIGHT}>
          <Defs>
            <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.blue} stopOpacity="0.38" />
              <Stop offset="1" stopColor={colors.blue} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Path d={`${line} L${main[main.length - 1]!.x} ${HEIGHT} L${main[0]!.x} ${HEIGHT} Z`} fill="url(#area)" />
          <Path d={smooth(second)} stroke="#A9ADB8" strokeWidth="2" fill="none" strokeLinecap="round" />
          <Path d={line} stroke={colors.blue} strokeWidth="4" fill="none" strokeLinecap="round" />
          <Circle cx={peak.x} cy={peak.y} r="6" fill="#FFFFFF" stroke={colors.blue} strokeWidth="3" />
        </Svg>
      ) : null}
    </View>
  );
}
