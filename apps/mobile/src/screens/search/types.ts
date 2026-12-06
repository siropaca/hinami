/**
 * View models of 検索 and ラベルで探す. Screens only draw these; src/mock/search.ts builds them.
 */
import type { Photo } from '@hinami/domain'
import type { ThumbVM } from '../types'

/** The part of a text that matched what was typed (UTF-16 offsets, end exclusive). */
export interface HitRange {
  readonly start: number
  readonly end: number
}

/** A text and the part of it that matched. */
export interface HitTextVM {
  readonly text: string
  readonly hit?: HitRange
}

/** A kind to jump to before typing (よく残す種類). Tapping it searches the kind's name. */
export interface KindChipVM {
  readonly kindId: string
  readonly name: string
  readonly count: number
  readonly cover: ThumbVM
}

/** 検索 before anything is typed. */
export interface SearchStartVM {
  readonly type: 'start'
  /** Words searched lately, newest first. */
  readonly recent: readonly string[]
  /** Kinds with a page, most recorded first. */
  readonly kinds: readonly KindChipVM[]
  /** Items kept so far (the index's size; 0 before the first record). */
  readonly records: number
}

/** A kind page at the top of the results (the typed word is a kind or a fine kind). */
export interface KindHitVM {
  readonly kindId: string
  readonly kindName: string
  /** The fine kind the page opens with (深煎り, 醤油), when a fine kind was typed. */
  readonly sub?: string
  readonly cover: ThumbVM
  /** いちばん 而今 純米吟醸 · 2品. */
  readonly note: string
}

/** One line of 名前: items with the same name folded together. */
export interface NameHitVM {
  readonly key: string
  /** The newest item of the name (opened on tap). */
  readonly itemId: string
  readonly name: HitTextVM
  /** Where the newest was had, shown with a pin before the note (酒処 蔵や). */
  readonly place?: string
  /** 昨日 · 大好き, or 3回 · 最後 昨日 · 好き. */
  readonly note: string
  /** The memo, when the typed word was found there. */
  readonly memo?: HitTextVM
  readonly count: number
  readonly thumb: ThumbVM
  /** Kind of the newest item (offered as the next search when it is the only hit). */
  readonly kindName?: string
}

/** One meal under 店と地域. */
export interface MealHitVM {
  readonly mealId: string
  /** The line leads with the date (the place is in the header above). */
  readonly dateLead: boolean
  readonly title: HitTextVM
  /** 11月28日 土曜日 · 12:20 · 荻窪 (the area may be the hit). */
  readonly note: HitTextVM
  /** The meal memo, when the typed word was found there. */
  readonly memo?: HitTextVM
  /** What was eaten: 而今 純米吟醸、十四代 本丸 ほか2品. */
  readonly items: string
  readonly thumbs: readonly ThumbVM[]
  readonly more: number
  /** Read as one: 麺屋 ひかり、11月28日 土曜日 12:20、1品. */
  readonly a11yLabel: string
}

/** A month of meals under 店と地域, with its summary. */
export interface MonthHitVM {
  readonly id: string
  /** 11月, or 2025年11月 in another year. */
  readonly heading: string
  /** 記録3件 · 外食2回 · 2軒. */
  readonly summary: string
  readonly meals: readonly MealHitVM[]
}

/** The place every meal under 店と地域 shares (a shop that was typed). */
export interface PlaceHitVM {
  readonly title: HitTextVM
  /** 荻窪 · 3回 · はじめて 2025年11月30日. */
  readonly note: string
}

/** 検索 with results: kind pages, then names, then shops and areas. */
export interface SearchResultsVM {
  readonly type: 'results'
  readonly query: string
  readonly kinds: readonly KindHitVM[]
  readonly names: readonly NameHitVM[]
  /** Set when every meal is at one place; the meal lines then lead with their dates. */
  readonly place?: PlaceHitVM
  readonly months: readonly MonthHitVM[]
  readonly mealCount: number
  /** Meals of every hit, for この記録を地図で. */
  readonly mapMealIds: readonly string[]
}

/** 検索 when nothing matched. */
export interface SearchNoneVM {
  readonly type: 'none'
  readonly query: string
  /** Kinds to try instead. */
  readonly kinds: readonly KindChipVM[]
}

/** What 検索 shows. */
export type SearchPageVM = SearchStartVM | SearchResultsVM | SearchNoneVM

/** A part of a photo, in 0..1 of its width and height. */
export interface PhotoRect {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

/**
 * Where ラベルで探す is: aiming, the frame found the label, reading the words, or the result
 * (found / none / unreadable).
 */
export type LabelPhase =
  | 'aim'
  | 'locked'
  | 'reading'
  | 'found'
  | 'none'
  | 'unreadable'

/** ラベルで探す. */
export interface LabelSearchVM {
  readonly photo: Photo
  readonly phase: LabelPhase
  /** Where the label is in the photo (the frame closes in on it). */
  readonly label: PhotoRect
  /** Words read from the label, in reading order. */
  readonly words: readonly string[]
  /** The word the records are looked up by. */
  readonly selected?: string
  readonly names: readonly NameHitVM[]
  /** Meals, when the word is a shop (ベーカリー むぎ on a bag). */
  readonly meals: readonly MealHitVM[]
  /** Records found in all. */
  readonly count: number
}
