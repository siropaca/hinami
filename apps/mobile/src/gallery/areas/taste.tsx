import {
  selectItem,
  selectKindPage,
  selectMeal,
  selectTaste,
} from '../../mock/selectors'
import { ItemScreen } from '../../screens/ItemScreen'
import { KindPageScreen } from '../../screens/KindPageScreen'
import { MealScreen } from '../../screens/MealScreen'
import { TasteScreen } from '../../screens/TasteScreen'
import type { GalleryEntry } from '../types'

/** Gallery entries of 好み, the kind page, and the record details. */
export const entries: readonly GalleryEntry[] = [
  {
    id: 'taste',
    area: 'taste',
    title: '好み',
    note: '実績のカードと、種類ごとの頁。表紙は、いまの自分のいちばん。並びは好きが多い順',
    tab: 'taste',
    render: (s) => <TasteScreen vm={selectTaste(s)} />,
  },
  {
    id: 'kind-page',
    area: 'taste',
    title: '種類の頁 (コーヒー)',
    note: '表紙 · 細かい種類 · 気持ちがまだの品 · まえがき · 次に試す · 自分の順位 · この頁の印 · すべての記録',
    tab: 'taste',
    render: (s) => {
      const vm = selectKindPage(s, 'coffee')
      return <KindPageScreen vm={vm} showLater />
    },
  },
  {
    id: 'ranking',
    area: 'taste',
    title: '種類の頁 (ラーメン) · 自分の順位',
    note: '決まった順位は金、途中まで比べた品は薄い色で同率、まだ比べていない品は番号なし',
    tab: 'taste',
    render: (s) => {
      const vm = selectKindPage(s, 'ramen')
      return (
        <KindPageScreen
          vm={{
            ...vm,
            cover: undefined,
            pending: [],
            preface: undefined,
            next: [],
          }}
        />
      )
    },
  },
  {
    id: 'meal',
    area: 'taste',
    title: '食事の詳細',
    note: '1 行目に「いつ」、題名に店、その下に地域。品は撮ったままの比率で切らずに見せる',
    tab: 'days',
    render: (s) => {
      const vm = selectMeal(s, 'm-1128-kuraya')
      return vm ? <MealScreen vm={vm} /> : null
    },
  },
  {
    id: 'item',
    area: 'taste',
    title: '品の画面',
    note: '気持ち (付け直せる)、種類の頁での順位、前にも',
    tab: 'days',
    render: (s) => {
      const vm = selectItem(s, 'm-1128-hikari-i1')
      return vm ? <ItemScreen vm={vm} /> : null
    },
  },
]
