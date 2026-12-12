/**
 * View models: what each screen receives. Screens only draw these; the mock store (and later
 * the real data layer) builds them.
 */
import type { StampShape } from '@hinami/design'
import type { Crop, Feeling, Photo, Rank } from '@hinami/domain'
import type { AlbumEntranceVM } from './days/types'

/** A square thumbnail: a photo (or its part), or a slip with the name. */
export interface ThumbVM {
  readonly itemId: string
  readonly photo?: Photo
  readonly crop?: Crop
  readonly name?: string
  readonly kindName?: string
  /** The kind's top kind (Kind.group): its mark stands on the slip. */
  readonly kindGroup?: string
}

/**
 * Where 食事の詳細 opens when a print of a meal's row is pressed: at that item, or at the meal's
 * own photos (a menu, the shop) under its items.
 */
export type MealFocus =
  | { readonly itemId: string }
  | { readonly mealPhotoId: string }

/** One meal in a day. */
export interface MealRowVM {
  readonly id: string
  /** Shop name, 家, or the area. */
  readonly title: string
  readonly placeType: 'shop' | 'home' | 'chosenArea' | 'area'
  readonly area?: string
  readonly time: string
  /** Every item, in the order they were kept (the row scrolls sideways past the third). */
  readonly thumbs: readonly ThumbVM[]
  /** The meal's own photos (a menu, the shop), after the items as in 食事の詳細. */
  readonly mealPhotos: readonly Photo[]
  /** Names under the photos, when known. */
  readonly names: readonly (string | undefined)[]
}

/** One day on 日々. */
export interface DayVM {
  readonly id: string
  readonly heading: string
  readonly note: string
  /** Read as one: 今日、11月29日 日曜日. */
  readonly a11yLabel: string
  readonly meals: readonly MealRowVM[]
}

/** The single card at the top of 日々. */
export type TopCardVM =
  | {
      readonly type: 'feeling'
      readonly id: string
      readonly itemId: string
      /** The item's name (or its kind's), for the menu's title and the line left when put away. */
      readonly name: string
      readonly question: string
      readonly note: string
      /** Under the question, only before the first answer: who sees the answers. */
      readonly aside?: string
      readonly thumb: ThumbVM
      /** Put away for good (好みに入れない): one line with 取り消す until 日々 is next opened. */
      readonly putAway?: boolean
    }
  | {
      readonly type: 'notice'
      readonly id: string
      readonly title: string
      readonly body: string
    }
  | {
      readonly type: 'lateAchievements'
      readonly id: string
      readonly count: number
      /** Why they came now (HINAMI added しるし, or records kept without a signal). */
      readonly note: string
      /** The stamp pressed last. */
      readonly stamp: StampVM
    }
  | {
      readonly type: 'best'
      readonly id: string
      readonly kindId: string
      readonly kindName: string
      readonly itemName: string
      readonly place: string
      readonly thumb: ThumbVM
    }
  | {
      readonly type: 'album'
      readonly id: string
      /** The same entrance as on カレンダー (2026 秋のアルバム, 9月から11月を作成しました, its prints). */
      readonly album: AlbumEntranceVM
    }
  | {
      readonly type: 'yearly'
      readonly id: string
      /** The item's name (or its kind's), for the menu's title and the line left when put away. */
      readonly name: string
      readonly title: string
      readonly note: string
      readonly thumb: ThumbVM
      /** Put away for good (もう出さない): one line with 取り消す until 日々 is next opened. */
      readonly putAway?: boolean
    }
  | { readonly type: 'hint'; readonly id: string }

/** 日々 (the 日 view). */
export interface DaysVM {
  readonly card?: TopCardVM
  readonly days: readonly DayVM[]
  /** The day of the very first record, for the colophon at the end (2025年11月30日). */
  readonly since?: string
  /** No records: today's date, and (before the very first record only) the sample day. */
  readonly empty?: {
    /** 11月29日 日曜日. */
    readonly todayNote: string
    /** Not shown again once a record has been kept, even if every record is later deleted. */
    readonly sample?: readonly MealRowVM[]
    /** What VoiceOver reads for the sample, after 見本. */
    readonly sampleLabel: string
  }
}

/** A stamp to draw (unlocked or not). */
export interface StampVM {
  readonly id: string
  readonly shape: StampShape
  /** What was counted (パン, 同じ店, 京都府). */
  readonly subject: string
  /** Stamp date (26.11.29) when unlocked. */
  readonly date?: string
  readonly bottom: string
  readonly tilt: number
  readonly progress?: number
  readonly progressText?: string
  readonly secret?: boolean
}

/** What the strip above the tab bar shows. */
export type StripVM =
  | {
      readonly type: 'idle'
      /** いまの食事 when the next photo joins this meal, otherwise 前の食事. */
      readonly label: 'いまの食事' | '前の食事'
      readonly title: string
      readonly when: string
      readonly thumbs: readonly ThumbVM[]
    }
  | {
      readonly type: 'kept'
      readonly title: string
      readonly stampDate: string
      /** Shorter from the second record of the same meal. */
      readonly short: boolean
      readonly thumbs: readonly ThumbVM[]
      /** Records kept at once (from the photo library). */
      readonly count?: number
    }
  | { readonly type: 'unlock'; readonly stamp: StampVM; readonly title: string }
  | { readonly type: 'firstKind'; readonly kindName: string }
  | { readonly type: 'empty' }

/** A kind page on 好み. */
export interface KindTileVM {
  readonly kindId: string
  readonly name: string
  readonly cover: ThumbVM
  readonly bestName?: string
  readonly count: number
}

/** 好み. */
export interface TasteVM {
  readonly achievements: {
    readonly stamps: readonly StampVM[]
    readonly latestTitle: string
    readonly note: string
  }
  readonly kinds: readonly KindTileVM[]
  /** Kinds with a single record (no page yet). */
  readonly others: number
  /** Kinds with a single record, shown small under the list (まだ1品の種類). */
  readonly singles: readonly {
    readonly kindId: string
    readonly name: string
    readonly thumb: ThumbVM
  }[]
  /** The shelf's heading, which follows the chosen order (「好き」の多い種類 by default). */
  readonly shelfTitle?: string
  /** Before the very first record: sample kinds drawn faint where the list will be. */
  readonly sample?: {
    readonly shelf: readonly KindTileVM[]
    /** What VoiceOver reads for the sample, after 見本. */
    readonly label: string
  }
}

/** A ranked entry. */
export interface RankEntryVM {
  readonly itemId: string
  readonly rank: Rank
  readonly name: string
  readonly place: string
  readonly date: string
  readonly thumb: ThumbVM
  /** How many times the same name at the same place was kept (folded into this line). */
  readonly times?: number
}

/** One tier of the ranking (a feeling, or まだ). */
export interface RankTierVM {
  readonly feeling?: Feeling
  readonly label: string
  readonly entries: readonly RankEntryVM[]
}

/** One line of すべての記録 (same names folded together). */
export interface RecordLineVM {
  readonly key: string
  readonly name: string
  readonly count: number
  readonly note: string
  readonly feeling?: Feeling
  readonly thumb: ThumbVM
  readonly itemId: string
}

/** A kind page. */
export interface KindPageVM {
  readonly kindId: string
  readonly name: string
  /** The kind's top kind (Kind.group): its mark stands on a cover without a photo. */
  readonly group?: string
  readonly count: number
  readonly cover?: {
    readonly itemId: string
    readonly photo?: Photo
    /** The item's part of a shared photo. */
    readonly crop?: Crop
    readonly name: string
    readonly place: string
    readonly since: string
    /** いまのいちばん (the top of 大好き), or 最近の一品 while nothing is 大好き yet. */
    readonly label: 'いまのいちばん' | '最近の一品'
  }
  readonly subKinds: readonly string[]
  readonly pending: readonly {
    readonly itemId: string
    readonly name: string
    readonly note: string
    readonly thumb: ThumbVM
  }[]
  /** 次に試す: a near direction and a different one. */
  readonly next: readonly {
    readonly tag: string
    readonly title: string
    readonly reason: string
  }[]
  readonly ranking: readonly RankTierVM[]
  /** Pressed stamps, with their stage in words for VoiceOver (10回目), as the stamp's own is short. */
  readonly stamps: readonly (StampVM & {
    readonly title: string
    readonly words: string
  })[]
  readonly records: readonly RecordLineVM[]
}

/** The meal detail. */
export interface MealVM {
  readonly id: string
  readonly when: string
  readonly title: string
  readonly placeType: MealRowVM['placeType']
  readonly area?: string
  readonly items: readonly {
    readonly id: string
    readonly photo?: Photo
    readonly crop?: Crop
    readonly name?: string
    readonly kindName?: string
    /** The kind's top kind (Kind.group): its mark stands on the slip. */
    readonly kindGroup?: string
    readonly feeling?: Feeling
    readonly memo?: string
    /** 前にも: the newest earlier record of the same item, as one line. */
    readonly previous?: { readonly itemId: string; readonly text: string }
  }[]
  readonly mealPhotos: readonly Photo[]
  readonly memo?: string
}

/** One achievement in the list. */
export interface AchievementEntryVM {
  readonly id: string
  readonly stamp: StampVM
  readonly title: string
  readonly condition: string
  /** "1/2回", shown in words beside the ring. */
  readonly progressLabel?: string
  readonly stages: number
}

/** The achievements list. */
export interface AchievementsVM {
  readonly groups: readonly {
    readonly title: string
    readonly entries: readonly AchievementEntryVM[]
  }[]
  readonly secretsLeft: number
}

/** Search results. */
export interface SearchVM {
  readonly query: string
  readonly kindPages: readonly KindTileVM[]
  readonly items: readonly {
    readonly itemId: string
    readonly name: string
    readonly note: string
    readonly thumb: ThumbVM
  }[]
  readonly meals: readonly {
    readonly mealId: string
    readonly title: string
    readonly note: string
    readonly thumb: ThumbVM
  }[]
  readonly recent: readonly string[]
}

/** A friend's meal in the feed. */
export interface FriendMealVM {
  readonly id: string
  readonly friendName: string
  readonly when: string
  readonly photos: readonly Photo[]
  readonly itemNames: readonly string[]
  readonly reactions: number
  readonly unseen: boolean
}

/** 友だち. */
export interface FriendsVM {
  readonly unseen: number
  readonly feed: readonly FriendMealVM[]
  readonly friendsCount: number
}

/** いまの食事のシート (opened from the strip). */
export interface MealSheetVM {
  readonly mealId: string
  readonly label: string
  readonly title: string
  readonly count: number
  readonly thumbs: readonly ThumbVM[]
  /** 種類 line: what was filled in automatically. */
  readonly kindLine?: { readonly title: string; readonly note: string }
  readonly previous?: {
    readonly itemId: string
    readonly title: string
    readonly note: string
  }
  readonly achievements: readonly {
    readonly stamp: StampVM
    readonly title: string
    readonly condition: string
  }[]
  /** 取り消す is offered only while this meal is the current meal. */
  readonly canUndo: boolean
  /**
   * This meal is いまの食事: 品を足す opens the camera. Otherwise it is 前の食事, and 品を足す
   * offers 写真を選択 and 写真なしで記録, which add to this meal at its time and place.
   */
  readonly current: boolean
}

/** これまでの記録: the earlier records of one name, opened from 前にも. */
export interface PreviousSheetVM {
  /** The name kept again. */
  readonly title: string
  /** 前に記録した3回 (the order shows itself: newest first). */
  readonly note: string
  /** Newest first: the first is the 前回 of the sentence. */
  readonly records: readonly PreviousRecordVM[]
}

/** One earlier record of the name: when, where, the feeling and the memo of that time. */
export interface PreviousRecordVM {
  readonly itemId: string
  /** 昨日, 10月20日, 2025年11月30日 */
  readonly heading: string
  /** 12:40 · 麺屋 ひかり */
  readonly note: string
  readonly feeling?: Feeling
  readonly memo?: string
  readonly thumb: ThumbVM
  readonly a11yLabel: string
}
