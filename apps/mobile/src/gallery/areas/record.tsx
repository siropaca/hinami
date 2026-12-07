import { stampDate } from '@hinami/design'
import { type ReactNode, useEffect, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Glass } from '../../components/Glass'
import { Icon } from '../../components/Icon'
import { largeDetent, SheetFrame } from '../../components/Sheet'
import { Strip, type StripPlacement } from '../../components/Strip'
import { StripPrints } from '../../components/StripPrints'
import { BottomChrome, stripHeight } from '../../components/TabBarStandIn'
import { Text } from '../../components/Text'
import {
  closeDialogFor,
  freshStart,
  keepFirst,
  keepSecond,
  lastKeptId,
  longItemName,
  nextBeat,
  play,
  selectCamera,
  selectConfirm,
  selectKindSheet,
  selectMultiConfirm,
  selectNamePhotoCamera,
  selectNoPhoto,
  selectPickedConfirm,
  selectPicker,
  selectPlaceSheet,
  selectSplitSheet,
  shutterKeepAction,
  withLongShop,
  withRecordDemo,
} from '../../mock/record'
import {
  selectDays,
  selectFriends,
  selectMealSheet,
  selectStrip,
} from '../../mock/selectors'
import type { MockState } from '../../mock/store'
import { DaysScreen } from '../../screens/DaysScreen'
import { MealSheet } from '../../screens/MealSheet'
import { CameraScreen, CameraSpread } from '../../screens/record/CameraScreen'
import {
  ConfirmPhotoPage,
  ConfirmScreen,
  ConfirmSpread,
} from '../../screens/record/ConfirmScreen'
import { KindSheet } from '../../screens/record/KindSheet'
import {
  MultiConfirmScreen,
  MultiConfirmSpread,
} from '../../screens/record/MultiConfirmScreen'
import {
  NoPhotoScreen,
  NoPhotoSlipPage,
  NoPhotoSpread,
} from '../../screens/record/NoPhotoScreen'
import {
  ControlCenterStandIn,
  LockScreenStandIn,
  NotificationsStandIn,
} from '../../screens/record/OsStandIns'
import { PickerScreen, PickerSpread } from '../../screens/record/PickerScreen'
import { PlaceSheet } from '../../screens/record/PlaceSheet'
import { CardFrame } from '../../screens/record/parts'
import { SplitSheet } from '../../screens/record/SplitSheet'
import type { ConfirmVM } from '../../screens/record/types'
import type { StripVM } from '../../screens/types'
import { ThemeProvider, useSpace, useTheme } from '../../theme/theme'
import type { GalleryEntry } from '../types'
import { daysSpread, sheetBeside } from '../wide'

/** Stands in for navigation in the gallery, so the buttons and ▾ are drawn. */
function noop(): void {}

/* ------------------------------------------------------------------ states */

/** Just kept the first shot of the session (a bread item, 残しました). */
const kept = (s: MockState) => play(s, [keepFirst])
/** One beat later: the パン achievement. */
const unlocked = (s: MockState) => play(s, [keepFirst, nextBeat])
/**
 * Then the first-kind line. The bread kept above is not the first パン in the mock data, so
 * the store queues no first-kind beat; the specimen sets that beat on the same meal by hand.
 */
const firstKind = (s: MockState): MockState => {
  const u = unlocked(s)
  const strip = u.strip
  if (strip.type !== 'unlock') return u
  return {
    ...u,
    strip: {
      type: 'firstKind',
      mealId: strip.mealId,
      kindName: 'パン',
      seq: strip.seq,
    },
  }
}
/** The beats are over; the new meal is the current meal. */
const settled = (s: MockState) =>
  play(s, [keepFirst, nextBeat, nextBeat, nextBeat])
/** The second record of the same meal (the short 残しました). */
const second = (s: MockState) =>
  play(s, [keepFirst, nextBeat, nextBeat, nextBeat, keepSecond])
/** The current meal also holds an item without a photo, with a long name. */
const withSlip = (s: MockState) =>
  play(settled(s), [
    { type: 'keep', name: longItemName, kindId: 'wine' },
    nextBeat,
  ])
/** The very first record of someone new. */
const firstEver = (s: MockState) => play(freshStart(s), [keepFirst])
/**
 * A shot kept with 写真を AI に送る off: its photo only (the kind is chosen by hand), and the
 * strip back at rest.
 */
const aiOffShot = (s: MockState) =>
  play(s, [shutterKeepAction(s, false), nextBeat])

/* ------------------------------------------------------------------ chrome */

/**
 * The strip and the tab bar over a screen, as the device shows them.
 * @returns Chrome.
 */
function ChromeStandIn({
  strip,
  badge = 0,
  children,
}: {
  readonly strip: ReactNode
  readonly badge?: number
  readonly children?: ReactNode
}) {
  return (
    <BottomChrome strip={strip} tabs={{ active: 'days', friendsBadge: badge }}>
      {children}
    </BottomChrome>
  )
}

/**
 * 日々 with the strip and the tab bar: the screen behind cards and sheets. On the iPhone Duo
 * opened like a book it is the spread of 日々 and the newest meal.
 * @returns Screen.
 */
function Behind({ state }: { readonly state: MockState }) {
  return (
    <View style={{ flex: 1 }}>
      {daysSpread(state)}
      <ChromeStandIn
        strip={<Strip vm={selectStrip(state)} />}
        badge={selectFriends(state).unseen}
      />
    </View>
  )
}

/**
 * A sheet over 日々, drawn with the same frame the app uses on web.
 * @returns Screen with the sheet.
 */
export function OverSheet({
  state,
  detent,
  children,
}: {
  readonly state: MockState
  readonly detent: number
  readonly children: ReactNode
}) {
  return (
    <View style={{ flex: 1 }}>
      <Behind state={state} />
      <View style={{ position: 'absolute', inset: 0 }}>
        <SheetFrame detent={detent}>{children}</SheetFrame>
      </View>
    </View>
  )
}

/**
 * A card (page sheet) over 日々.
 * @returns Screen with the card.
 */
function OverCard({
  state,
  children,
}: {
  readonly state: MockState
  readonly children: ReactNode
}) {
  return (
    <View style={{ flex: 1 }}>
      <Behind state={state} />
      <View style={{ position: 'absolute', inset: 0 }}>
        <CardFrame>{children}</CardFrame>
      </View>
    </View>
  )
}

/**
 * いまの食事のシート on the book (iPhone Duo, open like a book): 日々 on the left page with the
 * ribbon at the meal, the sheet laid on the right page as an inserted paper (pressing the strip
 * opens today's meal there), the strip and the tab bar kept.
 * @returns Spread with the sheet.
 */
function MealSheetBeside({
  state,
  mealId,
  children,
}: {
  readonly state: MockState
  readonly mealId?: string
  readonly children: ReactNode
}) {
  return (
    <View style={{ flex: 1 }}>
      {sheetBeside(<DaysScreen vm={selectDays(state)} />, children, {
        selected: mealId,
        withChrome: true,
      })}
      <ChromeStandIn
        strip={<Strip vm={selectStrip(state)} />}
        badge={selectFriends(state).unseen}
      />
    </View>
  )
}

/**
 * A sheet opened from the confirm card, on the book: the card's photo page stays on the left
 * page, the sheet is laid on the right page over the answers.
 * @param vm - The card.
 * @param sheet - The sheet's content, without its own ×.
 * @returns Spread.
 */
function besideConfirm(vm: ConfirmVM | undefined, sheet: ReactNode): ReactNode {
  return sheetBeside(vm ? <ConfirmPhotoPage vm={vm} /> : null, sheet)
}

/**
 * A sheet opened from 写真なしで残す, on the book: the name in the photo's place stays on the left
 * page, the sheet is laid on the right page over the fields.
 * @param s - Mock state.
 * @param sheet - The sheet's content, without its own ×.
 * @returns Spread.
 */
function besideNoPhoto(s: MockState, sheet: ReactNode): ReactNode {
  return sheetBeside(<NoPhotoSlipPage vm={selectNoPhoto(s, '')} />, sheet)
}

/* ------------------------------------------------------------------ strip boards */

/** One specimen of the strip on the board. */
interface Specimen {
  readonly title: string
  readonly note: string
  readonly vm: StripVM
  readonly placement?: StripPlacement
}

/**
 * The strip inside its glass capsule, regular or inline (in the minimized tab bar).
 * @returns Capsule.
 */
function StripCapsule({
  vm,
  placement = 'regular',
}: {
  readonly vm: StripVM
  readonly placement?: StripPlacement
}) {
  if (placement === 'inline')
    return (
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Glass
          style={{
            width: 54,
            height: 54,
            borderRadius: 27,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="days" size={24} color="gold" />
        </Glass>
        <Glass
          style={{
            flex: 1,
            height: 54,
            borderRadius: 27,
            justifyContent: 'center',
          }}
        >
          <Strip vm={vm} placement="inline" />
        </Glass>
        <Glass
          style={{
            width: 54,
            height: 54,
            borderRadius: 27,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="search" size={24} color="inkSecondary" />
        </Glass>
      </View>
    )
  return (
    <Glass
      style={{
        height: stripHeight,
        borderRadius: stripHeight / 2,
        justifyContent: 'center',
      }}
    >
      <Strip vm={vm} />
    </Glass>
  )
}

/**
 * A page of strip specimens, each with what it is and when it appears.
 * @returns Board.
 */
function StripBoard({
  title,
  note,
  list,
}: {
  readonly title: string
  readonly note: string
  readonly list: readonly Specimen[]
}) {
  const insets = useSafeAreaInsets()
  const s = useSpace()
  const { colors } = useTheme()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{
        paddingTop: insets.top + s('space4'),
        paddingHorizontal: 16,
        paddingBottom: insets.bottom + s('space6'),
      }}
    >
      <View style={{ paddingHorizontal: 4 }}>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        <Text variant="footnote" color="inkSecondary" style={{ marginTop: 2 }}>
          {note}
        </Text>
      </View>
      {list.map((sp) => (
        <View
          key={sp.title}
          style={{ marginTop: s('space6'), gap: s('space2') }}
        >
          <View style={{ paddingHorizontal: 4 }}>
            <Text variant="name">{sp.title}</Text>
            <Text variant="caption" color="inkSecondary">
              {sp.note}
            </Text>
          </View>
          <StripCapsule vm={sp.vm} placement={sp.placement} />
        </View>
      ))}
    </ScrollView>
  )
}

/**
 * 日々 with the strip playing its beats in a loop: 前の食事 → 残しました (ink stamp) →
 * しるしの印を押す (red stamp) → はじめての種類 → いまの食事. Drawn with motion on, unlike the other
 * frames, so the pressing of the stamps can be seen.
 * @returns Live strip on 日々.
 */
function StripBeatsLoop({ states }: { readonly states: readonly MockState[] }) {
  const outer = useTheme()
  const [i, setI] = useState(0)
  const durations = [1800, 1900, 2100, 2300, 2600]
  useEffect(() => {
    const t = setTimeout(
      () => setI((n) => (n + 1) % states.length),
      durations[i] ?? 2000,
    )
    return () => clearTimeout(t)
  })
  const state = states[i] ?? states[0]
  if (!state) return null
  return (
    <View style={{ flex: 1 }}>
      <DaysScreen vm={selectDays(state)} />
      <ThemeProvider
        appearance={outer.appearance}
        textScale={outer.textScale}
        highContrast={outer.highContrast}
        reduceMotion={false}
      >
        <ChromeStandIn strip={<Strip vm={selectStrip(state)} />} />
      </ThemeProvider>
    </View>
  )
}

/**
 * The head of the strip repeating a keep: the prints at rest, then a new print landing first,
 * the earlier ones shifting and the date stamp pressed beside them. Motion is on in this frame.
 * @returns Capsules on a board.
 */
function LandingLoop({ state }: { readonly state: MockState }) {
  const outer = useTheme()
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const [n, setN] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setN((x) => x + 1), n % 2 === 0 ? 1400 : 2200)
    return () => clearTimeout(t)
  })
  const rest = selectStrip(state)
  const before = rest.type === 'idle' ? rest.thumbs : []
  const landed = selectStrip(play(state, [keepSecond]))
  const after = landed.type === 'kept' ? [...landed.thumbs].reverse() : []
  const keptNow = n % 2 === 1
  return (
    <ThemeProvider
      appearance={outer.appearance}
      textScale={outer.textScale}
      highContrast={outer.highContrast}
      reduceMotion={false}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: outer.colors.paper,
          paddingTop: insets.top + s('space6'),
          paddingHorizontal: 16,
          gap: s('space6'),
        }}
      >
        <Text variant="title" accessibilityRole="header">
          撮った一枚が置かれる
        </Text>
        {(['regular', 'inline'] as const).map((placement) => (
          <View key={placement} style={{ gap: s('space2') }}>
            <Text variant="caption" color="inkSecondary">
              {placement === 'regular' ? 'タブバーの上' : '縮んだとき'}
            </Text>
            <Glass
              style={{
                height: stripHeight,
                borderRadius: stripHeight / 2,
                justifyContent: 'center',
                paddingLeft: 10,
                alignSelf: placement === 'regular' ? 'stretch' : 'flex-start',
                paddingRight: 16,
              }}
            >
              <StripPrints
                prints={keptNow ? after : before}
                visible={placement === 'regular' ? 2 : 1}
                kept={
                  keptNow ? { date: today, trigger: `landing-${n}` } : undefined
                }
              />
            </Glass>
          </View>
        ))}
      </View>
    </ThemeProvider>
  )
}

/* ------------------------------------------------------------------ entries */

const today = stampDate(new Date('2026-11-29T13:05'))

const quietSpecimens = (s: MockState): Specimen[] => [
  {
    title: 'いまの食事',
    note: '次に撮ると同じ食事に入るとき。店名、時刻、最後の2品',
    vm: selectStrip(settled(s)),
  },
  {
    title: '前の食事',
    note: 'いまの食事がないとき。次に撮ると新しい食事になる',
    vm: selectStrip(s),
  },
  {
    title: '写真のない品',
    note: '札は小さいので、名前の最初の 1 字を印のように置く',
    vm: selectStrip(withSlip(s)),
  },
  {
    title: '縮んだとき',
    note: 'スクロールするとタブバーの間に入る。1枚と店名、カメラは残る',
    vm: selectStrip(settled(s)),
    placement: 'inline',
  },
  {
    title: 'まだ記録がない',
    note: 'はじめて開いたとき。カメラのボタンへ案内する',
    vm: { type: 'empty' },
  },
]

const beatSpecimens = (s: MockState): Specimen[] => [
  {
    title: '1. 残しました',
    note: '撮った画面に戻った瞬間。墨の日付印が押され、軽く1回振動する',
    vm: selectStrip(kept(s)),
  },
  {
    title: '2. しるしを獲得',
    note: '次の一拍。朱の印を同じ位置に押し替え、少し重く振動する。いくつもなら1つずつ',
    vm: selectStrip(unlocked(s)),
  },
  {
    title: '3. はじめての種類',
    note: '同じ一拍で 1 行。行の頭は「はじめて」',
    vm: selectStrip(firstKind(s)),
  },
  {
    title: '2品目からは短く',
    note: '同じ食事の2回目から。店名を外し、会食の最中に目立たない',
    vm: selectStrip(second(s)),
  },
]

const keptVariants = (s: MockState): Specimen[] => [
  {
    title: '食事の写真',
    note: 'メニュー、看板、レシートを撮ったとき。品にせず、ラベルで知らせる',
    vm: {
      type: 'kept',
      title: '食事の写真',
      stampDate: today,
      short: false,
      thumbs: [],
    },
  },
  {
    title: '写真からまとめて',
    note: '確認 (複数枚) で残したとき',
    vm: {
      type: 'kept',
      title: '写真から4件',
      stampDate: today,
      short: false,
      thumbs: [],
    },
  },
  {
    title: '長い店名 (残しました)',
    note: '店名は 1 行で切る。全文は帯を押したシートで読む',
    vm: selectStrip(withLongShop(kept(s))),
  },
  {
    title: '長い店名 (いまの食事)',
    note: '時刻は切らずに残す',
    vm: selectStrip(withLongShop(settled(s))),
  },
]

/** Notifications HINAMI sends (the words are the current draft). */
const pushes = [
  {
    id: 'friend-meal',
    title: '千夏さん',
    body: 'カフェ ことり での食事をシェアしました',
    time: '1 時間前',
  },
  {
    id: 'stamp',
    title: 'けんじさん',
    body: '而今 純米吟醸 に、スタンプを送ってくれました',
    time: '2 時間前',
  },
  {
    id: 'message',
    title: '涼子さん',
    body: 'どこのお店？',
    time: '昨日',
  },
  {
    id: 'friend',
    title: '友だちになりました',
    body: 'けんじさんと友だちになりました。食事をシェアし合えます',
    time: '昨日',
  },
  {
    id: 'notice',
    title: 'HINAMI からのお知らせ',
    body: '写真のない品が見やすくなりました',
    time: '11月27日',
  },
] as const

/** Camera frames use the white status bar. */
const cameraEntry = {
  area: 'record',
  lightStatus: true,
} as const

/** Screens of the record area: the strip, the camera, the confirm card and the sheets. */
const screens: readonly GalleryEntry[] = [
  /* ---- strip ---- */
  {
    id: 'strip',
    area: 'record',
    title: 'いまの食事の帯 (ふだん)',
    note: 'タブバーのすぐ上。どちらの状態かを文字で書く。右の金のボタンで撮る、長押しで写真なし',
    variants: ['light', 'dark', 'large'],
    render: (s) => (
      <StripBoard
        title="いまの食事の帯"
        note="OS のガラスの帯 (iOS 26 の BottomAccessory)。中身だけを HINAMI が描く"
        list={quietSpecimens(s)}
      />
    ),
  },
  {
    id: 'kept-beats',
    area: 'record',
    title: '残したあとの帯 (一拍ずつ)',
    note: '残しました → しるしを獲得 → はじめての種類。タップは増やさない。帯を押すと、いまの食事のシート',
    variants: ['light', 'dark', 'large'],
    render: (s) => (
      <StripBoard
        title="残したあとの一拍"
        note="印は同じ位置に押し替え、目を動かさない。動きを減らす設定ではフェードだけ"
        list={beatSpecimens(s)}
      />
    ),
  },
  {
    id: 'kept-variants',
    area: 'record',
    title: '残したあとの帯 (食事の写真・まとめて・長い店名)',
    note: '食事の写真はラベルで、写真からまとめて残したときは件数で知らせる',
    variants: ['light', 'dark', 'large'],
    render: (s) => (
      <StripBoard
        title="残しましたの言い分け"
        note="同じ墨の印に、何を残したかを添える"
        list={keptVariants(s)}
      />
    ),
  },
  {
    id: 'kept',
    area: 'record',
    title: '元の画面の帯に「残しました」',
    note: 'シャッターのあと、撮った写真は飛ぶ間に正方形のプリントになり、帯の先頭の札として置かれる。前の札は1つずれ、0.08秒あとに脇へ墨の日付印が押される。画面は移らない',
    tab: 'days',
    state: kept,
    render: (s) => <DaysScreen vm={selectDays(s)} />,
  },
  {
    id: 'kept-loop',
    area: 'record',
    title: '帯の一拍 (動き)',
    note: 'この枠だけ動きを付けて繰り返す。前の食事 → 残しました → しるしを獲得 → はじめての種類 → いまの食事',
    variants: ['light', 'dark'],
    render: (s) => (
      <StripBeatsLoop
        states={[s, kept(s), unlocked(s), firstKind(s), settled(s)]}
      />
    ),
  },

  {
    id: 'kept-landing',
    area: 'record',
    title: '撮った一枚が帯に置かれる (動き)',
    note: '帯の先頭の札の部品。新しいプリントが先頭に置かれ、前の札が1つずれ (入らない札は抜ける)、0.08秒あとに墨の日付印が押される。カメラは帯の先頭の札の位置を測って、そこへ飛ばす',
    variants: ['light', 'dark'],
    render: (s) => <LandingLoop state={settled(s)} />,
  },

  /* ---- meal sheet ---- */
  {
    id: 'meal-sheet',
    area: 'record',
    title: 'いまの食事のシート (残した直後)',
    note: '帯を押すと開く。直す (残すときの画面)、前にも、獲得したしるし、品を足す。取り消すは、いまの食事の間だけここに出す',
    state: unlocked,
    wide: (s) => {
      const vm = selectMealSheet(s)
      return (
        <MealSheetBeside state={s} mealId={vm?.mealId}>
          {vm ? (
            <MealSheet
              vm={vm}
              onEdit={noop}
              onAddItem={noop}
              onUndo={noop}
              onPrevious={noop}
              onOpenMeal={noop}
            />
          ) : null}
        </MealSheetBeside>
      )
    },
    render: (s) => {
      const vm = selectMealSheet(s)
      return (
        <OverSheet state={s} detent={0.62}>
          {vm ? (
            <MealSheet
              vm={vm}
              onEdit={noop}
              onAddItem={noop}
              onUndo={noop}
              onPrevious={noop}
              onOpenMeal={noop}
            />
          ) : null}
        </OverSheet>
      )
    },
  },
  {
    id: 'meal-sheet-older',
    area: 'record',
    title: 'いまの食事のシート (前の食事)',
    note: '時間が経ち、帯が「前の食事」に替わったあと。取り消すは出さず、食事の詳細から確かめて消す',
    wide: (s) => {
      const vm = selectMealSheet(s)
      return (
        <MealSheetBeside state={s} mealId={vm?.mealId}>
          {vm ? (
            <MealSheet
              vm={vm}
              onEdit={noop}
              onAddItem={noop}
              onOpenMeal={noop}
            />
          ) : null}
        </MealSheetBeside>
      )
    },
    render: (s) => {
      const vm = selectMealSheet(s)
      return (
        <OverSheet state={s} detent={0.62}>
          {vm ? (
            <MealSheet
              vm={vm}
              onEdit={noop}
              onAddItem={noop}
              onOpenMeal={noop}
            />
          ) : null}
        </OverSheet>
      )
    },
  },
  {
    id: 'meal-sheet-first',
    area: 'record',
    fresh: true,
    title: 'いまの食事のシート (はじめての1品)',
    note: '記録が1つだけのとき。しるしも前にもまだないので、品と直す・品を足す・取り消すだけが静かに並ぶ',
    variants: ['light', 'dark', 'large'],
    state: firstEver,
    wide: (s) => {
      const vm = selectMealSheet(s)
      return (
        <MealSheetBeside state={s} mealId={vm?.mealId}>
          {vm ? (
            <MealSheet vm={vm} onEdit={noop} onAddItem={noop} onUndo={noop} />
          ) : null}
        </MealSheetBeside>
      )
    },
    render: (s) => {
      const vm = selectMealSheet(s)
      return (
        <OverSheet state={s} detent={0.62}>
          {vm ? (
            <MealSheet vm={vm} onEdit={noop} onAddItem={noop} onUndo={noop} />
          ) : null}
        </OverSheet>
      )
    },
  },
  {
    id: 'meal-sheet-long',
    area: 'record',
    title: 'いまの食事のシート (長い店名)',
    note: '帯で切れた店名は、ここで全文を読む',
    variants: ['light', 'large'],
    state: (s) => withLongShop(second(s)),
    wide: (s) => {
      const vm = selectMealSheet(s)
      return (
        <MealSheetBeside state={s} mealId={vm?.mealId}>
          {vm ? (
            <MealSheet vm={vm} onEdit={noop} onAddItem={noop} onUndo={noop} />
          ) : null}
        </MealSheetBeside>
      )
    },
    render: (s) => {
      const vm = selectMealSheet(s)
      return (
        <OverSheet state={s} detent={0.62}>
          {vm ? (
            <MealSheet vm={vm} onEdit={noop} onAddItem={noop} onUndo={noop} />
          ) : null}
        </OverSheet>
      )
    },
  },

  /* ---- camera ---- */
  {
    ...cameraEntry,
    id: 'camera',
    title: 'カメラ',
    note: 'いつも暗い。3:4 のファインダーに、アルバムの写真の角のような印。上にどの食事に入るか、左下に写真から、右下に写真なし、× は右上',
    wide: (s) => (
      <CameraSpread
        vm={selectCamera(s)}
        onClose={noop}
        onLibrary={noop}
        onNoPhoto={noop}
      />
    ),
    render: (s) => (
      <CameraScreen
        vm={selectCamera(s)}
        onClose={noop}
        onLibrary={noop}
        onNoPhoto={noop}
      />
    ),
  },
  {
    ...cameraEntry,
    id: 'camera-at-place',
    title: 'カメラ (店のシートの「ここで残す」から)',
    note: '店を選んでから開いたとき。上の札に、その店の新しい食事に入ることを出す。いまの食事が同じ店なら、そこに入る',
    variants: ['light'],
    wide: (s) => (
      <CameraSpread
        vm={selectCamera(s, {
          place: {
            type: 'shop',
            shopId: 'hikari',
            name: '麺屋 ひかり',
            area: '荻窪',
          },
        })}
        onClose={noop}
        onLibrary={noop}
        onNoPhoto={noop}
      />
    ),
    render: (s) => (
      <CameraScreen
        vm={selectCamera(s, {
          place: {
            type: 'shop',
            shopId: 'hikari',
            name: '麺屋 ひかり',
            area: '荻窪',
          },
        })}
        onClose={noop}
        onLibrary={noop}
        onNoPhoto={noop}
      />
    ),
  },
  {
    ...cameraEntry,
    id: 'camera-current',
    title: 'カメラ (いまの食事に入る)',
    note: '同じ食事が続くとき。上の帯と同じ札と店名で、どこに入るかを見せる',
    variants: ['light', 'large'],
    state: settled,
    // Two prints already pasted on the page (the second record of the same meal).
    wide: (s) => (
      <CameraSpread
        vm={selectCamera(play(s, [keepSecond]))}
        onClose={noop}
        onLibrary={noop}
        onNoPhoto={noop}
      />
    ),
    render: (s) => (
      <CameraScreen
        vm={selectCamera(s)}
        onClose={noop}
        onLibrary={noop}
        onNoPhoto={noop}
      />
    ),
  },
  {
    ...cameraEntry,
    id: 'os-settings',
    title: 'カメラ (許可がないとき)',
    note: '断ったあとに開いたとき。その場で OS の設定へ案内し、写真から・写真なしはそのまま使える',
    variants: ['light', 'large'],
    wide: (s) => (
      <CameraSpread
        vm={selectCamera(s, { permission: 'denied' })}
        onClose={noop}
        onLibrary={noop}
        onNoPhoto={noop}
        onSettings={noop}
      />
    ),
    render: (s) => (
      <CameraScreen
        vm={selectCamera(s, { permission: 'denied' })}
        onClose={noop}
        onLibrary={noop}
        onNoPhoto={noop}
        onSettings={noop}
      />
    ),
  },
  {
    ...cameraEntry,
    id: 'name-photo',
    title: '名前を読む写真を撮る',
    note: '残すときの画面から。ラベル・札・包装の2枚目。枠の印を内側に寄せ、品は1つのまま',
    variants: ['light', 'large'],
    state: kept,
    wide: (s) => (
      <CameraSpread
        vm={selectNamePhotoCamera(
          s,
          { type: 'item', itemId: lastKeptId(s) },
          {},
        )}
        onClose={noop}
        onLibrary={noop}
      />
    ),
    render: (s) => (
      <CameraScreen
        vm={selectNamePhotoCamera(
          s,
          { type: 'item', itemId: lastKeptId(s) },
          {},
        )}
        onClose={noop}
        onLibrary={noop}
      />
    ),
  },

  /* ---- picker and confirm ---- */
  {
    id: 'picker',
    area: 'record',
    title: '写真の選択 (OS)',
    note: 'OS の画面の代わり (ボタンの位置は OS が決める)。HINAMI で残した写真は外して見せる。1枚なら残すときの画面、何枚もなら確認 (複数枚)',
    variants: ['light', 'dark'],
    wide: (s) => (
      <PickerSpread
        vm={selectPicker(s, ['curry2', 'laksa'])}
        onClose={noop}
        onDone={noop}
      />
    ),
    render: (s) => (
      <OverCard state={s}>
        <PickerScreen
          vm={selectPicker(s, ['curry2', 'laksa'])}
          onClose={noop}
          onDone={noop}
        />
      </OverCard>
    ),
  },
  {
    id: 'confirm',
    area: 'record',
    title: '残すときの画面 (撮って残した品)',
    note: 'シートの「直す」から。写真は撮ったまま、下にアルバムのような日時。名前を読む写真の空き枠、一緒に写っているもの、種類・場所・シェア、メモ',
    state: kept,
    wide: (s) => {
      const vm = selectConfirm(s, lastKeptId(s))
      return vm ? (
        <ConfirmSpread
          vm={vm}
          onClose={noop}
          onDone={noop}
          onMeal={noop}
          onKind={noop}
          onPlace={noop}
          onShare={noop}
        />
      ) : null
    },
    render: (s) => {
      const vm = selectConfirm(s, lastKeptId(s))
      return vm ? (
        <OverCard state={s}>
          <ConfirmScreen
            vm={vm}
            onClose={noop}
            onDone={noop}
            onMeal={noop}
            onKind={noop}
            onPlace={noop}
            onShare={noop}
          />
        </OverCard>
      ) : null
    },
  },
  {
    id: 'confirm-area',
    area: 'record',
    title: '残すときの画面 (店の候補が複数)',
    note: 'ビルの中など。店を決め打ちせず「道玄坂 · 候補4件」。券売機の写真から読めた名前を候補に出す',
    variants: ['light', 'dark', 'large'],
    state: withRecordDemo,
    wide: (s) => {
      const vm = selectConfirm(s, 'demo-ramen', { added: ['ビール'] })
      return vm ? (
        <ConfirmSpread
          vm={vm}
          onClose={noop}
          onDone={noop}
          onMeal={noop}
          onKind={noop}
          onPlace={noop}
          onShare={noop}
        />
      ) : null
    },
    render: (s) => {
      const vm = selectConfirm(s, 'demo-ramen', { added: ['ビール'] })
      return vm ? (
        <OverCard state={s}>
          <ConfirmScreen
            vm={vm}
            onClose={noop}
            onDone={noop}
            onMeal={noop}
            onKind={noop}
            onPlace={noop}
            onShare={noop}
          />
        </OverCard>
      ) : null
    },
  },
  {
    id: 'confirm-second',
    area: 'record',
    title: '残すときの画面 (同じ食事 · 2品目、前にも)',
    note: '前の品の店が最初から入る。同じ名前を前にも残していれば、時期と気持ちと何度目か',
    variants: ['light', 'dark'],
    state: second,
    wide: (s) => {
      const vm = selectConfirm(s, lastKeptId(s), {
        namePhoto: 'paperCup',
      })
      return vm ? (
        <ConfirmSpread
          vm={vm}
          onClose={noop}
          onDone={noop}
          onMeal={noop}
          onKind={noop}
          onPlace={noop}
          onShare={noop}
          onPrevious={noop}
        />
      ) : null
    },
    render: (s) => {
      const vm = selectConfirm(s, lastKeptId(s), {
        namePhoto: 'paperCup',
      })
      return vm ? (
        <OverCard state={s}>
          <ConfirmScreen
            vm={vm}
            onClose={noop}
            onDone={noop}
            onMeal={noop}
            onKind={noop}
            onPlace={noop}
            onShare={noop}
            onPrevious={noop}
          />
        </OverCard>
      ) : null
    },
  },
  {
    id: 'confirm-home',
    area: 'record',
    title: '残すときの画面 (家で、買ってきたもの)',
    note: '家の記録に、買った店を選んだあと。「買ってきた」を添え、食事は家のまま',
    variants: ['light', 'dark', 'large'],
    state: withRecordDemo,
    wide: (s) => {
      const vm = selectConfirm(s, 'demo-toast', {
        place: {
          type: 'shop',
          shopId: 'komugi',
          name: 'ベーカリー こむぎ堂',
          bought: true,
        },
      })
      return vm ? (
        <ConfirmSpread
          vm={vm}
          onClose={noop}
          onDone={noop}
          onMeal={noop}
          onKind={noop}
          onPlace={noop}
          onShare={noop}
        />
      ) : null
    },
    render: (s) => {
      const vm = selectConfirm(s, 'demo-toast', {
        place: {
          type: 'shop',
          shopId: 'komugi',
          name: 'ベーカリー こむぎ堂',
          bought: true,
        },
      })
      return vm ? (
        <OverCard state={s}>
          <ConfirmScreen
            vm={vm}
            onClose={noop}
            onDone={noop}
            onMeal={noop}
            onKind={noop}
            onPlace={noop}
            onShare={noop}
          />
        </OverCard>
      ) : null
    },
  },
  {
    id: 'confirm-pending',
    area: 'record',
    title: '残すときの画面 (判定中・電波がない)',
    note: '残した直後に開いたとき、電波がないとき。保存は先に済み、種類と店はあとからそっと入る',
    variants: ['light', 'dark'],
    state: kept,
    wide: (s) => {
      const vm = selectConfirm(s, lastKeptId(s), {}, { ai: 'offline' })
      return vm ? (
        <ConfirmSpread
          vm={vm}
          onClose={noop}
          onDone={noop}
          onMeal={noop}
          onKind={noop}
          onPlace={noop}
        />
      ) : null
    },
    render: (s) => {
      const vm = selectConfirm(s, lastKeptId(s), {}, { ai: 'offline' })
      return vm ? (
        <OverCard state={s}>
          <ConfirmScreen
            vm={vm}
            onClose={noop}
            onDone={noop}
            onMeal={noop}
            onKind={noop}
            onPlace={noop}
          />
        </OverCard>
      ) : null
    },
  },
  {
    id: 'confirm-ai-off',
    area: 'record',
    title: '残すときの画面 (写真を AI に送らない設定)',
    note: '設定で止めた人の画面。写真は読み取らず、種類は自分で選ぶ。名前の候補も出さない。はじめての1品も、ようこそで同意を済ませているので、ふだんは撮ってすぐ読み取る',
    variants: ['light', 'dark'],
    state: aiOffShot,
    wide: (s) => {
      const vm = selectConfirm(s, lastKeptId(s), {}, { ai: 'off' })
      return vm ? (
        <ConfirmSpread
          vm={vm}
          onClose={noop}
          onDone={noop}
          onMeal={noop}
          onKind={noop}
          onPlace={noop}
        />
      ) : null
    },
    render: (s) => {
      const vm = selectConfirm(s, lastKeptId(s), {}, { ai: 'off' })
      return vm ? (
        <OverCard state={s}>
          <ConfirmScreen
            vm={vm}
            onClose={noop}
            onDone={noop}
            onMeal={noop}
            onKind={noop}
            onPlace={noop}
          />
        </OverCard>
      ) : null
    },
  },
  {
    id: 'confirm-picked',
    area: 'record',
    title: '残すときの画面 (写真から1枚)',
    note: '写真を1枚選んだとき。写真の日時と場所を使う。残すまで記録にならず、× は確かめてからやめる',
    variants: ['light', 'dark', 'large'],
    wide: (s) => {
      const vm = selectPickedConfirm(s, 'curry2', {
        memo: 'チキンとキーマのあいがけ',
      })
      return vm ? (
        <ConfirmSpread
          vm={vm}
          onClose={noop}
          onDone={noop}
          onMeal={noop}
          onKind={noop}
          onPlace={noop}
          onShare={noop}
        />
      ) : null
    },
    render: (s) => {
      const vm = selectPickedConfirm(s, 'curry2', {
        memo: 'チキンとキーマのあいがけ',
      })
      return vm ? (
        <OverCard state={s}>
          <ConfirmScreen
            vm={vm}
            onClose={noop}
            onDone={noop}
            onMeal={noop}
            onKind={noop}
            onPlace={noop}
            onShare={noop}
          />
        </OverCard>
      ) : null
    },
  },
  {
    id: 'confirm-sparse',
    area: 'record',
    fresh: true,
    title: '残すときの画面 (分からないことが多いとき)',
    note: '位置のない写真で、種類も判定できなかったとき。友だちもまだいない。空欄にせず、選べることと、選ばなくても残ることを書く',
    variants: ['light', 'dark'],
    state: freshStart,
    wide: (s) => {
      const vm = selectPickedConfirm(s, 'steak', {}, false, {
        noFriends: true,
      })
      return vm ? (
        <ConfirmSpread
          vm={vm}
          onClose={noop}
          onDone={noop}
          onMeal={noop}
          onKind={noop}
          onPlace={noop}
        />
      ) : null
    },
    render: (s) => {
      const vm = selectPickedConfirm(s, 'steak', {}, false, {
        noFriends: true,
      })
      return vm ? (
        <OverCard state={s}>
          <ConfirmScreen
            vm={vm}
            onClose={noop}
            onDone={noop}
            onMeal={noop}
            onKind={noop}
            onPlace={noop}
          />
        </OverCard>
      ) : null
    },
  },
  {
    id: 'confirm-close',
    area: 'record',
    title: '× で閉じる (メモを書いていたとき)',
    note: '撮って残した品は、ふだんはそのまま閉じる (記録は残る)。メモを書きかけたときだけ確かめる',
    variants: ['light', 'dark', 'large'],
    state: kept,
    wide: (s) => {
      const vm = selectConfirm(s, lastKeptId(s), {
        memo: 'ジャムトースト\n苺のジャムが、少し酸っぱくて好き',
      })
      const dialog = closeDialogFor('kept', true)
      return vm ? (
        <ConfirmSpread
          vm={vm}
          dialog={dialog}
          onClose={noop}
          onDone={noop}
          onKind={noop}
          onPlace={noop}
          onMeal={noop}
        />
      ) : null
    },
    render: (s) => {
      const vm = selectConfirm(s, lastKeptId(s), {
        memo: 'ジャムトースト\n苺のジャムが、少し酸っぱくて好き',
      })
      const dialog = closeDialogFor('kept', true)
      return vm ? (
        <OverCard state={s}>
          <ConfirmScreen
            vm={vm}
            dialog={dialog}
            onClose={noop}
            onDone={noop}
            onKind={noop}
            onPlace={noop}
            onMeal={noop}
          />
        </OverCard>
      ) : null
    },
  },
  {
    id: 'confirm-multi',
    area: 'record',
    title: '確認 (複数枚)',
    note: '写真を何枚も選んで追加したとき。日時と場所で食事ごとにまとめ、場所は食事ごとに、種類は一覧の中で直す。品を押すと残すときの画面',
    wide: (s) => (
      <MultiConfirmSpread
        vm={selectMultiConfirm(
          s,
          ['curry2', 'laksa', 'cocktail', 'fruit', 'steak'],
          {},
          ['steak'],
        )}
        openKey="curry2"
        open={selectPickedConfirm(s, 'curry2', {}, true)}
        onClose={noop}
        onKeep={noop}
        onItem={noop}
        onKind={noop}
        onPlace={noop}
        onToggle={noop}
        onOpenKind={noop}
        onOpenPlace={noop}
      />
    ),
    render: (s) => (
      <OverCard state={s}>
        <MultiConfirmScreen
          vm={selectMultiConfirm(
            s,
            ['curry2', 'laksa', 'cocktail', 'fruit', 'steak'],
            {},
            ['steak'],
          )}
          onClose={noop}
          onKeep={noop}
          onItem={noop}
          onKind={noop}
          onPlace={noop}
          onToggle={noop}
        />
      </OverCard>
    ),
  },

  /* ---- no photo ---- */
  {
    id: 'no-photo',
    area: 'record',
    title: '写真なしで残す',
    note: 'カメラのボタンの長押しから (カメラは開かない)。空いた写真の枠に、名前を入れるとその名前が組まれる (札という言葉は画面に出さない)。名前か種類のどちらかで残せる',
    wide: (s) => (
      <NoPhotoSpread
        vm={selectNoPhoto(s, '')}
        onClose={noop}
        onKeep={noop}
        onKind={noop}
        onPlace={noop}
        onTime={noop}
      />
    ),
    render: (s) => (
      <OverCard state={s}>
        <NoPhotoScreen
          vm={selectNoPhoto(s, '')}
          onClose={noop}
          onKeep={noop}
          onKind={noop}
          onPlace={noop}
          onTime={noop}
        />
      </OverCard>
    ),
  },
  {
    id: 'no-photo-filled',
    area: 'record',
    title: '写真なしで残す (名前から種類と前にも)',
    note: '名前を入れると、AI が種類を推し、前にも残していれば「前にも」を出す',
    variants: ['light', 'dark'],
    wide: (s) => (
      <NoPhotoSpread
        vm={selectNoPhoto(s, '而今 純米吟醸')}
        onClose={noop}
        onKeep={noop}
        onKind={noop}
        onPlace={noop}
        onTime={noop}
        onPrevious={noop}
      />
    ),
    render: (s) => (
      <OverCard state={s}>
        <NoPhotoScreen
          vm={selectNoPhoto(s, '而今 純米吟醸')}
          onClose={noop}
          onKeep={noop}
          onKind={noop}
          onPlace={noop}
          onTime={noop}
          onPrevious={noop}
        />
      </OverCard>
    ),
  },
  {
    id: 'no-photo-long',
    area: 'record',
    title: '写真なしで残す (長い名前)',
    note: '長い名前も札に収める (札の文字を小さくして 3 行まで)',
    variants: ['light', 'large'],
    wide: (s) => (
      <NoPhotoSpread
        vm={selectNoPhoto(s, longItemName)}
        onClose={noop}
        onKeep={noop}
        onKind={noop}
        onPlace={noop}
        onTime={noop}
      />
    ),
    render: (s) => (
      <OverCard state={s}>
        <NoPhotoScreen
          vm={selectNoPhoto(s, longItemName)}
          onClose={noop}
          onKeep={noop}
          onKind={noop}
          onPlace={noop}
          onTime={noop}
        />
      </OverCard>
    ),
  },

  /* ---- sheets ---- */
  {
    id: 'place-sheet',
    area: 'record',
    title: '場所を選ぶ',
    note: '「ここで食べた」と「買ってきたもの」に分ける。候補は近さ、行ったことがあるか、種類と業種が合うかで並ぶ',
    state: withRecordDemo,
    wide: (s) =>
      besideConfirm(
        selectConfirm(s, 'demo-ramen', { added: ['ビール'] }),
        <PlaceSheet
          vm={selectPlaceSheet(
            s,
            { type: 'item', itemId: 'demo-ramen' },
            {},
            '',
          )}
          onChoose={noop}
          onSearchBought={noop}
        />,
      ),
    render: (s) => (
      <OverSheet state={s} detent={largeDetent}>
        <PlaceSheet
          onClose={noop}
          vm={selectPlaceSheet(
            s,
            { type: 'item', itemId: 'demo-ramen' },
            {},
            '',
          )}
          onChoose={noop}
          onSearchBought={noop}
        />
      </OverSheet>
    ),
  },
  {
    id: 'place-sheet-home',
    area: 'record',
    title: '場所を選ぶ (家で撮った)',
    note: '家の記録は店の候補を出さない。買ってきたものには、家の近くの店を種類に合う順で',
    variants: ['light', 'dark', 'large'],
    state: withRecordDemo,
    wide: (s) =>
      besideConfirm(
        selectConfirm(s, 'demo-toast'),
        <PlaceSheet
          vm={selectPlaceSheet(
            s,
            { type: 'item', itemId: 'demo-toast' },
            {},
            '',
          )}
          onChoose={noop}
          onSearchBought={noop}
        />,
      ),
    render: (s) => (
      <OverSheet state={s} detent={largeDetent}>
        <PlaceSheet
          onClose={noop}
          vm={selectPlaceSheet(
            s,
            { type: 'item', itemId: 'demo-toast' },
            {},
            '',
          )}
          onChoose={noop}
          onSearchBought={noop}
        />
      </OverSheet>
    ),
  },
  {
    id: 'place-sheet-no-location',
    area: 'record',
    title: '場所を選ぶ (位置がない)',
    note: '受け取った写真、スクリーンショット、位置情報がオフのとき。検索だけにし、OS の設定へ案内する',
    variants: ['light', 'dark'],
    wide: (s) =>
      besideConfirm(
        selectPickedConfirm(s, 'steak'),
        <PlaceSheet
          vm={selectPlaceSheet(
            s,
            { type: 'picked', photoKey: 'steak' },
            {},
            '',
          )}
          onChoose={noop}
          onSearchBought={noop}
          onSettings={noop}
        />,
      ),
    render: (s) => (
      <OverSheet state={s} detent={largeDetent}>
        <PlaceSheet
          onClose={noop}
          vm={selectPlaceSheet(
            s,
            { type: 'picked', photoKey: 'steak' },
            {},
            '',
          )}
          onChoose={noop}
          onSearchBought={noop}
          onSettings={noop}
        />
      </OverSheet>
    ),
  },
  {
    id: 'kind-sheet',
    area: 'record',
    title: '種類を選ぶ',
    note: 'よく残す種類と、運営が持つ一覧 (大分類ごと)。一覧にないものは、各大分類の「その他」へ',
    state: kept,
    wide: (s) =>
      besideConfirm(
        selectConfirm(s, lastKeptId(s)),
        <KindSheet
          vm={selectKindSheet(
            s,
            { type: 'item', itemId: lastKeptId(s) },
            {},
            '',
          )}
          onChoose={noop}
        />,
      ),
    render: (s) => (
      <OverSheet state={s} detent={largeDetent}>
        <KindSheet
          onClose={noop}
          vm={selectKindSheet(
            s,
            { type: 'item', itemId: lastKeptId(s) },
            {},
            '',
          )}
          onChoose={noop}
        />
      </OverSheet>
    ),
  },
  {
    id: 'kind-sheet-search',
    area: 'record',
    title: '種類を選ぶ (細かい種類で探す)',
    note: '「醤油」と打つと、細かい種類からラーメンが見つかる。順位は種類ごとに1つのまま',
    variants: ['light', 'dark'],
    wide: (s) =>
      besideNoPhoto(
        s,
        <KindSheet
          vm={selectKindSheet(s, { type: 'noPhoto' }, {}, '醤油')}
          onChoose={noop}
        />,
      ),
    render: (s) => (
      <OverSheet state={s} detent={largeDetent}>
        <KindSheet
          onClose={noop}
          vm={selectKindSheet(s, { type: 'noPhoto' }, {}, '醤油')}
          onChoose={noop}
        />
      </OverSheet>
    ),
  },
  {
    id: 'kind-sheet-none',
    area: 'record',
    title: '種類を選ぶ (一覧にない)',
    note: '一覧にない言葉のとき。新しい種類は作らず、近い大分類の「その他」に入れる',
    variants: ['light', 'large'],
    wide: (s) =>
      besideNoPhoto(
        s,
        <KindSheet
          vm={selectKindSheet(s, { type: 'noPhoto' }, {}, 'ガレット')}
          onChoose={noop}
        />,
      ),
    render: (s) => (
      <OverSheet state={s} detent={largeDetent}>
        <KindSheet
          onClose={noop}
          vm={selectKindSheet(s, { type: 'noPhoto' }, {}, 'ガレット')}
          onChoose={noop}
        />
      </OverSheet>
    ),
  },
  {
    id: 'kind-sheet-first',
    area: 'record',
    title: '種類を選ぶ (はじめのうち)',
    note: 'まだよく残す種類がないとき。並ぶ時期をひと言で伝え、一覧はそのまま',
    variants: ['light', 'dark'],
    state: freshStart,
    wide: (s) =>
      besideNoPhoto(
        s,
        <KindSheet
          vm={selectKindSheet(s, { type: 'noPhoto' }, {}, '')}
          onChoose={noop}
        />,
      ),
    render: (s) => (
      <OverSheet state={s} detent={largeDetent}>
        <KindSheet
          onClose={noop}
          vm={selectKindSheet(s, { type: 'noPhoto' }, {}, '')}
          onChoose={noop}
        />
      </OverSheet>
    ),
  },
  {
    id: 'split-sheet',
    area: 'record',
    title: '食事の分け直し',
    note: '残すときの画面の「同じ食事 · 2品目」から。家で朝と昼を食べたときなど、場所で分けられないとき',
    variants: ['light', 'dark', 'large'],
    state: withRecordDemo,
    wide: (s) =>
      besideConfirm(
        selectConfirm(s, 'demo-pasta'),
        <SplitSheet
          vm={selectSplitSheet(s, { type: 'item', itemId: 'demo-pasta' }, {})}
          onChoose={noop}
        />,
      ),
    render: (s) => (
      <OverSheet state={s} detent={0.46}>
        <SplitSheet
          onClose={noop}
          vm={selectSplitSheet(s, { type: 'item', itemId: 'demo-pasta' }, {})}
          onChoose={noop}
        />
      </OverSheet>
    ),
  },

  /* ---- OS ---- */
  {
    ...cameraEntry,
    id: 'lock',
    title: 'ロック画面のコントロール',
    note: '懐中電灯の位置に HINAMI のコントロール。ロックを解かずに HINAMI のカメラが開き、コントロール → シャッターで終わる',
    variants: ['light'],
    render: () => <LockScreenStandIn />,
  },
  {
    ...cameraEntry,
    id: 'lock-camera',
    title: 'ロック中のカメラ (残したあと)',
    note: '戻る画面がないので、カメラのまま上に墨の印で知らせる。ロックを解いて開くと日々に戻り、帯で知らせる',
    variants: ['light', 'large'],
    render: (s) => (
      <CameraScreen
        vm={selectCamera(s, { locked: true, lockedKept: true })}
        flyToStrip={false}
        onClose={noop}
      />
    ),
  },
  {
    ...cameraEntry,
    id: 'lock-control',
    title: 'コントロールセンター・アクションボタン',
    note: 'コントロールセンターに置ける HINAMI のコントロールと、アクションボタンの割り当て。どれも HINAMI のカメラを直接開く',
    variants: ['light'],
    render: () => <ControlCenterStandIn />,
  },
  {
    ...cameraEntry,
    id: 'push',
    title: 'プッシュ通知',
    note: 'アプリを閉じている間のことだけ送る (友だちの新しい食事、反応、友だちになった、運営からのお知らせ)。気持ちの1問としるしは送らない',
    variants: ['light', 'large'],
    render: () => <NotificationsStandIn list={pushes} />,
  },
]

/** Gallery entries of the record area. */
export const entries: readonly GalleryEntry[] = screens.map((e) =>
  e.id === 'kept' ? { ...e, wide: (s: MockState) => daysSpread(s) } : e,
)
