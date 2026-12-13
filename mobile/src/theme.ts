/**
 * Visual language: soft light-gray canvas, very rounded tiles, vivid orange as the
 * brand colour, blue / lime as secondary accents and a black pill for primary actions.
 */
export const colors = {
  background: '#FFFFFF',
  card: '#FFFFFF',
  tile: '#E9EAEE', // neutral gray tiles
  text: '#14161A',
  muted: '#5B6270',
  border: '#E3E5EA',
  primary: '#EE6A2B', // orange
  primaryDark: '#D9531A',
  primaryText: '#FFFFFF',
  primarySoft: '#FFE6D9',
  accentText: '#B93E0A', // orange dark enough for small text on light surfaces
  blue: '#2F6BEA',
  blueDark: '#1F4FC4',
  lime: '#B6EF6B',
  limeText: '#1E3A05',
  ink: '#0B0B0D', // black pill buttons / dark tiles
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export const radius = { sm: 12, md: 20, lg: 28, pill: 999 } as const;

/** iOS-style soft drop shadow. Pass a colour to get a tinted glow (orange tile -> orange glow). */
export function shadow(color: string = '#1B2230', strength = 1) {
  return {
    shadowColor: color,
    shadowOpacity: Math.min(0.5, 0.14 * strength),
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: Math.round(5 * strength),
  } as const;
}

export const gradients = {
  orange: ['#F9994C', '#E8572A'],
  blue: ['#5AA8F9', '#1F4FD8'],
  lime: ['#D2F774', '#8CD93C'],
  yellow: ['#FFD861', '#F8AE2E'],
  gray: ['#EEEFF3', '#E3E4E9'],
  green: ['#9BE04A', '#4E9F2A'],
} as const;

/** Minimum touch target recommended by Apple and Google (points / dp). */
export const MIN_TOUCH = 44;
