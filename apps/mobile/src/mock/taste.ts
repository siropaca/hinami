/**
 * View models behind 好み: しるしの一覧 and its sheets, 比べる (the binary insertion), 気持ちがまだの品,
 * and the shelf order. Pure functions of MockState; the store and the screens stay untouched.
 */
import { stampTilt } from '@hinami/design'
import {
  type Achievement,
  type DayKey,
  dayOf,
  type Feeling,
  feelingLabel,
  feelingOrder,
  type Item,
  latestStage,
  narrow,
  nextOpponentIndex,
  nextStage,
  type Rank,
  rankOf,
  shortDay,
  stageStampWords,
  stageWords,
  type TierRanking,
} from '@hinami/domain'
import type {
  AchievementListVM,
  AchievementTileVM,
  ArrangeRowVM,
  CompareSideVM,
  CompareVM,
  PendingVM,
  PrefectureFrameVM,
  PrefectureSheetVM,
  SettledRowVM,
  SortSheetVM,
  TasteSort,
  TierSheetVM,
  TierStageVM,
  UnearnedStyle,
} from '../screens/taste/types'
import type { KindPageVM, RankTierVM, StampVM, TasteVM } from '../screens/types'
import { photos } from './photos'
import {
  dayFromIso,
  kindName,
  placeTitle,
  selectAchievements,
  selectKindPage,
  selectRanking,
  selectTaste,
  stampDateOf,
  thumbOf,
} from './selectors'
import { type MockAction, type MockState, reducer } from './store'

// ---------------------------------------------------------------------------------------------
// Dates

/**
 * A date in words (11月22日).
 * @param iso - ISO date or time.
 * @returns Month and day.
 */
function monthDay(iso: string): string {
  const d = dayFromIso(iso)
  return `${d.m}月${d.d}日`
}

/**
 * Today in the mock.
 * @param state - Mock state.
 * @returns The day of "now".
 */
function todayOf(state: MockState): DayKey {
  return dayOf(new Date(state.now))
}

// ---------------------------------------------------------------------------------------------
// しるしの一覧

/**
 * Prefecture firsts (はじめての〇〇) are made one per prefecture. The list folds them into one
 * frame that opens the 47. In production the achievement definition says so; the mock uses ids.
 * @param a - Achievement.
 * @returns Whether it is a prefecture first.
 */
function isPrefectureFirst(a: Achievement): boolean {
  return a.id.startsWith('pref-')
}

/**
 * Whether an achievement counts breadth (別々の銘柄) rather than times. Drinks are counted this
 * way so that no stamp praises how often one drinks (App Store Review Guideline 1.4.3); their
 * frames show no ring and no fraction.
 * @param a - Achievement.
 * @returns True for breadth achievements.
 */
export function isBreadth(a: Achievement): boolean {
  return a.breadth === true
}

/**
 * The unit of an achievement's count.
 * @param a - Achievement.
 * @returns 回, 軒, 種類, 都道府県 or 銘柄.
 */
function unitOf(a: Achievement): string {
  return a.unit ?? '回'
}

/**
 * Fills the condition of a stage. Stages not reached are written as a milestone, what happens
 * then (「〜を10回記録したときに押されます」), never as a goal still to reach (「あと3回」).
 * The same-shop condition names no shop before it is reached: any shop moves it on.
 * @param a - Achievement.
 * @param n - The stage count.
 * @param reached - Whether the stage is pressed.
 * @returns The condition in friendly words.
 */
function conditionOf(a: Achievement, n: number, reached: boolean): string {
  if (reached) {
    return a.condition
      .replace('{n}', String(n))
      .replace('{shop}', a.shopName ?? '同じ店')
  }
  return a.condition
    .replace(/「?\{shop\}」?\s?で/, '同じ店で')
    .replace('{n}', String(n))
    .replace(/しました。?$/, 'したときに獲得できます')
}

/**
 * Builds one tile of しるしの一覧 from the shared entry and the achievement itself.
 * @param state - Mock state.
 * @param a - Achievement.
 * @param stamp - The stamp the shared selector drew for it.
 * @param unearned - The design option for stamps not earned yet (the list as it is unless given).
 * @returns Tile.
 */
function tileOf(
  state: MockState,
  a: Achievement,
  stamp: StampVM,
  unearned?: UnearnedStyle,
): AchievementTileVM {
  const latest = latestStage(a)
  const next = nextStage(a)
  if (latest?.unlockedAt) {
    const when = shortDay(dayFromIso(latest.unlockedAt), todayOf(state))
    // The line opens with the stage, then the shop for 同じ店 (the shop is what the stamp keeps
    // out of its band) or the day for the others.
    const note = `${stageWords(a, latest)} · ${
      a.subject === '同じ店' && a.shopName ? a.shopName : when
    }`
    return {
      id: a.id,
      stamp,
      title: latest.title,
      note,
      state: 'pressed',
      opens: isPrefectureFirst(a) ? 'prefectures' : 'tiers',
      a11yLabel: `${latest.title}、${note}、獲得済み`,
    }
  }
  if (a.secret) {
    return {
      id: a.id,
      stamp,
      title: 'シークレット',
      note: '',
      state: 'secret',
      opens: 'none',
      a11yLabel: 'シークレット、条件はしるしを獲得すると分かります',
    }
  }
  const target = next?.n ?? 1
  const single = a.stages.length === 1 && target === 1
  const unit = unitOf(a)
  const condition = conditionOf(a, target, false)
  // The design options say nothing under a stamp with no count yet (no 0/5, no まだ), and the
  // blind emboss says aloud that the stamp is not pressed yet.
  const quiet = unearned !== undefined && a.count === 0
  const unpressed = unearned === 'emboss' ? '、まだ押されていません' : ''
  if (isBreadth(a)) {
    // Breadth: the outline only, with the milestone in words. No ring, no fraction.
    return {
      id: a.id,
      stamp: {
        ...stamp,
        progress: 0,
        progressText: next ? stageStampWords(a, next) : '',
      },
      title: next?.title ?? '',
      note: quiet ? '' : `${target}${unit}で獲得できます`,
      state: 'yet',
      opens: 'tiers',
      a11yLabel: `${next?.title ?? ''}、${condition}${unpressed}`,
    }
  }
  const note = quiet ? '' : single ? 'まだ' : `${a.count}/${target}${unit}`
  return {
    id: a.id,
    stamp: {
      ...stamp,
      progressText: single || quiet ? '' : `${a.count}/${target}`,
    },
    title: next?.title ?? '',
    note,
    state: a.count > 0 ? 'progress' : 'yet',
    opens: 'tiers',
    a11yLabel:
      single || quiet
        ? `${next?.title ?? ''}、${condition}${unpressed}`
        : `${next?.title ?? ''}、${condition}、いま${a.count}${unit}${unpressed}`,
  }
}

/**
 * Builds しるしの一覧 on top of the shared order (食べる, めぐる, シークレット; inside each: pressed
 * newest first, then in progress by the last progress, then not yet). Prefecture firsts fold
 * into one frame that opens the 47 prefectures.
 * @param state - Mock state.
 * @param unearned - The design option for stamps not earned yet (UnearnedStyle). Given, a stamp
 *   with no count yet has no note, the secrets not earned are not drawn but counted in one line
 *   at the end of シークレット, and the lead before the first record changes.
 * @returns Groups of tiles.
 */
export function selectAchievementList(
  state: MockState,
  unearned?: UnearnedStyle,
): AchievementListVM {
  const shared = selectAchievements(state)
  const keys = ['eat', 'roam', 'secret'] as const
  // 味わう rather than 食べる: the group holds drinks as much as food.
  const groupTitles = {
    eat: '味わう',
    roam: 'めぐる',
    secret: 'シークレット',
  } as const
  const byId = new Map(state.achievements.map((a) => [a.id, a]))
  const moving = state.achievements.some((a) => a.count > 0)
  return {
    // The design options keep one lead before and after the first record: a promise that the
    // first item will press something is not kept by every first item.
    lead:
      moving || unearned
        ? '記録が重なった節目に、しるしを獲得できます。'
        : '最初の一品を残すと、ここの枠が少しずつ埋まりはじめます。',
    groups: shared.groups.map((g, i) => {
      const key = keys[i] ?? 'eat'
      let prefectureShown = false
      const tiles: AchievementTileVM[] = []
      for (const e of g.entries) {
        const a = byId.get(e.id)
        if (!a) continue
        if (isPrefectureFirst(a)) {
          if (prefectureShown) continue
          prefectureShown = true
        }
        const tile = tileOf(state, a, e.stamp, unearned)
        // The design options draw no frame for a secret not earned; the group says how many.
        if (unearned && tile.state === 'secret') continue
        tiles.push(tile)
      }
      const secretsLeft = key === 'secret' ? shared.secretsLeft : 0
      return {
        key,
        title: groupTitles[key],
        note: !unearned && secretsLeft > 0 ? `あと${secretsLeft}個` : undefined,
        tiles,
        hidden:
          unearned && secretsLeft > 0
            ? `このほかに、獲得するまで見えないしるしが${secretsLeft}つあります。`
            : undefined,
      }
    }),
  }
}

/** What each kind of achievement counts and how (production: from the definitions). */
const howById: ReadonlyArray<
  readonly [test: (a: Achievement) => boolean, family: string, how: string]
> = [
  [
    isBreadth,
    '',
    '別々の銘柄の数で数えます。同じ名前は、何度残しても1つと数えます。',
  ],
  [
    (a) => a.id.startsWith('kind-'),
    '',
    '同じ食事の中では、同じ種類を1回と数えます。',
  ],
  [
    (a) => a.id === 'same-shop',
    '同じ店',
    'いちばん多く記録した店の回数で数えます。どの店で重ねても、次の段に進みます。',
  ],
  [
    (a) => a.id === 'shops-count',
    '別々の店',
    '店が決まった記録の、別々の店の数で数えます。',
  ],
  [
    (a) => a.id === 'prefs-count',
    '都道府県',
    '撮った場所で数えます。家のある所も入ります。',
  ],
  [(a) => a.id === 'kinds-count', '種類', '記録した種類の数で数えます。'],
]

/**
 * Builds 段ごとの枠 for one achievement: its stages from the lowest. A single achievement shows
 * its one frame with the condition, which the list does not show.
 * @param state - Mock state.
 * @param id - Achievement id.
 * @param unearned - The design option for stamps not earned yet, as on the list: given, the next
 *   stage with no count yet shows no count (no 0/5, no いま0回), like the stages after it.
 * @returns The sheet, or undefined for a secret not unlocked yet.
 */
export function selectTierSheet(
  state: MockState,
  id: string,
  unearned?: UnearnedStyle,
): TierSheetVM | undefined {
  const a = state.achievements.find((x) => x.id === id)
  if (!a) return undefined
  const latest = latestStage(a)
  if (a.secret && !latest) return undefined
  const next = nextStage(a)
  const unit = unitOf(a)
  const single = a.stages.length === 1
  const breadth = isBreadth(a)
  const stages: TierStageVM[] = a.stages.map((s) => {
    const seed = `${a.id}-${s.n}`
    if (s.unlockedAt) {
      return {
        n: s.n,
        stamp: {
          id: seed,
          shape: a.shape,
          subject: a.subject,
          date: stampDateOf(s.unlockedAt),
          bottom: stageStampWords(a, s),
          tilt: stampTilt(seed),
        },
        title: s.title,
        condition: conditionOf(a, s.n, true),
        status: monthDay(s.unlockedAt),
        state: 'pressed',
      }
    }
    // Breadth achievements draw every frame as an outline, with no ring and no fraction.
    const isNext = s === next
    const counted =
      isNext && !single && !breadth && !(unearned && a.count === 0)
    return {
      n: s.n,
      stamp: {
        id: seed,
        shape: a.shape,
        subject: a.subject,
        bottom: '',
        tilt: 0,
        progress: counted ? a.count / s.n : 0,
        progressText: counted ? `${a.count}/${s.n}` : stageStampWords(a, s),
      },
      title: s.title,
      condition: conditionOf(a, s.n, false),
      status: counted ? `いま${a.count}${unit}` : undefined,
      state: isNext ? 'next' : 'later',
    }
  })
  const how = howById.find(([test]) => test(a))
  return {
    id: a.id,
    family: (how?.[1] || a.subject) + (a.secret ? ' · シークレット' : ''),
    title: latest?.title ?? next?.title ?? '',
    how: how?.[2],
    stages,
  }
}

/** The 47 prefectures from the north, by region. */
const prefectureRegions: ReadonlyArray<
  readonly [region: string, names: readonly string[]]
> = [
  [
    '北海道・東北',
    ['北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県'],
  ],
  [
    '関東',
    ['茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県'],
  ],
  [
    '中部',
    [
      '新潟県',
      '富山県',
      '石川県',
      '福井県',
      '山梨県',
      '長野県',
      '岐阜県',
      '静岡県',
      '愛知県',
    ],
  ],
  [
    '近畿',
    ['三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県'],
  ],
  ['中国', ['鳥取県', '島根県', '岡山県', '広島県', '山口県']],
  ['四国', ['徳島県', '香川県', '愛媛県', '高知県']],
  [
    '九州・沖縄',
    [
      '福岡県',
      '佐賀県',
      '長崎県',
      '熊本県',
      '大分県',
      '宮崎県',
      '鹿児島県',
      '沖縄県',
    ],
  ],
]

/** The prefecture of the first records (the mock user lives in Tokyo). */
const basePrefecture = '東京都'

/**
 * Builds 都道府県の 47 の枠: the first land (はじまり) and every prefecture first, from the north.
 * @param state - Mock state.
 * @returns The sheet.
 */
export function selectPrefectureSheet(state: MockState): PrefectureSheetVM {
  const firstMeal = [...state.meals].sort((a, b) => a.at.localeCompare(b.at))[0]
  const visited = new Map<string, { at: string; base: boolean }>()
  if (firstMeal) visited.set(basePrefecture, { at: firstMeal.at, base: true })
  for (const a of state.achievements) {
    const stage = latestStage(a)
    if (isPrefectureFirst(a) && stage?.unlockedAt) {
      visited.set(a.subject, { at: stage.unlockedAt, base: false })
    }
  }
  const frame = (name: string): PrefectureFrameVM => {
    const v = visited.get(name)
    if (!v) {
      return {
        name,
        pressed: false,
        stamp: {
          id: name,
          shape: 'oval',
          subject: name,
          bottom: '',
          tilt: 0,
          progress: 0,
          progressText: '',
        },
        a11yLabel: `${name}、まだです`,
      }
    }
    return {
      name,
      pressed: true,
      stamp: {
        id: name,
        shape: 'oval',
        subject: name,
        date: stampDateOf(v.at),
        bottom: v.base ? 'はじまり' : 'はじめて',
        tilt: stampTilt(`pref-${name}`),
      },
      date: shortDay(dayFromIso(v.at), todayOf(state)),
      a11yLabel: `${name}、${v.base ? '最初に記録した土地です' : 'はじめて記録しました'}、${monthDay(v.at)}`,
    }
  }
  return {
    title: 'はじめての土地',
    note: '記録した都道府県を、北から並べています。',
    visited: visited.size,
    regions: prefectureRegions.map(([name, names]) => ({
      name,
      frames: names.map(frame),
    })),
  }
}

/**
 * Finds the achievement a stamp of 「このページのしるし」 belongs to (stamp ids are `${achievementId}-${n}`).
 * @param state - Mock state.
 * @param stampId - Stamp id.
 * @returns Achievement id, or undefined.
 */
export function achievementIdOfStamp(
  state: MockState,
  stampId: string,
): string | undefined {
  return state.achievements
    .filter((a) => stampId === a.id || stampId.startsWith(`${a.id}-`))
    .sort((x, y) => y.id.length - x.id.length)[0]?.id
}

// ---------------------------------------------------------------------------------------------
// 比べる (two choices, binary insertion inside one feeling)

/** One question of 比べる, derived from the store each time (answers live in the store). */
export interface CompareStep {
  readonly kindId: string
  readonly feeling: Feeling
  readonly subjectId: string
  readonly opponentId: string
  /** The gaps the subject can still go to. */
  readonly lo: number
  readonly hi: number
  /** The opponent's index in the tier's order. Undefined when the tier has no order yet. */
  readonly opponentIndex?: number
}

/**
 * Meal time of every item.
 * @param state - Mock state.
 * @returns Item id to ISO time.
 */
function itemTimes(state: MockState): Map<string, string> {
  const mealAt = new Map(state.meals.map((m) => [m.id, m.at]))
  return new Map(state.items.map((i) => [i.id, mealAt.get(i.mealId) ?? '']))
}

/**
 * The ranking state of one tier.
 * @param state - Mock state.
 * @param kindId - Kind.
 * @param feeling - Tier.
 * @returns Order and pending places (empty when never compared).
 */
function tierOf(
  state: MockState,
  kindId: string,
  feeling: Feeling,
): TierRanking {
  return state.rankings[kindId]?.[feeling] ?? { order: [], pending: [] }
}

/**
 * Items marked 比べられない with an item.
 * @param state - Mock state.
 * @param itemId - Item.
 * @returns The other items of those pairs.
 */
function cannotWith(state: MockState, itemId: string): Set<string> {
  const out = new Set<string>()
  for (const pair of state.cannotCompare) {
    const [a, b] = pair.split('|')
    if (a === itemId && b) out.add(b)
    if (b === itemId && a) out.add(a)
  }
  return out
}

/**
 * Picks the opponent: the middle of the remaining range, but first one with the same fine kind
 * (赤 with 赤) and another name (the same dish from two visits is the hardest to answer), then one
 * with the same fine kind, then anyone. Items marked 比べられない are never asked again.
 * @param state - Mock state.
 * @param order - Decided items, best first.
 * @param lo - Lowest gap.
 * @param hi - Highest gap.
 * @param subject - The item being placed.
 * @returns Index of the opponent in order, or undefined.
 */
function pickOpponent(
  state: MockState,
  order: readonly string[],
  lo: number,
  hi: number,
  subject: Item,
): number | undefined {
  const skip = cannotWith(state, subject.id)
  const byId = new Map(state.items.map((i) => [i.id, i]))
  const otherSub = (id: string) => {
    const o = byId.get(id)
    return !!subject.subKind && !!o?.subKind && o.subKind !== subject.subKind
  }
  const sameName = (id: string) =>
    !!subject.name && byId.get(id)?.name === subject.name
  const strict = new Set([
    ...skip,
    ...order.filter((id) => otherSub(id) || sameName(id)),
  ])
  const sameSub = new Set([...skip, ...order.filter(otherSub)])
  return (
    nextOpponentIndex(order, lo, hi, strict) ??
    nextOpponentIndex(order, lo, hi, sameSub) ??
    nextOpponentIndex(order, lo, hi, skip)
  )
}

/**
 * The next question of 比べる for a kind. Items are taken newest first (the taste is still
 * remembered), across the feelings; an item is placed to the end before the next one starts.
 * A tier that was never compared is seeded by its first answer.
 * @param state - Mock state.
 * @param kindId - Kind.
 * @returns The question, or undefined when nothing can be compared.
 */
export function nextCompareStep(
  state: MockState,
  kindId: string,
): CompareStep | undefined {
  const at = itemTimes(state)
  const steps: (CompareStep & { at: string })[] = []
  for (const feeling of feelingOrder) {
    const its = state.items
      .filter((i) => i.kindId === kindId && i.feeling === feeling)
      .sort((a, b) => (at.get(b.id) ?? '').localeCompare(at.get(a.id) ?? ''))
    if (its.length < 2) continue
    const tier = tierOf(state, kindId, feeling)
    const unplaced = its.filter((i) => !tier.order.includes(i.id))
    for (const subject of unplaced) {
      const when = at.get(subject.id) ?? ''
      if (tier.order.length === 0) {
        const skip = cannotWith(state, subject.id)
        const others = unplaced.filter(
          (o) => o.id !== subject.id && !skip.has(o.id),
        )
        const sameSub = (o: Item) =>
          !subject.subKind || !o.subKind || o.subKind === subject.subKind
        const seed =
          others.find((o) => sameSub(o) && o.name !== subject.name) ??
          others.find(sameSub) ??
          others[0]
        if (seed) {
          steps.push({
            kindId,
            feeling,
            subjectId: subject.id,
            opponentId: seed.id,
            lo: 0,
            hi: 0,
            at: when,
          })
        }
        continue
      }
      const pending = tier.pending.find((p) => p.itemId === subject.id)
      const lo = pending?.lo ?? 0
      const hi = pending?.hi ?? tier.order.length
      const index = pickOpponent(state, tier.order, lo, hi, subject)
      const opponentId = index === undefined ? undefined : tier.order[index]
      if (index === undefined || opponentId === undefined) continue
      steps.push({
        kindId,
        feeling,
        subjectId: subject.id,
        opponentId,
        lo,
        hi,
        opponentIndex: index,
        at: when,
      })
    }
  }
  steps.sort((a, b) => b.at.localeCompare(a.at))
  const first = steps[0]
  if (!first) return undefined
  const { at: _at, ...step } = first
  return step
}

/**
 * The store actions for one answer. The place is decided when the range closes.
 * @param step - The question.
 * @param subjectBetter - The item being placed was chosen.
 * @returns Actions to dispatch, and whether the place is now decided.
 */
export function answerActions(
  step: CompareStep,
  subjectBetter: boolean,
): { readonly actions: readonly MockAction[]; readonly settled: boolean } {
  const base = { kindId: step.kindId, feeling: step.feeling } as const
  if (step.opponentIndex === undefined) {
    return {
      actions: [
        { type: 'settleRank', ...base, itemId: step.opponentId, gap: 0 },
        {
          type: 'settleRank',
          ...base,
          itemId: step.subjectId,
          gap: subjectBetter ? 0 : 1,
        },
      ],
      settled: true,
    }
  }
  const r = narrow(step.lo, step.hi, step.opponentIndex, subjectBetter)
  if (r.lo >= r.hi) {
    return {
      actions: [
        { type: 'settleRank', ...base, itemId: step.subjectId, gap: r.lo },
      ],
      settled: true,
    }
  }
  return {
    actions: [
      {
        type: 'pendingRank',
        ...base,
        itemId: step.subjectId,
        lo: r.lo,
        hi: r.hi,
      },
    ],
    settled: false,
  }
}

/**
 * The store action for 比べられない: the pair is never asked again.
 * @param step - The question.
 * @returns Actions to dispatch.
 */
export function cannotActions(step: CompareStep): readonly MockAction[] {
  return [{ type: 'cannotCompare', a: step.subjectId, b: step.opponentId }]
}

/**
 * Applies actions to a state, as the store will (to look one step ahead).
 * @param state - Mock state.
 * @param actions - Actions.
 * @returns The next state.
 */
export function applyActions(
  state: MockState,
  actions: readonly MockAction[],
): MockState {
  return actions.reduce(reducer, state)
}

/**
 * The rank an item shows in its tier now.
 * @param state - Mock state.
 * @param kindId - Kind.
 * @param feeling - Tier.
 * @param itemId - Item.
 * @returns Rank.
 */
export function rankNow(
  state: MockState,
  kindId: string,
  feeling: Feeling,
  itemId: string,
): Rank {
  return rankOf(tierOf(state, kindId, feeling), itemId)
}

/**
 * One side of the question: name, where and when, and the square print.
 * @param state - Mock state.
 * @param itemId - Item.
 * @returns Side.
 */
function sideOf(state: MockState, itemId: string): CompareSideVM {
  const item = state.items.find((i) => i.id === itemId)
  const meal = item ? state.meals.find((m) => m.id === item.mealId) : undefined
  return {
    itemId,
    name: item?.name ?? kindName(item?.kindId),
    place: meal ? placeTitle(meal) : '',
    date: meal ? shortDay(dayOf(new Date(meal.at)), todayOf(state)) : '',
    thumb: item ? thumbOf(item) : { itemId },
  }
}

/**
 * About how many questions are left before the item's place is decided, this one included:
 * each answer halves the gaps it can go to. Opponents skipped (比べられない, the same name) can
 * add one, so it is said with ほど.
 * @param step - The question.
 * @returns Questions left, at least 1.
 */
export function questionsLeft(step: CompareStep): number {
  if (step.opponentIndex === undefined) return 1
  const gaps = step.hi - step.lo + 1
  return Math.max(1, Math.ceil(Math.log2(gaps)))
}

/**
 * Builds the question screen of 比べる.
 * @param state - Mock state.
 * @param step - The question.
 * @param notice - A note on what just happened.
 * @returns View model.
 */
export function selectCompareQuestion(
  state: MockState,
  step: CompareStep,
  notice?: string,
): CompareVM {
  return {
    type: 'question',
    key: `${step.subjectId}|${step.opponentId}|${step.lo}|${step.hi}`,
    kindName: kindName(step.kindId),
    tierLabel: feelingLabel[step.feeling],
    subject: sideOf(state, step.subjectId),
    opponent: sideOf(state, step.opponentId),
    hint: `あと${questionsLeft(step)}問ほど`,
    notice,
  }
}

/**
 * Builds the moment a place is decided: the tier around the item, its rank turning gold.
 * @param state - State after the answer.
 * @param kindId - Kind.
 * @param feeling - Tier.
 * @param itemId - The item just placed.
 * @param from - Its rank before the last answer.
 * @returns View model.
 */
export function selectSettled(
  state: MockState,
  kindId: string,
  feeling: Feeling,
  itemId: string,
  from: Rank,
): CompareVM {
  const tier = selectRanking(state, kindId).find((t) => t.feeling === feeling)
  const entries = tier?.entries ?? []
  const index = Math.max(
    0,
    entries.findIndex((e) => e.itemId === itemId),
  )
  const start = Math.max(0, Math.min(index - 2, entries.length - 5))
  const rows: SettledRowVM[] = entries.slice(start, start + 5).map((e) => ({
    itemId: e.itemId,
    rank: e.rank,
    name: e.name,
    note: `${e.place} · ${e.date}`,
    thumb: e.thumb,
    isNew: e.itemId === itemId,
  }))
  return {
    type: 'settled',
    key: `settled|${itemId}`,
    kindName: kindName(kindId),
    tierLabel: feelingLabel[feeling],
    name: sideOf(state, itemId).name,
    from,
    to: rankNow(state, kindId, feeling, itemId),
    rows,
    hasNext: nextCompareStep(state, kindId) !== undefined,
  }
}

/**
 * The gallery's settled moment: 担々麺 (half placed in 好き) was chosen over 特製醤油らーめん.
 * @param state - Mock state.
 * @returns View model, or undefined when the mock has changed.
 */
export function compareSettledDemo(state: MockState): CompareVM | undefined {
  const step = nextCompareStep(state, 'ramen')
  if (!step) return undefined
  const from = rankNow(state, step.kindId, step.feeling, step.subjectId)
  const { actions } = answerActions(step, true)
  return selectSettled(
    applyActions(state, actions),
    step.kindId,
    step.feeling,
    step.subjectId,
    from,
  )
}

// ---------------------------------------------------------------------------------------------
// 気持ちがまだの品

/**
 * The items of a kind still waiting for a feeling (the last 7 days, newest first).
 * @param state - Mock state.
 * @param kindId - Kind.
 * @returns Item ids.
 */
export function pendingQueue(state: MockState, kindId: string): string[] {
  return selectKindPage(state, kindId).pending.map((p) => p.itemId)
}

/**
 * Builds one question of 気持ちがまだの品.
 * @param state - Mock state.
 * @param kindId - Kind.
 * @param itemId - The item asked about.
 * @param chosen - The stamp just pressed.
 * @returns View model.
 */
export function selectPendingQuestion(
  state: MockState,
  kindId: string,
  itemId: string,
  chosen?: Feeling,
): PendingVM {
  const side = sideOf(state, itemId)
  return {
    type: 'question',
    key: itemId,
    kindName: kindName(kindId),
    itemId,
    question: `${side.name}は、いかがでしたか？`,
    note: side.place ? `${side.place} · ${side.date}` : side.date,
    thumb: side.thumb,
    chosen,
  }
}

/**
 * Builds the end of 気持ちがまだの品: what was answered, and whether 比べる has work now.
 * @param state - Mock state (after the answers).
 * @param kindId - Kind.
 * @param answered - Items answered in this sitting.
 * @param skipped - Some items were left for later.
 * @returns View model.
 */
export function selectPendingDone(
  state: MockState,
  kindId: string,
  answered: readonly { readonly itemId: string; readonly feeling: Feeling }[],
  skipped: boolean,
): PendingVM {
  return {
    type: 'done',
    kindName: kindName(kindId),
    answered: answered.map((a) => {
      const side = sideOf(state, a.itemId)
      return {
        itemId: a.itemId,
        name: side.name,
        note: side.place ? `${side.place} · ${side.date}` : side.date,
        thumb: side.thumb,
        feeling: a.feeling,
      }
    }),
    skipped,
    canCompare: nextCompareStep(state, kindId) !== undefined,
  }
}

/**
 * The gallery's end of 気持ちがまだの品 for コーヒー: both cups of ブレンド answered.
 * @param state - Mock state.
 * @returns State and the answers.
 */
export function pendingDoneDemo(state: MockState): {
  readonly state: MockState
  readonly answered: readonly { itemId: string; feeling: Feeling }[]
} {
  const answered = pendingQueue(state, 'coffee').map((itemId, i) => ({
    itemId,
    feeling: (i === 0 ? 'like' : 'love') as Feeling,
  }))
  return {
    state: applyActions(
      state,
      answered.map((a) => ({ type: 'setFeeling', ...a })),
    ),
    answered,
  }
}

// ---------------------------------------------------------------------------------------------
// 種類のページ with a fine kind

/**
 * Counts how many of the first `n` decided items belong to the fine kind.
 * @param order - Decided items.
 * @param n - How many from the top.
 * @param inSub - Whether an item is in the fine kind.
 * @returns Count.
 */
function countIn(
  order: readonly string[],
  n: number,
  inSub: (id: string) => boolean,
): number {
  return order.slice(0, n).filter(inSub).length
}

/**
 * The ranking seen through a fine kind: the kind's order kept, only that fine kind's items shown,
 * and the numbers counted again among them (compare.md "細かい種類に切り替えたとき").
 * @param state - Mock state.
 * @param kindId - Kind.
 * @param sub - Fine kind.
 * @returns Tiers.
 */
function rankingForSub(
  state: MockState,
  kindId: string,
  sub: string,
): RankTierVM[] {
  const byId = new Map(state.items.map((i) => [i.id, i]))
  const inSub = (id: string) => byId.get(id)?.subKind === sub
  return selectRanking(state, kindId)
    .map((tier) => {
      const t = tier.feeling ? tierOf(state, kindId, tier.feeling) : undefined
      const filtered: TierRanking | undefined = t
        ? {
            order: t.order.filter(inSub),
            pending: t.pending
              .filter((p) => inSub(p.itemId))
              .map((p) => ({
                itemId: p.itemId,
                lo: countIn(t.order, p.lo, inSub),
                hi: countIn(t.order, p.hi, inSub),
              })),
          }
        : undefined
      return {
        ...tier,
        entries: tier.entries
          .filter((e) => inSub(e.itemId))
          .map((e) => ({
            ...e,
            rank: filtered
              ? rankOf(filtered, e.itemId)
              : ({ state: 'none' } as const),
          })),
      }
    })
    .filter((tier) => tier.entries.length > 0)
}

/**
 * Builds a kind page; with a fine kind chosen, the ranking keeps the kind's order and counts the
 * numbers again, and the cover is the best item of that fine kind.
 * @param state - Mock state.
 * @param kindId - Kind.
 * @param sub - Optional fine kind.
 * @returns The page.
 */
export function selectKindPageView(
  state: MockState,
  kindId: string,
  sub?: string,
): KindPageVM {
  const vm = selectKindPage(state, kindId, sub)
  if (!sub) return vm
  const ranking = rankingForSub(state, kindId, sub)
  const best = ranking.find((t) => t.feeling === 'love')?.entries[0]
  const item = best ? state.items.find((i) => i.id === best.itemId) : undefined
  const meal = item ? state.meals.find((m) => m.id === item.mealId) : undefined
  return {
    ...vm,
    ranking,
    cover:
      item && meal
        ? {
            itemId: item.id,
            photo: item.photoId ? photos[item.photoId] : undefined,
            name: item.name ?? vm.name,
            place: placeTitle(meal),
            since: shortDay(dayOf(new Date(meal.at)), todayOf(state)),
            label: 'いまのいちばん',
          }
        : vm.cover,
  }
}

// ---------------------------------------------------------------------------------------------
// 好み: the order of the shelf

/** The choices of 並べ替え. */
const sortOptions: SortSheetVM['options'] = [
  {
    key: 'liked',
    label: '好きが多い順',
    note: '「大好き」と「好き」を多く残した種類から並べます',
  },
  {
    key: 'records',
    label: '記録が多い順',
    note: '残した品の多い種類から並べます',
  },
  { key: 'recent', label: '新しい順', note: '最近残した種類から並べます' },
  {
    key: 'manual',
    label: '自分で並べる',
    note: '好きな順に、手で並べ替えます',
  },
]

/** The heading of the shelf for each order. */
const shelfTitles: Readonly<Record<TasteSort, string>> = {
  liked: '「好き」の多い種類',
  records: 'よく残す種類',
  recent: '最近残した種類',
  manual: '自分で並べた順',
}

/**
 * Builds the 並べ替え sheet.
 * @param value - The current order.
 * @returns View model.
 */
export function selectSortSheet(value: TasteSort): SortSheetVM {
  return { value, options: sortOptions }
}

/**
 * Builds 好み with the chosen order of the shelf.
 * @param state - Mock state.
 * @param sort - The order.
 * @param manual - Kind ids in the user's own order (for 自分で並べる).
 * @returns 好み, plus the heading that fits the order.
 */
export function selectTasteSorted(
  state: MockState,
  sort: TasteSort,
  manual: readonly string[] = [],
): TasteVM & { readonly shelfTitle: string } {
  const vm = selectTaste(state)
  const at = itemTimes(state)
  const latest = new Map<string, string>()
  for (const i of state.items) {
    if (!i.kindId) continue
    const t = at.get(i.id) ?? ''
    if (t > (latest.get(i.kindId) ?? '')) latest.set(i.kindId, t)
  }
  const liked = vm.kinds.map((k) => k.kindId)
  const rankIn = (list: readonly string[], id: string) => {
    const i = list.indexOf(id)
    return i < 0 ? Number.POSITIVE_INFINITY : i
  }
  const kinds = [...vm.kinds].sort((a, b) => {
    if (sort === 'records') return b.count - a.count
    if (sort === 'recent')
      return (latest.get(b.kindId) ?? '').localeCompare(
        latest.get(a.kindId) ?? '',
      )
    if (sort === 'manual')
      return (
        rankIn(manual, a.kindId) - rankIn(manual, b.kindId) ||
        rankIn(liked, a.kindId) - rankIn(liked, b.kindId)
      )
    return 0
  })
  // People who give no feelings see what they keep (selectTaste says so), whatever the order,
  // unless they arranged the shelf by hand.
  const shelfTitle =
    vm.shelfTitle !== undefined && sort !== 'manual'
      ? vm.shelfTitle
      : shelfTitles[sort]
  return { ...vm, kinds, shelfTitle }
}

/**
 * Builds the rows of 自分で並べる.
 * @param state - Mock state.
 * @param order - Kind ids in the order being arranged.
 * @returns Rows.
 */
export function selectArrangeRows(
  state: MockState,
  order: readonly string[],
): ArrangeRowVM[] {
  const tiles = new Map(selectTaste(state).kinds.map((k) => [k.kindId, k]))
  return order
    .map((id) => tiles.get(id))
    .filter((t) => t !== undefined)
    .map((t) => ({
      kindId: t.kindId,
      name: t.name,
      note: t.bestName
        ? `${t.count}品 · いちばん ${t.bestName}`
        : `${t.count}品`,
      thumb: t.cover,
    }))
}

// ---------------------------------------------------------------------------------------------
// Starting 比べる, and the states the gallery draws (sparse, long names)

/**
 * The first screen of 比べる for a kind: the first question, or that nothing can be compared.
 * @param state - Mock state.
 * @param kindId - Kind.
 * @returns View model.
 */
export function selectCompareStart(
  state: MockState,
  kindId: string,
): CompareVM {
  const step = nextCompareStep(state, kindId)
  return step
    ? selectCompareQuestion(state, step)
    : { type: 'empty', kindName: kindName(kindId), reason: 'nothing' }
}

/** Long names the gallery checks every place against (rule: long names must look good). */
const longNames = {
  ramen: '特製濃厚煮干し醤油らーめん 味玉のせ',
  shop: '中華そばと自家製餃子の店 宝来 阿佐ヶ谷本店',
  coffee: 'ゆげブレンド 深煎り 季節の限定焙煎 エチオピア・グジ',
  cafe: '自家焙煎珈琲と古書の店 ゆげ 西荻窪北口',
} as const

/**
 * Gives a few records really long names (an item, a shop, an item without a photo).
 * @param state - Mock state.
 * @returns State with long names.
 */
export function longNamesState(state: MockState): MockState {
  return {
    ...state,
    items: state.items.map((i) =>
      i.id === 'm-1120-horai-i2'
        ? { ...i, name: longNames.ramen }
        : i.id === 'm-1125-yuge-i1'
          ? { ...i, name: longNames.coffee }
          : i,
    ),
    meals: state.meals.map((m) =>
      m.id === 'm-1120-horai' && m.place.type === 'shop'
        ? { ...m, place: { ...m.place, name: longNames.shop } }
        : m,
    ),
    achievements: state.achievements.map((a) =>
      a.id === 'same-shop' ? { ...a, shopName: longNames.cafe } : a,
    ),
  }
}

/**
 * The gallery's 比べる: the bowl at 宝来 (with its long name) was answered 好き on its item
 * screen, so two photographed bowls meet in the middle of 好き.
 * @param state - Mock state.
 * @returns State for the frame.
 */
export function compareDemoState(state: MockState): MockState {
  return applyActions(longNamesState(state), [
    { type: 'setFeeling', itemId: 'm-1120-horai-i2', feeling: 'like' },
  ])
}

/**
 * 比べる with only two items: the two cups of 日本酒 from one evening are both 大好き and were
 * never compared, so the first answer seeds the order.
 * @param state - Mock state.
 * @returns State for the frame.
 */
export function compareTwoState(state: MockState): MockState {
  const next = applyActions(state, [
    { type: 'setFeeling', itemId: 'm-1128-kuraya-i2', feeling: 'love' },
  ])
  return { ...next, rankings: { ...next.rankings, sake: {} } }
}

/** Achievements that exist before any record (kinds appear with their first record). */
const generalAchievements = new Set([
  'kinds-count',
  'same-shop',
  'shops-count',
  'prefs-count',
  'home-first',
  'secret-morning',
  'secret-midnight',
  'secret-soba',
])

/**
 * Clears what a set of achievements has reached.
 * @param a - Achievement.
 * @param count - The count to set.
 * @param at - When it last moved.
 * @returns The achievement from the start.
 */
function reset(a: Achievement, count: number, at?: string): Achievement {
  return {
    ...a,
    count,
    progressAt: at,
    stages: a.stages.map((s) => ({ ...s, unlockedAt: undefined })),
  }
}

/**
 * Day one: a single breakfast at 喫茶 ゆげ (ブレンド and トースト). Every frame starts to move, and
 * the breakfast before 10 o'clock quietly presses one secret.
 * @param state - Mock state.
 * @returns State for the frame.
 */
export function dayOneState(state: MockState): MockState {
  const meal = state.meals.find((m) => m.id === 'm-1129-yuge')
  if (!meal) return state
  const at = meal.at
  const counts: Readonly<Record<string, number>> = {
    'kind-coffee': 1,
    'kind-bread': 1,
    'kinds-count': 2,
    'same-shop': 1,
    'shops-count': 1,
    'prefs-count': 1,
  }
  return {
    ...state,
    meals: [meal],
    items: state.items.filter((i) => i.mealId === meal.id),
    rankings: {},
    achievements: state.achievements
      .filter(
        (a) =>
          generalAchievements.has(a.id) ||
          a.id === 'kind-coffee' ||
          a.id === 'kind-bread',
      )
      .map((a) => {
        if (a.id === 'secret-morning') {
          return {
            ...a,
            count: 1,
            progressAt: at,
            stages: a.stages.map((s) => ({ ...s, unlockedAt: at })),
          }
        }
        const n = counts[a.id] ?? 0
        return reset(a, n, n > 0 ? at : undefined)
      }),
  }
}

/**
 * Before the first record: only the frames that exist from the start, all empty.
 * @param state - Mock state.
 * @returns State for the frame.
 */
export function noRecordsState(state: MockState): MockState {
  return {
    ...state,
    meals: [],
    items: [],
    rankings: {},
    achievements: state.achievements
      .filter((a) => generalAchievements.has(a.id))
      .map((a) => reset(a, 0)),
  }
}
