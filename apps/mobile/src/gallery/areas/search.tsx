import type { Item, Meal } from '@hinami/domain'
import { Strip } from '../../components/Strip'
import {
  type LabelRoutePhase,
  selectLabelSearch,
  selectSearchPage,
} from '../../mock/search'
import { selectStrip } from '../../mock/selectors'
import type { MockState } from '../../mock/store'
import { LabelSearchScreen } from '../../screens/search/LabelSearchScreen'
import type { SearchFieldMode } from '../../screens/search/SearchField'
import { SearchScreen } from '../../screens/search/SearchScreen'
import type { GalleryEntry } from '../types'

/**
 * Draws 検索 as iOS 26 shows it: with the keyboard up (the tab was just pressed), or with the
 * keyboard down, the tab bar folded into the field and いまの食事の帯 above it.
 * @param s - Mock state.
 * @param query - What is typed.
 * @param field - Keyboard up, or the field in the tab bar's place.
 * @param options - Recent words and keyboard candidates.
 * @returns The screen.
 */
function search(
  s: MockState,
  query: string,
  field: Extract<SearchFieldMode, 'keyboard' | 'tabBar'>,
  options: {
    readonly recent?: readonly string[]
    readonly candidates?: readonly string[]
  } = {},
) {
  return (
    <SearchScreen
      vm={selectSearchPage(s, query, options.recent)}
      query={query}
      field={field}
      candidates={options.candidates}
      strip={field === 'tabBar' ? <Strip vm={selectStrip(s)} /> : undefined}
    />
  )
}

/**
 * Draws ラベルで探す for a photo and a phase.
 * @param s - Mock state.
 * @param photoKey - Photo in the viewfinder.
 * @param phase - Route phase.
 * @param word - Word picked among those read.
 * @returns The screen.
 */
function label(
  s: MockState,
  photoKey: string,
  phase: LabelRoutePhase,
  word?: string,
) {
  return <LabelSearchScreen vm={selectLabelSearch(s, photoKey, phase, word)} />
}

/**
 * Adds a meal with very long names (a long shop, a long wine without a photo) to check how
 * names wrap in every list.
 * @param s - Mock state.
 * @returns State with the meal.
 */
function withLongNames(s: MockState): MockState {
  const meal: Meal = {
    id: 'm-1121-latable',
    at: '2026-11-21T19:30',
    place: {
      type: 'shop',
      shopId: 'latable',
      name: 'ワインと料理 ラ・ターブル・ドゥ・ブルゴーニュ 神楽坂店',
      area: '神楽坂',
    },
    itemIds: ['m-1121-latable-i1', 'm-1121-latable-i2'],
    mealPhotoIds: [],
    memo: '大学の友人と3人で。ブルゴーニュの白から赤へ',
  }
  const items: Item[] = [
    {
      id: 'm-1121-latable-i1',
      mealId: meal.id,
      kindId: 'wine',
      subKind: '赤',
      name: 'ブルゴーニュ ピノ・ノワール ヴィエイユ・ヴィーニュ 2019',
      feeling: 'love',
    },
    {
      id: 'm-1121-latable-i2',
      mealId: meal.id,
      kindId: 'french',
      name: '仔羊のロースト 季節の野菜と粒マスタードのソース',
      photoId: 'steak',
      feeling: 'like',
    },
  ]
  return { ...s, meals: [...s.meals, meal], items: [...s.items, ...items] }
}

/**
 * Names yesterday's sake after the label in its photo (尾瀬の雪どけ 純米大吟醸), so label search
 * finds it. The shared mock data names it 而今 though its photo shows this bottle.
 * @param s - Mock state.
 * @returns State with the renamed sake.
 */
function withLabelledSake(s: MockState): MockState {
  return {
    ...s,
    items: s.items.map((i) =>
      i.id === 'm-1128-kuraya-i1'
        ? { ...i, name: '尾瀬の雪どけ 純米大吟醸', subKind: '純米大吟醸' }
        : i,
    ),
  }
}

/**
 * Keeps only today's coffee: the index with a single record.
 * @param s - Mock state.
 * @returns State with one record.
 */
function oneRecord(s: MockState): MockState {
  const item = s.items.find((i) => i.id === 'm-1129-yuge-i1')
  const meal = s.meals.find((m) => m.id === 'm-1129-yuge')
  if (!item || !meal) return s
  return {
    ...s,
    items: [item],
    meals: [{ ...meal, itemIds: [item.id] }],
  }
}

/** Gallery entries of 検索 and ラベルで探す. */
export const entries: readonly GalleryEntry[] = [
  {
    id: 'search',
    area: 'search',
    title: '検索 (押した直後)',
    note: 'タブを押すと、すぐ欄にカーソルが入り、キーボードが上がる。打つ前は、最近探した言葉、よく残す種類、ラベルで探す',
    render: (s) => search(s, '', 'keyboard'),
  },
  {
    id: 'search-idle',
    area: 'search',
    title: '検索 (打つ前、キーボードを閉じた)',
    note: 'iOS 26 の形。タブバーは左の丸 (前のタブ) にたたまれ、検索欄になる。帯はその上に残る。欄の右の記号でラベルを撮って探す',
    render: (s) => search(s, '', 'tabBar'),
  },
  {
    id: 'search-results-typing',
    area: 'search',
    title: '検索の結果 (打っている途中「日本」)',
    note: '打つたびに、節ごとに結果が落ち着いて出る。種類の名前に合えば、そのページが先頭',
    render: (s) =>
      search(s, '日本', 'keyboard', { candidates: ['日本酒', '日本', '二本'] }),
  },
  {
    id: 'search-results',
    area: 'search',
    title: '検索の結果 (「日本酒」)',
    note: '「あの日本酒、なんだっけ」。タブ → 種類を押すか打つ、の2タップで名前が見える。合った所は太さを変えず、金の下線で示す。先頭のページで順位とすべての記録へ。右上の地図で、この記録だけを地図に',
    render: (s) => search(s, '日本酒', 'tabBar'),
  },
  {
    id: 'search-results-all',
    area: 'search',
    title: '検索の結果 (「ラーメン」 · 3つの節)',
    note: '種類のページ → 名前 (同じ名前は1行に回数) → 店と地域 (月の見出しとまとめ)。カタカナの「ラーメン」で、ひらがなの「らーめん 凪」にも合う',
    render: (s) => search(s, 'ラーメン', 'tabBar'),
  },
  {
    id: 'search-results-sub',
    area: 'search',
    title: '検索の結果 (細かい種類「深煎り」)',
    note: '細かい種類の名前なら、ページをその細かい種類に切り替えた形で先頭に出す (ページの名前の脇に、切り替えた種類)',
    render: (s) => search(s, '深煎り', 'tabBar'),
  },
  {
    id: 'search-results-shop',
    area: 'search',
    title: '検索の結果 (店にだけ合う「ひかり」)',
    note: '店と地域の節だけ。月ごとに見出しとまとめ (記録 · 外食 · 軒)。年が違う月は年を足す',
    render: (s) => search(s, 'ひかり', 'tabBar'),
  },
  {
    id: 'search-results-one',
    area: 'search',
    title: '検索の結果 (1件だけ「モンブラン」)',
    note: '合うのが1品だけのときは、ページのように大きく見せ、その種類で探し直せる',
    render: (s) => search(s, 'モンブラン', 'tabBar'),
  },
  {
    id: 'search-results-long',
    area: 'search',
    title: '検索の結果 (長い名前「ブルゴーニュ」)',
    note: '長い品名 (写真のない札も)、長い店名、メモに合う言葉。名前は2行まで折り返す',
    state: withLongNames,
    render: (s) => search(s, 'ブルゴーニュ', 'tabBar'),
  },
  {
    id: 'search-results-none',
    area: 'search',
    title: '検索の結果 (合う記録がない「ボルドー」)',
    note: 'そう伝えて、言葉を直す道 (言葉を消す、種類の名前、ラベル) を出す',
    render: (s) => search(s, 'ボルドー', 'tabBar'),
  },
  {
    id: 'search-first',
    area: 'search',
    title: '検索 (最初の記録の前)',
    note: '何で引けるようになるかを、索引の空いた行 (フォトコーナーと罫) で見せる。ラベルで探すは、記録がなくても入口を見せる',
    fresh: true,
    state: (s) => ({ ...s, meals: [], items: [] }),
    render: (s) => search(s, '', 'tabBar', { recent: [] }),
  },
  {
    id: 'search-few',
    area: 'search',
    title: '検索 (記録が1品だけ)',
    note: '最近探した言葉はまだない。種類の場所は、2品で並ぶことを、フォトコーナーの空いた場所で伝える',
    fresh: true,
    state: oneRecord,
    render: (s) => search(s, '', 'tabBar', { recent: [] }),
  },
  {
    id: 'label-search',
    area: 'search',
    title: 'ラベルで探す',
    note: '検索欄の右の記号から。いつも暗い。枠の四隅はアルバムのフォトコーナー。ラベルを見つけると、金の角で寄っていく。撮った写真は残さない',
    lightStatus: true,
    render: (s) => label(s, 'sakeBottle', 'locked'),
  },
  {
    id: 'label-search-reading',
    area: 'search',
    title: 'ラベルで探す (文字を読んでいる)',
    note: '往復する線は出さない。四隅のフォトコーナーが、ラベルを押さえるようにゆっくり締まる。読めたら、読めた言葉が1つずつ置かれる',
    lightStatus: true,
    variants: ['light', 'large'],
    render: (s) => label(s, 'sakeBottle', 'reading'),
  },
  {
    id: 'label-search-found',
    area: 'search',
    title: 'ラベルで探す (前にも残していた)',
    note: '撮ると窓が狭まり、読めた言葉が1つずつ置かれ、下に同じ名前の記録が出る。読めた文字を押して、探す言葉を替えられる。2タップで「前にも」が分かる',
    lightStatus: true,
    state: withLabelledSake,
    render: (s) => label(s, 'sakeBottle', 'result'),
  },
  {
    id: 'label-search-none',
    area: 'search',
    title: 'ラベルで探す (まだ記録がない)',
    note: '読めたが、同じ名前の記録はない。はじめての名前と、やわらかく伝える。写真から選んだときも同じ',
    lightStatus: true,
    render: (s) => label(s, 'wineLabel', 'result'),
  },
  {
    id: 'label-search-unreadable',
    area: 'search',
    title: 'ラベルで探す (読めなかった)',
    note: '筆で書いた器の文字。撮り直しの手がかり (正面から、明るいところで) と、縦書きや筆の文字は読めないことがあると正直に',
    lightStatus: true,
    render: (s) => label(s, 'sake', 'result'),
  },
]
