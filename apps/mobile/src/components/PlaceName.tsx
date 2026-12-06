import {
  breakName,
  type ColorName,
  type TextStyleName,
  textStyles,
} from '@hinami/design'
import {
  Platform,
  type StyleProp,
  type TextStyle,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native'
import { useTheme } from '../theme/theme'
import { Icon } from './Icon'
import { Text } from './Text'

/** The pin's size against the type size: a touch smaller than the letters, as a mark. */
const pinRatio = 0.92

/** The space between the pin and the name, against the type size. */
const pinGapRatio = 0.2

/**
 * How far the pin is lifted from the middle of the line, against the type size. Kana and kanji
 * sit a little above the middle of their line, and the pin's point makes it look lower than its
 * box; measured on the web mock (gothic: the letters' middle is 0.05em up, the pin's ink 0.03em
 * down; mincho: 0.01em up), with a hair more for the pin's weight being in its head.
 */
const pinLift = { gothic: 0.09, mincho: 0.05 } as const

/**
 * The size the type of a step is drawn at, as Text draws it: the theme's scale and the OS text
 * size, each capped by the step's own limit (and the use's, when given).
 * @param variant - Step of the type scale.
 * @param maxScale - The use's own cap, if any.
 * @returns The multiplier.
 */
function useDrawnScale(variant: TextStyleName, maxScale?: number): number {
  const { textScale } = useTheme()
  const { fontScale } = useWindowDimensions()
  const cap = Math.min(
    textStyles[variant].maxScale ?? Number.POSITIVE_INFINITY,
    maxScale ?? Number.POSITIVE_INFINITY,
  )
  const os = Platform.OS === 'web' ? 1 : Math.min(fontScale, cap)
  return Math.min(textScale, cap) * os
}

/**
 * The pin's size and the space after it for a step of the type scale.
 * @param variant - Step of the type scale.
 * @param maxScale - The use's own cap, if any.
 * @returns The pin size, the gap after it, the line height it is centred in, and its lift.
 */
export function usePinMetrics(
  variant: TextStyleName,
  maxScale?: number,
): {
  readonly size: number
  readonly gap: number
  readonly line: number
  readonly lift: number
} {
  const token = textStyles[variant]
  const scale = useDrawnScale(variant, maxScale)
  const lift = token.font.startsWith('mincho') ? pinLift.mincho : pinLift.gothic
  return {
    size: Math.round(token.size * scale * pinRatio),
    gap: Math.max(2, Math.round(token.size * scale * pinGapRatio)),
    line: token.lineHeight * scale,
    lift: token.size * scale * lift,
  }
}

/**
 * The pin alone, sized for a step of the type scale and centred in its first line: for rows
 * that draw the place's words themselves (a search hit with the matched part underlined).
 */
export function PlacePin({
  variant,
  maxScale,
}: {
  readonly variant: TextStyleName
  readonly maxScale?: number
}) {
  const { size, line, lift } = usePinMetrics(variant, maxScale)
  return (
    <View
      style={{
        height: line,
        justifyContent: 'center',
        transform: [{ translateY: -lift }],
      }}
    >
      <Icon name="pin" size={size} color="inkSecondary" />
    </View>
  )
}

/** Props of PlaceName. */
export interface PlaceNameProps {
  /** The shop, the area, or 家. */
  readonly name: string
  readonly variant: TextStyleName
  readonly color?: ColorName
  readonly bold?: boolean
  readonly maxScale?: number
  readonly numberOfLines?: number
  /** Words that follow the name in the same line and style (「 · 11/25」). */
  readonly rest?: string
  /** Words before the pin, for a line where the place comes last (「ブレンド · 」). */
  readonly lead?: string
  /**
   * The width the name may take, pin included: the name is then broken at natural points
   * (spaces, 「・」) to fit, for narrow columns under a print.
   */
  readonly width?: number
  readonly align?: TextStyle['textAlign']
  /** Extra style for the words (a pill's weight). */
  readonly textStyle?: StyleProp<TextStyle>
  /** The name is the page's heading. */
  readonly header?: boolean
  readonly style?: StyleProp<ViewStyle>
}

/**
 * A place's name with a small map pin before it, so a shop, an area or 家 reads as where at a
 * glance, in every list and heading alike. Not used where the row already says 場所 (the fields
 * of a record), nor inside a sentence. The pin is sized to the type, centred on the first line,
 * and drawn in the secondary ink whatever the words' colour, so it marks without competing.
 */
export function PlaceName({
  name,
  variant,
  color = 'ink',
  bold,
  maxScale,
  numberOfLines,
  rest,
  lead,
  width,
  align,
  textStyle,
  header,
  style,
}: PlaceNameProps) {
  const { size, gap } = usePinMetrics(variant, maxScale)
  const token = textStyles[variant]
  const scale = useDrawnScale(variant, maxScale)
  const words =
    width === undefined
      ? name
      : (
          breakName(name, (width - size - gap) / (token.size * scale)) ?? [name]
        ).join('\n')
  const text = (t: string, grow: boolean) => (
    <Text
      variant={variant}
      color={color}
      bold={bold}
      maxScale={maxScale}
      numberOfLines={numberOfLines}
      align={align}
      accessibilityRole={header ? 'header' : undefined}
      style={[grow ? { flexShrink: 1 } : { flexShrink: 0 }, textStyle]}
    >
      {t}
    </Text>
  )
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent:
            align === 'center'
              ? 'center'
              : align === 'right'
                ? 'flex-end'
                : 'flex-start',
        },
        style,
      ]}
    >
      {lead ? text(lead, false) : null}
      <View style={{ marginRight: gap }}>
        <PlacePin variant={variant} maxScale={maxScale} />
      </View>
      {text(rest ? `${words}${rest}` : words, true)}
    </View>
  )
}
