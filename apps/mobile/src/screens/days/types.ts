/**
 * View models of 日々's other views (カレンダー, 地図), the pin sheet and the seasonal albums.
 * Screens only draw these; `mock/days.ts` builds them.
 */
import type { Photo } from '@hinami/domain'
import type { MealRowVM, ThumbVM } from '../types'

/** One day's sheet, opened from a date on カレンダー. */
export interface DaySheetVM {
  /** "2026-11-28". */
  readonly id: string
  /** 今日, 昨日, 11月25日. */
  readonly heading: string
  /** 11月28日 土曜日 (今日・昨日), or the weekday. */
  readonly note: string
  readonly a11yLabel: string
  /** Newest first, as on 日々. */
  readonly meals: readonly MealRowVM[]
  /** The nearest earlier day with records. */
  readonly older?: string
  /** The nearest later day with records. */
  readonly newer?: string
}

/** One date on the calendar. */
export interface CalendarDayVM {
  /** "2026-11-29". */
  readonly id: string
  readonly d: number
  /** The day has records (counts are not shown: HINAMI does not total records). */
  readonly kept: boolean
  /** The day's one print: the last meal's first item photo (or a slip). */
  readonly thumb?: ThumbVM
  readonly today: boolean
  readonly future: boolean
  /** 今日, 昨日, 11月25日 (the 日 view's heading). */
  readonly heading: string
  /** 11月25日 火曜日. */
  readonly note: string
  /** 火曜日. */
  readonly weekday: string
  /** Read as one: 11月25日 火曜日. */
  readonly a11yLabel: string
}

/** The entrance to a season's (or a year's) album, set where the seasons change. */
export interface AlbumEntranceVM {
  /** "2026-summer". */
  readonly id: string
  /** 2026 夏のアルバム. */
  readonly title: string
  /** 6月から8月を作成しました. */
  readonly note: string
  readonly thumbs: readonly ThumbVM[]
  /** The title slip: 2026 (read from the title when left out). */
  readonly year?: string
  /** The title slip's season: 夏 (none for a year's album). */
  readonly season?: string
}

/** One month of the calendar. */
export interface MonthVM {
  /** "2026-11". */
  readonly id: string
  readonly y: number
  readonly m: number
  /** Read as one: 2026年11月. */
  readonly a11yLabel: string
  /** Empty places before the 1st (0 = the month starts on Sunday). */
  readonly lead: number
  readonly days: readonly CalendarDayVM[]
  /** Albums whose season ended just before this month. */
  readonly albums: readonly AlbumEntranceVM[]
  /** Days with records. */
  readonly recordDays: number
}

/** カレンダー: months from the first record to this month. */
export interface CalendarVM {
  /** Oldest first. */
  readonly months: readonly MonthVM[]
  /** No records at all yet. */
  readonly empty: boolean
}

/** A point on the earth. */
export interface GeoPoint {
  readonly lat: number
  readonly lng: number
}

/** What the map shows: a center and how many kilometers fit across the screen. */
export interface MapCamera {
  readonly center: GeoPoint
  readonly kmWide: number
}

/** One place with meals (a shop, home, or the area of a meal whose shop is undecided). */
export interface MapPlaceVM {
  readonly key: string
  readonly title: string
  readonly kind: 'shop' | 'home' | 'area'
  readonly at: GeoPoint
  /** Meals at this place. */
  readonly count: number
  /** The newest meal's print. */
  readonly thumb: ThumbVM
  readonly latestAt: string
  readonly a11yLabel: string
}

/** 地図. */
export interface MapVM {
  readonly places: readonly MapPlaceVM[]
  /** The current location, when it can be used. */
  readonly current?: GeoPoint
  /** Where the map opens: the current location and the pins around it, or every pin. */
  readonly openCamera: MapCamera
  /** Every pin in view. */
  readonly allCamera: MapCamera
}

/** One meal in the pin sheet. */
export interface PinMealVM {
  readonly mealId: string
  /** 今日, 昨日, 11月25日. */
  readonly heading: string
  /** 11月25日 火曜日 (empty when the heading says it all). */
  readonly note: string
  readonly time: string
  /** The place, when the sheet holds more than one. */
  readonly place?: string
  /** Every item, then the meal's own photos, as on 日々. */
  readonly thumbs: readonly ThumbVM[]
  readonly mealPhotos: readonly Photo[]
  readonly a11yLabel: string
}

/** その場所の食事. */
export interface PinSheetVM {
  readonly key: string
  readonly title: string
  /** 西荻窪 · 4回. */
  readonly note: string
  /** Shown for home: it stays on the owner's map. */
  readonly privacy?: string
  /** The place key ここで記録 keeps a record at (one decided place only). */
  readonly recordAt?: string
  readonly meals: readonly PinMealVM[]
}

/** A print in the album: its photo (or slip), name and a short note. */
export interface AlbumPrintVM {
  readonly itemId: string
  readonly thumb: ThumbVM
  readonly photo?: Photo
  readonly name: string
  readonly note: string
  /** Where it was (shop, 家, area). */
  readonly place: string
}

/** Fields every album page has. */
interface AlbumPageBase {
  readonly id: string
  /** The owner's own heading or line, when added. */
  readonly words?: string
  /** Pages the owner may take out (not the cover or the colophon). */
  readonly removable: boolean
}

/** One page of the album. */
export type AlbumPageVM =
  | (AlbumPageBase & {
      readonly type: 'cover'
      /** 2026: the title slip holds only the year and the season. */
      readonly year: string
      /** 秋 (none for a year's album). */
      readonly season?: string
      /** Written on the cloth under the slip: 秋のアルバム. */
      readonly name: string
      /** 9月 · 10月 · 11月. */
      readonly span: string
      readonly hero?: AlbumPrintVM
    })
  | (AlbumPageBase & {
      readonly type: 'prints'
      readonly title: string
      readonly lead: string
      /** grid: squares in columns; rows: a print beside its words; feature: one large print. */
      readonly layout: 'grid' | 'rows' | 'feature'
      readonly prints: readonly AlbumPrintVM[]
    })
  | (AlbumPageBase & {
      readonly type: 'places'
      readonly title: string
      readonly lead: string
      readonly places: readonly {
        readonly name: string
        /** Shops (or areas), each kept whole when the line wraps. */
        readonly parts: readonly string[]
        readonly when: string
        readonly thumb?: ThumbVM
      }[]
      /** Where meals were, for the small map on the page. */
      readonly points: readonly GeoPoint[]
    })
  | (AlbumPageBase & {
      readonly type: 'note'
      readonly title: string
      readonly lines: readonly string[]
      /** 記録から · 夏と秋のコーヒー. */
      readonly basis: string
      readonly evidence: readonly AlbumPrintVM[]
    })
  | (AlbumPageBase & {
      readonly type: 'colophon'
      readonly title: string
      readonly span: string
      /** The day the album was bound (the day after the period). */
      readonly boundOn: string
      readonly lines: readonly string[]
      /** Pages the owner took out (they can be put back). */
      readonly hidden: number
    })

/** A season's (or a year's) album. */
export interface AlbumVM {
  readonly id: string
  /** 2026 秋のアルバム. */
  readonly title: string
  readonly pages: readonly AlbumPageVM[]
}
