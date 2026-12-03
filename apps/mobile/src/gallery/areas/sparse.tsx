import {
  selectDays,
  selectKindPage,
  selectMeal,
  selectTaste,
} from '../../mock/selectors'
import { DaysScreen } from '../../screens/DaysScreen'
import { KindPageScreen } from '../../screens/KindPageScreen'
import { MealScreen } from '../../screens/MealScreen'
import { TasteScreen } from '../../screens/TasteScreen'
import { trimTo } from '../sparse'
import type { GalleryEntry } from '../types'

/** Sparse states of the core screens: each must stand on its own with very little data. */
export const entries: readonly GalleryEntry[] = [
  {
    id: 'days-first',
    area: 'days',
    title: '日々 (はじめての 1 日)',
    note: '記録が1つでも、日の見出しと、終わりの囲み (ロゴ、はじまりの日、記した人) で、アルバムの最初のページとして成り立つ',
    tab: 'days',
    fresh: true,
    state: (s) => trimTo(s, ['m-1129-yuge'], { noAchievements: true }),
    render: (s) => <DaysScreen vm={selectDays(s)} />,
  },
  {
    id: 'taste-one',
    area: 'taste',
    title: '好み (ページが1つ)',
    note: 'ページが1つなら大きな表紙を1枚、2つなら半分ずつ。しるしのカードは、まだ獲得していないしるしの輪郭で待つ',
    tab: 'taste',
    fresh: true,
    state: (s) =>
      trimTo(s, ['m-1129-yuge', 'm-1125-yuge'], { noAchievements: true }),
    render: (s) => <TasteScreen vm={selectTaste(s)} />,
  },
  {
    id: 'taste-two',
    area: 'taste',
    title: '好み (ページが2つ)',
    tab: 'taste',
    variants: ['light', 'dark'],
    state: (s) => trimTo(s, ['m-1129-yuge', 'm-1125-yuge', 'm-1123-mugi']),
    render: (s) => <TasteScreen vm={selectTaste(s)} />,
  },
  {
    id: 'kind-page-sparse',
    area: 'taste',
    title: '種類のページ (2品、気持ちはまだ)',
    note: '表紙は「最近の一品」。順位は罫の見本で場所を残し、どうすれば並ぶかを 1 文で伝える',
    tab: 'taste',
    state: (s) =>
      trimTo(s, ['m-1129-yuge', 'm-1125-yuge'], {
        noFeelings: true,
        noAchievements: true,
      }),
    render: (s) => <KindPageScreen vm={selectKindPage(s, 'coffee')} />,
  },
  {
    id: 'meal-sparse',
    area: 'taste',
    title: '食事の詳細 (写真のない1品、長い名前)',
    note: '写真がなくても、札が紙面いっぱいに立つ。長い名前は、札の組版の決まりで語の途中で切らずに折り返す',
    tab: 'days',
    state: (s) => {
      const t = trimTo(s, ['m-1117-tamaki'], { noFeelings: true })
      return {
        ...t,
        items: t.items.map((i) => ({
          ...i,
          name: '特製濃厚煮干し醤油らーめん 味玉のせ',
        })),
      }
    },
    render: (s) => {
      const vm = selectMeal(s, 'm-1117-tamaki')
      return vm ? <MealScreen vm={vm} /> : null
    },
  },
]
