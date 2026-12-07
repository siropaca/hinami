import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { useFold } from '../../components/PhoneFrame'
import { SheetFrame } from '../../components/Sheet'
import { SheetPage, Spread } from '../../components/Spread'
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
import {
  CalendarScreen,
  newestKeptDay,
} from '../../screens/days/CalendarScreen'
import { DaySheet } from '../../screens/days/DaySheet'
import { latestPlaceKey, MapScreen } from '../../screens/days/MapScreen'
import { PinSheet } from '../../screens/days/PinSheet'
import type { AlbumVM, MapCamera } from '../../screens/days/types'
import { ItemActionsSheet } from '../../screens/ItemActionsSheet'
import type { TopCardVM } from '../../screens/types'
import {
  type CardStudy,
  CardStudySheet,
  cardStudyName,
  Receipt,
  StudyCard,
} from '../studies/TopCardStudies'
import type { GalleryEntry } from '../types'
import { daysSpread, mealPage, newestMealId } from '../wide'

const cardTitle: Readonly<Record<TopCardVM['type'], string>> = {
  feeling: 'カード: 好みの1問',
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

/** What each study of the card does, in one line. */
const cardStudyNote: Readonly<Record<CardStudy, string>> = {
  a: '柱の右に 2 つの言葉を並べる。右端はいつも、いまは片付ける言葉 (あとで、閉じる)。その左に、もう出さない類の言葉 (好みに入れない、もう出さない)',
  b: '柱の右は、いまと同じ「あとで」「閉じる」。もう出さない類は、カードの下に罫を引き、その下の右に置く。下の段がつくのは、2 つ目の片付け方を持つカードだけ',
  c: 'カードには言葉を 1 つだけ置く。「あとで」「閉じる」を押すとカードが 1 行に畳み、そこで「好みに入れない」「もう出さない」か、取り消すを選べる。2 つ目の片付け方を持たないカードは、そのまま消える',
  d: '推し。柱の右端には、どのカードも片付ける言葉 (あとで、閉じる) を置く。2 つ目の片付け方を持つカードだけ、その左に墨の薄い「…」を置く。好みの1問の「…」は、食事の詳細の品の「…」と同じ (直す、好みに入れない、この品を消す)。毎年の楽しみの「…」には「この楽しみは、もう出さない」',
  e: 'カードを半券に見立てる。切り取り線の下の半券に、左にもう出さない類、右にいまは片付ける言葉を置く。どのカードにも半券がつく',
}

const studies: readonly CardStudy[] = ['a', 'b', 'c', 'd', 'e']

/**
 * The question card of the mock records.
 * @returns The card.
 */
function feelingCard(): TopCardVM {
  const card = cards.find((c) => c.type === 'feeling')
  if (!card) throw new Error('The mock records ask no question')
  return card
}

/**
 * The name of the item the question asks about.
 * @returns The name.
 */
function askedName(): string {
  const card = feelingCard()
  return card.type === 'feeling' ? (card.thumb.name ?? '品') : '品'
}

const cardStudyEntries: readonly GalleryEntry[] = [
  ...studies.flatMap((x): GalleryEntry[] => [
    {
      id: `card-study-${x}`,
      area: 'days',
      title: `日々のカード ${x}. ${cardStudyName[x]}`,
      note: cardStudyNote[x],
      tab: 'days',
      variants: ['light', 'dark', 'large'],
      render: (s) => (
        <DaysScreen
          vm={{ ...selectDays(s), card: feelingCard() }}
          renderCard={(card) => <StudyCard study={x} card={card} />}
        />
      ),
    },
    ...(x === 'd'
      ? [
          {
            id: 'card-study-d-menu',
            area: 'days',
            title:
              '日々のカード d. 「…」にまとめる (好みの1問の「…」を押したところ)',
            note: '食事の詳細の品の「…」と同じシートを開く。名前の読み違いに気づくのはたいていこの問いなので、直すもここに置く。前の品にまとめる、1 品にまとめるは、食事の中の並びに関わるので、カードからは出さない',

            variants: ['light', 'dark', 'large'],
            render: (s) => (
              <View style={{ flex: 1 }}>
                <DaysScreen
                  vm={{ ...selectDays(s), card: feelingCard() }}
                  renderCard={(card) => <StudyCard study="d" card={card} />}
                />
                <View style={StyleSheet.absoluteFill}>
                  <SheetFrame detent={0.5}>
                    <ItemActionsSheet title={askedName()} />
                  </SheetFrame>
                </View>
              </View>
            ),
          } satisfies GalleryEntry,
        ]
      : []),
    {
      id: `card-study-${x}-all`,
      area: 'days',
      title: `日々のカード ${x}. ${cardStudyName[x]} (ほかのカードと、片付けたあと)`,
      note: '好みの1問と毎年の楽しみは、片付け方を 2 つ持つ。ランキングとはじめてのヒントは 1 つ。押したあとに残る 1 行も並べる',
      variants: ['light', 'dark', 'large'],
      render: () => <CardStudySheet study={x} cards={cards} />,
    },
  ]),
  {
    id: 'card-study-receipts',
    area: 'days',
    title: '日々のカード (片付けたあとの 1 行。どの案にも共通)',
    note: '「好みに入れない」を押すと、4 つの印に墨の薄い細い斜線が引かれ (表の空欄に斜線を引いて、空けておいたことを示すように)、カードが 1 行に畳む。取り消すは、次に開くかスクロールするまで残し、時間では消さない。はじめての 1 度だけ、戻せる場所を添える。動きを減らす設定では斜線を引かない',
    variants: ['light', 'dark', 'large'],
    render: () => <CardStudySheetReceipts />,
  },
]

/**
 * The lines left after a card is put away for good.
 * @returns The sheet.
 */
function CardStudySheetReceipts() {
  const name = askedName()
  return (
    <View style={{ padding: 16, paddingTop: 72, gap: 16 }}>
      <StudyCard study="d" card={feelingCard()} struck />
      <Receipt
        text={`${name}は、好みに入れません。`}
        links={['取り消す']}
        footnote="あとから、設定の「好みに入れない」で戻せます。"
      />
      <Receipt text={`${name}は、好みに入れません。`} links={['取り消す']} />
      <Receipt text="この楽しみは、もう出しません。" links={['取り消す']} />
    </View>
  )
}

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

/** How a gallery album is drawn: whether it opens for the first time, and with its menu open. */
interface AlbumOptions {
  readonly firstOpen?: boolean
  readonly menuOpen?: boolean
}

/**
 * Draws an album at one of its pages.
 * @param s - Mock state (with the season records).
 * @param id - Album id.
 * @param page - Page id.
 * @param options - Whether the album opens for the first time, and with its menu open.
 * @returns The album screen.
 */
function albumAt(
  s: MockState,
  id: string,
  page: string,
  options: AlbumOptions = {},
) {
  const vm = selectAlbum(s, id)
  return vm ? (
    <AlbumScreen
      key={page}
      vm={vm}
      initialPage={pageOf(vm, page)}
      onClose={() => undefined}
      firstOpen={options.firstOpen}
      menuOpen={options.menuOpen}
      onHidePage={() => undefined}
    />
  ) : null
}

/**
 * The album open like a book at the spread holding one of its pages.
 * @param s - Mock state (with the season records).
 * @param id - Album id.
 * @param page - Page id.
 * @param options - Whether the album opens for the first time, and with its menu open.
 * @returns The album spread.
 */
function albumSpreadAt(
  s: MockState,
  id: string,
  page: string,
  options: AlbumOptions = {},
) {
  const vm = selectAlbum(s, id)
  return vm ? (
    <AlbumSpread
      key={page}
      vm={vm}
      initialPage={pageOf(vm, page)}
      onClose={() => undefined}
      firstOpen={options.firstOpen}
      menuOpen={options.menuOpen}
      onHidePage={() => undefined}
    />
  ) : null
}

/**
 * 暦 with a day's meals on the right page: the day given, or the newest day with records, ringed
 * on the calendar as a chosen day is (newestKeptDay). Before any record the right page is the
 * faint sample meal, as beside 日々 (mealPage): the frontispiece is only for the first spread of
 * all.
 * @param s - Mock state.
 * @param monthId - The month (this month unless given).
 * @param dayId - The day open.
 * @returns The spread.
 */
function calendarSpread(s: MockState, monthId?: string, dayId?: string) {
  const vm = selectCalendar(s)
  const day = dayId ?? newestKeptDay(vm, monthId)
  const sheet = day ? selectDaySheet(s, day) : undefined
  return (
    <Spread
      selected={sheet ? day : undefined}
      left={<CalendarScreen vm={vm} monthId={monthId} />}
      right={
        sheet ? (
          <SheetPage>
            <DaySheet vm={sheet} />
          </SheetPage>
        ) : (
          mealPage(s)
        )
      }
    />
  )
}

/**
 * 地図 with a pin's meals on the right page: the pin given, or the place eaten at last, its pin
 * gold as a chosen pin is. Before any record the right page is the faint sample meal, as beside
 * 日々 (mealPage): the frontispiece is only for the first spread of all.
 * @param s - Mock state.
 * @param options - Where the map is, and the pin chosen.
 * @returns The spread.
 */
function mapSpread(
  s: MockState,
  options: { readonly camera?: MapCamera; readonly key?: string } = {},
) {
  const vm = selectMap(s)
  const key = options.key ?? latestPlaceKey(vm)
  const sheet = key ? selectPinSheet(s, [key]) : undefined
  return (
    <Spread
      left={
        <MapScreen
          vm={vm}
          camera={options.camera}
          selectedKey={sheet ? key : undefined}
        />
      }
      right={
        sheet ? (
          <SheetPage>
            <PinSheet vm={sheet} />
          </SheetPage>
        ) : (
          mealPage(s)
        )
      }
    />
  )
}

/**
 * 地図 on one screen. On the iPhone Duo held upright the chosen place's meals lie under the
 * fold, its pin gold on the map: the place given, or the place eaten at last.
 * @param s - Mock state.
 * @param options - Where the map is, and the pin chosen.
 * @returns The map.
 */
function mapAt(
  s: MockState,
  options: { readonly camera?: MapCamera; readonly key?: string } = {},
) {
  const vm = selectMap(s)
  const key = options.key ?? latestPlaceKey(vm)
  const sheet = key ? selectPinSheet(s, [key]) : undefined
  return (
    <OnFold
      folded={
        <MapScreen
          vm={vm}
          camera={options.camera}
          selectedKey={sheet ? key : undefined}
          places={sheet ? <PinSheet vm={sheet} beside /> : undefined}
        />
      }
      unfolded={<MapScreen vm={vm} camera={options.camera} />}
    />
  )
}

/**
 * One of two screens, by whether a fold crosses the screen (the iPhone Duo held upright), where
 * what an iPhone opens as a sheet lies under the fold instead.
 * @returns The screen for the device.
 */
function OnFold({
  folded,
  unfolded,
}: {
  readonly folded: ReactNode
  readonly unfolded: ReactNode
}) {
  return useFold()?.axis === 'horizontal' ? folded : unfolded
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
 * The pin sheet of a place, open over the map with its pin chosen (under the fold on the iPhone
 * Duo held upright).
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
  const over = (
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
  return (
    <OnFold
      folded={mapAt(s, { camera: { center, kmWide: 2.4 }, key })}
      unfolded={over}
    />
  )
}

const autumnPages: ReadonlyArray<readonly [string, string, string]> = [
  [
    'new',
    '新しい出会い',
    'はじめて残した種類を、種類の段ごとに1つ。どの種類にも寄せない。残りのページと読んだページは、左右の紙の縁で見せる (3 枚まで)。左の余白と綴じ目は前のページのボタン。ページ番号は角の内側に 1 回だけ',
  ],
  [
    'returned',
    '久しぶりの再会',
    '5か月以上あけて、同じ名前をまた残したもの。1つなら大きく、撮ったままの比率で。写真は、見出しと名前と下のひとことが送らずに見えるまで縮める',
  ],
  [
    'still',
    'ずっと好き',
    '前の季節から、好きと残し続けているもの。品が多いページは写真だけを送り、ひとことの欄は下の端に留める',
  ],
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
    '最後のページは「あとがき」。アルバムの期間と作成日、ロゴの横組み (シンボルとテキストロゴ)、外したページを戻す所。ひとことは「あとがきを書く」。ページ番号はこのページには付けない。めくる先がないので角は置かず、小口に墨の布の裏表紙の縁をのぞかせて、ここで終わることを伝える',
  ],
]

/** Gallery entries of 暦, 地図, the pin sheet and the albums (appended to 日々). */
const viewEntries: readonly GalleryEntry[] = [
  {
    id: 'calendar',
    area: 'days',
    title: '暦 (今月)',
    note: '月ごとに、その日の一枚。件数も月の集計も出さない。記録のない日は枠を描かず、日付だけを薄い墨で。今日は細い金の正円。年も Cormorant。左右にめくって月を移る',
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
    note: '日付だけの月。今日は細い金の正円。暦には文も見本も置かない (暦は本物の日付の升で、どこに並ぶかは升が伝える)。Duo の見開きでは、右の頁に日々の 0 件と同じ薄い見本の食事を置く',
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
    render: (s) => mapAt(s),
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
    render: (s) =>
      mapAt(s, {
        camera: { center: { lat: 35.7045, lng: 139.5975 }, kmWide: 2.4 },
      }),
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
    render: (s) => mapAt(s, { camera: selectMap(s).allCamera }),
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
    render: (s) => mapAt(s),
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
    render: (s) => mapAt(s),
  },
  {
    id: 'pin-sheet',
    area: 'days',
    title: 'その場所の食事 (喫茶 ゆげ)',
    note: 'ピンを押すと開くシート。題の右の文字のボタン「ここで残す」でカメラが開き、残したものはこの店の食事に入る。題が場所なので、行は日付から始める。押したピンは金の枠になる',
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
    note: '墨の布の表紙は明暗で替えない。四つ目綴じ、金の題簽 (書名の「2026」「秋」だけ)、その下に布へ書いた名前と月、表紙の一枚、自分の言葉。めくると綴じ目を軸に開き、下のページの綴じ目の側に影が育ち、めくるページは立つほど少し暗くなる。下にボタンを置かず、ページを画面の下まで伸ばす。めくるのはスワイプと、小口の下の角 (布の下の明るい紙がのぞく。「アルバムを開く」)。はじめて開いたときだけ、角が一度めくれて戻る (動きを減らす設定では動かさない)',
    state: rich,
    wide: (s) => albumSpreadAt(s, '2026-autumn', 'cover', { firstOpen: true }),
    render: (s) => albumAt(s, '2026-autumn', 'cover', { firstOpen: true }),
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
    id: 'album-menu',
    area: 'days',
    title: '2026 秋のアルバム (その他の操作)',
    note: 'ページを外すのは、右上の「…」のメニューから。ページには写真と自分のひとことだけを置き、ひとことの欄を下の端に留める。見開きでは、2 つのページを題で呼び分ける。外したページは、あとがきから戻せる。表紙とあとがきだけのときは「…」を出さない',
    variants: ['light', 'dark', 'large'],
    state: rich,
    wide: (s) =>
      albumSpreadAt(s, '2026-autumn', 'returned', { menuOpen: true }),
    render: (s) => albumAt(s, '2026-autumn', 'returned', { menuOpen: true }),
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
  {
    id: 'days-view-menu',
    area: 'days',
    title: '日々 (見方のメニュー · iPhone Duo)',
    note: 'iPhone Duo では、上の段のボタンを右の縦の帯へ移す。日 · 暦 · 地図 は、いまの見方の記号を 1 つの丸いボタンにし、押すとメニューで 3 つから選ぶ (OS のツールバーのメニューと同じ)。ほかの端末では、上の段の 3 つの切り替えのまま',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    // The menu opens over the right page, so the left page is in front.
    wide: (s) => (
      <Spread
        front="left"
        left={<DaysScreen vm={selectDays(s)} viewMenuOpen />}
        right={mealPage(s)}
        selected={newestMealId(s)}
      />
    ),
    render: (s) => <DaysScreen vm={selectDays(s)} viewMenuOpen />,
  },
  ...cards.map(
    (card): GalleryEntry => ({
      id: `card-${card.type}`,
      area: 'days',
      title: cardTitle[card.type],
      note: 'いちばん上のカード。順は 好みの1問 → お知らせ → さかのぼったしるし → ランキングが替わった → アルバム → 毎年の楽しみ',
      tab: 'days',
      variants: ['light', 'dark', 'large'],
      wide: (s) =>
        daysSpread(s, { days: <DaysScreen vm={{ ...selectDays(s), card }} /> }),
      render: (s) => <DaysScreen vm={{ ...selectDays(s), card }} />,
    }),
  ),
  ...cardStudyEntries,
  {
    id: 'card-feeling-first',
    area: 'days',
    title: 'カード: はじめての好みの1問',
    note: 'まだどの品にも好みがないときだけ、問いの下に「回答は、あなたにだけ見えます。」と1行添える。家族や友だちと使う人が、「合わなかった」を見られるかと迷わないように。1度答えたら出さない',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    state: (s) => ({
      ...s,
      items: s.items.map((i) => ({ ...i, feeling: undefined })),
    }),
    wide: (s) => daysSpread(s),
    render: (s) => <DaysScreen vm={selectDays(s)} />,
  },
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
