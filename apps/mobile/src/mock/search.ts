import {
  clockTime,
  type DayKey,
  dayNote,
  dayOf,
  feelingLabel,
  type Item,
  type Meal,
  shortDay,
} from '@hinami/domain'
import { qty } from '../screens/search/format'
import type {
  HitRange,
  KindChipVM,
  KindHitVM,
  LabelPhase,
  LabelSearchVM,
  MealHitVM,
  MonthHitVM,
  NameHitVM,
  PhotoRect,
  PlaceHitVM,
  SearchPageVM,
} from '../screens/search/types'
import { kinds } from './data'
import { photo } from './photos'
import { kindName, placeTitle, selectKindPage, thumbOf } from './selectors'
import type { MockState } from './store'

/*
 * 検索 runs on the device (docs/ux/history.md "検索"). Words are compared after folding the
 * differences people do not mean: hiragana and katakana, full and half width, upper and lower
 * case, long vowel marks, middle dots and spaces. Readings kept with names (だっさい) are
 * searched too.
 */

/** Characters dropped before comparing (long vowels, dots, dashes, spaces). */
const ignored = /[ー－―‐\-〜~・･·\s　]/

/** A text folded for comparison, with where each folded unit came from. */
interface Folded {
  readonly text: string
  /** For each UTF-16 unit of `text`: [start, end) in the original string. */
  readonly spans: readonly (readonly [number, number])[]
}

/**
 * Folds a text for comparison and remembers the original position of every unit.
 * @param src - Text as written.
 * @returns Folded text and spans.
 */
function fold(src: string): Folded {
  const units: string[] = []
  const spans: [number, number][] = []
  let i = 0
  while (i < src.length) {
    const cp = src.codePointAt(i) ?? 0
    const ch = String.fromCodePoint(cp)
    const start = i
    i += ch.length
    let piece = ch.normalize('NFKC').toLowerCase()
    piece = piece.replace(/[ァ-ヶ]/g, (k) =>
      String.fromCharCode(k.charCodeAt(0) - 0x60),
    )
    if (piece === '゙' || piece === '゚') {
      const last = units.length - 1
      const prevSpan = spans[last]
      if (last >= 0 && prevSpan) {
        units[last] = `${units[last]}${piece}`.normalize('NFC')
        prevSpan[1] = i
      }
      continue
    }
    for (const unit of piece.split('')) {
      if (ignored.test(unit)) continue
      units.push(unit)
      spans.push([start, i])
    }
  }
  return { text: units.join(''), spans }
}

/**
 * Folds a query (no positions needed).
 * @param q - What was typed.
 * @returns Folded query.
 */
export function foldQuery(q: string): string {
  return fold(q).text
}

/**
 * Finds where a folded query appears in a text.
 * @param text - Text as written.
 * @param fq - Folded query.
 * @returns The matching part of the original text, or undefined.
 */
function hitIn(text: string | undefined, fq: string): HitRange | undefined {
  if (!text || !fq) return undefined
  const f = fold(text)
  const at = f.text.indexOf(fq)
  if (at < 0) return undefined
  const first = f.spans[at]
  const last = f.spans[at + fq.length - 1]
  if (!first || !last) return undefined
  return { start: first[0], end: last[1] }
}

/**
 * Tells whether a folded query appears in any of the texts.
 * @param fq - Folded query.
 * @param texts - Texts as written.
 * @returns True when one of them contains it.
 */
function anyHit(fq: string, ...texts: (string | undefined)[]): boolean {
  return texts.some((t) => t !== undefined && fold(t).text.includes(fq))
}

/** Readings kept when a name candidate was put in (docs/ux/history.md "名前の候補"). */
const nameReadings: Readonly<Record<string, string>> = {
  '而今 純米吟醸': 'じこん じゅんまいぎんじょう',
  '十四代 本丸': 'じゅうよんだい ほんまる',
  '白州 12年': 'はくしゅう',
  寒ぶり: 'かんぶり',
  栗きんとん: 'くりきんとん',
  抹茶: 'まっちゃ',
}

/** Readings of kind names that are written in kanji. */
const kindReadings: Readonly<Record<string, string>> = {
  sake: 'にほんしゅ',
  wagashi: 'わがし',
  sushi: 'すし',
  sashimi: 'さしみ',
  yakitori: 'やきとり',
  egg: 'たまごりょうり',
  soup: 'しるもの',
  donburi: 'どんぶり',
  bento: 'べんとう',
  gyoza: 'ぎょうざ',
  tea: 'おちゃ',
  fish: 'さかなりょうり',
  meat: 'にくりょうり',
}

/** Words searched lately in the mock, newest first. */
export const mockRecentSearches: readonly string[] = [
  'ブレンド',
  '日本酒',
  '麺屋 ひかり',
]

/**
 * Today in the mock.
 * @param state - Mock state.
 * @returns Today's day key.
 */
function today(state: MockState): DayKey {
  return dayOf(new Date(state.now))
}

/**
 * Items of a meal, in the order they were taken.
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
 * Items of a kind, newest first.
 * @param state - Mock state.
 * @param kindId - Kind.
 * @param sub - Optional fine kind.
 * @returns Items.
 */
function itemsOfKind(state: MockState, kindId: string, sub?: string): Item[] {
  const at = new Map(state.meals.map((m) => [m.id, m.at]))
  return state.items
    .filter((i) => i.kindId === kindId && (!sub || i.subKind === sub))
    .sort((a, b) =>
      (at.get(b.mealId) ?? '').localeCompare(at.get(a.mealId) ?? ''),
    )
}

/**
 * Builds 検索 before typing: recent words and the kinds recorded most.
 * @param state - Mock state.
 * @param recent - Words searched lately.
 * @returns The start page.
 */
export function selectSearchStart(
  state: MockState,
  recent: readonly string[] = mockRecentSearches,
): SearchPageVM {
  const chips: KindChipVM[] = kinds
    .map((k) => ({ k, its: itemsOfKind(state, k.id) }))
    .filter(({ its }) => its.length >= 2)
    .sort((a, b) => b.its.length - a.its.length)
    .slice(0, 8)
    .map(({ k, its }) => {
      const page = selectKindPage(state, k.id)
      const best = state.items.find((i) => i.id === page.cover?.itemId)
      const cover =
        (best?.photoId ? best : undefined) ??
        its.find((i) => i.photoId) ??
        its[0]
      return {
        kindId: k.id,
        name: k.name,
        count: its.length,
        cover: cover ? thumbOf(cover) : { itemId: k.id, name: k.name },
      }
    })
  return {
    type: 'start',
    recent: state.items.length === 0 ? [] : recent,
    kinds: chips,
    records: state.items.length,
  }
}

/**
 * Kind pages that match the query: a kind name (or its reading), or a fine kind (深煎り,
 * 醤油ラーメン). A page exists once two items of the kind are kept.
 * @param state - Mock state.
 * @param fq - Folded query.
 * @returns Kind hits, exact names first.
 */
function kindHits(state: MockState, fq: string): KindHitVM[] {
  const out: (KindHitVM & { exact: boolean })[] = []
  for (const k of kinds) {
    const all = itemsOfKind(state, k.id)
    if (all.length < 2) continue
    const nameHit = anyHit(fq, k.name, kindReadings[k.id])
    const sub = nameHit
      ? undefined
      : k.subKinds.find(
          (s) =>
            fold(s).text.includes(fq) ||
            fold(`${s}${k.name}`).text === fq ||
            (kindReadings[k.id] !== undefined &&
              fold(`${s}${kindReadings[k.id]}`).text === fq),
        )
    if (!nameHit && !sub) continue
    const its = itemsOfKind(state, k.id, sub)
    if (its.length === 0) continue
    const page = selectKindPage(state, k.id, sub)
    const coverItem =
      state.items.find((i) => i.id === page.cover?.itemId) ??
      its.find((i) => i.photoId) ??
      its[0]
    if (!coverItem) continue
    const best = page.cover?.name
    out.push({
      kindId: k.id,
      kindName: k.name,
      sub,
      cover: thumbOf(coverItem),
      note: [best ? `いちばん ${best}` : undefined, qty(its.length, '品')]
        .filter(Boolean)
        .join(' · '),
      exact: fold(sub ?? k.name).text === fq,
    })
  }
  return out
    .sort((a, b) => Number(b.exact) - Number(a.exact))
    .slice(0, 3)
    .map(({ exact: _exact, ...rest }) => rest)
}

/**
 * The note under a folded name, after its place: how many times, when, and the feeling.
 * @param state - Mock state.
 * @param latest - Newest item of the name.
 * @param meal - Its meal.
 * @param count - How many items share the name.
 * @returns Note text.
 */
function nameNote(
  state: MockState,
  latest: Item,
  meal: Meal | undefined,
  count: number,
): string {
  const t = today(state)
  const when = meal ? shortDay(dayOf(new Date(meal.at)), t) : ''
  return [
    count > 1 ? qty(count, '回') : undefined,
    count > 1 ? `最後 ${when}` : when,
    latest.feeling ? feelingLabel[latest.feeling] : undefined,
  ]
    .filter(Boolean)
    .join(' · ')
}

/**
 * Items that match: by name, reading or memo, or because their kind (or fine kind) matched.
 * Same names fold into one line, newest first.
 * @param state - Mock state.
 * @param fq - Folded query.
 * @param kindsHit - Kind pages that matched (their items join the list).
 * @returns Name lines.
 */
function nameHits(
  state: MockState,
  fq: string,
  kindsHit: readonly KindHitVM[],
): NameHitVM[] {
  const mealOf = new Map(state.meals.map((m) => [m.id, m]))
  const byKind = (i: Item) =>
    kindsHit.some(
      (k) => k.kindId === i.kindId && (!k.sub || k.sub === i.subKind),
    )
  const matched = state.items
    .map((i) => {
      const name = i.name ?? kindName(i.kindId)
      const viaName = anyHit(fq, name, i.name ? nameReadings[i.name] : '')
      const viaMemo = !viaName && anyHit(fq, i.memo)
      return { i, name, viaName, viaMemo, ok: viaName || viaMemo || byKind(i) }
    })
    .filter((x) => x.ok)
    .sort((a, b) =>
      (mealOf.get(b.i.mealId)?.at ?? '').localeCompare(
        mealOf.get(a.i.mealId)?.at ?? '',
      ),
    )
  const groups = new Map<string, typeof matched>()
  for (const x of matched) {
    const key = fold(x.name).text
    groups.set(key, [...(groups.get(key) ?? []), x])
  }
  return [...groups.entries()].map(([key, xs]) => {
    const first = xs[0]
    if (!first) throw new Error('empty name group')
    const meal = mealOf.get(first.i.mealId)
    const memoOwner = xs.find((x) => x.viaMemo)
    return {
      key,
      itemId: first.i.id,
      name: { text: first.name, hit: hitIn(first.name, fq) },
      place: meal ? placeTitle(meal) : undefined,
      note: nameNote(state, first.i, meal, xs.length),
      memo:
        memoOwner?.i.memo !== undefined
          ? { text: memoOwner.i.memo, hit: hitIn(memoOwner.i.memo, fq) }
          : undefined,
      count: xs.length,
      thumb: thumbOf(first.i),
      kindName: kindName(first.i.kindId) || undefined,
    }
  })
}

/**
 * The names of a meal's items on one line: 而今 純米吟醸、十四代 本丸 ほか2品.
 * @param its - Items of the meal.
 * @returns Names.
 */
function itemLine(its: readonly Item[]): string {
  const names = its.slice(0, 3).map((i) => i.name ?? kindName(i.kindId))
  const more = its.length - names.length
  return `${names.join('、')}${more > 0 ? ` ほか${qty(more, '品')}` : ''}`
}

/**
 * Builds one meal line under 店と地域. When every meal is at the same place, the place moves to
 * a header and each line leads with its date instead.
 * @param state - Mock state.
 * @param meal - The meal.
 * @param fq - Folded query (for the hits), or empty.
 * @param dateTitle - Lead with the date (the place is in the header).
 * @returns Meal line.
 */
function mealHit(
  state: MockState,
  meal: Meal,
  fq: string,
  dateTitle = false,
): MealHitVM {
  const t = today(state)
  const its = itemsOf(state, meal)
  const title = placeTitle(meal)
  const area = meal.place.type === 'shop' ? meal.place.area : undefined
  const day = dayNote(dayOf(new Date(meal.at)), t)
  const time = clockTime(new Date(meal.at))
  const date = `${day} · ${time}`
  const memoHit = hitIn(meal.memo, fq)
  const memo =
    meal.memo && memoHit ? { text: meal.memo, hit: memoHit } : undefined
  const common = {
    mealId: meal.id,
    memo,
    items: itemLine(its),
    thumbs: its.slice(0, 4).map(thumbOf),
    more: Math.max(0, its.length - 4),
    a11yLabel: `${title}、${day} ${time}、${itemLine(its)}`,
  }
  if (dateTitle) {
    return {
      ...common,
      title: { text: day },
      note: { text: time },
      dateLead: true,
    }
  }
  const areaHit = area ? hitIn(area, fq) : undefined
  return {
    ...common,
    dateLead: false,
    title: { text: title, hit: hitIn(title, fq) },
    note: {
      text: area ? `${date} · ${area}` : date,
      hit: areaHit
        ? {
            start: areaHit.start + date.length + 3,
            end: areaHit.end + date.length + 3,
          }
        : undefined,
    },
  }
}

/**
 * The key of a meal's place (a shop, 家, or an area).
 * @param meal - The meal.
 * @returns Key.
 */
function placeKey(meal: Meal): string {
  const p = meal.place
  if (p.type === 'shop') return `shop:${p.shopId}`
  if (p.type === 'home') return 'home'
  return `area:${p.area}`
}

/**
 * The header of 店と地域 when every meal is at one place: the place, its area, how many times
 * and since when (前にも, for a shop).
 * @param state - Mock state.
 * @param meals - Meals, newest first (more than one, all at one place).
 * @param fq - Folded query.
 * @returns Header.
 */
function placeHeader(
  state: MockState,
  meals: readonly Meal[],
  fq: string,
): PlaceHitVM | undefined {
  const first = meals[meals.length - 1]
  const latest = meals[0]
  if (!first || !latest || meals.length < 2) return undefined
  if (new Set(meals.map(placeKey)).size !== 1) return undefined
  const title = placeTitle(latest)
  const area = latest.place.type === 'shop' ? latest.place.area : undefined
  const since = dayNote(dayOf(new Date(first.at)), today(state)).replace(
    / .曜日$/,
    '',
  )
  return {
    title: { text: title, hit: hitIn(title, fq) },
    note: [area, qty(meals.length, '回'), `はじめて ${since}`]
      .filter(Boolean)
      .join(' · '),
  }
}

/**
 * The summary of a month: 記録 N 件 · 外食 N 回 · N 軒 (docs/ux/history.md "月のまとめ").
 * Home is not 外食; meals whose shop was not decided count as 外食 but not as a shop. When every
 * meal is at one place (its header says how many times), only the records are counted.
 * @param state - Mock state.
 * @param meals - Meals of the month.
 * @param onePlace - Every meal is at the same place.
 * @returns Summary text.
 */
function monthSummary(
  state: MockState,
  meals: readonly Meal[],
  onePlace = false,
): string {
  const records = meals.reduce((n, m) => n + itemsOf(state, m).length, 0)
  if (onePlace) return `記録${qty(records, '件')}`
  const out = meals.filter(
    (m) => m.place.type !== 'home' && m.itemIds.length > 0,
  ).length
  const shops = new Set(
    meals.flatMap((m) => (m.place.type === 'shop' ? [m.place.shopId] : [])),
  ).size
  return [
    `記録${qty(records, '件')}`,
    out > 0 ? `外食${qty(out, '回')}` : undefined,
    shops > 0 ? qty(shops, '軒') : undefined,
  ]
    .filter(Boolean)
    .join(' · ')
}

/**
 * Groups meals by month, newest first, with the month heading and summary.
 * @param state - Mock state.
 * @param meals - Meals, newest first.
 * @param fq - Folded query.
 * @param dateTitle - Every meal is at one place; lines lead with their dates.
 * @returns Months.
 */
function byMonth(
  state: MockState,
  meals: readonly Meal[],
  fq: string,
  dateTitle = false,
): MonthHitVM[] {
  const t = today(state)
  const groups = new Map<string, { key: DayKey; meals: Meal[] }>()
  for (const m of meals) {
    const d = dayOf(new Date(m.at))
    const id = `${d.y}-${String(d.m).padStart(2, '0')}`
    const g = groups.get(id) ?? { key: d, meals: [] }
    g.meals.push(m)
    groups.set(id, g)
  }
  return [...groups.entries()].map(([id, g]) => ({
    id,
    heading: g.key.y === t.y ? `${g.key.m}月` : `${g.key.y}年${g.key.m}月`,
    summary: monthSummary(state, g.meals, dateTitle),
    meals: g.meals.map((m) => mealHit(state, m, fq, dateTitle)),
  }))
}

/**
 * Meals whose place (shop, 家, area) or meal memo matches.
 * @param state - Mock state.
 * @param fq - Folded query.
 * @returns Meals, newest first.
 */
function placeMeals(state: MockState, fq: string): Meal[] {
  return [...state.meals]
    .filter((m) => {
      const area = m.place.type === 'home' ? undefined : m.place.area
      return anyHit(fq, placeTitle(m), area, m.memo)
    })
    .sort((a, b) => b.at.localeCompare(a.at))
}

/**
 * Builds 検索: before typing, the results (kind pages → names → shops and areas), or none.
 * @param state - Mock state.
 * @param query - What was typed.
 * @param recent - Words searched lately (shown before typing).
 * @returns The page.
 */
export function selectSearchPage(
  state: MockState,
  query: string,
  recent?: readonly string[],
): SearchPageVM {
  const fq = foldQuery(query)
  if (!fq) return selectSearchStart(state, recent)
  const kindsHit = kindHits(state, fq)
  const names = nameHits(state, fq, kindsHit)
  const meals = placeMeals(state, fq)
  if (kindsHit.length === 0 && names.length === 0 && meals.length === 0) {
    const start = selectSearchStart(state, [])
    return {
      type: 'none',
      query,
      kinds: start.type === 'start' ? start.kinds.slice(0, 4) : [],
    }
  }
  const itemMeals = names.length
    ? state.items
        .filter((i) =>
          names.some((n) => n.key === fold(i.name ?? kindName(i.kindId)).text),
        )
        .map((i) => i.mealId)
    : []
  const place = placeHeader(state, meals, fq)
  const kindMeals = kindsHit.flatMap((k) =>
    itemsOfKind(state, k.kindId, k.sub).map((i) => i.mealId),
  )
  return {
    type: 'results',
    query,
    kinds: kindsHit,
    names,
    place,
    months: byMonth(state, meals, fq, place !== undefined),
    mealCount: meals.length,
    mapMealIds: [
      ...new Set([...meals.map((m) => m.id), ...itemMeals, ...kindMeals]),
    ],
  }
}

/**
 * The meals a search would put on the map (for 日々's 地図 opened with `?q=`).
 * @param state - Mock state.
 * @param query - What was typed.
 * @returns Meal ids.
 */
export function selectSearchMealIds(
  state: MockState,
  query: string,
): readonly string[] {
  const page = selectSearchPage(state, query)
  return page.type === 'results' ? page.mapMealIds : []
}

/**
 * What the mock "reads" from each placeholder photo (the words really printed on it) and where
 * the label sits in the photo.
 */
const labelReads: Readonly<
  Record<string, { words: readonly string[]; label: PhotoRect }>
> = {
  /** A sake bottle: 尾瀬の雪どけ 純米大吟醸 on a vertical label. */
  sakeBottle: {
    words: ['尾瀬の雪どけ', '純米大吟醸'],
    label: { x: 0.69, y: 0.17, w: 0.23, h: 0.48 },
  },
  /** An Italian wine label. */
  wineLabel: {
    words: ['Vino e Visciole', 'di Pergola', 'Selezione'],
    label: { x: 0.3, y: 0.24, w: 0.62, h: 0.42 },
  },
  /** Sake cups with brush lettering: not readable on the device. */
  sake: { words: [], label: { x: 0.06, y: 0.46, w: 0.42, h: 0.31 } },
}

/** Route phases of ラベルで探す (the result is decided by what was read). */
export type LabelRoutePhase = 'aim' | 'locked' | 'reading' | 'result'

/**
 * Builds ラベルで探す for a photo. Production reads the words on the device (Vision text
 * recognition); the mock has the words of each placeholder photo.
 * @param state - Mock state.
 * @param photoKey - Photo in the viewfinder (or chosen from the library).
 * @param phase - Where the route is.
 * @param selected - Word picked among those read (defaults to the first).
 * @returns The screen.
 */
export function selectLabelSearch(
  state: MockState,
  photoKey: string,
  phase: LabelRoutePhase,
  selected?: string,
): LabelSearchVM {
  const read = labelReads[photoKey] ?? {
    words: [],
    label: { x: 0.2, y: 0.3, w: 0.6, h: 0.4 },
  }
  const base = {
    photo: photo(photoKey),
    label: read.label,
    words: [] as readonly string[],
    names: [] as readonly NameHitVM[],
    meals: [] as readonly MealHitVM[],
    count: 0,
  }
  if (phase !== 'result') return { ...base, phase }
  if (read.words.length === 0) return { ...base, phase: 'unreadable' }
  const word = selected ?? read.words[0] ?? ''
  const fq = foldQuery(word)
  const names = nameHits(state, fq, [])
  const meals = names.length === 0 ? placeMeals(state, fq) : []
  const count =
    names.reduce((n, x) => n + x.count, 0) + (names.length ? 0 : meals.length)
  const resultPhase: LabelPhase = count > 0 ? 'found' : 'none'
  return {
    ...base,
    phase: resultPhase,
    words: read.words,
    selected: word,
    names,
    meals: meals.slice(0, 3).map((m) => mealHit(state, m, fq)),
    count,
  }
}
