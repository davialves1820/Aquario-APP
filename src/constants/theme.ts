/**
 * Tokens visuais do Aquário App.
 *
 * Derivados da identidade do site (aquarioufpb.com): `--aquario-primary`
 * (hsl 212 77% 24%) e as cores do logo. Mantenha os pares claro/escuro
 * sincronizados e com contraste AA (WCAG 2.2) para texto.
 */
export const Colors = {
  light: {
    text: "#0A0A0A",
    textSecondary: "#5C6370",
    background: "#FFFFFF",
    backgroundElement: "#F0F3FF",
    border: "#E5E5E5",
    primary: "#0E3A6C",
    primaryForeground: "#FFFFFF",
    accent: "#105870",
    danger: "#DC2626",
    tabIconDefault: "#8A8F98",
  },
  dark: {
    text: "#FAFAFA",
    textSecondary: "#A3A3A3",
    background: "#0A0A0A",
    backgroundElement: "#1A1D24",
    border: "#262626",
    primary: "#C8E6FA",
    primaryForeground: "#0E3A6C",
    accent: "#7CC4DA",
    danger: "#F87171",
    tabIconDefault: "#737373",
  },
} as const;

export type ColorScheme = keyof typeof Colors;
export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 4,
  md: 8,
  lg: 12,
  full: 999,
} as const;

/** Alvo mínimo de toque (O4 do TAP: >= 44 px). */
export const MinTouchTarget = 44;
