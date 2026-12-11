/**
 * View models of the record area: the camera, the preview after the shutter, the confirm card,
 * 写真なしで記録, the sheets that open from them, and the OS surfaces drawn as stand-ins.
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

/** Which meal the next record joins (top of the camera and of 写真なしで記録). */
export interface JoinVM {
  /** いまの食事, 新しい食事, ロック中, or 撮り直し. */
  readonly label: string
  readonly title?: string
  readonly thumbs: readonly ThumbVM[]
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
  /**
   * The photo thrown away by × on the preview (撮り直す): small at the left of the shutter until
   * the next shot or the camera closes, so a press by mistake is undone without a question.
   */
  readonly discarded?: Photo
}

/** A shop recorded before around where the photo was taken (以前記録した店), under the place line. */
export interface VisitVM {
  /** The place row id it chooses (shop:<id>). */
  readonly id: string
  readonly name: string
  /** A photo recorded there before, so the shop is known at a glance. */
  readonly photo?: Photo
}

/** The place line of the preview. */
export interface PreviewPlaceVM {
  /** The shop, 家, a remembered place, the area (道玄坂), or 移動中, in the shop's ink. */
  readonly name: string
  /** Nothing is known (場所なし): drawn in the pencil ink. */
  readonly none?: boolean
  /** 店を選ぶ, in gold at the right. None once chosen, while moving, or at a remembered place. */
  readonly action?: string
  /** What the value is, under it: 名前の分からない店, 追加した店, 店ではない. */
  readonly note?: string
  /** 家なら、押して「家」を選べます。 (the first three previews while home is not remembered). */
  readonly hint?: string
}

/**
 * The preview: after the shutter (source camera), or of one photo picked from the library. The
 * photo stays where the viewfinder was; the place is checked and 保存 makes the record.
 */
export interface PreviewVM {
  readonly photo: Photo
  /**
   * camera: × takes it again (撮り直す) and 「…」 offers ダウンロード. library: × picks again
   * (選び直す) and there is no 「…」 (the photo is in the photos app already).
   */
  readonly source: 'camera' | 'library'
  /** The small line: 新しい食事, いまの食事に足す · 2品目, 新しい食事 · 昨日 21:00. */
  readonly join: string
  /** Prints of the meal it joins, so another shop is noticed before reading (はしご). */
  readonly joinThumbs: readonly ThumbVM[]
  readonly place: PreviewPlaceVM
  /** 以前記録した店: up to two, when the place line is still the area. */
  readonly visits: readonly VisitVM[]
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
  /** kept: already saved (編集する); picked: one photo from the library; inMulti: one of several. */
  readonly mode: 'kept' | 'picked' | 'inMulti'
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

/** One photo in 確認 (複数枚). */
export interface MultiItemVM {
  readonly key: string
  readonly photo: Photo
  readonly kind: FieldVM
  readonly alsoIn: readonly string[]
  readonly removed: boolean
}

/** 確認 (複数枚): photos from the library, grouped by meal. */
export interface MultiConfirmVM {
  /** 5枚 · 3回の食事. */
  readonly title: string
  readonly groups: readonly {
    readonly id: string
    readonly when: string
    readonly place: FieldVM
    /** The photo whose place the group's place sheet edits. */
    readonly firstKey: string
    readonly items: readonly MultiItemVM[]
  }[]
  /** Items that will be saved (not removed). */
  readonly count: number
}

/** 写真なしで記録. */
export interface NoPhotoVM {
  readonly join: JoinVM
  readonly name: string
  readonly kind: FieldVM
  readonly previous?: PreviousVM
  readonly place: FieldVM
  readonly time: FieldVM
  /** What the slip shows: the name, else the kind. */
  readonly slipName: string
  /** The chosen kind's top kind (Kind.group): its mark stands faintly behind the name. */
  readonly kindGroup?: string
  readonly canKeep: boolean
}

/** One row of 変更 (the place sheet). */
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
 * 変更 (the place sheet): the search field, 家 and 店ではない always under it, then 以前記録した店
 * and 近くの店. The same contents wherever it opens (the preview, 日々's 店を選ぶ, the confirm card).
 */
export interface PlaceSheetVM {
  readonly query: string
  /** Which of 家 and 店ではない is the value now. */
  readonly home: boolean
  readonly notShop: boolean
  /** 家を選ぶと、次からここでは家が自動入力されます。 while home is not remembered. */
  readonly homeHint?: string
  /** No signal, はしご, moving, no location. */
  readonly notice?: PlaceNoticeVM
  /** 以前記録した店 around where the photo was taken (shown only when there are any). */
  readonly visited: readonly PlaceRowVM[]
  /** 近くの店, or what the search found (with the row that adds the typed name last). */
  readonly near: readonly PlaceRowVM[]
  /** The searched name matches no shop near here (only the row that adds it is left). */
  readonly noMatch?: boolean
  /** 名前の分からない店にする, under the lists (not while moving or without a location). */
  readonly unknownShop: boolean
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
