import { dayHeading, dayOf, type Photo } from '@hinami/domain'
import type { NotifVM, WelcomeVM } from '../screens/onboarding/types'
import type {
  AccountVM,
  ContactVM,
  DeleteAccountVM,
  LicensesVM,
  NewsEntryVM,
  NewsVM,
  NoticeVM,
  NotificationsVM,
  NotifyKind,
  SettingsListVM,
  SettingsVM,
} from '../screens/settings/types'
import { friends, mockNow, notices } from './data'
import { photo, photos } from './photos'
import { achievementStamps, lateNote, placeTitle, thumbOf } from './selectors'
import type { MockState } from './store'

/**
 * The mock of 設定, お知らせ and はじめて開いたとき: what the user chose (settings.md, data.md
 * "運営が使うとき"), as a small state of its own next to MockState, plus pure selectors.
 */

/** A place learned as 家. Only the area is kept on screen (where home is stays private). */
export interface RememberedHome {
  readonly id: string
  readonly area: string
  /** When it was first learned (ISO date). */
  readonly since: string
  /** Meals kept there as 家. */
  readonly meals: number
  /** Seed of the quiet map drawn for it. */
  readonly seed: number
}

/** Something left out of 好み: one record, or a period. */
export type TasteExclusion =
  | { readonly type: 'item'; readonly id: string; readonly itemId: string }
  | {
      readonly type: 'period'
      readonly id: string
      readonly from: string
      readonly to: string
    }

/**
 * The id of the exclusion that leaves one item out of 好み (好みに入れない), so it can be undone.
 * @param itemId - The item.
 * @returns The exclusion's id.
 */
export function tasteExclusionId(itemId: string): string {
  return `nt-item-${itemId}`
}

/** Something kept out of 思い出: a meal, a period, or a shop. */
export type MemoryExclusion =
  | { readonly type: 'meal'; readonly id: string; readonly mealId: string }
  | {
      readonly type: 'period'
      readonly id: string
      readonly from: string
      readonly to: string
    }
  | {
      readonly type: 'shop'
      readonly id: string
      readonly name: string
      readonly area: string
    }

/** A blocked person. */
export interface BlockedPerson {
  readonly id: string
  readonly name: string
  /** When they were blocked (ISO date). */
  readonly at: string
}

/** Where the account signs in. */
/** PHASE 1 signs in with Google only (onboarding.md); Sign in with Apple comes before the App Store. */
export type SignInProvider = 'google'

/** What the user chose in settings and in the tutorial. */
export interface SettingsState {
  /** The OS permission for notifications. notAsked: chose あとで in the tutorial. */
  readonly permission: 'notAsked' | 'granted' | 'denied'
  readonly notify: Readonly<Record<NotifyKind, boolean>>
  /** Consent to notices that include promotions (off unless agreed). */
  readonly promo: boolean
  readonly keepPhotos: boolean
  /** Send photos to the AI (agreed on ようこそ with the terms; can be stopped). */
  readonly sendToAI: boolean
  /** Use corrections and photos to improve recognition (the privacy policy; can be stopped). */
  readonly improve: boolean
  readonly homes: readonly RememberedHome[]
  readonly notInTaste: readonly TasteExclusion[]
  readonly notInMemories: readonly MemoryExclusion[]
  readonly blocked: readonly BlockedPerson[]
  /** Notices opened in this session (on top of the ones the data marks as read). */
  readonly readNotices: readonly string[]
  /** The name friends see. Decided when the friends feature is first used; undefined before. */
  readonly name?: string
  readonly shareDefault: 'self' | 'friends'
  /** The signed-in account. Undefined after signing out or deleting the account. */
  readonly account?: {
    readonly provider: SignInProvider
    readonly email: string
  }
}

/** Every kind of notification on. */
const allOn: Readonly<Record<NotifyKind, boolean>> = {
  news: true,
  friendAdded: true,
  reactions: true,
  friendMeals: true,
}

/** Settings of the mock user: a few weeks in, with friends and family. */
export const initialSettings: SettingsState = {
  permission: 'granted',
  notify: { ...allOn, friendMeals: false },
  promo: false,
  keepPhotos: true,
  sendToAI: true,
  improve: true,
  homes: [
    {
      id: 'home-nishiogi',
      area: '西荻北のあたり',
      since: '2026-09-02',
      meals: 12,
      seed: 3,
    },
    {
      id: 'home-aobadai',
      area: '青葉台のあたり',
      since: '2026-10-18',
      meals: 2,
      seed: 7,
    },
  ],
  notInTaste: [
    { type: 'period', id: 'nt-cold', from: '2026-08-04', to: '2026-08-17' },
    { type: 'item', id: 'nt-cup', itemId: 'm-1118-home-i1' },
  ],
  notInMemories: [
    { type: 'meal', id: 'nm-shirahama', mealId: 'm-1122-shirahama' },
    { type: 'period', id: 'nm-spring', from: '2025-03-01', to: '2025-03-31' },
    { type: 'shop', id: 'nm-vin', name: 'ビストロ ヴァン', area: '恵比寿' },
  ],
  blocked: [{ id: 'b-yuto', name: 'ゆうと', at: '2026-10-02' }],
  readNotices: [],
  name: 'みさき',
  shareDefault: 'self',
  account: { provider: 'google', email: 'misaki.hinata@gmail.com' },
}

/** Settings right after creating an account: nothing asked yet, nothing learned. */
export const freshSettings: SettingsState = {
  permission: 'notAsked',
  notify: allOn,
  promo: false,
  // On from the start (onboarding.md): the OS asks to add to Photos at the first 保存 or
  // ダウンロード, and turning it down turns this off.
  keepPhotos: true,
  // Agreed on ようこそ with the terms (the photo is sent from the first shot).
  sendToAI: true,
  improve: true,
  homes: [],
  notInTaste: [],
  notInMemories: [],
  blocked: [],
  readNotices: [],
  shareDefault: 'self',
  account: { provider: 'google', email: 'misaki.hinata@gmail.com' },
}

/** Changes to the settings. */
export type SettingsAction =
  | {
      readonly type: 'setNotify'
      readonly kind: NotifyKind
      readonly on: boolean
    }
  | {
      readonly type: 'setPermission'
      readonly permission: SettingsState['permission']
    }
  | { readonly type: 'setPromo'; readonly on: boolean }
  | { readonly type: 'setKeepPhotos'; readonly on: boolean }
  | { readonly type: 'setSendToAI'; readonly on: boolean }
  | { readonly type: 'setImprove'; readonly on: boolean }
  | { readonly type: 'removeHome'; readonly id: string }
  | { readonly type: 'restoreTaste'; readonly id: string }
  | { readonly type: 'excludeItem'; readonly itemId: string }
  | {
      readonly type: 'addTastePeriod'
      readonly from: string
      readonly to: string
    }
  | { readonly type: 'restoreMemory'; readonly id: string }
  | { readonly type: 'unblock'; readonly id: string }
  | { readonly type: 'readNotice'; readonly id: string }
  | { readonly type: 'setName'; readonly name: string }
  | {
      readonly type: 'setShareDefault'
      readonly value: SettingsState['shareDefault']
    }
  | { readonly type: 'signIn'; readonly provider: SignInProvider }
  | { readonly type: 'signOut' }
  | { readonly type: 'deleteAccount' }
  | { readonly type: 'reset' }

/**
 * Applies one change to the settings.
 * @param state - Current settings.
 * @param action - What changed.
 * @returns The next settings.
 */
export function settingsReducer(
  state: SettingsState,
  action: SettingsAction,
): SettingsState {
  switch (action.type) {
    case 'setNotify':
      return { ...state, notify: { ...state.notify, [action.kind]: action.on } }
    case 'setPermission':
      return { ...state, permission: action.permission }
    case 'setPromo':
      return { ...state, promo: action.on }
    case 'setKeepPhotos':
      return { ...state, keepPhotos: action.on }
    case 'setSendToAI':
      return { ...state, sendToAI: action.on }
    case 'setImprove':
      return { ...state, improve: action.on }
    case 'removeHome':
      return { ...state, homes: state.homes.filter((h) => h.id !== action.id) }
    case 'restoreTaste':
      return {
        ...state,
        notInTaste: state.notInTaste.filter((e) => e.id !== action.id),
      }
    case 'excludeItem': {
      const id = tasteExclusionId(action.itemId)
      if (state.notInTaste.some((e) => e.id === id)) return state
      return {
        ...state,
        notInTaste: [
          { type: 'item', id, itemId: action.itemId },
          ...state.notInTaste,
        ],
      }
    }
    case 'addTastePeriod':
      return {
        ...state,
        notInTaste: [
          {
            type: 'period',
            id: `nt-${action.from}-${action.to}`,
            from: action.from,
            to: action.to,
          },
          ...state.notInTaste.filter(
            (e) => e.id !== `nt-${action.from}-${action.to}`,
          ),
        ],
      }
    case 'restoreMemory':
      return {
        ...state,
        notInMemories: state.notInMemories.filter((e) => e.id !== action.id),
      }
    case 'unblock':
      return {
        ...state,
        blocked: state.blocked.filter((b) => b.id !== action.id),
      }
    case 'readNotice':
      return state.readNotices.includes(action.id)
        ? state
        : { ...state, readNotices: [...state.readNotices, action.id] }
    case 'setName':
      return { ...state, name: action.name }
    case 'setShareDefault':
      return { ...state, shareDefault: action.value }
    case 'signIn':
      return {
        ...state,
        account: {
          provider: action.provider,
          email: 'misaki.hinata@gmail.com',
        },
      }
    case 'signOut':
      return { ...state, account: undefined }
    case 'deleteAccount':
      return { ...freshSettings, account: undefined }
    case 'reset':
      return initialSettings
  }
}

/** The name of a sign-in provider, as its own brand writes it. */
export const providerName: Readonly<Record<SignInProvider, string>> = {
  google: 'Google',
}

/** Today in the mock. */
function today(mock: MockState) {
  return dayOf(new Date(mock.now))
}

/**
 * A date for lists: 今日, 昨日, 11月27日, or 2025年3月1日 in another year.
 * @param iso - ISO date (2026-11-27) or time.
 * @param mock - Mock state (for "now").
 * @returns Date text.
 */
export function listDate(iso: string, mock: MockState): string {
  const at = iso.length <= 10 ? `${iso}T12:00` : iso
  return dayHeading(dayOf(new Date(at)), today(mock))
}

/**
 * A period: 8月4日〜8月17日, with the year when it is not this year.
 * @param from - First day (ISO date).
 * @param to - Last day (ISO date).
 * @param mock - Mock state.
 * @returns Period text.
 */
export function periodText(from: string, to: string, mock: MockState): string {
  const a = dayOf(new Date(`${from}T12:00`))
  const b = dayOf(new Date(`${to}T12:00`))
  const now = today(mock)
  const head = `${a.y !== now.y ? `${a.y}年` : ''}${a.m}月${a.d}日`
  const tail = `${b.y !== a.y ? `${b.y}年` : ''}${b.m}月${b.d}日`
  return `${head}〜${tail}`
}

/**
 * Notices that are still unread.
 * @param settings - Settings (notices opened in this session).
 * @returns Unread notice ids.
 */
function unreadNotices(settings: SettingsState): string[] {
  return notices
    .filter((n) => !n.read && !settings.readNotices.includes(n.id))
    .map((n) => n.id)
}

/**
 * Titles and notes of the kinds of notifications (connect.md 「通知」). HINAMI's own notices come
 * first: they reach everyone, friends or not.
 */
export const notifyLines: readonly {
  readonly kind: NotifyKind
  readonly title: string
  readonly note: string
}[] = [
  {
    kind: 'news',
    title: 'HINAMI からのお知らせ',
    note: '新しい機能や、大切なお知らせをお届けします。',
  },
  {
    kind: 'friendAdded',
    title: '友だちになったとき',
    note: 'QR コードを読んでもらい、友だちになったときにお知らせします。',
  },
  {
    kind: 'reactions',
    title: 'スタンプやメッセージが届いたとき',
    note: '友だちから、食事への反応が届いたときにお知らせします。',
  },
  {
    kind: 'friendMeals',
    title: '友だちが食事を見せてくれたとき',
    note: '1回の食事につき、1回だけお知らせします。',
  },
]

/**
 * Builds 設定.
 * @param mock - Mock state.
 * @param settings - Settings.
 * @param version - App version (from the app config).
 * @returns The view model.
 */
export function selectSettings(
  _mock: MockState,
  settings: SettingsState,
  version: string,
): SettingsVM {
  const notifications =
    settings.permission === 'granted'
      ? Object.values(settings.notify).some(Boolean)
        ? '受け取る'
        : 'すべて止めています'
      : settings.permission === 'denied'
        ? 'オフ'
        : 'オフ'
  return {
    unreadNews: unreadNotices(settings).length,
    notifications,
    keepPhotos: settings.keepPhotos,
    homes: settings.homes.length,
    notInTaste: settings.notInTaste.length,
    notInMemories: settings.notInMemories.length,
    sendToAI: settings.sendToAI,
    improve: settings.improve,
    friends:
      settings.name !== undefined
        ? {
            name: settings.name,
            shareDefault:
              settings.shareDefault === 'self' ? '自分だけ' : '友だち',
            blocked: settings.blocked.length,
          }
        : undefined,
    account: settings.account
      ? providerName[settings.account.provider]
      : 'サインインしていません',
    version,
  }
}

/**
 * Builds お知らせ: HINAMI's notices and the achievements unlocked afterwards, newest first.
 * @param mock - Mock state.
 * @param settings - Settings.
 * @returns The view model.
 */
export function selectNews(mock: MockState, settings: SettingsState): NewsVM {
  const unread = new Set(unreadNotices(settings))
  const late = {
    at: '2026-11-25',
    entry: {
      type: 'lateAchievements' as const,
      id: 'late',
      date: listDate('2026-11-25', mock),
      title: 'しるしを2つ獲得しました',
      note: lateNote('added'),
      stamps: achievementStamps(mock)
        .filter((s) => s.date)
        .slice(0, 2),
    },
  }
  const rows: { at: string; entry: NewsEntryVM }[] = [
    ...notices.map((n) => ({
      at: n.at,
      entry: {
        type: 'notice' as const,
        id: n.id,
        date: listDate(n.at, mock),
        title: n.title,
        preview: n.body,
        unread: unread.has(n.id),
      },
    })),
    late,
  ]
  return {
    entries: rows.sort((a, b) => b.at.localeCompare(a.at)).map((r) => r.entry),
  }
}

/**
 * Builds one notice.
 * @param id - Notice id.
 * @returns The notice, if it exists.
 */
export function selectNotice(id: string): NoticeVM | undefined {
  const n = notices.find((x) => x.id === id)
  if (!n) return undefined
  const at = dayOf(new Date(`${n.at}T12:00`))
  const year = at.y !== dayOf(new Date(mockNow)).y ? `${at.y}年` : ''
  return {
    id: n.id,
    date: `${year}${at.m}月${at.d}日`,
    title: n.title,
    body: n.body,
  }
}

/**
 * Builds 通知.
 * @param settings - Settings.
 * @returns The view model.
 */
export function selectNotifications(settings: SettingsState): NotificationsVM {
  return {
    permission: settings.permission,
    kinds: notifyLines.map((l) => ({ ...l, on: settings.notify[l.kind] })),
  }
}

/**
 * Builds 覚えた家.
 * @param mock - Mock state.
 * @param settings - Settings.
 * @returns The list.
 */
export function selectHomes(
  mock: MockState,
  settings: SettingsState,
): SettingsListVM {
  return {
    title: '覚えた家',
    lead: '家で記録した場所を覚えて、次からは自動で「家」と入力します。違う場所を覚えていたら、消してください。',
    groups: [
      {
        entries: settings.homes.map((h) => {
          const since = listDate(h.since, mock)
          return {
            id: h.id,
            title: h.area,
            note: `${since}から · 家として${h.meals}回`,
            visual: { type: 'map', seed: h.seed },
            action: '消す',
            destructive: true,
            a11yLabel: `${h.area}、${since}から、家として${h.meals}回`,
          }
        }),
      },
    ],
    empty:
      'まだ覚えた家はありません。家で記録すると、その場所を覚えて、ここに並びます。',
    footnote:
      '消すと、その近くでは家にしなくなります。これまでの記録の「家」はそのまま残ります。場所は、ご自分にだけ見えています。',
  }
}

/**
 * Builds 好みに入れない.
 * @param mock - Mock state.
 * @param settings - Settings.
 * @returns The list.
 */
export function selectNotInTaste(
  mock: MockState,
  settings: SettingsState,
): SettingsListVM {
  const periods = settings.notInTaste.flatMap((e) =>
    e.type === 'period'
      ? [
          {
            id: e.id,
            title: periodText(e.from, e.to, mock),
            note: 'この期間の記録',
            visual: {
              type: 'period' as const,
              month: `${Number(e.from.slice(5, 7))}月`,
            },
            action: '戻す',
            a11yLabel: `${periodText(e.from, e.to, mock)}の記録`,
          },
        ]
      : [],
  )
  const records = settings.notInTaste.flatMap((e) => {
    if (e.type !== 'item') return []
    const item = mock.items.find((i) => i.id === e.itemId)
    const meal = mock.meals.find((m) => m.id === item?.mealId)
    if (!item || !meal) return []
    const thumb = thumbOf(item)
    const note = `${listDate(meal.at, mock)} · ${placeTitle(meal)}`
    return [
      {
        id: e.id,
        title: thumb.name ?? '',
        note,
        visual: { type: 'thumb' as const, thumb },
        action: '戻す',
        a11yLabel: `${thumb.name ?? ''}、${note}`,
      },
    ]
  })
  return {
    title: '好みに入れない',
    lead: 'ここにある記録は、順位や好みのことばの材料にしていません。記録そのものは、日々と検索に残っています。',
    groups: [
      ...(periods.length > 0 ? [{ title: '期間', entries: periods }] : []),
      ...(records.length > 0 ? [{ title: '記録', entries: records }] : []),
    ],
    empty:
      '好みに入れない記録は、まだありません。食事の詳細で、品の名前の右の … から外すと、ここに並びます。体調を崩した時期などは、期間ごと外せます。',
    add: '期間を足す',
    footnote:
      '一品ずつ外すときは、食事の詳細で、品の名前の右の … から選んでください。戻すと、また好みの材料になります。',
  }
}

/**
 * Builds 思い出に出さない.
 * @param mock - Mock state.
 * @param settings - Settings.
 * @returns The list.
 */
export function selectNotInMemories(
  mock: MockState,
  settings: SettingsState,
): SettingsListVM {
  const meals = settings.notInMemories.flatMap((e) => {
    if (e.type !== 'meal') return []
    const meal = mock.meals.find((m) => m.id === e.mealId)
    const first = mock.items.find((i) => i.id === meal?.itemIds[0])
    if (!meal || !first) return []
    const title = placeTitle(meal)
    const note = `${listDate(meal.at, mock)} · ${meal.itemIds.length}品`
    return [
      {
        id: e.id,
        title,
        note,
        visual: { type: 'thumb' as const, thumb: thumbOf(first) },
        action: '戻す',
        a11yLabel: `${title}、${note}`,
      },
    ]
  })
  const periods = settings.notInMemories.flatMap((e) =>
    e.type === 'period'
      ? [
          {
            id: e.id,
            title: periodText(e.from, e.to, mock),
            note: 'この期間の食事',
            visual: {
              type: 'period' as const,
              month: `${Number(e.from.slice(5, 7))}月`,
            },
            action: '戻す',
            a11yLabel: `${periodText(e.from, e.to, mock)}の食事`,
          },
        ]
      : [],
  )
  const shops = settings.notInMemories.flatMap((e) =>
    e.type === 'shop'
      ? [
          {
            id: e.id,
            title: e.name,
            note: `${e.area} · この店の食事`,
            visual: { type: 'shop' as const },
            action: '戻す',
            a11yLabel: `${e.name}、${e.area}`,
          },
        ]
      : [],
  )
  return {
    title: '思い出に出さない',
    lead: 'ここにあるものは、前にも、季節と年のアルバム、毎年の楽しみに出しません。日々や検索には残っています。',
    groups: [
      ...(meals.length > 0 ? [{ title: '食事', entries: meals }] : []),
      ...(periods.length > 0 ? [{ title: '期間', entries: periods }] : []),
      ...(shops.length > 0 ? [{ title: '店', entries: shops }] : []),
    ],
    empty:
      '思い出に出さないものは、まだありません。食事の画面の … から、食事・期間・店の単位で選ぶと、ここに並びます。',
    footnote: '戻すと、また思い出に出るようになります。',
  }
}

/**
 * Builds ブロックした人.
 * @param mock - Mock state.
 * @param settings - Settings.
 * @returns The list.
 */
export function selectBlocked(
  mock: MockState,
  settings: SettingsState,
): SettingsListVM {
  return {
    title: 'ブロックした人',
    lead: 'ブロックした人とは、QR コードでも友だちになれません。相手には知らせていません。',
    groups: [
      {
        entries: settings.blocked.map((b) => {
          const at = listDate(b.at, mock)
          return {
            id: b.id,
            title: b.name,
            note: `${at}にブロックしました`,
            visual: { type: 'person' },
            action: '解除',
            a11yLabel: `${b.name}、${at}にブロック`,
          }
        }),
      },
    ],
    empty:
      'ブロックした人はいません。友だちの一覧からブロックすると、ここに並びます。',
    footnote:
      '解除しても、友だちには戻りません。また友だちになるときは、QR コードを読んでもらってください。',
  }
}

/**
 * Builds アカウント.
 * @param settings - Settings.
 * @returns The view model, or undefined when signed out.
 */
export function selectAccount(settings: SettingsState): AccountVM | undefined {
  if (!settings.account) return undefined
  return {
    provider: settings.account.provider,
    email: settings.account.email,
  }
}

/**
 * Builds アカウントを削除: what goes, counted from the records, and what stays.
 * @param mock - Mock state.
 * @param settings - Settings.
 * @returns The view model.
 */
export function selectDeleteAccount(
  mock: MockState,
  settings: SettingsState,
): DeleteAccountVM {
  const photoCount =
    mock.items.filter((i) => i.photoId).length +
    mock.meals.reduce((n, m) => n + m.mealPhotoIds.length, 0)
  const feelings = mock.items.filter((i) => i.feeling).length
  const rankedKinds = Object.values(mock.rankings).filter((byFeeling) =>
    Object.values(byFeeling).some((t) => t && t.order.length > 0),
  ).length
  const stamps = mock.achievements.reduce(
    (n, a) => n + a.stages.filter((s) => s.unlockedAt).length,
    0,
  )
  const feelingLine = [
    feelings > 0 ? `${feelings}品の好み` : undefined,
    rankedKinds > 0 ? `${rankedKinds}つの種類の順位` : undefined,
  ]
    .filter(Boolean)
    .join('と、')
  const goes: { label: string; value: string }[] = [
    {
      label: '記録',
      value: `${mock.items.length}品、${mock.meals.length}回の食事`,
    },
    ...(photoCount > 0 ? [{ label: '写真', value: `${photoCount}枚` }] : []),
    ...(feelingLine ? [{ label: '好みと順位', value: feelingLine }] : []),
    ...(stamps > 0 ? [{ label: 'しるし', value: `${stamps}個` }] : []),
    ...(settings.name !== undefined
      ? [
          {
            label: '友だち',
            value: `${friends.length}人の友だちと、やりとりしたスタンプとメッセージ`,
          },
        ]
      : []),
  ]
  return {
    goes,
    stays: settings.keepPhotos
      ? [
          {
            label: '端末に保存した写真',
            note: 'カメラロールに保存した写真は、そのまま残ります。',
          },
        ]
      : [],
  }
}

/**
 * Builds ようこそ: a sample page from morning to night, and what HINAMI does in three lines.
 * @returns The view model.
 */
export function selectWelcome(): WelcomeVM {
  // Short names, so each fits under its print: a hint of what a record holds, not a copy of one.
  const prints = [
    {
      key: 'coffee3',
      time: '9:10',
      part: '朝',
      name: 'ブレンド',
      place: '喫茶 ゆげ',
    },
    {
      key: 'ramen',
      time: '12:40',
      part: '昼',
      name: '醤油らーめん',
      place: '麺屋 ひかり',
    },
    {
      key: 'wine',
      time: '19:30',
      part: '夜',
      name: 'ピノ・ノワール',
      place: 'ビストロ ヴァン',
    },
  ].flatMap((p) => {
    const photo = photos[p.key]
    return photo
      ? [
          {
            photo,
            time: p.time,
            name: p.name,
            place: p.place,
            a11yLabel: `${p.part} ${p.time}、${p.name}、${p.place}`,
          },
        ]
      : []
  })
  return {
    page: {
      heading: 'ある日のページ',
      note: '朝の一杯も、夜の一皿も、同じページに並びます。',
      prints,
    },
    lines: [
      '写真を撮って、口にしたものを一品ずつ記録できます。',
      '好みを付けると、自分の順位ができていきます。',
      '使うほど、好みを誰よりも知る一冊になります。',
    ],
  }
}

/**
 * Builds 通知のお願い. The sample is HINAMI's own notice, the one kind that reaches everyone
 * (friends or not), and the first in the list below it.
 * @param withPromo - Show the separate consent to notices with promotions.
 * @param promo - Its current answer.
 * @returns The view model.
 */
export function selectNotif(withPromo: boolean, promo: boolean): NotifVM {
  return {
    sample: {
      title: 'HINAMI からのお知らせ',
      body: notices[0]?.title ?? '新しい機能をお届けしました',
    },
    lines: notifyLines.map(({ kind, title, note }) => ({ kind, title, note })),
    promo: withPromo ? promo : undefined,
  }
}

/**
 * Builds ライセンス. A sample: the app makes the list from its dependencies when it is built
 * (how is decided in the technical phase), with each one's full text.
 * @returns The view model.
 */
export function selectLicenses(): LicensesVM {
  const mit = 'MIT License'
  return {
    software: [
      { name: 'Expo', license: mit },
      { name: 'Expo Router', license: mit },
      { name: 'React', license: mit },
      { name: 'React Native', license: mit },
      { name: 'React Native Screens', license: mit },
      { name: 'React Native SVG', license: mit },
    ],
    fonts: [
      {
        name: 'Cormorant Garamond',
        license: 'SIL Open Font License 1.1',
      },
    ],
  }
}

/**
 * Builds お問い合わせ.
 * @param settings - Settings (the account's email address).
 * @param version - App version (from the app config).
 * @returns The view model.
 */
export function selectContact(
  settings: SettingsState,
  version: string,
): ContactVM {
  return { replyTo: settings.account?.email ?? '', version, imageLimit: 3 }
}

/** Mock images the OS photo picker hands back, in turn, when 画像を添える is pressed. */
export const contactSampleImages: readonly Photo[] = [
  photo('cake'),
  photo('menu'),
  photo('ramen'),
]
