export const colors = {
  bg: '#0A1128',
  bgDeep: '#060B1C',
  card: '#111B3A',
  cardAlt: '#16224A',
  border: '#22305E',
  accent: '#3B82F6',
  accentSoft: 'rgba(59,130,246,0.16)',
  accentBright: '#60A5FA',
  white: '#FFFFFF',
  text: '#F1F5FF',
  textMuted: '#8FA0C8',
  success: '#22C55E',
  successSoft: 'rgba(34,197,94,0.14)',
  danger: '#EF4444',
  dangerSoft: 'rgba(239,68,68,0.14)',
  warning: '#F59E0B',
} as const;

export const radius = { sm: 10, md: 16, lg: 22, xl: 30, pill: 999 } as const;
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const font = {
  regular: undefined as undefined | string,
  title: { fontSize: 28, fontWeight: '800' as const, letterSpacing: -0.5 },
  h2: { fontSize: 20, fontWeight: '700' as const, letterSpacing: -0.2 },
  body: { fontSize: 15, fontWeight: '400' as const },
  small: { fontSize: 13, fontWeight: '500' as const },
};
