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
import { daysSpread, tasteSpread } from '../wide'

/** Stands in for navigation in the gallery, so the buttons are drawn. */
function noop(): void {}

/** Sparse states of the core screens: each must stand on its own with very little data. */
export const entries: readonly GalleryEntry[] = [
  {
    id: 'days-first',
    area: 'days',
    title: '日々 (はじめての 1 日)',
    note: '記録が1つでも、日の見出しと、終わりの囲み (ロゴ、はじまりの日) で、アルバムの最初のページとして成り立つ',
    tab: 'days',
    fresh: true,
    state: (s) => trimTo(s, ['m-1129-yuge'], { noAchievements: true }),
    wide: (s) => daysSpread(s),
    render: (s) => <DaysScreen vm={selectDays(s)} />,
  },
  {
    id: 'taste-empty',
    area: 'taste',
    title: '好み (0件)',
    note: '最初の記録の前。一覧の見出しと一文の下に、見本の種類を3つ、薄く置き、横へ紙に溶かす。見本には言葉を添えず、押しても開かない。最初の1品を記録すると消え、そのあとは戻らない',
    tab: 'taste',
    fresh: true,
    variants: ['light', 'dark', 'large'],
    state: (s) => trimTo(s, [], { noAchievements: true }),
    wide: (s) => tasteSpread(s),
    render: (s) => <TasteScreen vm={selectTaste(s)} />,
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
    wide: (s) => tasteSpread(s),
    render: (s) => <TasteScreen vm={selectTaste(s)} />,
  },
  {
    id: 'taste-two',
    area: 'taste',
    title: '好み (ページが2つ)',
    tab: 'taste',
    variants: ['light', 'dark'],
    state: (s) => trimTo(s, ['m-1129-yuge', 'm-1125-yuge', 'm-1123-mugi']),
    wide: (s) => tasteSpread(s),
    render: (s) => <TasteScreen vm={selectTaste(s)} />,
  },
  {
    id: 'kind-page-sparse',
    area: 'taste',
    title: '種類のページ (2品、好みはまだ)',
    note: '表紙は「最近の一品」。順位は罫の見本で場所を残し、どうすれば並ぶかを 1 文で伝える',
    tab: 'taste',
    state: (s) =>
      trimTo(s, ['m-1129-yuge', 'm-1125-yuge'], {
        noFeelings: true,
        noAchievements: true,
      }),
    wide: (s) =>
      tasteSpread(s, {
        kindId: 'coffee',
        page: <KindPageScreen vm={selectKindPage(s, 'coffee')} onMore={noop} />,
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
    wide: (s) => daysSpread(s, { mealId: 'm-1117-tamaki' }),
    render: (s) => {
      const vm = selectMeal(s, 'm-1117-tamaki')
      return vm ? <MealScreen vm={vm} /> : null
    },
  },
]
