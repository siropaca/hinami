/**
 * View models of はじめて開いたとき (docs/ux/onboarding.md). Screens only draw these.
 */
import type { Photo } from '@hinami/domain'
import type { NotifyKind } from '../settings/types'

/** One print on the sample page of ようこそ. */
export interface WelcomePrintVM {
  readonly photo: Photo
  /** Clock time under the print (朝 9:10, 昼 12:40, 夜 19:30). */
  readonly time: string
  /** The item's name, written lightly under the time (ブレンド). */
  readonly name: string
  /** Where it was had (喫茶 ゆげ). */
  readonly place: string
  /** Read aloud instead of the photo: 朝 9:10、ブレンド、喫茶 ゆげ. */
  readonly a11yLabel: string
}

/** ようこそ: one screen, what HINAMI does in three lines, and 「Google で続ける」. */
export interface WelcomeVM {
  /** The sample page of the album (a heading and three prints, morning to night). */
  readonly page: {
    readonly heading: string
    readonly note: string
    readonly prints: readonly WelcomePrintVM[]
  }
  /** What HINAMI does, in three lines. */
  readonly lines: readonly string[]
}

/** One kind of notification on 通知のお願い. */
export interface NotifLineVM {
  readonly kind: NotifyKind
  readonly title: string
  readonly note: string
}

/** 通知のお願い: what is notified, before the OS asks. */
export interface NotifVM {
  /** The sample notification drawn as it would arrive. */
  readonly sample: {
    readonly title: string
    readonly body: string
  }
  readonly lines: readonly NotifLineVM[]
  /**
   * The separate consent to notices with promotions (App Store 4.5.4). Shown only if HINAMI's
   * notices come to include promotions; undefined hides it.
   */
  readonly promo?: boolean
}

/** Answers on the consent screen. Both start unanswered (nothing is chosen in advance). */
export interface ConsentAnswers {
  readonly sendToAI?: boolean
  readonly improve?: boolean
}
