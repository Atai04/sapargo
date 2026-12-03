/**
 * SaparGo Brand & Design System Tokens (ARCHITECTURE.md Section 1)
 * Shared between Next.js (Tailwind) and Expo (React Native).
 */
export const BRAND_COLORS = {
  /** Issyk-Kul Deep Turquoise — trust & premium travel */
  primary: "#0F4C5C",
  primaryDark: "#0A3642",
  primaryLight: "#1A6B80",
  /** Sunset / Nomad Orange — primary CTA buttons */
  accent: "#E36414",
  accentDark: "#C0500D",
  accentLight: "#F5863C",
  /** Tian Shan Pine Green — verified badges, open roads, offline ready */
  secondary: "#2D6A4F",
  secondaryLight: "#40916C",
  /** Surfaces & Backgrounds */
  backgroundLight: "#F8FAFC",
  backgroundDark: "#0B132B",
  surfaceLight: "#FFFFFF",
  surfaceDark: "#15203B",
  borderLight: "#E2E8F0",
  borderDark: "#243356",
  /** Typography */
  textPrimaryLight: "#0F172A",
  textSecondaryLight: "#475569",
  textPrimaryDark: "#F8FAFC",
  textSecondaryDark: "#94A3B8",
  /** Semantic Status */
  warning: "#D97706",
  danger: "#DC2626",
  info: "#0284C7",
} as const;

export const FONT_FAMILIES = {
  latinCyrillic: "Plus Jakarta Sans",
  arabic: "Noto Sans Arabic",
} as const;
