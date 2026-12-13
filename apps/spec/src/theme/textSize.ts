import type { DynamicTypeStyle, TextStyleToken } from '@hinami/design'

/**
 * The iOS text sizes (Dynamic Type categories), from the smallest to the largest accessibility
 * size. `l` is the default.
 */
export const textSizes = [
  'xs',
  's',
  'm',
  'l',
  'xl',
  'xxl',
  'xxxl',
  'ax1',
  'ax2',
  'ax3',
  'ax4',
  'ax5',
] as const

/** One iOS text size. */
export type TextSize = (typeof textSizes)[number]

/** The text size iOS starts with. */
export const defaultTextSize: TextSize = 'l'

/**
 * Point sizes of each Dynamic Type style at each text size, in the order of textSizes (Apple
 * Human Interface Guidelines, Typography). The design tokens name the style they follow; a
 * token grows by the ratio of its style's size to the default, as UIFontMetrics scales it.
 */
const dynamicTypeSizes: Readonly<Record<DynamicTypeStyle, readonly number[]>> =
  {
    largeTitle: [31, 32, 33, 34, 36, 38, 40, 44, 48, 52, 56, 60],
    title1: [25, 26, 27, 28, 30, 32, 34, 38, 43, 48, 53, 58],
    title2: [19, 20, 21, 22, 24, 26, 28, 34, 39, 44, 50, 56],
    title3: [17, 18, 19, 20, 22, 24, 26, 31, 37, 43, 49, 55],
    headline: [14, 15, 16, 17, 19, 21, 23, 28, 33, 40, 47, 53],
    body: [14, 15, 16, 17, 19, 21, 23, 28, 33, 40, 47, 53],
    callout: [13, 14, 15, 16, 18, 20, 22, 26, 32, 38, 44, 51],
    subheadline: [12, 13, 14, 15, 17, 19, 21, 25, 30, 36, 42, 49],
    footnote: [12, 12, 12, 13, 15, 17, 19, 23, 27, 33, 38, 44],
    caption1: [11, 11, 11, 12, 14, 16, 18, 22, 26, 32, 37, 43],
    caption2: [11, 11, 11, 11, 13, 15, 17, 20, 24, 29, 34, 41],
  }

/**
 * Whether a string names a text size.
 * @param value - A text size name, e.g. from the URL.
 * @returns True when it is one of textSizes.
 */
export function isTextSize(value: string): value is TextSize {
  return (textSizes as readonly string[]).includes(value)
}

/**
 * How much a Dynamic Type style grows at a text size, against the default size.
 * @param style - The style a token follows.
 * @param size - The text size.
 * @returns Multiplier, 1 at the default size.
 */
export function dynamicTypeRatio(
  style: DynamicTypeStyle,
  size: TextSize,
): number {
  const sizes = dynamicTypeSizes[style]
  const at = sizes[textSizes.indexOf(size)] ?? 0
  const base = sizes[textSizes.indexOf(defaultTextSize)] ?? 1
  return at / base
}

/**
 * How much a text token is scaled at a text size: its style's ratio, held under the token's
 * own cap and the cap of the place it is drawn in (the strip, whose height the OS fixes).
 * @param token - The text token.
 * @param size - The text size.
 * @param placeCap - Upper bound of the place, if any.
 * @returns Multiplier.
 */
export function tokenScale(
  token: TextStyleToken,
  size: TextSize,
  placeCap?: number,
): number {
  return Math.min(
    dynamicTypeRatio(token.dynamicType, size),
    token.maxScale ?? Number.POSITIVE_INFINITY,
    placeCap ?? Number.POSITIVE_INFINITY,
  )
}

/**
 * The text size closest to a body size, as iOS reports it to Safari (-apple-system-body).
 * @param bodySize - Body text size in points.
 * @returns The text size.
 */
export function textSizeFromBody(bodySize: number): TextSize {
  const body = dynamicTypeSizes.body
  let best = 0
  body.forEach((s, i) => {
    if (Math.abs(s - bodySize) < Math.abs((body[best] ?? 0) - bodySize))
      best = i
  })
  return textSizes[best] ?? defaultTextSize
}
