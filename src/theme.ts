export const theme = {
  colors: {
    bg: '#EEF2F7',
    card: '#FFFFFF',
    primary: '#0D9488',
    primaryDark: '#0F766E',
    primaryLight: '#CCFBF1',
    accent: '#6366F1',
    text: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#94A3B8',
    border: '#E2E8F0',
    borderFocus: '#0D9488',
    danger: '#EF4444',
    dangerLight: '#FEE2E2',
    success: '#059669',
    successLight: '#D1FAE5',
    shadow: '#0F172A',
  },
  radius: {
    sm: 10,
    md: 14,
    lg: 20,
    xl: 24,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
};

export const shadow = {
  card: {
    shadowColor: theme.colors.shadow,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
  },
  button: {
    shadowColor: theme.colors.primary,
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 6,
  },
};
