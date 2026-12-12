/**
 * The record area of the mock: what the camera, the preview, the confirm card, the record form
 * (写真を選択 with any number of photos, 写真なしで記録) and their sheets show. Every selector is a pure function of MockState (plus the edit being made, which
 * lives in the route layer's draft until the store can hold it).
 */
import {
  clockTime,
  dayHeading,
  dayId,
  dayNote,
  dayOf,
  dayStartHour,
  type Item,
  type Meal,
  minuteOfDay,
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
  JoinSheetVM,
  JoinVM,
  KindRowVM,
  KindSheetVM,
  PickerVM,
  PlaceNoticeVM,
  PlaceRowVM,
  PlaceSheetVM,
  PreviewPlaceVM,
  PreviewVM,
  RecordFormVM,
  RecordItemAction,
  RecordItemVM,
  RecordMealVM,
  SplitSheetVM,
  TimeSheetVM,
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

/**
 * A place chosen in 場所の変更. A shop's id starts with new: when the person added it by its name
 * (not in the open data).
 */
export type PlaceChoice =
  | {
      readonly type: 'shop'
      readonly shopId: string
      readonly name: string
    }
  | { readonly type: 'home' }
  | { readonly type: 'chosenArea' }

/** What the person changed on one record before the store holds it. */
export interface RecordEdit {
  /** The name typed on the record form. */
  readonly name?: string
  readonly kindId?: string
  readonly place?: PlaceChoice
  readonly memo?: string
  readonly share?: 'self' | 'friends'
  /** Names in 一緒に写っているもの that were made into items. */
  readonly added?: readonly string[]
  /** 食事の分け直し. */
  readonly meal?: 'previous' | 'new'
  /** The time chosen for a kept item on the time sheet (local ISO). */
  readonly time?: string
}

/**
 * Which record a sheet edits: a saved item, a photo from the library, 写真なしで記録, or the shot
 * on the preview (not saved yet).
 */
export type RecordTarget =
  | { readonly type: 'item'; readonly itemId: string }
  | { readonly type: 'picked'; readonly photoKey: string }
  | { readonly type: 'noPhoto' }
  | { readonly type: 'shot' }

/**
 * Reads a target from its route parameter form (item:<id>, picked:<photo>, noPhoto, shot).
 * @param raw - The parameter.
 * @returns The target, or undefined when it cannot be read.
 */
export function parseTarget(raw: string | undefined): RecordTarget | undefined {
  if (!raw) return undefined
  if (raw === 'noPhoto') return { type: 'noPhoto' }
  if (raw === 'shot') return { type: 'shot' }
  if (raw.startsWith('item:')) return { type: 'item', itemId: raw.slice(5) }
  if (raw.startsWith('picked:'))
    return { type: 'picked', photoKey: raw.slice(7) }
  return undefined
}

/**
 * Writes a target as a route parameter.
 * @param t - The target.
 * @returns item:<id>, picked:<photo>, noPhoto, or shot.
 */
export function targetKey(t: RecordTarget): string {
  if (t.type === 'item') return `item:${t.itemId}`
  if (t.type === 'picked') return `picked:${t.photoKey}`
  return t.type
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

/**
 * Names given as examples under the name field, by kind: what a name is like for that plate, in
 * names any shop may use (no product or brand). A kind not listed falls back to its top kind.
 */
const nameExamples: Readonly<Record<string, string>> = {
  coffee: '本日のブレンド、カフェラテ',
  tea: 'ほうじ茶、アールグレイ',
  ramen: '醤油ラーメン、味噌ラーメン',
  udon: 'きつねうどん、釜玉うどん',
  pasta: 'カルボナーラ、ボロネーゼ',
  instant: '醤油味のカップ麺、焼きそば',
  curry: 'チキンカレー、カツカレー',
  donburi: '親子丼、海鮮丼',
  onigiri: '鮭、梅',
  bento: '幕の内弁当、のり弁',
  bread: 'クロワッサン、食パン',
  cake: 'ショートケーキ、チーズケーキ',
  wagashi: '草餅、どら焼き',
  donut: 'オールドファッション、チョコのドーナツ',
  pancake: 'バターと蜂蜜のパンケーキ',
  sushi: '中トロ、玉子',
  sashimi: '本日のお造り、鯛',
  fish: '鯵の塩焼き、ぶりの照り焼き',
  yakitori: 'ねぎま、つくね',
  meat: '豚の生姜焼き、牛ハラミ',
  egg: 'だし巻き、目玉焼き',
  soup: '豚汁、あさりの味噌汁',
  gyoza: '焼き餃子、水餃子',
  pizza: 'マルゲリータ、きのこのピザ',
  french: '鴨のコンフィ、本日の魚料理',
  sake: '純米吟醸、ひやおろし',
  wine: 'ハウスワインの赤、スパークリング',
  whisky: 'シングルモルト、ハイボール',
  cocktail: 'ジントニック、モヒート',
  beer: '生ビール、黒ビール',
}

/** Examples by top kind, for その他の麺 and the like. */
const groupExamples: Readonly<Record<string, string>> = {
  ご飯: '親子丼、焼き鮭定食',
  麺: '醤油ラーメン、ざるそば',
  'パン・菓子': 'クロワッサン、季節のタルト',
  肉: '豚の生姜焼き、牛ハラミ',
  魚: '鯵の塩焼き、本日のお造り',
  卵: 'だし巻き、目玉焼き',
  汁: '豚汁、あさりの味噌汁',
  中華: '麻婆豆腐、焼き餃子',
  粉もの: '豚玉、たこ焼き',
  洋食: 'オムライス、ハンバーグ',
  飲み物: '本日のブレンド、ほうじ茶ラテ',
  酒: '純米吟醸、ハウスワインの赤',
}

/**
 * The examples under the name field for an item.
 * @param kindId - The item's kind (judged from the photo, or chosen), if any.
 * @returns 「例: 」 and names; the general ones when the kind is not known.
 */
export function nameExample(kindId: string | undefined): string {
  const group = kindGroup(kindId)
  const names =
    (kindId && nameExamples[kindId]) ??
    (group && groupExamples[group]) ??
    'だし巻き、本日のブレンド、純米吟醸'
  return `例: ${names}`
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
  pickCake: ['コーヒー'],
}

/**
 * What the camera sees for each shot of the mock session, in order, and the kind the AI judges
 * from it. The photo gives no name: names are typed by the person (the memo's first line).
 */
export const cameraSubjects: ReadonlyArray<{
  readonly photo: string
  readonly kindId: string
}> = [
  { photo: 'bread', kindId: 'bread' },
  { photo: 'coffee2', kindId: 'coffee' },
  { photo: 'donut', kindId: 'donut' },
  { photo: 'fruit', kindId: 'cake' },
]

/**
 * The subject of the next shot.
 * @param state - Mock state.
 * @returns Photo and kind.
 */
export function nextSubject(state: MockState) {
  const n = state.keptThisSession.length % cameraSubjects.length
  return cameraSubjects[n] ?? { photo: 'bread', kindId: 'bread' }
}

/**
 * The kind id of a record whose photo is not judged (写真を AI に送る is off in 設定). The store's
 * keep takes a kind id; an empty one reads as "not decided" everywhere.
 */
export const unreadKind = ''

/**
 * The keep action of 保存 on the preview: the photo, with the kind the AI judges from it (sent
 * only now, so a photo thrown away by 撮り直す is never sent) and no name. With 写真を AI に送る off,
 * the record is saved with only its photo: no kind, no achievements (until one is chosen by hand).
 * The place is the one chosen on the preview, else the one chosen before the camera opened
 * (ここで記録), else the open meal's; a new meal with nothing chosen is at the area.
 * @param state - Mock state.
 * @param sendToAI - Whether photos are sent to the AI (設定).
 * @param opts - The place chosen before the camera opened, and the one chosen on the preview.
 * @returns Action for the store.
 */
export function shutterKeepAction(
  state: MockState,
  sendToAI: boolean,
  opts: { readonly place?: Place; readonly choice?: PlaceChoice } = {},
): MockAction {
  const s = nextSubject(state)
  return {
    type: 'keep',
    photoId: s.photo,
    kindId: sendToAI ? s.kindId : unreadKind,
    ...keepPlace(state, opts.choice, opts.place),
  }
}

/**
 * Where a new record goes: into the open meal (which takes a chosen shop when its own was not
 * decided), or a new meal at the chosen place, at the place chosen before (ここで記録), or where it
 * was made.
 * @param state - Mock state.
 * @param choice - The place chosen in 変更, if any.
 * @param before - The place chosen before recording began (ここで記録), if any.
 * @returns The keep action's place fields.
 */
function keepPlace(
  state: MockState,
  choice?: PlaceChoice,
  before?: Place,
): { readonly place?: Place; readonly placeOfMeal?: Place } {
  const open = openMealFor(state, before)
  const where = shotWhere(state, before)
  const chosen = choice
    ? placeOfChoice(choice, areaOf(where) ?? mockArea)
    : undefined
  const joins = open !== undefined && (!choice || !splitsFrom(open, choice))
  if (joins) return { placeOfMeal: chosen }
  return { place: chosen ?? before ?? placeOfWhere(where) }
}

/**
 * A meal's place as a choice in 場所の変更 (ここで記録 starts with it chosen).
 * @param place - The place.
 * @returns The choice, or undefined for an area (nothing was chosen there).
 */
export function choiceOfPlace(place: Place): PlaceChoice | undefined {
  if (place.type === 'shop')
    return { type: 'shop', shopId: place.shopId, name: place.name }
  if (place.type === 'home') return { type: 'home' }
  if (place.type === 'chosenArea') return { type: 'chosenArea' }
  return undefined
}

/* ------------------------------------------------------------------ places */

/** A shop near where the record was made. */
interface NearbyShop {
  readonly id: string
  readonly name: string
  /** 業種, in the words of the map provider. */
  readonly trade: string
  readonly meters: number
  /** Kinds the trade fits (for ordering). */
  readonly fits: readonly string[]
}

/**
 * Shops around the places the mock knows. Whether one was visited is read from the records
 * (visitsOf), so a shop becomes 以前記録した店 once a meal is saved there.
 */
const nearby: Readonly<Record<string, readonly NearbyShop[]>> = {
  西荻窪: [
    {
      id: 'yuge',
      name: '喫茶 ゆげ',
      trade: '喫茶',
      meters: 5,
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
      id: 'mugi',
      name: 'ベーカリー むぎ',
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

/** The area the mock person is in when no meal is open: near home and 喫茶 ゆげ. */
const mockArea = '西荻窪'

/**
 * The meals saved at a shop, newest first, and a photo from the newest (以前記録した店).
 * @param state - Mock state.
 * @param shopId - The shop.
 * @returns How many meals, and the photo.
 */
function visitsOf(
  state: MockState,
  shopId: string,
): { readonly count: number; readonly photo?: Photo } {
  const meals = state.meals
    .filter((m) => m.place.type === 'shop' && m.place.shopId === shopId)
    .sort((a, b) => b.at.localeCompare(a.at))
  const photoId = meals
    .flatMap((m) => m.itemIds)
    .map((id) => state.items.find((i) => i.id === id)?.photoId)
    .find(Boolean)
  return { count: meals.length, photo: photoId ? photos[photoId] : undefined }
}

/**
 * Orders candidates by whether they were visited, by nearness, and by whether the trade fits the
 * kind. Distance alone does not put the right shop first where shops stand close together.
 * @param state - Mock state (the visits).
 * @param shops - Candidates.
 * @param kindId - The kind the AI gave.
 * @returns Shops, best first.
 */
function rank(
  state: MockState,
  shops: readonly NearbyShop[],
  kindId: string | undefined,
): NearbyShop[] {
  const score = (s: NearbyShop) =>
    s.meters -
    (visitsOf(state, s.id).count > 0 ? 40 : 0) -
    (kindId && s.fits.includes(kindId) ? 120 : 0)
  return [...shops].sort((a, b) => score(a) - score(b))
}

/**
 * A row note for a nearby shop: 20 m · 焼鳥 (with the times recorded there for a visited one).
 * @param s - The shop.
 * @param visits - Meals saved there.
 * @returns Note.
 */
function shopNote(s: NearbyShop, visits: number): string {
  return [visits > 0 ? `${visits}回` : '', `${s.meters} m`, s.trade]
    .filter(Boolean)
    .join(' · ')
}

/**
 * The shops recorded before around an area, most visited first (以前記録した店).
 * @param state - Mock state.
 * @param area - Where the photo was taken.
 * @returns Shops with their visits.
 */
function visitedNear(
  state: MockState,
  area: string,
): {
  readonly shop: NearbyShop
  readonly count: number
  readonly photo?: Photo
}[] {
  return (nearby[area] ?? [])
    .map((shop) => ({ shop, ...visitsOf(state, shop.id) }))
    .filter((v) => v.count > 0)
    .sort((a, b) => b.count - a.count || a.shop.meters - b.shop.meters)
}

/** Where a record was made, for its place field and its sheet. */
export type Where =
  | { readonly type: 'shop'; readonly name: string; readonly area: string }
  | { readonly type: 'area'; readonly area: string }
  | { readonly type: 'home' }
  | { readonly type: 'chosenArea'; readonly area: string }
  /** No location (a screenshot, a photo someone sent, location off). */
  | { readonly type: 'none' }

/**
 * A meal's place in the record area's terms.
 * @param p - The place.
 * @returns Where.
 */
function whereOfPlace(p: Place): Where {
  if (p.type === 'shop') return { type: 'shop', name: p.name, area: p.area }
  if (p.type === 'home') return { type: 'home' }
  if (p.type === 'chosenArea') return { type: 'chosenArea', area: p.area }
  return { type: 'area', area: p.area }
}

/**
 * Where a meal is.
 * @param meal - The meal.
 * @returns Its place in the record area's terms.
 */
function whereOf(meal: Meal | undefined): Where {
  if (!meal) return { type: 'shop', name: '喫茶 ゆげ', area: '西荻窪' }
  return whereOfPlace(meal.place)
}

/**
 * The area of a place, when it has one.
 * @param where - The place.
 * @returns The area (道玄坂), or undefined at home or with no location.
 */
function areaOf(where: Where): string | undefined {
  return where.type === 'shop' ||
    where.type === 'area' ||
    where.type === 'chosenArea'
    ? where.area
    : undefined
}

/**
 * The place a new meal gets when nothing was chosen.
 * @param where - Where the photo was taken.
 * @returns The place (the area with no location: the mock's store needs one).
 */
function placeOfWhere(where: Where): Place {
  if (where.type === 'shop')
    return {
      type: 'shop',
      shopId: nearbyIdOf(where.name) ?? where.name,
      name: where.name,
      area: where.area,
    }
  if (where.type === 'home') return { type: 'home' }
  if (where.type === 'chosenArea')
    return { type: 'chosenArea', area: where.area }
  return { type: 'area', area: areaOf(where) ?? mockArea }
}

/**
 * The id of a nearby shop by its name.
 * @param name - The shop's name.
 * @returns Its id, if the mock knows it.
 */
function nearbyIdOf(name: string): string | undefined {
  return Object.values(nearby)
    .flat()
    .find((s) => s.name === name)?.id
}

/**
 * The place a choice in 変更 gives the meal.
 * @param choice - What was chosen.
 * @param area - Where the photo was taken.
 * @returns The meal's place.
 */
export function placeOfChoice(choice: PlaceChoice, area: string): Place {
  if (choice.type === 'home') return { type: 'home' }
  if (choice.type === 'chosenArea') return { type: 'chosenArea', area }
  return { type: 'shop', shopId: choice.shopId, name: choice.name, area }
}

/**
 * What a chosen shop is, under its name: 追加した店.
 * @param shopId - The chosen shop's id.
 * @returns Note, or undefined for a shop from the open data.
 */
function choiceNote(shopId: string): string | undefined {
  if (shopId.startsWith('new:')) return '追加した店'
  return undefined
}

/**
 * Whether choosing a place takes the record out of the open meal into a new one (はしご). A meal
 * whose shop was not decided takes the chosen shop instead, for all of its items.
 * @param meal - The open meal.
 * @param choice - What was chosen.
 * @returns True when a new meal starts.
 */
function splitsFrom(meal: Meal, choice: PlaceChoice): boolean {
  const p = meal.place
  if (p.type === 'area') return false
  if (choice.type === 'shop')
    return !(p.type === 'shop' && p.shopId === choice.shopId)
  return choice.type !== p.type
}

/**
 * The meal the next record joins: the open meal, unless a place was chosen before the camera
 * opened (ここで記録) and the open meal is somewhere else.
 * @param state - Mock state.
 * @param place - The place chosen before, if any.
 * @returns The meal, or undefined for a new one.
 */
function openMealFor(state: MockState, place?: Place): Meal | undefined {
  const open = currentMeal(state)
  return open && (!place || samePlace(open.place, place)) ? open : undefined
}

/**
 * Where the shot is: the open meal's place, the place chosen before the camera opened, or the
 * area the mock person is in.
 * @param state - Mock state.
 * @param place - The place chosen before (ここで記録).
 * @param here - Where the photo was taken when no meal is open (the gallery sets it).
 * @returns Where.
 */
function shotWhere(state: MockState, place?: Place, here?: Where): Where {
  if (place) return whereOfPlace(place)
  const open = openMealFor(state)
  if (open) return whereOf(open)
  return here ?? { type: 'area', area: mockArea }
}

/** Options the gallery uses to show the moments before AI and the location answer. */
export interface ConfirmOptions {
  /**
   * pending: just saved, still being judged. offline: no signal yet. off: 写真を AI に送る is off
   * in 設定, so nothing is judged and the kind is chosen by hand.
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
      note: choiceNote(choice.shopId) ?? '選択しました',
    }
  if (choice?.type === 'home') return { value: '家', note: '選択しました' }
  if (choice?.type === 'chosenArea')
    return { value: areaOf(where) ?? mockArea, note: '選択しました' }
  // Says why nothing came in, as the preview says 場所なし: pressing the field searches by name.
  if (opts.noLocation || where.type === 'none')
    return {
      value: '場所なし',
      placeholder: true,
      note: 'この写真には位置情報がありません',
    }
  if (opts.ai === 'pending') return { value: '推定中', pending: true }
  if (opts.ai === 'offline') {
    const area = areaOf(where) ?? mockArea
    return {
      value: area,
      pending: true,
      note: '電波が戻ったら、近くの店を表示します',
    }
  }
  if (where.type === 'shop')
    return { value: where.name, note: `${where.area} · 自動入力されました` }
  if (where.type === 'home') return { value: '家' }
  if (where.type === 'chosenArea') return { value: where.area }
  // The area in the shop's ink, with no count and no guess: pressing the field chooses.
  return { value: where.area }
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
      note: '写真を AI に送らない設定のため、自動入力されません',
    }
  if (opts.ai === 'pending')
    return { value: '判定中', pending: true, note: 'まもなく自動入力されます' }
  if (opts.ai === 'offline')
    return {
      value: '電波が戻ったら判定します',
      pending: true,
      note: '記録は保存してあります',
    }
  if (aiKind)
    return {
      value: kindLabel(aiKind),
      note: from === 'name' ? '名前から推定しました' : '自動入力されました',
    }
  // Empty: only the placeholder. A note says how a value came in, not that a field may be left.
  return { value: '種類を選ぶ', placeholder: true }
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
 * @param place - The place chosen before the camera opened (ここで記録), if any.
 * @returns いまの食事 (with its prints) or 新しい食事 (at the chosen place).
 */
export function selectJoin(state: MockState, place?: Place): JoinVM {
  const current = currentMeal(state)
  if (!current || (place && !samePlace(current.place, place)))
    return {
      label: '新しい食事',
      title: place ? placeName(place) : undefined,
    }
  return {
    label: 'いまの食事',
    title: placeTitle(current),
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
 * @param opts - Permission, the lock screen, or the place chosen before it opened.
 * @returns The camera.
 */
export function selectCamera(
  state: MockState,
  opts: {
    readonly permission?: 'granted' | 'denied'
    readonly locked?: boolean
    readonly lockedKept?: boolean
    /** The place chosen before the camera opened (ここで記録 on その場所の食事). */
    readonly place?: Place
  } = {},
): CameraVM {
  const permission = opts.permission ?? 'granted'
  const subject = nextSubject(state)
  return {
    join: opts.locked ? { label: 'ロック中' } : selectJoin(state, opts.place),
    preview: photos[subject.photo] ?? photoFallback(),
    permission,
    locked: opts.locked,
    keptStamp: opts.lockedKept ? stampDateOf(state.now) : undefined,
    page: opts.locked ? undefined : cameraPage(state, opts.place),
  }
}

/* ------------------------------------------------------------------ preview */

/** What the gallery sets to show the preview's other cases. */
export interface PreviewOptions {
  /** Where the photo was taken when no meal is open (default: the mock's area, 西荻窪). */
  readonly here?: Where
  /** Home is not remembered yet: the place line adds how to choose 家. */
  readonly homeUnknown?: boolean
  /** Shot from the lock screen. */
  readonly locked?: boolean
}

/**
 * The place line of the preview.
 * @param where - Where the photo was taken (or the open meal's place).
 * @param choice - What was chosen in 変更, if anything.
 * @param opts - Home not remembered yet.
 * @returns The line.
 */
function previewPlace(
  where: Where,
  choice: PlaceChoice | undefined,
  opts: PreviewOptions,
): PreviewPlaceVM {
  const area = areaOf(where)
  if (choice?.type === 'shop')
    return { name: choice.name, note: choiceNote(choice.shopId) }
  if (choice?.type === 'home') return { name: '家' }
  // The area itself, chosen: no shop is put on the meal (an office over a café).
  if (choice?.type === 'chosenArea') return { name: area ?? mockArea }
  if (where.type === 'shop') return { name: where.name }
  if (where.type === 'home') return { name: '家' }
  if (where.type === 'chosenArea') return { name: where.area }
  if (where.type === 'none') return { name: '場所なし', none: true }
  return {
    name: where.area,
    hint: opts.homeUnknown ? '家なら、押して「家」を選べます。' : undefined,
  }
}

/**
 * The preview after the shutter.
 * @param state - Mock state.
 * @param opts - The place chosen before the camera opened (ここで記録), the one chosen on the
 *   preview, and the gallery's cases.
 * @returns The preview.
 */
export function selectPreview(
  state: MockState,
  opts: PreviewOptions & {
    readonly place?: Place
    readonly choice?: PlaceChoice
  } = {},
): PreviewVM {
  const subject = nextSubject(state)
  const open = opts.locked ? undefined : openMealFor(state, opts.place)
  const where = opts.locked
    ? (opts.here ?? { type: 'area' as const, area: mockArea })
    : shotWhere(state, opts.place, opts.here)
  const choice = opts.choice
  const joins = open !== undefined && !(choice && splitsFrom(open, choice))
  const prints = open ? itemsOf(state, open) : []
  const place = opts.locked
    ? // Provisional (recording.md 決めていないこと): the place is chosen after unlocking.
      {
        name: previewPlace(where, undefined, {}).name,
        note: 'ロックを解除すると、場所を選べます',
      }
    : previewPlace(where, choice, opts)
  return {
    photo: photos[subject.photo] ?? photoFallback(),
    join: opts.locked
      ? { label: 'ロック中' }
      : joins
        ? { label: 'いまの食事に足す', title: `${prints.length + 1}品目` }
        : { label: '新しい食事' },
    place,
    locked: opts.locked,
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

/** How far apart records may be and still be one meal (the open meal of the mock is the same). */
const mealSpanMs = 90 * 60 * 1000

/**
 * The meal a kept item is in, as the card's pill says it: 喫茶 ゆげ. The time is not in the pill:
 * the 時刻 field under the photo has it. 新しい食事 only when the item is being split off (分け直し,
 * another shop chosen, or a time chosen away from the rest of its meal); a time near another meal
 * at the same place moves it there, as meals are grouped by time and place.
 * @param state - Mock state.
 * @param item - The item.
 * @param meal - The meal the item is in.
 * @param edit - The edit (分け直し, the time chosen).
 * @param sameShop - Whether the chosen place keeps the meal's shop.
 * @returns Label.
 */
function mealLabel(
  state: MockState,
  item: Item,
  meal: Meal | undefined,
  edit: RecordEdit,
  sameShop: boolean,
): string {
  if (edit.meal === 'new') return '新しい食事'
  if (!sameShop && edit.meal !== 'previous') return '新しい食事'
  const index = meal?.itemIds.indexOf(item.id) ?? 0
  const sorted = [...state.meals].sort((a, b) => a.at.localeCompare(b.at))
  const earlier = sorted[sorted.findIndex((m) => m.id === meal?.id) - 1]
  const target = edit.meal === 'previous' && index <= 0 ? earlier : meal
  if (!target) return '新しい食事'
  if (edit.time && !edit.meal) {
    const at = new Date(edit.time).getTime()
    const alone = target.itemIds.every((id) => id === item.id)
    const away = Math.abs(at - new Date(target.at).getTime()) > mealSpanMs
    if (!alone && away) {
      const near = state.meals.find(
        (m) =>
          m.id !== target.id &&
          samePlace(m.place, target.place) &&
          Math.abs(at - new Date(m.at).getTime()) <= mealSpanMs,
      )
      return near ? placeTitle(near) : '新しい食事'
    }
  }
  return placeTitle(target)
}

/**
 * The time field of a kept item: when the photo was taken, else when it was recorded, until a
 * time is chosen. The mock keeps one time per meal, so an item shows its meal's.
 * @param at - The item's time.
 * @param edit - The edit (the time chosen).
 * @param hasPhoto - Whether the item has a photo.
 * @returns Field.
 */
function timeField(at: Date, edit: RecordEdit, hasPhoto: boolean): FieldVM {
  if (edit.time) return { value: clockTime(at), note: '選択しました' }
  return {
    value: clockTime(at),
    note: hasPhoto ? '写真を撮った時刻です' : '記録した時刻です',
  }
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
  const memo = edit.memo ?? [item.name, item.memo].filter(Boolean).join('\n')
  const where = whereOf(meal)
  const sameShop =
    !edit.place ||
    (edit.place.type === 'shop' &&
      where.type === 'shop' &&
      edit.place.name === where.name)
  const t = dayOf(new Date(state.now))
  const at = new Date(edit.time ?? meal?.at ?? state.now)
  const unread = opts.ai === 'off' && !item.kindId
  return {
    title: item.name ?? kindLabel(item.kindId),
    kindGroup: kindGroup(edit.kindId ?? item.kindId),
    // The date under the print, like an album caption (the 時刻 field has the time).
    when: dayNote(dayOf(at), t),
    photo: item.photoId ? photos[item.photoId] : undefined,
    crop: item.crop,
    meal: mealLabel(state, item, meal, edit, sameShop),
    // Nothing is judged from a photo that was not sent: no other things in it.
    alsoIn: unread ? [] : alsoInOf(item.photoId, edit),
    kind: kindField(item.kindId || undefined, edit.kindId, opts),
    place: placeField(where, edit.place, opts),
    time: timeField(at, edit, item.photoId !== undefined),
    // A kept meal may already be shown to friends (the meals they answered).
    share: shareField(
      edit.share ?? (meal ? initialShareOf(meal.id) : 'self'),
      opts,
    ),
    memo,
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
  /** The photo it looks like (the same plate taken twice): the device finds it on its own. */
  readonly similarTo?: string
}

const atHome: Where = { type: 'home' }
const noLocation: Where = { type: 'none' }
const curryShop: Where = {
  type: 'shop',
  name: 'カレー食堂 ハル',
  area: '西荻窪',
}
const cafeShop: Where = {
  type: 'shop',
  name: 'カフェ こもれび',
  area: '吉祥寺',
}
const dogenzaka: Where = { type: 'area', area: '道玄坂' }

/**
 * The device library the picker shows. A week of a camera roll: shops found from where it was
 * taken, areas with no shop, home, photos with no location (sent by someone), one whose kind cannot
 * be judged, one taken at a meal already recorded, two of the same plate, and one photo HINAMI
 * already holds (the OS picker cannot leave it out).
 */
const library: readonly LibraryPhoto[] = [
  { key: 'pickToast', at: '2026-11-29T07:48', where: atHome, kindId: 'bread' },
  {
    key: 'pickCoffee',
    at: '2026-11-29T07:50',
    where: atHome,
    kindId: 'coffee',
  },
  // Already in HINAMI (喫茶 ゆげ this morning): the picker shows it all the same.
  {
    key: 'coffee3',
    at: '2026-11-29T09:12',
    where: { type: 'shop', name: '喫茶 ゆげ', area: '西荻窪' },
    kindId: 'coffee',
  },
  {
    key: 'pickCurry',
    at: '2026-11-29T12:40',
    where: curryShop,
    kindId: 'curry',
  },
  {
    key: 'pickLaksa',
    at: '2026-11-29T12:46',
    where: curryShop,
    kindId: `${otherKindPrefix}麺`,
  },
  // Sent by someone: no location, and a bowl the AI cannot name.
  { key: 'pickYogurt', at: '2026-11-28T08:20', where: noLocation },
  // Taken at 酒処 蔵や, whose dinner is already recorded: it goes into that meal.
  {
    key: 'pickGyoza',
    at: '2026-11-28T20:15',
    where: { type: 'shop', name: '酒処 蔵や', area: '神楽坂' },
    kindId: 'gyoza',
  },
  {
    key: 'pickCocktail',
    at: '2026-11-28T22:10',
    where: dogenzaka,
    kindId: 'cocktail',
  },
  {
    key: 'pickMartini',
    at: '2026-11-28T22:45',
    where: dogenzaka,
    kindId: 'cocktail',
  },
  { key: 'pickCake', at: '2026-11-27T15:30', where: cafeShop, kindId: 'cake' },
  {
    key: 'pickCake2',
    at: '2026-11-27T15:31',
    where: cafeShop,
    kindId: 'cake',
    similarTo: 'pickCake',
  },
  {
    key: 'pickLatte',
    at: '2026-11-27T15:33',
    where: cafeShop,
    kindId: 'coffee',
  },
  {
    key: 'pickSteak',
    at: '2026-11-26T20:05',
    where: noLocation,
    kindId: 'meat',
  },
  {
    key: 'pickWine',
    at: '2026-11-26T20:12',
    where: noLocation,
    kindId: 'wine',
  },
  // A late bowl after バー 月 (recorded): no shop found, only the area.
  {
    key: 'pickRamen',
    at: '2026-11-25T23:30',
    where: { type: 'area', area: '銀座' },
    kindId: 'ramen',
  },
  {
    key: 'pickSashimi',
    at: '2026-11-25T19:10',
    where: { type: 'shop', name: '魚と酒 しお', area: '中目黒' },
    kindId: 'sashimi',
  },
  {
    key: 'pickKeema',
    at: '2026-11-22T19:20',
    where: { type: 'area', area: '渋谷' },
    kindId: 'curry',
  },
  { key: 'pickToast2', at: '2026-11-23T08:10', where: atHome, kindId: 'bread' },
  {
    key: 'pickSushi',
    at: '2026-11-23T12:30',
    where: { type: 'shop', name: '鮨 なぎさ', area: '銀座' },
    kindId: 'sushi',
  },
]

/**
 * The words of the × confirmation of a kept item's card, or undefined when × can close at once.
 * @param memoChanged - Whether a memo was written in this card.
 * @returns Dialog, or undefined.
 */
export function closeDialogFor(
  memoChanged: boolean,
): CloseDialogVM | undefined {
  if (!memoChanged) return undefined
  return {
    title: '書いたメモを消して閉じますか？',
    body: 'メモだけが消えます。記録はそのまま残ります。',
    discard: 'メモを消して閉じる',
    keep: '書き続ける',
  }
}

/* ------------------------------------------------------------------ picker */

/**
 * Builds the photo picker stand-in: the library by day. Photos HINAMI already holds are shown too,
 * as the OS picker shows them (it cannot leave single photos out); the record form tells them.
 * @param state - Mock state.
 * @param selected - Picked photo keys in the order they were tapped.
 * @returns The picker.
 */
export function selectPicker(
  state: MockState,
  selected: readonly string[],
): PickerVM {
  const t = dayOf(new Date(state.now))
  const byDay = new Map<string, LibraryPhoto[]>()
  for (const l of [...library].sort((a, b) => b.at.localeCompare(a.at))) {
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

/* ------------------------------------------------------------------ record form */

/** How the person regrouped the photos on the record form before saving. */
export interface Regrouping {
  /** Photos taken out (外す): not saved; 戻す puts them back. */
  readonly removed: readonly string[]
  /**
   * Photos joined to another item (ほかの品とまとめる), by the photo of the item they join: the
   * same plate shot twice, a bottle and its glass. Taken in any order, anywhere on the page.
   */
  readonly joins: Readonly<Record<string, string>>
  /** Photos a new meal starts at (ここから新しい食事にする). */
  readonly cuts: readonly string[]
  /** Meals joined to the meal before them (前の食事とまとめる), by their first photo. */
  readonly joined: readonly string[]
}

/** Nothing regrouped. */
export const noRegrouping: Regrouping = {
  removed: [],
  joins: {},
  cuts: [],
  joined: [],
}

/** The draft key of the one item of 写真なしで記録. */
export const noPhotoKey = 'noPhoto'

/**
 * Where the record form starts: at a place chosen before (ここで記録), or in a recorded meal it
 * adds to (品を足す on that meal). Neither: the photos fall into meals by when and where they were
 * taken, and 写真なしで記録 goes to the open meal.
 */
export interface FormStart {
  readonly place?: Place
  /** Everything recorded goes into this meal, at its time and place. */
  readonly meal?: Meal
}

/**
 * The capsule of a recorded meal the form adds to: いまの食事 while it is open, else the day with
 * 足す (昨日の食事に足す).
 * @param state - Mock state.
 * @param meal - The recorded meal.
 * @returns The capsule.
 */
function recordedJoin(state: MockState, meal: Meal): JoinVM {
  if (meal.id === currentMeal(state)?.id) return { label: 'いまの食事' }
  const day = dayHeading(dayOf(new Date(meal.at)), dayOf(new Date(state.now)))
  return { label: `${day}の食事に足す` }
}

/**
 * The place of a recorded meal at the head of the form: it is the meal's, so it is only read
 * (it is changed on the meal, 編集する). A shop says its area under it, as 食事の詳細 does.
 * @param meal - The recorded meal.
 * @returns The place.
 */
function recordedPlace(meal: Meal): FieldVM {
  return {
    value: placeTitle(meal),
    note: meal.place.type === 'shop' ? meal.place.area : undefined,
  }
}

/** One item of a meal on the record form: a photo and the photos folded into it. */
interface FormItem {
  readonly photo: LibraryPhoto
  readonly more: LibraryPhoto[]
  /** The meal HINAMI already holds the photo in. */
  readonly keptIn?: Meal
}

/** One meal on the record form, as the photos fall into it. */
interface FormMeal {
  readonly first: LibraryPhoto
  readonly items: FormItem[]
  /** Where it is: where the photos were taken, or the place chosen for the meal. */
  readonly where: Where
  /** The recorded meal the items go into, if any. */
  readonly recorded?: Meal
}

/**
 * Whether two photos were taken at the same place, as the camera roll tells it.
 * @param a - One place.
 * @param b - The other.
 * @returns True when they are the same.
 */
function sameWhere(a: Where, b: Where): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/**
 * Where a place chosen in 場所の変更 is, in the record area's terms.
 * @param choice - What was chosen.
 * @param where - Where the photo was taken (its area is kept).
 * @returns Where.
 */
function whereOfChoice(choice: PlaceChoice, where: Where): Where {
  if (choice.type === 'home') return atHome
  const area = areaOf(where) ?? mockArea
  if (choice.type === 'chosenArea') return { type: 'chosenArea', area }
  return { type: 'shop', name: choice.name, area }
}

/**
 * Whether a recorded meal's place is where a photo was taken.
 * @param p - The meal's place.
 * @param w - Where the photo was taken.
 * @returns True when they are the same place (never for a photo with no location).
 */
function placeIs(p: Place, w: Where): boolean {
  if (w.type === 'shop') return p.type === 'shop' && p.name === w.name
  if (w.type === 'home') return p.type === 'home'
  if (w.type === 'none') return false
  return (p.type === 'area' || p.type === 'chosenArea') && p.area === w.area
}

/**
 * The meal HINAMI already holds a photo in.
 * @param state - Mock state.
 * @param key - The photo.
 * @returns The meal, or undefined when the photo is not recorded.
 */
function keptMealOf(state: MockState, key: string): Meal | undefined {
  const item = state.items.find((i) => i.photoId === key)
  return item ? state.meals.find((m) => m.id === item.mealId) : undefined
}

/**
 * The item a photo was joined to (ほかの品とまとめる), following joins made one on another (a photo
 * joined to a photo that was joined on). A join to a photo that cannot take it (not on the page,
 * already recorded) ends there, and a loop leaves the photo an item of its own.
 * @param key - The photo.
 * @param joins - The joins, by photo.
 * @param open - Whether a photo can take others.
 * @returns The photo of the item it ends in, or undefined when it is an item of its own.
 */
function joinRootOf(
  key: string,
  joins: Readonly<Record<string, string>>,
  open: (key: string) => boolean,
): string | undefined {
  let at = key
  const seen = new Set([key])
  for (;;) {
    const next = joins[at]
    if (!next || !open(next)) break
    if (seen.has(next)) return undefined
    seen.add(next)
    at = next
  }
  return at === key ? undefined : at
}

/**
 * Puts the picked photos into meals, as 日々 groups records: a photo joins the meal of the photo
 * taken before it when it was taken at the same place within the span of one meal. The person can
 * cut a meal in two, join it to the one before, and join a photo to any other item (its photo then
 * stands under that item's, and the meals are made of the items' own photos). A meal
 * goes into a recorded meal when one of its photos is already in it, or when the recorded meal is
 * at the same place within the span of one meal. Added to a recorded meal (品を足す), every photo
 * goes into that meal, whenever and wherever it was taken: the person chose the meal.
 * @param state - Mock state.
 * @param keys - The photos picked.
 * @param edits - The edits (a meal's place is chosen on its first photo).
 * @param regroup - What the person regrouped.
 * @param into - The recorded meal everything goes into, if any.
 * @returns Meals, oldest first, each with its items in the order they were taken.
 */
function formMealsOf(
  state: MockState,
  keys: readonly string[],
  edits: Readonly<Record<string, RecordEdit>>,
  regroup: Regrouping,
  into?: Meal,
): FormMeal[] {
  const picked = library
    .filter((l) => keys.includes(l.key))
    .sort((a, b) => a.at.localeCompare(b.at))
  const keptOf = new Map(picked.map((l) => [l.key, keptMealOf(state, l.key)]))
  const joinedTo = new Map<string, string>()
  for (const l of picked) {
    const root = joinRootOf(l.key, regroup.joins, (k) =>
      Boolean(keys.includes(k) && !keptOf.get(k)),
    )
    if (root && !keptOf.get(l.key)) joinedTo.set(l.key, root)
  }
  const heads = picked.filter((l) => !joinedTo.has(l.key))
  const groups: LibraryPhoto[][] = into && heads.length > 0 ? [heads] : []
  for (const l of into ? [] : heads) {
    const group = groups[groups.length - 1]
    const last = group?.[group.length - 1]
    const near =
      last !== undefined &&
      sameWhere(last.where, l.where) &&
      new Date(l.at).getTime() - new Date(last.at).getTime() <= mealSpanMs
    const together =
      !regroup.cuts.includes(l.key) && (near || regroup.joined.includes(l.key))
    if (group && together) group.push(l)
    else groups.push([l])
  }
  return groups.flatMap((list) => {
    const first = list[0]
    if (!first) return []
    const items: FormItem[] = list.map((l) => ({
      photo: l,
      more: picked.filter((p) => joinedTo.get(p.key) === l.key),
      keptIn: keptOf.get(l.key),
    }))
    if (into) return [{ first, items, where: whereOf(into), recorded: into }]
    const choice = edits[`picked:${first.key}`]?.place
    const where = choice ? whereOfChoice(choice, first.where) : first.where
    const at = new Date(first.at).getTime()
    const recorded =
      items.find((i) => i.keptIn)?.keptIn ??
      state.meals.find(
        (m) =>
          placeIs(m.place, where) &&
          Math.abs(new Date(m.at).getTime() - at) <= mealSpanMs,
      )
    return [{ first, items, where, recorded }]
  })
}

/**
 * Which meal a meal of the record form is, as its capsule says it: 新しい食事 for today's photos,
 * the day before it for an older one (昨日の新しい食事, 11月27日の新しい食事), and, going into a
 * recorded meal, that meal with its last prints (いまの食事, 昨日の食事に足す). Holding only
 * photos already recorded, it names the meal they are in (今日の食事).
 * @param state - Mock state.
 * @param meal - The meal on the form.
 * @param saving - Whether anything of it will be saved.
 * @returns The capsule.
 */
function formJoin(state: MockState, meal: FormMeal, saving: boolean): JoinVM {
  const t = dayOf(new Date(state.now))
  const recorded = meal.recorded
  if (recorded) {
    // The place is on the line under the capsule, and the capsule says which meal in words only.
    if (saving) return recordedJoin(state, recorded)
    return { label: `${dayHeading(dayOf(new Date(recorded.at)), t)}の食事` }
  }
  const day = dayHeading(dayOf(new Date(meal.first.at)), t)
  return { label: day === '今日' ? '新しい食事' : `${day}の新しい食事` }
}

/**
 * One item of the record form with a photo.
 * @param state - Mock state.
 * @param item - The item.
 * @param cuttable - A new meal can start from it (not the first of its meal, nor in a meal the
 *   form adds to).
 * @param open - The photos of the items on the page that can take it (to be saved), in any meal.
 * @param edits - The edits (the name typed, the kind chosen).
 * @param regroup - What the person regrouped.
 * @returns The item, with ask left off (the form sets it).
 */
function formItem(
  state: MockState,
  item: FormItem,
  cuttable: boolean,
  open: ReadonlySet<string>,
  edits: Readonly<Record<string, RecordEdit>>,
  regroup: Regrouping,
): RecordItemVM {
  const l = item.photo
  const edit = edits[`picked:${l.key}`] ?? {}
  const name = edit.name ?? ''
  const guessed = name.trim() ? kindFromName(name) : undefined
  const kindId = edit.kindId ?? l.kindId ?? guessed
  const actions: RecordItemAction[] = []
  const others = [...open].filter((k) => k !== l.key)
  if (!item.keptIn) {
    if (others.length > 0) actions.push('join')
    if (cuttable) actions.push('cut')
    if (item.more.length > 0) actions.push('unfold')
    // 外す (not saving this photo) is in the menu too, last: it is undone from the row it leaves.
    actions.push('remove')
  }
  // A photo much like another on the page (the same plate shot twice) says so wherever that one is.
  const like =
    !item.keptIn && l.similarTo && others.includes(l.similarTo)
      ? l.similarTo
      : undefined
  return {
    key: l.key,
    photo: photos[l.key] ?? photoFallback(),
    more: item.more.map((m) => ({
      key: m.key,
      photo: photos[m.key] ?? photoFallback(),
    })),
    name,
    ask: false,
    kind: kindField(
      l.kindId ?? guessed,
      edit.kindId,
      {},
      l.kindId ? 'photo' : 'name',
    ),
    previous: previousOf(state, name, l.at),
    slipName: name.trim() || kindLabel(kindId),
    kindGroup: kindGroup(kindId),
    example: nameExample(kindId),
    removed: regroup.removed.includes(l.key),
    keptIn: item.keptIn?.id,
    similar: like
      ? { key: like, photo: photos[like] ?? photoFallback() }
      : undefined,
    actions,
  }
}

/**
 * Whether an item of the record form will be saved.
 * @param i - The item.
 * @returns True unless it was taken out or is already recorded.
 */
function saving(i: RecordItemVM): boolean {
  return !i.removed && i.keptIn === undefined
}

/**
 * Builds the record form: one page for any number of photos picked and for 写真なしで記録. The
 * photos fall into meals by when and where they were taken, newest meal first, each meal with its
 * place at its head and its items in the order they were taken; the question (何を口にしましたか？)
 * stands on the next name to write only. Without a photo, the page holds one item whose name is set
 * in the photo's place.
 * @param state - Mock state.
 * @param keys - The photos picked, none for 写真なしで記録.
 * @param edits - The edits by draft key (picked:<photo>, noPhoto).
 * @param regroup - What the person regrouped on the page.
 * @param start - The place chosen before (ここで記録) or the meal added to (品を足す), if any.
 * @returns The form, or undefined when none of the photos is known.
 */
export function selectRecordForm(
  state: MockState,
  keys: readonly string[],
  edits: Readonly<Record<string, RecordEdit>> = {},
  regroup: Regrouping = noRegrouping,
  start: FormStart = {},
): RecordFormVM | undefined {
  if (keys.length === 0)
    return noPhotoForm(state, edits[noPhotoKey] ?? {}, start)
  const formMeals = formMealsOf(state, keys, edits, regroup, start.meal)
  if (formMeals.length === 0) return undefined
  // A meal of photos already recorded is that recorded meal: nothing is joined to it or from it.
  const keptOnlyAt = formMeals.map((m) => m.items.every((i) => i.keptIn))
  const open = new Set(
    formMeals.flatMap((m) =>
      m.items
        .filter((i) => !i.keptIn && !regroup.removed.includes(i.photo.key))
        .map((i) => i.photo.key),
    ),
  )
  const meals: RecordMealVM[] = formMeals
    .map((meal, mi) => {
      const items = meal.items.map((item, i) =>
        formItem(state, item, i > 0 && !start.meal, open, edits, regroup),
      )
      const anySaving = items.some(saving)
      const keptOnly = items.every((i) => i.keptIn !== undefined)
      const edit = edits[`picked:${meal.first.key}`] ?? {}
      return {
        id: meal.first.key,
        join: formJoin(state, meal, anySaving),
        place: meal.recorded
          ? recordedPlace(meal.recorded)
          : placeField(meal.first.where, edit.place),
        placeLocked: keptOnly || Boolean(start.meal),
        items,
        canJoinEarlier: mi > 0 && !keptOnly && !keptOnlyAt[mi - 1],
      }
    })
    .reverse()
  const next = meals
    .flatMap((m) => m.items)
    .find((i) => saving(i) && !i.name.trim())
  const withAsk = meals.map((m) => ({
    ...m,
    items: m.items.map((i) => (i === next ? { ...i, ask: true } : i)),
  }))
  const all = meals.flatMap((m) => m.items)
  const count = all.filter(saving).length
  return {
    meals: withAsk,
    picked: true,
    count,
    canKeep: count > 0,
    keepNote:
      count > 0
        ? undefined
        : all.some((i) => i.removed)
          ? '外した写真を戻すと、保存できるようになります'
          : 'どの写真も、もう記録しています',
  }
}

/**
 * The memo of a recorded item as it stands now: the edit's, else its name and memo. Its first line
 * is the item's name (確認カード).
 * @param item - The item.
 * @param edit - Its edit (item:<id>).
 * @returns Memo.
 */
function keptMemo(item: Item, edit: RecordEdit): string {
  return edit.memo ?? [item.name, item.memo].filter(Boolean).join('\n')
}

/**
 * The memo of a recorded item with its first line (the name) written anew: a name typed when the
 * meal is edited is the same name its 確認カード shows.
 * @param state - Mock state.
 * @param itemId - The item.
 * @param edit - Its edit (item:<id>).
 * @param name - The name typed.
 * @returns Memo.
 */
export function memoWithName(
  state: MockState,
  itemId: string,
  edit: RecordEdit,
  name: string,
): string {
  const item = state.items.find((i) => i.id === itemId)
  const rest = item ? keptMemo(item, edit).split('\n').slice(1) : []
  return [name, ...rest].join('\n')
}

/**
 * One item of a recorded meal on the record form (編集する of the meal).
 * @param state - Mock state.
 * @param meal - Its meal.
 * @param item - The item.
 * @param more - The items joined to it (ほかの品とまとめる), drawn under its photo.
 * @param actions - What its 「…」 offers.
 * @param edits - The edits (item:<id>).
 * @returns The item.
 */
function mealEditItem(
  state: MockState,
  meal: Meal,
  item: Item,
  more: readonly Item[],
  actions: readonly RecordItemAction[],
  edits: Readonly<Record<string, RecordEdit>>,
): RecordItemVM {
  const edit = edits[`item:${item.id}`] ?? {}
  const name = keptMemo(item, edit).split('\n')[0] ?? ''
  const kindId = edit.kindId ?? (item.kindId || undefined)
  return {
    key: item.id,
    photo: item.photoId ? photos[item.photoId] : undefined,
    more: more.flatMap((m) =>
      m.photoId && photos[m.photoId]
        ? [{ key: m.id, photo: photos[m.photoId] ?? photoFallback() }]
        : [],
    ),
    name,
    ask: false,
    kind: kindField(item.kindId || undefined, edit.kindId),
    previous: previousOf(state, name, meal.at, item.id),
    slipName: name.trim() || kindLabel(kindId),
    kindGroup: kindGroup(kindId),
    example: nameExample(kindId),
    removed: false,
    actions,
  }
}

/**
 * 編集する of a recorded meal (食事の詳細's 「…」, いまの食事のシート): the record form with every item
 * of the meal, so the meal is fixed in one place: its place at its head (場所を変更), and each item
 * with its photo (or its name in the photo's place), its name and its kind. An item's 「…」 joins it
 * to another item (ほかの品とまとめる) or starts a new meal from it, as on the form before saving;
 * one item alone is fixed on its 確認カード (its photo pressed). Edits are kept per item
 * (item:<id>, the same its 確認カード reads); the place of a meal on its first item.
 * @param state - Mock state.
 * @param mealId - The meal.
 * @param edits - The edits.
 * @param regroup - How its items were regrouped (by item id).
 * @returns The form, or undefined when the meal is gone.
 */
export function selectMealEditForm(
  state: MockState,
  mealId: string,
  edits: Readonly<Record<string, RecordEdit>> = {},
  regroup: Regrouping = noRegrouping,
): RecordFormVM | undefined {
  const meal = state.meals.find((m) => m.id === mealId)
  const items = itemsOf(state, meal)
  if (!meal || items.length === 0) return undefined
  const ids = new Set(items.map((i) => i.id))
  const joinedTo = (i: Item) => {
    const to = regroup.joins[i.id]
    return to && to !== i.id && ids.has(to) ? to : undefined
  }
  const tops = items.filter((i) => !joinedTo(i))
  // A new meal starts at each cut (ここから新しい食事にする), as on the form before saving.
  const groups: Item[][] = []
  for (const [i, item] of tops.entries()) {
    const cut =
      i > 0 &&
      regroup.cuts.includes(item.id) &&
      !regroup.joined.includes(item.id)
    const last = groups.at(-1)
    if (!last || cut) groups.push([item])
    else last.push(item)
  }
  const t = dayOf(new Date(state.now))
  const day = dayHeading(dayOf(new Date(meal.at)), t)
  const meals: RecordMealVM[] = groups
    .map((group, gi) => {
      const first = group[0] as Item
      const place = edits[`item:${first.id}`]?.place
      return {
        id: first.id,
        join: {
          label:
            gi === 0
              ? `${day}の食事`
              : day === '今日'
                ? '新しい食事'
                : `${day}の新しい食事`,
        },
        place: placeField(whereOf(meal), place),
        placeLocked: false,
        items: group.map((item, index) => {
          const more = items.filter((i) => joinedTo(i) === item.id)
          const actions: RecordItemAction[] = []
          if (tops.length > 1) actions.push('join')
          if (index > 0) actions.push('cut')
          if (more.length > 0) actions.push('unfold')
          return mealEditItem(state, meal, item, more, actions, edits)
        }),
        canJoinEarlier: gi > 0,
      }
    })
    .reverse()
  return {
    meals,
    picked: false,
    editing: true,
    count: tops.length,
    canKeep: true,
  }
}

/**
 * 品を選ぶ, opened from an item's 「…」 (ほかの品とまとめる): the other items on the page it can
 * join, by meal, newest first, as the page shows them. Items taken out or already recorded are
 * not offered.
 * @param state - Mock state.
 * @param keys - The photos on the page.
 * @param edits - The edits on the page.
 * @param regroup - What was regrouped on the page.
 * @param itemKey - The item being joined to another.
 * @param start - Where the form started (the meal it adds to keeps every item in one meal).
 * @returns The sheet, or undefined when the item is not on the page.
 */
export function selectJoinSheet(
  state: MockState,
  keys: readonly string[],
  edits: Readonly<Record<string, RecordEdit>>,
  regroup: Regrouping,
  itemKey: string,
  start: FormStart = {},
): JoinSheetVM | undefined {
  const form = selectRecordForm(state, keys, edits, regroup, start)
  const item = form?.meals
    .flatMap((m) => m.items)
    .find((i) => i.key === itemKey)
  if (!form || !item?.photo) return undefined
  const kindOf = (i: RecordItemVM) => (i.kind.placeholder ? '' : i.kind.value)
  return {
    photo: item.photo,
    meals: form.meals
      .map((m) => ({
        id: m.id,
        label: [m.join.label, m.place.placeholder ? '' : m.place.value]
          .filter(Boolean)
          .join(' · '),
        items: m.items
          .filter((i) => i.key !== itemKey && saving(i))
          .map((i) => ({
            key: i.key,
            photo: i.photo,
            name: i.name.trim() || kindOf(i) || '名前なし',
            note: i.name.trim() ? kindOf(i) : '名前はまだ入れていません',
          })),
      }))
      .filter((m) => m.items.length > 0),
  }
}

/**
 * 品を選ぶ from 食事の詳細 (an item's 「…」, ほかの品とまとめる): the other items of its meal, each
 * with its photo, in whatever order they were taken.
 * @param state - Mock state.
 * @param itemId - The item being joined to another.
 * @returns The sheet, or undefined when the item is not known.
 */
export function selectItemJoinSheet(
  state: MockState,
  itemId: string,
): JoinSheetVM | undefined {
  const item = state.items.find((i) => i.id === itemId)
  const meal = item && state.meals.find((m) => m.id === item.mealId)
  if (!item || !meal) return undefined
  return {
    photo: item.photoId ? photos[item.photoId] : undefined,
    meals: [
      {
        id: meal.id,
        label: placeTitle(meal),
        items: itemsOf(state, meal)
          .filter((i) => i.id !== itemId)
          .map((i) => ({
            key: i.id,
            photo: i.photoId ? photos[i.photoId] : undefined,
            slip: i.photoId ? undefined : thumbOf(i),
            name: i.name ?? kindLabel(i.kindId),
            note: i.name ? kindLabel(i.kindId) : '',
          })),
      },
    ],
  }
}

/**
 * The record form of 写真なしで記録: one item, whose name is set in the photo's place. The kind is
 * guessed from the name, the place comes from now (the time is now and is not shown), and a name or
 * a kind is needed to save.
 * @param state - Mock state.
 * @param edit - The name typed, and the kind and place chosen.
 * @param start - The place chosen before (ここで記録) or the meal added to (品を足す), if any.
 * @returns The form.
 */
function noPhotoForm(
  state: MockState,
  edit: RecordEdit,
  start: FormStart,
): RecordFormVM {
  const into = start.meal
  const name = edit.name ?? ''
  const guessed = kindFromName(name)
  const kindId = edit.kindId ?? guessed
  const kind = kindField(guessed, edit.kindId, {}, 'name')
  const canKeep = name.trim().length > 0 || kindId !== undefined
  const where = start.place
    ? whereOfPlace(start.place)
    : whereOf(currentMeal(state))
  const item: RecordItemVM = {
    key: noPhotoKey,
    more: [],
    name,
    ask: !name.trim(),
    kind: name.trim() || edit.kindId ? kind : { ...kind, note: undefined },
    previous: previousOf(state, name, into?.at ?? state.now),
    slipName: name.trim() || kindLabel(kindId),
    kindGroup: kindGroup(kindId),
    example: nameExample(kindId),
    removed: false,
    actions: [],
  }
  return {
    meals: [
      {
        id: noPhotoKey,
        join: into ? recordedJoin(state, into) : selectJoin(state, start.place),
        place: into ? recordedPlace(into) : placeField(where, edit.place),
        placeLocked: Boolean(into),
        items: [item],
        canJoinEarlier: false,
      },
    ],
    picked: false,
    count: canKeep ? 1 : 0,
    canKeep,
    keepNote: canKeep
      ? undefined
      : '名前か種類を入れると、保存できるようになります',
  }
}

/* ------------------------------------------------------------------ sheets */

/**
 * Where a target was made, the kind the AI gave it, and the meal it belongs to.
 * @param state - Mock state.
 * @param target - The record being edited.
 * @param here - Where the shot was taken when no meal is open (the gallery sets it).
 * @returns Its place, kind and meal.
 */
function contextOf(
  state: MockState,
  target: RecordTarget,
  here?: Where,
): { where: Where; kindId?: string; meal?: Meal } {
  if (target.type === 'picked') {
    const lib = library.find((l) => l.key === target.photoKey)
    return { where: lib?.where ?? { type: 'none' }, kindId: lib?.kindId }
  }
  if (target.type === 'shot') {
    const meal = openMealFor(state)
    return { where: shotWhere(state, undefined, here), meal }
  }
  if (target.type === 'noPhoto') {
    const meal = currentMeal(state)
    return { where: whereOf(meal), kindId: undefined, meal }
  }
  const item = state.items.find((i) => i.id === target.itemId)
  const meal = state.meals.find((m) => m.id === item?.mealId)
  return { where: whereOf(meal), kindId: item?.kindId, meal }
}

/** What the gallery sets to show 変更's other cases. */
export interface PlaceSheetOptions {
  /** Where the shot was taken when no meal is open. */
  readonly here?: Where
  /** No signal: nearby shops cannot be listed. */
  readonly offline?: boolean
  /** Home is not remembered yet: 家 says what choosing it does. */
  readonly homeUnknown?: boolean
}

/**
 * The notice at the top of 場所の変更, if any: no location, no signal, はしご, or a meal whose shop is
 * not decided yet (the chosen shop becomes every item's).
 * @param target - The record being edited.
 * @param where - Where it was made.
 * @param meal - The meal it is in (or joins).
 * @param itemCount - Items of that meal.
 * @param offline - No signal.
 * @returns Notice.
 */
function placeNotice(
  target: RecordTarget,
  where: Where,
  meal: Meal | undefined,
  itemCount: number,
  offline: boolean,
): PlaceNoticeVM | undefined {
  // The settings only help a shot still to be taken: a photo from the library stays without one.
  if (where.type === 'none')
    return {
      text: 'この写真には位置情報がないため、近くの店を表示できません。店名で検索すると選べます。',
      action: target.type === 'picked' ? undefined : '位置情報の設定を開く',
    }
  if (offline)
    return {
      text: '電波がないため、近くの店を表示できません。店名を入れておくと、電波が戻ったときに、近くにある同じ名前の店を自動で選択します。',
    }
  if (!meal) return undefined
  if (target.type === 'shot' && meal.place.type !== 'area')
    return {
      text: `いまの食事は「${placeTitle(meal)}」です。ほかの場所を選ぶと、この品から新しい食事になります。`,
    }
  if (meal.place.type === 'area' && itemCount > 1)
    return {
      text: `選んだ店が、${target.type === 'shot' ? 'いまの' : 'この'}食事の${itemCount}品すべての場所になります。`,
    }
  return undefined
}

/**
 * Builds 場所の変更 (the place sheet).
 * @param state - Mock state.
 * @param target - The record being edited.
 * @param edit - Its edit (the chosen place is checked).
 * @param query - What was typed in the search field.
 * @param opts - The gallery's cases (where, no signal, home not remembered).
 * @returns The sheet.
 */
export function selectPlaceSheet(
  state: MockState,
  target: RecordTarget,
  edit: RecordEdit,
  query: string,
  opts: PlaceSheetOptions = {},
): PlaceSheetVM {
  const ctx = contextOf(state, target, opts.here)
  const kindId = edit.kindId ?? ctx.kindId
  const q = query.trim()
  const match = (s: NearbyShop) =>
    !q || s.name.includes(q) || s.trade.includes(q)
  const choice = edit.place
  const where = ctx.where
  const meal = ctx.meal
  const mealShop = meal?.place.type === 'shop' ? meal.place.shopId : undefined
  // The value now: what was chosen, else the meal's place (a saved record), else nothing.
  const isChosen = (id: string) =>
    choice
      ? choice.type === 'shop' && choice.shopId === id
      : target.type !== 'shot' && id === mealShop
  const listed =
    !opts.offline &&
    (where.type === 'shop' ||
      where.type === 'area' ||
      where.type === 'chosenArea')
  const area = areaOf(where) ?? mockArea
  const shopRow = (s: NearbyShop) => {
    const visits = visitsOf(state, s.id).count
    return {
      id: `shop:${s.id}`,
      icon: 'shop',
      name: s.name,
      note: shopNote(s, visits),
      selected: isChosen(s.id),
    } satisfies PlaceRowVM
  }
  const ranked = listed ? rank(state, nearby[area] ?? [], kindId) : []
  const visitedIds = new Set(visitedNear(state, area).map((v) => v.shop.id))
  const visited = q
    ? []
    : ranked.filter((s) => visitedIds.has(s.id)).map(shopRow)
  const near: PlaceRowVM[] = ranked
    .filter((s) => (q ? match(s) : !visitedIds.has(s.id)))
    .map(shopRow)
  const noMatch = Boolean(q) && near.length === 0
  // About half of the shops are not in the open data (ADR-0006), so a typed name can always
  // become the shop: last in the list, as easy as choosing one. It stays in the person's records
  // only. A shop of the same name nearby is chosen instead of added twice (the same shop would
  // split its 同じ店に N 回, 軒数 and 前にも).
  if (q && !near.some((r) => r.name === q))
    near.push({
      id: `new:${q}`,
      icon: 'plus',
      name: q,
      note: 'この名前で店を追加します',
      selected: isChosen(`new:${q}`),
    })
  const items = meal ? itemsOf(state, meal).length : 0
  const value =
    choice?.type ?? (target.type === 'shot' && !meal ? undefined : where.type)
  return {
    query,
    home: value === 'home',
    // The area as a choice of its own, beside 家: not with no location (there is none to name).
    area: where.type === 'none' ? undefined : area,
    chosenArea: value === 'chosenArea',
    homeHint: opts.homeUnknown
      ? '家を選ぶと、次からここでは家が自動入力されます。'
      : undefined,
    notice: placeNotice(
      target,
      where,
      meal,
      target.type === 'shot' ? items + 1 : items,
      opts.offline ?? false,
    ),
    visited,
    near,
    noMatch,
    overPreview: target.type === 'shot',
  }
}

/**
 * Reads a place row id back into a choice.
 * @param id - Row id (shop:<id>, new:<name>, home, chosenArea).
 * @returns The choice, or undefined.
 */
export function placeChoiceOf(id: string): PlaceChoice | undefined {
  if (id === 'home') return { type: 'home' }
  if (id === 'chosenArea') return { type: 'chosenArea' }
  // A shop the person added by its name (not in the open data).
  if (id.startsWith('new:')) {
    const name = id.slice('new:'.length)
    return { type: 'shop', shopId: id, name }
  }
  const shopId = id.split(':')[1]
  const s = Object.values(nearby)
    .flat()
    .find((x) => x.id === shopId)
  if (!s) return undefined
  return { type: 'shop', shopId: s.id, name: s.name }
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

/* ------------------------------------------------------------------ time sheet */

/**
 * Writes a moment the way the mock keeps times: local, to the minute.
 * @param at - The moment.
 * @returns 2026-11-29T13:05.
 */
function localIso(at: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${at.getFullYear()}-${p(at.getMonth() + 1)}-${p(at.getDate())}T${p(at.getHours())}:${p(at.getMinutes())}`
}

/**
 * Builds the time sheet of a kept item (its card's 時刻): the hours and minutes of the item's day,
 * up to now on today.
 * @param state - Mock state.
 * @param target - The record being edited (only a kept item has the field).
 * @param edit - Its edit (the time chosen so far).
 * @returns The sheet, or undefined for anything but a kept item.
 */
export function selectTimeSheet(
  state: MockState,
  target: RecordTarget,
  edit: RecordEdit,
): TimeSheetVM | undefined {
  if (target.type !== 'item') return undefined
  const item = state.items.find((i) => i.id === target.itemId)
  if (!item) return undefined
  const meal = state.meals.find((m) => m.id === item.mealId)
  const at = new Date(edit.time ?? meal?.at ?? state.now)
  const now = new Date(state.now)
  const day = dayOf(at)
  const today = dayOf(now)
  return {
    day: dayNote(day, today),
    dayStart: localIso(new Date(day.y, day.m - 1, day.d, dayStartHour)),
    hours: Array.from({ length: 24 }, (_, i) => (i + dayStartHour) % 24),
    hour: at.getHours(),
    minute: at.getMinutes(),
    latest:
      dayId(day) === dayId(today)
        ? { hour: now.getHours(), minute: now.getMinutes() }
        : undefined,
  }
}

/**
 * The moment a time on the sheet stands for: on the sheet's day, 0:00 to 4:59 being after
 * midnight. A time later than the latest becomes the latest.
 * @param vm - The sheet.
 * @param hour - Hour chosen.
 * @param minute - Minute chosen.
 * @returns Local ISO time.
 */
export function timeOnSheet(
  vm: TimeSheetVM,
  hour: number,
  minute: number,
): string {
  const latest = vm.latest
    ? minuteOfDay(vm.latest.hour, vm.latest.minute)
    : Number.POSITIVE_INFINITY
  const m = Math.min(minuteOfDay(hour, minute), latest)
  return localIso(new Date(new Date(vm.dayStart).getTime() + m * 60 * 1000))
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

/** The first shot of the session, as the camera keeps it (the kind judged, no name). */
export const keepFirst: MockAction = {
  type: 'keep',
  photoId: 'bread',
  kindId: 'bread',
}

/** The second shot of the same meal. */
export const keepSecond: MockAction = {
  type: 'keep',
  photoId: 'coffee2',
  kindId: 'coffee',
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
 * The keep actions of 保存 on the record form: every item not taken out nor already recorded, meal
 * by meal from the oldest, at the time its photo was taken. A meal going into a recorded meal adds
 * to it; another starts a meal of its own at its first photo. Photos folded into an item stay with
 * it (the mock's item holds one photo, so they are not kept).
 * @param state - Mock state.
 * @param keys - The photos picked, none for 写真なしで記録.
 * @param edits - The edits by draft key.
 * @param regroup - What the person regrouped on the page.
 * @param start - The place chosen before (ここで記録) or the meal added to (品を足す), if any.
 * @returns Actions for the store, in order.
 */
export function recordFormKeepActions(
  state: MockState,
  keys: readonly string[],
  edits: Readonly<Record<string, RecordEdit>>,
  regroup: Regrouping = noRegrouping,
  start: FormStart = {},
): MockAction[] {
  if (keys.length === 0) {
    const edit = edits[noPhotoKey] ?? {}
    const n = (edit.name ?? '').trim()
    return [
      {
        type: 'keep',
        name: n || undefined,
        kindId: edit.kindId ?? kindFromName(n) ?? '',
        ...(start.meal
          ? { mealId: start.meal.id, at: start.meal.at }
          : keepPlace(state, edit.place, start.place)),
      },
    ]
  }
  return formMealsOf(state, keys, edits, regroup, start.meal).flatMap(
    (meal) => {
      const choice = edits[`picked:${meal.first.key}`]?.place
      const place = choice
        ? placeOfChoice(choice, areaOf(meal.first.where) ?? mockArea)
        : placeOfWhere(meal.first.where)
      const mealId = meal.recorded?.id ?? `m-pick-${meal.first.key}`
      return meal.items
        .filter((i) => !i.keptIn && !regroup.removed.includes(i.photo.key))
        .map((i): MockAction => {
          const edit = edits[`picked:${i.photo.key}`] ?? {}
          const n = (edit.name ?? '').trim()
          return {
            type: 'keep',
            at: i.photo.at,
            mealId,
            place,
            photoId: i.photo.key,
            kindId: edit.kindId ?? i.photo.kindId ?? kindFromName(n) ?? '',
            name: n || undefined,
          }
        })
    },
  )
}

/**
 * The camera of 撮り直す, on the confirm card of a kept item: the pill names the item shot again.
 * The viewfinder shows the item's photo (the mock keeps the photo it has).
 * @param state - Mock state.
 * @param itemId - The item.
 * @param edit - Its edit (the name being written, the kind chosen).
 * @returns The camera, or undefined when the item is gone.
 */
export function selectRetakeCamera(
  state: MockState,
  itemId: string,
  edit: RecordEdit,
): CameraVM | undefined {
  const item = state.items.find((i) => i.id === itemId)
  if (!item) return undefined
  const memo = edit.memo ?? item.name ?? ''
  const name = memo.split('\n')[0] || kindLabel(edit.kindId ?? item.kindId)
  return {
    join: { label: '撮り直し', title: name || undefined },
    preview:
      (item.photoId ? photos[item.photoId] : undefined) ?? photoFallback(),
    permission: 'granted',
  }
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
