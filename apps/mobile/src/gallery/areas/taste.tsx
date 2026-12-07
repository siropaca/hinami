import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { SheetFrame } from '../../components/Sheet'
import { SheetPage, Spread } from '../../components/Spread'
import { photos } from '../../mock/photos'
import {
  selectDays,
  selectKindPage,
  selectMeal,
  selectTaste,
} from '../../mock/selectors'
import { initialState, type MockState } from '../../mock/store'
import {
  compareDemoState,
  compareSettledDemo,
  compareTwoState,
  dayOneState,
  longNamesState,
  noRecordsState,
  pendingDoneDemo,
  pendingQueue,
  selectAchievementList,
  selectArrangeRows,
  selectCompareStart,
  selectKindPageView,
  selectPendingDone,
  selectPendingQuestion,
  selectPrefectureSheet,
  selectSortSheet,
  selectTasteSorted,
  selectTierSheet,
} from '../../mock/taste'
import { DaysScreen } from '../../screens/DaysScreen'
import { ItemActionsSheet } from '../../screens/ItemActionsSheet'
import { KindPageScreen } from '../../screens/KindPageScreen'
import { MealScreen } from '../../screens/MealScreen'
import { PhotoViewer } from '../../screens/PhotoViewer'
import { TasteScreen } from '../../screens/TasteScreen'
import {
  PrefectureSheet,
  TierSheet,
} from '../../screens/taste/AchievementSheets'
import { AchievementsScreen } from '../../screens/taste/AchievementsScreen'
import { ArrangeScreen } from '../../screens/taste/ArrangeScreen'
import { CompareScreen } from '../../screens/taste/CompareScreen'
import { CompareSpread } from '../../screens/taste/CompareSpread'
import { PendingScreen } from '../../screens/taste/PendingScreen'
import { PendingSpread } from '../../screens/taste/PendingSpread'
import { SortSheet } from '../../screens/taste/SortSheet'
import type { UnearnedStyle } from '../../screens/taste/types'
import type { GalleryEntry } from '../types'
import { daysSpread, sheetBeside, tasteSpread } from '../wide'

/** Draws the navigation buttons in frames (the gallery does not navigate). */
const noop = () => undefined

/**
 * A sheet over the screen it was opened from (the web stand-in of the OS form sheet).
 * @returns The screen, dimmed, with the sheet rising from the bottom.
 */
function SheetOver({
  behind,
  detent,
  children,
}: {
  readonly behind: ReactNode
  readonly detent: number
  readonly children: ReactNode
}) {
  return (
    <View style={{ flex: 1 }}>
      {behind}
      <View style={StyleSheet.absoluteFill}>
        <SheetFrame detent={detent}>{children}</SheetFrame>
      </View>
    </View>
  )
}

/**
 * しるしの一覧 behind a sheet.
 * @param s - Mock state.
 * @param unearned - The design option for stamps not earned yet (the list as it is unless given).
 * @returns The list.
 */
function achievementsBehind(s: MockState, unearned?: UnearnedStyle): ReactNode {
  return (
    <AchievementsScreen
      vm={selectAchievementList(s, unearned)}
      unearned={unearned}
      onBack={noop}
    />
  )
}

/**
 * しるし on the book: the list on the left page and the frames of the stamp open on the right
 * page, as the page of the list's item (direction.md "広い画面": 設定、しるし), with the
 * selection ribbon at its stamp. Nothing chosen, the first stamp with stages opens (on a
 * newcomer's list too: its frames wait empty); the 47 frames of the prefectures are the last
 * resort, as their frame is always on the list.
 * @param s - Mock state.
 * @param id - The stamp open (the first with stages unless given).
 * @param unearned - The design option for stamps not earned yet, on both pages.
 * @returns The spread.
 */
function achievementsSpread(
  s: MockState,
  id?: string,
  unearned?: UnearnedStyle,
): ReactNode {
  const tiles = selectAchievementList(s, unearned).groups.flatMap(
    (g) => g.tiles,
  )
  const open =
    tiles.find((t) => t.id === id) ??
    tiles.find((t) => t.opens === 'tiers' && selectTierSheet(s, t.id)) ??
    tiles.find((t) => t.opens === 'prefectures')
  const tiers =
    open?.opens === 'tiers' ? selectTierSheet(s, open.id, unearned) : undefined
  return (
    <Spread
      left={achievementsBehind(s, unearned)}
      selected={open?.id}
      right={
        <SheetPage>
          {tiers ? (
            <TierSheet vm={tiers} unearned={unearned} />
          ) : (
            <PrefectureSheet
              vm={selectPrefectureSheet(s)}
              unearned={unearned}
            />
          )}
        </SheetPage>
      }
    />
  )
}

/**
 * 都道府県の 47 の枠 on the right page of しるし.
 * @param s - Mock state.
 * @returns The spread.
 */
function prefectureSpread(s: MockState): ReactNode {
  const tile = selectAchievementList(s)
    .groups.flatMap((g) => g.tiles)
    .find((t) => t.opens === 'prefectures')
  return achievementsSpread(s, tile?.id)
}

/**
 * The last meal of 日々 open with a sheet on its right page (品の「…」).
 * @param s - Mock state.
 * @param sheet - The sheet's content.
 * @returns The spread.
 */
function overMealSpread(s: MockState, sheet: ReactNode): ReactNode {
  return sheetBeside(<DaysScreen vm={selectDays(s)} />, sheet, {
    selected: 'm-1128-kuraya',
    withChrome: true,
  })
}

/**
 * The kind ids of 好み in the order of the shelf.
 * @param s - Mock state.
 * @returns Kind ids.
 */
function shelfOrder(s: MockState): string[] {
  return selectTaste(s).kinds.map((k) => k.kindId)
}

/** The end of 気持ちがまだの品 for コーヒー: both cups of ブレンド answered. */
const coffeeDone = pendingDoneDemo(initialState)

/** Gallery entries of 好み, the kind page, and the record details. */
export const entries: readonly GalleryEntry[] = [
  {
    id: 'taste',
    area: 'taste',
    title: '好み',
    note: 'しるしのカードと、種類ごとのページ。表紙は、いまの自分のいちばん。並びは好きが多い順',
    tab: 'taste',
    wide: (s) => tasteSpread(s),
    render: (s) => <TasteScreen vm={selectTaste(s)} />,
  },
  {
    id: 'kind-page',
    area: 'taste',
    title: '種類のページ (コーヒー)',
    note: '表紙 · 細かい種類 · 気持ちがまだの品 · まえがき · 次に試す · 自分の順位 · このページのしるし · すべての記録',
    tab: 'taste',
    wide: (s) =>
      tasteSpread(s, {
        kindId: 'coffee',
        page: (
          <KindPageScreen
            vm={selectKindPage(s, 'coffee')}
            showLater
            onMore={noop}
          />
        ),
      }),
    render: (s) => {
      const vm = selectKindPage(s, 'coffee')
      return <KindPageScreen vm={vm} showLater />
    },
  },
  {
    id: 'ranking',
    area: 'taste',
    title: '種類のページ (ラーメン) · 自分の順位',
    note: '決まった順位は金、途中まで比べた品は薄い色で同率、まだ比べていない品は番号なし',
    tab: 'taste',
    wide: (s) => {
      const vm = selectKindPage(s, 'ramen')
      return tasteSpread(s, {
        kindId: 'ramen',
        page: (
          <KindPageScreen
            vm={{
              ...vm,
              cover: undefined,
              pending: [],
              preface: undefined,
              next: [],
            }}
            onMore={noop}
          />
        ),
      })
    },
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
    note: '記録を見返すページはここ 1 つ。1 行目に「いつ」、題名に店、その下に地域。品は撮ったままの比率で切らずに見せ、名前の右に品の「…」、気持ち (押すと付け直せる)、前にも。写真を押すと大きく見る。順位は出さない',
    tab: 'days',
    wide: (s) => daysSpread(s, { mealId: 'm-1128-kuraya' }),
    render: (s) => {
      const vm = selectMeal(s, 'm-1128-kuraya')
      return vm ? <MealScreen vm={vm} /> : null
    },
  },
  {
    id: 'meal-at-item',
    area: 'taste',
    title: '食事の詳細 (外から品を開いたとき)',
    note: '種類のページ、順位、前にも、検索から品を押すと、品だけのページではなく、その食事の詳細をその品の位置で開く。左の余白に金の線が出て、静かに消える',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    wide: (s) =>
      daysSpread(s, {
        mealId: s.items.find((i) => i.id === 'm-1128-hikari-i1')?.mealId,
        focusItemId: 'm-1128-hikari-i1',
      }),
    render: (s) => {
      const item = s.items.find((i) => i.id === 'm-1128-hikari-i1')
      const vm = item ? selectMeal(s, item.mealId) : undefined
      return vm ? <MealScreen vm={vm} focusItemId={item?.id} /> : null
    },
  },
  {
    id: 'photo-viewer',
    area: 'taste',
    title: '写真を大きく見る',
    note: '食事の詳細で写真を押したとき (品の写真も、お品書きのような食事の写真も)。黒地に写真だけ。右上の × か、下へ引くと閉じる',
    variants: ['light'],
    lightStatus: true,
    wide: () => {
      const photo = photos.ramen
      return photo ? (
        <PhotoViewer photo={photo} label="特製醤油らーめんの写真" />
      ) : null
    },
    render: () => {
      const photo = photos.ramen
      return photo ? (
        <PhotoViewer photo={photo} label="特製醤油らーめんの写真" />
      ) : null
    },
  },
  {
    id: 'item-actions',
    area: 'taste',
    title: '品の「…」',
    note: '食事の詳細で、品の名前の右の「…」から。直す、前の品にまとめる (2 品目から)、1 品にまとめる (2 品以上の食事)、好みに入れない、この品を消す (確かめてから)。食事の右上の「…」と同じ形',
    tab: 'days',
    wide: (s) =>
      overMealSpread(
        s,
        <ItemActionsSheet
          title={selectMeal(s, 'm-1128-kuraya')?.items[1]?.name ?? '品'}
          onMerge={noop}
          onMergeAll={noop}
        />,
      ),
    render: (s) => {
      const vm = selectMeal(s, 'm-1128-kuraya')
      return (
        <View style={{ flex: 1 }}>
          {vm ? <MealScreen vm={vm} /> : null}
          <View style={StyleSheet.absoluteFill}>
            <SheetFrame detent={0.5}>
              <ItemActionsSheet
                title={vm?.items[1]?.name ?? '品'}
                onMerge={() => {}}
                onMergeAll={() => {}}
              />
            </SheetFrame>
          </View>
        </View>
      )
    },
  },
  // ----- しるしの一覧 and its sheets -----
  {
    id: 'achievements',
    area: 'taste',
    title: 'しるしの一覧',
    note: '味わう · めぐる · シークレット。まとまりの中は、獲得した日の新しい順 → 進行中 → まだ。すべて同じ形で、空いた枠も見せる。酒 (日本酒・ワイン) は銘柄の数で数え、輪も分数も出さない',
    tab: 'taste',
    wide: (s) => achievementsSpread(s),
    render: (s) => (
      <AchievementsScreen vm={selectAchievementList(s)} onBack={noop} />
    ),
  },
  {
    id: 'achievements-day-one',
    area: 'taste',
    title: 'しるしの一覧 (はじめての日)',
    note: '朝の喫茶 ゆげ の1食だけ。どの枠にも輪が描かれはじめ、朝の一皿のシークレットを1つ獲得する',
    tab: 'taste',
    fresh: true,
    state: dayOneState,
    wide: (s) => achievementsSpread(s),
    render: (s) => (
      <AchievementsScreen vm={selectAchievementList(s)} onBack={noop} />
    ),
  },
  {
    id: 'achievements-empty',
    area: 'taste',
    title: 'しるしの一覧 (記録の前)',
    note: '始めからある枠だけが、空いたまま並ぶ。種類のしるしは、その種類を初めて残したときに現れる',
    tab: 'taste',
    fresh: true,
    variants: ['light', 'dark', 'large'],
    state: noRecordsState,
    wide: (s) => achievementsSpread(s),
    render: (s) => (
      <AchievementsScreen vm={selectAchievementList(s)} onBack={noop} />
    ),
  },
  {
    id: 'achievements-empty-a',
    area: 'taste',
    title: 'しるしの一覧 (記録の前) a. 空押し',
    note: 'まだのしるしは、墨も線の色も使わず、紙に押し込んだ跡 (空押し) で見せる。左上から光が当たり、溝の左上に影、右下に光。日付の段は空けておき、獲得したときに押す。数が 0 のしるしは名前の下に何も書かない (0/5種類、まだ、を出さない)。シークレットは枠を描かず、まとまりの終わりに見えないしるしの数を1行で書く。読み上げは「まだ押されていません」で終える',
    tab: 'taste',
    fresh: true,
    variants: ['light', 'dark', 'large'],
    state: noRecordsState,
    wide: (s) => achievementsSpread(s, undefined, 'emboss'),
    render: (s) => achievementsBehind(s, 'emboss'),
  },
  {
    id: 'achievements-empty-b',
    area: 'taste',
    title: 'しるしの一覧 (記録の前) b. 捺印欄',
    note: 'まだのしるしは、書類の捺印欄のように、ここに押されるという枠で見せる。外の線と帯の 2 本だけを細い実線で引き (点線の内の輪はやめる)、傾けず、帯の言葉と空の日付の段を置く。押したしるしだけが朱で、少し傾く。a と同じく、数が 0 のしるしは名前の下に何も書かず、シークレットは枠を描かずに、まとまりの終わりに見えないしるしの数を1行で書く',
    tab: 'taste',
    fresh: true,
    variants: ['light', 'dark', 'large'],
    state: noRecordsState,
    wide: (s) => achievementsSpread(s, undefined, 'frame'),
    render: (s) => achievementsBehind(s, 'frame'),
  },
  {
    id: 'achievements-a',
    area: 'taste',
    title: 'しるしの一覧 a. 空押し (獲得したしるしと並べて)',
    note: '朱で押したしるしの隣に、空押しのまだのしるしが並ぶ。進んでいるしるしは、空押しの上に朱の輪を描く (いまと同じ)。押したしるしだけが色を持つ',
    tab: 'taste',
    variants: ['light', 'dark', 'large'],
    wide: (s) => achievementsSpread(s, undefined, 'emboss'),
    render: (s) => achievementsBehind(s, 'emboss'),
  },
  {
    id: 'achievements-day-one-a',
    area: 'taste',
    title: 'しるしの一覧 (はじめての日) a. 空押し',
    note: '朝の喫茶 ゆげ の1食だけ。数が付いたしるしには、空押しの上に朱の輪が描かれはじめ、名前の下に「1/2回」「2/5種類」のように書く。まだ 0 のしるしは何も書かない',
    tab: 'taste',
    fresh: true,
    variants: ['light', 'dark', 'large'],
    state: dayOneState,
    wide: (s) => achievementsSpread(s, undefined, 'emboss'),
    render: (s) => achievementsBehind(s, 'emboss'),
  },
  {
    id: 'achievements-b',
    area: 'taste',
    title: 'しるしの一覧 b. 捺印欄 (獲得したしるしと並べて)',
    note: '朱で押したしるしの隣に、捺印欄のまだのしるしが並ぶ。進んでいるしるしは、枠の上に朱の輪を描く (いまと同じ)。押したしるしだけが色を持つ',
    tab: 'taste',
    variants: ['light', 'dark', 'large'],
    wide: (s) => achievementsSpread(s, undefined, 'frame'),
    render: (s) => achievementsBehind(s, 'frame'),
  },
  {
    id: 'achievements-day-one-b',
    area: 'taste',
    title: 'しるしの一覧 (はじめての日) b. 捺印欄',
    note: '朝の喫茶 ゆげ の1食だけ。数が付いたしるしには、枠の上に朱の輪が描かれはじめ、名前の下に「1/2回」「2/5種類」のように書く。まだ 0 のしるしは何も書かない',
    tab: 'taste',
    fresh: true,
    variants: ['light', 'dark', 'large'],
    state: dayOneState,
    wide: (s) => achievementsSpread(s, undefined, 'frame'),
    render: (s) => achievementsBehind(s, 'frame'),
  },
  {
    id: 'tier-sheet',
    area: 'taste',
    title: '段ごとの枠 (ラーメン)',
    note: '段の順 (低い段から)。獲得した段は日付、次の段は朱の輪と「いま9回」、その先は空いた枠。まだの段の条件は「〜記録したときに獲得できます」と節目で書く',
    wideTab: 'taste',
    wide: (s) => achievementsSpread(s, 'kind-ramen'),
    render: (s) => {
      const vm = selectTierSheet(s, 'kind-ramen')
      return (
        <SheetOver behind={achievementsBehind(s)} detent={0.62}>
          {vm ? <TierSheet vm={vm} /> : null}
        </SheetOver>
      )
    },
  },
  {
    id: 'tier-sheet-shop',
    area: 'taste',
    title: '段ごとの枠 (同じ店、長い店名)',
    note: 'しるしには「同じ店」とだけ入れ、店の名前はしるしの下の文字に出す。長い店名も折り返して読める',
    state: longNamesState,
    wideTab: 'taste',
    wide: (s) => achievementsSpread(s, 'same-shop'),
    render: (s) => {
      const vm = selectTierSheet(s, 'same-shop')
      return (
        <SheetOver behind={achievementsBehind(s)} detent={0.62}>
          {vm ? <TierSheet vm={vm} /> : null}
        </SheetOver>
      )
    },
  },
  {
    id: 'tier-sheet-sake',
    area: 'taste',
    title: '段ごとの枠 (日本酒、銘柄で数える)',
    note: '酒は回数ではなく、別々の銘柄の数で数える。輪も分数も出さず、枠と「〜銘柄記録したときに獲得できます」だけ',
    wideTab: 'taste',
    wide: (s) => achievementsSpread(s, 'kind-sake'),
    render: (s) => {
      const vm = selectTierSheet(s, 'kind-sake')
      return (
        <SheetOver behind={achievementsBehind(s)} detent={0.62}>
          {vm ? <TierSheet vm={vm} /> : null}
        </SheetOver>
      )
    },
  },
  {
    id: 'tier-sheet-start',
    area: 'taste',
    title: '段ごとの枠 (はじめての日)',
    note: 'まだどの段も獲得していない。最初の段に輪が描かれ、その先の名前が順に強くなるのが読める',
    fresh: true,
    variants: ['light', 'dark', 'large'],
    state: dayOneState,
    wideTab: 'taste',
    wide: (s) => achievementsSpread(s, 'kind-coffee'),
    render: (s) => {
      const vm = selectTierSheet(s, 'kind-coffee')
      return (
        <SheetOver behind={achievementsBehind(s)} detent={0.62}>
          {vm ? <TierSheet vm={vm} /> : null}
        </SheetOver>
      )
    },
  },
  {
    id: 'pref-sheet',
    area: 'taste',
    title: '都道府県の 47 の枠',
    note: '北から、地方ごとに。最初の土地 (東京都) は「はじまり」、京都府は「はじめて」で獲得してある',
    wideTab: 'taste',
    wide: (s) => prefectureSpread(s),
    render: (s) => (
      <SheetOver behind={achievementsBehind(s)} detent={0.7}>
        <PrefectureSheet vm={selectPrefectureSheet(s)} />
      </SheetOver>
    ),
  },
  {
    id: 'pref-sheet-day-one',
    area: 'taste',
    title: '都道府県の 47 の枠 (はじめての日)',
    note: '最初の土地だけを獲得し、残りの 46 は地図のように空いて待つ',
    fresh: true,
    variants: ['light', 'dark'],
    state: dayOneState,
    wideTab: 'taste',
    wide: (s) => prefectureSpread(s),
    render: (s) => (
      <SheetOver behind={achievementsBehind(s)} detent={0.7}>
        <PrefectureSheet vm={selectPrefectureSheet(s)} />
      </SheetOver>
    ),
  },
  // ----- 比べる -----
  {
    id: 'compare',
    area: 'taste',
    title: '比べる (2択)',
    note: '大きな2枚を上下に、親指の届く所へ。置いている品 (上) は動かさず、相手 (下) だけが替わる。「あと2問ほど」を薄く添える。順位が決まるまで金は出さない。長い品名と店名',
    state: compareDemoState,
    // On the book: the moment after the right page (the opponent) was pressed.
    wide: (s) => (
      <CompareSpread
        onClose={noop}
        vm={selectCompareStart(s, 'ramen')}
        chosen="opponent"
      />
    ),
    render: (s) => (
      <CompareScreen onClose={noop} vm={selectCompareStart(s, 'ramen')} />
    ),
  },
  {
    id: 'compare-settled',
    area: 'taste',
    title: '比べる · 順位が決まった',
    note: '薄い仮の順位 (2位) の上に、金の順位を箔押しのように押す (押す動きの金の重さ)。触れた瞬間にごく軽く1回振動する (iOS)。墨のボタンは1つ',
    wide: (s) => {
      const vm = compareSettledDemo(s)
      return vm ? <CompareSpread onClose={noop} vm={vm} /> : null
    },
    render: (s) => {
      const vm = compareSettledDemo(s)
      return vm ? <CompareScreen onClose={noop} vm={vm} /> : null
    },
  },
  {
    id: 'compare-two',
    area: 'taste',
    title: '比べる (2品だけ)',
    note: '一度も比べていない段。最初の1問で、2品とも順位が決まる',
    variants: ['light', 'dark', 'large'],
    state: compareTwoState,
    wide: (s) => (
      <CompareSpread onClose={noop} vm={selectCompareStart(s, 'sake')} />
    ),
    render: (s) => (
      <CompareScreen onClose={noop} vm={selectCompareStart(s, 'sake')} />
    ),
  },
  {
    id: 'compare-empty',
    area: 'taste',
    title: '比べる (比べる品がない)',
    note: 'フレンチは1品だけ。同じ気持ちの品が2つ以上になると比べられる、と伝える',
    fresh: true,
    variants: ['light', 'dark'],
    wide: (s) => (
      <CompareSpread onClose={noop} vm={selectCompareStart(s, 'french')} />
    ),
    render: (s) => (
      <CompareScreen onClose={noop} vm={selectCompareStart(s, 'french')} />
    ),
  },
  // ----- 気持ちがまだの品 -----
  {
    id: 'kp-pending',
    area: 'taste',
    title: '気持ちがまだの品 (続けて付ける)',
    note: 'この7日の品を1品ずつ。件数は出さない。問いは「{品名}は、いかがでしたか？」を行の終わりまで詰めて組み、4つの気持ちは行の幅いっぱいに割り付ける。押すと印が墨で反転し、次の品へ',
    wide: (s) => {
      const first = pendingQueue(s, 'coffee')[0]
      return first ? (
        <PendingSpread
          onClose={noop}
          vm={selectPendingQuestion(s, 'coffee', first)}
        />
      ) : null
    },
    render: (s) => {
      const first = pendingQueue(s, 'coffee')[0]
      return first ? (
        <PendingScreen
          onClose={noop}
          vm={selectPendingQuestion(s, 'coffee', first)}
        />
      ) : null
    },
  },
  {
    id: 'kp-pending-slip',
    area: 'taste',
    title: '気持ちがまだの品 (写真のない品、長い名前)',
    note: '写真のない品は札で。長い名前も札の中で折り返す',
    state: longNamesState,
    wide: (s) => (
      <PendingSpread
        onClose={noop}
        vm={selectPendingQuestion(s, 'coffee', 'm-1125-yuge-i1', 'love')}
      />
    ),
    render: (s) => (
      <PendingScreen
        onClose={noop}
        vm={selectPendingQuestion(s, 'coffee', 'm-1125-yuge-i1', 'love')}
      />
    ),
  },
  {
    id: 'kp-pending-done',
    area: 'taste',
    title: '気持ちがまだの品 (付け終えた)',
    note: '付けた気持ちを並べ、比べられる品ができたら「続けて比べる」へ',
    state: () => coffeeDone.state,
    wide: (s) => (
      <PendingSpread
        onClose={noop}
        vm={selectPendingDone(s, 'coffee', coffeeDone.answered, false)}
      />
    ),
    render: (s) => (
      <PendingScreen
        onClose={noop}
        vm={selectPendingDone(s, 'coffee', coffeeDone.answered, false)}
      />
    ),
  },
  // ----- 種類のページの状態 -----
  {
    id: 'kp-sub',
    area: 'taste',
    title: '種類のページ (ラーメン · 醤油)',
    note: '細かい種類に切り替えた。順番は種類の順位のまま、数字は醤油の中で詰めて数え直す (好きの段の 2位 → 1位)',
    tab: 'taste',
    wide: (s) =>
      tasteSpread(s, {
        kindId: 'ramen',
        page: (
          <KindPageScreen
            vm={selectKindPageView(s, 'ramen', '醤油')}
            sub="醤油"
            onMore={noop}
          />
        ),
      }),
    render: (s) => (
      <KindPageScreen vm={selectKindPageView(s, 'ramen', '醤油')} sub="醤油" />
    ),
  },
  {
    id: 'ranking-open',
    area: 'taste',
    title: '種類のページ (ラーメン) · 自分の順位を開いた',
    note: '大好き → 好き → ふつう → 合わなかった → まだ のすべての段',
    tab: 'taste',
    wide: (s) => {
      const vm = selectKindPage(s, 'ramen')
      return tasteSpread(s, {
        kindId: 'ramen',
        page: (
          <KindPageScreen
            rankingOpen
            vm={{
              ...vm,
              cover: undefined,
              pending: [],
              preface: undefined,
              next: [],
            }}
            onMore={noop}
          />
        ),
      })
    },
    render: (s) => {
      const vm = selectKindPage(s, 'ramen')
      return (
        <KindPageScreen
          rankingOpen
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
  // ----- 好み: 並べ替え -----
  {
    id: 'taste-sort',
    area: 'taste',
    title: '好み · 並べ替え',
    note: '好きが多い順 · 記録が多い順 · 新しい順 · 自分で並べる',
    wideTab: 'taste',
    wide: (s) =>
      sheetBeside(
        <TasteScreen vm={selectTasteSorted(s, 'liked')} />,
        <SortSheet vm={selectSortSheet('liked')} />,
        { selected: selectTaste(s).kinds[0]?.kindId, withChrome: true },
      ),
    render: (s) => (
      <SheetOver
        behind={<TasteScreen vm={selectTasteSorted(s, 'liked')} />}
        detent={0.5}
      >
        <SortSheet vm={selectSortSheet('liked')} />
      </SheetOver>
    ),
  },
  {
    id: 'taste-arrange',
    area: 'taste',
    title: '好み · 自分で並べる',
    note: '右端のつまみを押したまま動かして並べ替える。読み上げでは「上へ」「下へ」で動かす',
    // On the book: the shelf being arranged stays on the left page, the list to arrange is
    // the right page (直す画面 as 開いた項目).
    wide: (s) => (
      <Spread
        left={<TasteScreen vm={selectTaste(s)} />}
        right={
          <ArrangeScreen
            rows={selectArrangeRows(s, shelfOrder(s))}
            likedOrder={shelfOrder(s)}
          />
        }
      />
    ),
    render: (s) => (
      <ArrangeScreen
        rows={selectArrangeRows(s, shelfOrder(s))}
        likedOrder={shelfOrder(s)}
      />
    ),
  },
]
