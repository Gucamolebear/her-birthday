export const Colors = {
  // Primary brand
  primary: '#5B4FE9',
  primaryLight: '#7B72EE',
  primaryDark: '#3D32C4',
  primarySoft: '#EEF0FF',

  // Accent / energy
  accent: '#FF6B35',
  accentLight: '#FF8A5C',
  accentSoft: '#FFF0EB',

  // Success / safe
  success: '#22C55E',
  successLight: '#4ADE80',
  successSoft: '#DCFCE7',

  // Warning
  warning: '#F59E0B',
  warningSoft: '#FEF3C7',

  // Danger / error
  danger: '#EF4444',
  dangerSoft: '#FEE2E2',

  // Night driving accent
  night: '#1E1B4B',
  nightLight: '#312E81',

  // Neutrals
  white: '#FFFFFF',
  black: '#0A0A0A',
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  gray800: '#1F2937',
  gray900: '#111827',

  // Gamification
  xpGold: '#F59E0B',
  xpGoldLight: '#FCD34D',
  levelBronze: '#CD7F32',
  levelSilver: '#C0C0C0',
  levelGold: '#FFD700',
  levelPlatinum: '#E5E4E2',

  // Drive type colors
  highway: '#3B82F6',
  city: '#8B5CF6',
  parking: '#10B981',
  night_drive: '#4F46E5',
  rain: '#6366F1',

  // Background
  background: '#F8F8FC',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  border: '#EAECF0',
  borderLight: '#F2F4F7',
};

export const Typography = {
  // Font families
  regular: 'Inter-Regular',
  medium: 'Inter-Medium',
  semiBold: 'Inter-SemiBold',
  bold: 'Inter-Bold',
  extraBold: 'Inter-ExtraBold',

  // Scale
  xs: 11,
  sm: 13,
  base: 15,
  md: 17,
  lg: 20,
  xl: 24,
  '2xl': 28,
  '3xl': 34,
  '4xl': 40,
  '5xl': 48,

  // Line heights
  lineHeightTight: 1.2,
  lineHeightNormal: 1.5,
  lineHeightRelaxed: 1.75,

  // Letter spacing
  trackingTight: -0.5,
  trackingNormal: 0,
  trackingWide: 0.5,
  trackingWidest: 1.5,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
  '5xl': 64,
  '6xl': 80,
};

export const Radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  full: 9999,
};

export const Shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 12,
  },
  colored: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  }),
};

export const Animations = {
  fast: 150,
  normal: 250,
  slow: 400,
  spring: {
    damping: 15,
    stiffness: 150,
    mass: 1,
  },
  springBouncy: {
    damping: 10,
    stiffness: 200,
    mass: 0.8,
  },
};

export const ZIndex = {
  base: 0,
  raised: 10,
  dropdown: 100,
  sticky: 200,
  overlay: 300,
  modal: 400,
  toast: 500,
};

const theme = { Colors, Typography, Spacing, Radius, Shadow, Animations, ZIndex };
export default theme;
