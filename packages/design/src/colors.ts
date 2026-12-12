/**
 * Color tokens for the paper layer. These values are the source of truth; docs/design/tokens.md
 * ("色") mirrors them, so change both in the same commit.
 * The control layer (tab bar, strip, sheets) is left to the OS glass and has no tokens.
 */

/** Role-based color names. */
export type ColorName =
  | 'paper'
  | 'surface'
  | 'ink'
  | 'inkSecondary'
  | 'inkPlaceholder'
  | 'rule'
  | 'gold'
  | 'onGold'
  | 'shu'
  | 'onShu'

/** A full set of colors for one appearance. */
export type Palette = Readonly<Record<ColorName, string>>

/** Light paper (kinari) or dark paper (sumi). */
export type Appearance = 'light' | 'dark'

const light: Palette = {
  paper: '#F3EEE6',
  surface: '#EAE4D9',
  ink: '#16130F',
  inkSecondary: '#6B645B',
  inkPlaceholder: '#8E887F',
  rule: '#D6CEC0',
  gold: '#8F7832',
  onGold: '#F3EEE6',
  shu: '#A23F2E',
  onShu: '#F3EEE6',
}

const dark: Palette = {
  paper: '#16130F',
  surface: '#221E19',
  ink: '#F2EDE4',
  inkSecondary: '#A39B8F',
  inkPlaceholder: '#686259',
  rule: '#3A342C',
  gold: '#B8995F',
  onGold: '#16130F',
  shu: '#D6694F',
  onShu: '#16130F',
}

const lightHighContrast: Palette = {
  paper: '#F3EEE6',
  surface: '#E2DACC',
  ink: '#0E0C09',
  inkSecondary: '#4F4942',
  inkPlaceholder: '#6B645B',
  rule: '#8C8375',
  gold: '#7E6A2C',
  onGold: '#F3EEE6',
  shu: '#8A3324',
  onShu: '#F3EEE6',
}

const darkHighContrast: Palette = {
  paper: '#16130F',
  surface: '#2C2620',
  ink: '#FFFBF4',
  inkSecondary: '#C4BCB0',
  inkPlaceholder: '#A39B8F',
  rule: '#6B6255',
  gold: '#CDB27A',
  onGold: '#16130F',
  shu: '#E58066',
  onShu: '#16130F',
}

/** All four palettes, keyed by appearance and contrast. */
export const palettes = {
  light: { standard: light, highContrast: lightHighContrast },
  dark: { standard: dark, highContrast: darkHighContrast },
} as const

/**
 * Picks the palette for the current appearance and contrast setting.
 * @param appearance - Light or dark paper.
 * @param highContrast - Whether the OS "Increase Contrast" setting is on.
 * @returns The palette to draw with.
 */
export function paletteFor(
  appearance: Appearance,
  highContrast = false,
): Palette {
  const set = palettes[appearance]
  return highContrast ? set.highContrast : set.standard
}

/**
 * Brand gold used outside the app (App Store, print). See docs/design/tokens.md "ブランドの金".
 */
export const brandGold = {
  base: '#B8995F',
  onLight: '#8F7832',
} as const

/**
 * Adds an alpha channel to a #RRGGBB color.
 * @param hex - Color in #RRGGBB form.
 * @param alpha - Opacity from 0 to 1.
 * @returns The color in #RRGGBBAA form.
 */
export function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
  return `${hex.slice(0, 7)}${a.toString(16).padStart(2, '0').toUpperCase()}`
}
