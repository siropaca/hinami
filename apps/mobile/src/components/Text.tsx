import { type ColorName, type TextStyleName, textStyles } from '@hinami/design'
import {
  Text as RNText,
  type TextProps as RNTextProps,
  type TextStyle,
} from 'react-native'
import { fontOf, useTheme } from '../theme/theme'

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

/** The browser's phrase-aware line breaking for Japanese (the web mock's stand-in for iOS). */
// A phrase longer than the line (at the largest text) may still break inside, rather than overflow.
const webPhraseBreak = {
  wordBreak: 'auto-phrase',
  overflowWrap: 'anywhere',
} as unknown as TextStyle

/**
 * Text drawn from the type scale. Sizes follow the OS text size (and the theme's extra scale),
 * capped where the token says so (month numerals, ranks).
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
  return (
    <RNText
      maxFontSizeMultiplier={Number.isFinite(cap) ? cap : undefined}
      // Break Japanese between phrases, not in the middle of words (iOS 14+ standard rules).
      lineBreakStrategyIOS="standard"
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
        theme.platform === 'web' ? webPhraseBreak : null,
        style,
      ]}
    />
  )
}
