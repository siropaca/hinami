/**
 * Motion and haptics. Only three moments get a designed motion (docs/design/tokens.md "動きと振動").
 */

/** Haptic feedback kinds, named after expo-haptics calls. */
export type HapticKind = 'impactLight' | 'impactMedium' | 'selection'

/** A press-like motion: scale from `fromScale` to 1 on a spring. */
export interface PressMotion {
  readonly fromScale: number
  readonly durationMs: number
  /** Spring damping ratio. Close to 1 keeps the overshoot small. */
  readonly dampingRatio: number
  readonly haptic: HapticKind
}

/** Keeping a record: the date stamp is pressed into the strip. */
export const keepMotion: PressMotion = {
  fromScale: 1.15,
  durationMs: 260,
  dampingRatio: 0.82,
  haptic: 'impactLight',
}

/** Unlocking an achievement: the red stamp is pressed the same way, one beat later. */
export const achievementMotion: PressMotion = {
  fromScale: 1.15,
  durationMs: 260,
  dampingRatio: 0.82,
  haptic: 'impactMedium',
}

/** A rank settles: from the pale tentative rank (or empty) to gold. */
export const rankMotion = {
  durationMs: 350,
  dampingRatio: 0.9,
  haptic: 'selection',
} as const satisfies {
  durationMs: number
  dampingRatio: number
  haptic: HapticKind
}

/** Delay before the achievement stamp replaces the date stamp in the strip. */
export const achievementBeatMs = 900

/** With Reduce Motion on, presses become a fade of this length. */
export const reducedMotionFadeMs = 200

/**
 * Quiet motion: small movements outside the three moments above. They never vibrate, stay
 * short and ease out, and turn into a plain fade (or nothing) with Reduce Motion.
 */
export const quietMotion = {
  /** Scale while a card or a print is held down. */
  pressScale: 0.97,
  /** Things that appear (cards, rows, sheets): rise this far while fading in. */
  enterRise: 8,
  enterMs: 260,
  /** Delay between items that appear together (prints in a row, stamps on a page). */
  staggerMs: 45,
  /** Caps the stagger so long lists do not wait. */
  staggerMax: 8,
  /** A selection pill sliding to the chosen tab or view. */
  slideMs: 240,
  /** A feeling stamp being pressed: it sinks a little, then the ink fills it. */
  stampSink: 0.92,
  stampInkMs: 180,
  /** The camera button's long press fills a ring before keeping without a photo. */
  longPressMs: 380,
  /** A card leaving after it was answered. */
  exitMs: 220,
} as const
