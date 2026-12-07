import { type ColorName, type TextStyleName, textStyles } from '@hinami/design'
import { useContext } from 'react'
import {
  Text as RNText,
  type TextProps as RNTextProps,
  type TextStyle,
} from 'react-native'
import { fontOf, useTheme } from '../theme/theme'
import { ReadableMeasureContext, readableChars } from './widePage'

/** Props of Text. */
export interface TextProps extends RNTextProps {
  /** Step of the type scale. */
  readonly variant: TextStyleName
  /** A color token, or any color for special cases (on photos). */
  readonly color?: ColorName | (string & {})
  readonly align?: TextStyle['textAlign']
  /** Use the bold mincho (W6) for this text. */
  readonly bold?: boolean
  /**
   * Upper bound of the text size multiplier for this use, on top of the token's own cap.
   * For places whose height the OS fixes (the strip, the tab bar).
   */
  readonly maxScale?: number
}

/**
 * The web mock's stand-in for the OS: strict kinsoku (no ー or small kana at a line's head) and
 * push-out (no lone letter on the last line).
 */
const webLineRules = {
  lineBreak: 'strict',
  // The longhand: the text-wrap shorthand also sets the wrap mode, and would undo the nowrap
  // of numberOfLines={1} (one-line names would wrap).
  textWrapStyle: 'pretty',
} as unknown as TextStyle

/**
 * Height of one line of a text step at a text size, with the step's cap: what a line of that
 * step takes on the screen, for layouts that must leave room for words they have not drawn yet.
 * @param variant - Step of the type scale.
 * @param scale - Text size multiplier (useTextScale).
 * @returns Points.
 */
export function lineHeightOf(variant: TextStyleName, scale: number): number {
  const token = textStyles[variant]
  return token.lineHeight * Math.min(scale, token.maxScale ?? scale)
}

/**
 * Text drawn from the type scale. Sizes follow the OS text size (and the theme's extra scale),
 * capped where the token says so (month numerals, ranks). On a page wider than any iPhone, a
 * line stops at the readable measure (about 36 characters) instead of running across the page;
 * centered text stays centered at that measure.
 */
export function Text({
  variant,
  color = 'ink',
  align,
  bold,
  maxScale,
  style,
  ...rest
}: TextProps) {
  const theme = useTheme()
  const token = textStyles[variant]
  const cap = Math.min(
    token.maxScale ?? Number.POSITIVE_INFINITY,
    maxScale ?? Number.POSITIVE_INFINITY,
  )
  const scale = Math.min(theme.textScale, cap)
  const role = bold && token.font === 'mincho' ? 'minchoBold' : token.font
  const resolved =
    color in theme.colors ? theme.colors[color as ColorName] : color
  const measured = useContext(ReadableMeasureContext)
  const measure: TextStyle | null = measured
    ? {
        maxWidth: readableChars * token.size * scale,
        alignSelf: align === 'center' ? 'center' : undefined,
      }
    : null
  return (
    <RNText
      maxFontSizeMultiplier={Number.isFinite(cap) ? cap : undefined}
      // Fill each line to its end and break between any two letters (with the OS's kinsoku), as
      // Japanese is set in print: breaking at phrases leaves lines short and reads unnatural.
      // Only a lone letter on the last line is avoided (push-out).
      lineBreakStrategyIOS="push-out"
      {...rest}
      style={[
        {
          ...fontOf(role, theme.platform),
          fontSize: token.size * scale,
          lineHeight: token.lineHeight * scale,
          color: resolved,
          textAlign: align,
          letterSpacing: token.letterSpacing,
          // Cormorant's default old-style figures make 11 read like II; use lining figures.
          fontVariant: token.tabularNums
            ? ['tabular-nums']
            : token.font === 'latin' || token.font === 'latinBold'
              ? ['lining-nums']
              : undefined,
        },
        theme.platform === 'web' ? webLineRules : null,
        measure,
        style,
      ]}
    />
  )
}
