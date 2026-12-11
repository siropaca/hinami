import {
  clockTime,
  type DayKey,
  dayHeading,
  dayId,
  dayNote,
  dayOf,
  type Friend,
  type FriendMeal,
  type Item,
  shortDay,
} from '@hinami/domain'
import { type ReactionStamp, reactionOf } from '../screens/friends/reactions'
import type {
  FriendFeedDayVM,
  FriendFeedEntryVM,
  FriendListVM,
  FriendMarkVM,
  FriendMealVM,
  FriendPrintVM,
  FriendSealVM,
  FriendsTabVM,
  MealReactionVM,
  MealRefVM,
  MessageSheetVM,
  QrScanVM,
  QrShowVM,
  ReportTarget,
  ReportVM,
  ShareChoice,
  ThreadEntryVM,
  ThreadRowVM,
  ThreadsVM,
  ThreadVM,
  UnfriendVM,
} from '../screens/friends/types'
import type { ThumbVM } from '../screens/types'
import { friendMeals, friends } from './data'
import { photos } from './photos'
import { sampleFriendLabel, sampleFriendMeals } from './sample'
import { stampDateOf, thumbOf } from './selectors'
import type { MockState } from './store'

/*
 * 友だち: extra mock data and the view models of the area.
 *
 * The shared MockState does not hold friends yet, so what changes in this area (names, sent
 * messages, unfriending, reports) lives in FriendsLocal next to it. Selectors are pure
 * functions of (MockState, FriendsLocal). Production keeps all of this on the server.
 */

// ---------------------------------------------------------------------------
// Extra mock data
// ---------------------------------------------------------------------------

/** When each friendship began (shown in the list and at the top of a thread). */
const friendSince: Readonly<Record<string, string>> = {
  'f-chinatsu': '2026-10-12',
  'f-mother': '2026-10-12',
  'f-kenji': '2026-11-03',
  'f-ryoko': '2026-11-14',
  'f-matsumoto': '2026-11-28',
}

/** Older shared meals, already seen (the feed in data.ts holds the last few days). */
const olderFriendMeals: readonly FriendMeal[] = [
  {
    id: 'fm-5',
    friendId: 'f-chinatsu',
    at: '2026-11-26T12:30',
    placeName: '',
    area: '',
    photoIds: ['laksa'],
    itemNames: ['ラクサ'],
    reactions: 0,
    seen: true,
  },
  {
    id: 'fm-6',
    friendId: 'f-mother',
    at: '2026-11-25T15:00',
    placeName: '',
    area: '',
    photoIds: ['fruit'],
    itemNames: ['柿'],
    reactions: 0,
    seen: true,
  },
  {
    id: 'fm-7',
    friendId: 'f-kenji',
    at: '2026-11-24T19:00',
    placeName: '',
    area: '',
    photoIds: ['ramen5'],
    itemNames: [
      '特製濃厚煮干し醤油らーめん 味玉のせ',
      '自家製ラー油で食べる焼き餃子 五個',
    ],
    reactions: 0,
    seen: true,
  },
  {
    id: 'fm-8',
    friendId: 'f-ryoko',
    at: '2026-11-22T10:00',
    placeName: '',
    area: '',
    photoIds: ['wineLabel', 'breadBag'],
    itemNames: [
      'ブルゴーニュ ピノ・ノワール ヴィエイユ・ヴィーニュ 2019',
      'パン・オ・ショコラ',
    ],
    reactions: 0,
    seen: true,
  },
  // A friend made later (the sparse states of the gallery): one meal.
  {
    id: 'fm-9',
    friendId: 'f-matsumoto',
    at: '2026-11-29T08:20',
    placeName: '',
    area: '',
    photoIds: ['tea'],
    itemNames: ['抹茶ラテ オーツミルク 甘さ控えめ'],
    reactions: 0,
    seen: true,
  },
]

/**
 * Memos written under items, keyed by `${mealId}-${index}`. Items listed in itemNames beyond
 * photoIds have no photo (they are drawn as slips).
 */
const itemMemos: Readonly<Record<string, string>> = {
  'fm-1-0': '半分こしました。ふわふわです',
  'fm-3-0': '今年はじめてのぶり',
  'fm-4-0': 'はじめてのオレンジワイン。紅茶のような香りでした',
  'fm-5-0': '辛さは控えめにしてもらいました',
  'fm-6-0': '庭の柿です。今年は甘いです',
  'fm-7-0': '麺は固め。スープまで飲みました',
  'fm-9-0': '駅前の新しいスタンドで',
}

/** The meal a message answers. */
export type MessageRef =
  | { readonly type: 'friendMeal'; readonly id: string }
  | { readonly type: 'myMeal'; readonly id: string }

/** One message or stamp between the user and a friend. */
export interface MockMessage {
  readonly id: string
  readonly friendId: string
  readonly from: 'me' | 'friend'
  readonly at: string
  readonly text?: string
  readonly stamp?: ReactionStamp
  readonly ref?: MessageRef
}

/** The exchanges so far, one thread per friend. */
const messages: readonly MockMessage[] = [
  // 千夏
  {
    id: 'msg-c1',
    friendId: 'f-chinatsu',
    from: 'me',
    at: '2026-11-26T13:00',
    stamp: '😍',
    ref: { type: 'friendMeal', id: 'fm-5' },
  },
  {
    id: 'msg-c2',
    friendId: 'f-chinatsu',
    from: 'friend',
    at: '2026-11-27T20:40',
    stamp: '😋',
    ref: { type: 'myMeal', id: 'm-1127-vin' },
  },
  {
    id: 'msg-c3',
    friendId: 'f-chinatsu',
    from: 'friend',
    at: '2026-11-27T20:41',
    text: '鴨のコンフィ、おいしそう！',
    ref: { type: 'myMeal', id: 'm-1127-vin' },
  },
  {
    id: 'msg-c4',
    friendId: 'f-chinatsu',
    from: 'me',
    at: '2026-11-27T21:15',
    text: '妹の誕生日の前祝いでした。また行きたいお店です',
  },
  {
    id: 'msg-c5',
    friendId: 'f-chinatsu',
    from: 'friend',
    at: '2026-11-29T12:10',
    text: 'このモンブラン、どこのお店ですか？今度行ってみたいです',
    ref: { type: 'myMeal', id: 'm-1128-luciel' },
  },
  // 母
  {
    id: 'msg-m1',
    friendId: 'f-mother',
    from: 'me',
    at: '2026-11-25T15:20',
    stamp: '😋',
    ref: { type: 'friendMeal', id: 'fm-6' },
  },
  {
    id: 'msg-m2',
    friendId: 'f-mother',
    from: 'me',
    at: '2026-11-25T15:22',
    text: '少し送ってほしいです',
    ref: { type: 'friendMeal', id: 'fm-6' },
  },
  {
    id: 'msg-m3',
    friendId: 'f-mother',
    from: 'friend',
    at: '2026-11-25T18:05',
    text: '週末に送りますね',
  },
  {
    id: 'msg-m4',
    friendId: 'f-mother',
    from: 'me',
    at: '2026-11-28T19:00',
    text: '今度帰ったら作ってください',
    ref: { type: 'friendMeal', id: 'fm-3' },
  },
  {
    id: 'msg-m5',
    friendId: 'f-mother',
    from: 'friend',
    at: '2026-11-28T19:30',
    text: 'いつでもどうぞ。お正月は帰ってきますか？',
  },
  // けんじ
  {
    id: 'msg-k1',
    friendId: 'f-kenji',
    from: 'me',
    at: '2026-11-24T21:00',
    text: 'この中華そば、荻窪のお店ですか？',
    ref: { type: 'friendMeal', id: 'fm-7' },
  },
  {
    id: 'msg-k2',
    friendId: 'f-kenji',
    from: 'friend',
    at: '2026-11-24T21:30',
    text: 'そうです。駅の北口から少し歩いたところです',
  },
  {
    id: 'msg-k3',
    friendId: 'f-kenji',
    from: 'friend',
    at: '2026-11-29T09:30',
    stamp: '😍',
    ref: { type: 'myMeal', id: 'm-1128-kuraya' },
  },
  // 涼子
  {
    id: 'msg-r1',
    friendId: 'f-ryoko',
    from: 'me',
    at: '2026-11-27T21:30',
    stamp: '🙋',
    ref: { type: 'friendMeal', id: 'fm-4' },
  },
  {
    id: 'msg-r2',
    friendId: 'f-ryoko',
    from: 'me',
    at: '2026-11-27T21:32',
    text: 'ネグローニ、好きです',
    ref: { type: 'friendMeal', id: 'fm-4' },
  },
  {
    id: 'msg-r3',
    friendId: 'f-ryoko',
    from: 'friend',
    at: '2026-11-27T22:10',
    text: '今度一緒に飲みましょう',
  },
]

/** The person met in the QR mock (the name in the docs' example). */
export const mockNewFriend: Friend = {
  id: 'f-haruka',
  name: 'はるか',
}

/** A friend with a long name (11 characters; a name can be up to 12). */
export const mockLongNamedFriend: Friend = {
  id: 'f-matsumoto',
  name: 'ひだまり食堂のまつもと',
}

/** How long one QR code stays valid, in seconds (docs: it changes every time and expires soon). */
export const qrLifetimeSec = 300

// ---------------------------------------------------------------------------
// Local state of the area
// ---------------------------------------------------------------------------

/** What changes in 友だち while the mock runs. */
export interface FriendsLocal {
  /** The name friends see. Undefined until the friend features are used the first time. */
  readonly myName?: string
  /** Friends made in this session (QR). */
  readonly added: readonly Friend[]
  readonly removed: readonly string[]
  readonly blocked: readonly string[]
  /** Reported friend meals and messages (hidden from the user). */
  readonly reported: readonly string[]
  /** Messages and stamps sent in this session. */
  readonly sent: readonly MockMessage[]
  /** Last time each thread was read. */
  readonly readAt: Readonly<Record<string, string>>
  /**
   * The question after becoming friends (これから記録する食事を、友だちにも見せますか？) was asked. It is asked
   * only once, while the default of sharing is still 自分だけ.
   */
  readonly shareAsked: boolean
}

/**
 * Who sees one of my meals at the start of the mock. The meals friends have answered were shown to
 * them (the mock has no other record of it); every other meal is kept for oneself, the default.
 * @param mealId - My meal.
 * @returns 友だち when a friend has answered it, else 自分だけ.
 */
export function initialShareOf(mealId: string): 'self' | 'friends' {
  return messages.some((m) => m.ref?.type === 'myMeal' && m.ref.id === mealId)
    ? 'friends'
    : 'self'
}

/** The mock starts with four friends, so the name is already set. */
export const initialFriendsLocal: FriendsLocal = {
  myName: 'あおい',
  added: [],
  removed: [],
  blocked: [],
  reported: [],
  sent: [],
  readAt: {
    'f-chinatsu': '2026-11-27T22:00',
    'f-mother': '2026-11-28T20:00',
    'f-kenji': '2026-11-24T22:00',
    'f-ryoko': '2026-11-28T09:00',
  },
  // The four friends came before the question existed, so the next friend still asks it.
  shareAsked: false,
}

/** Local state before the friend features were ever used: no name, no friends. */
export const firstUseFriendsLocal: FriendsLocal = {
  ...initialFriendsLocal,
  myName: undefined,
  removed: friends.map((f) => f.id),
}

/** Actions of the area. */
export type FriendsAction =
  | { readonly type: 'setName'; readonly name: string }
  | { readonly type: 'addFriend'; readonly friend: Friend }
  | { readonly type: 'unfriend'; readonly friendId: string }
  | { readonly type: 'block'; readonly friendId: string }
  /** Lifted in settings (ブロックした人). The person does not come back as a friend. */
  | { readonly type: 'unblock'; readonly friendId: string }
  | { readonly type: 'report'; readonly id: string }
  | {
      readonly type: 'send'
      readonly friendId: string
      readonly at: string
      readonly text?: string
      readonly stamp?: ReactionStamp
      readonly ref?: MessageRef
    }
  | {
      readonly type: 'readThread'
      readonly friendId: string
      readonly at: string
    }
  /** The question after becoming friends was asked (it is not asked again). */
  | { readonly type: 'askShare' }

/**
 * Applies one action to the area's state.
 * @param local - Current state.
 * @param action - What happened.
 * @returns The next state.
 */
export function friendsReducer(
  local: FriendsLocal,
  action: FriendsAction,
): FriendsLocal {
  switch (action.type) {
    case 'setName':
      return { ...local, myName: action.name }
    case 'addFriend':
      return {
        ...local,
        added: [
          ...local.added.filter((f) => f.id !== action.friend.id),
          action.friend,
        ],
        removed: local.removed.filter((id) => id !== action.friend.id),
      }
    case 'unfriend':
      return { ...local, removed: [...local.removed, action.friendId] }
    case 'block':
      return {
        ...local,
        removed: [...local.removed, action.friendId],
        blocked: [...local.blocked, action.friendId],
      }
    case 'unblock':
      return {
        ...local,
        blocked: local.blocked.filter((id) => id !== action.friendId),
      }
    case 'report':
      return { ...local, reported: [...local.reported, action.id] }
    case 'send':
      return {
        ...local,
        sent: [
          ...local.sent,
          {
            id: `sent-${local.sent.length + 1}`,
            friendId: action.friendId,
            from: 'me',
            at: action.at,
            text: action.text,
            stamp: action.stamp,
            ref: action.ref,
          },
        ],
        readAt: { ...local.readAt, [action.friendId]: action.at },
      }
    case 'readThread':
      return {
        ...local,
        readAt: { ...local.readAt, [action.friendId]: action.at },
      }
    case 'askShare':
      return { ...local, shareAsked: true }
  }
}

/**
 * Whether to ask, right after becoming friends, if the meals kept from now on are shown to the
 * friend. Asked once, and only while the default is 自分だけ (someone who chose 友だち in
 * settings already answered it).
 * @param local - Area state.
 * @param shareDefault - The default of sharing in settings.
 * @returns True when the question should be asked.
 */
export function shouldAskShare(
  local: FriendsLocal,
  shareDefault: ShareChoice,
): boolean {
  return !local.shareAsked && shareDefault === 'self'
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Today's day key.
 * @param state - Mock state.
 * @returns The day of "now".
 */
function todayOf(state: MockState): DayKey {
  return dayOf(new Date(state.now))
}

/**
 * The friends the user has now (minus unfriended and blocked).
 * @param local - Area state.
 * @returns Friends.
 */
export function currentFriends(local: FriendsLocal): readonly Friend[] {
  const gone = new Set([...local.removed, ...local.blocked])
  return [...friends, ...local.added].filter((f) => !gone.has(f.id))
}

/**
 * Looks up a friend the user has now.
 * @param local - Area state.
 * @param friendId - Friend.
 * @returns The friend, or undefined.
 */
function friendOf(local: FriendsLocal, friendId: string): Friend | undefined {
  return currentFriends(local).find((f) => f.id === friendId)
}

/**
 * The mark of a friend.
 * @param f - Friend.
 * @returns Mark view model.
 */
function markOf(f: Friend): FriendMarkVM {
  return { friendId: f.id, name: f.name }
}

/**
 * Every shared meal the user can see: friends now, not reported, newest first.
 * @param local - Area state.
 * @returns Meals.
 */
function visibleFriendMeals(local: FriendsLocal): FriendMeal[] {
  const ids = new Set(currentFriends(local).map((f) => f.id))
  const reported = new Set(local.reported)
  return [...friendMeals, ...olderFriendMeals]
    .filter((m) => ids.has(m.friendId) && !reported.has(m.id))
    .sort((a, b) => b.at.localeCompare(a.at))
}

/**
 * Finds a shared meal by id (also the older ones).
 * @param id - Meal id.
 * @returns The meal, or undefined.
 */
function friendMealById(id: string): FriendMeal | undefined {
  return [...friendMeals, ...olderFriendMeals].find((m) => m.id === id)
}

/**
 * The items of a shared meal: photo and memo. Names beyond the photos are items without one.
 * @param m - The meal.
 * @returns Prints.
 */
function printsOf(m: FriendMeal): FriendPrintVM[] {
  const count = Math.max(m.photoIds.length, m.itemNames.length)
  return Array.from({ length: count }, (_, i) => {
    const key = `${m.id}-${i}`
    const photoKey = m.photoIds[i]
    const photo = photoKey ? photos[photoKey] : undefined
    const name = m.itemNames[i]
    const thumb: ThumbVM = { itemId: key, photo, name }
    return { key, thumb, photo, name, memo: itemMemos[key] }
  })
}

/**
 * Every message, the mock ones and those sent in this session, oldest first.
 * @param local - Area state.
 * @returns Messages.
 */
function allMessages(local: FriendsLocal): MockMessage[] {
  return [...messages, ...local.sent].sort((a, b) => a.at.localeCompare(b.at))
}

/**
 * Whether a shared meal has not been opened yet.
 * @param state - Mock state.
 * @param m - The meal.
 * @returns True when new.
 */
function isUnseen(state: MockState, m: FriendMeal): boolean {
  return !m.seen && !state.seenFriendMeals.includes(m.id)
}

/**
 * "When" of a moment, as on the meal detail: 今日 · 11月29日 日曜日 · 11:40.
 * @param state - Mock state.
 * @param at - ISO time.
 * @returns When text.
 */
function whenOf(state: MockState, at: string): string {
  const d = dayOf(new Date(at))
  const t = todayOf(state)
  const head = dayHeading(d, t)
  const note = dayNote(d, t)
  const time = clockTime(new Date(at))
  return head === '今日' || head === '昨日'
    ? `${head} · ${note} · ${time}`
    : `${note} · ${time}`
}

/**
 * "Since" of a friendship: 10月12日から (with the year when it differs).
 * @param state - Mock state.
 * @param friendId - Friend.
 * @returns Since text.
 */
function sinceOf(state: MockState, friendId: string): string {
  const at = friendSince[friendId] ?? state.now.slice(0, 10)
  const d = dayOf(new Date(`${at}T12:00`))
  const t = todayOf(state)
  if (d.y === t.y && d.m === t.m && d.d === t.d) return '今日から'
  return `${d.y !== t.y ? `${d.y}年` : ''}${d.m}月${d.d}日から`
}

/**
 * "The meal of a day" in a sentence: あなたの昨日の食事 / あなたの 11/26 の食事.
 * @param who - あなた, or 千夏 さん.
 * @param day - Short day (今日, 昨日, 11/26).
 * @returns Label.
 */
function mealOfDay(who: string, day: string): string {
  return /^[0-9]/.test(day) ? `${who}の ${day} の食事` : `${who}の${day}の食事`
}

/**
 * Preview of a message for lists: the text, or what the stamp was.
 * @param msg - Message.
 * @returns Preview text.
 */
function previewOf(msg: MockMessage): string {
  if (msg.stamp) {
    const emoji = reactionOf(msg.stamp).key
    return msg.from === 'me' ? `${emoji} を送りました` : `${emoji} が届きました`
  }
  return msg.text ?? ''
}

// ---------------------------------------------------------------------------
// Selectors
// ---------------------------------------------------------------------------

/**
 * Builds the feed entry of one shared meal.
 * @param state - Mock state.
 * @param local - Area state.
 * @param m - The meal.
 * @returns Entry view model.
 */
function feedEntry(
  state: MockState,
  local: FriendsLocal,
  m: FriendMeal,
): FriendFeedEntryVM | undefined {
  const f = friendOf(local, m.friendId)
  if (!f) return undefined
  const prints = printsOf(m)
  const unseen = isUnseen(state, m)
  const time = clockTime(new Date(m.at))
  return {
    ...markOf(f),
    id: m.id,
    time,
    prints: prints.slice(0, 3),
    more: Math.max(0, prints.length - 3),
    unseen,
    a11yLabel: [
      unseen ? '新しい食事' : undefined,
      f.name,
      time,
      `${prints.length}品`,
      prints
        .map((p) => p.name)
        .filter(Boolean)
        .join('、'),
    ]
      .filter(Boolean)
      .join('、'),
  }
}

/**
 * Builds 友だち: friends' shared meals by day, newest first.
 * @param state - Mock state.
 * @param local - Area state.
 * @returns Tab view model.
 */
export function selectFriendsTab(
  state: MockState,
  local: FriendsLocal,
): FriendsTabVM {
  const t = todayOf(state)
  const byDay = new Map<string, { day: DayKey; entries: FriendFeedEntryVM[] }>()
  for (const m of visibleFriendMeals(local)) {
    const entry = feedEntry(state, local, m)
    if (!entry) continue
    const day = dayOf(new Date(m.at))
    const id = dayId(day)
    const group = byDay.get(id) ?? { day, entries: [] }
    group.entries.push(entry)
    byDay.set(id, group)
  }
  const days: FriendFeedDayVM[] = [...byDay.entries()].map(([id, g]) => {
    const heading = dayHeading(g.day, t)
    const note =
      heading === '今日' || heading === '昨日' ? dayNote(g.day, t) : ''
    return {
      id,
      heading,
      note,
      a11yLabel: note ? `${heading}、${note}` : heading,
      entries: g.entries,
    }
  })
  const all = days.flatMap((d) => d.entries)
  const people = currentFriends(local)
  return {
    friendsCount: people.length,
    unreadThreads: selectThreads(state, local).rows.filter((r) => r.unread)
      .length,
    newMeals: all.filter((e) => e.unseen).length,
    days,
    // Before the first friend the page sets the friends seal instead (a made-up friend's meals
    // read as a stranger's).
    sample:
      days.length === 0 && people.length > 0
        ? {
            entries: sampleFriendMeals.map((m) => ({
              friendId: 'sample',
              name: m.name,
              id: m.id,
              time: m.time,
              prints: m.prints,
              more: 0,
              unseen: false,
              a11yLabel: '',
            })),
            label: sampleFriendLabel,
          }
        : undefined,
  }
}

/**
 * Builds 友だちの食事.
 * @param state - Mock state.
 * @param local - Area state.
 * @param id - Shared meal.
 * @returns The meal, or undefined (unfriended, reported or unknown).
 */
export function selectFriendMeal(
  state: MockState,
  local: FriendsLocal,
  id: string,
): FriendMealVM | undefined {
  const m = friendMealById(id)
  if (!m || local.reported.includes(id)) return undefined
  const f = friendOf(local, m.friendId)
  if (!f) return undefined
  return {
    ...markOf(f),
    id: m.id,
    when: whenOf(state, m.at),
    prints: printsOf(m),
    sent: local.sent.some(
      (msg) => msg.ref?.type === 'friendMeal' && msg.ref.id === m.id,
    ),
  }
}

/**
 * The friend's sample meal as its page (the first of the sample day, set on today): drawn faint
 * on the right page of 友だち before anything is shared (direction.md "広い画面"). It is not
 * data, and the friend is made up.
 * @param state - Mock state.
 * @returns The meal.
 */
export function selectSampleFriendMeal(state: MockState): FriendMealVM {
  const m = sampleFriendMeals[0]
  const time = (m?.time ?? '12:30').padStart(5, '0')
  return {
    friendId: 'sample',
    name: m?.name ?? '',
    id: m?.id ?? 'sample',
    when: whenOf(state, `${state.now.slice(0, 10)}T${time}`),
    prints: m?.prints ?? [],
    sent: false,
  }
}

/**
 * The prints and label of the meal a message answers.
 * @param state - Mock state.
 * @param friend - The friend of the thread.
 * @param ref - The reference.
 * @returns Ref view model, or undefined when the meal is gone.
 */
function refOf(
  state: MockState,
  friend: Friend,
  ref: MessageRef,
): MealRefVM | undefined {
  const t = todayOf(state)
  if (ref.type === 'friendMeal') {
    const m = friendMealById(ref.id)
    if (!m) return undefined
    return {
      type: 'friendMeal',
      id: m.id,
      label: mealOfDay(
        `${friend.name}さん`,
        shortDay(dayOf(new Date(m.at)), t),
      ),
      thumbs: printsOf(m).map((p) => p.thumb),
    }
  }
  const meal = state.meals.find((x) => x.id === ref.id)
  if (!meal) return undefined
  return {
    type: 'myMeal',
    id: meal.id,
    label: mealOfDay('あなた', shortDay(dayOf(new Date(meal.at)), t)),
    thumbs: meal.itemIds
      .map((itemId) => state.items.find((i) => i.id === itemId))
      .filter((i): i is Item => i !== undefined)
      .map(thumbOf),
  }
}

/**
 * Builds メッセージ: one row per friend, the newest exchange first.
 * @param state - Mock state.
 * @param local - Area state.
 * @returns Thread list.
 */
export function selectThreads(
  state: MockState,
  local: FriendsLocal,
): ThreadsVM {
  const t = todayOf(state)
  const all = allMessages(local)
  const reported = new Set(local.reported)
  const rows: ThreadRowVM[] = []
  for (const f of currentFriends(local)) {
    const mine = all.filter((msg) => msg.friendId === f.id)
    const shown = mine.filter((msg) => !reported.has(msg.id))
    const last = shown[shown.length - 1]
    if (!last) continue
    const readAt = local.readAt[f.id] ?? ''
    const unread = shown.some((msg) => msg.from === 'friend' && msg.at > readAt)
    const d = dayOf(new Date(last.at))
    const time =
      dayId(d) === dayId(t) ? clockTime(new Date(last.at)) : shortDay(d, t)
    const preview = previewOf(last)
    rows.push({
      ...markOf(f),
      preview,
      time,
      unread,
      a11yLabel: [f.name, unread ? '未読あり' : undefined, preview, time]
        .filter(Boolean)
        .join('、'),
    })
  }
  const lastAt = (friendId: string) =>
    all.filter((msg) => msg.friendId === friendId).at(-1)?.at ?? ''
  rows.sort((a, b) => lastAt(b.friendId).localeCompare(lastAt(a.friendId)))
  return { rows }
}

/**
 * Builds the thread with one friend: day lines, messages and stamps, each answer showing the
 * meal it answers (once, while it stays the same).
 * @param state - Mock state.
 * @param local - Area state.
 * @param friendId - Friend.
 * @returns Thread, or undefined when not a friend.
 */
export function selectThread(
  state: MockState,
  local: FriendsLocal,
  friendId: string,
): ThreadVM | undefined {
  const f = friendOf(local, friendId)
  if (!f) return undefined
  const t = todayOf(state)
  const reported = new Set(local.reported)
  const entries: ThreadEntryVM[] = []
  let lastDay = ''
  let lastRef = ''
  for (const msg of allMessages(local).filter((x) => x.friendId === f.id)) {
    const d = dayOf(new Date(msg.at))
    const id = dayId(d)
    if (id !== lastDay) {
      entries.push({ type: 'day', key: `day-${id}`, label: dayHeading(d, t) })
      lastDay = id
      lastRef = ''
    }
    const refKey = msg.ref ? `${msg.ref.type}:${msg.ref.id}` : ''
    const ref =
      msg.ref && refKey !== lastRef ? refOf(state, f, msg.ref) : undefined
    lastRef = refKey
    const time = clockTime(new Date(msg.at))
    const who = msg.from === 'me' ? 'あなた' : f.name
    const what = msg.stamp
      ? `スタンプ「${reactionOf(msg.stamp).label}」`
      : (msg.text ?? '')
    entries.push({
      type: 'message',
      key: msg.id,
      id: msg.id,
      from: msg.from,
      time,
      text: msg.text,
      stamp: msg.stamp,
      ref,
      reported: reported.has(msg.id),
      a11yLabel: `${who}、${ref ? `${ref.label}に、` : ''}${what}、${time}`,
    })
  }
  return { ...markOf(f), since: `${sinceOf(state, f.id)}友だち`, entries }
}

/**
 * Builds 友だちの一覧.
 * @param state - Mock state.
 * @param local - Area state.
 * @returns Friend list.
 */
export function selectFriendList(
  state: MockState,
  local: FriendsLocal,
): FriendListVM {
  return {
    friends: currentFriends(local).map((f) => ({
      ...markOf(f),
      since: sinceOf(state, f.id),
    })),
    blockedCount: local.blocked.length,
  }
}

/**
 * Builds the unfriend / block sheet.
 * @param state - Mock state.
 * @param local - Area state.
 * @param friendId - Friend.
 * @returns Sheet view model, or undefined.
 */
export function selectUnfriend(
  state: MockState,
  local: FriendsLocal,
  friendId: string,
): UnfriendVM | undefined {
  const f = friendOf(local, friendId)
  if (!f) return undefined
  return { ...markOf(f), since: `${sinceOf(state, f.id)}友だち` }
}

/**
 * Builds the report sheet for a shared meal, a message, or a thread.
 * @param state - Mock state.
 * @param local - Area state.
 * @param target - What is reported.
 * @returns Sheet view model, or undefined.
 */
export function selectReport(
  state: MockState,
  local: FriendsLocal,
  target: ReportTarget,
): ReportVM | undefined {
  const t = todayOf(state)
  const all = allMessages(local)
  if (target.type === 'meal') {
    const m = friendMealById(target.id)
    const f = m && friendOf(local, m.friendId)
    if (!m || !f) return undefined
    return {
      ...markOf(f),
      target,
      subject: {
        label: mealOfDay(`${f.name}さん`, shortDay(dayOf(new Date(m.at)), t)),
        thumbs: printsOf(m).map((p) => p.thumb),
      },
    }
  }
  const msg = all.find((x) => x.id === target.id)
  const f = msg && friendOf(local, msg.friendId)
  if (!msg || !f) return undefined
  return {
    ...markOf(f),
    target,
    subject: {
      label: `${f.name}さんのメッセージ`,
      text: previewOf(msg),
    },
  }
}

/**
 * Builds the … sheet of one of the friend's messages.
 * @param state - Mock state.
 * @param local - Area state.
 * @param id - The message.
 * @returns Sheet view model, or undefined when the message is gone.
 */
export function selectMessageSheet(
  state: MockState,
  local: FriendsLocal,
  id: string,
): MessageSheetVM | undefined {
  const report = selectReport(state, local, { type: 'message', id })
  if (!report) return undefined
  const msg = allMessages(local).find((x) => x.id === id)
  return { report, text: msg?.stamp ? undefined : msg?.text }
}

/**
 * Builds QR コードを見せる.
 * @param state - Mock state (the day the seal is pressed with).
 * @param local - Area state.
 * @param seed - Seed of the code shown now.
 * @param remainingSec - Seconds until it expires.
 * @param connected - The friend who just read it, if any.
 * @returns View model.
 */
export function selectQrShow(
  state: MockState,
  local: FriendsLocal,
  seed: string,
  remainingSec: number,
  connected?: Friend,
  shareAsk?: { readonly answer?: ShareChoice },
): QrShowVM {
  const myName = local.myName ?? ''
  return {
    myName,
    seed,
    remainingSec,
    totalSec: qrLifetimeSec,
    connected: connected ? markOf(connected) : undefined,
    seal: connected ? friendSealOf(state) : undefined,
    shareAsk: connected && shareAsk ? { answer: shareAsk.answer } : undefined,
  }
}

/**
 * The friends seal (割印) of a friendship made now: today's date pressed in it, the day the two
 * met (the day turns at 5am).
 * @param state - Mock state.
 * @returns The seal.
 */
function friendSealOf(state: MockState): FriendSealVM {
  return { date: stampDateOf(state.now) }
}

/**
 * Builds QR コードを読み取る.
 * @param state - Mock state (the day the seal is pressed with).
 * @param phase - Step of the scan.
 * @param firstFriend - Whether this friend is the first one.
 * @param shareAsk - The question asked after becoming friends, when it is asked.
 * @returns View model.
 */
export function selectQrScan(
  state: MockState,
  phase: QrScanVM['phase'],
  firstFriend: boolean,
  shareAsk?: { readonly answer?: ShareChoice },
): QrScanVM {
  return {
    phase,
    found: markOf(mockNewFriend),
    seed: `${mockNewFriend.id}-qr`,
    firstFriend,
    seal: phase === 'done' ? friendSealOf(state) : undefined,
    shareAsk:
      phase === 'done' && shareAsk ? { answer: shareAsk.answer } : undefined,
  }
}

/**
 * Whether the person in the QR mock is already a friend.
 * @param local - Area state.
 * @returns True when already friends.
 */
export function isMockNewFriendAdded(local: FriendsLocal): boolean {
  return currentFriends(local).some((f) => f.id === mockNewFriend.id)
}

/**
 * The number on the 友だち tab: friends' meals not opened yet, plus threads with something
 * unread (counted per friend, not per message, so a lively thread does not inflate it).
 * @param state - Mock state.
 * @param local - Area state.
 * @returns Badge count (0 hides the badge).
 */
export function friendsBadge(state: MockState, local: FriendsLocal): number {
  const tab = selectFriendsTab(state, local)
  return tab.newMeals + tab.unreadThreads
}

/**
 * Stamps and messages friends sent to one of the user's own meals, oldest first. 食事の詳細
 * lists them; tapping one opens that friend's thread (/thread/[friendId]).
 * @param state - Mock state.
 * @param local - Area state.
 * @param mealId - The user's meal.
 * @returns Reactions.
 */
export function selectMealReactions(
  state: MockState,
  local: FriendsLocal,
  mealId: string,
): MealReactionVM[] {
  const t = todayOf(state)
  const reported = new Set(local.reported)
  return allMessages(local)
    .filter(
      (msg) =>
        msg.from === 'friend' &&
        msg.ref?.type === 'myMeal' &&
        msg.ref.id === mealId &&
        !reported.has(msg.id),
    )
    .flatMap((msg) => {
      const f = friendOf(local, msg.friendId)
      if (!f) return []
      return [
        {
          ...markOf(f),
          id: msg.id,
          stamp: msg.stamp,
          text: msg.text,
          when: `${shortDay(dayOf(new Date(msg.at)), t)} ${clockTime(new Date(msg.at))}`,
        },
      ]
    })
}

/**
 * The preview on 名前を決める: the user's latest meal as friends would see it in their feed
 * (its time and up to three prints, with the names written under them). Before any record, the
 * friend's sample meal stands in.
 * @param state - Mock state.
 * @returns The time and prints.
 */
export function selectNamePreview(state: MockState): {
  readonly time: string
  readonly prints: readonly FriendPrintVM[]
} {
  const latest = [...state.meals]
    .filter((m) => m.itemIds.length > 0)
    .sort((a, b) => b.at.localeCompare(a.at))[0]
  if (!latest) {
    const s = sampleFriendMeals[0]
    return { time: s?.time ?? '', prints: s?.prints ?? [] }
  }
  const prints = latest.itemIds
    .map((id) => state.items.find((i) => i.id === id))
    .filter((i) => i !== undefined)
    .slice(0, 3)
    .map((i) => {
      const thumb = thumbOf(i)
      return {
        key: i.id,
        thumb,
        photo: thumb.photo,
        name: i.name ?? thumb.name,
      }
    })
  return { time: clockTime(new Date(latest.at)), prints }
}
