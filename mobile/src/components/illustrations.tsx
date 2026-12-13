import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Polyline, Stop } from 'react-native-svg';

import { colors } from '@/theme';

function Grad({ id, from, to }: { id: string; from: string; to: string }) {
  return (
    <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      <Stop offset="0" stopColor={from} />
      <Stop offset="1" stopColor={to} />
    </LinearGradient>
  );
}

/** Black disc with an orange progress ring (the "Walk" tile). */
export function ProgressRing({ progress, size = 96, children }: { progress: number; size?: number; children?: React.ReactNode }) {
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.35)" strokeWidth="6" fill="none" />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke="#FFC48F"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${c * p} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <Circle cx={size / 2} cy={size / 2} r={r - 8} fill={colors.ink} />
      {children}
    </Svg>
  );
}

/** Gray heart with an ECG line (the "Heart rate" tile). */
export function HeartEcg({ width = 110 }: { width?: number }) {
  return (
    <Svg width={width} height={(width * 90) / 100} viewBox="0 0 100 90">
      <Defs>
        <Grad id="heart" from="#6A7080" to="#454A57" />
      </Defs>
      <Path d="M50 86 C8 56 0 30 14 15 C28 2 45 8 50 22 C55 8 72 2 86 15 C100 30 92 56 50 86 Z" fill="url(#heart)" />
      <Polyline points="16,28 34,28 41,14 52,42 60,20 66,28 84,28" stroke="#FFFFFF" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Water glass that fills up with `level` (0..1) (the "Water" tile). */
export function Glass({ level, width = 120 }: { level: number; width?: number }) {
  const l = Math.max(0.08, Math.min(1, level));
  const top = 144 - l * 122;
  return (
    <Svg width={width} height={(width * 156) / 120} viewBox="0 0 120 156">
      <Defs>
        <ClipPath id="glassClip">
          <Path d="M18 10 L102 10 L92 142 Q91 148 85 148 L35 148 Q29 148 28 142 Z" />
        </ClipPath>
      </Defs>
      <Path d="M18 10 L102 10 L92 142 Q91 148 85 148 L35 148 Q29 148 28 142 Z" fill="rgba(255,255,255,0.14)" />
      <G clipPath="url(#glassClip)">
        <Path
          d={`M0 ${top} Q15 ${top - 9} 30 ${top} T60 ${top} T90 ${top} T120 ${top} V156 H0 Z`}
          fill="rgba(255,255,255,0.92)"
        />
      </G>
      <Path d="M18 10 L102 10 L92 142 Q91 148 85 148 L35 148 Q29 148 28 142 Z" stroke="#FFFFFF" strokeWidth="3" fill="none" strokeLinejoin="round" />
    </Svg>
  );
}
