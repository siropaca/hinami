import type {
  Achievement,
  Feeling,
  Friend,
  FriendMeal,
  Item,
  Kind,
  Meal,
  Place,
  TierRanking,
} from '@hinami/domain'
import { seasonItems, seasonMeals } from './days-records'

/**
 * Mock records for the web mock and the gallery. "Now" is 2026-11-29 (Sunday) 13:05.
 * Times are local ("2026-11-29T09:10"). Shops are fictional; drink names are real products.
 */
export const mockNow = '2026-11-29T13:05'

/** Kinds that appear in the mock (a small part of the real list). */
export const kinds: readonly Kind[] = [
  {
    id: 'coffee',
    seal: '珈',
    name: 'コーヒー',
    group: '飲み物',
    subKinds: ['浅煎り', '深煎り'],
  },
  {
    id: 'ramen',
    seal: '麺',
    name: 'ラーメン',
    group: '麺',
    subKinds: ['醤油', '塩', '味噌', 'つけ麺'],
  },
  {
    id: 'sake',
    seal: '酒',
    alcohol: true,
    name: '日本酒',
    group: '酒',
    subKinds: ['純米', '純米吟醸', '純米大吟醸'],
  },
  {
    seal: '葡',
    alcohol: true,
    id: 'wine',
    name: 'ワイン',
    group: '酒',
    subKinds: ['赤', '白', '泡'],
  },
  {
    id: 'whisky',
    seal: '琥',
    alcohol: true,
    name: 'ウイスキー',
    group: '酒',
    subKinds: ['シングルモルト', 'ブレンデッド'],
  },
  {
    seal: '杯',
    alcohol: true,
    id: 'cocktail',
    name: 'カクテル',
    group: '酒',
    subKinds: [],
  },
  {
    seal: '麦',
    alcohol: true,
    id: 'beer',
    name: 'ビール',
    group: '酒',
    subKinds: [],
  },
  { seal: '麭', id: 'bread', name: 'パン', group: 'パン・菓子', subKinds: [] },
  { seal: '菓', id: 'cake', name: 'ケーキ', group: 'パン・菓子', subKinds: [] },
  {
    seal: '和',
    id: 'wagashi',
    name: '和菓子',
    group: 'パン・菓子',
    subKinds: [],
  },
  {
    seal: '輪',
    id: 'donut',
    name: 'ドーナツ',
    group: 'パン・菓子',
    subKinds: [],
  },
  { seal: '鮨', id: 'sushi', name: '寿司', group: '魚', subKinds: [] },
  { seal: '刺', id: 'sashimi', name: '刺身', group: '魚', subKinds: [] },
  { seal: '魚', id: 'fish', name: '魚料理', group: '魚', subKinds: [] },
  { seal: '串', id: 'yakitori', name: '焼き鳥', group: '肉', subKinds: [] },
  { seal: '肉', id: 'meat', name: '肉料理', group: '肉', subKinds: [] },
  { seal: '卵', id: 'egg', name: '卵料理', group: '卵', subKinds: [] },
  { seal: '汁', id: 'soup', name: '汁物', group: '汁', subKinds: [] },
  { seal: '饂', id: 'udon', name: 'うどん', group: '麺', subKinds: [] },
  { seal: '洋', id: 'pasta', name: 'パスタ', group: '麺', subKinds: [] },
  { seal: '香', id: 'curry', name: 'カレー', group: 'ご飯', subKinds: [] },
  { seal: '丼', id: 'donburi', name: '丼', group: 'ご飯', subKinds: [] },
  { seal: '握', id: 'onigiri', name: 'おにぎり', group: 'ご飯', subKinds: [] },
  { seal: '弁', id: 'bento', name: '弁当', group: 'ご飯', subKinds: [] },
  { seal: '餃', id: 'gyoza', name: '餃子', group: '中華', subKinds: [] },
  { seal: '窯', id: 'pizza', name: 'ピザ', group: '粉もの', subKinds: [] },
  { seal: '仏', id: 'french', name: 'フレンチ', group: '洋食', subKinds: [] },
  {
    id: 'tea',
    seal: '茶',
    name: 'お茶',
    group: '飲み物',
    subKinds: ['抹茶', '煎茶', '紅茶'],
  },
  {
    seal: '即',
    id: 'instant',
    name: 'インスタント麺',
    group: '麺',
    subKinds: [],
  },
  {
    seal: '焼',
    id: 'pancake',
    name: 'パンケーキ',
    group: 'パン・菓子',
    subKinds: [],
  },
]

const shop = (shopId: string, name: string, area: string): Place => ({
  type: 'shop',
  shopId,
  name,
  area,
})
const home: Place = { type: 'home' }

type ItemSpec = {
  kind: string
  name?: string
  photo?: string
  feeling?: Feeling
  sub?: string
  memo?: string
}
type MealSpec = {
  id: string
  at: string
  place: Place
  items: ItemSpec[]
  mealPhotos?: string[]
  memo?: string
}

const specs: MealSpec[] = [
  // 2026-11-29 (today)
  {
    id: 'm-1129-yuge',
    at: '2026-11-29T09:10',
    place: shop('yuge', '喫茶 ゆげ', '西荻窪'),
    items: [
      { kind: 'coffee', name: 'ブレンド', photo: 'coffee3', sub: '深煎り' },
      { kind: 'bread', name: 'カンパーニュ', photo: 'bread' },
    ],
  },
  // 11/28
  {
    id: 'm-1128-kuraya',
    at: '2026-11-28T19:30',
    place: shop('kuraya', '酒処 蔵や', '神楽坂'),
    items: [
      {
        kind: 'sake',
        name: '而今 純米吟醸',
        photo: 'sakeBottle',
        feeling: 'love',
        sub: '純米吟醸',
      },
      {
        kind: 'sake',
        name: '十四代 本丸',
        photo: 'sake',
        feeling: 'like',
        sub: '純米吟醸',
      },
      { kind: 'sashimi', name: '寒ぶり', photo: 'izakaya', feeling: 'love' },
      { kind: 'egg', name: 'だし巻き', feeling: 'like' },
    ],
    mealPhotos: ['menu'],
  },
  {
    id: 'm-1128-luciel',
    at: '2026-11-28T15:40',
    place: shop('luciel', 'パティスリー ルシエル', '吉祥寺'),
    items: [
      {
        kind: 'cake',
        name: '苺のショートケーキ',
        photo: 'cake',
        feeling: 'like',
      },
    ],
  },
  {
    id: 'm-1128-hikari',
    at: '2026-11-28T12:20',
    place: shop('hikari', '麺屋 ひかり', '荻窪'),
    items: [
      { kind: 'ramen', name: '特製醤油らーめん', photo: 'ramen', sub: '醤油' },
    ],
  },
  // 11/27
  {
    id: 'm-1127-vin',
    at: '2026-11-27T20:10',
    place: shop('vin', 'ビストロ ヴァン', '恵比寿'),
    items: [
      {
        kind: 'wine',
        name: 'シャブリ',
        photo: 'wine',
        feeling: 'like',
        sub: '白',
      },
      {
        kind: 'french',
        name: '鴨のコンフィ',
        photo: 'french',
        feeling: 'love',
      },
      {
        kind: 'wine',
        name: 'ブルゴーニュ ピノ・ノワール',
        photo: 'wine2',
        feeling: 'love',
        sub: '赤',
      },
    ],
    memo: '妹の誕生日の前祝い',
  },
  {
    id: 'm-1127-gyudon',
    at: '2026-11-27T12:30',
    place: { type: 'area', area: '新宿' },
    items: [
      { kind: 'donburi', name: '牛丼', photo: 'gyudon', feeling: 'okay' },
    ],
  },
  {
    id: 'm-1127-home',
    at: '2026-11-27T08:05',
    place: home,
    items: [
      { kind: 'fish', name: '焼き鮭', photo: 'homeBreakfast', feeling: 'like' },
      { kind: 'soup', name: '味噌汁' },
    ],
  },
  // 11/26
  {
    id: 'm-1126-home',
    at: '2026-11-26T19:00',
    place: home,
    items: [
      {
        kind: 'meat',
        name: '豚の生姜焼き',
        photo: 'homeDinner',
        feeling: 'like',
      },
    ],
  },
  {
    id: 'm-1126-onigiri',
    at: '2026-11-26T12:40',
    place: { type: 'notShop', area: '渋谷' },
    items: [
      {
        kind: 'onigiri',
        name: '鮭おにぎり',
        photo: 'onigiri',
        feeling: 'okay',
      },
    ],
  },
  {
    id: 'm-1126-roast',
    at: '2026-11-26T07:50',
    place: shop('roast11', 'ROAST 11', '渋谷'),
    items: [{ kind: 'coffee', name: 'ラテ', photo: 'latte', feeling: 'like' }],
  },
  // 11/25
  {
    id: 'm-1125-tsuki',
    at: '2026-11-25T22:40',
    place: shop('tsuki', 'バー 月', '銀座'),
    items: [
      {
        kind: 'whisky',
        name: '白州 12年',
        photo: 'whisky',
        feeling: 'love',
        sub: 'シングルモルト',
      },
      {
        kind: 'cocktail',
        name: 'ギムレット',
        photo: 'cocktail2',
        feeling: 'like',
      },
    ],
  },
  {
    id: 'm-1125-mugi',
    at: '2026-11-25T13:00',
    place: shop('udonmugi', '讃岐うどん 麦', '荻窪'),
    items: [
      { kind: 'udon', name: 'かけうどん', photo: 'udon', feeling: 'like' },
    ],
  },
  {
    id: 'm-1125-yuge',
    at: '2026-11-25T09:30',
    place: shop('yuge', '喫茶 ゆげ', '西荻窪'),
    items: [{ kind: 'coffee', name: 'ブレンド', sub: '深煎り' }],
  },
  // 11/24
  {
    id: 'm-1124-home',
    at: '2026-11-24T18:30',
    place: home,
    items: [{ kind: 'meat', name: '唐揚げ', photo: 'deli', feeling: 'okay' }],
  },
  {
    id: 'm-1124-aoba',
    at: '2026-11-24T12:15',
    place: shop('aoba', '中華そば 青葉', '中野'),
    items: [
      {
        kind: 'ramen',
        name: '中華そば',
        photo: 'ramen2',
        feeling: 'love',
        sub: '醤油',
      },
    ],
  },
  // 11/23
  {
    id: 'm-1123-torikichi',
    at: '2026-11-23T19:30',
    place: shop('torikichi', '焼鳥 とりきち', '吉祥寺'),
    items: [
      { kind: 'yakitori', name: 'ねぎま', photo: 'yakitori', feeling: 'like' },
      { kind: 'beer', name: '生ビール', photo: 'beer', feeling: 'okay' },
      { kind: 'yakitori', name: 'つくね', feeling: 'love' },
    ],
  },
  {
    id: 'm-1123-home',
    at: '2026-11-23T15:00',
    place: home,
    items: [
      {
        kind: 'donut',
        name: 'オールドファッション',
        photo: 'donut',
        feeling: 'like',
      },
    ],
  },
  {
    id: 'm-1123-mugi',
    at: '2026-11-23T10:00',
    place: shop('mugi', 'ベーカリー むぎ', '西荻窪'),
    items: [
      { kind: 'bread', name: 'クロワッサン', photo: 'bread2', feeling: 'love' },
    ],
  },
  // 11/22 (Kyoto)
  {
    id: 'm-1122-hanaya',
    at: '2026-11-22T15:30',
    place: shop('hanaya', '和菓子 花や', '京都 東山'),
    items: [
      {
        kind: 'wagashi',
        name: '栗きんとん',
        photo: 'wagashi',
        feeling: 'love',
      },
      {
        kind: 'tea',
        name: '抹茶',
        photo: 'tea',
        feeling: 'like',
        sub: '抹茶',
      },
    ],
  },
  {
    id: 'm-1122-shirahama',
    at: '2026-11-22T12:00',
    place: shop('shirahama', '鮨 しらはま', '京都 祇園'),
    items: [
      { kind: 'sushi', name: 'おまかせ', photo: 'sushi', feeling: 'love' },
    ],
  },
  // 11/21
  {
    id: 'm-1121-home',
    at: '2026-11-21T20:00',
    place: home,
    items: [
      { kind: 'pizza', name: 'マルゲリータ', photo: 'pizza', feeling: 'okay' },
    ],
  },
  {
    id: 'm-1121-nagi',
    at: '2026-11-21T12:00',
    place: shop('nagi', 'らーめん 凪', '新宿'),
    items: [
      {
        kind: 'ramen',
        name: '塩らーめん',
        photo: 'ramen3',
        feeling: 'like',
        sub: '塩',
      },
    ],
  },
  // 11/20
  {
    id: 'm-1120-horai',
    at: '2026-11-20T12:30',
    place: shop('horai', '餃子 宝来', '阿佐ヶ谷'),
    items: [
      { kind: 'gyoza', name: '焼き餃子', photo: 'gyoza', feeling: 'like' },
      { kind: 'ramen', name: '中華', photo: 'ramen5', sub: '醤油' },
    ],
  },
  // 11/19
  {
    id: 'm-1119-sawa',
    at: '2026-11-19T19:00',
    place: shop('sawa', '麺処 さわ', '高円寺'),
    items: [
      {
        kind: 'ramen',
        name: '味噌らーめん',
        photo: 'ramen',
        feeling: 'okay',
        sub: '味噌',
      },
    ],
  },
  {
    id: 'm-1119-yuge',
    at: '2026-11-19T09:00',
    place: shop('yuge', '喫茶 ゆげ', '西荻窪'),
    items: [
      {
        kind: 'coffee',
        name: 'マンデリン',
        photo: 'coffee',
        feeling: 'love',
        sub: '深煎り',
      },
    ],
  },
  // 11/18
  {
    id: 'm-1118-home',
    at: '2026-11-18T21:00',
    place: home,
    items: [
      {
        kind: 'instant',
        name: 'カップ麺',
        photo: 'cupNoodle',
        feeling: 'okay',
      },
    ],
  },
  {
    id: 'm-1118-shiba',
    at: '2026-11-18T13:00',
    place: shop('shiba', 'カレーの店 シバ', '三鷹'),
    items: [
      { kind: 'curry', name: 'キーマカレー', photo: 'curry', feeling: 'love' },
    ],
  },
  // 11/17
  {
    id: 'm-1117-home',
    at: '2026-11-17T19:30',
    place: home,
    items: [
      { kind: 'pasta', name: 'ボロネーゼ', photo: 'pasta', feeling: 'like' },
    ],
  },
  {
    id: 'm-1117-tamaki',
    at: '2026-11-17T12:00',
    place: shop('tamaki', 'つけ麺 環', '池袋'),
    items: [
      { kind: 'ramen', name: 'つけ麺', feeling: 'notForMe', sub: 'つけ麺' },
    ],
  },
  // 11/16
  {
    id: 'm-1116-bento',
    at: '2026-11-16T12:30',
    place: { type: 'notShop', area: '品川' },
    items: [
      { kind: 'bento', name: '幕の内弁当', photo: 'bento', feeling: 'okay' },
    ],
  },
  {
    id: 'm-1116-home',
    at: '2026-11-16T08:00',
    place: home,
    items: [
      {
        kind: 'pancake',
        name: 'パンケーキ',
        feeling: 'like',
      },
    ],
  },
  // 11/15
  {
    id: 'm-1115-home',
    at: '2026-11-15T18:00',
    place: home,
    items: [{ kind: 'ramen', name: '担々麺', feeling: 'like' }],
  },
  {
    id: 'm-1115-roast',
    at: '2026-11-15T10:30',
    place: shop('roast11', 'ROAST 11', '渋谷'),
    items: [
      {
        kind: 'coffee',
        name: 'エチオピア',
        photo: 'paperCup',
        feeling: 'like',
        sub: '浅煎り',
      },
    ],
  },
  // October
  {
    id: 'm-1030-home',
    at: '2026-10-30T08:30',
    place: home,
    items: [
      {
        kind: 'coffee',
        name: 'マンデリン',
        feeling: 'love',
        sub: '深煎り',
        memo: '豆は ゆげ で買った',
      },
    ],
  },
  {
    id: 'm-1020-hikari',
    at: '2026-10-20T12:40',
    place: shop('hikari', '麺屋 ひかり', '荻窪'),
    items: [
      {
        kind: 'ramen',
        name: '特製醤油らーめん',
        photo: 'ramen',
        feeling: 'like',
        sub: '醤油',
      },
    ],
  },
  {
    id: 'm-1012-yuge',
    at: '2026-10-12T10:00',
    place: shop('yuge', '喫茶 ゆげ', '西荻窪'),
    items: [
      {
        kind: 'coffee',
        name: 'ブレンド',
        photo: 'coffee2',
        feeling: 'love',
        sub: '深煎り',
      },
    ],
  },
  // A year ago
  {
    id: 'm-251130-hikari',
    at: '2025-11-30T12:10',
    place: shop('hikari', '麺屋 ひかり', '荻窪'),
    items: [
      {
        kind: 'ramen',
        name: '特製醤油らーめん',
        photo: 'ramen',
        feeling: 'love',
        sub: '醤油',
      },
    ],
  },
]

/** Builds meals and items from the compact specs. */
function build(): { meals: Meal[]; items: Item[] } {
  const meals: Meal[] = []
  const items: Item[] = []
  for (const m of specs) {
    const ids = m.items.map((_, i) => `${m.id}-i${i + 1}`)
    meals.push({
      id: m.id,
      at: m.at,
      place: m.place,
      itemIds: ids,
      mealPhotoIds: m.mealPhotos ?? [],
      memo: m.memo,
    })
    m.items.forEach((it, i) => {
      items.push({
        id: ids[i] ?? '',
        mealId: m.id,
        kindId: it.kind,
        subKind: it.sub,
        name: it.name,
        photoId: it.photo,
        memo: it.memo,
        feeling: it.feeling,
      })
    })
  }
  return { meals, items }
}

const built = build()

/** All meals, in no particular order. */
export const meals: readonly Meal[] = [...built.meals, ...seasonMeals]
/** All items. */
export const items: readonly Item[] = [...built.items, ...seasonItems]

/** Ranking state per kind and feeling (only tiers that have been compared). */
export const rankings: Readonly<
  Record<string, Partial<Record<Feeling, TierRanking>>>
> = {
  ramen: {
    love: { order: ['m-1124-aoba-i1', 'm-251130-hikari-i1'], pending: [] },
    like: {
      order: ['m-1121-nagi-i1', 'm-1020-hikari-i1'],
      pending: [{ itemId: 'm-1115-home-i1', lo: 1, hi: 2 }],
    },
  },
  coffee: {
    love: { order: ['m-1119-yuge-i1', 'm-1012-yuge-i1'], pending: [] },
    like: { order: ['m-1115-roast-i1'], pending: [] },
  },
  sake: { love: { order: ['m-1128-kuraya-i1'], pending: [] } },
  wine: { love: { order: ['m-1127-vin-i3'], pending: [] } },
}

const stages = (
  name: string,
  dates: Record<number, string>,
  list: ReadonlyArray<readonly [number, string]>,
  unit = '回',
) =>
  list.map(([n, title]) => ({
    n,
    title: title.replace('〇〇', name),
    bottom: `${n}${unit}`,
    unlockedAt: dates[n],
  }))

/** Stages of alcohol kinds: distinct names (銘柄), never times. Names are the current draft. */
const breadthStages: ReadonlyArray<readonly [number, string]> = [
  [2, '〇〇、もうひとつの顔'],
  [3, '〇〇の小道に入る'],
  [5, '〇〇の地図ができてきた'],
  [10, '〇〇の目利き見習い'],
  [25, '〇〇の名を諳んじる'],
  [50, '〇〇の生き字引'],
  [100, '〇〇の百科事典'],
]

const kindStages: ReadonlyArray<readonly [number, string]> = [
  [2, '〇〇、ふたたび'],
  [3, '〇〇、またしても'],
  [5, '〇〇に呼ばれている'],
  [10, '〇〇に一家言'],
  [25, '〇〇を語らせると長い'],
  [50, '〇〇で年表が書ける'],
  [100, '体の半分は〇〇'],
]

/** Achievements with their stages (names are the current draft in docs/ux/achievements.md). */
export const achievements: readonly Achievement[] = [
  {
    id: 'kind-coffee',
    group: 'eat',
    shape: 'circle',
    subject: 'コーヒー',
    kindId: 'coffee',
    condition: 'コーヒーを{n}回記録しました',
    count: 7,
    progressAt: '2026-11-29T09:10',
    stages: stages(
      'コーヒー',
      { 2: '2026-10-30', 3: '2026-11-15', 5: '2026-11-25' },
      kindStages,
    ),
  },
  {
    id: 'kind-ramen',
    group: 'eat',
    shape: 'circle',
    subject: 'ラーメン',
    kindId: 'ramen',
    condition: 'ラーメンを{n}回記録しました',
    count: 9,
    progressAt: '2026-11-28T12:20',
    stages: stages(
      'ラーメン',
      { 2: '2026-10-20', 3: '2026-11-15', 5: '2026-11-19' },
      kindStages,
    ),
  },
  {
    id: 'kind-bread',
    group: 'eat',
    shape: 'circle',
    subject: 'パン',
    kindId: 'bread',
    condition: 'パンを{n}回記録しました',
    count: 2,
    progressAt: '2026-11-29T09:10',
    stages: stages('パン', { 2: '2026-11-29' }, kindStages),
  },
  {
    id: 'kind-yakitori',
    group: 'eat',
    shape: 'circle',
    subject: '焼き鳥',
    kindId: 'yakitori',
    condition: '焼き鳥を{n}回記録しました',
    count: 1,
    progressAt: '2026-11-23T19:30',
    stages: stages('焼き鳥', {}, kindStages),
  },
  {
    id: 'kind-sake',
    group: 'eat',
    shape: 'circle',
    subject: '日本酒',
    kindId: 'sake',
    breadth: true,
    condition: '日本酒を{n}銘柄記録しました',
    count: 2,
    progressAt: '2026-11-28T19:30',
    stages: stages('日本酒', { 2: '2026-11-28' }, breadthStages, '銘柄'),
  },
  {
    id: 'kind-wine',
    group: 'eat',
    shape: 'circle',
    subject: 'ワイン',
    kindId: 'wine',
    breadth: true,
    condition: 'ワインを{n}銘柄記録しました',
    count: 2,
    progressAt: '2026-11-27T19:30',
    stages: stages('ワイン', { 2: '2026-11-27' }, breadthStages, '銘柄'),
  },
  {
    id: 'kinds-count',
    group: 'eat',
    shape: 'circle',
    subject: '種類',
    condition: '{n}種類を記録しました',
    count: 27,
    progressAt: '2026-11-28T19:30',
    stages: [
      {
        n: 5,
        title: '好き嫌いはないほうです',
        bottom: '5種類',
        unlockedAt: '2026-11-16',
      },
      {
        n: 10,
        title: '胃袋より好奇心',
        bottom: '10種類',
        unlockedAt: '2026-11-20',
      },
      {
        n: 20,
        title: '歩く献立表',
        bottom: '20種類',
        unlockedAt: '2026-11-26',
      },
      { n: 50, title: '森羅万象いただきます', bottom: '50種類' },
    ],
  },
  {
    id: 'same-shop',
    group: 'roam',
    shape: 'square',
    subject: '同じ店',
    shopName: '喫茶 ゆげ',
    condition: '「{shop}」で{n}回記録しました',
    count: 4,
    progressAt: '2026-11-29T09:10',
    stages: [
      {
        n: 2,
        title: '二度あることは',
        bottom: '2回',
        unlockedAt: '2026-11-19',
      },
      { n: 3, title: '三度ある', bottom: '3回', unlockedAt: '2026-11-25' },
      { n: 5, title: 'いつもの、で通じる', bottom: '5回' },
      { n: 10, title: '指定席がある', bottom: '10回' },
      { n: 25, title: 'まかないが出そう', bottom: '25回' },
      { n: 50, title: '店の景色の一部', bottom: '50回' },
      { n: 100, title: '住民票を移す日も近い', bottom: '100回' },
    ],
  },
  {
    id: 'shops-count',
    group: 'roam',
    shape: 'square',
    subject: '店',
    condition: '{n}軒で記録しました',
    count: 17,
    progressAt: '2026-11-28T19:30',
    stages: [
      {
        n: 5,
        title: 'のれんをくぐる癖',
        bottom: '5軒',
        unlockedAt: '2026-11-19',
      },
      {
        n: 10,
        title: '行きつけ候補が多すぎる',
        bottom: '10軒',
        unlockedAt: '2026-11-23',
      },
      { n: 20, title: '店を聞かれる人', bottom: '20軒' },
      { n: 50, title: '店選びを任される人', bottom: '50軒' },
      { n: 100, title: '百聞は一軒にしかず', bottom: '100軒' },
    ],
  },
  {
    id: 'pref-kyoto',
    group: 'roam',
    shape: 'oval',
    subject: '京都府',
    condition: '京都府ではじめて記録しました',
    count: 1,
    progressAt: '2026-11-22T12:00',
    stages: [
      {
        n: 1,
        title: '京都府、いただきました',
        bottom: 'はじめて',
        unlockedAt: '2026-11-22',
      },
    ],
  },
  {
    id: 'prefs-count',
    group: 'roam',
    shape: 'oval',
    subject: '都道府県',
    condition: '{n}都道府県で記録しました',
    count: 2,
    progressAt: '2026-11-22T12:00',
    stages: [
      {
        n: 2,
        title: 'ちょっとそこまで',
        bottom: '2つ',
        unlockedAt: '2026-11-22',
      },
      { n: 5, title: '名物に旨いものあり', bottom: '5つ' },
      { n: 10, title: '日本を少し味見した', bottom: '10' },
      { n: 20, title: '胃袋に地図がある', bottom: '20' },
      { n: 47, title: '日本、ごちそうさまでした', bottom: '47' },
    ],
  },
  {
    id: 'home-first',
    group: 'roam',
    shape: 'oval',
    subject: '家ごはん',
    condition: '家ではじめて記録しました',
    count: 1,
    progressAt: '2026-10-30T08:30',
    stages: [
      {
        n: 1,
        title: '本日の店: わが家',
        bottom: 'はじめて',
        unlockedAt: '2026-10-30',
      },
    ],
  },
  {
    id: 'secret-morning',
    group: 'secret',
    shape: 'oval',
    subject: '朝',
    secret: true,
    condition: '朝5時から10時の食べ物を記録しました',
    count: 1,
    progressAt: '2026-11-16T08:00',
    stages: [
      {
        n: 1,
        title: '一日の計は朝にあり',
        bottom: '朝の一皿',
        unlockedAt: '2026-11-16',
      },
    ],
  },
  {
    id: 'secret-midnight',
    group: 'secret',
    shape: 'oval',
    subject: '夜更け',
    secret: true,
    condition: '0時を過ぎてから食べ物を記録しました',
    count: 0,
    stages: [{ n: 1, title: '月だけが見ていた', bottom: 'シメ' }],
  },
  {
    id: 'secret-soba',
    group: 'secret',
    shape: 'circle',
    subject: 'そば',
    secret: true,
    kindId: 'soba',
    condition: '大晦日にそばを記録しました',
    count: 0,
    stages: [{ n: 1, title: '細く長く', bottom: '大晦日' }],
  },
]

/** Friends (family and acquaintances, as in PHASE 1). */
export const friends: readonly Friend[] = [
  { id: 'f-chinatsu', name: '千夏', initial: '千' },
  { id: 'f-mother', name: '母', initial: '母' },
  { id: 'f-kenji', name: 'けんじ', initial: 'け' },
  { id: 'f-ryoko', name: '涼子', initial: '涼' },
]

/** Friends' shared meals. */
export const friendMeals: readonly FriendMeal[] = [
  {
    id: 'fm-1',
    friendId: 'f-chinatsu',
    at: '2026-11-29T11:40',
    placeName: 'カフェ ことり',
    area: '吉祥寺',
    photoIds: ['cake', 'latte'],
    itemNames: ['リコッタパンケーキ', 'カフェラテ'],
    reactions: 0,
    seen: false,
  },
  {
    id: 'fm-2',
    friendId: 'f-kenji',
    at: '2026-11-28T20:30',
    placeName: 'ステーキハウス 炎',
    area: '六本木',
    photoIds: ['steak'],
    itemNames: ['リブロース'],
    reactions: 2,
    seen: false,
  },
  {
    id: 'fm-3',
    friendId: 'f-mother',
    at: '2026-11-28T18:10',
    placeName: '家',
    area: '',
    photoIds: ['homeDinner'],
    itemNames: ['ぶり大根'],
    reactions: 1,
    seen: true,
  },
  {
    id: 'fm-4',
    friendId: 'f-ryoko',
    at: '2026-11-27T21:00',
    placeName: 'ワインバー オルカ',
    area: '神楽坂',
    photoIds: ['wine', 'cocktail'],
    itemNames: ['オレンジワイン', 'ネグローニ'],
    reactions: 3,
    seen: true,
  },
]

/** A notice from HINAMI (shown once as a card on 日々, then kept in settings). */
/** The person keeping this album (the mock's user). */
export const profile = { name: 'あおい' } as const

export const notices = [
  {
    id: 'n-1',
    at: '2026-11-27',
    title: '写真のない品が見やすくなりました',
    body: '写真のない品は、写真の代わりに、名前を明朝で組んで並ぶようになりました。手で残した一品も、写真と同じ重さで並びます。',
    read: false,
  },
  {
    id: 'n-2',
    at: '2026-11-20',
    title: 'HINAMI をお使いいただき、ありがとうございます',
    body: '気づいたことがあれば、設定の「ご意見を送る」から教えてください。',
    read: true,
  },
] as const
