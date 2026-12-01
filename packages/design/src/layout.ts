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

/** Screen side margin (space5). */
export const screenMargin = space.space5

/**
 * Left inset inside a capsule (いまの食事の帯) by what comes first. A round thing (a stamp)
 * follows the round end, so it sits close; a thing with corners (a print, a slip, or text)
 * looks cramped against the curve at the same inset, so it moves further in (作り手の指摘).
 * `regular` is the strip above the tab bar, `inline` the strip folded into the tab bar.
 */
export const capsuleInset = {
  regular: { round: 10, corner: 18 },
  inline: { round: 6, corner: 12 },
} as const

/** What comes first in a capsule: a round thing, or a thing with corners (print, slip, text). */
export type CapsuleLead = keyof (typeof capsuleInset)['regular']
