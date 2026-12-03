import type { MealRowVM, ThumbVM } from '../screens/types'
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
