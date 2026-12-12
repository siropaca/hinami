/**
 * View models of the record area: the camera, the preview after the shutter, the confirm card,
 * the record form (写真を選択 with any number of photos, 写真なしで記録), the sheets that open from them, and the
 * OS surfaces drawn as stand-ins.
 */
import type { IconName } from '@hinami/design'
import type { Crop, Photo } from '@hinami/domain'
import type { ThumbVM } from '../types'

/** One field of the confirm card (種類, 場所, シェア): what is in it, and where it came from. */
export interface FieldVM {
  readonly value: string
  /** Where the value came from, or what tapping does (自動入力されました, 選択しました). */
  readonly note?: string
  /** Being decided (判定中, 推定中, 西荻窪 · 候補4件): drawn in the secondary ink. */
  readonly pending?: boolean
  /**
   * Nothing in it yet (種類を選ぶ, 店を検索): the value is the field's hint, drawn in the
   * placeholder ink as the hints of the text fields are, so it does not read as a value.
   */
  readonly placeholder?: boolean
}

/** Which meal the next record joins (top of the camera and of the record form). */
export interface JoinVM {
  /** いまの食事, 新しい食事, ロック中, or 撮り直し. */
  readonly label: string
  readonly title?: string
}

/**
 * The page the shots are pasted on, when the camera opens across a spread (iPhone Duo, open like
 * a book): today's meal as it builds up, a square print for each shot.
 */
export interface CameraPageVM {
  /** What the next shot joins: いまの食事 or 新しい食事. */
  readonly label: string
  /** The day heading: 今日 · 11月29日 日曜日. */
  readonly day: string
  /** The meal's place (喫茶 ゆげ). None for a new meal. */
  readonly title?: string
  /** The area and the time it began (西荻窪 · 9:10から). */
  readonly note?: string
  /** Prints already on the page, in the order they were kept. */
  readonly prints: readonly ThumbVM[]
}

/** The camera. */
export interface CameraVM {
  readonly join: JoinVM
  /** Stand-in for the live preview. */
  readonly preview: Photo
  readonly permission: 'granted' | 'denied'
  /** Opened from the lock screen (no screen to return to). */
  readonly locked?: boolean
  /** Locked camera after a shot: the date stamp (26.11.29). */
  readonly keptStamp?: string
  /** The page the shots are pasted on, beside the viewfinder on a spread. */
  readonly page?: CameraPageVM
}

/** The place line of the preview. */
export interface PreviewPlaceVM {
  /** The shop, 家, or the area (道玄坂), in the shop's ink. */
  readonly name: string
  /** Nothing is known (場所なし): drawn in the pencil ink. */
  readonly none?: boolean
  /** What the value is, under it: 追加した店. */
  readonly note?: string
  /** 家なら、押して「家」を選べます。 (the first three previews while home is not remembered). */
  readonly hint?: string
}

/**
 * The preview after the shutter. The photo stays where the viewfinder was; the place is checked
 * and 保存 makes the record. × takes it again (撮り直す) and 「…」 offers ダウンロード. A photo picked
 * from the library goes to the record form instead (RecordFormVM).
 */
export interface PreviewVM {
  readonly photo: Photo
  /**
   * Which meal it joins, in the same capsule as the camera's, between × and 「…」: 新しい食事,
   * いまの食事に足す · 2品目 with that meal's prints (so another shop is noticed before reading,
   * はしご), ロック中.
   */
  readonly join: JoinVM
  readonly place: PreviewPlaceVM
  /** Shot from the lock screen: the place is chosen after unlocking, and there is no 「…」. */
  readonly locked?: boolean
}

/** Something else in the photo that can become an item. */
export interface AlsoInVM {
  readonly name: string
  readonly added: boolean
}

/** 前にも: the last time the same item was recorded. */
export interface PreviousVM {
  readonly itemId: string
  readonly text: string
}

/** The confirm card (確認カード). */
export interface ConfirmVM {
  /** Read aloud for the photo (the name, or the kind). */
  readonly title: string
  /** The kind's top kind (Kind.group): its mark stands on the slip of an item without a photo. */
  readonly kindGroup?: string
  readonly photo?: Photo
  readonly crop?: Crop
  /** 新しい食事 / 同じ食事 · 2品目. Tapping it opens 食事の分け直し. */
  readonly meal: string
  /** The photo's own date and time (photos from the library). */
  readonly when?: string
  readonly alsoIn: readonly AlsoInVM[]
  readonly kind: FieldVM
  readonly place: FieldVM
  /** 時刻: only on a kept item (編集する); the record form does not ask it. */
  readonly time?: FieldVM
  /** Only when there are friends. */
  readonly share?: FieldVM
  readonly memo: string
  readonly previous?: PreviousVM
}

/** The confirmation shown when × would throw something away. */
export interface CloseDialogVM {
  readonly title: string
  readonly body: string
  readonly discard: string
  readonly keep: string
}

/**
 * What the 「…」 of an item on the record form offers: ほかの品とまとめる (the same plate taken twice,
 * a bottle and its glass), ここから新しい食事にする, and, with photos folded into it, 写真を別々の品
 * にする.
 */
export type RecordItemAction = 'join' | 'cut' | 'unfold' | 'remove'

/** One item on the record form: the photo (or the name in its place), the name, the kind. */
export interface RecordItemVM {
  /** The photo's key, or noPhoto. */
  readonly key: string
  /** The photo picked. Without it (写真なしで記録) the name is set in the photo's place. */
  readonly photo?: Photo
  /** Photos joined to the item (ほかの品とまとめる), drawn under its photo like a stack of prints. */
  readonly more: readonly { readonly key: string; readonly photo: Photo }[]
  readonly name: string
  /**
   * The next name to write: the question (何を口にしましたか？) and the examples stand on it alone,
   * so a page of twelve photos does not read as twelve blanks to fill.
   */
  readonly ask: boolean
  readonly kind: FieldVM
  readonly previous?: PreviousVM
  /** What the slip shows when there is no photo: the name, else the kind. */
  readonly slipName: string
  /** The chosen kind's top kind (Kind.group): its mark stands faintly behind the name. */
  readonly kindGroup?: string
  /** Names like the one asked for, by the kind (カレー → チキンカレー、カツカレー), shown under the field. */
  readonly example: string
  /** Taken out (外す): not saved; 戻す puts it back. */
  readonly removed: boolean
  /** Already recorded (the OS picker cannot leave it out): the meal it is in. Never saved again. */
  readonly keptIn?: string
  /** A photo on the page much like this one (the same plate shot twice), to join it to. */
  readonly similar?: { readonly key: string; readonly photo: Photo }
  readonly actions: readonly RecordItemAction[]
}

/** One meal on the record form: which meal, where, and its items. */
export interface RecordMealVM {
  /** Its first photo (its place is chosen on it), or noPhoto. */
  readonly id: string
  /**
   * The capsule: 新しい食事, 昨日の新しい食事, 11月27日の新しい食事, いまの食事, 昨日の食事に足す
   * (with the recorded meal's last prints).
   */
  readonly join: JoinVM
  readonly place: FieldVM
  /** Only photos already recorded: the place is that meal's and is not changed here. */
  readonly placeLocked: boolean
  readonly items: readonly RecordItemVM[]
  /** 前の食事とまとめる: an earlier meal is on the page. */
  readonly canJoinEarlier: boolean
}

/**
 * The record form: where 写真を選択 (any number of photos) and 写真なしで記録 land. One page, with
 * no title: the meals the photos fall into, newest first, and one 保存.
 */
export interface RecordFormVM {
  readonly meals: readonly RecordMealVM[]
  /** Photos were picked: 再選択 stands at the left of 保存. */
  readonly picked: boolean
  /**
   * A recorded meal opened to fix it (編集する of the meal): the foot is 完了, as on the 確認カード,
   * since what is changed is already in the record.
   */
  readonly editing?: boolean
  /** Items that will be saved (read aloud with 保存: 12品を保存). */
  readonly count: number
  readonly canKeep: boolean
  /** What is missing, said above 保存 until it can be saved. */
  readonly keepNote?: string
}

/**
 * The time sheet: an OS time wheel over the item's day. The day runs from 5:00 to 4:59, so the
 * hours start at 5; on today nothing later than now can be chosen.
 */
export interface TimeSheetVM {
  /** The item's day: 11月29日 日曜日. */
  readonly day: string
  /** 5:00 of the day (local ISO). */
  readonly dayStart: string
  /** Hours in the order the day runs: 5 … 23, 0 … 4. */
  readonly hours: readonly number[]
  readonly hour: number
  readonly minute: number
  /** The latest time that can be chosen (now), on today only. */
  readonly latest?: { readonly hour: number; readonly minute: number }
}

/** One row of 場所の変更 (the place sheet). */
export interface PlaceRowVM {
  readonly id: string
  readonly icon: IconName
  readonly name: string
  readonly note?: string
  readonly selected: boolean
}

/** A notice at the top of 変更, with a way out at its right when there is one. */
export interface PlaceNoticeVM {
  readonly text: string
  /** 位置情報の設定を開く. */
  readonly action?: string
}

/**
 * 場所の変更 (the place sheet): the search field, 家 and the area always under it, then 以前記録した店
 * and 近くの店. The same contents wherever it opens (the preview, 日々's 場所を変更, the confirm card).
 */
export interface PlaceSheetVM {
  readonly query: string
  /** Which of 家 and the area is the value now. */
  readonly home: boolean
  readonly chosenArea: boolean
  /**
   * The area where the photo was taken (西荻窪), as a choice beside 家: the meal keeps the area
   * and no shop (an office over a café, a friend's home, a park). None with no location.
   */
  readonly area?: string
  /** 家を選ぶと、次からここでは家が自動入力されます。 while home is not remembered. */
  readonly homeHint?: string
  /** No signal, はしご, no location. */
  readonly notice?: PlaceNoticeVM
  /** 以前記録した店 around where the photo was taken (shown only when there are any). */
  readonly visited: readonly PlaceRowVM[]
  /** 近くの店, or what the search found (with the row that adds the typed name last). */
  readonly near: readonly PlaceRowVM[]
  /** The searched name matches no shop near here (only the row that adds it is left). */
  readonly noMatch?: boolean
  /** Shown over the preview (dark, in the camera) rather than over 日々 or the confirm card. */
  readonly overPreview?: boolean
}

/** One kind in 種類を選ぶ. */
export interface KindRowVM {
  readonly id: string
  readonly name: string
  /** The fine kind that matched (醤油 → ラーメン). */
  readonly note?: string
  readonly selected: boolean
}

/** 種類を選ぶ. */
export interface KindSheetVM {
  readonly query: string
  readonly frequent: readonly KindRowVM[]
  readonly groups: readonly {
    readonly title: string
    readonly rows: readonly KindRowVM[]
  }[]
  /** Nothing in the list matched: offer その他. */
  readonly noMatch: boolean
}

/** 食事の分け直し. */
export interface SplitSheetVM {
  readonly options: readonly {
    readonly id: 'previous' | 'new'
    readonly title: string
    readonly note: string
    readonly thumbs: readonly ThumbVM[]
    readonly selected: boolean
    readonly disabled?: boolean
  }[]
}

/** The OS photo picker (stand-in). */
export interface PickerVM {
  readonly sections: readonly {
    readonly title: string
    readonly photos: readonly {
      readonly key: string
      readonly photo: Photo
      /** 1-based order of selection, when selected. */
      readonly order?: number
    }[]
  }[]
  readonly selectedCount: number
}

/** 品を選ぶ (ほかの品とまとめる): the items on the record form a photo can join, by meal. */
export interface JoinSheetVM {
  /** The photo being joined (the first, when photos are already under it); none for a slip. */
  readonly photo?: Photo
  readonly meals: readonly {
    readonly id: string
    /** Which meal and where (新しい食事 · カレー食堂 ハル). */
    readonly label: string
    readonly items: readonly {
      readonly key: string
      readonly photo?: Photo
      /** A recorded item without a photo: its slip, as 日々 shows it. */
      readonly slip?: ThumbVM
      /** The name typed, else the kind. */
      readonly name: string
      readonly note: string
    }[]
  }[]
}
