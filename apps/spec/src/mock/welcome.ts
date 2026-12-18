import type { copy } from '@honome/copy'

/** One print of the sample day on ようこそ. */
export interface SamplePrint {
  readonly key: keyof typeof copy.welcome.sample
  /** The photo on Unsplash, cut square from its middle. */
  readonly unsplash: string
  /** The clock time under the print. */
  readonly hour: number
  readonly minute: number
}

/**
 * The sample day on ようこそ, morning to night (onboarding.md "ようこそ"): a cup of coffee, a
 * bowl of ramen and a glass of wine, so food, drinks and drinks with alcohol stand side by
 * side. The words are in @honome/copy (welcome.sample); the iOS app bundles the same photos.
 */
export const sampleDay: readonly SamplePrint[] = [
  {
    key: 'morning',
    unsplash: '1442512595331-e89e73853f31',
    hour: 9,
    minute: 10,
  },
  { key: 'noon', unsplash: '1614563637806-1d0e645e0940', hour: 12, minute: 40 },
  {
    key: 'night',
    unsplash: '1610458034932-dc165f29499e',
    hour: 19,
    minute: 30,
  },
]

/**
 * A clock time as the OS writes it in Japanese (9:10, 19:30).
 * @param hour - Hour, 0 to 23.
 * @param minute - Minute.
 * @returns The time.
 */
export function clockTime(hour: number, minute: number): string {
  return `${hour}:${String(minute).padStart(2, '0')}`
}
