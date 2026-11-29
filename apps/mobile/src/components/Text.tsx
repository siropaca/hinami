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
}

/**
 * Text drawn from the type scale. Sizes follow the OS text size (and the theme's extra scale),
 * capped where the token says so (month numerals, ranks).
 */
export function Text({
  variant,
  color = 'ink',
  align,
  bold,
  style,
  ...rest
}: TextProps) {
  const theme = useTheme()
  const token = textStyles[variant]
  const scale = token.maxScale
    ? Math.min(theme.textScale, token.maxScale)
    : theme.textScale
  const role = bold && token.font === 'mincho' ? 'minchoBold' : token.font
  const resolved =
    color in theme.colors ? theme.colors[color as ColorName] : color
  return (
    <RNText
      maxFontSizeMultiplier={token.maxScale}
      {...rest}
      style={[
        {
          ...fontOf(role, theme.platform),
          fontSize: token.size * scale,
          lineHeight: token.lineHeight * scale,
          color: resolved,
          textAlign: align,
          letterSpacing: token.letterSpacing,
          fontVariant: token.tabularNums ? ['tabular-nums'] : undefined,
        },
        style,
      ]}
    />
  )
}
