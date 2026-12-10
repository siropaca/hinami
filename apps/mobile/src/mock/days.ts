import {
  clockTime,
  type DayKey,
  dayHeading,
  dayId,
  dayNote,
  dayOf,
  daysBetween,
  type Feeling,
  feelingLabel,
  type Item,
  type Meal,
  type Place,
  shortDay,
  weekdayOf,
} from '@hinami/domain'
import { fitCamera } from '../screens/days/mapProjection'
import type {
  AlbumEntranceVM,
  AlbumPageVM,
  AlbumPrintVM,
  AlbumVM,
  CalendarDayVM,
  CalendarVM,
  DaySheetVM,
  GeoPoint,
  MapPlaceVM,
  MapVM,
  MonthVM,
  PinMealVM,
  PinSheetVM,
} from '../screens/days/types'
import type { MealRowVM, ThumbVM, TopCardVM } from '../screens/types'
import { kinds } from './data'
import { seasonItems, seasonMeals } from './days-records'
import { photos } from './photos'
import { kindName, placeTitle, thumbOf } from './selectors'
import type { MockState } from './store'

/* ------------------------------------------------------------------ records */

const merged = new WeakMap<MockState, MockState>()

/**
 * The mock state with the extra summer and autumn records of `days-records.ts` added (once).
 * Routes pass this to the selectors below; gallery entries of sparse states pass the trimmed
 * state as it is. When data.ts takes these records in, this adds nothing.
 * @param state - Mock state.
 * @returns State with the season records.
 */
export function withSeasonRecords(state: MockState): MockState {
  const hit = merged.get(state)
  if (hit) return hit
  const mealIds = new Set(state.meals.map((m) => m.id))
  const itemIds = new Set(state.items.map((i) => i.id))
  const next: MockState = {
    ...state,
    meals: [...state.meals, ...seasonMeals.filter((m) => !mealIds.has(m.id))],
    items: [...state.items, ...seasonItems.filter((i) => !itemIds.has(i.id))],
  }
  merged.set(state, next)
  return next
}

/** An item with its meal and day. */
interface Rec {
  readonly item: Item
  readonly meal: Meal
  readonly day: DayKey
  readonly dayId: string
}

/**
 * Every item with its meal and day, oldest first.
 * @param state - Mock state.
 * @returns Records.
 */
function records(state: MockState): Rec[] {
  const mealOf = new Map(state.meals.map((m) => [m.id, m]))
  const out: Rec[] = []
  for (const item of state.items) {
    const meal = mealOf.get(item.mealId)
    if (!meal) continue
    const day = dayOf(new Date(meal.at))
    out.push({ item, meal, day, dayId: dayId(day) })
  }
  return out.sort(
    (a, b) =>
      a.meal.at.localeCompare(b.meal.at) ||
      a.meal.itemIds.indexOf(a.item.id) - b.meal.itemIds.indexOf(b.item.id),
  )
}

/**
 * Items of a meal in the order they were taken.
 * @param state - Mock state.
 * @param meal - The meal.
 * @returns Items.
 */
function itemsOf(state: MockState, meal: Meal): Item[] {
  return meal.itemIds
    .map((id) => state.items.find((i) => i.id === id))
    .filter((i): i is Item => i !== undefined)
}

/**
 * Today's day key.
 * @param state - Mock state.
 * @returns The day of "now".
 */
function todayOf(state: MockState): DayKey {
  return dayOf(new Date(state.now))
}

/**
 * The print of a meal: its first item photo, then a meal photo, then the first item's slip.
 * @param state - Mock state.
 * @param meal - The meal.
 * @returns Thumbnail, or undefined for a meal without items.
 */
function mealPrint(state: MockState, meal: Meal): ThumbVM | undefined {
  const its = itemsOf(state, meal)
  const withPhoto = its.find((i) => i.photoId)
  if (withPhoto) return thumbOf(withPhoto)
  const mealPhoto = meal.mealPhotoIds
    .map((k) => photos[k])
    .find((p) => p !== undefined)
  if (mealPhoto) return { itemId: meal.id, photo: mealPhoto }
  const first = its[0]
  return first ? thumbOf(first) : undefined
}

/* --------------------------------------------------------------- 日 (jump) */

/**
 * Builds the row of one meal (same as the 日 view's rows).
 * @param state - Mock state.
 * @param meal - The meal.
 * @returns Row view model.
 */
function mealRow(state: MockState, meal: Meal): MealRowVM {
  const its = itemsOf(state, meal)
  return {
    id: meal.id,
    title: placeTitle(meal),
    placeType: meal.place.type,
    area: meal.place.type === 'shop' ? meal.place.area : undefined,
    time: clockTime(new Date(meal.at)),
    thumbs: its.slice(0, 3).map(thumbOf),
    more: Math.max(0, its.length - 3),
    hasMealPhoto: meal.mealPhotoIds.length > 0,
    recent: daysBetween(dayOf(new Date(meal.at)), todayOf(state)) <= 1,
    names: its.slice(0, 3).map((i) => i.name),
  }
}

/**
 * Builds the sheet of one day, opened from a date on 暦: the day's heading and its meals as on
 * 日々, and the days with records on either side, to turn to without leaving 暦.
 * @param state - Mock state.
 * @param id - The day ("2026-11-28").
 * @returns The sheet, or undefined when the day has no records.
 */
export function selectDaySheet(
  state: MockState,
  id: string,
): DaySheetVM | undefined {
  const s = state
  const t = todayOf(s)
  const groups = new Map<string, { key: DayKey; meals: Meal[] }>()
  for (const m of [...s.meals].sort((a, b) => b.at.localeCompare(a.at))) {
    if (m.itemIds.length === 0) continue
    const key = dayOf(new Date(m.at))
    const g = groups.get(dayId(key)) ?? { key, meals: [] }
    g.meals.push(m)
    groups.set(dayId(key), g)
  }
  // Oldest first, as the calendar reads.
  const ids = [...groups.keys()].sort()
  const i = ids.indexOf(id)
  const g = groups.get(id)
  if (i < 0 || !g) return undefined
  const heading = dayHeading(g.key, t)
  const note = dayNote(g.key, t)
  const recent = heading === '今日' || heading === '昨日'
  return {
    id,
    heading,
    // 今日・昨日 get the date and weekday; a dated heading only adds the weekday (as on 日々).
    note: recent ? note : weekdayOf(g.key),
    a11yLabel: recent ? `${heading}、${note}` : note,
    meals: g.meals.map((m) => mealRow(s, m)),
    older: ids[i - 1],
    newer: ids[i + 1],
  }
}

/* ------------------------------------------------------------------ seasons */

/** Kinds of album periods. */
export type AlbumPeriod = 'spring' | 'summer' | 'autumn' | 'winter' | 'year'

/** An album period with its range. */
interface Period {
  readonly id: string
  readonly kind: AlbumPeriod
  readonly y: number
  readonly start: DayKey
  readonly end: DayKey
  /** 秋, 年. */
  readonly name: string
  /** 9月から11月. */
  readonly span: string
  /** The month the entrance sits at the head of. */
  readonly after: { readonly y: number; readonly m: number }
  /** Records needed before the album is made (memory.md: 季節は10件、年は30件). */
  readonly needs: number
}

const seasonNames: Readonly<Record<AlbumPeriod, string>> = {
  spring: '春',
  summer: '夏',
  autumn: '秋',
  winter: '冬',
  year: '年',
}

/**
 * Last day of a month.
 * @param y - Year.
 * @param m - Month (1-based).
 * @returns Day of month.
 */
function lastDay(y: number, m: number): number {
  return new Date(y, m, 0).getDate()
}

/**
 * The range of a season or a year (spring 3–5, summer 6–8, autumn 9–11, winter 12–2).
 * @param kind - Which period.
 * @param y - The year it starts in.
 * @returns The period.
 */
function periodOf(kind: AlbumPeriod, y: number): Period {
  const startM = { spring: 3, summer: 6, autumn: 9, winter: 12, year: 1 }[kind]
  const months = kind === 'year' ? 12 : 3
  const endAbs = startM + months - 1
  const endY = y + Math.floor((endAbs - 1) / 12)
  const endM = ((endAbs - 1) % 12) + 1
  const afterAbs = endAbs + 1
  return {
    id: `${y}-${kind}`,
    kind,
    y,
    start: { y, m: startM, d: 1 },
    end: { y: endY, m: endM, d: lastDay(endY, endM) },
    name: seasonNames[kind],
    span: `${startM}月から${endM}月`,
    after: {
      y: y + Math.floor((afterAbs - 1) / 12),
      m: ((afterAbs - 1) % 12) + 1,
    },
    needs: kind === 'year' ? 30 : 10,
  }
}

/**
 * Reads an album id ("2026-autumn").
 * @param id - Album id.
 * @returns The period, or undefined.
 */
function parseAlbumId(id: string): Period | undefined {
  const [ys, kind] = id.split('-')
  const y = Number(ys)
  if (!Number.isInteger(y)) return undefined
  if (
    kind !== 'spring' &&
    kind !== 'summer' &&
    kind !== 'autumn' &&
    kind !== 'winter' &&
    kind !== 'year'
  )
    return undefined
  return periodOf(kind, y)
}

/**
 * Whether a day falls in a period.
 * @param day - The day.
 * @param p - The period.
 * @returns True when inside.
 */
function inPeriod(day: DayKey, p: Period): boolean {
  const id = dayId(day)
  return id >= dayId(p.start) && id <= dayId(p.end)
}

/**
 * The season a day belongs to.
 * @param day - The day.
 * @returns The season period.
 */
function seasonOfDay(day: DayKey): Period {
  if (day.m >= 3 && day.m <= 5) return periodOf('spring', day.y)
  if (day.m >= 6 && day.m <= 8) return periodOf('summer', day.y)
  if (day.m >= 9 && day.m <= 11) return periodOf('autumn', day.y)
  return periodOf('winter', day.m === 12 ? day.y : day.y - 1)
}

/**
 * Albums that are made: periods that ended before today with enough records.
 * @param state - Mock state (with the season records).
 * @returns Periods, oldest first.
 */
function madeAlbums(state: MockState): Period[] {
  const recs = records(state)
  const first = recs[0]
  if (!first) return []
  const t = todayOf(state)
  const out: Period[] = []
  for (let y = first.day.y - 1; y <= t.y; y += 1) {
    for (const kind of [
      'winter',
      'spring',
      'summer',
      'autumn',
      'year',
    ] as const) {
      const p = periodOf(kind, y)
      if (daysBetween(p.end, t) < 1) continue
      const n = recs.filter((r) => inPeriod(r.day, p)).length
      if (n >= p.needs) out.push(p)
    }
  }
  return out
}

/* ----------------------------------------------------------------------- 暦 */

/**
 * The day's one print on the calendar: the last meal's first item photo (or its meal photo);
 * if the last meal has neither, an earlier meal's; if no meal has a photo, the last meal's slip.
 * @param state - Mock state.
 * @param dayMeals - Meals of the day, oldest first.
 * @returns Thumbnail.
 */
function dayPrint(
  state: MockState,
  dayMeals: readonly Meal[],
): ThumbVM | undefined {
  const newest = [...dayMeals].reverse()
  for (const m of newest) {
    const its = itemsOf(state, m)
    const withPhoto = its.find((i) => i.photoId)
    if (withPhoto) return thumbOf(withPhoto)
    const mealPhoto = m.mealPhotoIds
      .map((k) => photos[k])
      .find((p) => p !== undefined)
    if (mealPhoto) return { itemId: m.id, photo: mealPhoto }
  }
  const last = newest[0]
  const first = last ? itemsOf(state, last)[0] : undefined
  return first ? thumbOf(first) : undefined
}

/**
 * The album's name, read as a book's title: 2026 秋のアルバム, or 2026年のアルバム for a year.
 * @param p - The period.
 * @returns The name.
 */
function albumTitle(p: Period): string {
  return p.kind === 'year' ? `${p.y}年のアルバム` : `${p.y} ${p.name}のアルバム`
}

/**
 * The entrance view model of an album.
 * @param state - Mock state.
 * @param p - The period.
 * @returns Entrance.
 */
function entranceOf(state: MockState, p: Period): AlbumEntranceVM {
  const loved = records(state)
    .filter((r) => inPeriod(r.day, p) && r.item.photoId)
    .sort(
      (a, b) =>
        feelingRank(a.item.feeling) - feelingRank(b.item.feeling) ||
        a.meal.at.localeCompare(b.meal.at),
    )
  return {
    id: p.id,
    title: albumTitle(p),
    note: `${p.span}を作成しました`,
    thumbs: loved.slice(0, 3).map((r) => thumbOf(r.item)),
    year: String(p.y),
    season: p.kind === 'year' ? undefined : p.name,
  }
}

/**
 * Builds 暦: every month from the first record to this month.
 * @param state - Mock state.
 * @returns Months, oldest first.
 */
export function selectCalendar(state: MockState): CalendarVM {
  const s = state
  const t = todayOf(s)
  const recs = records(s)
  const first = recs[0]?.day ?? t
  const albums = madeAlbums(s)
  const months: MonthVM[] = []
  const last = t.y * 12 + t.m - 1
  for (let k = first.y * 12 + first.m - 1; k <= last; k += 1) {
    const y = Math.floor(k / 12)
    const m = (k % 12) + 1
    const inMonth = recs.filter((r) => r.day.y === y && r.day.m === m)
    const days: CalendarDayVM[] = []
    for (let d = 1; d <= lastDay(y, m); d += 1) {
      const key = { y, m, d }
      const id = dayId(key)
      const dayRecs = inMonth.filter((r) => r.dayId === id)
      const dayMeals = [...new Map(dayRecs.map((r) => [r.meal.id, r.meal]))]
        .map(([, meal]) => meal)
        .sort((a, b) => a.at.localeCompare(b.at))
      const heading = dayHeading(key, t)
      const note = dayNote(key, t)
      const diff = daysBetween(key, t)
      days.push({
        id,
        d,
        kept: dayRecs.length > 0,
        thumb: dayMeals.length > 0 ? dayPrint(s, dayMeals) : undefined,
        today: diff === 0,
        future: diff < 0,
        heading,
        note: heading === note ? '' : note,
        weekday: weekdayOf(key),
        a11yLabel:
          heading === '今日' || heading === '昨日'
            ? `${heading}、${note}`
            : note,
      })
    }
    months.push({
      id: `${y}-${String(m).padStart(2, '0')}`,
      y,
      m,
      a11yLabel: `${y}年${m}月`,
      lead: new Date(y, m - 1, 1).getDay(),
      days,
      albums: albums
        .filter((p) => p.after.y === y && p.after.m === m)
        .map((p) => entranceOf(s, p)),
      recordDays: days.filter((d) => d.kept).length,
    })
  }
  return { months, empty: recs.length === 0 }
}

/* --------------------------------------------------------------------- 地図 */

/**
 * Where the mock shops are (approximate, fictional shops placed near real stations). In
 * production the place comes from the shop data (Apple Place ID, open data).
 */
const shopAt: Readonly<Record<string, GeoPoint>> = {
  yuge: { lat: 35.7049, lng: 139.5982 },
  mugi: { lat: 35.7023, lng: 139.6008 },
  maison: { lat: 35.7012, lng: 139.5966 },
  hikari: { lat: 35.7058, lng: 139.6218 },
  udonmugi: { lat: 35.7032, lng: 139.6181 },
  luciel: { lat: 35.7046, lng: 139.5768 },
  torikichi: { lat: 35.7024, lng: 139.5818 },
  shiba: { lat: 35.7041, lng: 139.5597 },
  horai: { lat: 35.706, lng: 139.6368 },
  itto: { lat: 35.7038, lng: 139.6342 },
  sawa: { lat: 35.7044, lng: 139.6508 },
  aoba: { lat: 35.7071, lng: 139.6652 },
  nagi: { lat: 35.6924, lng: 139.7021 },
  roast11: { lat: 35.6603, lng: 139.7008 },
  vin: { lat: 35.6459, lng: 139.7112 },
  tamaki: { lat: 35.7291, lng: 139.7122 },
  kuraya: { lat: 35.7024, lng: 139.7394 },
  tsuki: { lat: 35.6709, lng: 139.7641 },
  hanaya: { lat: 34.9985, lng: 135.7801 },
  shirahama: { lat: 35.0031, lng: 135.7746 },
  nagisa: { lat: 35.3082, lng: 139.5498 },
}

/** Centers of areas, for meals whose shop is undecided or that were not at a shop. */
const areaAt: Readonly<Record<string, GeoPoint>> = {
  新宿: { lat: 35.6898, lng: 139.6998 },
  渋谷: { lat: 35.6582, lng: 139.7019 },
  品川: { lat: 35.6286, lng: 139.7389 },
  西荻窪: { lat: 35.7037, lng: 139.5994 },
}

/** Home, as the owner set it (shown only on the owner's map). */
const homeAt: GeoPoint = { lat: 35.7083, lng: 139.5928 }

/** The current location in the mock (near 西荻窪 station). */
const hereAt: GeoPoint = { lat: 35.704, lng: 139.5992 }

/**
 * The map key and point of a meal's place.
 * @param meal - The meal.
 * @returns Key, point and title, or undefined when the place has no point.
 */
function placeOf(
  meal: Meal,
):
  | { key: string; at: GeoPoint; title: string; kind: MapPlaceVM['kind'] }
  | undefined {
  const p = meal.place
  if (p.type === 'shop') {
    const at = shopAt[p.shopId] ?? areaAt[p.area]
    return at
      ? { key: `shop-${p.shopId}`, at, title: p.name, kind: 'shop' }
      : undefined
  }
  if (p.type === 'home')
    return { key: 'home', at: homeAt, title: '家', kind: 'home' }
  const at = areaAt[p.area]
  return at
    ? {
        key: `${p.type}-${p.area}`,
        at,
        title: `${p.area}のあたり`,
        kind: 'area',
      }
    : undefined
}

/**
 * The place a pin stands for, as a record keeps it (ここで残す on その場所の食事).
 * @param state - Mock state.
 * @param key - The pin's place key (shop-yuge, home, notShop-西荻窪).
 * @returns The place, or undefined for a key no meal has.
 */
export function placeAtKey(state: MockState, key: string): Place | undefined {
  return state.meals.find((m) => placeOf(m)?.key === key)?.place
}

/**
 * Builds 地図: every meal's place as a pin (日々's map is not filtered, history.md "マップ"), or
 * only the given meals' places (a search's results on the map).
 * @param state - Mock state.
 * @param opts - Whether the current location can be used, and the meals to keep.
 * @returns Places and cameras.
 */
export function selectMap(
  state: MockState,
  opts: {
    readonly located?: boolean
    readonly mealIds?: readonly string[]
  } = {},
): MapVM {
  const s = state
  const only = opts.mealIds ? new Set(opts.mealIds) : undefined
  const groups = new Map<
    string,
    { place: NonNullable<ReturnType<typeof placeOf>>; meals: Meal[] }
  >()
  for (const meal of s.meals) {
    if (meal.itemIds.length === 0) continue
    if (only && !only.has(meal.id)) continue
    const place = placeOf(meal)
    if (!place) continue
    const g = groups.get(place.key) ?? { place, meals: [] }
    g.meals.push(meal)
    groups.set(place.key, g)
  }
  const places: MapPlaceVM[] = []
  for (const { place, meals } of groups.values()) {
    const newest = [...meals].sort((a, b) => b.at.localeCompare(a.at))
    const print = newest.map((m) => mealPrint(s, m)).find((t) => t?.photo)
    const thumb = print ?? (newest[0] ? mealPrint(s, newest[0]) : undefined)
    if (!thumb) continue
    places.push({
      key: place.key,
      title: place.title,
      kind: place.kind,
      at: place.at,
      count: meals.length,
      thumb,
      latestAt: newest[0]?.at ?? '',
      a11yLabel: `${place.title}、${meals.length}回`,
    })
  }
  places.sort(
    (a, b) => b.count - a.count || b.latestAt.localeCompare(a.latestAt),
  )
  const located = opts.located ?? true
  const allCamera = fitCamera(
    places.map((p) => p.at),
    402 / 874,
    hereAt,
  )
  return {
    places,
    current: located ? hereAt : undefined,
    openCamera: located ? { center: hereAt, kmWide: 11 } : allCamera,
    allCamera,
  }
}

/**
 * Builds その場所の食事 for one place (or the places of a pin cluster that cannot spread).
 * @param state - Mock state.
 * @param keys - Place keys.
 * @returns The sheet, or undefined when no meal is there.
 */
export function selectPinSheet(
  state: MockState,
  keys: readonly string[],
): PinSheetVM | undefined {
  const s = state
  const t = todayOf(s)
  const want = new Set(keys)
  const meals = s.meals
    .filter((m) => m.itemIds.length > 0)
    .map((m) => ({ m, place: placeOf(m) }))
    .filter((x) => x.place && want.has(x.place.key))
    .sort((a, b) => b.m.at.localeCompare(a.m.at))
  const first = meals[0]
  if (!first?.place) return undefined
  const several = new Set(meals.map((x) => x.place?.key)).size > 1
  const rows: PinMealVM[] = meals.map(({ m, place }) => {
    const its = itemsOf(s, m)
    const day = dayOf(new Date(m.at))
    const heading = dayHeading(day, t)
    const note = dayNote(day, t)
    const time = clockTime(new Date(m.at))
    return {
      mealId: m.id,
      heading,
      note: heading === '今日' || heading === '昨日' ? note : weekdayOf(day),
      time,
      place: several ? place?.title : undefined,
      thumbs: its.slice(0, 3).map(thumbOf),
      more: Math.max(0, its.length - 3),
      undecided: m.place.type === 'area',
      a11yLabel: `${heading === note ? note : `${heading}、${note}`}、${time}、${its.length}品`,
    }
  })
  const p = first.m.place
  const count = meals.length
  const title = several
    ? `${first.place.title} ほか${new Set(meals.map((x) => x.place?.key)).size - 1}か所`
    : first.place.title
  const note =
    p.type === 'shop'
      ? `${p.area} · ${count}回`
      : p.type === 'area'
        ? `店が決まっていない食事 · ${count}回`
        : p.type === 'notShop'
          ? `店ではない場所 · ${count}回`
          : `${count}回`
  return {
    key: keys.join(','),
    title,
    note,
    // One place where a record can be kept again: a shop, home, or a place that is not a shop.
    // A pin of meals whose shop was not decided is not a place to choose.
    recordAt: !several && p.type !== 'area' ? first.place.key : undefined,
    privacy:
      p.type === 'home' && !several
        ? '家の記録は、自分の地図にだけ出ます。友だちには見えません。'
        : undefined,
    meals: rows,
  }
}

/* ------------------------------------------------------------------ album */

/**
 * Orders feelings for picking: 大好き first, then 好き, ふつう, none.
 * @param f - Feeling.
 * @returns Smaller is better.
 */
function feelingRank(f: Feeling | undefined): number {
  if (f === 'love') return 0
  if (f === 'like') return 1
  if (f === 'okay') return 2
  if (f === undefined) return 3
  return 4
}

/**
 * Month and day: 11月22日.
 * @param d - Day.
 * @returns Text.
 */
function md(d: DayKey): string {
  return `${d.m}月${d.d}日`
}

/**
 * A print of a record for the album.
 * @param r - Record.
 * @param note - Its note.
 * @returns Print.
 */
function printOf(r: Rec, note: string): AlbumPrintVM {
  return {
    itemId: r.item.id,
    thumb: thumbOf(r.item),
    photo: r.item.photoId ? photos[r.item.photoId] : undefined,
    name: r.item.name ?? kindName(r.item.kindId),
    note,
    place: placeTitle(r.meal),
  }
}

/**
 * When a returned record was last seen, in words: 去年の11月, 6月, 2024年3月.
 * @param prev - The earlier day.
 * @param now - The period's year.
 * @returns Text.
 */
function sinceText(prev: DayKey, now: number): string {
  if (prev.y === now) return `${prev.m}月`
  if (prev.y === now - 1) return `去年の${prev.m}月`
  return `${prev.y}年${prev.m}月`
}

/** Prefecture of an area name (mock; production reads it from the place data). */
function prefectureOf(area: string): string {
  if (area.startsWith('京都')) return '京都府'
  if (area === '鎌倉') return '神奈川県'
  return '東京都'
}

const kindGroup = new Map(kinds.map((k) => [k.id, k.group]))

/** The owner's words already in the mock (the cover heading of the autumn album). */
const mockWords: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  '2026-autumn': { cover: '京都で、栗きんとんに出会った秋' },
}

/** Lines on how taste moved (one candidate place for 好みのことば, memory.md). */
const tasteNotes: Readonly<
  Record<
    string,
    { lines: string[]; basis: string; evidence: readonly string[] }
  >
> = {
  '2026-autumn': {
    lines: [
      '夏は浅煎りのコーヒーが続き、秋は深煎りに「大好き」が集まりました。',
    ],
    basis: '記録から · 夏と秋のコーヒー',
    evidence: ['m-0614-roast-i1', 'm-1119-yuge-i1'],
  },
}

/** What the owner changed in an album: words per page, and pages taken out. */
export interface AlbumEdits {
  readonly words?: Readonly<Record<string, string>>
  readonly hidden?: readonly string[]
}

/**
 * Builds a season's (or a year's) album: 新しい出会い, 久しぶりの再会, ずっと好き, 「大好き」を付けた品,
 * 行った土地, 好みの移り変わり (memory.md). Each photo appears once. Records of 合わなかった, gaps
 * and amounts are never mentioned.
 * @param state - Mock state.
 * @param id - Album id ("2026-autumn").
 * @param edits - The owner's words and hidden pages.
 * @returns The album, or undefined when the period has no record.
 */
export function selectAlbum(
  state: MockState,
  id: string,
  edits: AlbumEdits = {},
): AlbumVM | undefined {
  const p = parseAlbumId(id)
  if (!p) return undefined
  const s = state
  const all = records(s)
  const inside = all.filter(
    (r) => inPeriod(r.day, p) && r.item.feeling !== 'notForMe',
  )
  if (inside.length === 0) return undefined
  const before = all.filter((r) => dayId(r.day) < dayId(p.start))
  const usedNames = new Set<string>()
  const nameOf = (r: Rec) => r.item.name ?? kindName(r.item.kindId)
  const byBest = (a: Rec, b: Rec) =>
    feelingRank(a.item.feeling) - feelingRank(b.item.feeling) ||
    Number(!a.item.photoId) - Number(!b.item.photoId) ||
    a.meal.at.localeCompare(b.meal.at)
  const chrono = (a: { at: string }, b: { at: string }) =>
    a.at.localeCompare(b.at)

  // 新しい出会い: kinds first kept in this period; one per group so no kind leads.
  const kindsBefore = new Set(before.map((r) => r.item.kindId))
  const bestOfKind = new Map<string, Rec>()
  for (const r of inside) {
    const k = r.item.kindId
    if (!k || kindsBefore.has(k)) continue
    const cur = bestOfKind.get(k)
    if (!cur || byBest(r, cur) < 0) bestOfKind.set(k, r)
  }
  const bestOfGroup = new Map<string, Rec>()
  for (const r of bestOfKind.values()) {
    const g = kindGroup.get(r.item.kindId ?? '') ?? r.item.kindId ?? ''
    const cur = bestOfGroup.get(g)
    if (!cur || byBest(r, cur) < 0) bestOfGroup.set(g, r)
  }
  const fresh = [...bestOfGroup.values()]
    .sort(byBest)
    .slice(0, 6)
    .map((r) => ({
      ...printOf(r, `はじめての${kindName(r.item.kindId)}\n${md(r.day)}`),
      at: r.meal.at,
    }))
    .sort(chrono)
  for (const f of fresh) usedNames.add(f.name)

  // 久しぶりの再会: the same name again after five months or more.
  const returned: (AlbumPrintVM & { at: string })[] = []
  for (const r of inside) {
    const name = r.item.name
    if (!name || usedNames.has(name)) continue
    const prev = [...all]
      .reverse()
      .find((x) => x.item.name === name && x.meal.at < r.meal.at)
    if (!prev || dayId(prev.day) >= dayId(p.start)) continue
    if (daysBetween(prev.day, r.day) < 150) continue
    usedNames.add(name)
    returned.push({
      ...printOf(r, `${sinceText(prev.day, p.y)}以来、また残しています`),
      at: r.meal.at,
    })
  }

  // ずっと好き: liked before this period and liked again in it.
  const liked = (f: Feeling | undefined) => f === 'love' || f === 'like'
  const still = new Map<string, { r: Rec; since: Rec; score: number }>()
  for (const r of inside) {
    const name = r.item.name
    if (!name || usedNames.has(name) || !liked(r.item.feeling)) continue
    const since = before.find(
      (x) => x.item.name === name && liked(x.item.feeling),
    )
    if (!since) continue
    const cur = still.get(name)
    still.set(name, {
      r: cur && byBest(cur.r, r) <= 0 ? cur.r : r,
      since,
      score: (cur?.score ?? 0) + (r.item.feeling === 'love' ? 2 : 1),
    })
  }
  const stillPrints = [...still.values()]
    .sort((a, b) => b.score - a.score || byBest(a.r, b.r))
    .slice(0, 4)
    .map(({ r, since }) => {
      const sp = seasonOfDay(since.day)
      const from =
        sp.y === p.y || (sp.kind === 'winter' && sp.y + 1 === p.y)
          ? `${sp.name}から`
          : `${sp.y}年の${sp.name}から`
      return printOf(r, `${from} · ${feelingLabel[r.item.feeling ?? 'like']}`)
    })
  for (const x of stillPrints) usedNames.add(x.name)

  // 「大好き」を付けた品: the rest of the 大好き, in the order they were kept.
  const loved = inside
    .filter((r) => r.item.feeling === 'love' && !usedNames.has(nameOf(r)))
    .filter((r, i, arr) => arr.findIndex((x) => nameOf(x) === nameOf(r)) === i)
    .slice(0, 12)
    .map((r) => printOf(r, md(r.day)))

  // 行った土地: prefectures, the less visited first.
  const prefs = new Map<string, Rec[]>()
  for (const r of inside) {
    const pl = r.meal.place
    const pref = pl.type === 'home' ? '東京都' : prefectureOf(pl.area)
    prefs.set(pref, [...(prefs.get(pref) ?? []), r])
  }
  const shownPhotos = new Set(
    [...fresh, ...returned, ...stillPrints, ...loved].map((x) => x.itemId),
  )
  const places = [...prefs.entries()]
    .sort((a, b) => a[1].length - b[1].length)
    .map(([name, rs]) => {
      const shops = [
        ...new Set(
          rs.flatMap((r) =>
            r.meal.place.type === 'shop' ? [r.meal.place.name] : [],
          ),
        ),
      ]
      const areaCount = new Map<string, number>()
      for (const r of rs) {
        const pl = r.meal.place
        if (pl.type !== 'home')
          areaCount.set(pl.area, (areaCount.get(pl.area) ?? 0) + 1)
      }
      const areas = [...areaCount.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([a]) => a)
      const days = [...new Set(rs.map((r) => r.dayId))]
      const firstDay = rs[0]?.day
      const parts =
        shops.length <= 3
          ? shops
          : [...areas.slice(0, 6), ...(areas.length > 6 ? ['ほか'] : [])]
      const pick =
        [...rs]
          .reverse()
          .find((r) => r.item.photoId && !shownPhotos.has(r.item.id)) ??
        [...rs].reverse().find((r) => r.item.photoId)
      return {
        name,
        parts,
        when:
          days.length <= 2 && firstDay
            ? days.length === 1
              ? md(firstDay)
              : `${md(firstDay)}ほか`
            : '',
        thumb: pick ? thumbOf(pick.item) : undefined,
      }
    })

  const points = [
    ...new Map(
      inside.flatMap((r) => {
        const pl = placeOf(r.meal)
        return pl ? [[pl.key, pl.at] as const] : []
      }),
    ).values(),
  ]

  // 好みの移り変わり (a candidate; shown only when the records say something).
  const tn = tasteNotes[id]
  const evidence = (tn?.evidence ?? [])
    .map((iid) => all.find((r) => r.item.id === iid))
    .filter((r): r is Rec => r !== undefined)
    .map((r) =>
      printOf(r, `${r.day.y === p.y ? '' : `${r.day.y}年`}${md(r.day)}`),
    )

  const hero =
    fresh.find(
      (f) =>
        f.photo &&
        inside.find((r) => r.item.id === f.itemId)?.item.feeling === 'love',
    ) ??
    inside
      .filter((r) => r.item.photoId)
      .sort(byBest)
      .map((r) => printOf(r, md(r.day)))[0]

  const words = { ...(mockWords[id] ?? {}), ...(edits.words ?? {}) }
  const hidden = new Set(edits.hidden ?? [])
  const endText =
    p.end.y === p.start.y
      ? `${p.end.m}月${p.end.d}日`
      : `${p.end.y}年${p.end.m}月${p.end.d}日`
  const bound = new Date(p.end.y, p.end.m - 1, p.end.d + 1)
  const boundText = `${bound.getFullYear()}年${bound.getMonth() + 1}月${bound.getDate()}日`
  const spanMonths =
    p.kind === 'year'
      ? '1月から12月'
      : [0, 1, 2].map((i) => `${((p.start.m + i - 1) % 12) + 1}月`).join(' · ')
  const strip = <T extends AlbumPrintVM & { at?: string }>(
    x: T,
  ): AlbumPrintVM => ({
    itemId: x.itemId,
    thumb: x.thumb,
    photo: x.photo,
    name: x.name,
    note: x.note,
    place: x.place,
  })
  const pages: AlbumPageVM[] = [
    {
      type: 'cover',
      id: 'cover',
      removable: false,
      year: String(p.y),
      season: p.kind === 'year' ? undefined : p.name,
      name: `${p.name}のアルバム`,
      span: spanMonths,
      hero: hero ? strip(hero) : undefined,
      words: words.cover,
    },
  ]
  if (fresh.length > 0)
    pages.push({
      type: 'prints',
      id: 'new',
      removable: true,
      title: '新しい出会い',
      lead: 'この季節に、はじめて残した種類です。',
      layout: fresh.length >= 3 ? 'grid' : 'rows',
      prints: fresh.map(strip),
      words: words.new,
    })
  if (returned.length > 0)
    pages.push({
      type: 'prints',
      id: 'returned',
      removable: true,
      title: '久しぶりの再会',
      lead: 'しばらく間をおいて、また口にしたものです。',
      layout: returned.length === 1 ? 'feature' : 'rows',
      prints: returned.slice(0, 3).map(strip),
      words: words.returned,
    })
  if (stillPrints.length > 0)
    pages.push({
      type: 'prints',
      id: 'still',
      removable: true,
      title: 'ずっと好き',
      lead: '前の季節から、変わらず「好き」を付けているものです。',
      layout: 'rows',
      prints: stillPrints,
      words: words.still,
    })
  // Six prints to a page; more go on to the next page.
  for (let i = 0; i < loved.length; i += 6) {
    const chunk = loved.slice(i, i + 6)
    const pid = i === 0 ? 'loved' : `loved-${i / 6 + 1}`
    pages.push({
      type: 'prints',
      id: pid,
      removable: true,
      title: '「大好き」を付けた品',
      lead:
        i === 0
          ? 'ほかに、「大好き」を付けたものです。'
          : '前のページからの、つづきです。',
      layout:
        chunk.length >= 3 ? 'grid' : chunk.length === 1 ? 'feature' : 'rows',
      prints: chunk,
      words: words[pid],
    })
  }
  if (places.length >= 2)
    pages.push({
      type: 'places',
      id: 'places',
      removable: true,
      title: '行った土地',
      lead: 'この季節に、記録を残した都道府県です。',
      places,
      points,
      words: words.places,
    })
  if (tn && evidence.length > 0)
    pages.push({
      type: 'note',
      id: 'note',
      removable: true,
      title: '好みの移り変わり',
      lines: tn.lines,
      basis: tn.basis,
      evidence,
      words: words.note,
    })
  const shown = pages.filter((pg) => !(pg.removable && hidden.has(pg.id)))
  shown.push({
    type: 'colophon',
    id: 'colophon',
    removable: false,
    title: 'あとがき',
    span: `${p.start.y}年${p.start.m}月${p.start.d}日〜${endText}`,
    boundOn: boundText,
    lines: [
      '記録から、この季節のページを作成しました。',
      'ページを外したり、ひとことを書き添えたりできます。外したページは、ここから戻せます。',
    ],
    hidden: pages.length - shown.length,
    words: words.colophon,
  })
  return { id, title: albumTitle(p), pages: shown }
}

/**
 * The 日々 card that tells an album is ready (a calmer note than the gallery's draft: no count).
 * @param state - Mock state.
 * @param id - Album id.
 * @returns Card, or undefined.
 */
export function albumCard(state: MockState, id: string): TopCardVM | undefined {
  const p = parseAlbumId(id)
  if (!p || !selectAlbum(state, id)) return undefined
  return { type: 'album', id: `album-${p.kind}`, album: entranceOf(state, p) }
}

/**
 * Album id behind a top card (the shared card carries only the season in its id).
 * @param state - Mock state.
 * @param card - The card.
 * @returns Album id: the latest period of that kind that has begun.
 */
export function albumIdOfCard(
  state: MockState,
  card: TopCardVM,
): string | undefined {
  if (card.type !== 'album') return undefined
  const kind = card.id.replace('album-', '')
  if (
    kind !== 'spring' &&
    kind !== 'summer' &&
    kind !== 'autumn' &&
    kind !== 'winter' &&
    kind !== 'year'
  )
    return undefined
  const t = dayId(todayOf(state))
  for (let y = Number(t.slice(0, 4)); y > Number(t.slice(0, 4)) - 3; y -= 1) {
    const p = periodOf(kind, y)
    if (dayId(p.start) <= t) return p.id
  }
  return undefined
}

/**
 * 毎年の楽しみ: an item liked in the same season last year (memory.md). "○年前の今日" is never
 * used; the card speaks of the season.
 * @param state - Mock state.
 * @returns Card, or undefined when there is none.
 */
export function yearlyCard(state: MockState): TopCardVM | undefined {
  const s = state
  const t = todayOf(s)
  const now = seasonOfDay(t)
  const last = periodOf(now.kind, now.y - 1)
  const all = records(s)
  const thisSeason = new Set(
    all.filter((r) => inPeriod(r.day, now)).map((r) => r.item.name),
  )
  const pick = all
    .filter(
      (r) =>
        inPeriod(r.day, last) &&
        r.item.photoId &&
        (r.item.feeling === 'love' || r.item.feeling === 'like'),
    )
    .sort(
      (a, b) =>
        Number(thisSeason.has(b.item.name)) -
          Number(thisSeason.has(a.item.name)) ||
        feelingRank(a.item.feeling) - feelingRank(b.item.feeling),
    )[0]
  if (!pick) return undefined
  const name = pick.item.name ?? kindName(pick.item.kindId)
  const feeling = feelingLabel[pick.item.feeling ?? 'like']
  const again = thisSeason.has(pick.item.name)
  return {
    type: 'yearly',
    id: 'yearly',
    name,
    title: `去年の${now.name}${again ? 'も' : 'は'}、${name}に「${feeling}」を付けています`,
    // Last year's day carries its year (2025年11月30日), as every date of another year does.
    note: `${shortDay(pick.day, t)} · ${placeTitle(pick.meal)}`,
    thumb: thumbOf(pick.item),
  }
}
