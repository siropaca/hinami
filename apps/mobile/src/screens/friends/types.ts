import type { Photo } from '@hinami/domain'
import type { ThumbVM } from '../types'
import type { ReactionStamp } from './reactions'

/**
 * View models of 友だち (docs/ux/connect.md). Friends only ever see an item's photo and memo,
 * who and when: never the feeling, the rank, the kind or the place.
 */

/** A friend as drawn in lists: the name beside their mark. */
export interface FriendMarkVM {
  readonly friendId: string
  readonly name: string
}

/** One item of a friend's meal: the photo (or none) and the memo. */
export interface FriendPrintVM {
  readonly key: string
  readonly thumb: ThumbVM
  readonly photo?: Photo
  /** The first line of the memo (the name the friend wrote). */
  readonly name?: string
  /** The rest of the memo. */
  readonly memo?: string
}

/** A friend's shared meal in the feed. */
export interface FriendFeedEntryVM extends FriendMarkVM {
  readonly id: string
  /** 11:40 */
  readonly time: string
  readonly prints: readonly FriendPrintVM[]
  /** Items beyond the three prints shown. */
  readonly more: number
  /** Not opened yet (counts toward the tab badge). */
  readonly unseen: boolean
  readonly a11yLabel: string
}

/** A day in the feed: 今日 · 11月29日 日曜日, then the meals shared that day. */
export interface FriendFeedDayVM {
  readonly id: string
  readonly heading: string
  readonly note: string
  readonly a11yLabel: string
  readonly entries: readonly FriendFeedEntryVM[]
}

/** 友だち (the tab). */
export interface FriendsTabVM {
  readonly friendsCount: number
  /** Threads with something unread (stamps or messages). */
  readonly unreadThreads: number
  /** Friends' meals not opened yet. */
  readonly newMeals: number
  readonly days: readonly FriendFeedDayVM[]
  /**
   * Nothing shared yet (friends who have not shared, or no friend yet): how their meals will
   * stand here, drawn faint (the same sample as on 日々 and 好み; not data). Before the first
   * friend, only the design option 見本 draws it (FriendsEmptyOption).
   */
  readonly sample?: {
    readonly entries: readonly FriendFeedEntryVM[]
    /** What VoiceOver reads after 見本. */
    readonly label: string
  }
}

/**
 * The friends seal (割印, a design option to compare): a round vermilion seal, today's date in its
 * top field, 友だち in its band and ひなみ below, pressed half on each person's page. Before the
 * first friend, the half on this side waits at the edge of the page; the QR screens join the two
 * halves when a friendship is made.
 */
export interface FriendSealVM {
  /** The date pressed in its top field, in stamp form (26.11.29). */
  readonly date: string
}

/**
 * Design options for 友だち before the first friend (to compare in the gallery; not given, the
 * page stays as it is). Both drop the two marks and the ruled promises for one paragraph that
 * says what comes back (stamps and messages), what is kept from friends and how to connect; with
 * large text the buttons come before the paragraph, so they are on the first screen.
 * - sample (a. 見本): under the buttons, a friend's meals drawn faint, as before anything is shared.
 * - seal (b. 友だちの印): at the top, the friends seal as the frame it will be pressed in (捺印欄),
 *   without shu or a date: both are printed when a friendship is made, the two halves joining.
 */
export type FriendsEmptyOption =
  | { readonly type: 'sample' }
  | { readonly type: 'seal' }

/** 友だちの食事. */
export interface FriendMealVM extends FriendMarkVM {
  readonly id: string
  /** 今日 · 11月29日 日曜日 · 11:40 */
  readonly when: string
  readonly prints: readonly FriendPrintVM[]
  /** Something was sent from this meal (a stamp or a message): やりとりを見る appears. */
  readonly sent: boolean
}

/** The meal a message or stamp answers, shown with its prints above it in the thread. */
export interface MealRefVM {
  readonly type: 'friendMeal' | 'myMeal'
  readonly id: string
  /** 千夏 さんの 11/26 の食事 / あなたの 11/28 の食事 */
  readonly label: string
  readonly thumbs: readonly ThumbVM[]
}

/** One message (or stamp) in a thread. */
export interface ThreadMessageVM {
  readonly type: 'message'
  readonly key: string
  readonly id: string
  readonly from: 'me' | 'friend'
  readonly time: string
  readonly text?: string
  readonly stamp?: ReactionStamp
  /** Shown only when it differs from the message before. */
  readonly ref?: MealRefVM
  /** Reported by the user: hidden, with a quiet line in its place. */
  readonly reported: boolean
  readonly a11yLabel: string
}

/** A day line in a thread. */
export interface ThreadDayVM {
  readonly type: 'day'
  readonly key: string
  readonly label: string
}

/** Anything in a thread, in order. */
export type ThreadEntryVM = ThreadMessageVM | ThreadDayVM

/** スレッド: the exchange with one friend. */
export interface ThreadVM extends FriendMarkVM {
  /** 10月12日から友だち */
  readonly since: string
  readonly entries: readonly ThreadEntryVM[]
}

/** One row of メッセージ (the thread list). */
export interface ThreadRowVM extends FriendMarkVM {
  readonly preview: string
  readonly time: string
  readonly unread: boolean
  readonly a11yLabel: string
}

/** メッセージ (one thread per friend). */
export interface ThreadsVM {
  readonly rows: readonly ThreadRowVM[]
}

/** A friend in 友だちの一覧. */
export interface FriendRowVM extends FriendMarkVM {
  /** 10月12日から */
  readonly since: string
}

/** 友だちの一覧. */
export interface FriendListVM {
  readonly friends: readonly FriendRowVM[]
  readonly blockedCount: number
}

/** What is being reported. */
export type ReportTarget =
  | { readonly type: 'meal'; readonly id: string }
  | { readonly type: 'message'; readonly id: string }

/** 通報 (the sheet). */
export interface ReportVM extends FriendMarkVM {
  readonly target: ReportTarget
  /** What the report is about, shown at the top. */
  readonly subject?: {
    readonly label: string
    readonly thumbs?: readonly ThumbVM[]
    readonly text?: string
  }
}

/** The … of one of the friend's messages in the thread: コピー, then 通報する. */
export interface MessageSheetVM {
  readonly report: ReportVM
  /** The words of the message, to copy (a stamp has none). */
  readonly text?: string
}

/** 友だちをやめる・ブロック (the sheet). */
export interface UnfriendVM extends FriendMarkVM {
  readonly since: string
}

/** How the meals kept from now on are shared by default. */
export type ShareChoice = 'friends' | 'self'

/**
 * The one question right after becoming friends: show the meals kept from now on to the new
 * friend? Asked once (while the default is still 自分だけ), and never pre-selected.
 */
export interface ShareAskVM {
  /** Undefined until answered. */
  readonly answer?: ShareChoice
}

/** QR コードを見せる. */
export interface QrShowVM {
  readonly myName: string
  /** Changes every time the code is shown or renewed. */
  readonly seed: string
  readonly remainingSec: number
  readonly totalSec: number
  /** Someone read the code and pressed 友だちになる. */
  readonly connected?: FriendMarkVM
  /** The question asked after becoming friends, when it is asked. */
  readonly shareAsk?: ShareAskVM
}

/** The steps of QR コードを読み取る. */
export type QrScanPhase = 'scanning' | 'found' | 'done' | 'already' | 'expired'

/** QR コードを読み取る. */
export interface QrScanVM {
  readonly phase: QrScanPhase
  /** The person whose code was read. */
  readonly found?: FriendMarkVM
  /** The pattern drawn on the friend's phone in the viewfinder (stand-in). */
  readonly seed: string
  /** This is the first friend: say how sharing works. */
  readonly firstFriend: boolean
  /** The question asked after becoming friends, when it is asked. */
  readonly shareAsk?: ShareAskVM
}

/** A stamp or message a friend sent to one of the user's own meals (for 食事の詳細's 見返し). */
export interface MealReactionVM extends FriendMarkVM {
  readonly id: string
  readonly stamp?: ReactionStamp
  readonly text?: string
  /** 昨日 20:40 */
  readonly when: string
}
