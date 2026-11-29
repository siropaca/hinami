import { Screen } from '../../components/Screen'
import { allTopCards, seasonalCards, selectDays } from '../../mock/selectors'
import { initialState } from '../../mock/store'
import { DaysEmpty, DaysScreen } from '../../screens/DaysScreen'
import type { TopCardVM } from '../../screens/types'
import type { GalleryEntry } from '../types'

const cardTitle: Readonly<Record<TopCardVM['type'], string>> = {
  feeling: 'カード: 気持ちの 1 問',
  notice: 'カード: 運営からのお知らせ',
  lateAchievements: 'カード: あとから解除した実績',
  best: 'カード: いちばんが替わりました',
  album: 'カード: 季節と年のアルバムができた',
  yearly: 'カード: 毎年の楽しみ',
  hint: 'カード: はじめてのヒント',
}

const cards: readonly TopCardVM[] = [
  ...allTopCards(initialState),
  ...seasonalCards(initialState),
]

/** Gallery entries of 日々. */
export const entries: readonly GalleryEntry[] = [
  {
    id: 'days',
    area: 'days',
    title: '日々 (日)',
    note: '開いた画面。今日から過去へ 1 本で続く。いちばん上のカードは一度に 1 枚',
    tab: 'days',
    render: (s) => <DaysScreen vm={selectDays(s)} />,
  },
  ...cards.map(
    (card): GalleryEntry => ({
      id: `card-${card.type}`,
      area: 'days',
      title: cardTitle[card.type],
      note: 'いちばん上のカード。順は 気持ち → お知らせ → さかのぼった実績 → いちばんが替わった → アルバム → 毎年の楽しみ',
      tab: 'days',
      variants: ['light', 'dark', 'large'],
      render: (s) => <DaysScreen vm={{ ...selectDays(s), card }} />,
    }),
  ),
  {
    id: 'days-empty',
    area: 'days',
    title: '日々 (0 件)',
    note: 'はじめて開いたとき。帯は「撮って残せます」と案内する',
    tab: 'days',
    state: (s) => ({ ...s, meals: [], items: [] }),
    render: () => (
      <Screen>
        <DaysEmpty />
      </Screen>
    ),
  },
]
