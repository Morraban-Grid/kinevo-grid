export const colors = {
  background: '#F8FAFC',
  card: '#FFFFFF',
  text: '#0F172A',
  muted: '#64748B',
  border: '#E2E8F0',
  primary: '#047857',
  primaryText: '#FFFFFF',
  primarySoft: '#D1FAE5',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export const radius = { sm: 8, md: 14, lg: 20 } as const;

/** Minimum touch target recommended by Apple and Google (points / dp). */
export const MIN_TOUCH = 44;
