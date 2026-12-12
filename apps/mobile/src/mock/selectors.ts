import { stampDate, stampTilt } from '@hinami/design'
import {
  type Achievement,
  clockTime,
  type DayKey,
  dayHeading,
  dayId,
  dayNote,
  dayOf,
  daysBetween,
  type Feeling,
  feelingLabel,
  feelingOrder,
  type Item,
  latestStage,
  type Meal,
  nextStage,
  type Photo,
  type Place,
  rankOf,
  shortDay,
  stageStampWords,
  stageWords,
  weekdayOf,
} from '@hinami/domain'
import type { PreviousVM } from '../screens/record/types'
import type {
  AchievementEntryVM,
  AchievementsVM,
  DaysVM,
  DayVM,
  FriendsVM,
  KindPageVM,
  KindTileVM,
  MealRowVM,
  MealSheetVM,
  MealVM,
  PreviousRecordVM,
  PreviousSheetVM,
  RankTierVM,
  RecordLineVM,
  SearchVM,
  StampVM,
  StripVM,
  TasteVM,
  ThumbVM,
  TopCardVM,
} from '../screens/types'
import { friendMeals, friends, kinds, notices } from './data'
import { photos } from './photos'
import {
  sampleDayLabel,
  sampleMeals,
  sampleShelf,
  sampleShelfLabel,
} from './sample'
import { currentMeal, type MockState } from './store'

/**
 * Reads the day of an ISO time or an ISO date ("2026-11-22"), without time-zone surprises. A
 * time belongs to the day that starts at 5:00 (recording.md).
 * @param iso - ISO date or time.
 * @returns Its day.
 */
export function dayFromIso(iso: string): DayKey {
  if (iso.includes('T')) return dayOf(new Date(iso))
  const [y = 0, m = 1, d = 1] = iso.slice(0, 10).split('-').map(Number)
  return { y, m, d }
}

/**
 * The date printed in a stamp (26.11.22): the day the moment belongs to, so a stamp pressed at
 * 0:30 carries the night before, as the record does (大晦日のそば at 0:10 on 1 January is dated
 * 31 December).
 * @param iso - ISO date or time.
 * @returns Stamp date.
 */
export function stampDateOf(iso: string): string {
  const d = dayFromIso(iso)
  return stampDate(new Date(d.y, d.m - 1, d.d))
}

const kindById = new Map(kinds.map((k) => [k.id, k]))

/**
 * The name of a kind.
 * @param id - Kind id.
 * @returns Its name, or an empty string.
 */
export function kindName(id: string | undefined): string {
  return (id && kindById.get(id)?.name) || ''
}

/** Prefix of the "その他" kind of a top level (other:麺 is その他の麺). */
export const otherKindPrefix = 'other:'

/**
 * The top kind of a kind (麺, 酒 ...).
 * @param id - Kind id (or other:<top level>).
 * @returns Its top kind, or undefined while the item has no kind.
 */
export function kindGroup(id: string | undefined): string | undefined {
  if (!id) return undefined
  if (id.startsWith(otherKindPrefix)) return id.slice(otherKindPrefix.length)
  return kindById.get(id)?.group
}

/**
 * Builds a thumbnail view model for an item.
 * @param item - The item.
 * @returns Photo or slip.
 */
export function thumbOf(item: Item): ThumbVM {
  return {
    itemId: item.id,
    photo: item.photoId ? photos[item.photoId] : undefined,
    crop: item.crop,
    name: item.name ?? kindName(item.kindId),
    kindName: kindName(item.kindId),
    kindGroup: kindGroup(item.kindId),
  }
}

/**
 * The title of a meal's place: the shop, 家, or the area.
 * @param meal - The meal.
 * @returns Title text.
 */
export function placeTitle(meal: Meal): string {
  return placeName(meal.place)
}

/**
 * The name of a place: the shop, 家, or the area.
 * @param p - The place.
 * @returns Its name.
 */
export function placeName(p: Place): string {
  if (p.type === 'shop') return p.name
  if (p.type === 'home') return '家'
  return p.area
}

/**
 * Today's day key.
 * @param state - Mock state.
 * @returns The day of "now".
 */
function today(state: MockState): DayKey {
  return dayOf(new Date(state.now))
}

/**
 * The full "when" line of a meal: 昨日 · 11月28日 土曜日 · 19:30.
 * @param state - Mock state.
 * @param at - ISO time.
 * @returns When text.
 */
function whenLine(state: MockState, at: string): string {
  const d = dayOf(new Date(at))
  const t = today(state)
  const head = dayHeading(d, t)
  const note = dayNote(d, t)
  const time = clockTime(new Date(at))
  return head === '今日' || head === '昨日'
    ? `${head} · ${note} · ${time}`
    : `${note} · ${time}`
}

/**
 * The meal's own photos (a menu, the shop), in the order they were kept.
 * @param meal - The meal.
 * @returns Its photos.
 */
export function mealPhotosOf(meal: Meal): Photo[] {
  return meal.mealPhotoIds
    .map((k) => photos[k])
    .filter((p): p is Photo => p !== undefined)
}

/**
 * Builds the row of one meal.
 * @param state - Mock state.
 * @param meal - The meal.
 * @returns Row view model.
 */
function mealRow(state: MockState, meal: Meal): MealRowVM {
  const its = meal.itemIds
    .map((id) => state.items.find((i) => i.id === id))
    .filter((i): i is Item => i !== undefined)
  return {
    id: meal.id,
    title: placeTitle(meal),
    placeType: meal.place.type,
    area: meal.place.type === 'shop' ? meal.place.area : undefined,
    time: clockTime(new Date(meal.at)),
    thumbs: its.map(thumbOf),
    mealPhotos: mealPhotosOf(meal),
    names: its.map((i) => i.name),
  }
}

/**
 * Meals sorted newest first.
 * @param state - Mock state.
 * @returns Meals.
 */
function sortedMeals(state: MockState): Meal[] {
  return [...state.meals].sort((a, b) => b.at.localeCompare(a.at))
}

/**
 * Picks the one card for the top of 日々 (one at a time, in the order of navigation.md).
 * @param state - Mock state.
 * @returns The card, if any.
 */
export function topCard(state: MockState): TopCardVM | undefined {
  const cards = allTopCards(state)
  const card = cards.find((c) => !state.dismissed.includes(c.id))
  // A card put away for good stays as its one line until 日々 is next opened, and the next card
  // waits behind it (one card at a time).
  if (
    card &&
    (card.type === 'feeling' || card.type === 'yearly') &&
    state.putAway.includes(card.id)
  )
    return { ...card, putAway: true }
  return card
}

/**
 * Every card that could be shown at the top of 日々, in priority order.
 * @param state - Mock state.
 * @returns Cards.
 */
export function allTopCards(state: MockState): TopCardVM[] {
  // Before the first record, no card: the page itself shows what will come, and news from
  // before the person joined is not theirs to catch up on.
  if (state.meals.length === 0) return []
  const cards: TopCardVM[] = []
  const t = today(state)
  const asked = sortedMeals(state)
    .flatMap((m) =>
      m.itemIds.map((id) => ({
        m,
        item: state.items.find((i) => i.id === id),
      })),
    )
    .find(
      ({ m, item }) =>
        item &&
        !item.feeling &&
        daysBetween(dayOf(new Date(m.at)), t) >= 1 &&
        daysBetween(dayOf(new Date(m.at)), t) <= 7 &&
        item.photoId,
    )
  if (asked?.item) {
    const name = asked.item.name ?? kindName(asked.item.kindId)
    cards.push({
      type: 'feeling',
      id: `feeling-${asked.item.id}`,
      itemId: asked.item.id,
      name,
      question: `${name}は、いかがでしたか？`,
      note: `${placeTitle(asked.m)} · ${shortDay(dayOf(new Date(asked.m.at)), t)}`,
      // The first time a feeling is asked, say once that the answers are the person's own:
      // whoever shares HINAMI with family should not wonder if they read 合わなかった.
      aside: state.items.some((i) => i.feeling)
        ? undefined
        : '回答は、あなたにだけ見えます。',
      thumb: thumbOf(asked.item),
    })
  }
  const unread = notices.find((n) => !n.read)
  if (unread)
    cards.push({
      type: 'notice',
      id: unread.id,
      title: unread.title,
      body: unread.body,
    })
  const ramenBest = state.items.find((i) => i.id === 'm-1124-aoba-i1')
  if (ramenBest) {
    cards.push({
      type: 'best',
      id: 'best-ramen',
      kindId: 'ramen',
      kindName: 'ラーメン',
      itemName: ramenBest.name ?? '',
      place: '中華そば 青葉',
      thumb: thumbOf(ramenBest),
    })
  }
  return cards
}

/**
 * How the feeling of the last time is told in 前にも, right after 前回は11月25日で. The three
 * that are names of a feeling are set in 「」, so they read as the feeling given and not as a plain
 * word (2026-12-10, the maker: 前回は10月20日で、好きでした。→ 前回は10月20日で「好き」でした。).
 * 合わなかった is said as a verb, as 「合わなかった」でした does not read.
 */
const feelingWas: Readonly<Record<Feeling, string>> = {
  love: '「大好き」でした',
  like: '「好き」でした',
  okay: '「ふつう」でした',
  notForMe: '、合いませんでした',
}

/**
 * 前にも as one sentence, as a person would say it: which time this is, then when the last time
 * was and how it was (4回目です。前回は11月25日で「大好き」でした。). Not facts joined by dots,
 * which read cold and like a record (2026-12-08, the maker: 「前にも · 11/25 · 4度目」は
 * イケてない). Without a feeling it says the last time was kept (前回は11月25日に記録しました。),
 * not 前回は11月25日でした。, which reads as if the sentence stopped halfway (2026-12-10, the
 * maker). 今日 and 昨日 take no に, as people say them.
 * @param time - Which time this is (the last time is time - 1).
 * @param day - The last time's day: 今日, 昨日, 11月25日 (dayHeading).
 * @param feeling - How the last time was, when given.
 * @returns The sentence.
 */
export function previousText(
  time: number,
  day: string,
  feeling?: Feeling,
): string {
  if (feeling) return `${time}回目です。前回は${day}で${feelingWas[feeling]}。`
  const when = day === '今日' || day === '昨日' ? day : `${day}に`
  return `${time}回目です。前回は${when}記録しました。`
}

/**
 * The records kept under one name before a time, newest first: what 前にも counts, and what
 * これまでの記録 lists.
 * @param state - Mock state.
 * @param name - The name.
 * @param before - Only records before this time count.
 * @param exceptId - The item itself.
 * @returns Each record with its meal.
 */
function keptBefore(
  state: MockState,
  name: string,
  before: string,
  exceptId?: string,
): { readonly i: Item; readonly m: Meal }[] {
  const mealOf = new Map(state.meals.map((m) => [m.id, m]))
  return state.items
    .filter((i) => i.id !== exceptId && i.name === name)
    .flatMap((i) => {
      const m = mealOf.get(i.mealId)
      return m && m.at < before ? [{ i, m }] : []
    })
    .sort((a, b) => b.m.at.localeCompare(a.m.at))
}

/**
 * 前にも: the newest earlier record with the same name, with how many times it has been kept.
 * @param state - Mock state.
 * @param name - The name.
 * @param before - Only records before this time count.
 * @param exceptId - The item itself.
 * @returns The line, or undefined.
 */
export function previousOf(
  state: MockState,
  name: string | undefined,
  before: string,
  exceptId?: string,
): PreviousVM | undefined {
  const n = name?.trim()
  if (!n) return undefined
  const t = dayOf(new Date(state.now))
  const same = keptBefore(state, n, before, exceptId)
  const last = same[0]
  if (!last) return undefined
  const feeling: Feeling | undefined = last.i.feeling
  return {
    itemId: last.i.id,
    text: previousText(
      same.length + 1,
      dayHeading(dayOf(new Date(last.m.at)), t),
      feeling,
    ),
  }
}

/**
 * これまでの記録: every earlier record of a name, opened from 前にも. It is opened at the newest
 * of them (the 前回 of the sentence) and lists that one and all before it, newest first, so it
 * holds the same records the sentence counts, also for a record not kept yet.
 * @param state - Mock state.
 * @param itemId - The newest earlier record (PreviousVM.itemId).
 * @returns The sheet, or undefined.
 */
export function selectPreviousSheet(
  state: MockState,
  itemId: string,
): PreviousSheetVM | undefined {
  const item = state.items.find((i) => i.id === itemId)
  const meal = item && state.meals.find((m) => m.id === item.mealId)
  const name = item?.name?.trim()
  if (!item || !meal || !name) return undefined
  const t = dayOf(new Date(state.now))
  const records = [
    { i: item, m: meal },
    ...keptBefore(state, name, meal.at, item.id),
  ].map(({ i, m }): PreviousRecordVM => {
    const heading = dayHeading(dayOf(new Date(m.at)), t)
    const note = `${clockTime(new Date(m.at))} · ${placeTitle(m)}`
    const memo = i.memo?.trim() || undefined
    return {
      itemId: i.id,
      heading,
      note,
      feeling: i.feeling,
      memo,
      thumb: thumbOf(i),
      a11yLabel: [
        heading,
        note.replace(' · ', '、'),
        i.feeling ? feelingLabel[i.feeling] : undefined,
        memo ? `メモ ${memo}` : undefined,
      ]
        .filter(Boolean)
        .join('、'),
    }
  })
  return {
    title: name,
    note: `前に記録した${records.length}回`,
    records,
  }
}

/** Why しるし were won outside the moment of keeping a record. */
export type LateReason = 'added' | 'offline'

/**
 * The note under しるしを N つ獲得しました, saying why they came now rather than when the
 * records were kept.
 * @param reason - HINAMI added しるし (or kinds) that past records already meet, or records kept
 *   without a signal were checked later.
 * @returns The note.
 */
export function lateNote(reason: LateReason): string {
  return reason === 'added'
    ? 'HINAMI に新しいしるしが加わり、これまでの記録で獲得しました。'
    : '電波がなかったときの記録を確かめたところ、しるしを獲得していました。'
}

/**
 * Cards shown only in the gallery (they appear on other dates).
 * @param state - Mock state.
 * @returns Cards for the album, a year ago, the first hint, and late achievements.
 */
export function seasonalCards(state: MockState): TopCardVM[] {
  const lastYear = state.items.find((i) => i.id === 'm-251130-hikari-i1')
  const pressed = achievementStamps(state).find((s) => s.date)
  return [
    { type: 'hint', id: 'hint' },
    ...(pressed
      ? [
          {
            type: 'lateAchievements' as const,
            id: 'late',
            count: 2,
            note: lateNote('added'),
            stamp: pressed,
          },
        ]
      : []),
    {
      type: 'album',
      id: 'album-autumn',
      album: {
        id: '2026-autumn',
        title: '2026 秋のアルバム',
        note: '9月から11月を作成しました',
        thumbs: ['french', 'wagashi', 'sakeBottle', 'coffee3'].flatMap((k) => {
          const photo = photos[k]
          return photo ? [{ itemId: `album-${k}`, photo }] : []
        }),
        year: '2026',
        season: '秋',
      },
    },
    ...(lastYear
      ? [
          {
            type: 'yearly' as const,
            id: 'yearly',
            name: '特製醤油らーめん',
            title: '去年の秋も、特製醤油らーめんに「大好き」を付けています',
            note: '2025年11月30日 · 麺屋 ひかり',
            thumb: thumbOf(lastYear),
          },
        ]
      : []),
  ]
}

/**
 * Builds 日々 (the 日 view).
 * @param state - Mock state.
 * @returns Days with their meals and the top card.
 */
export function selectDays(state: MockState): DaysVM {
  const t = today(state)
  const groups = new Map<string, { key: DayKey; meals: Meal[] }>()
  for (const m of sortedMeals(state)) {
    const key = dayOf(new Date(m.at))
    if (key.y < t.y) continue
    const id = dayId(key)
    const g = groups.get(id) ?? { key, meals: [] }
    g.meals.push(m)
    groups.set(id, g)
  }
  const days: DayVM[] = [...groups.entries()].map(([id, g]) => {
    const heading = dayHeading(g.key, t)
    const note = dayNote(g.key, t)
    return {
      id,
      heading,
      // 今日・昨日 get the date and weekday; dated headings only add the weekday, so the date
      // is not printed twice (11月25日 · 水曜日).
      note: heading === '今日' || heading === '昨日' ? note : weekdayOf(g.key),
      a11yLabel:
        heading === '今日' || heading === '昨日' ? `${heading}、${note}` : note,
      meals: g.meals.map((m) => mealRow(state, m)),
    }
  })
  const first = [...state.meals].sort((a, b) => a.at.localeCompare(b.at))[0]
  const firstDay = first ? dayOf(new Date(first.at)) : undefined
  return {
    card: topCard(state),
    days,
    empty:
      days.length === 0
        ? {
            todayNote: dayNote(t, t),
            sample: sampleMeals,
            sampleLabel: sampleDayLabel,
          }
        : undefined,
    since: firstDay
      ? `${firstDay.y}年${firstDay.m}月${firstDay.d}日`
      : undefined,
  }
}

/**
 * Builds the strip above the tab bar.
 * @param state - Mock state.
 * @returns What the strip shows.
 */
export function selectStrip(state: MockState): StripVM {
  const s = state.strip
  const t = today(state)
  if (s.type === 'kept') {
    const meal = state.meals.find((m) => m.id === s.mealId)
    const its = (meal?.itemIds ?? [])
      .map((id) => state.items.find((i) => i.id === id))
      .filter((i): i is Item => i !== undefined)
    return {
      type: 'kept',
      title: meal ? placeTitle(meal) : '',
      stampDate: stampDateOf(state.now),
      short: s.seq > 1,
      count: s.count,
      // Newest first: the print just kept lands at the front.
      thumbs: its.slice(-3).reverse().map(thumbOf),
    }
  }
  if (s.type === 'unlock') {
    const a = state.achievements.find((x) => x.id === s.achievementId)
    const stage = a ? latestStage(a) : undefined
    if (a && stage) {
      return {
        type: 'unlock',
        title: stage.title,
        stamp: {
          id: a.id,
          shape: a.shape,
          subject: a.subject,
          date: stampDateOf(state.now),
          bottom: stageStampWords(a, stage),
          tilt: stampTilt(a.id),
        },
      }
    }
  }
  if (s.type === 'firstKind') return { type: 'firstKind', kindName: s.kindName }
  const current = currentMeal(state)
  const latest = sortedMeals(state)[0]
  if (!latest) return { type: 'empty' }
  const meal = current ?? latest
  const its = meal.itemIds
    .map((id) => state.items.find((i) => i.id === id))
    .filter((i): i is Item => i !== undefined)
  const d = dayOf(new Date(meal.at))
  return {
    type: 'idle',
    label: current ? 'いまの食事' : '前の食事',
    title: placeTitle(meal),
    when: `${shortDay(d, t)} ${clockTime(new Date(meal.at))}`,
    thumbs: its.slice(-2).reverse().map(thumbOf),
  }
}

/**
 * Items of a kind (not "その他").
 * @param state - Mock state.
 * @param kindId - Kind.
 * @returns Items, newest first.
 */
function itemsOfKind(state: MockState, kindId: string): Item[] {
  const mealAt = new Map(state.meals.map((m) => [m.id, m.at]))
  return state.items
    .filter((i) => i.kindId === kindId)
    .sort((a, b) =>
      (mealAt.get(b.mealId) ?? '').localeCompare(mealAt.get(a.mealId) ?? ''),
    )
}

/**
 * All stamps of unlocked stages, newest first.
 * @param state - Mock state.
 * @returns Stamps.
 */
export function achievementStamps(
  state: MockState,
): (StampVM & { title: string; words: string; kindId?: string })[] {
  return state.achievements
    .flatMap((a) =>
      a.stages
        .filter((s) => s.unlockedAt)
        .map((s) => ({
          id: `${a.id}-${s.n}`,
          shape: a.shape,
          subject: a.subject,
          date: stampDateOf(s.unlockedAt ?? ''),
          bottom: stageStampWords(a, s),
          tilt: stampTilt(`${a.id}-${s.n}`),
          title: s.title,
          words: stageWords(a, s),
          at: s.unlockedAt ?? '',
          kindId: a.kindId,
        })),
    )
    .sort((x, y) => y.at.localeCompare(x.at))
}

/**
 * Builds a kind tile for 好み and search.
 * @param state - Mock state.
 * @param kindId - Kind.
 * @returns Tile.
 */
function kindTile(state: MockState, kindId: string): KindTileVM | undefined {
  const its = itemsOfKind(state, kindId)
  const page = selectKindPage(state, kindId)
  const coverItem =
    state.items.find((i) => i.id === page.cover?.itemId) ?? its[0]
  if (!coverItem) return undefined
  return {
    kindId,
    name: kindName(kindId),
    cover: thumbOf(coverItem),
    bestName: page.cover?.name,
    count: its.length,
  }
}

/**
 * Builds 好み.
 * @param state - Mock state.
 * @returns The achievement card and the kind pages.
 */
export function selectTaste(state: MockState): TasteVM {
  const counts = new Map<string, { n: number; love: number; like: number }>()
  for (const i of state.items) {
    if (!i.kindId) continue
    const c = counts.get(i.kindId) ?? { n: 0, love: 0, like: 0 }
    c.n += 1
    if (i.feeling === 'love') c.love += 1
    if (i.feeling === 'like') c.like += 1
    counts.set(i.kindId, c)
  }
  const pages = [...counts.entries()]
    .filter(([, c]) => c.n >= 2)
    .sort(
      (a, b) =>
        b[1].love - a[1].love || b[1].like - a[1].like || b[1].n - a[1].n,
    )
    .map(([id]) => kindTile(state, id))
    .filter((t): t is KindTileVM => t !== undefined)
  const stamps = achievementStamps(state)
  const latest = stamps[0]
  return {
    achievements: {
      stamps: stamps.slice(0, 3),
      latestTitle: latest?.title ?? '',
      note: latest
        ? `最近: ${latest.title}`
        : '記録が重なると、ここにしるしが並んでいきます',
    },
    kinds: pages,
    sample:
      state.meals.length === 0
        ? {
            shelf: sampleShelf,
            label: sampleShelfLabel,
          }
        : undefined,
    others: [...counts.values()].filter((c) => c.n < 2).length,
    singles: [...counts.entries()]
      .filter(([, c]) => c.n < 2)
      .map(([id]) => {
        const item = state.items.find((i) => i.kindId === id)
        return item
          ? { kindId: id, name: kindName(id), thumb: thumbOf(item) }
          : undefined
      })
      .filter((x) => x !== undefined),
    // People who give no feelings see what they keep, not what they like.
    shelfTitle: state.items.some((i) => i.feeling)
      ? undefined
      : 'よく記録する種類',
  }
}

/**
 * Builds the ranking of a kind, tier by tier.
 * @param state - Mock state.
 * @param kindId - Kind.
 * @param sub - Optional fine kind filter.
 * @returns Tiers from 大好き to まだ.
 */
export function selectRanking(
  state: MockState,
  kindId: string,
  sub?: string,
): RankTierVM[] {
  const t = today(state)
  const mealOf = new Map(state.meals.map((m) => [m.id, m]))
  // Records whose shop is decided, records at home, and records whose shop is not decided (shown
  // by the area) are ranked (compare.md 「載る品」, ADR-0006).
  const all = itemsOfKind(state, kindId).filter((i) => {
    const type = mealOf.get(i.mealId)?.place.type
    return (
      (!sub || i.subKind === sub) &&
      (type === 'shop' || type === 'home' || type === 'area')
    )
  })
  // The same name at the same place is one line: the newest record with a feeling stands for
  // it (or the newest one), with how many times it was kept. An area is not one place, so a
  // record whose shop is not decided is never folded into another meal's.
  const keyOf = (i: Item) => {
    const m = mealOf.get(i.mealId)
    if (m?.place.type === 'area') return `${i.name ?? i.id}|${m.id}`
    return `${i.name ?? i.id}|${m ? placeTitle(m) : ''}`
  }
  const groups = new Map<string, Item[]>()
  for (const i of all)
    groups.set(keyOf(i), [...(groups.get(keyOf(i)) ?? []), i])
  const timesOf = new Map<string, number>()
  const its: Item[] = []
  for (const [k, list] of groups) {
    const rep = list.find((i) => i.feeling) ?? list[0]
    if (!rep) continue
    its.push(rep)
    timesOf.set(rep.id, list.length)
    void k
  }
  const entry = (i: Item, feeling?: Feeling) => {
    const m = mealOf.get(i.mealId)
    const tier = feeling ? state.rankings[kindId]?.[feeling] : undefined
    const rank =
      tier && !sub ? rankOf(tier, i.id) : ({ state: 'none' } as const)
    return {
      itemId: i.id,
      rank,
      name: i.name ?? kindName(kindId),
      place: m ? placeTitle(m) : '',
      date: m ? shortDay(dayOf(new Date(m.at)), t) : '',
      thumb: thumbOf(i),
      times: timesOf.get(i.id) ?? 1,
    }
  }
  const tiers: RankTierVM[] = feelingOrder.map((f) => {
    const entries = its
      .filter((i) => i.feeling === f)
      .map((i) => entry(i, f))
      .sort((a, b) => {
        const av = a.rank.value ?? Number.POSITIVE_INFINITY
        const bv = b.rank.value ?? Number.POSITIVE_INFINITY
        if (av !== bv) return av - bv
        return a.rank.state === 'decided'
          ? -1
          : b.rank.state === 'decided'
            ? 1
            : 0
      })
    return { feeling: f, label: feelingLabel[f], entries }
  })
  const yet = its.filter((i) => !i.feeling).map((i) => entry(i))
  return [...tiers, { label: 'まだ', entries: yet }].filter(
    (tier) => tier.entries.length > 0,
  )
}

/**
 * Builds a kind page.
 * @param state - Mock state.
 * @param kindId - Kind.
 * @param sub - Optional fine kind filter.
 * @returns The page.
 */
export function selectKindPage(
  state: MockState,
  kindId: string,
  sub?: string,
): KindPageVM {
  const t = today(state)
  const kind = kindById.get(kindId)
  const its = itemsOfKind(state, kindId).filter(
    (i) => !sub || i.subKind === sub,
  )
  const mealOf = new Map(state.meals.map((m) => [m.id, m]))
  const ranking = selectRanking(state, kindId, sub)
  const first = ranking.find((r) => r.feeling === 'love')?.entries[0]
  const coverItem =
    (first ? state.items.find((i) => i.id === first.itemId) : undefined) ??
    its[0]
  const coverMeal = coverItem ? mealOf.get(coverItem.mealId) : undefined
  const pending = its
    .filter((i) => {
      const m = mealOf.get(i.mealId)
      return !i.feeling && m && daysBetween(dayOf(new Date(m.at)), t) <= 7
    })
    .map((i) => {
      const m = mealOf.get(i.mealId)
      return {
        itemId: i.id,
        name: i.name ?? kindName(kindId),
        note: m
          ? `${placeTitle(m)} · ${shortDay(dayOf(new Date(m.at)), t)}`
          : '',
        thumb: thumbOf(i),
      }
    })
  const folded = new Map<string, RecordLineVM & { at: string }>()
  for (const i of its) {
    const m = mealOf.get(i.mealId)
    const key = `${i.name ?? ''}|${m ? placeTitle(m) : ''}`
    const prev = folded.get(key)
    if (prev) {
      folded.set(key, { ...prev, count: prev.count + 1 })
      continue
    }
    folded.set(key, {
      key,
      name: i.name ?? kindName(kindId),
      count: 1,
      note: m ? `${placeTitle(m)} · ${shortDay(dayOf(new Date(m.at)), t)}` : '',
      feeling: i.feeling,
      thumb: thumbOf(i),
      itemId: i.id,
      at: m?.at ?? '',
    })
  }
  const stamps = achievementStamps(state).filter((s) => s.kindId === kindId)
  const nexts: Record<
    string,
    { tag: string; title: string; reason: string }[]
  > = {
    coffee: [
      {
        tag: '近い方向',
        title: 'グアテマラの中煎り',
        reason: '「大好き」のマンデリンと同じく、苦みとコクのある豆です',
      },
      {
        tag: 'いつもと違う',
        title: 'ケニアの浅煎り',
        reason: '「好き」のエチオピアより、果実味の強い方向です',
      },
    ],
    ramen: [
      {
        tag: '近い方向',
        title: '煮干しの醤油',
        reason: '「大好き」の中華そばと同じ、澄んだ醤油の一杯です',
      },
      {
        tag: 'いつもと違う',
        title: '鶏白湯',
        reason: 'まだ記録のない、とろみのある方向です',
      },
    ],
  }
  return {
    kindId,
    name: kind?.name ?? '',
    group: kind?.group,
    count: its.length,
    cover:
      coverItem && coverMeal
        ? {
            itemId: coverItem.id,
            photo: coverItem.photoId ? photos[coverItem.photoId] : undefined,
            crop: coverItem.crop,
            name: coverItem.name ?? kind?.name ?? '',
            place: placeTitle(coverMeal),
            since: shortDay(dayOf(new Date(coverMeal.at)), t),
            label: first ? 'いまのいちばん' : '最近の一品',
          }
        : undefined,
    subKinds: kind?.subKinds ?? [],
    pending,
    next: nexts[kindId] ?? [],
    ranking,
    stamps,
    records: [...folded.values()],
  }
}

/**
 * The sample meal as its detail page: the first meal of the sample day (lunch out), set on
 * today. Drawn faint on the right page of 日々 before the first record (direction.md "広い画面"),
 * with the same sample as 日々 itself. It is not data.
 * @param state - Mock state.
 * @returns The meal.
 */
export function selectSampleMeal(state: MockState): MealVM {
  const meal = sampleMeals[0]
  const t = today(state)
  const at = `${state.now.slice(0, 10)}T${(meal?.time ?? '12:40').padStart(5, '0')}`
  return {
    id: meal?.id ?? 'sample',
    when: `${dayHeading(t, t)} · ${dayNote(t, t)} · ${clockTime(new Date(at))}`,
    title: meal?.title ?? '',
    placeType: meal?.placeType ?? 'shop',
    area: meal?.area,
    items: (meal?.thumbs ?? []).map((th, i) => ({
      id: th.itemId,
      photo: th.photo,
      name: meal?.names?.[i],
    })),
    mealPhotos: [],
  }
}

/**
 * Builds the meal detail.
 * @param state - Mock state.
 * @param mealId - Meal.
 * @returns The meal, or undefined.
 */
export function selectMeal(
  state: MockState,
  mealId: string,
): MealVM | undefined {
  const meal = state.meals.find((m) => m.id === mealId)
  if (!meal) return undefined
  return {
    id: meal.id,
    when: whenLine(state, meal.at),
    title: placeTitle(meal),
    placeType: meal.place.type,
    area: meal.place.type === 'shop' ? meal.place.area : undefined,
    items: meal.itemIds
      .map((id) => state.items.find((i) => i.id === id))
      .filter((i): i is Item => i !== undefined)
      .map((i) => ({
        id: i.id,
        photo: i.photoId ? photos[i.photoId] : undefined,
        crop: i.crop,
        name: i.name,
        kindName: kindName(i.kindId),
        kindGroup: kindGroup(i.kindId),
        feeling: i.feeling,
        memo: i.memo,
        previous: previousOf(state, i.name, meal.at, i.id),
      })),
    mealPhotos: mealPhotosOf(meal),
    memo: meal.memo,
  }
}

/**
 * Builds one entry of the achievements list.
 * @param a - Achievement.
 * @returns Entry.
 */
function achievementEntry(a: Achievement): AchievementEntryVM {
  const latest = latestStage(a)
  const next = nextStage(a)
  const fill = (s: string, n: number) =>
    s.replace('{n}', String(n)).replace('{shop}', a.shopName ?? '')
  if (latest?.unlockedAt) {
    return {
      id: a.id,
      stamp: {
        id: a.id,
        shape: a.shape,
        subject: a.subject,
        date: stampDateOf(latest.unlockedAt),
        bottom: stageStampWords(a, latest),
        tilt: stampTilt(a.id),
      },
      title: latest.title,
      condition: fill(a.condition, latest.n),
      progressLabel:
        next && !a.breadth ? `次の段まで ${a.count}/${next.n}` : undefined,
      stages: a.stages.length,
    }
  }
  const target = next?.n ?? 1
  return {
    id: a.id,
    stamp: {
      id: a.id,
      shape: a.shape,
      subject: a.subject,
      bottom: '',
      tilt: 0,
      // Alcohol (breadth) shows no ring and no fraction: nothing should read as one more glass.
      progress: a.breadth ? 0 : a.count / target,
      progressText: a.secret || a.breadth ? '' : `${a.count}/${target}`,
      secret: a.secret,
    },
    title: a.secret ? 'シークレット' : (next?.title ?? ''),
    condition: a.secret
      ? '条件は、しるしを獲得すると分かります'
      : fill(a.condition, target),
    progressLabel: a.secret || a.breadth ? undefined : `${a.count}/${target}回`,
    stages: a.stages.length,
  }
}

/**
 * Builds the achievements list: 食べる, めぐる, シークレット, newest first inside each group.
 * @param state - Mock state.
 * @returns Groups.
 */
export function selectAchievements(state: MockState): AchievementsVM {
  const groupTitle = {
    eat: '味わう',
    roam: 'めぐる',
    secret: 'シークレット',
  } as const
  const order = (a: Achievement) => {
    const latest = latestStage(a)
    if (latest?.unlockedAt) return `2|${latest.unlockedAt}`
    if (a.count > 0) return `1|${a.progressAt ?? ''}`
    return '0|'
  }
  const groups = (['eat', 'roam', 'secret'] as const).map((g) => ({
    title: groupTitle[g],
    entries: state.achievements
      .filter((a) => a.group === g)
      .sort((x, y) => order(y).localeCompare(order(x)))
      .map(achievementEntry),
  }))
  return {
    groups,
    secretsLeft: state.achievements.filter((a) => a.secret && !latestStage(a))
      .length,
  }
}

/**
 * Builds search results.
 * @param state - Mock state.
 * @param query - What was typed.
 * @returns Kind pages first, then names, then shops and areas.
 */
export function selectSearch(state: MockState, query: string): SearchVM {
  const q = query.trim()
  const t = today(state)
  const recent = ['ブレンド', '日本酒', '麺屋 ひかり']
  if (!q) return { query, kindPages: [], items: [], meals: [], recent }
  const mealOf = new Map(state.meals.map((m) => [m.id, m]))
  const kindHits = kinds
    .filter((k) => k.name.includes(q))
    .map((k) => kindTile(state, k.id))
    .filter((k): k is KindTileVM => k !== undefined && k.count >= 2)
  const itemHits = state.items
    .filter(
      (i) =>
        i.name?.includes(q) ||
        i.memo?.includes(q) ||
        kindName(i.kindId).includes(q),
    )
    .slice(0, 12)
    .map((i) => {
      const m = mealOf.get(i.mealId)
      return {
        itemId: i.id,
        name: i.name ?? kindName(i.kindId),
        note: m
          ? `${placeTitle(m)} · ${shortDay(dayOf(new Date(m.at)), t)}`
          : '',
        thumb: thumbOf(i),
      }
    })
  const mealHits = sortedMeals(state)
    .filter(
      (m) =>
        placeTitle(m).includes(q) ||
        (m.place.type === 'shop' && m.place.area.includes(q)),
    )
    .slice(0, 8)
    .map((m) => {
      const first = state.items.find((i) => i.id === m.itemIds[0])
      return {
        mealId: m.id,
        title: placeTitle(m),
        note: `${m.place.type === 'shop' ? `${m.place.area} · ` : ''}${shortDay(dayOf(new Date(m.at)), t)}`,
        thumb: first ? thumbOf(first) : { itemId: m.id },
      }
    })
  return {
    query,
    kindPages: kindHits,
    items: itemHits,
    meals: mealHits,
    recent,
  }
}

/**
 * Builds 友だち.
 * @param state - Mock state.
 * @returns The feed of friends' meals.
 */
export function selectFriends(state: MockState): FriendsVM {
  const t = today(state)
  const feed = friendMeals.map((fm) => {
    const f = friends.find((x) => x.id === fm.friendId)
    const d = dayOf(new Date(fm.at))
    return {
      id: fm.id,
      friendName: f?.name ?? '',
      when: `${shortDay(d, t)} ${clockTime(new Date(fm.at))}`,
      photos: fm.photoIds.map((k) => photos[k]).filter((p) => p !== undefined),
      itemNames: fm.itemNames,
      reactions: fm.reactions,
      unseen: !fm.seen && !state.seenFriendMeals.includes(fm.id),
    }
  })
  return {
    unseen: feed.filter((f) => f.unseen).length,
    feed,
    friendsCount: friends.length,
  }
}

/**
 * Builds いまの食事のシート for the meal the strip shows.
 * @param state - Mock state.
 * @returns The sheet, or undefined when there is no record yet.
 */
export function selectMealSheet(state: MockState): MealSheetVM | undefined {
  const t = today(state)
  const current = currentMeal(state)
  const strip = state.strip
  const meal =
    ('mealId' in strip
      ? state.meals.find((m) => m.id === strip.mealId)
      : undefined) ??
    current ??
    sortedMeals(state)[0]
  if (!meal) return undefined
  const its = meal.itemIds
    .map((id) => state.items.find((i) => i.id === id))
    .filter((i): i is Item => i !== undefined)
  const last = its[its.length - 1]
  const mealOf = new Map(state.meals.map((m) => [m.id, m]))
  const prev = last?.name
    ? state.items
        .filter((i) => i.id !== last.id && i.name === last.name)
        .map((i) => ({ i, m: mealOf.get(i.mealId) }))
        .filter((x) => x.m && x.m.at < meal.at)
        .sort((a, b) => (b.m?.at ?? '').localeCompare(a.m?.at ?? ''))[0]
    : undefined
  const prevLine = last
    ? previousOf(state, last.name, meal.at, last.id)
    : undefined
  const isCurrent = current?.id === meal.id
  const sessionKept = state.keptThisSession.some((id) =>
    meal.itemIds.includes(id),
  )
  const unlocked =
    sessionKept || meal.id === 'm-1129-yuge'
      ? state.achievements
          .filter((a) => a.id === 'kind-bread' || a.id === 'same-shop')
          .map((a) => {
            const stage = latestStage(a)
            return stage
              ? {
                  stamp: {
                    id: a.id,
                    shape: a.shape,
                    subject: a.subject,
                    date: stampDateOf(stage.unlockedAt ?? state.now),
                    bottom: stageStampWords(a, stage),
                    tilt: stampTilt(a.id),
                  },
                  title: stage.title,
                  condition: a.condition
                    .replace('{n}', String(stage.n))
                    .replace('{shop}', a.shopName ?? ''),
                }
              : undefined
          })
          .filter((x) => x !== undefined)
      : []
  return {
    mealId: meal.id,
    label: `${isCurrent ? 'いまの食事' : '前の食事'} · ${shortDay(dayOf(new Date(meal.at)), t)} ${clockTime(new Date(meal.at))}`,
    title: placeTitle(meal),
    current: isCurrent,
    count: its.length,
    // Newest first: the one just kept is the one most likely to be fixed (recording.md).
    thumbs: [...its].reverse().map(thumbOf),
    kindLine: last
      ? {
          title: kindName(last.kindId),
          note:
            meal.place.type === 'shop'
              ? '種類と店は自動入力されました'
              : '種類は自動入力されました',
        }
      : undefined,
    previous:
      prev?.m && last && prevLine
        ? {
            itemId: prev.i.id,
            title: prevLine.text,
            note: `「${placeTitle(prev.m)}」で${last.name}`,
          }
        : undefined,
    achievements: unlocked,
    canUndo: isCurrent || sessionKept,
  }
}
