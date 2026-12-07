import type { FriendPrintVM } from '../screens/friends/types'
import type { KindPageVM, MealRowVM, ThumbVM } from '../screens/types'
import { photo } from './photos'

/*
 * The sample pages show before their first record: the page as it will be, drawn faint. It is
 * one person's records, so 日々 and 好み show the same life, and no kind leads (coffee in the
 * morning, a bowl at lunch, and 日本酒 among the books). Only photos: a slip would read as a
 * place still empty. Shop names are made up so they are not
 * taken for real shops. The sample is not data: nothing counts it.
 */

const prints = {
  toast: { itemId: 'sample-toast', photo: photo('homeBreakfast') },
  latte: { itemId: 'sample-latte', photo: photo('latte') },
  udon: { itemId: 'sample-udon', photo: photo('udon') },
  fruit: { itemId: 'sample-fruit', photo: photo('fruit') },
  onigiri: { itemId: 'sample-onigiri', photo: photo('onigiri') },
  sake: { itemId: 'sample-sake', photo: photo('sake') },
} as const satisfies Record<string, ThumbVM>

/**
 * A sample day on 日々 (lunch out, then the morning at home), newest first as the page reads.
 * Every item has a photo, and the meals hold different numbers of them, as real days do.
 */
export const sampleMeals: readonly MealRowVM[] = [
  {
    id: 'sample-lunch',
    title: '手打ちうどん 白波',
    placeType: 'shop',
    area: '門前仲町',
    time: '12:40',
    thumbs: [prints.udon, prints.onigiri],
    more: 0,
    hasMealPhoto: false,
    recent: false,
    names: ['かけうどん', 'おにぎり'],
  },
  {
    id: 'sample-morning',
    title: '家',
    placeType: 'home',
    time: '7:50',
    thumbs: [prints.toast, prints.latte, prints.fruit],
    more: 0,
    hasMealPhoto: false,
    recent: false,
    names: ['トースト', 'カフェラテ', '果物'],
  },
]

/** What VoiceOver reads for the sample day, after 見本. */
export const sampleDayLabel =
  '手打ちうどん 白波のかけうどんとおにぎり、家のトーストとカフェラテと果物'

/** Sample books on 好み: kinds the same person keeps, each with the cover they like best. */
export const sampleShelf: readonly {
  readonly kindId: string
  readonly name: string
  readonly cover: ThumbVM
  readonly bestName: string
}[] = [
  {
    kindId: 'sample-coffee',
    name: 'コーヒー',
    cover: prints.latte,
    bestName: 'カフェラテ',
  },
  {
    kindId: 'sample-udon',
    name: 'うどん',
    cover: prints.udon,
    bestName: 'かけうどん',
  },
  {
    kindId: 'sample-sake',
    name: '日本酒',
    cover: prints.sake,
    bestName: '純米吟醸',
  },
]

/** What VoiceOver reads for the sample shelf, after 見本. */
export const sampleShelfLabel = 'コーヒー、うどん、日本酒のページ'

/** The morning blend of the sample person, kept at home (only on the sample kind page). */
const blend: ThumbVM = { itemId: 'sample-blend', photo: photo('coffee') }

/**
 * The sample shelf's first book opened (コーヒー): the kind page as it will read, drawn faint on
 * the right page beside 好み before the first record (direction.md "広い画面"). Its best item is
 * the book's cover on the shelf (カフェラテ); the ranking holds the two coffees of the sample day.
 */
export const sampleKindPage: KindPageVM = {
  kindId: 'sample-coffee',
  name: 'コーヒー',
  count: 2,
  cover: {
    itemId: prints.latte.itemId,
    photo: prints.latte.photo,
    name: 'カフェラテ',
    place: '珈琲 ほとり',
    since: '11/22',
    label: 'いまのいちばん',
  },
  subKinds: [],
  pending: [],
  next: [],
  ranking: [
    {
      feeling: 'love',
      label: '大好き',
      entries: [
        {
          itemId: prints.latte.itemId,
          rank: { state: 'decided', value: 1 },
          name: 'カフェラテ',
          place: '珈琲 ほとり',
          date: '11/22',
          thumb: prints.latte,
        },
      ],
    },
    {
      feeling: 'like',
      label: '好き',
      entries: [
        {
          itemId: blend.itemId,
          rank: { state: 'decided', value: 1 },
          name: 'ブレンド',
          place: '家',
          date: '11/20',
          thumb: blend,
        },
      ],
    },
  ],
  stamps: [],
  records: [],
}

/** What VoiceOver reads for the sample kind page, after 見本. */
export const sampleKindPageLabel =
  'コーヒーのページ、いまのいちばんはカフェラテ'

/**
 * Prints of a friend's sample meal: each item's photo and the name the friend wrote under it.
 * @param key - The photo.
 * @param name - The name written under it.
 * @returns The print.
 */
function friendPrint(key: string, name: string): FriendPrintVM {
  const p = photo(key)
  return {
    key: `sample-${key}`,
    thumb: { itemId: `sample-${key}`, photo: p },
    photo: p,
    name,
  }
}

/**
 * A sample of what a friend shares, on 友だち before anything is shared: another person's day
 * than the sample on 日々 (lunch out, a slow morning), with different numbers of prints.
 */
export const sampleFriendMeals: readonly {
  readonly id: string
  /**
   * A made-up friend, two of them so the page reads as friends': never the user's real friend,
   * as a sample meal under a real person's name would put words in their mouth.
   */
  readonly name: string
  readonly time: string
  readonly prints: readonly FriendPrintVM[]
}[] = [
  {
    id: 'sample-friend-lunch',
    name: 'そら',
    time: '12:30',
    prints: [friendPrint('curry', 'カレー'), friendPrint('tea', '紅茶')],
  },
  {
    id: 'sample-friend-morning',
    name: 'なお',
    time: '8:10',
    prints: [
      friendPrint('donut', 'ドーナツ'),
      friendPrint('coffee', 'コーヒー'),
      friendPrint('bread', 'パン'),
    ],
  },
]

/** What VoiceOver reads for the friend's sample, after 見本. */
export const sampleFriendLabel =
  'そらのカレーと紅茶、なおのドーナツとコーヒーとパン'
