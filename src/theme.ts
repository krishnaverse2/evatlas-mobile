export const c = {
  // Brand & Accent Colors
  primary: '#FF3B30',       // Vibrant Red / Coral for CTAs, active pills, badges
  primaryLight: '#FFF0F0',  // Soft pink-red background for icons
  primaryMuted: '#F87171',
  primaryDark: '#DC2626',

  // Dark & Neutrals
  dark: '#111315',          // Pitch black / charcoal for headlines, active pills
  darkSurface: '#191C1F',   // Floating navigation dock background
  darkCard: '#1E2226',      // Dark offer banner
  charcoal: '#181A20',
  text: '#111315',          // Main text
  textLight: '#4A5568',     // Secondary text
  muted: '#8A92A0',         // Subtitles, placeholders
  line: '#EFEFEF',          // Subtle divider line
  lineLight: '#F3F4F6',
  surface: '#F8F9FA',       // Screen background
  cardBg: '#FFFFFF',
  white: '#FFFFFF',

  // Status & Utility Colors
  green: '#12B76A',         // "✓ Insured", "Strong" password
  greenBg: '#ECFDF3',       // Soft green pill
  greenLight: '#D1FADF',
  star: '#FDB022',          // Rating star
  starBg: '#FEF08A',
  badgeRed: '#FF4D4D',
  badgePink: '#FFE4E6',

  // Overlays & Glass
  glassBg: 'rgba(255, 255, 255, 0.85)',
  glassDark: 'rgba(25, 28, 31, 0.92)',
  overlay: 'rgba(0, 0, 0, 0.45)',
  borderMuted: '#E5E7EB',
};

export const r = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
};

export const shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  cardHover: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 6,
  },
  floating: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 10,
  },
  button: {
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
};
