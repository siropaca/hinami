import { View } from 'react-native'
import { SheetFrame } from '../../components/Sheet'
import {
  albumCard,
  selectAlbum,
  selectCalendar,
  selectDayList,
  selectMap,
  selectPinSheet,
  withSeasonRecords,
  yearlyCard,
} from '../../mock/days'
import { allTopCards, seasonalCards, selectDays } from '../../mock/selectors'
import { initialState, type MockState } from '../../mock/store'
import { DaysScreen } from '../../screens/DaysScreen'
import { AlbumScreen } from '../../screens/days/AlbumScreen'
import { CalendarScreen } from '../../screens/days/CalendarScreen'
import { DayJumpScreen } from '../../screens/days/DayJumpScreen'
import { MapScreen } from '../../screens/days/MapScreen'
import { PinSheet } from '../../screens/days/PinSheet'
import type { AlbumVM } from '../../screens/days/types'
import type { TopCardVM } from '../../screens/types'
import type { GalleryEntry } from '../types'

const cardTitle: Readonly<Record<TopCardVM['type'], string>> = {
  feeling: 'カード: 気持ちの1問',
  notice: 'カード: 運営からのお知らせ',
  lateAchievements: 'カード: あとから押された実績の印',
  best: 'カード: ランキングが替わりました',
  album: 'カード: 季節と年のアルバムができた',
  yearly: 'カード: 毎年の楽しみ',
  hint: 'カード: はじめてのヒント',
}

const cards: readonly TopCardVM[] = [
  ...allTopCards(initialState),
  ...seasonalCards(initialState),
]

/* ------------------------------------------------ 暦 · 地図 · アルバム (days views) */

/**
 * Adds the summer and early-autumn records (rich states).
 * @param s - Mock state.
 * @returns State with the season records.
 */
function rich(s: MockState): MockState {
  return withSeasonRecords(s)
}

/**
 * The same records seen on 2 December, after the autumn album has been bound.
 * @param s - Mock state.
 * @returns State on 2026-12-02.
 */
function december(s: MockState): MockState {
  return withSeasonRecords({ ...s, now: '2026-12-02T12:30' })
}

/**
 * Keeps only some meals (sparse states).
 * @param ids - Meal ids to keep.
 * @returns A state function.
 */
function keep(ids: readonly string[]): (s: MockState) => MockState {
  return (s) => ({
    ...s,
    meals: s.meals.filter((m) => ids.includes(m.id)),
    items: s.items.filter((i) => ids.includes(i.mealId)),
  })
}

/**
 * Index of a page in an album, by its id.
 * @param vm - Album.
 * @param id - Page id.
 * @returns Index (0 when missing).
 */
function pageOf(vm: AlbumVM | undefined, id: string): number {
  return Math.max(0, vm?.pages.findIndex((p) => p.id === id) ?? 0)
}

/**
 * Draws an album at one of its pages.
 * @param s - Mock state (with the season records).
 * @param id - Album id.
 * @param page - Page id.
 * @returns The album screen.
 */
function albumAt(s: MockState, id: string, page: string) {
  const vm = selectAlbum(s, id)
  return vm ? (
    <AlbumScreen
      key={page}
      vm={vm}
      initialPage={pageOf(vm, page)}
      onClose={() => undefined}
    />
  ) : null
}

/**
 * The pin sheet of a place, open over the map with its pin chosen.
 * @param s - Mock state (with the season records).
 * @param key - Place key.
 * @param center - Where the map is.
 * @param detent - Sheet height.
 * @returns The map with the sheet.
 */
function sheetOver(
  s: MockState,
  key: string,
  center: { lat: number; lng: number },
  detent: number,
) {
  const vm = selectPinSheet(s, [key])
  return (
    <View style={{ flex: 1 }}>
      <MapScreen
        vm={selectMap(s)}
        camera={{ center, kmWide: 2.4 }}
        selectedKey={key}
      />
      {vm ? (
        <View
          style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
        >
          <SheetFrame detent={detent}>
            <PinSheet vm={vm} />
          </SheetFrame>
        </View>
      ) : null}
    </View>
  )
}

const autumnPages: ReadonlyArray<readonly [string, string, string]> = [
  [
    'new',
    '新しい出会い',
    'はじめて残した種類を、種類の段ごとに1つ。どの種類にも寄せない',
  ],
  [
    'returned',
    '久しぶりの再会',
    '5か月以上あけて、同じ名前をまた残したもの。1つなら大きく、撮ったままの比率で',
  ],
  ['still', 'ずっと好き', '前の季節から、好きと残し続けているもの'],
  [
    'loved',
    '大好きと残した品',
    'ほかの頁に出ていない大好きを、残した順に。写真のない品は札で並ぶ',
  ],
  ['places', '行った土地', '記録を残した都道府県。旅先を先に'],
  [
    'note',
    '好みの移り変わり',
    '余白の書き込みの形。出どころは「記録から」と書く',
  ],
  [
    'colophon',
    'あとがき',
    '最後の頁は「あとがき」。綴じた期間と、外した頁を戻す所。ひとことは「あとがきを書く」。頁番号はこの頁には付けない',
  ],
]

/** Gallery entries of 暦, 地図, the pin sheet and the albums (appended to 日々). */
const viewEntries: readonly GalleryEntry[] = [
  {
    id: 'calendar',
    area: 'days',
    title: '暦 (今月)',
    note: '月ごとに、その日の一枚。件数も月の集計も出さない。記録のない日は枠を描かず、日付だけを薄い墨で。今日は細い金の輪。年も Cormorant。左右にめくって月を移る',
    tab: 'days',
    state: rich,
    render: (s) => <CalendarScreen vm={selectCalendar(s)} />,
  },
  {
    id: 'calendar-past',
    area: 'days',
    title: '暦 (9月 · 夏のアルバムの入口)',
    note: '季節の変わり目の月の頭に、終わった季節のアルバムを置く。綴じた本そのものの形。墨の布は明暗で替えず、金の題簽には書名だけ。文は題簽の外に',
    tab: 'days',
    state: rich,
    render: (s) => <CalendarScreen vm={selectCalendar(s)} monthId="2026-09" />,
  },
  {
    id: 'calendar-december',
    area: 'days',
    title: '暦 (12月 · 秋のアルバムができたあと)',
    note: '12月2日に開いたとき。まだ記録のない月の頭に、綴じたばかりの秋のアルバム',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    state: december,
    render: (s) => <CalendarScreen vm={selectCalendar(s)} />,
  },
  {
    id: 'calendar-sparse',
    area: 'days',
    fresh: true,
    title: '暦 (記録が 2 日だけの月)',
    note: '空いた日は日付だけ。はじめの日より前は空けておく。並んでいく様子を一文で添える',
    tab: 'days',
    state: keep(['m-1129-yuge', 'm-1128-hikari']),
    render: (s) => <CalendarScreen vm={selectCalendar(s)} />,
  },
  {
    id: 'calendar-list',
    area: 'days',
    title: '暦 (いちばん大きい文字: 日ごとの一覧)',
    note: 'いちばん大きい文字では、格子をやめて記録のある日を並べる。月の数字は上限で止まる',
    tab: 'days',
    variants: ['xlarge'],
    state: rich,
    render: (s) => <CalendarScreen vm={selectCalendar(s)} />,
  },
  {
    id: 'calendar-empty',
    area: 'days',
    fresh: true,
    title: '暦 (0件)',
    note: '日付だけの月。今日は細い金の輪。帯のカメラのボタンへ案内する',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    state: (s) => ({ ...s, meals: [], items: [] }),
    render: (s) => <CalendarScreen vm={selectCalendar(s)} />,
  },
  {
    id: 'day',
    area: 'days',
    title: 'その日の記録 (暦で 11月22日 を押したとき)',
    note: '日の見方に切り替わり、その日の見出しへ移る。見出しの横に金の線が出て、静かに消える',
    tab: 'days',
    state: rich,
    render: (s) => (
      <DayJumpScreen vm={selectDayList(s)} focusDayId="2026-11-22" />
    ),
  },
  {
    id: 'map',
    area: 'days',
    title: '地図 (開いたとき)',
    note: '現在地のまわりで開く。ピンは最新の一枚を台紙に貼り、回数は台紙の下の余白に Cormorant の墨で書く (塗りの札にしない)。近いピンはまとまり、押すと近づく',
    tab: 'days',
    state: rich,
    render: (s) => <MapScreen vm={selectMap(s)} />,
  },
  {
    id: 'map-street',
    area: 'days',
    title: '地図 (近づけたとき)',
    note: 'まとまっていたピンが分かれる。家は家の記号で、自分の地図にだけ出る',
    tab: 'days',
    variants: ['light', 'dark'],
    state: rich,
    render: (s) => (
      <MapScreen
        vm={selectMap(s)}
        camera={{ center: { lat: 35.7045, lng: 139.5975 }, kmWide: 2.4 }}
      />
    ),
  },
  {
    id: 'map-all',
    area: 'days',
    title: '地図 (すべてのピン)',
    note: '縮めると土地ごとにまとまる。紙の地図の色で、新幹線だけを残す',
    tab: 'days',
    variants: ['light', 'dark'],
    state: rich,
    render: (s) => {
      const vm = selectMap(s)
      return <MapScreen vm={vm} camera={vm.allCamera} />
    },
  },
  {
    id: 'map-sparse',
    area: 'days',
    fresh: true,
    title: '地図 (ピンが1つ)',
    note: 'ピンが少ないうちは、これから増えていくことを一文で添える',
    tab: 'days',
    variants: ['light', 'dark'],
    state: keep(['m-1129-yuge']),
    render: (s) => <MapScreen vm={selectMap(s)} />,
  },
  {
    id: 'map-empty',
    area: 'days',
    fresh: true,
    title: '地図 (0件)',
    note: '現在地だけの地図。家の記録が自分の地図にだけ出ることも、先に伝える',
    tab: 'days',
    variants: ['light'],
    state: (s) => ({ ...s, meals: [], items: [] }),
    render: (s) => <MapScreen vm={selectMap(s)} />,
  },
  {
    id: 'pin-sheet',
    area: 'days',
    title: 'その場所の食事 (喫茶 ゆげ)',
    note: 'ピンを押すと開くシート。題が場所なので、行は日付から始める。押したピンは金の枠になる',
    state: rich,
    render: (s) =>
      sheetOver(s, 'shop-yuge', { lat: 35.7015, lng: 139.5985 }, 0.56),
  },
  {
    id: 'pin-sheet-long',
    area: 'days',
    title: 'その場所の食事 (長い店名、写真のない品)',
    note: '長い店名は題で折り返す。写真のない長い名前の品は札に収める',
    variants: ['light', 'dark', 'large'],
    state: rich,
    render: (s) =>
      sheetOver(s, 'shop-maison', { lat: 35.699, lng: 139.5966 }, 0.62),
  },
  {
    id: 'pin-sheet-home',
    area: 'days',
    title: 'その場所の食事 (家)',
    note: '家は自分にだけ見えることを、鍵の記号と一文で添える',
    variants: ['light', 'dark'],
    state: rich,
    render: (s) => sheetOver(s, 'home', { lat: 35.706, lng: 139.5928 }, 0.62),
  },
  {
    id: 'album',
    area: 'days',
    title: '2026 秋のアルバム (表紙)',
    note: '墨の布の表紙は明暗で替えない。四つ目綴じ、金の題簽 (書名の「2026」「秋」だけ)、その下に布へ書いた名前と月、表紙の一枚、自分の言葉。めくると綴じ目を軸に開き、下の頁の綴じ目の側に影が育ち、めくる頁は立つほど少し暗くなる',
    state: rich,
    render: (s) => albumAt(s, '2026-autumn', 'cover'),
  },
  ...autumnPages.map(
    ([page, title, note]): GalleryEntry => ({
      id: `album-${page}`,
      area: 'days',
      title: `2026 秋のアルバム · ${title}`,
      note,
      variants: ['light', 'dark', 'large'],
      state: rich,
      render: (s) => albumAt(s, '2026-autumn', page),
    }),
  ),
  {
    id: 'album-summer',
    area: 'days',
    title: '2026 夏のアルバム (短い季節)',
    note: '記録の少ない季節は頁も少なく綴じる。表紙のひとことは、まだ書いていない形',
    variants: ['light', 'dark'],
    state: rich,
    render: (s) => albumAt(s, '2026-summer', 'cover'),
  },
  {
    id: 'album-summer-new',
    area: 'days',
    title: '2026 夏のアルバム · 新しい出会い',
    note: '使い始めの季節は、ほとんどが「はじめて」になる',
    variants: ['light', 'dark'],
    state: rich,
    render: (s) => albumAt(s, '2026-summer', 'new'),
  },
  {
    id: 'album-card',
    area: 'days',
    title: 'カード: 秋のアルバムができました (12月)',
    note: '季節が終わって次に開いたときに1枚。件数は出さず、写真で見せる。押すと表紙から開く',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    state: december,
    render: (s) => {
      const card = albumCard(s, '2026-autumn')
      return <DaysScreen vm={{ ...selectDays(s), card }} />
    },
  },
  {
    id: 'yearly-card',
    area: 'days',
    title: 'カード: 毎年の楽しみ',
    note: '去年の同じ季節に好きと残した品。「○年前の今日」とは言わず、季節で語る',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    state: rich,
    render: (s) => {
      const card = yearlyCard(s)
      return <DaysScreen vm={{ ...selectDays(s), card }} />
    },
  },
]

/** Gallery entries of 日々. */
export const entries: readonly GalleryEntry[] = [
  {
    id: 'days',
    area: 'days',
    title: '日々 (日)',
    note: '開いた画面。今日から過去へ 1 本で続く。いちばん上のカードは一度に1枚',
    tab: 'days',
    render: (s) => <DaysScreen vm={selectDays(s)} />,
  },
  ...cards.map(
    (card): GalleryEntry => ({
      id: `card-${card.type}`,
      area: 'days',
      title: cardTitle[card.type],
      note: 'いちばん上のカード。順は 気持ち → お知らせ → さかのぼった実績 → ランキングが替わった → アルバム → 毎年の楽しみ',
      tab: 'days',
      variants: ['light', 'dark', 'large'],
      render: (s) => <DaysScreen vm={{ ...selectDays(s), card }} />,
    }),
  ),
  {
    id: 'days-empty',
    area: 'days',
    title: '日々 (0件)',
    note: 'はじめて開いたとき。見出しを出し、フォトコーナーとまだ押していない日付印の輪郭で場所を残す。帯は「撮って残せます」と案内する',
    tab: 'days',
    fresh: true,
    state: (s) => ({ ...s, meals: [], items: [] }),
    render: (s) => <DaysScreen vm={selectDays(s)} />,
  },
  ...viewEntries,
]
