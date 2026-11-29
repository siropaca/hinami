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
