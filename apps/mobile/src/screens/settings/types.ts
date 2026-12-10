import type { StampVM, ThumbVM } from '../types'

/** 設定 (the gear on 日々). */
export interface SettingsVM {
  /** Unread notices; the お知らせ row carries the mark while this is above 0. */
  readonly unreadNews: number
  /** Value of the 通知 row: 受け取る, オフ (まだ許可を聞いていないときも、iPhone の設定で止めたときも). */
  readonly notifications: string
  readonly keepPhotos: boolean
  readonly homes: number
  readonly notInTaste: number
  readonly notInMemories: number
  readonly sendToAI: boolean
  readonly improve: boolean
  /** Shown once the friends feature is in use (a name has been decided). */
  readonly friends?: {
    readonly name: string
    readonly shareDefault: string
    readonly blocked: number
  }
  /** 'Google' while signed in. */
  readonly account: string
  readonly version: string
}

/** One line of お知らせ. */
export type NewsEntryVM =
  | {
      readonly type: 'notice'
      readonly id: string
      readonly date: string
      readonly title: string
      /** First line of the body, as a preview. */
      readonly preview: string
      readonly unread: boolean
    }
  | {
      readonly type: 'lateAchievements'
      readonly id: string
      readonly date: string
      readonly title: string
      readonly note: string
      readonly stamps: readonly StampVM[]
    }

/** お知らせ (re-read the notices that were shown once on 日々). */
export interface NewsVM {
  readonly entries: readonly NewsEntryVM[]
}

/** One notice, opened. */
export interface NoticeVM {
  readonly id: string
  readonly date: string
  readonly title: string
  readonly body: string
}

/** What HINAMI may notify about. */
export type NotifyKind = 'friendAdded' | 'reactions' | 'friendMeals' | 'news'

/** One kind of notification, with its explanation. */
export interface NotifyKindVM {
  readonly kind: NotifyKind
  readonly title: string
  readonly note: string
  readonly on: boolean
}

/** 通知 in settings. */
export interface NotificationsVM {
  /** notAsked: chose あとで in the tutorial. denied: turned off in the iPhone settings. */
  readonly permission: 'notAsked' | 'granted' | 'denied'
  readonly kinds: readonly NotifyKindVM[]
}

/** The small picture at the left of a line in a settings list. */
export type ListVisualVM =
  | { readonly type: 'thumb'; readonly thumb: ThumbVM }
  | { readonly type: 'map'; readonly seed: number }
  | { readonly type: 'period'; readonly month: string }
  | { readonly type: 'shop' }
  | { readonly type: 'person' }

/** One line of a list that is seen and undone in settings (覚えた家, 好みに入れない ...). */
export interface ListEntryVM {
  readonly id: string
  readonly title: string
  readonly note: string
  readonly visual: ListVisualVM
  /** The undo action on the line: 戻す, 消す, 解除. */
  readonly action: string
  /** The action removes something for good (消す): drawn in shu. */
  readonly destructive?: boolean
  /** Read as one: 西荻北のあたり、家として14回. */
  readonly a11yLabel: string
}

/** 覚えた家, 好みに入れない, 思い出に出さない, ブロックした人: one screen each, the same shape. */
export interface SettingsListVM {
  readonly title: string
  readonly lead: string
  readonly groups: readonly {
    readonly title?: string
    readonly entries: readonly ListEntryVM[]
  }[]
  /** Said when the list is empty: what will appear here, and when. */
  readonly empty: string
  /** An add action under the list (期間を足す). */
  readonly add?: string
  /** A note under the list (what undoing does). */
  readonly footnote?: string
}

/** アカウント. */
export interface AccountVM {
  /** Where the account signs in (drawn with that provider's mark and name). */
  readonly provider: 'google'
  readonly email: string
}

/** アカウントを削除: everything that goes, counted, and what stays. */
export interface DeleteAccountVM {
  readonly goes: readonly { readonly label: string; readonly value: string }[]
  readonly stays: readonly { readonly label: string; readonly note: string }[]
}

/** One piece of open source software or a font HINAMI is built with. */
export interface LicenseVM {
  readonly name: string
  /** The name of its license (MIT License, SIL Open Font License 1.1). */
  readonly license: string
}

/** ライセンス: the software and the fonts in the app, each with its license. */
export interface LicensesVM {
  readonly software: readonly LicenseVM[]
  readonly fonts: readonly LicenseVM[]
}

/** お問い合わせ: where the answer goes, and what is sent along with the words. */
export interface ContactVM {
  /** The account's email address, where HINAMI answers. */
  readonly replyTo: string
  /** The app's version, sent along so a problem can be traced. */
  readonly version: string
  /** How many images can be added (a screenshot of the problem, the photo that was misread). */
  readonly imageLimit: number
}
