/**
 * Spacing, radius, line and photo tokens. Values mirror docs/design/tokens.md.
 */

/** Spacing steps on a 4pt grid. Closer things sit tighter: 8 < 12 < 20 < 24 < 40. */
export const space = {
  space1: 4,
  space2: 8,
  space3: 12,
  space4: 16,
  space5: 20,
  space6: 24,
  space8: 32,
  space10: 40,
} as const

/** Names of the spacing steps. */
export type SpaceName = keyof typeof space

/** Corner radii of the paper layer. The control layer (glass) is left to the OS. */
export const radius = {
  /** Photos keep near-square corners, like a printed photo. */
  radiusPhoto: 3,
  /** Surfaces on the paper (the feeling card and other slips). */
  radiusSlip: 6,
  /** The search field. */
  radiusField: 12,
} as const

/** Line widths. */
export const line = {
  hairline: 1,
  ruleStrong: 1,
  noteRule: 1.5,
} as const

/** Photo aspect ratios (width / height). */
export const photo = {
  /** Thumbnails everywhere photos are lined up. */
  photoSquare: 1,
  /** HINAMI's camera captures 3:4 (portrait). */
  photoCapture: 3 / 4,
} as const

/**
 * Between prints lined up in a list (the day's prints, a friend's meal, search results): one
 * step everywhere, so a page of prints reads as one album (作り手の判断).
 */
export const printGap: SpaceName = 'space2'

/**
 * Between a full-width button and the quieter way out under it (閉じる / 続けて QR コードを表示):
 * far enough that the link reads as another path, not part of the button.
 */
export const buttonLinkGap: SpaceName = 'space8'

/** Screen side margin (space5). */
export const screenMargin = space.space5

/**
 * Left inset inside a capsule (いまの食事の帯), the same whatever comes first: deep enough that
 * prints, slips and text clear the round end, and stamps keep the same line (作り手の判断).
 * `regular` is the strip above the tab bar, `inline` the strip folded into the tab bar.
 */
export const capsuleInset = { regular: 18, inline: 12 } as const
