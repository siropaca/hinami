/**
 * View models of the screens behind 好み: しるしの一覧 and its sheets, 比べる, 気持ちがまだの品,
 * and the shelf order (並べ替え, 自分で並べる).
 */
import type { Feeling, Rank } from '@hinami/domain'
import type { UnearnedLook } from '../../components/Stamp'
import type { StampVM, ThumbVM } from '../types'

/** What tapping an achievement opens. */
export type AchievementOpens = 'tiers' | 'prefectures' | 'none'

/** How an achievement stands. Every state is drawn in the same frame (同じ形で見せる). */
export type AchievementTileState = 'pressed' | 'progress' | 'yet' | 'secret'

/**
 * Design options for the stamps not earned yet (to compare in the gallery; not given, the list
 * stays as it is). Both keep shu for what has happened.
 * - emboss (a. 空押し): a stamp not earned is pressed into the paper without ink, lit from the top
 *   left; its date row stays empty until it is earned. The red ring of progress draws over it.
 * - frame (b. 捺印欄): the place it will be pressed, as on a form: the outer line and the band in
 *   thin solid rule, upright, with the band word and an empty date row.
 * Both: a stamp with no count yet has no note under its name (no 0/5種類, no まだ), and the
 * secrets not earned are not drawn (one line at the end of シークレット says how many there are).
 */
export type UnearnedStyle = UnearnedLook

/** One achievement on しるしの一覧. */
export interface AchievementTileVM {
  readonly id: string
  readonly stamp: StampVM
  /** The newest pressed stage's name, the next stage's name, or シークレット. */
  readonly title: string
  /**
   * Under the name: "5回 · 11/25" when pressed, "7/10回" in progress, the milestone in words
   * for breadth achievements ("5銘柄で押されます"), empty for secrets.
   */
  readonly note: string
  readonly state: AchievementTileState
  readonly opens: AchievementOpens
  /** Read as one: name, state, count, date. */
  readonly a11yLabel: string
}

/** One group of しるしの一覧 (味わう / めぐる / シークレット). */
export interface AchievementGroupVM {
  readonly key: 'eat' | 'roam' | 'secret'
  readonly title: string
  /** シークレット: "あと2個". */
  readonly note?: string
  readonly tiles: readonly AchievementTileVM[]
  /**
   * シークレット in the design options (UnearnedStyle): the line at the end of the group on the
   * secrets not drawn (このほかに、獲得するまで見えないしるしが2つあります。).
   */
  readonly hidden?: string
}

/** しるしの一覧. */
export interface AchievementListVM {
  /** One sentence under the title: what the page is, or what will appear and when. */
  readonly lead: string
  readonly groups: readonly AchievementGroupVM[]
}

/** One stage frame in 段ごとの枠. */
export interface TierStageVM {
  readonly n: number
  readonly stamp: StampVM
  readonly title: string
  readonly condition: string
  /**
   * "11月19日" when pressed, "いま7回" for the next stage, undefined for later stages and for
   * breadth achievements (no count is shown for drinks).
   */
  readonly status?: string
  readonly state: 'pressed' | 'next' | 'later'
}

/** 段ごとの枠: one achievement's stages, from the lowest. */
export interface TierSheetVM {
  readonly id: string
  /** What is counted (ラーメン, 同じ店 ...). */
  readonly family: string
  /** The newest pressed stage's name, or the next stage's name. */
  readonly title: string
  /** How it is counted, in a friendly sentence. */
  readonly how?: string
  readonly stages: readonly TierStageVM[]
}

/** One prefecture in the 47 frames. */
export interface PrefectureFrameVM {
  readonly name: string
  /** Pressed when a record was kept there. */
  readonly stamp: StampVM
  readonly pressed: boolean
  /** "11/22" under a pressed frame. */
  readonly date?: string
  readonly a11yLabel: string
}

/** 都道府県の 47 の枠, from the north. */
export interface PrefectureSheetVM {
  readonly title: string
  readonly note: string
  readonly visited: number
  readonly regions: readonly {
    readonly name: string
    readonly frames: readonly PrefectureFrameVM[]
  }[]
}

/** One side of the two-choice comparison. */
export interface CompareSideVM {
  readonly itemId: string
  readonly name: string
  readonly place: string
  readonly date: string
  readonly thumb: ThumbVM
}

/** One line of the tier shown after a place is decided. */
export interface SettledRowVM {
  readonly itemId: string
  readonly rank: Rank
  readonly name: string
  readonly note: string
  readonly thumb: ThumbVM
  readonly isNew: boolean
}

/** 比べる: a question, a place just decided, or nothing (left) to compare. */
export type CompareVM =
  | {
      readonly type: 'question'
      /** Changes with every pair, so the next pair can slide in. */
      readonly key: string
      readonly kindName: string
      readonly tierLabel: string
      /** The item being placed: it stays still while the opponents change. */
      readonly subject: CompareSideVM
      readonly opponent: CompareSideVM
      /** A pale hint of how many questions are about left for this item (あと2問ほど). */
      readonly hint: string
      /** A short note on what just happened (an item left as it was). */
      readonly notice?: string
    }
  | {
      readonly type: 'settled'
      readonly key: string
      readonly kindName: string
      readonly tierLabel: string
      readonly name: string
      /** The rank before the last answer: pale (tentative) or an empty slot. */
      readonly from: Rank
      readonly to: Rank
      readonly rows: readonly SettledRowVM[]
      readonly hasNext: boolean
    }
  | {
      readonly type: 'empty'
      readonly kindName: string
      /** nothing: there was nothing to compare. done: everything was compared in this sitting. */
      readonly reason: 'nothing' | 'done'
    }

/** 気持ちがまだの品, one item after another (no counts shown). */
export type PendingVM =
  | {
      readonly type: 'question'
      readonly key: string
      readonly kindName: string
      readonly itemId: string
      readonly question: string
      /** 店 · 日付. */
      readonly note: string
      readonly thumb: ThumbVM
      /** The stamp just pressed, shown for a moment before the next item. */
      readonly chosen?: Feeling
    }
  | {
      readonly type: 'done'
      readonly kindName: string
      readonly answered: readonly {
        readonly itemId: string
        readonly name: string
        readonly note: string
        readonly thumb: ThumbVM
        readonly feeling: Feeling
      }[]
      /** Some items were left for later. */
      readonly skipped: boolean
      /** The kind now has items to compare (offer 続けて比べる). */
      readonly canCompare: boolean
    }

/** How the shelf of 好み is ordered. */
export type TasteSort = 'liked' | 'records' | 'recent' | 'manual'

/** 並べ替え (a small sheet on 好み). */
export interface SortSheetVM {
  readonly value: TasteSort
  readonly options: readonly {
    readonly key: TasteSort
    readonly label: string
    readonly note: string
  }[]
}

/** One page in 自分で並べる. */
export interface ArrangeRowVM {
  readonly kindId: string
  readonly name: string
  readonly note: string
  readonly thumb: ThumbVM
}
