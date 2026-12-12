import { stampDate } from '@hinami/design'
import type { Place } from '@hinami/domain'
import { type ReactNode, useEffect, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Glass } from '../../components/Glass'
import { Icon } from '../../components/Icon'
import {
  fitDetent,
  largeDetent,
  type SheetDetent,
  SheetFrame,
} from '../../components/Sheet'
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
  noRegrouping,
  type PlaceChoice,
  play,
  type RecordEdit,
  type Regrouping,
  selectCamera,
  selectConfirm,
  selectJoinSheet,
  selectKindSheet,
  selectMealEditForm,
  selectPicker,
  selectPlaceSheet,
  selectPreview,
  selectRecordForm,
  selectSplitSheet,
  selectTimeSheet,
  shutterKeepAction,
  withLongShop,
  withRecordDemo,
} from '../../mock/record'
import {
  selectDays,
  selectFriends,
  selectMeal,
  selectMealSheet,
  selectStrip,
} from '../../mock/selectors'
import type { MockState } from '../../mock/store'
import { DaysScreen } from '../../screens/DaysScreen'
import { MealSheet } from '../../screens/MealSheet'
import { AddMenuOverlay } from '../../screens/record/AddMenu'
import { CameraScreen, CameraSpread } from '../../screens/record/CameraScreen'
import {
  ConfirmPhotoPage,
  ConfirmScreen,
  ConfirmSpread,
} from '../../screens/record/ConfirmScreen'
import { JoinSheet } from '../../screens/record/JoinSheet'
import { KindSheet } from '../../screens/record/KindSheet'
import {
  ControlCenterStandIn,
  LockScreenStandIn,
  NotificationsStandIn,
} from '../../screens/record/OsStandIns'
import { PickerScreen, PickerSpread } from '../../screens/record/PickerScreen'
import { overPreviewDetent, PlaceSheet } from '../../screens/record/PlaceSheet'
import {
  PreviewPhotoPage,
  PreviewScreen,
} from '../../screens/record/PreviewScreen'
import { CardFrame, DarkTheme } from '../../screens/record/parts'
import {
  RecordFormLeftPage,
  RecordFormScreen,
  RecordFormSpread,
} from '../../screens/record/RecordFormScreen'
import { RecordPhotoScreen } from '../../screens/record/RecordPhotoScreen'
import { SplitSheet } from '../../screens/record/SplitSheet'
import { TimeSheet } from '../../screens/record/TimeSheet'
import type {
  ConfirmVM,
  PlaceSheetVM,
  PreviewVM,
  RecordFormVM,
} from '../../screens/record/types'
import { ShareChoices } from '../../screens/ShareChoices'
import type { StripVM } from '../../screens/types'
import { ThemeProvider, useSpace, useTheme } from '../../theme/theme'
import type { GalleryEntry } from '../types'
import { daysSpread, sheetBeside } from '../wide'

/** Stands in for navigation in the gallery, so the buttons and ▾ are drawn. */
function noop(): void {}

/* ------------------------------------------------------------------ states */

/** Just kept the first shot of the session (a bread item, 保存しました). */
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
/** The second record of the same meal (the short 保存しました). */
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
  readonly detent: SheetDetent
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
 * A sheet opened from the record form, on the book: the page (its meals and items) stays on the
 * left page, and the sheet is laid on the right page over the item's fields.
 * @param s - Mock state.
 * @param sheet - The sheet's content, without its own ×.
 * @param photoKeys - The photos picked: one, several, or none (写真なしで記録).
 * @returns Spread.
 */
function besideForm(
  s: MockState,
  sheet: ReactNode,
  photoKeys?: string | readonly string[],
): ReactNode {
  const keys =
    photoKeys === undefined
      ? []
      : typeof photoKeys === 'string'
        ? [photoKeys]
        : photoKeys
  const vm = selectRecordForm(s, keys)
  return sheetBeside(vm ? <RecordFormLeftPage vm={vm} /> : null, sheet)
}

/** Photos of several meals picked at once: today, home this morning, last night, yesterday. */
const manyPhotos = [
  'pickToast',
  'pickCoffee',
  'pickCurry',
  'pickLaksa',
  'pickGyoza',
  'pickCocktail',
  'pickMartini',
  'pickYogurt',
]

/** Photos that need fixing: one already recorded, the same plate twice, one taken out. */
const fixPhotos = [
  'coffee3',
  'pickCake',
  'pickCake2',
  'pickLatte',
  'pickSteak',
  'pickWine',
]

/**
 * The record form in the gallery, on a phone and on the book.
 * @param s - Mock state.
 * @param keys - Photos picked (none for 写真なしで記録).
 * @param opts - Names and kinds written, regrouping, a 「…」 open, the recorded meal added to.
 * @returns The phone's and the book's renderings.
 */
function formEntry(
  keys: readonly string[],
  opts: {
    readonly edits?: Readonly<Record<string, RecordEdit>>
    readonly regroup?: Regrouping
    readonly menu?: string
    /** 品を足す on this recorded meal. */
    readonly meal?: string
  } = {},
): Pick<GalleryEntry, 'render' | 'wide'> {
  return formEntryOf(
    (s) =>
      selectRecordForm(s, keys, opts.edits, opts.regroup ?? noRegrouping, {
        meal: s.meals.find((m) => m.id === opts.meal),
      }),
    opts.menu,
  )
}

/**
 * The record form in the gallery from any page of it (a recorded meal's 編集する too).
 * @param vmOf - Builds the page from the mock state.
 * @param menu - A 「…」 open from the start.
 * @returns The phone's and the book's renderings.
 */
function formEntryOf(
  vmOf: (s: MockState) => RecordFormVM | undefined,
  menu?: string,
): Pick<GalleryEntry, 'render' | 'wide'> {
  return {
    wide: (s) => {
      const vm = vmOf(s)
      return vm ? (
        <RecordFormSpread
          vm={vm}
          onClose={noop}
          onKeep={noop}
          onKind={noop}
          onPlace={noop}
          onPickAgain={noop}
          onPrevious={noop}
        />
      ) : null
    },
    render: (s) => {
      const vm = vmOf(s)
      return vm ? (
        <OverCard state={s}>
          <RecordFormScreen
            vm={vm}
            menu={menu}
            onClose={noop}
            onKeep={noop}
            onKind={noop}
            onPlace={noop}
            onPickAgain={noop}
            onPrevious={noop}
          />
        </OverCard>
      ) : null
    },
  }
}

/**
 * 見せる人 of the last kept item's meal, as the confirm card's 見せ方 opens it.
 * @returns Sheet.
 */
function ShareSheetSpecimen({ s }: { readonly s: MockState }) {
  const itemId = lastKeptId(s)
  const meal = s.meals.find((m) => m.itemIds.includes(itemId))
  const title = (meal && selectMeal(s, meal.id)?.title) ?? '食事'
  return <ShareChoices title={title} share="self" onChoose={noop} />
}

/**
 * The time sheet of the last kept item.
 * @returns Sheet.
 */
function TimeSheetSpecimen({ s }: { readonly s: MockState }) {
  const vm = selectTimeSheet(s, { type: 'item', itemId: lastKeptId(s) }, {})
  return vm ? <TimeSheet vm={vm} onDone={noop} /> : null
}

/** A shop chosen before the camera opened (ここで記録 on a pin of 地図). */
const hikari: Place = {
  type: 'shop',
  shopId: 'hikari',
  name: '麺屋 ひかり',
  area: '荻窪',
}

/** A shop recorded before near 西荻窪, chosen on the preview. */
const yuge: PlaceChoice = { type: 'shop', shopId: 'yuge', name: '喫茶 ゆげ' }

/**
 * The preview on the book: the camera's spread after the shutter (the photo on the left page,
 * the place and 保存 where the shutter was on the right).
 * @param s - Mock state.
 * @param vm - The preview.
 * @param menuOpen - Show the 「…」 menu open.
 * @returns Spread.
 */
function previewSpread(
  s: MockState,
  vm: PreviewVM,
  menuOpen?: boolean,
): ReactNode {
  return (
    <CameraSpread
      vm={selectCamera(s)}
      preview={vm}
      menuOpen={menuOpen}
      onClose={noop}
    />
  )
}

/**
 * 変更 over the preview: dark, at two thirds of the screen (or to the top once the search field
 * is touched), the top of the photo in view.
 * @returns Preview with the sheet.
 */
function OverPreview({
  preview,
  sheet,
  raised,
}: {
  readonly preview: PreviewVM
  readonly sheet: PlaceSheetVM
  readonly raised?: boolean
}) {
  return (
    <View style={{ flex: 1 }}>
      <PreviewScreen vm={preview} />
      <View style={{ position: 'absolute', inset: 0 }}>
        <DarkTheme>
          <SheetFrame detent={raised ? largeDetent : overPreviewDetent}>
            <PlaceSheet vm={sheet} onChoose={noop} />
          </SheetFrame>
        </DarkTheme>
      </View>
    </View>
  )
}

/**
 * 変更 on the book: the photo stays on the left page, the sheet is laid on the right page over
 * the place and 保存. Dark, as the camera it is opened in.
 * @param preview - The preview.
 * @param sheet - The sheet.
 * @returns Spread.
 */
function placeBeside(preview: PreviewVM, sheet: PlaceSheetVM): ReactNode {
  return (
    <DarkTheme>
      {sheetBeside(
        <PreviewPhotoPage vm={preview} />,
        <PlaceSheet vm={sheet} onChoose={noop} />,
      )}
    </DarkTheme>
  )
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
 * 日々 with the strip playing its beats in a loop: 前の食事 → 保存しました (ink stamp) →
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
    note: 'スクロールするとタブバーの間に入る。1枚と店名、＋ はそのまま',
    vm: selectStrip(settled(s)),
    placement: 'inline',
  },
  {
    title: 'まだ記録がない',
    note: 'はじめて開いたとき。＋ へ案内する',
    vm: { type: 'empty' },
  },
]

const beatSpecimens = (s: MockState): Specimen[] => [
  {
    title: '1. 保存しました',
    note: '保存して元の画面に戻った瞬間。墨の日付印が押され、軽く1回振動する',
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
    note: '確認 (複数枚) で保存したとき',
    vm: {
      type: 'kept',
      title: '写真から4件',
      stampDate: today,
      short: false,
      thumbs: [],
    },
  },
  {
    title: '長い店名 (保存しました)',
    note: '店名は 1 行で切る。全文は帯を押したシートで読む',
    vm: selectStrip(withLongShop(kept(s))),
  },
  {
    title: '長い店名 (いまの食事)',
    note: '時刻は切らずに出す',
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
    note: 'タブバーのすぐ上。どちらの状態かを文字で書く。右の金の ＋ で、写真を撮る・写真を選択・写真なしで記録を選ぶ',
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
    id: 'add-menu',
    area: 'record',
    title: '帯の ＋ のメニュー',
    note: 'OS のメニュー (UIMenu)。記号は iOS 26 と同じく名前の前 (左)。＋ から上に開き、＋ にいちばん近いのが写真を撮る。カメラは撮るだけにし、写真の選択と写真なしで記録はここで選ぶ。後ろは暗くしない。地図のピンの「ここで記録」からも同じメニューが開く',
    variants: ['light', 'dark', 'large'],
    state: settled,
    render: (s) => (
      <View style={{ flex: 1 }}>
        <Behind state={s} />
        <AddMenuOverlay onShoot={noop} onPick={noop} onNoPhoto={noop} />
      </View>
    ),
  },
  {
    id: 'kept-beats',
    area: 'record',
    title: '保存したあとの帯 (一拍ずつ)',
    note: '保存しました → しるしを獲得 → はじめての種類。タップは増やさない。帯を押すと、いまの食事のシート',
    variants: ['light', 'dark', 'large'],
    render: (s) => (
      <StripBoard
        title="保存したあとの一拍"
        note="印は同じ位置に押し替え、目を動かさない。動きを減らす設定ではフェードだけ"
        list={beatSpecimens(s)}
      />
    ),
  },
  {
    id: 'kept-variants',
    area: 'record',
    title: '保存したあとの帯 (食事の写真・まとめて・長い店名)',
    note: '食事の写真はラベルで、写真からまとめて保存したときは件数で知らせる',
    variants: ['light', 'dark', 'large'],
    render: (s) => (
      <StripBoard
        title="保存しましたの言い分け"
        note="同じ墨の印に、何を保存したかを添える"
        list={keptVariants(s)}
      />
    ),
  },
  {
    id: 'kept',
    area: 'record',
    title: '元の画面の帯に「保存しました」',
    note: 'プレビューの「保存」のあと、写真は飛ぶ間に正方形のプリントになり、帯の先頭の札として置かれる。前の札は1つずれ、0.08秒あとに脇へ墨の日付印が押される。画面は移らない',
    tab: 'days',
    state: kept,
    render: (s) => <DaysScreen vm={selectDays(s)} />,
  },
  {
    id: 'kept-loop',
    area: 'record',
    title: '帯の一拍 (動き)',
    note: 'この枠だけ動きを付けて繰り返す。前の食事 → 保存しました → しるしを獲得 → はじめての種類 → いまの食事',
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
    note: '帯の先頭の札の部品。新しいプリントが先頭に置かれ、前の札が1つずれ (入らない札は抜ける)、0.08秒あとに墨の日付印が押される。プレビューは帯の先頭の札の位置を測って、そこへ飛ばす',
    variants: ['light', 'dark'],
    render: (s) => <LandingLoop state={settled(s)} />,
  },

  /* ---- meal sheet ---- */
  {
    id: 'meal-sheet',
    area: 'record',
    title: 'いまの食事のシート (保存した直後)',
    note: '帯を押すと開く。編集する (確認カード)、前にも、獲得したしるし、品を足す。取り消すは、いまの食事の間だけここに出す',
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
    note: '時間が経ち、帯が「前の食事」に替わったあと。取り消すは出さず、食事の詳細から確かめて消す。「品を足す」はカメラを開かず、写真を選択と写真なしで記録を出す (次の見本)',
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
    id: 'meal-sheet-older-add',
    area: 'record',
    title: 'いまの食事のシート (前の食事の品を足す)',
    note: '前の食事は終わっているので、「品を足す」はカメラを開かず、帯の ＋ と同じ形のメニューで写真を選択と写真なしで記録を出す。選ぶと、この食事に足す記録の入力が開く。いまの食事の「品を足す」は、今と同じくカメラを開く',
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
              addMenuOpen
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
    note: '記録が1つだけのとき。しるしも前にもまだないので、品と編集する・品を足す・取り消すだけが静かに並ぶ',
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
    note: 'いつも暗い。撮るだけにし、写真の選択と写真なしで記録は帯の ＋ のメニューで選ぶ。ファインダーはシャッターのあとのプレビューの写真と同じ枠 (画面の上から。左右は少し切れる) で、撮っても写真が動かない。アルバムの写真の角のような印。上の真ん中にどの食事に入るか、× は左上、フラッシュは右上 (シャッターのあとのプレビューの × と同じ位置)。1× と 2× のボタンは置かず、2 本の指で広げてズームする',
    wide: (s) => <CameraSpread vm={selectCamera(s)} onClose={noop} />,
    render: (s) => <CameraScreen vm={selectCamera(s)} onClose={noop} />,
  },
  {
    ...cameraEntry,
    id: 'camera-at-place',
    title: 'カメラ (地図のピンの「ここで記録」から)',
    note: '店を選んでから開いたとき。上の札に、その店の新しい食事に入ることを出す。いまの食事が同じ店なら、そこに入る',
    variants: ['light'],
    wide: (s) => (
      <CameraSpread vm={selectCamera(s, { place: hikari })} onClose={noop} />
    ),
    render: (s) => (
      <CameraScreen vm={selectCamera(s, { place: hikari })} onClose={noop} />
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
      <CameraSpread vm={selectCamera(play(s, [keepSecond]))} onClose={noop} />
    ),
    render: (s) => <CameraScreen vm={selectCamera(s)} onClose={noop} />,
  },
  {
    ...cameraEntry,
    id: 'os-settings',
    title: 'カメラ (許可がないとき)',
    note: '断ったあとに開いたとき。その場で OS の設定へ案内し、写真の選択と写真なしで記録は帯の ＋ から使えると添える',
    variants: ['light', 'large'],
    wide: (s) => (
      <CameraSpread
        vm={selectCamera(s, { permission: 'denied' })}
        onClose={noop}
        onSettings={noop}
      />
    ),
    render: (s) => (
      <CameraScreen
        vm={selectCamera(s, { permission: 'denied' })}
        onClose={noop}
        onSettings={noop}
      />
    ),
  },

  /* ---- preview ---- */
  {
    ...cameraEntry,
    id: 'preview',
    title: 'プレビュー (新しい食事)',
    note: 'シャッターのあと。写真は画面の上までのばし、下の端はファインダーと同じ位置。左右は少し切れる。左上の × で撮り直す、右上の「…」にダウンロード、その間にカメラと同じくどの食事に入るか。写真の下、墨の「保存」の上に場所の行 (地名と金の「場所を変更」)。以前記録した店は、場所の行の「場所を変更」で開く場所の変更の中で選ぶ (押せるのは「場所を変更」の言葉だけ)。保存すると写真が帯へ飛ぶ',
    variants: ['light', 'large'],
    wide: (s) => previewSpread(s, selectPreview(s)),
    render: (s) => <PreviewScreen vm={selectPreview(s)} />,
  },
  {
    ...cameraEntry,
    id: 'preview-shop',
    title: 'プレビュー (店を選んだあと)',
    note: '場所の変更で店を選んだあと。場所の行に店名が墨で入る。金の「場所を変更」は、店が決まっても出したまま',
    variants: ['light'],
    wide: (s) => previewSpread(s, selectPreview(s, { choice: yuge })),
    render: (s) => <PreviewScreen vm={selectPreview(s, { choice: yuge })} />,
  },
  {
    ...cameraEntry,
    id: 'preview-current',
    title: 'プレビュー (いまの食事に足す)',
    note: '同じ食事の2品目から。上の真ん中に「いまの食事に足す 2品目」と、その食事の写真を小さく並べ、ほかの店と気づけるようにする。場所の行は、いまの食事の店',
    variants: ['light', 'large'],
    state: settled,
    wide: (s) => previewSpread(s, selectPreview(s)),
    render: (s) => <PreviewScreen vm={selectPreview(s)} />,
  },
  {
    ...cameraEntry,
    id: 'preview-home-hint',
    title: 'プレビュー (家をまだ覚えていない)',
    note: 'はじめの 3 回まで。場所の行の下に、押すと家を選べることを添える',
    variants: ['light'],
    render: (s) => (
      <PreviewScreen vm={selectPreview(s, { homeUnknown: true })} />
    ),
  },
  {
    ...cameraEntry,
    id: 'preview-menu',
    title: 'プレビュー (「…」のメニュー)',
    note: '「…」にはダウンロードだけ。iOS 26 の OS のメニューと同じく、記号は名前の前 (左) に置く。カメラロールに保存し、記録にはならない',
    variants: ['light'],
    wide: (s) => previewSpread(s, selectPreview(s), true),
    render: (s) => <PreviewScreen vm={selectPreview(s)} menuOpen />,
  },
  {
    ...cameraEntry,
    id: 'preview-downloaded',
    title: 'プレビュー (ダウンロードしたあと)',
    note: 'カメラロールに入ったことを、写真の上に短く知らせる。記録の「保存しました」と分けるため、行き先を添える',
    variants: ['light'],
    render: (s) => (
      <PreviewScreen
        vm={selectPreview(s)}
        toast={{ text: 'カメラロールに保存しました' }}
      />
    ),
  },
  {
    ...cameraEntry,
    id: 'preview-download-denied',
    title: 'プレビュー (写真への追加が許可されていない)',
    note: 'ダウンロードしようとして、写真への追加を許していなかったとき。その場で OS の設定へ案内する',
    variants: ['light'],
    render: (s) => (
      <PreviewScreen
        vm={selectPreview(s)}
        toast={{
          text: '写真への追加が許可されていません。',
          action: '設定を開く',
        }}
      />
    ),
  },
  {
    ...cameraEntry,
    id: 'preview-locked',
    title: 'プレビュー (ロック中)',
    note: 'ロック画面から撮ったとき。場所は選べず、ロックを解除すると選べると添える。「…」も出さない',
    variants: ['light'],
    render: (s) => <PreviewScreen vm={selectPreview(s, { locked: true })} />,
  },

  /* ---- picker and confirm ---- */
  {
    id: 'picker',
    area: 'record',
    title: '写真の選択 (OS)',
    note: 'OS の画面の代わり (ボタンの位置は OS が決める)。OS の写真の選択では写真を 1 枚ずつ外して見せられないので、HINAMI で記録した写真も出る (記録の入力で知らせる)。何枚選んでも記録の入力に入る。写真を選び直すときは、記録の入力の写真に印を付けたまま開く',
    variants: ['light', 'dark'],
    wide: (s) => (
      <PickerSpread
        vm={selectPicker(s, ['pickCurry', 'pickLaksa', 'pickToast'])}
        onClose={noop}
        onDone={noop}
      />
    ),
    render: (s) => (
      <OverCard state={s}>
        <PickerScreen
          vm={selectPicker(s, ['pickCurry', 'pickLaksa', 'pickToast'])}
          onClose={noop}
          onDone={noop}
        />
      </OverCard>
    ),
  },
  {
    id: 'confirm',
    area: 'record',
    title: '確認カード (保存した品)',
    note: 'シートの「編集する」から。写真は撮ったまま、下にアルバムのような日付。一緒に写っているもの、種類・場所・時刻・シェア、メモ。時刻は記録の入力では聞かず、ここで選び直せる。上の真ん中は食事の場所だけで、時刻は時刻の欄にある',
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
          onTime={noop}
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
            onTime={noop}
            onShare={noop}
          />
        </OverCard>
      ) : null
    },
  },
  {
    id: 'confirm-area',
    area: 'record',
    title: '確認カード (店を選んでいない)',
    note: 'ビルの中など、店を選ばずに保存した品。店を決め打ちせず、地名だけを入れる',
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
          onTime={noop}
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
            onTime={noop}
            onShare={noop}
          />
        </OverCard>
      ) : null
    },
  },
  {
    id: 'confirm-second',
    area: 'record',
    title: '確認カード (同じ食事 · 2品目、前にも)',
    note: '前の品の店が最初から入る。打った名前 (ブレンド) を前にも記録していれば、時期と好みと何度目か',
    variants: ['light', 'dark'],
    state: second,
    wide: (s) => {
      const vm = selectConfirm(s, lastKeptId(s), { memo: 'ブレンド' })
      return vm ? (
        <ConfirmSpread
          vm={vm}
          onClose={noop}
          onDone={noop}
          onMeal={noop}
          onKind={noop}
          onPlace={noop}
          onTime={noop}
          onShare={noop}
          onPrevious={noop}
        />
      ) : null
    },
    render: (s) => {
      const vm = selectConfirm(s, lastKeptId(s), { memo: 'ブレンド' })
      return vm ? (
        <OverCard state={s}>
          <ConfirmScreen
            vm={vm}
            onClose={noop}
            onDone={noop}
            onMeal={noop}
            onKind={noop}
            onPlace={noop}
            onTime={noop}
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
    title: '確認カード (家で)',
    note: '家で撮った品。場所は家',
    variants: ['light', 'dark', 'large'],
    state: withRecordDemo,
    wide: (s) => {
      const vm = selectConfirm(s, 'demo-toast')
      return vm ? (
        <ConfirmSpread
          vm={vm}
          onClose={noop}
          onDone={noop}
          onMeal={noop}
          onKind={noop}
          onPlace={noop}
          onTime={noop}
          onShare={noop}
        />
      ) : null
    },
    render: (s) => {
      const vm = selectConfirm(s, 'demo-toast')
      return vm ? (
        <OverCard state={s}>
          <ConfirmScreen
            vm={vm}
            onClose={noop}
            onDone={noop}
            onMeal={noop}
            onKind={noop}
            onPlace={noop}
            onTime={noop}
            onShare={noop}
          />
        </OverCard>
      ) : null
    },
  },
  {
    id: 'confirm-pending',
    area: 'record',
    title: '確認カード (判定中・電波がない)',
    note: '保存した直後に開いたとき、電波がないとき。記録は先に済み、種類はあとからそっと入る',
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
          onTime={noop}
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
            onTime={noop}
          />
        </OverCard>
      ) : null
    },
  },
  {
    id: 'confirm-ai-off',
    area: 'record',
    title: '確認カード (写真を AI に送らない設定)',
    note: '設定で止めた人の画面。写真を AI に送らず、種類は自分で選ぶ。一緒に写っているものも出さない。はじめての1品も、ようこそで同意を済ませているので、ふだんは撮ってすぐ種類を判定する',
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
          onTime={noop}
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
            onTime={noop}
          />
        </OverCard>
      ) : null
    },
  },
  {
    id: 'confirm-close',
    area: 'record',
    title: '× で閉じる (メモを書いていたとき)',
    note: '保存した品は、ふだんはそのまま閉じる (記録はそのまま)。メモを書きかけたときだけ確かめる',
    variants: ['light', 'dark', 'large'],
    state: kept,
    wide: (s) => {
      const vm = selectConfirm(s, lastKeptId(s), {
        memo: 'ジャムトースト\n苺のジャムが、少し酸っぱくて好き',
      })
      const dialog = closeDialogFor(true)
      return vm ? (
        <ConfirmSpread
          vm={vm}
          dialog={dialog}
          onClose={noop}
          onDone={noop}
          onKind={noop}
          onPlace={noop}
          onTime={noop}
          onMeal={noop}
        />
      ) : null
    },
    render: (s) => {
      const vm = selectConfirm(s, lastKeptId(s), {
        memo: 'ジャムトースト\n苺のジャムが、少し酸っぱくて好き',
      })
      const dialog = closeDialogFor(true)
      return vm ? (
        <OverCard state={s}>
          <ConfirmScreen
            vm={vm}
            dialog={dialog}
            onClose={noop}
            onDone={noop}
            onKind={noop}
            onPlace={noop}
            onTime={noop}
            onMeal={noop}
          />
        </OverCard>
      ) : null
    },
  },

  {
    id: 'confirm-time',
    area: 'record',
    title: '確認カード (時刻を選んだ)',
    note: '家で朝に食べた品の時刻を、昼に選び直したとき。同じ食事のほかの品から離れたので、上の真ん中が「新しい食事」になる。時刻と場所で食事にまとめる決まりのとおり',
    variants: ['light'],
    state: withRecordDemo,
    wide: (s) => {
      const vm = selectConfirm(s, 'demo-pasta', { time: '2026-11-29T12:30' })
      return vm ? (
        <ConfirmSpread
          vm={vm}
          onClose={noop}
          onDone={noop}
          onMeal={noop}
          onKind={noop}
          onPlace={noop}
          onTime={noop}
          onShare={noop}
        />
      ) : null
    },
    render: (s) => {
      const vm = selectConfirm(s, 'demo-pasta', { time: '2026-11-29T12:30' })
      return vm ? (
        <OverCard state={s}>
          <ConfirmScreen
            vm={vm}
            onClose={noop}
            onDone={noop}
            onMeal={noop}
            onKind={noop}
            onPlace={noop}
            onTime={noop}
            onShare={noop}
          />
        </OverCard>
      ) : null
    },
  },

  /* ---- record form (写真を選択 with any number of photos, 写真なしで記録) ---- */
  {
    id: 'form-picked',
    area: 'record',
    title: '写真を選択 (1枚)',
    note: '何枚選んでも、写真なしで記録と同じ 1 つの頁に入る。題と説明の文は置かない。1 枚なら、上の真ん中の「新しい食事」、場所の行 (名前の上)、写真と名前、種類だけになる。種類は写真から、場所は写真の位置から入り、時刻は出さない (写真を撮った日時で記録する)。写真だけで保存できるので、キーボードは開かない。写真を押すと大きく開く。保存の左に「再選択」(写真の選択に戻る)。外すは品の「…」の中',
    variants: ['light', 'dark', 'large'],
    ...formEntry(['pickCurry']),
  },
  {
    id: 'form-picked-no-location',
    area: 'record',
    title: '写真を選択 (位置も種類もない写真)',
    note: '受け取った写真やスクリーンショットなど。前の日の写真なので、上の真ん中は「昨日の新しい食事」。場所は「場所なし」と出し、写真に位置情報がないことを添える (押すと店名で検索できる)。種類は「種類を選ぶ」だけを出す。名前を入れなくても保存できる',
    variants: ['light'],
    ...formEntry(['pickYogurt']),
  },
  {
    id: 'form-many',
    area: 'record',
    title: '写真を選択 (何枚も)',
    note: '1 枚のときと同じ頁で、写真の日時と場所から食事ごとにまとめ、新しい食事から並べる。食事の頭に、どの食事か (いちばん上の食事は上の真ん中に留め、送ると、下から来た食事に替わる) と場所の行を置き、場所の行の下に罫は引かない。日付は札の言葉に入れる (昨日の新しい食事)。札は言葉だけで、サムネは添えない。記録済みの食事の店で撮った写真は、その食事に足す (昨日の食事に足す)。名前のない欄には、どれにも問いと例を出し、例は品の種類に合わせる (カレーならチキンカレー、カツカレー)。品と品は罫を足さずに余白で分け、種類の欄の罫が品の終わりを兼ねる。キーボードの「次へ」で次の品の名前へ移る。保存は 1 つで、数は読み上げだけ (8品を保存)',
    variants: ['light', 'dark', 'large'],
    ...formEntry(manyPhotos, {
      edits: { 'picked:pickCurry': { name: 'チキンカレー' } },
    }),
  },
  {
    id: 'form-fix',
    area: 'record',
    title: '写真を選択 (記録済みの写真、よく似た写真、外した写真)',
    note: '記録済みの写真は OS の写真の選択で外せないので選ばれてしまう。小さく引き、「この写真はもう記録しています」と出して保存に入れない (記録を見るで、その食事の詳細へ)。同じ皿を 2 回撮った写真には、似ている写真を小さく添えて「この写真とよく似ています」と「まとめる」を出す (撮った順や、隣かどうかに関係なく、その写真の品とまとめる)。外した写真は小さく引き、「戻す」で戻せる',
    variants: ['light', 'dark'],
    ...formEntry(fixPhotos, {
      regroup: { ...noRegrouping, removed: ['pickWine'] },
    }),
  },
  {
    id: 'meal-edit',
    area: 'record',
    title: '食事を編集する',
    note: '食事の詳細の右上の「…」と、いまの食事のシートの「編集する」で開く。記録の入力と同じ頁に、この食事の品をすべて並べる。上の真ん中にどの食事か (昨日の食事)、その下に店の名前と「場所を変更」。品の「…」で、保存したあとでもまとめ直せる。写真のない品は名前で並ぶ。下は「完了」(確認カードと同じ)。品を 1 つだけ直すときは、品の写真から確認カード',
    variants: ['light', 'dark', 'large'],
    ...formEntryOf((s) => selectMealEditForm(s, 'm-1128-kuraya')),
  },
  {
    id: 'form-add-meal',
    area: 'record',
    title: '品を足す (写真なしで記録)',
    note: '食事の詳細の右上の「…」の「品を足す」で写真なしで記録を選ぶと開く。上の真ん中は「昨日の食事に足す」、その下はその食事の店で、「場所を変更」は出さない (場所は食事の「編集する」で変える)。時刻もその食事のもの。保存すると、その食事の詳細に戻る',
    variants: ['light', 'dark', 'large'],
    ...formEntry([], { meal: 'm-1128-kuraya' }),
  },
  {
    id: 'form-add-meal-photos',
    area: 'record',
    title: '品を足す (写真を選択)',
    note: '写真を選択で選んだ写真は、何枚でも、撮った日時や場所に関係なく、すべてその食事に入る。食事ごとに分けず、「ここから新しい食事にする」も出さない。品の「…」の「ほかの品とまとめる」と「外す」は、ほかの記録の入力と同じ',
    variants: ['light', 'dark'],
    ...formEntry(['pickCurry', 'pickYogurt'], { meal: 'm-1128-kuraya' }),
  },
  {
    id: 'form-item-menu',
    area: 'record',
    title: '写真を選択 (品の「…」と、まとめた写真)',
    note: '品の「…」に「ほかの品とまとめる」(瓶とグラス、同じ皿。品を選ぶシートが開く) と「ここから新しい食事にする」(続けて撮った別の食事が 1 つにまとまったとき)。まとめた写真は、品の写真の下に重ねて見せ、その品の「…」の「写真を別々の品にする」で戻せる。いちばん下に「外す」(この写真は記録しません)',
    variants: ['light'],
    ...formEntry(fixPhotos, {
      regroup: { ...noRegrouping, joins: { pickCake2: 'pickCake' } },
      menu: 'pickLatte',
    }),
  },
  {
    id: 'form-meal-menu',
    area: 'record',
    title: '写真を選択 (食事の札のメニュー)',
    note: '下に前の食事がある食事は、札そのものに ▾ を添え、押すと札の下に「前の食事とまとめる」が開く (1 回の食事が、場所や時刻のずれで 2 つに分かれたとき)。札の横に別の「…」のボタンは置かない。札のメニューは、その食事のものなので。食事の詳細と同じ言葉',
    variants: ['light'],
    ...formEntry(manyPhotos, { menu: 'meal:pickCurry' }),
  },
  {
    id: 'form-join',
    area: 'record',
    title: '写真を選択 (品を選ぶ)',
    note: '品の「…」の「ほかの品とまとめる」から。頁の品を、食事ごとに写真と名前で並べ、まとめる相手を選ぶ。撮った順に関係なく、どの品とでもまとめられる (ボトル、料理、グラスの順に撮っても、グラスをボトルにまとめられる)。名前がまだの品は種類で出す。外した品と記録済みの写真は出さない',
    variants: ['light', 'dark', 'large'],
    wide: (s) => {
      const vm = selectJoinSheet(s, manyPhotos, {}, noRegrouping, 'pickMartini')
      return vm
        ? besideForm(s, <JoinSheet vm={vm} onChoose={noop} />, manyPhotos)
        : null
    },
    render: (s) => {
      const vm = selectJoinSheet(s, manyPhotos, {}, noRegrouping, 'pickMartini')
      return vm ? (
        <OverSheet state={s} detent={0.62}>
          <JoinSheet vm={vm} onChoose={noop} />
        </OverSheet>
      ) : null
    },
  },
  {
    id: 'form-photo',
    area: 'record',
    title: '写真を選択 (写真を大きく開く)',
    note: '記録の入力の写真を押すと開く。暗い面に写真を撮った比率のまま置き、下で名前を入れる。左右に払うと、次の品 (頁の並びの順) へ移る。キーボードの「次へ」も同じ。上の真ん中は、その品の食事。× で頁に戻る',
    variants: ['light'],
    render: (s) => {
      const vm = selectRecordForm(s, manyPhotos)
      return vm ? (
        <OverCard state={s}>
          <RecordPhotoScreen vm={vm} openKey="pickLaksa" onClose={noop} />
        </OverCard>
      ) : null
    },
  },
  {
    id: 'no-photo',
    area: 'record',
    title: '写真なしで記録',
    note: '帯の ＋ のメニューから (カメラは開かない)。写真を選択と同じ頁で、題と説明の文は置かず、場所の行と、空いた写真の枠と名前から始まる。名前を入れると、枠にその名前が組まれる (札という言葉は画面に出さない)。名前か種類のどちらかで保存でき、それまでは保存の上で知らせる。時刻の欄は置かず、今の時刻で記録する。開くとすぐキーボードが出る',
    ...formEntry([]),
  },
  {
    id: 'no-photo-filled',
    area: 'record',
    title: '写真なしで記録 (名前から種類と前にも)',
    note: '名前を入れると、AI が種類を推定し、前にも記録していれば「前にも」を出す',
    variants: ['light', 'dark'],
    ...formEntry([], { edits: { noPhoto: { name: '而今 純米吟醸' } } }),
  },
  {
    id: 'no-photo-long',
    area: 'record',
    title: '写真なしで記録 (長い名前)',
    note: '長い名前も札に収める (札の文字を小さくして 3 行まで)',
    variants: ['light', 'large'],
    ...formEntry([], { edits: { noPhoto: { name: longItemName } } }),
  },

  /* ---- sheets ---- */
  {
    ...cameraEntry,
    id: 'place-sheet',
    title: '場所の変更 (プレビューから)',
    note: '場所の行の「場所を変更」を押すと、プレビューの上に 3 分の 2 ほどの高さで開く。カメラの中なので暗い面。題は置かず、検索の欄から始まる。検索の下に家と地域名 (押すと、店を選ばずに地域名で決まる)、その下に以前記録した店と近くの店。検索の欄に触れると上まで広がる',
    variants: ['light', 'large'],
    wide: (s) =>
      placeBeside(
        selectPreview(s),
        selectPlaceSheet(s, { type: 'shot' }, {}, ''),
      ),
    render: (s) => (
      <OverPreview
        preview={selectPreview(s)}
        sheet={selectPlaceSheet(s, { type: 'shot' }, {}, '')}
      />
    ),
  },
  {
    ...cameraEntry,
    id: 'place-sheet-hashigo',
    title: '場所の変更 (いまの食事と違う店へ)',
    note: 'はしごの 2 軒目など。ほかの場所を選ぶと、この品から新しい食事になることを先に知らせる',
    variants: ['light'],
    state: settled,
    render: (s) => (
      <OverPreview
        preview={selectPreview(s)}
        sheet={selectPlaceSheet(s, { type: 'shot' }, {}, '')}
      />
    ),
  },
  {
    ...cameraEntry,
    id: 'place-sheet-search',
    title: '場所の変更 (検索して見つからないとき)',
    note: 'オープンデータにない店。打った名前で、その場で店を追加できる。追加した店は自分の記録にだけ入る',
    variants: ['light'],
    render: (s) => (
      <OverPreview
        preview={selectPreview(s)}
        sheet={selectPlaceSheet(s, { type: 'shot' }, {}, 'ことり')}
        raised
      />
    ),
  },
  {
    ...cameraEntry,
    id: 'place-sheet-offline',
    title: '場所の変更 (電波がない)',
    note: '近くの店を出せないと知らせ、家・地域名・店名の検索だけにする。入れた名前は仮の店にし、電波が戻ったら近くの同じ名前の店に結ぶ',
    variants: ['light'],
    render: (s) => (
      <OverPreview
        preview={selectPreview(s)}
        sheet={selectPlaceSheet(s, { type: 'shot' }, {}, '', {
          offline: true,
        })}
      />
    ),
  },
  {
    id: 'place-sheet-meal',
    area: 'record',
    title: '場所の変更 (確認カードや食事の詳細から)',
    note: '食事の詳細の「場所を変更」や確認カードからは、上まで開く。中身はプレビューからと同じ (題は置かない)。選んだ店は、同じ食事の品すべてに入る',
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
        />,
      ),
    render: (s) => (
      <OverSheet state={s} detent={largeDetent}>
        <PlaceSheet
          vm={selectPlaceSheet(
            s,
            { type: 'item', itemId: 'demo-ramen' },
            {},
            '',
          )}
          onChoose={noop}
        />
      </OverSheet>
    ),
  },
  {
    id: 'place-sheet-home',
    area: 'record',
    title: '場所の変更 (家で撮った)',
    note: '家の記録。家が選ばれていて、近くの店も選べる',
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
        />,
      ),
    render: (s) => (
      <OverSheet state={s} detent={largeDetent}>
        <PlaceSheet
          vm={selectPlaceSheet(
            s,
            { type: 'item', itemId: 'demo-toast' },
            {},
            '',
          )}
          onChoose={noop}
        />
      </OverSheet>
    ),
  },
  {
    id: 'place-sheet-no-location',
    area: 'record',
    title: '場所の変更 (位置情報がない)',
    note: '受け取った写真、スクリーンショット、位置情報がオフのときに撮った写真。検索だけにする。写真を選択した写真は、設定を変えても位置が付かないので、OS の設定へは案内しない。写真を選択で入る画面からは、上まで開く',
    variants: ['light'],
    wide: (s) =>
      besideForm(
        s,
        <PlaceSheet
          vm={selectPlaceSheet(
            s,
            { type: 'picked', photoKey: 'pickSteak' },
            {},
            '',
          )}
          onChoose={noop}
        />,
        'pickSteak',
      ),
    render: (s) => (
      <OverSheet state={s} detent={largeDetent}>
        <PlaceSheet
          vm={selectPlaceSheet(
            s,
            { type: 'picked', photoKey: 'pickSteak' },
            {},
            '',
          )}
          onChoose={noop}
        />
      </OverSheet>
    ),
  },
  {
    id: 'kind-sheet',
    area: 'record',
    title: '種類を選ぶ',
    note: 'よく記録する種類と、運営が持つ一覧 (大分類ごと)。一覧にないものは、各大分類の「その他」へ',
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
      besideForm(
        s,
        <KindSheet
          vm={selectKindSheet(s, { type: 'noPhoto' }, {}, '醤油')}
          onChoose={noop}
        />,
      ),
    render: (s) => (
      <OverSheet state={s} detent={largeDetent}>
        <KindSheet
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
      besideForm(
        s,
        <KindSheet
          vm={selectKindSheet(s, { type: 'noPhoto' }, {}, 'ガレット')}
          onChoose={noop}
        />,
      ),
    render: (s) => (
      <OverSheet state={s} detent={largeDetent}>
        <KindSheet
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
    note: 'まだよく記録する種類がないとき。並ぶ時期をひと言で伝え、一覧はそのまま',
    variants: ['light', 'dark'],
    state: freshStart,
    wide: (s) =>
      besideForm(
        s,
        <KindSheet
          vm={selectKindSheet(s, { type: 'noPhoto' }, {}, '')}
          onChoose={noop}
        />,
      ),
    render: (s) => (
      <OverSheet state={s} detent={largeDetent}>
        <KindSheet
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
    note: '確認カードの「同じ食事 · 2品目」から。家で朝と昼を食べたときなど、場所で分けられないとき',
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
      <OverSheet state={s} detent={fitDetent}>
        <SplitSheet
          vm={selectSplitSheet(s, { type: 'item', itemId: 'demo-pasta' }, {})}
          onChoose={noop}
        />
      </OverSheet>
    ),
  },

  {
    id: 'time-sheet',
    area: 'record',
    title: '時刻',
    note: '確認カード (保存した品の「編集する」) の時刻の欄から。記録の入力では時刻を聞かない。OS の時刻のホイールで、その品の日の中から選ぶ。時は朝5時から翌朝4時の順に並び、今日は今より後を選べない。完了で決まり、離れた時刻なら別の食事になる',
    variants: ['light', 'dark', 'large'],
    state: kept,
    wide: (s) =>
      besideConfirm(
        selectConfirm(s, lastKeptId(s)),
        <TimeSheetSpecimen s={s} />,
      ),
    render: (s) => (
      <OverSheet state={s} detent={fitDetent}>
        <TimeSheetSpecimen s={s} />
      </OverSheet>
    ),
  },

  {
    id: 'share-sheet',
    area: 'record',
    title: '見せる人 (確認カードの見せ方から)',
    note: '確認カードの見せ方の欄から。押すたびに切り替えず、食事の「…」の見せる人と同じシートで、友だちに何が見えるかを読んでから選ぶ。選ぶと閉じ、欄が替わる',
    variants: ['light', 'dark', 'large'],
    state: kept,
    wide: (s) =>
      besideConfirm(
        selectConfirm(s, lastKeptId(s)),
        <ShareSheetSpecimen s={s} />,
      ),
    render: (s) => (
      <OverSheet state={s} detent={fitDetent}>
        <ShareSheetSpecimen s={s} />
      </OverSheet>
    ),
  },

  /* ---- OS ---- */
  {
    ...cameraEntry,
    id: 'lock',
    title: 'ロック画面のコントロール',
    note: '懐中電灯の位置に HINAMI のコントロール。ロックを解かずに HINAMI のカメラが開き、コントロール → シャッター → 保存で終わる',
    variants: ['light'],
    render: () => <LockScreenStandIn />,
  },
  {
    ...cameraEntry,
    id: 'lock-camera',
    title: 'ロック中のカメラ (保存したあと)',
    note: '戻る画面がないので、カメラのまま上に墨の印で知らせる。ロックを解いて開くと日々に戻り、帯で知らせる',
    variants: ['light', 'large'],
    render: (s) => (
      <CameraScreen
        vm={selectCamera(s, { locked: true, lockedKept: true })}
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
    note: 'アプリを閉じている間のことだけ送る (友だちの新しい食事、反応、友だちになった、運営からのお知らせ)。好みの1問としるしは送らない',
    variants: ['light', 'large'],
    render: () => <NotificationsStandIn list={pushes} />,
  },
]

/** Gallery entries of the record area. */
export const entries: readonly GalleryEntry[] = screens.map((e) =>
  e.id === 'kept' ? { ...e, wide: (s: MockState) => daysSpread(s) } : e,
)
