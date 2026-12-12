import type { Feeling, Item, Meal, Place } from '@hinami/domain'

/**
 * Extra mock records for 日々 (カレンダー, 地図) and the seasonal albums: a summer (June to August)
 * long enough for its album, and September and October so the autumn album covers the whole
 * season. Pure data with no imports from the mock store, so `data.ts` can append these to its
 * own records later (then `withSeasonRecords` in `days.ts` adds nothing twice).
 */

type ItemSpec = {
  readonly kind: string
  readonly name?: string
  readonly photo?: string
  readonly feeling?: Feeling
  readonly sub?: string
  readonly memo?: string
}

type MealSpec = {
  readonly id: string
  readonly at: string
  readonly place: Place
  readonly items: readonly ItemSpec[]
}

/**
 * A shop place.
 * @param shopId - Shop id.
 * @param name - Shop name.
 * @param area - Area name.
 * @returns The place.
 */
function shop(shopId: string, name: string, area: string): Place {
  return { type: 'shop', shopId, name, area }
}

const home: Place = { type: 'home' }

const specs: readonly MealSpec[] = [
  // Summer 2026
  {
    id: 'm-0614-roast',
    at: '2026-06-14T10:20',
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
  {
    id: 'm-0621-udon',
    at: '2026-06-21T12:30',
    place: shop('udonmugi', '讃岐うどん 麦', '荻窪'),
    items: [
      { kind: 'udon', name: 'ざるうどん', photo: 'udon', feeling: 'like' },
    ],
  },
  {
    id: 'm-0704-yuge',
    at: '2026-07-04T09:00',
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
  {
    id: 'm-0712-torikichi',
    at: '2026-07-12T19:00',
    place: shop('torikichi', '焼鳥 とりきち', '吉祥寺'),
    items: [
      { kind: 'beer', name: '生ビール', photo: 'beer', feeling: 'like' },
      { kind: 'yakitori', name: 'ねぎま', photo: 'yakitori', feeling: 'love' },
    ],
  },
  {
    id: 'm-0719-home',
    at: '2026-07-19T15:00',
    place: home,
    items: [
      { kind: 'cake', name: '桃のタルト', photo: 'fruit', feeling: 'love' },
    ],
  },
  {
    id: 'm-0726-shiba',
    at: '2026-07-26T12:00',
    place: shop('shiba', 'カレーの店 シバ', '三鷹'),
    items: [
      {
        kind: 'curry',
        name: '夏野菜カレー',
        photo: 'curry2',
        feeling: 'like',
      },
    ],
  },
  {
    id: 'm-0802-mugi',
    at: '2026-08-02T13:00',
    place: shop('mugi', 'ベーカリー むぎ', '西荻窪'),
    items: [
      {
        kind: 'bread',
        name: 'クロワッサン',
        photo: 'bread2',
        feeling: 'like',
      },
    ],
  },
  {
    id: 'm-0808-roast',
    at: '2026-08-08T10:00',
    place: shop('roast11', 'ROAST 11', '渋谷'),
    items: [
      {
        kind: 'coffee',
        name: 'コロンビア',
        photo: 'latte',
        feeling: 'like',
        sub: '浅煎り',
      },
    ],
  },
  {
    id: 'm-0809-home',
    at: '2026-08-09T19:30',
    place: home,
    items: [
      { kind: 'ramen', name: '冷やし中華', photo: 'laksa', feeling: 'like' },
    ],
  },
  {
    id: 'm-0815-nagisa',
    at: '2026-08-15T12:10',
    place: shop('nagisa', '海辺の食堂 なぎさ', '鎌倉'),
    items: [{ kind: 'donburi', name: '生しらす丼', feeling: 'love' }],
  },
  {
    id: 'm-0822-tsuki',
    at: '2026-08-22T21:00',
    place: shop('tsuki', 'バー 月', '銀座'),
    items: [
      {
        kind: 'cocktail',
        name: 'ジントニック',
        photo: 'cocktail',
        feeling: 'like',
      },
    ],
  },
  {
    id: 'm-0829-home',
    at: '2026-08-29T08:00',
    place: home,
    items: [
      {
        kind: 'egg',
        name: '目玉焼き',
        photo: 'homeBreakfast',
        feeling: 'okay',
      },
    ],
  },
  // September and October 2026
  {
    id: 'm-0905-aoba',
    at: '2026-09-05T12:00',
    place: shop('aoba', '中華そば 青葉', '中野'),
    items: [
      {
        kind: 'ramen',
        name: '中華そば',
        photo: 'ramen2',
        feeling: 'like',
        sub: '醤油',
      },
    ],
  },
  {
    id: 'm-0906-yuge',
    at: '2026-09-06T09:20',
    place: shop('yuge', '喫茶 ゆげ', '西荻窪'),
    items: [
      {
        kind: 'coffee',
        name: 'ブレンド',
        photo: 'coffee3',
        feeling: 'like',
        sub: '深煎り',
      },
    ],
  },
  {
    id: 'm-0912-maison',
    at: '2026-09-12T19:40',
    place: shop(
      'maison',
      'ワインと小皿料理 ラ・メゾン・ド・ヴィーニュ 西荻窪店',
      '西荻窪',
    ),
    items: [
      {
        kind: 'wine',
        name: 'ブルゴーニュ ピノ・ノワール ヴィエイユ・ヴィーニュ 2019',
        feeling: 'love',
        sub: '赤',
      },
      {
        kind: 'meat',
        name: '自家製パテ・ド・カンパーニュ',
        photo: 'deli',
        feeling: 'like',
      },
    ],
  },
  {
    id: 'm-0919-home',
    at: '2026-09-19T18:30',
    place: home,
    items: [
      {
        kind: 'fish',
        name: '秋刀魚の塩焼き',
        photo: 'homeDinner',
        feeling: 'love',
      },
    ],
  },
  {
    id: 'm-0921-nagi',
    at: '2026-09-21T12:30',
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
  {
    id: 'm-0927-luciel',
    at: '2026-09-27T14:00',
    place: shop('luciel', 'パティスリー ルシエル', '吉祥寺'),
    items: [
      {
        kind: 'cake',
        name: 'いちじくのタルト',
        photo: 'cake',
        feeling: 'love',
      },
    ],
  },
  {
    id: 'm-1003-roast',
    at: '2026-10-03T10:00',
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
  {
    id: 'm-1010-horai',
    at: '2026-10-10T12:00',
    place: shop('horai', '餃子 宝来', '阿佐ヶ谷'),
    items: [
      { kind: 'gyoza', name: '焼き餃子', photo: 'gyoza', feeling: 'like' },
    ],
  },
  {
    id: 'm-1013-itto',
    at: '2026-10-13T19:10',
    place: shop('itto', '自家製麺 煮干しそば 一灯 阿佐ヶ谷本店', '阿佐ヶ谷'),
    items: [
      {
        kind: 'ramen',
        name: '特製濃厚煮干し醤油らーめん 味玉のせ',
        photo: 'ramen5',
        feeling: 'like',
        sub: '醤油',
      },
    ],
  },
  {
    id: 'm-1017-home',
    at: '2026-10-17T19:00',
    place: home,
    items: [
      {
        kind: 'pasta',
        name: 'きのこのパスタ',
        photo: 'pasta',
        feeling: 'like',
      },
    ],
  },
  {
    id: 'm-1025-mugi',
    at: '2026-10-25T11:00',
    place: shop('mugi', 'ベーカリー むぎ', '西荻窪'),
    items: [
      { kind: 'bread', name: 'カレーパン', photo: 'bread', feeling: 'like' },
    ],
  },
  {
    id: 'm-1031-home',
    at: '2026-10-31T19:30',
    place: home,
    items: [{ kind: 'soup', name: 'かぼちゃのスープ', feeling: 'like' }],
  },
]

/**
 * Builds meals and items from the compact specs (same id scheme as data.ts).
 * @returns Meals and items.
 */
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
      mealPhotoIds: [],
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

/** Extra meals of summer and early autumn 2026. */
export const seasonMeals: readonly Meal[] = built.meals
/** Items of the extra meals. */
export const seasonItems: readonly Item[] = built.items
