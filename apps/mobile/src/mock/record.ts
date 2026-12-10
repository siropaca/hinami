/**
 * The record area of the mock: what the camera, the confirm card, 写真なしで残す and their
 * sheets show. Every selector is a pure function of MockState (plus the edit being made, which
 * lives in the route layer's draft until the store can hold it).
 */
import {
  clockTime,
  dayNote,
  dayOf,
  type Item,
  type Meal,
  type Photo,
  type Place,
  shortDay,
} from '@hinami/domain'
import type {
  CameraPageVM,
  CameraVM,
  CloseDialogVM,
  ConfirmVM,
  FieldVM,
  JoinVM,
  KindRowVM,
  KindSheetVM,
  MultiConfirmVM,
  NoPhotoVM,
  PickerVM,
  PlaceRowVM,
  PlaceSheetVM,
  SplitSheetVM,
} from '../screens/record/types'
import { friends, kinds } from './data'
import { initialShareOf } from './friends'
import { photos } from './photos'
import {
  kindGroup,
  kindName,
  otherKindPrefix,
  placeName,
  placeTitle,
  previousOf,
  stampDateOf,
  thumbOf,
} from './selectors'
import {
  currentMeal,
  type MockAction,
  type MockState,
  reducer,
  samePlace,
} from './store'

/* ------------------------------------------------------------------ edits */

/** A place chosen in 場所を選ぶ. */
export type PlaceChoice =
  | {
      readonly type: 'shop'
      readonly shopId: string
      readonly name: string
      /** The shop it was bought at (買ってきたもの); the meal stays where it was eaten. */
      readonly bought?: boolean
    }
  | { readonly type: 'home' }
  | { readonly type: 'notShop' }

/** What the person changed on one record before the store holds it. */
export interface RecordEdit {
  readonly kindId?: string
  readonly place?: PlaceChoice
  readonly memo?: string
  readonly share?: 'self' | 'friends'
  /** Names in 一緒に写っているもの that were made into items. */
  readonly added?: readonly string[]
  /** Photo key of the second photo that reads the name. */
  readonly namePhoto?: string
  /** 食事の分け直し. */
  readonly meal?: 'previous' | 'new'
}

/** Which record a sheet edits: a kept item, a photo from the library, or 写真なしで残す. */
export type RecordTarget =
  | { readonly type: 'item'; readonly itemId: string }
  | { readonly type: 'picked'; readonly photoKey: string }
  | { readonly type: 'noPhoto' }

/**
 * Reads a target from its route parameter form (item:<id>, picked:<photo>, noPhoto).
 * @param raw - The parameter.
 * @returns The target, or undefined when it cannot be read.
 */
export function parseTarget(raw: string | undefined): RecordTarget | undefined {
  if (!raw) return undefined
  if (raw === 'noPhoto') return { type: 'noPhoto' }
  if (raw.startsWith('item:')) return { type: 'item', itemId: raw.slice(5) }
  if (raw.startsWith('picked:'))
    return { type: 'picked', photoKey: raw.slice(7) }
  return undefined
}

/**
 * Writes a target as a route parameter.
 * @param t - The target.
 * @returns item:<id>, picked:<photo>, or noPhoto.
 */
export function targetKey(t: RecordTarget): string {
  if (t.type === 'item') return `item:${t.itemId}`
  if (t.type === 'picked') return `picked:${t.photoKey}`
  return 'noPhoto'
}

/* ------------------------------------------------------------------ kinds */

/** Top levels in the order the kind sheet lists them. */
const groupOrder = [
  'ご飯',
  '麺',
  'パン・菓子',
  '肉',
  '魚',
  '卵',
  '汁',
  '中華',
  '粉もの',
  '洋食',
  '飲み物',
  '酒',
] as const

/**
 * The name of a kind, including the "その他" of a top level.
 * @param id - Kind id (or other:<top level>).
 * @returns Its name, or an empty string.
 */
export function kindLabel(id: string | undefined): string {
  if (!id) return ''
  if (id.startsWith(otherKindPrefix))
    return `その他の${id.slice(otherKindPrefix.length)}`
  return kindName(id)
}

/** Words in a name that let the mock guess its kind, as AI would from the name. */
const nameHints: ReadonlyArray<readonly [RegExp, string]> = [
  [/ブレンド|コーヒー|珈琲|ラテ|マンデリン|エスプレッソ/, 'coffee'],
  [/らーめん|ラーメン|中華そば|つけ麺/, 'ramen'],
  [/純米|吟醸|而今|獺祭|十四代|日本酒|熱燗/, 'sake'],
  [/ワイン|シャブリ|ピノ|ボルドー/, 'wine'],
  [/ウイスキー|白州|山崎|ハイボール/, 'whisky'],
  [/ビール|ラガー|エール/, 'beer'],
  [/トースト|パン|クロワッサン|ベーグル/, 'bread'],
  [/ケーキ|モンブラン|タルト|ショート/, 'cake'],
  [/だし巻き|卵焼き|オムレツ/, 'egg'],
  [/焼き鳥|ねぎま|つくね/, 'yakitori'],
  [/寿司|鮨|握り/, 'sushi'],
  [/大福|羊羹|団子|最中/, 'wagashi'],
  [/うどん/, 'udon'],
  [/カレー/, 'curry'],
  [/抹茶|煎茶|紅茶|ほうじ茶/, 'tea'],
]

/**
 * Guesses the kind from a name (the mock's stand-in for AI).
 * @param name - What was typed.
 * @returns Kind id, or undefined.
 */
export function kindFromName(name: string): string | undefined {
  const n = name.trim()
  if (!n) return undefined
  return nameHints.find(([re]) => re.test(n))?.[1]
}

/* ------------------------------------------------------------------ photos */

/** Other food and drink the AI sees in a photo (一緒に写っているもの). */
const alsoInPhoto: Readonly<Record<string, readonly string[]>> = {
  ramen: ['ビール'],
  ramen2: ['ビール', '餃子'],
  bread: ['コーヒー'],
  izakaya: ['ビール', '枝豆'],
  homeBreakfast: ['ご飯', '味噌汁'],
  pasta: ['ワイン'],
  curry2: ['ラッシー'],
}

/** Names the AI reads from labels, tags and packages in a photo. */
const readFromPhoto: Readonly<Record<string, readonly string[]>> = {
  sakeBottle: ['而今 純米吟醸'],
  wineLabel: ['シャブリ プルミエ・クリュ'],
  breadBag: ['自家製いちごジャム'],
  paperCup: ['本日のブレンド'],
}

/** Names read from a meal's menu, ticket machine or receipt photos. */
const readFromMeal: Readonly<Record<string, readonly string[]>> = {
  'm-1128-kuraya': ['寒ぶり', 'だし巻き', '白子ポン酢'],
  'demo-dogenzaka': ['特製醤油らーめん', '味玉らーめん'],
}

/**
 * The label to photograph for an item, by kind (the mock's stand-in for the live preview).
 * @param kindId - Kind of the item.
 * @returns Photo key.
 */
export function namePhotoFor(kindId: string | undefined): string {
  if (kindId === 'wine') return 'wineLabel'
  if (kindId === 'sake') return 'sakeBottle'
  if (kindId === 'coffee') return 'paperCup'
  return 'breadBag'
}

/** What the camera sees for each shot of the mock session, in order. */
export const cameraSubjects: ReadonlyArray<{
  readonly photo: string
  readonly kindId: string
  readonly name?: string
}> = [
  { photo: 'bread', kindId: 'bread', name: 'ジャムトースト' },
  { photo: 'coffee2', kindId: 'coffee', name: 'ブレンド' },
  { photo: 'donut', kindId: 'donut' },
  { photo: 'fruit', kindId: 'cake' },
]

/**
 * The subject of the next shot.
 * @param state - Mock state.
 * @returns Photo, kind and (sometimes) name.
 */
export function nextSubject(state: MockState) {
  const n = state.keptThisSession.length % cameraSubjects.length
  return cameraSubjects[n] ?? { photo: 'bread', kindId: 'bread' }
}

/**
 * The kind id of a record whose photo is not read (写真を AI に送る is off in 設定). The store's
 * keep takes a kind id; an empty one reads as "not decided" everywhere.
 */
export const unreadKind = ''

/**
 * The keep action of the shutter. With 写真を AI に送る off, the record is kept with only its
 * photo: no kind, no name, no achievements (until a kind is chosen by hand).
 * @param state - Mock state.
 * @param sendToAI - Whether photos are sent to the AI (設定).
 * @param place - The place chosen before the camera opened (ここで残す), if any.
 * @returns Action for the store.
 */
export function shutterKeepAction(
  state: MockState,
  sendToAI: boolean,
  place?: Place,
): MockAction {
  const s = nextSubject(state)
  if (!sendToAI)
    return { type: 'keep', photoId: s.photo, kindId: unreadKind, place }
  return {
    type: 'keep',
    photoId: s.photo,
    kindId: s.kindId,
    name: s.name,
    place,
  }
}

/* ------------------------------------------------------------------ places */

/** A shop near where the record was made. */
interface NearbyShop {
  readonly id: string
  readonly name: string
  /** 業種, in the words of the map provider. */
  readonly trade: string
  readonly meters: number
  readonly visited?: boolean
  /** Kinds the trade fits (for ordering). */
  readonly fits: readonly string[]
}

/** Shops around the places the mock knows. */
const nearby: Readonly<Record<string, readonly NearbyShop[]>> = {
  西荻窪: [
    {
      id: 'yuge',
      name: '喫茶 ゆげ',
      trade: '喫茶',
      meters: 5,
      visited: true,
      fits: ['coffee', 'bread', 'cake'],
    },
    {
      id: 'shogetsu',
      name: 'そば処 松月',
      trade: 'そば',
      meters: 60,
      fits: ['udon'],
    },
    {
      id: 'komugi',
      name: 'ベーカリー こむぎ堂',
      trade: 'パン',
      meters: 140,
      fits: ['bread'],
    },
    {
      id: 'haru',
      name: 'カレー食堂 ハル',
      trade: 'カレー',
      meters: 210,
      fits: ['curry'],
    },
  ],
  道玄坂: [
    {
      id: 'torihei',
      name: '焼鳥 とり平',
      trade: '焼鳥',
      meters: 20,
      fits: ['yakitori', 'beer'],
    },
    {
      id: 'hayashi',
      name: '鮨 はやし',
      trade: '鮨',
      meters: 25,
      visited: true,
      fits: ['sushi', 'sake'],
    },
    {
      id: 'tsubame',
      name: 'らーめん つばめ',
      trade: 'ラーメン',
      meters: 30,
      fits: ['ramen', 'gyoza', 'beer'],
    },
    {
      id: 'akari',
      name: 'バー 灯',
      trade: 'バー',
      meters: 30,
      fits: ['cocktail', 'whisky'],
    },
  ],
}

/** Shops near home, for 買ってきたもの. */
const nearHome: readonly NearbyShop[] = [
  {
    id: 'komugi',
    name: 'ベーカリー こむぎ堂',
    trade: 'パン',
    meters: 300,
    fits: ['bread'],
  },
  {
    id: 'rupo',
    name: '洋菓子 ルポ',
    trade: '洋菓子',
    meters: 600,
    visited: true,
    fits: ['cake', 'donut'],
  },
  {
    id: 'mameya',
    name: '豆屋 ひより',
    trade: 'コーヒー豆',
    meters: 450,
    fits: ['coffee'],
  },
]

/**
 * Orders candidates by nearness, whether they were visited, and whether the trade fits the kind.
 * @param shops - Candidates.
 * @param kindId - The kind the AI gave.
 * @returns Shops, best first.
 */
function rank(
  shops: readonly NearbyShop[],
  kindId: string | undefined,
): NearbyShop[] {
  const score = (s: NearbyShop) =>
    s.meters -
    (s.visited ? 40 : 0) -
    (kindId && s.fits.includes(kindId) ? 120 : 0)
  return [...shops].sort((a, b) => score(a) - score(b))
}

/**
 * A row note for a nearby shop: 20 m · 焼鳥 · 行った.
 * @param s - The shop.
 * @returns Note.
 */
function shopNote(s: NearbyShop): string {
  return [`${s.meters} m`, s.trade, s.visited ? '行った' : '']
    .filter(Boolean)
    .join(' · ')
}

/** Where a record was made, for its place field and its sheet. */
type Where =
  | { readonly type: 'shop'; readonly name: string; readonly area: string }
  | { readonly type: 'area'; readonly area: string }
  | { readonly type: 'home' }
  | { readonly type: 'notShop'; readonly area: string }
  | { readonly type: 'none' }

/**
 * Where a meal is.
 * @param meal - The meal.
 * @returns Its place in the record area's terms.
 */
function whereOf(meal: Meal | undefined): Where {
  if (!meal) return { type: 'shop', name: '喫茶 ゆげ', area: '西荻窪' }
  const p = meal.place
  if (p.type === 'shop') return { type: 'shop', name: p.name, area: p.area }
  if (p.type === 'home') return { type: 'home' }
  if (p.type === 'notShop') return { type: 'notShop', area: p.area }
  return { type: 'area', area: p.area }
}

/** Options the gallery uses to show the moments before AI and the location answer. */
export interface ConfirmOptions {
  /**
   * pending: just kept, still being read. offline: no signal yet. off: 写真を AI に送る is off
   * in 設定, so nothing is read and the kind is chosen by hand.
   */
  readonly ai?: 'pending' | 'offline' | 'off'
  /** Location is off (or the photo has none). */
  readonly noLocation?: boolean
  /** No friends yet: シェア is not shown. */
  readonly noFriends?: boolean
}

/**
 * The place field.
 * @param where - Where it was made.
 * @param choice - What was chosen, if anything.
 * @param opts - AI and location state.
 * @returns Field.
 */
function placeField(
  where: Where,
  choice: PlaceChoice | undefined,
  opts: ConfirmOptions = {},
): FieldVM {
  if (choice?.type === 'shop')
    return {
      value: choice.name,
      badge: choice.bought ? '買ってきた' : undefined,
      note: choice.bought
        ? '食事は家のままです'
        : choice.shopId.startsWith('new:')
          ? '店を追加しました'
          : '選択しました',
    }
  if (choice?.type === 'home') return { value: '家', note: '選択しました' }
  if (choice?.type === 'notShop')
    return { value: '店ではない', note: '選択しました' }
  if (opts.noLocation || where.type === 'none')
    return {
      value: '店を検索',
      placeholder: true,
      note: '位置情報がないので、検索で選べます',
    }
  if (opts.ai === 'pending') return { value: '推定中', pending: true }
  if (opts.ai === 'offline') {
    const area = where.type === 'shop' ? where.area : '西荻窪'
    return {
      value: area,
      pending: true,
      note: '電波が戻ったら、店を推定します',
    }
  }
  if (where.type === 'shop')
    return { value: where.name, note: `${where.area} · 自動入力されました` }
  if (where.type === 'home')
    return { value: '家', note: '買ってきたものなら、買った店を選べます' }
  if (where.type === 'notShop') return { value: '店ではない', note: where.area }
  const count = (nearby[where.area] ?? []).length
  return {
    value: `${where.area} · 候補${count}件`,
    pending: true,
    note: '選ばなくても残ります',
  }
}

/**
 * The kind field.
 * @param aiKind - What the AI gave.
 * @param chosen - What was chosen by hand.
 * @param opts - AI state.
 * @param from - What the AI read: the photo or the name.
 * @returns Field.
 */
function kindField(
  aiKind: string | undefined,
  chosen: string | undefined,
  opts: ConfirmOptions = {},
  from: 'photo' | 'name' = 'photo',
): FieldVM {
  if (chosen) return { value: kindLabel(chosen), note: '選択しました' }
  if (opts.ai === 'off' && !aiKind)
    return {
      value: '種類を選ぶ',
      placeholder: true,
      note: '写真を AI に送らない設定です。選ばなくても残ります',
    }
  if (opts.ai === 'pending')
    return { value: '判定中', pending: true, note: 'まもなく自動入力されます' }
  if (opts.ai === 'offline')
    return {
      value: '電波が戻ったら判定します',
      pending: true,
      note: '記録はもう残っています',
    }
  if (aiKind)
    return {
      value: kindLabel(aiKind),
      note: from === 'name' ? '名前から推定しました' : '自動入力されました',
    }
  return {
    value: '種類を選ぶ',
    placeholder: true,
    note: '選ばなくても残ります',
  }
}

/* ------------------------------------------------------------------ helpers */

/**
 * Items of a meal, in the order they were kept.
 * @param state - Mock state.
 * @param meal - The meal.
 * @returns Items.
 */
function itemsOf(state: MockState, meal: Meal | undefined): Item[] {
  return (meal?.itemIds ?? [])
    .map((id) => state.items.find((i) => i.id === id))
    .filter((i): i is Item => i !== undefined)
}

/**
 * The share field (only when there are friends). It is set per meal.
 * @param share - Who sees the meal now.
 * @param opts - Gallery options (no friends yet).
 * @returns Field, or undefined without friends.
 */
function shareField(
  share: 'self' | 'friends',
  opts: ConfirmOptions = {},
): FieldVM | undefined {
  if (friends.length === 0 || opts.noFriends) return undefined
  return {
    value: share === 'friends' ? '友だち' : '自分だけ',
    note: '食事ごとに選べます',
  }
}

/**
 * Candidates for the memo: names read from the photos and the meal, not yet in the memo.
 * @param keys - Photo keys of the item (the photo and the name photo).
 * @param mealId - The meal, for its menu and ticket photos.
 * @param memo - What is in the memo now.
 * @returns Names.
 */
function candidatesFor(
  keys: readonly (string | undefined)[],
  mealId: string | undefined,
  memo: string,
): string[] {
  const all = [
    ...keys.flatMap((k) => (k ? (readFromPhoto[k] ?? []) : [])),
    ...(mealId ? (readFromMeal[mealId] ?? []) : []),
  ]
  return [...new Set(all)].filter((n) => !memo.includes(n)).slice(0, 3)
}

/**
 * The 一緒に写っているもの of a photo.
 * @param key - Photo key.
 * @param edit - The edit (what was made into items).
 * @returns Chips.
 */
function alsoInOf(key: string | undefined, edit: RecordEdit) {
  return (key ? (alsoInPhoto[key] ?? []) : []).map((name) => ({
    name,
    added: edit.added?.includes(name) ?? false,
  }))
}

/* ------------------------------------------------------------------ camera */

/**
 * Which meal the next record joins.
 * @param state - Mock state.
 * @param place - The place chosen before the camera opened (ここで残す), if any.
 * @returns いまの食事 (with its prints) or 新しい食事 (at the chosen place).
 */
export function selectJoin(state: MockState, place?: Place): JoinVM {
  const current = currentMeal(state)
  if (!current || (place && !samePlace(current.place, place)))
    return {
      label: '新しい食事',
      title: place ? placeName(place) : undefined,
      thumbs: [],
    }
  return {
    label: 'いまの食事',
    title: placeTitle(current),
    thumbs: itemsOf(state, current).slice(-2).map(thumbOf),
  }
}

/**
 * Today's day heading for the camera's page: 今日 · 11月29日 日曜日.
 * @param state - Mock state.
 * @returns Heading.
 */
function todayLine(state: MockState): string {
  const t = dayOf(new Date(state.now))
  return `今日 · ${dayNote(t, t)}`
}

/**
 * The page the shots are pasted on beside the viewfinder (a spread): the meal the next shot
 * joins, with every print it holds so far, or a new meal's empty page.
 * @param state - Mock state.
 * @param place - The place chosen before the camera opened.
 * @returns The page.
 */
function cameraPage(state: MockState, place?: Place): CameraPageVM {
  const current = currentMeal(state)
  const day = todayLine(state)
  if (!current || (place && !samePlace(current.place, place)))
    return {
      label: '新しい食事',
      day,
      title: place ? placeName(place) : undefined,
      note: place?.type === 'shop' ? place.area : undefined,
      prints: [],
    }
  const area = current.place.type === 'shop' ? current.place.area : undefined
  return {
    label: 'いまの食事',
    day,
    title: placeTitle(current),
    note: [area, `${clockTime(new Date(current.at))}から`]
      .filter(Boolean)
      .join(' · '),
    prints: itemsOf(state, current).map(thumbOf),
  }
}

/**
 * Builds the camera.
 * @param state - Mock state.
 * @param opts - Permission, the lock screen, or the name photo of an item.
 * @returns The camera.
 */
export function selectCamera(
  state: MockState,
  opts: {
    readonly permission?: 'granted' | 'denied'
    readonly locked?: boolean
    readonly lockedKept?: boolean
    readonly namePhotoOf?: { readonly name: string; readonly kindId?: string }
    /** The place chosen before the camera opened (ここで残す on その場所の食事). */
    readonly place?: Place
  } = {},
): CameraVM {
  const permission = opts.permission ?? 'granted'
  if (opts.namePhotoOf) {
    const key = namePhotoFor(opts.namePhotoOf.kindId)
    return {
      mode: 'namePhoto',
      join: { label: '名前を読む写真', thumbs: [] },
      preview: photos[key] ?? photoFallback(),
      permission,
      forName: opts.namePhotoOf.name,
    }
  }
  const subject = nextSubject(state)
  return {
    mode: 'item',
    join: opts.locked
      ? { label: 'ロック中', title: '撮るとそのまま残ります', thumbs: [] }
      : selectJoin(state, opts.place),
    preview: photos[subject.photo] ?? photoFallback(),
    permission,
    locked: opts.locked,
    keptStamp: opts.lockedKept ? stampDateOf(state.now) : undefined,
    page: opts.locked ? undefined : cameraPage(state, opts.place),
  }
}

/**
 * A photo to show when a key is missing (it never is in the mock).
 * @returns The first mock photo.
 */
function photoFallback(): Photo {
  const p = Object.values(photos)[0]
  if (!p) throw new Error('no mock photos')
  return p
}

/* ------------------------------------------------------------------ confirm */

/**
 * The meal a kept item is in, as the card's pill says it: 喫茶 ゆげ · 13:05. 新しい食事 only when
 * the item is being split off (分け直し, or another shop chosen).
 * @param state - Mock state.
 * @param meal - The meal the item is in.
 * @param index - Position of the item in its meal.
 * @param edit - The edit (分け直し).
 * @param sameShop - Whether the chosen place keeps the meal's shop.
 * @returns Label.
 */
function mealLabel(
  state: MockState,
  meal: Meal | undefined,
  index: number,
  edit: RecordEdit,
  sameShop: boolean,
): string {
  if (edit.meal === 'new') return '新しい食事'
  if (!sameShop && edit.meal !== 'previous') return '新しい食事'
  const sorted = [...state.meals].sort((a, b) => a.at.localeCompare(b.at))
  const earlier = sorted[sorted.findIndex((m) => m.id === meal?.id) - 1]
  const target = edit.meal === 'previous' && index <= 0 ? earlier : meal
  if (!target) return '新しい食事'
  return `${placeTitle(target)} · ${clockTime(new Date(target.at))}`
}

/**
 * Builds the confirm card of a kept item.
 * @param state - Mock state.
 * @param itemId - The item.
 * @param edit - What was changed so far.
 * @param opts - AI and location state (gallery).
 * @returns The card, or undefined when the item is gone.
 */
export function selectConfirm(
  state: MockState,
  itemId: string,
  edit: RecordEdit = {},
  opts: ConfirmOptions = {},
): ConfirmVM | undefined {
  const item = state.items.find((i) => i.id === itemId)
  if (!item) return undefined
  const meal = state.meals.find((m) => m.id === item.mealId)
  const index = meal?.itemIds.indexOf(item.id) ?? 0
  const memo = edit.memo ?? [item.name, item.memo].filter(Boolean).join('\n')
  const where = whereOf(meal)
  const sameShop =
    !edit.place ||
    (edit.place.type === 'shop' &&
      (edit.place.bought === true ||
        (where.type === 'shop' && edit.place.name === where.name)))
  const t = dayOf(new Date(state.now))
  const at = new Date(meal?.at ?? state.now)
  const unread = opts.ai === 'off' && !item.kindId
  return {
    mode: 'kept',
    title: item.name ?? kindLabel(item.kindId),
    kindGroup: kindGroup(edit.kindId ?? item.kindId),
    // The date under the print, like an album caption (the pill above has the time).
    when: dayNote(dayOf(at), t),
    photo: item.photoId ? photos[item.photoId] : undefined,
    crop: item.crop,
    namePhoto: edit.namePhoto ? photos[edit.namePhoto] : undefined,
    meal: mealLabel(state, meal, index, edit, sameShop),
    // Nothing is read from a photo that was not sent: no other things in it, no names.
    alsoIn: unread ? [] : alsoInOf(item.photoId, edit),
    kind: kindField(item.kindId || undefined, edit.kindId, opts),
    place: placeField(where, edit.place, opts),
    // A kept meal may already be shown to friends (the meals they answered).
    share: shareField(
      edit.share ?? (meal ? initialShareOf(meal.id) : 'self'),
      opts,
    ),
    memo,
    candidates:
      opts.ai === 'pending' || unread
        ? []
        : candidatesFor([item.photoId, edit.namePhoto], meal?.id, memo),
    previous: previousOf(
      state,
      memo.split('\n')[0],
      meal?.at ?? state.now,
      item.id,
    ),
  }
}

/** A photo in the device library, as the picker sees it. */
interface LibraryPhoto {
  readonly key: string
  readonly at: string
  readonly where: Where
  readonly kindId?: string
}

/** The device library the picker shows (HINAMI's own records are left out). */
const library: readonly LibraryPhoto[] = [
  {
    key: 'curry2',
    at: '2026-11-29T12:40',
    where: { type: 'shop', name: 'カレー食堂 ハル', area: '西荻窪' },
    kindId: 'curry',
  },
  {
    key: 'laksa',
    at: '2026-11-29T12:46',
    where: { type: 'shop', name: 'カレー食堂 ハル', area: '西荻窪' },
    kindId: `${otherKindPrefix}麺`,
  },
  {
    key: 'cocktail',
    at: '2026-11-28T22:10',
    where: { type: 'area', area: '道玄坂' },
    kindId: 'cocktail',
  },
  {
    key: 'fruit',
    at: '2026-11-28T08:20',
    where: { type: 'home' },
  },
  {
    key: 'steak',
    at: '2026-11-26T20:05',
    where: { type: 'none' },
  },
]

/**
 * A date and time from the library: 今日 12:40.
 * @param state - Mock state.
 * @param at - ISO time.
 * @returns Label.
 */
function libraryWhen(state: MockState, at: string): string {
  const t = dayOf(new Date(state.now))
  return `${shortDay(dayOf(new Date(at)), t)} ${clockTime(new Date(at))}`
}

/**
 * Builds the confirm card of a photo picked from the library (not kept yet).
 * @param state - Mock state.
 * @param photoKey - The photo.
 * @param edit - What was changed so far.
 * @param inMulti - Opened from 確認 (複数枚).
 * @param opts - Gallery options (no friends yet).
 * @returns The card, or undefined for an unknown photo.
 */
export function selectPickedConfirm(
  state: MockState,
  photoKey: string,
  edit: RecordEdit = {},
  inMulti = false,
  opts: ConfirmOptions = {},
): ConfirmVM | undefined {
  const lib = library.find((l) => l.key === photoKey)
  const photo = photos[photoKey]
  if (!lib || !photo) return undefined
  const memo = edit.memo ?? ''
  return {
    mode: inMulti ? 'inMulti' : 'picked',
    title: kindLabel(edit.kindId ?? lib.kindId) || '写真',
    kindGroup: kindGroup(edit.kindId ?? lib.kindId),
    photo,
    namePhoto: edit.namePhoto ? photos[edit.namePhoto] : undefined,
    meal: edit.meal === 'previous' ? '同じ食事 · 2品目' : '新しい食事',
    when: `${libraryWhen(state, lib.at)} · 写真の日時`,
    alsoIn: alsoInOf(photoKey, edit),
    kind: kindField(lib.kindId, edit.kindId),
    place: placeField(lib.where, edit.place),
    share: shareField(edit.share ?? 'self', opts),
    memo,
    candidates: candidatesFor([photoKey, edit.namePhoto], undefined, memo),
    previous: previousOf(state, memo.split('\n')[0], lib.at),
  }
}

/**
 * The words of the × confirmation, or undefined when × can close at once.
 * @param mode - The card's mode.
 * @param memoChanged - Whether a memo was written in this card.
 * @returns Dialog, or undefined.
 */
export function closeDialogFor(
  mode: ConfirmVM['mode'],
  memoChanged: boolean,
): CloseDialogVM | undefined {
  if (mode === 'picked')
    return {
      title: 'この写真を残さずに閉じますか？',
      body: '閉じると、この写真は記録に入りません。あとから、もう一度選べます。',
      discard: '残さずに閉じる',
      keep: '続ける',
    }
  if (!memoChanged) return undefined
  return {
    title: '書いたメモを消して閉じますか？',
    body: 'メモだけが消えます。記録はそのまま残ります。',
    discard: 'メモを消して閉じる',
    keep: '書き続ける',
  }
}

/* ------------------------------------------------------------------ multi */

/**
 * Builds 確認 (複数枚): the picked photos grouped into meals by time and place.
 * @param state - Mock state.
 * @param keys - Picked photo keys.
 * @param edits - Edits by photo key.
 * @param removed - Photo keys taken out of the list.
 * @returns The list.
 */
export function selectMultiConfirm(
  state: MockState,
  keys: readonly string[],
  edits: Readonly<Record<string, RecordEdit>>,
  removed: readonly string[],
): MultiConfirmVM {
  const picked = library
    .filter((l) => keys.includes(l.key))
    .sort((a, b) => b.at.localeCompare(a.at))
  const groups: { first: LibraryPhoto; list: LibraryPhoto[] }[] = []
  for (const l of picked) {
    const g = groups.find(
      (x) =>
        JSON.stringify(x.first.where) === JSON.stringify(l.where) &&
        Math.abs(new Date(x.first.at).getTime() - new Date(l.at).getTime()) <
          3 * 3600 * 1000,
    )
    if (g) g.list.push(l)
    else groups.push({ first: l, list: [l] })
  }
  const vmGroups = groups.map((g) => {
    const firstKey = g.list[g.list.length - 1]?.key ?? g.first.key
    const edit = edits[`picked:${firstKey}`] ?? {}
    return {
      id: g.first.key,
      when: libraryWhen(
        state,
        [...g.list].sort((a, b) => a.at.localeCompare(b.at))[0]?.at ??
          g.first.at,
      ),
      place: placeField(g.first.where, edit.place),
      firstKey,
      items: [...g.list]
        .sort((a, b) => a.at.localeCompare(b.at))
        .map((l) => {
          const e = edits[`picked:${l.key}`] ?? {}
          return {
            key: l.key,
            photo: photos[l.key] ?? photoFallback(),
            kind: kindField(l.kindId, e.kindId),
            alsoIn: (alsoInPhoto[l.key] ?? []).filter(
              (n) => !e.added?.includes(n),
            ),
            removed: removed.includes(l.key),
          }
        }),
    }
  })
  const count = picked.filter((p) => !removed.includes(p.key)).length
  return {
    title: `${picked.length}枚 · ${groups.length}回の食事`,
    groups: vmGroups,
    count,
  }
}

/* ------------------------------------------------------------------ picker */

/**
 * Builds the photo picker stand-in: the library by day, without HINAMI's own records.
 * @param state - Mock state.
 * @param selected - Picked photo keys in the order they were tapped.
 * @returns The picker.
 */
export function selectPicker(
  state: MockState,
  selected: readonly string[],
): PickerVM {
  const t = dayOf(new Date(state.now))
  const used = new Set(state.items.map((i) => i.photoId).filter(Boolean))
  const byDay = new Map<string, LibraryPhoto[]>()
  for (const l of [...library].sort((a, b) => b.at.localeCompare(a.at))) {
    if (used.has(l.key)) continue
    const title = shortDay(dayOf(new Date(l.at)), t)
    byDay.set(title, [...(byDay.get(title) ?? []), l])
  }
  return {
    sections: [...byDay.entries()].map(([title, list]) => ({
      title,
      photos: list.map((l) => {
        const i = selected.indexOf(l.key)
        return {
          key: l.key,
          photo: photos[l.key] ?? photoFallback(),
          order: i >= 0 ? i + 1 : undefined,
        }
      }),
    })),
    selectedCount: selected.length,
  }
}

/* ------------------------------------------------------------------ no photo */

/**
 * Builds 写真なしで残す.
 * @param state - Mock state.
 * @param name - The name typed so far.
 * @param edit - Kind and place chosen in the sheets.
 * @returns The screen.
 */
export function selectNoPhoto(
  state: MockState,
  name: string,
  edit: RecordEdit = {},
): NoPhotoVM {
  const guessed = kindFromName(name)
  const kindId = edit.kindId ?? guessed
  const current = currentMeal(state)
  const kind = kindField(guessed, edit.kindId, {}, 'name')
  return {
    join: selectJoin(state),
    name,
    kind: name.trim() || edit.kindId ? kind : { ...kind, note: undefined },
    previous: previousOf(state, name, state.now),
    place: placeField(whereOf(current), edit.place),
    time: {
      value: `いま · ${clockTime(new Date(state.now))}`,
      note: '今日の中で編集できます',
    },
    slipName: name.trim() || kindLabel(kindId),
    kindGroup: kindGroup(kindId),
    canKeep: name.trim().length > 0 || kindId !== undefined,
  }
}

/* ------------------------------------------------------------------ sheets */

/**
 * Where a target was made, and the kind the AI gave it.
 * @param state - Mock state.
 * @param target - The record being edited.
 * @returns Its place and kind.
 */
function contextOf(
  state: MockState,
  target: RecordTarget,
): { where: Where; kindId?: string } {
  if (target.type === 'picked') {
    const lib = library.find((l) => l.key === target.photoKey)
    return { where: lib?.where ?? { type: 'none' }, kindId: lib?.kindId }
  }
  if (target.type === 'noPhoto')
    return { where: whereOf(currentMeal(state)), kindId: undefined }
  const item = state.items.find((i) => i.id === target.itemId)
  const meal = state.meals.find((m) => m.id === item?.mealId)
  return { where: whereOf(meal), kindId: item?.kindId }
}

/**
 * Builds 場所を選ぶ.
 * @param state - Mock state.
 * @param target - The record being edited.
 * @param edit - Its edit (the chosen place is checked).
 * @param query - What was typed in the search field.
 * @param boughtSearch - The search looks for the shop it was bought at.
 * @returns The sheet.
 */
export function selectPlaceSheet(
  state: MockState,
  target: RecordTarget,
  edit: RecordEdit,
  query: string,
  boughtSearch = false,
): PlaceSheetVM {
  const ctx = contextOf(state, target)
  const kindId = edit.kindId ?? ctx.kindId
  const q = query.trim()
  const match = (s: NearbyShop) =>
    !q || s.name.includes(q) || s.trade.includes(q)
  const choice = edit.place
  const isChosen = (id: string, bought: boolean) =>
    choice?.type === 'shop' &&
    choice.shopId === id &&
    (choice.bought ?? false) === bought
  const where = ctx.where
  const noLocation = where.type === 'none'
  const atHome = where.type === 'home'
  const area =
    where.type === 'shop' || where.type === 'area' || where.type === 'notShop'
      ? where.area
      : '西荻窪'
  const shopRow = (s: NearbyShop, bought: boolean, tag?: string) =>
    ({
      id: `${bought ? 'bought' : 'shop'}:${s.id}`,
      icon: 'shop',
      name: s.name,
      note: shopNote(s),
      tag,
      selected: isChosen(s.id, bought),
    }) satisfies PlaceRowVM
  const here: PlaceRowVM[] = []
  if (!noLocation && !atHome && !boughtSearch) {
    const list = rank(nearby[area] ?? [], kindId).filter(match)
    for (const s of list) {
      const isCurrent = where.type === 'shop' && s.name === where.name
      const row = shopRow(s, false, isCurrent ? 'いまの店' : undefined)
      here.push({
        ...row,
        selected: row.selected || (!choice && isCurrent),
      })
    }
    here.sort((a, b) => (b.tag ? 1 : 0) - (a.tag ? 1 : 0))
  }
  if (!q && !boughtSearch) {
    here.push({
      id: 'home',
      icon: 'home',
      name: '家',
      tag: atHome ? 'いまの場所' : undefined,
      selected: choice?.type === 'home' || (!choice && atHome),
    })
    here.push({
      id: 'notShop',
      icon: 'pin',
      name: '店ではない',
      note: '公園、職場、車の中など',
      selected:
        choice?.type === 'notShop' || (!choice && where.type === 'notShop'),
    })
  }
  const everyShop = [
    ...new Map(
      [...Object.values(nearby).flat(), ...nearHome].map((s) => [s.id, s]),
    ).values(),
  ]
  const bought: PlaceRowVM[] =
    boughtSearch && q
      ? everyShop.filter(match).map((s) => shopRow(s, true))
      : atHome
        ? rank(nearHome, kindId)
            .filter(match)
            .map((s) => shopRow(s, true))
        : []
  const noMatch =
    Boolean(q) && !boughtSearch && !atHome && !noLocation && here.length === 0
  // About half of the shops are not in the open data (ADR-0006), so a searched name can always
  // become the shop: last in the list, as easy as choosing one. It stays in the person's records
  // only. Eaten here, it sits where the photo was taken; bought elsewhere, it has no place.
  // A shop of the same name nearby is chosen instead of added twice (the same shop would split
  // its 同じ店に N 回, 軒数 and 前にも).
  const sameName = (rows: readonly PlaceRowVM[]) =>
    rows.some((r) => r.name === q)
  if (q && !boughtSearch && !atHome && !sameName(here))
    here.push({
      id: `new:${q}`,
      icon: 'plus',
      name: q,
      note: 'この名前で店を追加します',
      selected: isChosen(`new:${q}`, false),
    })
  if (q && boughtSearch && !sameName(bought))
    bought.push({
      id: `newBought:${q}`,
      icon: 'plus',
      name: q,
      note: '買った店として追加します',
      selected: isChosen(`new:${q}`, true),
    })
  return {
    query,
    here,
    noMatch,
    bought,
    boughtSearchOnly: !atHome,
    boughtSearch,
    noLocation,
    atHome,
  }
}

/**
 * Reads a place row id back into a choice.
 * @param id - Row id (shop:<id>, bought:<id>, new:<name>, newBought:<name>, home, notShop).
 * @returns The choice, or undefined.
 */
export function placeChoiceOf(id: string): PlaceChoice | undefined {
  if (id === 'home') return { type: 'home' }
  if (id === 'notShop') return { type: 'notShop' }
  // A shop the person added by its name (not in the open data).
  for (const [prefix, bought] of [
    ['new:', false],
    ['newBought:', true],
  ] as const) {
    if (id.startsWith(prefix)) {
      const name = id.slice(prefix.length)
      return { type: 'shop', shopId: `new:${name}`, name, bought }
    }
  }
  const [kind, shopId] = id.split(':')
  const all = [...Object.values(nearby).flat(), ...nearHome]
  const s = all.find((x) => x.id === shopId)
  if (!s) return undefined
  return {
    type: 'shop',
    shopId: s.id,
    name: s.name,
    bought: kind === 'bought',
  }
}

/**
 * The kinds this person keeps most (shown before typing). Empty for someone new.
 * @param state - Mock state.
 * @returns Up to six kind ids, most kept first.
 */
function frequentKinds(state: MockState): string[] {
  const counts = new Map<string, number>()
  for (const i of state.items) {
    if (i.kindId && !i.kindId.startsWith(otherKindPrefix))
      counts.set(i.kindId, (counts.get(i.kindId) ?? 0) + 1)
  }
  return [...counts.entries()]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([id]) => id)
}

/**
 * Builds 種類を選ぶ: frequent kinds, then the whole list by top level, with その他 last.
 * @param state - Mock state.
 * @param target - The record being edited.
 * @param edit - Its edit (the chosen kind is checked).
 * @param query - What was typed.
 * @returns The sheet.
 */
export function selectKindSheet(
  state: MockState,
  target: RecordTarget,
  edit: RecordEdit,
  query: string,
): KindSheetVM {
  const ctx = contextOf(state, target)
  const current = edit.kindId ?? ctx.kindId
  const q = query.trim()
  const row = (id: string, note?: string): KindRowVM => ({
    id,
    name: kindLabel(id),
    note,
    selected: current === id,
  })
  const listed = kinds.filter((k) => !k.isOther)
  const groups = groupOrder
    .map((g) => {
      const inGroup = listed.filter((k) => k.group === g)
      const rows = inGroup
        .map((k) => {
          if (!q) return row(k.id)
          if (k.name.includes(q)) return row(k.id)
          const sub = k.subKinds.find((s) => s.includes(q))
          if (sub) return row(k.id, `「${sub}」は${k.name}に含まれます`)
          return undefined
        })
        .filter((r): r is KindRowVM => r !== undefined)
      const other = row(`${otherKindPrefix}${g}`)
      return {
        title: g,
        rows: q ? (g.includes(q) ? [...rows, other] : rows) : [...rows, other],
      }
    })
    .filter((g) => g.rows.length > 0)
  const noMatch = q.length > 0 && groups.length === 0
  return {
    query,
    frequent: q ? [] : frequentKinds(state).map((id) => row(id)),
    groups: noMatch
      ? [
          {
            title: 'その他',
            rows: groupOrder.map((g) => row(`${otherKindPrefix}${g}`)),
          },
        ]
      : groups,
    noMatch,
  }
}

/**
 * Builds 食事の分け直し for a kept item.
 * @param state - Mock state.
 * @param target - The record being edited.
 * @param edit - Its edit.
 * @returns The sheet.
 */
export function selectSplitSheet(
  state: MockState,
  target: RecordTarget,
  edit: RecordEdit,
): SplitSheetVM {
  const sorted = [...state.meals].sort((a, b) => a.at.localeCompare(b.at))
  const item =
    target.type === 'item'
      ? state.items.find((i) => i.id === target.itemId)
      : undefined
  const meal = sorted.find((m) => m.id === item?.mealId)
  const index = meal && item ? meal.itemIds.indexOf(item.id) : 0
  const previousMeal =
    index > 0 ? meal : sorted[sorted.findIndex((m) => m.id === meal?.id) - 1]
  const inPrevious = edit.meal ? edit.meal === 'previous' : index > 0
  const others = itemsOf(state, previousMeal)
    .filter((i) => i.id !== item?.id)
    .slice(0, 3)
    .map(thumbOf)
  return {
    options: [
      {
        id: 'previous',
        title: '前の食事に入れる',
        note: previousMeal
          ? `${placeTitle(previousMeal)} · ${clockTime(new Date(previousMeal.at))}から`
          : '今日は、これより前の食事がありません',
        thumbs: others,
        selected: inPrevious,
        disabled: !previousMeal,
      },
      {
        id: 'new',
        title: '新しい食事にする',
        note: 'この品から、別の食事として並びます',
        thumbs: [],
        selected: !inPrevious,
      },
    ],
  }
}

/* ------------------------------------------------------------------ gallery states */

/** Records the gallery adds to show the confirm card's other cases. */
const demoMeals: readonly Meal[] = [
  {
    id: 'demo-dogenzaka',
    at: '2026-11-29T12:40',
    place: { type: 'area', area: '道玄坂' },
    itemIds: ['demo-ramen'],
    mealPhotoIds: ['menu'],
  },
  {
    id: 'demo-home',
    at: '2026-11-29T08:10',
    place: { type: 'home' },
    itemIds: ['demo-toast', 'demo-pasta'],
    mealPhotoIds: [],
  },
]

const demoItems: readonly Item[] = [
  {
    id: 'demo-ramen',
    mealId: 'demo-dogenzaka',
    kindId: 'ramen',
    photoId: 'ramen2',
  },
  {
    id: 'demo-toast',
    mealId: 'demo-home',
    kindId: 'bread',
    photoId: 'bread2',
  },
  {
    id: 'demo-pasta',
    mealId: 'demo-home',
    kindId: 'pasta',
    photoId: 'pasta',
  },
]

/**
 * Adds the gallery's extra records (道玄坂 with several candidate shops, a morning at home).
 * @param state - Mock state.
 * @returns State with the demo records.
 */
export function withRecordDemo(state: MockState): MockState {
  return {
    ...state,
    meals: [...state.meals, ...demoMeals],
    items: [...state.items, ...demoItems],
  }
}

/**
 * Applies actions in order (gallery states: a record kept, the strip's next beat ...).
 * @param state - Mock state.
 * @param actions - What happened.
 * @returns The state after them.
 */
export function play(
  state: MockState,
  actions: readonly MockAction[],
): MockState {
  return actions.reduce(reducer, state)
}

/** The first shot of the session, as the camera keeps it. */
export const keepFirst: MockAction = {
  type: 'keep',
  photoId: 'bread',
  kindId: 'bread',
  name: 'ジャムトースト',
}

/** The second shot of the same meal. */
export const keepSecond: MockAction = {
  type: 'keep',
  photoId: 'coffee2',
  kindId: 'coffee',
  name: 'ブレンド',
}

/** The strip moves to its next beat. */
export const nextBeat: MockAction = { type: 'stripNext' }

/**
 * The id of the item a keep action made (the store names it after the meal and the count).
 * @param state - State after the keep.
 * @returns Item id.
 */
export function lastKeptId(state: MockState): string {
  return state.keptThisSession[state.keptThisSession.length - 1] ?? ''
}

/* ------------------------------------------------------------------ keeping */

/**
 * The keep action for a photo picked from the library.
 * @param photoKey - The photo.
 * @param edit - What was changed in its card.
 * @returns Action for the store.
 */
export function pickedKeepAction(
  photoKey: string,
  edit: RecordEdit,
): MockAction {
  const lib = library.find((l) => l.key === photoKey)
  const name = edit.memo?.split('\n')[0]?.trim()
  return {
    type: 'keep',
    photoId: photoKey,
    kindId: edit.kindId ?? lib?.kindId ?? '',
    name: name || undefined,
  }
}

/**
 * The keep action of 写真なしで残す.
 * @param name - The name typed.
 * @param edit - The kind chosen, if any.
 * @returns Action for the store.
 */
export function noPhotoKeepAction(name: string, edit: RecordEdit): MockAction {
  const n = name.trim()
  return {
    type: 'keep',
    name: n || undefined,
    kindId: edit.kindId ?? kindFromName(n) ?? '',
  }
}

/**
 * The camera for the name photo of a record.
 * @param state - Mock state.
 * @param target - The record.
 * @param edit - Its edit.
 * @returns Camera in name photo mode.
 */
export function selectNamePhotoCamera(
  state: MockState,
  target: RecordTarget,
  edit: RecordEdit,
): CameraVM {
  if (target.type === 'item') {
    const item = state.items.find((i) => i.id === target.itemId)
    const memo = edit.memo ?? item?.name ?? ''
    const name = memo.split('\n')[0] || kindLabel(edit.kindId ?? item?.kindId)
    const camera = selectCamera(state, {
      namePhotoOf: { name, kindId: edit.kindId ?? item?.kindId },
    })
    return {
      ...camera,
      page: {
        label: '名前を読む写真',
        day: todayLine(state),
        title: name,
        prints: item ? [thumbOf(item)] : [],
      },
    }
  }
  const lib =
    target.type === 'picked'
      ? library.find((l) => l.key === target.photoKey)
      : undefined
  return selectCamera(state, {
    namePhotoOf: {
      name: kindLabel(edit.kindId ?? lib?.kindId) || 'この品',
      kindId: edit.kindId ?? lib?.kindId,
    },
  })
}

/* ------------------------------------------------------------------ gallery: long and sparse */

/** A long shop name, to check every place a name appears. */
export const longShopName =
  'ビストロ ヴァン・ナチュール 恵比寿 ガーデンプレイス店'

/** A long item name. */
export const longItemName =
  'ブルゴーニュ ピノ・ノワール ヴィエイユ・ヴィーニュ 2019'

/**
 * Renames the meal made in this session to a long shop name (the store keeps new meals at
 * 喫茶 ゆげ), to check how long names sit in the strip, the sheet and the card.
 * @param state - State after a keep.
 * @returns State with the long name.
 */
export function withLongShop(state: MockState): MockState {
  return {
    ...state,
    meals: state.meals.map((m) =>
      m.id.startsWith('m-new-')
        ? {
            ...m,
            place: {
              type: 'shop',
              shopId: 'vin-ebisu',
              name: longShopName,
              area: '恵比寿',
            },
          }
        : m,
    ),
  }
}

/**
 * Someone at the very start: no records, no achievements yet.
 * @param state - Mock state.
 * @returns The empty album.
 */
export function freshStart(state: MockState): MockState {
  return {
    ...state,
    meals: [],
    items: [],
    achievements: state.achievements.map((a) => ({
      ...a,
      count: 0,
      progressAt: undefined,
      stages: a.stages.map((st) => ({ ...st, unlockedAt: undefined })),
    })),
    rankings: {},
  }
}
