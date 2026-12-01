export const colors = {
  background: '#101010',
  sidebar: '#151515',
  surface: '#1B1B1B',
  elevated: '#242424',
  hover: '#292929',
  border: '#303030',
  primary: '#F5A524',
  primaryHover: '#FFB547',
  primaryText: '#101010',
  textPrimary: '#EDEDED',
  textSecondary: '#969696',
  selectedNavigation: '#292419',
  success: '#22C55E',
  warning: '#FACC15',
  error: '#F87171',
  information: '#60A5FA',
} as const;

export const typography = {
  interface: 'IBM Plex Sans',
  code: 'JetBrains Mono',
  fallback: 'system-ui, sans-serif',
} as const;
export const spacing = {
  xs: '4px',
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '24px',
  xxl: '32px',
} as const;
export const radius = { sm: '4px', md: '6px' } as const;
export const interaction = {
  focusRing: `0 0 0 2px ${colors.background}, 0 0 0 4px ${colors.primary}`,
  minTarget: '44px',
} as const;

export const obsidianAmber = { colors, typography, spacing, radius, interaction } as const;
export type DesignTokens = typeof obsidianAmber;
