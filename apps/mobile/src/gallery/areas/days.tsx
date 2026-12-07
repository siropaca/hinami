import { View } from 'react-native'
import { SheetFrame } from '../../components/Sheet'
import { Frontispiece, SheetPage, Spread } from '../../components/Spread'
import {
  albumCard,
  selectAlbum,
  selectCalendar,
  selectDaySheet,
  selectMap,
  selectPinSheet,
  withSeasonRecords,
  yearlyCard,
} from '../../mock/days'
import { allTopCards, seasonalCards, selectDays } from '../../mock/selectors'
import { initialState, type MockState } from '../../mock/store'
import { DaysScreen } from '../../screens/DaysScreen'
import { AlbumScreen } from '../../screens/days/AlbumScreen'
import { AlbumSpread } from '../../screens/days/AlbumSpread'
import type { AlbumTurnStyle } from '../../screens/days/AlbumTurn'
import { CalendarScreen } from '../../screens/days/CalendarScreen'
import { DaySheet } from '../../screens/days/DaySheet'
import { MapScreen } from '../../screens/days/MapScreen'
import { PinSheet } from '../../screens/days/PinSheet'
import type { AlbumVM, MapCamera } from '../../screens/days/types'
import type { TopCardVM } from '../../screens/types'
import type { GalleryEntry } from '../types'
import { daysSpread } from '../wide'

const cardTitle: Readonly<Record<TopCardVM['type'], string>> = {
  feeling: 'カード: 気持ちの1問',
  notice: 'カード: 運営からのお知らせ',
  lateAchievements: 'カード: あとから獲得したしるし',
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
 * @param turn - How the pages are turned (the glass capsule unless given).
 * @returns The album screen.
 */
function albumAt(
  s: MockState,
  id: string,
  page: string,
  turn?: AlbumTurnStyle,
) {
  const vm = selectAlbum(s, id)
  return vm ? (
    <AlbumScreen
      key={page}
      vm={vm}
      initialPage={pageOf(vm, page)}
      onClose={() => undefined}
      turn={turn}
    />
  ) : null
}

/**
 * The album open like a book at the spread holding one of its pages.
 * @param s - Mock state (with the season records).
 * @param id - Album id.
 * @param page - Page id.
 * @param turn - How the pages are turned (the round glass buttons unless given).
 * @returns The album spread.
 */
function albumSpreadAt(
  s: MockState,
  id: string,
  page: string,
  turn?: AlbumTurnStyle,
) {
  const vm = selectAlbum(s, id)
  return vm ? (
    <AlbumSpread
      key={page}
      vm={vm}
      initialPage={pageOf(vm, page)}
      onClose={() => undefined}
      turn={turn}
    />
  ) : null
}

/**
 * 暦 with a day's meals on the right page: the day given, or the newest day with records in the
 * month shown (the cover when the month has none).
 * @param s - Mock state.
 * @param monthId - The month (this month unless given).
 * @param dayId - The day open.
 * @returns The spread.
 */
function calendarSpread(s: MockState, monthId?: string, dayId?: string) {
  const vm = selectCalendar(s)
  const month = monthId
    ? vm.months.find((m) => m.id === monthId)
    : vm.months[vm.months.length - 1]
  const day =
    dayId ?? [...(month?.days ?? [])].reverse().find((d) => d.kept)?.id
  const sheet = day ? selectDaySheet(s, day) : undefined
  return (
    <Spread
      left={<CalendarScreen vm={vm} monthId={monthId} />}
      right={
        sheet ? (
          <SheetPage>
            <DaySheet vm={sheet} />
          </SheetPage>
        ) : (
          <Frontispiece />
        )
      }
    />
  )
}

/**
 * 地図 with a pin's meals on the right page: the pin given, or the place eaten at last.
 * @param s - Mock state.
 * @param options - Where the map is, and the pin chosen.
 * @returns The spread.
 */
function mapSpread(
  s: MockState,
  options: { readonly camera?: MapCamera; readonly key?: string } = {},
) {
  const vm = selectMap(s)
  const key =
    options.key ??
    [...vm.places].sort((a, b) => b.latestAt.localeCompare(a.latestAt))[0]?.key
  const sheet = key ? selectPinSheet(s, [key]) : undefined
  return (
    <Spread
      left={<MapScreen vm={vm} camera={options.camera} selectedKey={key} />}
      right={
        sheet ? (
          <SheetPage>
            <PinSheet vm={sheet} />
          </SheetPage>
        ) : (
          <Frontispiece />
        )
      }
    />
  )
}

/**
 * A day's sheet over 暦, as when a date is pressed.
 * @param s - Mock state.
 * @param id - The day.
 * @returns The calendar with the sheet over it.
 */
function daySheetOver(s: MockState, id: string) {
  const vm = selectDaySheet(s, id)
  return (
    <View style={{ flex: 1 }}>
      <CalendarScreen vm={selectCalendar(s)} />
      {vm ? (
        <View
          style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
        >
          <SheetFrame detent={0.6}>
            <DaySheet vm={vm} />
          </SheetFrame>
        </View>
      ) : null}
    </View>
  )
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
    'ほかのページに出ていない大好きを、残した順に。写真のない品は札で並ぶ',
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
    '最後のページは「あとがき」。綴じた期間と、外したページを戻す所。ひとことは「あとがきを書く」。ページ番号はこのページには付けない',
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
    wide: (s) => calendarSpread(s),
    render: (s) => <CalendarScreen vm={selectCalendar(s)} />,
  },
  {
    id: 'calendar-past',
    area: 'days',
    title: '暦 (9月 · 夏のアルバムの入口)',
    note: '季節の変わり目の月の頭に、終わった季節のアルバムの入口を置く。日々のカードと同じカードで、柱にアルバムの名、小さな閉じたアルバム (墨の布と金の題簽は明暗で替えない)、明朝の題、その下に写真',
    tab: 'days',
    state: rich,
    wide: (s) => calendarSpread(s, '2026-09'),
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
    wide: (s) => calendarSpread(s),
    render: (s) => <CalendarScreen vm={selectCalendar(s)} />,
  },
  {
    id: 'calendar-sparse',
    area: 'days',
    fresh: true,
    title: '暦 (記録が 2 日だけの月)',
    note: '空いた日は日付だけ。はじめの日より前も、日付を同じように置く。これから並ぶことは、日付の升が伝えるので文を添えない',
    tab: 'days',
    state: keep(['m-1129-yuge', 'm-1128-hikari']),
    wide: (s) => calendarSpread(s),
    render: (s) => <CalendarScreen vm={selectCalendar(s)} />,
  },
  {
    id: 'calendar-empty',
    area: 'days',
    fresh: true,
    title: '暦 (0件)',
    note: '日付だけの月。今日は細い金の輪。文も見本も置かない (暦は本物の日付の升で、どこに並ぶかは升が伝える)',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    state: (s) => ({ ...s, meals: [], items: [] }),
    wide: (s) => calendarSpread(s),
    render: (s) => <CalendarScreen vm={selectCalendar(s)} />,
  },
  {
    id: 'day-sheet',
    area: 'days',
    title: 'その日の記録 (暦で 11月22日 を押したとき)',
    note: '暦の上にシートで開き、日々と同じ食事の行で見せる。右上の丸いボタンか左右のスワイプで、記録のある前後の日へ移る。下げると、暦の同じ月に戻る',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    state: rich,
    wide: (s) => calendarSpread(s, '2026-11', '2026-11-22'),
    render: (s) => daySheetOver(s, '2026-11-22'),
  },
  {
    id: 'map',
    area: 'days',
    title: '地図 (開いたとき)',
    note: '現在地のまわりで開く。ピンは最新の一枚を台紙に貼り、回数は台紙の下の余白に Cormorant の墨で書く (塗りの札にしない)。近いピンはまとまり、押すと近づく',
    tab: 'days',
    state: rich,
    wide: (s) => mapSpread(s),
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
    wide: (s) =>
      mapSpread(s, {
        camera: { center: { lat: 35.7045, lng: 139.5975 }, kmWide: 2.4 },
      }),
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
    wide: (s) => mapSpread(s, { camera: selectMap(s).allCamera }),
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
    note: 'ピンが 1 つでも、これから増えることを文で予告しない。地図とピンが伝えている',
    tab: 'days',
    variants: ['light', 'dark'],
    state: keep(['m-1129-yuge']),
    wide: (s) => mapSpread(s),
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
    wide: (s) => mapSpread(s),
    render: (s) => <MapScreen vm={selectMap(s)} />,
  },
  {
    id: 'pin-sheet',
    area: 'days',
    title: 'その場所の食事 (喫茶 ゆげ)',
    note: 'ピンを押すと開くシート。題の下の金の「ここで残す」でカメラが開き、残したものはこの店の食事に入る。題が場所なので、行は日付から始める。押したピンは金の枠になる',
    state: rich,
    wide: (s) =>
      mapSpread(s, {
        camera: { center: { lat: 35.7015, lng: 139.5985 }, kmWide: 2.4 },
        key: 'shop-yuge',
      }),
    wideTab: 'days',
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
    wide: (s) =>
      mapSpread(s, {
        camera: { center: { lat: 35.699, lng: 139.5966 }, kmWide: 2.4 },
        key: 'shop-maison',
      }),
    wideTab: 'days',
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
    wide: (s) =>
      mapSpread(s, {
        camera: { center: { lat: 35.706, lng: 139.5928 }, kmWide: 2.4 },
        key: 'home',
      }),
    wideTab: 'days',
    render: (s) => sheetOver(s, 'home', { lat: 35.706, lng: 139.5928 }, 0.62),
  },
  {
    id: 'album',
    area: 'days',
    title: '2026 秋のアルバム (表紙)',
    note: '墨の布の表紙は明暗で替えない。四つ目綴じ、金の題簽 (書名の「2026」「秋」だけ)、その下に布へ書いた名前と月、表紙の一枚、自分の言葉。めくると綴じ目を軸に開き、下のページの綴じ目の側に影が育ち、めくるページは立つほど少し暗くなる',
    state: rich,
    wide: (s) => albumSpreadAt(s, '2026-autumn', 'cover'),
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
      wide: (s) => albumSpreadAt(s, '2026-autumn', page),
      render: (s) => albumAt(s, '2026-autumn', page),
    }),
  ),
  {
    id: 'album-turn-a',
    area: 'days',
    title: 'アルバムのめくり方 a. 角をめくる',
    note: '下のガラスをなくし、ページを画面の下まで伸ばす。めくるのはスワイプが先で、小口の下の角を少し折り上げた形が次のページ、綴じ側の控えめな角が前のページ。ページ番号はそのまま',
    variants: ['light', 'dark', 'large'],
    state: rich,
    wide: (s) => albumSpreadAt(s, '2026-autumn', 'returned', 'corner'),
    render: (s) => albumAt(s, '2026-autumn', 'returned', 'corner'),
  },
  {
    id: 'album-turn-a-cover',
    area: 'days',
    title: 'アルバムのめくり方 a. 角をめくる (表紙)',
    note: '表紙の角は、布の下の紙をのぞかせる (布と同じく明暗で替えない)。押すとアルバムが開く',
    variants: ['light', 'dark', 'large'],
    state: rich,
    wide: (s) => albumSpreadAt(s, '2026-autumn', 'cover', 'corner'),
    render: (s) => albumAt(s, '2026-autumn', 'cover', 'corner'),
  },
  {
    id: 'album-turn-b',
    area: 'days',
    title: 'アルバムのめくり方 b. ページの点',
    note: 'ガラスを置かず、ページの下に OS と同じページの点を並べる。いまのページは墨、ほかは罫の色。点の左右を押すと前後にめくる',
    variants: ['light', 'dark', 'large'],
    state: rich,
    render: (s) => albumAt(s, '2026-autumn', 'returned', 'dots'),
  },
  {
    id: 'album-turn-c',
    area: 'days',
    title: 'アルバムのめくり方 c. いまの形に、何ページ目かを足す',
    note: 'いまのガラスの帯のまま、真ん中にいつも場所を出す。端は表紙とあとがき、間はページの下に刷った番号と同じ数で「2 / 7」 (表紙は数えない)',
    variants: ['light', 'dark', 'large'],
    state: rich,
    render: (s) => albumAt(s, '2026-autumn', 'returned', 'capsule'),
  },
  {
    id: 'album-summer',
    area: 'days',
    title: '2026 夏のアルバム (短い季節)',
    note: '記録の少ない季節はページも少なく綴じる。表紙のひとことは、まだ書いていない形',
    variants: ['light', 'dark'],
    state: rich,
    wide: (s) => albumSpreadAt(s, '2026-summer', 'cover'),
    render: (s) => albumAt(s, '2026-summer', 'cover'),
  },
  {
    id: 'album-summer-new',
    area: 'days',
    title: '2026 夏のアルバム · 新しい出会い',
    note: '使い始めの季節は、ほとんどが「はじめて」になる',
    variants: ['light', 'dark'],
    state: rich,
    wide: (s) => albumSpreadAt(s, '2026-summer', 'new'),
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
    wide: (s) =>
      daysSpread(s, {
        days: (
          <DaysScreen
            vm={{ ...selectDays(s), card: albumCard(s, '2026-autumn') }}
          />
        ),
      }),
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
    wide: (s) =>
      daysSpread(s, {
        days: <DaysScreen vm={{ ...selectDays(s), card: yearlyCard(s) }} />,
      }),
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
    wide: (s) => daysSpread(s),
    render: (s) => <DaysScreen vm={selectDays(s)} />,
  },
  ...cards.map(
    (card): GalleryEntry => ({
      id: `card-${card.type}`,
      area: 'days',
      title: cardTitle[card.type],
      note: 'いちばん上のカード。順は 気持ち → お知らせ → さかのぼったしるし → ランキングが替わった → アルバム → 毎年の楽しみ',
      tab: 'days',
      variants: ['light', 'dark', 'large'],
      wide: (s) =>
        daysSpread(s, { days: <DaysScreen vm={{ ...selectDays(s), card }} /> }),
      render: (s) => <DaysScreen vm={{ ...selectDays(s), card }} />,
    }),
  ),
  {
    id: 'days-empty',
    area: 'days',
    title: '日々 (0件)',
    variants: ['light', 'dark', 'large'],
    note: 'はじめて開いたとき。今日の見出しと一文の下に、見本の1日 (昼に2品、朝に3品、どれも写真) を薄く置き、下へ紙に溶かす。見本には言葉を添えず、押しても開かない。いちばん上のカードは出さない。帯は「撮って残せます」と案内する',
    tab: 'days',
    fresh: true,
    state: (s) => ({ ...s, meals: [], items: [] }),
    wide: (s) => daysSpread(s),
    render: (s) => <DaysScreen vm={selectDays(s)} />,
  },
  ...viewEntries,
]
