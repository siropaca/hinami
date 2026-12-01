/**
 * Stamp geometry: the ink date stamp, the red achievement stamps and the feeling stamp.
 * Mirrors docs/design/tokens.md ("印") and docs/design/direction.md ("アルバムの作法").
 * Coordinates are in a 100 x 100 box centered on the origin (-50..50), so any renderer
 * (react-native-svg, DOM SVG) can scale them to the stamp size.
 */

import type { FontRole } from './type.ts'

/** Stamp sizes in points. */
export const stampSize = {
  stampStrip: 34,
  stampCard: 52,
  stampKindPage: 72,
  stampAchievement: 92,
} as const

/** Names of the stamp sizes. */
export type StampSizeName = keyof typeof stampSize

/** Outline shapes. Circle = kinds, square = shops, oval = places and scenes. */
export type StampShape = 'circle' | 'square' | 'oval'

/** Geometry of one outline, in the -50..50 box. */
export type OutlineSpec =
  | { readonly type: 'circle'; readonly r: number }
  | { readonly type: 'rect'; readonly half: number; readonly rx: number }
  | { readonly type: 'ellipse'; readonly rx: number; readonly ry: number }

/** Full geometry of a data stamp (outer and inner frame, the date band, text baselines). */
export interface StampGeometry {
  readonly outer: OutlineSpec
  readonly inner: OutlineSpec
  /** The two band lines sit at y = -band and y = +band. */
  readonly band: number
  /** Half length of the band lines. */
  readonly bandHalf: number
  readonly topY: number
  readonly dateY: number
  readonly bottomY: number
}

/** Geometry per shape. */
export const stampGeometry: Readonly<Record<StampShape, StampGeometry>> = {
  circle: {
    outer: { type: 'circle', r: 46 },
    inner: { type: 'circle', r: 41 },
    band: 11,
    bandHalf: 39.5,
    topY: -19,
    dateY: 5,
    bottomY: 29,
  },
  square: {
    outer: { type: 'rect', half: 44, rx: 9 },
    inner: { type: 'rect', half: 39.5, rx: 6 },
    band: 11,
    bandHalf: 39.5,
    topY: -20,
    dateY: 5,
    bottomY: 30,
  },
  oval: {
    outer: { type: 'ellipse', rx: 48, ry: 38 },
    inner: { type: 'ellipse', rx: 43.5, ry: 33.5 },
    band: 10,
    bandHalf: 41.5,
    topY: -16,
    dateY: 5,
    bottomY: 25,
  },
}

/** Stroke widths in the 100 box: outer 2.6%, inner 0.9% of the stamp size. */
export const stampStroke = { outer: 2.6, inner: 0.9 } as const

/** One line of text drawn inside a stamp. */
export interface StampTextSpec {
  readonly font: FontRole
  readonly size: number
  readonly weight: '400' | '500' | '600'
  readonly letterSpacing?: number
}

/** Text of an achievement stamp: what was counted / the date / the count. */
export const achievementStampText = {
  top: { font: 'minchoBold', size: 11.5, weight: '600' },
  topLong: { font: 'minchoBold', size: 9.5, weight: '600' },
  date: { font: 'latinBold', size: 16, weight: '600', letterSpacing: 0.5 },
  bottom: { font: 'sans', size: 9.5, weight: '500' },
  /** "1/2" under a stamp that is not unlocked yet. */
  progress: { font: 'latinBold', size: 13, weight: '600' },
} as const satisfies Record<string, StampTextSpec>

/** Top labels longer than this many characters use the smaller size. */
export const stampTopLongAfter = 4

/** Text of the ink date stamp pressed when a record is kept: HINAMI / date / ひなみ. */
export const dateStampText = {
  top: { font: 'latinBold', size: 10.5, weight: '600', letterSpacing: 1.6 },
  date: { font: 'latinBold', size: 17, weight: '600', letterSpacing: 0.6 },
  bottom: { font: 'sans', size: 9, weight: '500', letterSpacing: 1 },
} as const satisfies Record<string, StampTextSpec>

/** Placeholder drawn in the date band of a stamp that is not unlocked yet. */
export const lockedDatePlaceholder = '– . – . –'

/** Tilt range of pressed stamps, in degrees. Feeling stamps are never tilted. */
export const stampTiltRange = { min: -10, max: 6 } as const

/**
 * Gives a stable tilt for a stamp, so the same stamp always looks pressed the same way.
 * @param seed - Any stable id of the stamp (achievement id, record id).
 * @returns Angle in degrees within stampTiltRange.
 */
export function stampTilt(seed: string): number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const unit = (h >>> 0) / 0xffffffff
  const { min, max } = stampTiltRange
  return Math.round((min + unit * (max - min)) * 10) / 10
}

/**
 * Formats a date as it is printed in stamps: 26.11.29.
 * @param date - The date to print.
 * @returns Two-digit year, month and day joined by dots.
 */
export function stampDate(date: Date): string {
  const yy = String(date.getFullYear() % 100).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yy}.${mm}.${dd}`
}

/** The feeling stamp: a horizontal square seal with the word in mincho. */
export const feelingStamp = {
  fontSize: 13,
  outerStroke: 2,
  innerStroke: 0.8,
  innerInset: 2.4,
  radius: 3,
  paddingVertical: 10,
  paddingHorizontal: 13,
  gap: 8,
} as const
