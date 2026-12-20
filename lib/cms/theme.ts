import type { CmsSiteSettings } from "@/lib/cms/types"

export type ThemePresetId =
  | "default"
  | "navy-amber"
  | "forest-gold"
  | "crimson-citrus"
  | "cobalt-mint"
  | "charcoal-terracotta"
  | "slate-emerald"
  | "custom"

export interface ThemePresetDefinition {
  id: Exclude<ThemePresetId, "default" | "custom">
  label: string
  description: string
  primary: string
  accent: string
}

export const THEME_PRESETS: ThemePresetDefinition[] = [
  {
    id: "navy-amber",
    label: "Executive Navy & Amber",
    description: "Deep freight blue with high-visibility amber accents",
    primary: "#1D3B6C",
    accent: "#D97706",
  },
  {
    id: "forest-gold",
    label: "Wholesale Forest & Gold",
    description: "Heritage market green paired with warm harvest gold",
    primary: "#164A33",
    accent: "#C88A1E",
  },
  {
    id: "crimson-citrus",
    label: "Trade Crimson & Citrus",
    description: "Bold distribution claret with vibrant citrus highlights",
    primary: "#A31C24",
    accent: "#EA580C",
  },
  {
    id: "cobalt-mint",
    label: "Enterprise Cobalt & Mint",
    description: "Modern engineering blue with cyber mint accents",
    primary: "#1E4FD6",
    accent: "#059669",
  },
  {
    id: "charcoal-terracotta",
    label: "Industrial Charcoal & Terracotta",
    description: "Architectural iron slate with warm terracotta orange",
    primary: "#1F2937",
    accent: "#C2410C",
  },
  {
    id: "slate-emerald",
    label: "Corporate Slate & Emerald",
    description: "Clean neutral slate paired with crisp emerald highlights",
    primary: "#334155",
    accent: "#0D9488",
  },
]

const HEX_COLOR_RE = /^#([0-9a-fA-F]{6})$/

export function sanitizeHexColor(input: string | undefined): string | null {
  if (!input) return null
  const trimmed = input.trim()
  const match = HEX_COLOR_RE.exec(trimmed)
  return match ? `#${match[1].toUpperCase()}` : null
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.slice(1)
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ]
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex).map((channel) => {
    const s = channel / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function hexContrastForeground(hex: string): string {
  return relativeLuminance(hex) > 0.42 ? "#0F172A" : "#FFFFFF"
}

function liftDarkModeHex(hex: string): string {
  if (relativeLuminance(hex) >= 0.2) return hex
  const [r, g, b] = parseHexRgb(hex)
  const mix = (channel: number) =>
    Math.min(255, Math.round(channel + (255 - channel) * 0.34))
  return (
    "#" +
    [mix(r), mix(g), mix(b)]
      .map((c) => c.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  )
}

export function resolveActiveThemeColors(
  branding: CmsSiteSettings["branding"]
): { preset: ThemePresetId; primary: string; accent: string } | null {
  const preset = branding.themePreset ?? "default"
  if (preset === "default") {
    return null
  }

  if (preset !== "custom") {
    const matched = THEME_PRESETS.find((item) => item.id === preset)
    if (matched) {
      return {
        preset,
        primary: matched.primary,
        accent: matched.accent,
      }
    }
  }

  const primary = sanitizeHexColor(branding.primaryColor)
  const accent = sanitizeHexColor(branding.accentColor)
  if (!primary && !accent) return null

  return {
    preset: "custom",
    primary: primary ?? "#1F2937",
    accent: accent ?? primary ?? "#C2410C",
  }
}

export function buildThemeCssOverrides(
  branding: CmsSiteSettings["branding"]
): string | null {
  const resolved = resolveActiveThemeColors(branding)
  if (!resolved) return null

  const { primary, accent } = resolved
  const primaryFg = hexContrastForeground(primary)
  const accentFg = hexContrastForeground(accent)

  const darkPrimary = liftDarkModeHex(primary)
  const darkPrimaryFg = hexContrastForeground(darkPrimary)
  const darkAccent = liftDarkModeHex(accent)
  const darkAccentFg = hexContrastForeground(darkAccent)

  return `:root{--primary:${primary};--primary-foreground:${primaryFg};--ring:${primary};--signal:${accent};--signal-foreground:${accentFg};--harvest:${accent};--harvest-foreground:${accentFg};--citrus:${accent};--citrus-foreground:${accentFg};--cyber:${accent};--cyber-foreground:${accentFg};--terracotta:${accent};--terracotta-foreground:${accentFg};--copper:${accent};}.dark{--primary:${darkPrimary};--primary-foreground:${darkPrimaryFg};--ring:${darkAccent};--signal:${darkAccent};--signal-foreground:${darkAccentFg};--harvest:${darkAccent};--harvest-foreground:${darkAccentFg};--citrus:${darkAccent};--citrus-foreground:${darkAccentFg};--cyber:${darkAccent};--cyber-foreground:${darkAccentFg};--terracotta:${darkAccent};--terracotta-foreground:${darkAccentFg};--copper:${darkAccent};}`
}
