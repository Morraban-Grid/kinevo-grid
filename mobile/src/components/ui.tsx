import { createContext, useContext, useId, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { Text } from '@/components/Text';

import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { MIN_TOUCH, colors, gradients, radius, shadow, spacing } from '@/theme';

export type Tone = 'default' | 'gray' | 'orange' | 'blue' | 'lime' | 'dark';

const TONES: Record<
  Tone,
  { bg: string; text: string; muted: string; accent: string; glow: string; colors?: readonly [string, string] }
> = {
  default: { bg: colors.card, text: colors.text, muted: colors.muted, accent: colors.accentText, glow: '#1B2230' },
  gray: { bg: colors.tile, text: colors.text, muted: colors.muted, accent: colors.accentText, glow: '#1B2230', colors: gradients.gray },
  orange: { bg: colors.primary, text: '#FFFFFF', muted: '#FFEBDD', accent: '#FFFFFF', glow: '#E8572A', colors: gradients.orange },
  blue: { bg: colors.blue, text: '#FFFFFF', muted: '#DCE6FF', accent: '#FFFFFF', glow: '#1F4FD8', colors: gradients.blue },
  lime: { bg: colors.lime, text: colors.limeText, muted: '#3F5F14', accent: colors.limeText, glow: '#6DB82A', colors: gradients.lime },
  dark: { bg: colors.ink, text: '#FFFFFF', muted: '#B9BDC6', accent: colors.primary, glow: '#000000' },
};

const ToneContext = createContext<Tone>('default');

/** Text colours of the surface the component is rendered on. */
export function useTone() {
  return TONES[useContext(ToneContext)];
}

/** Diagonal gradient that fills its (clipped) parent. */
export function GradientFill({ colors: [from, to] }: { colors: readonly [string, string] }) {
  const id = useId().replace(/:/g, '');
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill={`url(#${id})`} />
    </Svg>
  );
}

/**
 * Rounded tile with an iOS-style drop shadow. The shadow lives on the outer view and the
 * gradient is clipped on an inner one, because `overflow: hidden` would cut the shadow off.
 */
export function Card({
  children,
  style,
  tone = 'default',
  bordered = false,
}: {
  children: ReactNode;
  style?: ViewStyle;
  tone?: Tone;
  bordered?: boolean;
}) {
  const t = TONES[tone];
  return (
    <ToneContext.Provider value={tone}>
      <View
        style={[
          styles.card,
          shadow(t.glow, tone === 'default' || tone === 'gray' ? 0.7 : 1.5),
          { backgroundColor: t.bg },
          bordered && styles.bordered,
          style,
        ]}
      >
        {t.colors ? (
          <View
            pointerEvents="none"
            style={[styles.clip, { borderRadius: (StyleSheet.flatten(style)?.borderRadius as number | undefined) ?? radius.lg }]}
          >
            <GradientFill colors={t.colors} />
          </View>
        ) : null}
        {children}
      </View>
    </ToneContext.Provider>
  );
}

export function Title({ children }: { children: ReactNode }) {
  const t = useTone();
  return (
    <Text accessibilityRole="header" style={[styles.title, { color: t.text }]}>
      {children}
    </Text>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  const t = useTone();
  return (
    <Text accessibilityRole="header" style={[styles.heading, { color: t.text }]}>
      {children}
    </Text>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  const t = useTone();
  return <Text style={[styles.muted, { color: t.muted }]}>{children}</Text>;
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
  disabled?: boolean;
}

export function Button({ label, onPress, variant = 'primary', loading = false, disabled = false }: ButtonProps) {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        shadow('#000000', 1.2),
        variant === 'primary' && styles.buttonPrimary,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'danger' && styles.buttonDanger,
        (pressed || inactive) && styles.buttonDim,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.primaryText : colors.text} />
      ) : (
        <Text
          style={[
            styles.buttonText,
            variant === 'secondary' && { color: colors.text },
            variant === 'danger' && { color: colors.danger },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function Badge({ label }: { label: string }) {
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{label}</Text>
    </View>
  );
}

export function LoadingView({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.center} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.primary} />
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card style={{ backgroundColor: colors.dangerSoft }}>
      <Text accessibilityRole="alert" style={[styles.heading, { color: colors.danger }]}>
        Something went wrong
      </Text>
      <Text style={{ color: colors.danger }}>{message}</Text>
      <Button label="Try again" variant="secondary" onPress={onRetry} />
    </Card>
  );
}

export function EmptyView({ title, message }: { title: string; message: string }) {
  return (
    <View style={styles.center}>
      <Text style={styles.heading}>{title}</Text>
      <Text style={styles.muted}>{message}</Text>
    </View>
  );
}

/** Renders loading / error / content for a React Query result. */
export function QueryState<T>({
  query,
  children,
}: {
  query: { data: T | undefined; error: Error | null; isPending: boolean; refetch: () => unknown };
  children: (data: T) => ReactNode;
}) {
  if (query.isPending) return <LoadingView />;
  if (query.error || query.data === undefined) {
    return <ErrorView message={query.error?.message ?? 'Unknown error'} onRetry={() => void query.refetch()} />;
  }
  return <>{children(query.data)}</>;
}

const styles = StyleSheet.create({
  clip: { ...StyleSheet.absoluteFill, borderRadius: radius.lg, overflow: 'hidden' },
  bordered: { borderWidth: 1, borderColor: '#ECEDF1' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    gap: spacing.sm,
  },
  title: { fontSize: 28, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  heading: { fontSize: 18, fontWeight: '700', color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  button: {
    minHeight: MIN_TOUCH + 8,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPrimary: { backgroundColor: colors.ink },
  buttonSecondary: { backgroundColor: colors.tile },
  buttonDanger: { backgroundColor: colors.dangerSoft },
  buttonDim: { opacity: 0.6 },
  buttonText: { color: colors.primaryText, fontSize: 16, fontWeight: '700' },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 999,
  },
  badgeText: { color: colors.accentText, fontSize: 12, fontWeight: '700' },
  center: { alignItems: 'center', gap: spacing.sm, padding: spacing.lg },
});
