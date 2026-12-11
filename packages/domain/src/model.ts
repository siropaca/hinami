/**
 * The record model shared by the app and the mock. Mirrors docs/data.md and docs/ux/recording.md:
 * a meal holds photos; an item points at a photo (and the part of it) or has no photo.
 */

/** How the item was liked. Words, not scores (docs/ux/compare.md). */
export type Feeling = 'love' | 'like' | 'okay' | 'notForMe'

/** Feelings from the most liked, in the order rankings are tiered. */
export const feelingOrder: readonly Feeling[] = [
  'love',
  'like',
  'okay',
  'notForMe',
]

/** The words shown on feeling stamps and ranking headings. */
export const feelingLabel: Readonly<Record<Feeling, string>> = {
  love: '大好き',
  like: '好き',
  okay: 'ふつう',
  notForMe: '合わなかった',
}

/** A kind (the middle of the three levels in docs/ux/kinds.md). */
export interface Kind {
  readonly id: string
  readonly name: string
  /** The top level (麺, 酒 ...): never named on screen; its mark stands on photo-less slips. */
  readonly group: string
  /** Fine kinds the page can be filtered by (浅煎り, 深煎り ...). */
  readonly subKinds: readonly string[]
  /** Kinds in "その他" get no page, no ranking and no achievements. */
  readonly isOther?: boolean
  /** Alcohol: achievements count distinct names (銘柄), never how many times (App Store 1.4.3). */
  readonly alcohol?: boolean
}

/** A photo as it was taken. */
export interface Photo {
  readonly id: string
  readonly uri: string
  readonly width: number
  readonly height: number
}

/** The part of a shared photo that shows one item, in 0..1 of the photo. */
export interface Crop {
  readonly x: number
  readonly y: number
  readonly size: number
}

/** One thing that was eaten or drunk. */
export interface Item {
  readonly id: string
  readonly mealId: string
  readonly kindId?: string
  readonly subKind?: string
  readonly name?: string
  readonly photoId?: string
  readonly crop?: Crop
  readonly memo?: string
  readonly feeling?: Feeling
  /** When the feeling was answered (ISO time). */
  readonly feelingAt?: string
}

/** Where a meal happened. */
export type Place =
  | {
      readonly type: 'shop'
      readonly shopId: string
      readonly name: string
      readonly area: string
    }
  | { readonly type: 'home' }
  /** The person chose the area itself: no shop (an office, a friend's home, a park). */
  | { readonly type: 'chosenArea'; readonly area: string }
  /** The shop could not be decided; only the area is known (not chosen yet). */
  | { readonly type: 'area'; readonly area: string }

/** A meal: one sitting at one place. */
export interface Meal {
  readonly id: string
  /** ISO time of the first record. */
  readonly at: string
  readonly place: Place
  readonly itemIds: readonly string[]
  /** Photos that are not items (menu, outside, receipt). */
  readonly mealPhotoIds: readonly string[]
  readonly memo?: string
  readonly lat?: number
  readonly lng?: number
}

/** Where an achievement sits in the list: 食べる, めぐる, シークレット. */
export type AchievementGroup = 'eat' | 'roam' | 'secret'

/** One stage of an achievement (2, 3, 5, 10 ... times). Single achievements have one stage. */
export interface AchievementStage {
  /** The count the stage needs. */
  readonly n: number
  /** The name of the stage (名前で笑わせる). */
  readonly title: string
  /**
   * What a stage says instead of its count, for an achievement of one stage (はじめて, 朝の一皿,
   * シメ, 大晦日). Words that repeat neither the band nor the date. Undefined for a counted stage,
   * whose words are made from its count (stageWords).
   */
  readonly word?: string
  /** A shorter form of word in the stamp, when word repeats the band (一皿 under 朝). */
  readonly stampWord?: string
  readonly unlockedAt?: string
}

/** One achievement and how far it has come. */
export interface Achievement {
  readonly id: string
  readonly group: AchievementGroup
  /** Circle = kinds, square = shops, oval = places and scenes. */
  readonly shape: 'circle' | 'square' | 'oval'
  /** What was counted, in the stamp's middle band (種類の名前、同じ店、都道府県). */
  readonly subject: string
  /** How a count is counted (回, 軒, 銘柄, 種類, 都道府県). Undefined is 回. */
  readonly unit?: string
  /**
   * Counts how many different things the band names (種類, 店, 都道府県), rather than how many
   * times the thing the band names came (コーヒー, 同じ店) or how many of its names (日本酒). The
   * stamp then shows the bare number: the band already says what it is.
   */
  readonly collects?: boolean
  /** The condition with {n} for the stage count, in friendly words (条件は淡々と). */
  readonly condition: string
  readonly stages: readonly AchievementStage[]
  /** Current count. */
  readonly count: number
  /** Last time the count moved (ISO). */
  readonly progressAt?: string
  readonly kindId?: string
  /** Shop that reached the stage, for 同じ店 (shown under the stamp, never inside it). */
  readonly shopName?: string
  /** Secret achievements show "?" until unlocked. */
  readonly secret?: boolean
  /**
   * Counts distinct names (銘柄), not times, and shows no progress ring or fraction. Used for
   * alcohol so nothing reads as "one more glass".
   */
  readonly breadth?: boolean
}

/**
 * The newest unlocked stage of an achievement.
 * @param a - The achievement.
 * @returns The stage, or undefined when nothing is unlocked.
 */
export function latestStage(a: Achievement): AchievementStage | undefined {
  return [...a.stages].reverse().find((s) => s.unlockedAt !== undefined)
}

/**
 * The next stage to reach.
 * @param a - The achievement.
 * @returns The first stage not unlocked, or undefined when all are done.
 */
export function nextStage(a: Achievement): AchievementStage | undefined {
  return a.stages.find((s) => s.unlockedAt === undefined)
}

/**
 * The words of a stage in text: under the stamp, in the lists, and read aloud. A counted stage is
 * the count, how it is counted and 目 (10軒目, 3回目, 2銘柄目, 20種類目): reached on that day, the
 * so-many-th, never so many on that day (no stamp reads as 5 shops in one night, App Store Review
 * Guideline 1.4.3). A stage of one says its word.
 * @param a - The achievement.
 * @param stage - One of its stages.
 * @returns The words.
 */
export function stageWords(a: Achievement, stage: AchievementStage): string {
  return stage.word ?? `${stage.n}${a.unit ?? '回'}目`
}

/**
 * The words of a stage in the stamp's bottom field. A stamp that collects (種類, 店, 都道府県)
 * shows the bare number, since its band says what was counted; another shows the same words as
 * in text (3回目, 2銘柄目), which also tell 銘柄 from 回. A stage of one says its word, in a
 * shorter form when the word repeats the band (朝 / 一皿). The numbers never leave the stamp: text
 * and VoiceOver use stageWords, as one who cannot see the band would not know what a bare 10 is.
 * @param a - The achievement.
 * @param stage - One of its stages.
 * @returns The words.
 */
export function stageStampWords(
  a: Achievement,
  stage: AchievementStage,
): string {
  if (stage.word !== undefined) return stage.stampWord ?? stage.word
  return a.collects ? String(stage.n) : stageWords(a, stage)
}

/** A friend. */
export interface Friend {
  readonly id: string
  readonly name: string
}

/** A friend's shared meal. */
export interface FriendMeal {
  readonly id: string
  readonly friendId: string
  readonly at: string
  readonly placeName: string
  readonly area: string
  readonly photoIds: readonly string[]
  readonly itemNames: readonly string[]
  readonly reactions: number
  readonly seen: boolean
}
