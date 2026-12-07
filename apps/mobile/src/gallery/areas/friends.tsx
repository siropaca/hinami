import type { ReactNode } from 'react'
import { View } from 'react-native'
import { useSafeAreaFrame } from 'react-native-safe-area-context'
import { Sample } from '../../components/Sample'
import { Screen } from '../../components/Screen'
import { largeDetent, SheetFrame } from '../../components/Sheet'
import { Spread } from '../../components/Spread'
import { Text } from '../../components/Text'
import { friends } from '../../mock/data'
import {
  type FriendsAction,
  type FriendsLocal,
  firstUseFriendsLocal,
  friendsReducer,
  initialFriendsLocal,
  mockLongNamedFriend,
  mockNewFriend,
  selectFriendList,
  selectFriendMeal,
  selectFriendSeal,
  selectFriendsTab,
  selectMessageSheet,
  selectNamePreview,
  selectQrScan,
  selectQrShow,
  selectReport,
  selectSampleFriendMeal,
  selectThread,
  selectThreads,
  selectUnfriend,
} from '../../mock/friends'
import type { MockState } from '../../mock/store'
import { FriendListScreen } from '../../screens/friends/FriendListScreen'
import { FriendMealScreen } from '../../screens/friends/FriendMealScreen'
import {
  FriendsScreen,
  friendListSelection,
} from '../../screens/friends/FriendsScreen'
import { MessageSheet } from '../../screens/friends/MessageSheet'
import { NameScreen, NameSpread } from '../../screens/friends/NameScreen'
import { QrScanScreen, QrScanSpread } from '../../screens/friends/QrScanScreen'
import { QrShowScreen, QrShowSpread } from '../../screens/friends/QrShowScreen'
import { ReportSheet } from '../../screens/friends/ReportSheet'
import { StampSheet } from '../../screens/friends/StampSheet'
import { ThreadScreen } from '../../screens/friends/ThreadScreen'
import { ThreadsScreen } from '../../screens/friends/ThreadsScreen'
import type { FriendsEmptyOption } from '../../screens/friends/types'
import {
  UnfriendSheet,
  type UnfriendStep,
} from '../../screens/friends/UnfriendSheet'
import type { GalleryEntry } from '../types'
import { sheetBeside } from '../wide'

/** Handlers for the gallery's still frames, so the navigation buttons are drawn. */
const noop = () => undefined

/**
 * Applies actions to a local state (to set up a frame).
 * @param base - Starting state.
 * @param actions - What happened.
 * @returns The state after them.
 */
function after(
  base: FriendsLocal,
  actions: readonly FriendsAction[],
): FriendsLocal {
  return actions.reduce(friendsReducer, base)
}

/** Every friend of the mock data removed, to start sparse states from. */
const nobody: FriendsLocal = {
  ...initialFriendsLocal,
  removed: friends.map((f) => f.id),
}

/** One friend (with the longest name a name can have) who shared one meal. */
const oneFriendOneMeal = after(nobody, [
  { type: 'addFriend', friend: mockLongNamedFriend },
])

/** One friend just made by QR, who has not shared anything yet. */
const oneFriendWaiting = after(nobody, [
  { type: 'addFriend', friend: mockNewFriend },
])

/** One friend and a thread with a single stamp the user sent. */
const oneStamp = after(oneFriendOneMeal, [
  {
    type: 'send',
    friendId: mockLongNamedFriend.id,
    at: '2026-11-29T08:40',
    stamp: '😋',
    ref: { type: 'friendMeal', id: 'fm-9' },
  },
])

/** けんじ's meal after sending a stamp and a message from it. */
const reacted = after(initialFriendsLocal, [
  {
    type: 'send',
    friendId: 'f-kenji',
    at: '2026-11-29T13:05',
    stamp: '😋',
    ref: { type: 'friendMeal', id: 'fm-2' },
  },
  {
    type: 'send',
    friendId: 'f-kenji',
    at: '2026-11-29T13:05',
    text: '焼き加減がきれいですね',
    ref: { type: 'friendMeal', id: 'fm-2' },
  },
])

/** Marks every friend meal of the data as seen (so the tab badge matches sparse frames). */
function allSeen(s: MockState): MockState {
  return { ...s, seenFriendMeals: ['fm-1', 'fm-2', 'fm-3', 'fm-4'] }
}

/**
 * Draws a screen with a sheet over it (the web stand-in of the OS sheet).
 * @returns The screen and the sheet.
 */
function WithSheet({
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
      <View
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      >
        <SheetFrame detent={detent}>{children}</SheetFrame>
      </View>
    </View>
  )
}

/**
 * The thread entry for a local state.
 * @param s - Mock state.
 * @param local - Area state.
 * @param friendId - Friend.
 * @returns The thread screen, or nothing.
 */
function thread(s: MockState, local: FriendsLocal, friendId: string) {
  const vm = selectThread(s, local, friendId)
  return vm ? <ThreadScreen vm={vm} onBack={noop} onMessageMenu={noop} /> : null
}

/**
 * The friend meal entry for a local state.
 * @param s - Mock state.
 * @param local - Area state.
 * @param id - Shared meal.
 * @returns The meal screen, or nothing.
 */
function meal(s: MockState, local: FriendsLocal, id: string) {
  const vm = selectFriendMeal(s, local, id)
  return vm ? <FriendMealScreen vm={vm} onBack={noop} onMore={noop} /> : null
}

/**
 * The right page beside 友だち before anything is shared (no friend yet, or a friend who has not
 * shared): a friend's meal as it will be, drawn faint with the same made-up friend as the feed's
 * sample, melting into the paper. It cannot be pressed; VoiceOver reads it as one sample.
 * @returns Page.
 */
function SampleFriendMealPage({ state }: { readonly state: MockState }) {
  const frame = useSafeAreaFrame()
  const vm = selectSampleFriendMeal(state)
  const names = vm.prints.map((p) => p.name).filter(Boolean)
  return (
    <Sample label={`${vm.name}の${names.join('と')}`}>
      <View style={{ height: frame.height }}>
        <FriendMealScreen vm={vm} />
      </View>
    </Sample>
  )
}

/**
 * 友だち on the book: the feed on the left page and a friend's meal on the right page (the newest
 * shared meal unless given), with the ribbon at that meal. Before anything is shared, the right
 * page is a friend's sample meal.
 * @param s - Mock state.
 * @param local - Area state.
 * @param options - The meal open, or the right page itself, and the design option for the page
 *   before the first friend.
 * @returns The spread.
 */
function friendsSpread(
  s: MockState,
  local: FriendsLocal,
  options: {
    readonly mealId?: string
    readonly page?: ReactNode
    readonly empty?: FriendsEmptyOption
  } = {},
): ReactNode {
  const vm = selectFriendsTab(s, local)
  const id = options.mealId ?? vm.days[0]?.entries[0]?.id
  const page = options.page ?? (id ? meal(s, local, id) : null)
  return (
    <Spread
      left={<FriendsScreen vm={vm} empty={options.empty} />}
      right={page ?? <SampleFriendMealPage state={s} />}
      selected={page ? id : undefined}
    />
  )
}

/**
 * The right page of メッセージ with no thread yet: where an exchange will be read.
 * @returns Page.
 */
function NoThreadPage() {
  return (
    <Screen bar withChrome={false}>
      <Text variant="body" color="inkSecondary">
        友だちの食事にスタンプやメッセージを送ると、ここでやりとりを読めます。
      </Text>
    </Screen>
  )
}

/**
 * メッセージ on the book: a full-screen cover over both pages (direction.md "広い画面"), the
 * threads on the left page and a thread on the right page (the newest unless given), its composer
 * at the bottom of the page and the ribbon at its row. The bars are hidden, as in a thread on an
 * iPhone, and × at the top of the side band closes the cover, in place of back.
 * @param s - Mock state.
 * @param local - Area state.
 * @param friendId - The thread open.
 * @returns The spread.
 */
function threadsSpread(
  s: MockState,
  local: FriendsLocal,
  friendId?: string,
): ReactNode {
  const open = friendId ?? selectThreads(s, local).rows[0]?.friendId
  const page = open ? thread(s, local, open) : null
  return (
    <Spread
      left={<ThreadsScreen vm={selectThreads(s, local)} onClose={noop} />}
      right={page ?? <NoThreadPage />}
      selected={page ? open : undefined}
    />
  )
}

/**
 * 友だちの一覧 on the right page beside 友だち, the 「N人」 line marked by the ribbon.
 * @param s - Mock state.
 * @param local - Area state.
 * @returns The spread.
 */
function friendListSpread(s: MockState, local: FriendsLocal): ReactNode {
  return (
    <Spread
      left={<FriendsScreen vm={selectFriendsTab(s, local)} />}
      right={<FriendListScreen vm={selectFriendList(s, local)} onBack={noop} />}
      selected={friendListSelection}
    />
  )
}

/**
 * The unfriend sheet over the friend list.
 * @param s - Mock state.
 * @param step - Step of the sheet.
 * @returns The frame.
 */
function unfriend(s: MockState, step: UnfriendStep) {
  const vm = selectUnfriend(s, initialFriendsLocal, 'f-kenji')
  return (
    <WithSheet
      behind={
        <FriendListScreen
          vm={selectFriendList(s, initialFriendsLocal)}
          onBack={noop}
        />
      }
      detent={0.56}
    >
      {vm ? <UnfriendSheet vm={vm} initialStep={step} /> : null}
    </WithSheet>
  )
}

/**
 * The unfriend sheet on the book: laid on the right page over the friend list, 友だち on the left
 * page as it was.
 * @param s - Mock state.
 * @param step - Step of the sheet.
 * @returns The spread with the sheet.
 */
function unfriendSpread(s: MockState, step: UnfriendStep): ReactNode {
  const vm = selectUnfriend(s, initialFriendsLocal, 'f-kenji')
  return sheetBeside(
    <FriendsScreen vm={selectFriendsTab(s, initialFriendsLocal)} />,
    vm ? <UnfriendSheet vm={vm} initialStep={step} /> : null,
    { selected: friendListSelection, withChrome: true },
  )
}

/**
 * A sheet opened from a friend's meal, on the book: laid on the right page over the meal, 友だち
 * on the left page as it was, the ribbon at that meal.
 * @param s - Mock state.
 * @param mealId - The meal it was opened from.
 * @param sheet - The sheet's content, without its own ×.
 * @returns The spread with the sheet.
 */
function mealSheetSpread(
  s: MockState,
  mealId: string,
  sheet: ReactNode,
): ReactNode {
  return sheetBeside(
    <FriendsScreen vm={selectFriendsTab(s, initialFriendsLocal)} />,
    sheet,
    { selected: mealId, withChrome: true },
  )
}

/**
 * A sheet opened from a message, on the book: laid on the right page over the thread, the threads
 * on the left page as they were, the ribbon at the thread (メッセージ covers both pages, so no
 * bars). While the sheet is laid on, the side band holds only the sheet's ×: the cover's × comes
 * back once the sheet is closed, as a cover cannot be closed from under its sheet on an iPhone.
 * @param s - Mock state.
 * @param friendId - The thread it was opened from.
 * @param sheet - The sheet's content, without its own ×.
 * @returns The spread with the sheet.
 */
function threadSheetSpread(
  s: MockState,
  friendId: string,
  sheet: ReactNode,
): ReactNode {
  return sheetBeside(
    <ThreadsScreen vm={selectThreads(s, initialFriendsLocal)} />,
    sheet,
    { selected: friendId },
  )
}

/** Gallery entries of 友だち. */
export const entries: readonly GalleryEntry[] = [
  {
    id: 'friends',
    area: 'friends',
    title: '友だち',
    note: '友だちがシェアした食事を、日ごとに新しい順に。開いていない食事のある友だちは、顔の周りに金の輪 (ほかの SNS の新しいストーリーと同じ形)。顔の画像がない人は、頭文字でなく人の影。見えるのは品の写真とメモ、誰と、いつだけ',
    tab: 'friends',
    wide: (s) => friendsSpread(s, initialFriendsLocal),
    render: (s) => (
      <FriendsScreen vm={selectFriendsTab(s, initialFriendsLocal)} />
    ),
  },
  {
    id: 'friends-one',
    area: 'friends',
    title: '友だち (1人、1食)',
    note: '少ないとき。長い名前 (名前は12文字まで)。並んだ食事のあとは、いつもの終わりの一文 (見えるもの、見えないもの) だけ。これから増えることは予告しない',
    tab: 'friends',
    fresh: true,
    state: allSeen,
    wide: (s) => friendsSpread(s, oneFriendOneMeal),
    render: (s) => <FriendsScreen vm={selectFriendsTab(s, oneFriendOneMeal)} />,
  },
  {
    id: 'friends-waiting',
    area: 'friends',
    title: '友だち (1人、シェアはまだ)',
    note: '友だちになったばかり。日の見出しは置かず、シェアが両方向でどう届くかを書き、その下に友だちの食事の見本を薄く並べて紙に溶かす (日々の見本と同じ作り。名前は架空の友だち)',
    tab: 'friends',
    fresh: true,
    state: allSeen,
    variants: ['light', 'dark', 'large'],
    wide: (s) => friendsSpread(s, oneFriendWaiting),
    render: (s) => <FriendsScreen vm={selectFriendsTab(s, oneFriendWaiting)} />,
  },
  {
    id: 'friends-empty',
    area: 'friends',
    title: '友だち (0人)',
    note: '何ができるか、どうつながるか (会って QR)、何を見せないか (気持ち・順位・場所)',
    tab: 'friends',
    fresh: true,
    state: allSeen,
    wide: (s) => friendsSpread(s, firstUseFriendsLocal),
    render: (s) => (
      <FriendsScreen vm={selectFriendsTab(s, firstUseFriendsLocal)} />
    ),
  },
  {
    id: 'friends-empty-a',
    area: 'friends',
    title: '友だち (0人) a. 見本',
    note: '人の印と罫線の約束をやめ、返ってくるもの (スタンプとメッセージ)・見えるもの・見えないもの・つながり方を1段落にまとめる。文字が大きいときは、ボタンを段落の前に出し、小さな画面でも最初の画面に入れる。ボタンの下に、シェアを待つときと同じ友だちの食事の見本 (架空の友だち そら) を薄く並べて紙に溶かす。押せない',
    tab: 'friends',
    fresh: true,
    state: allSeen,
    variants: ['light', 'dark', 'large'],
    wide: (s) =>
      friendsSpread(s, firstUseFriendsLocal, { empty: { type: 'sample' } }),
    render: (s) => (
      <FriendsScreen
        vm={selectFriendsTab(s, firstUseFriendsLocal)}
        empty={{ type: 'sample' }}
      />
    ),
  },
  {
    id: 'friends-empty-b',
    area: 'friends',
    title: '友だち (0人) b. 友だちの印',
    note: '文と2つのボタンは a と同じ。上に、友だちの印を、押される前の枠 (捺印欄) で置く。しるしのまだの枠と同じく、外の線と帯だけを細い実線で引き、帯に「友だち」、日付の段は空ける。朱と日付は、友だちになったときに、2 人の半分がそろって刷られる (会った日)。見本は出さない',
    tab: 'friends',
    fresh: true,
    state: allSeen,
    variants: ['light', 'dark', 'large'],
    wide: (s) =>
      friendsSpread(s, firstUseFriendsLocal, {
        empty: { type: 'seal' },
      }),
    render: (s) => (
      <FriendsScreen
        vm={selectFriendsTab(s, firstUseFriendsLocal)}
        empty={{ type: 'seal' }}
      />
    ),
  },
  {
    id: 'qr-scan-done-b',
    area: 'friends',
    title: 'QR コードを読み取る (はじめての友だち) b. 友だちの印がそろう',
    note: '2つの人の印の代わりに、朱の友だちの印の2つの半分 (2 人の分) が寄ってきて、真ん中の細いすき間が閉じ、会った日の入った1つの印になる。割印のように (動きを減らす設定では動かさず、そろった印だけ。ここはそろったあとの形)。ほかは、はじめての友だちと同じ。カメラはいつも暗いので、明暗は分けない',
    lightStatus: true,
    fresh: true,
    variants: ['light', 'large'],
    wide: (s) => (
      <QrScanSpread
        vm={selectQrScan('done', true, {})}
        onClose={noop}
        seal={selectFriendSeal(s)}
        animate={false}
      />
    ),
    render: (s) => (
      <QrScanScreen
        vm={selectQrScan('done', true, {})}
        seal={selectFriendSeal(s)}
        animate={false}
      />
    ),
  },
  {
    id: 'qr-show-connected-b',
    area: 'friends',
    title: 'QR コードを見せる (読み取られた) b. 友だちの印がそろう',
    note: '2つの人の印の代わりに、朱の友だちの印の2つの半分 (2 人の分) が寄ってきて、真ん中の細いすき間が閉じ、会った日の入った1つの印になる。割印のように (動きを減らす設定では動かさず、そろった印だけ。ここはそろったあとの形)。ほかは、読み取られたときと同じ',
    variants: ['light', 'dark', 'large'],
    wide: (s) => (
      <QrShowSpread
        vm={selectQrShow(
          initialFriendsLocal,
          'gallery-qr',
          120,
          mockNewFriend,
          {},
        )}
        onClose={noop}
        seal={selectFriendSeal(s)}
        animate={false}
      />
    ),
    render: (s) => (
      <QrShowScreen
        vm={selectQrShow(
          initialFriendsLocal,
          'gallery-qr',
          120,
          mockNewFriend,
          {},
        )}
        onClose={noop}
        seal={selectFriendSeal(s)}
        animate={false}
      />
    ),
  },
  {
    id: 'name',
    area: 'friends',
    title: '名前を決める',
    note: '友だちの機能をはじめて使うときだけ、QR の手前で。友だちの画面での見え方を、自分の最後の食事を一覧の本物の行に入れて、その場で見せる',
    fresh: true,
    wide: (s) => (
      <NameSpread value="" onClose={noop} preview={selectNamePreview(s)} />
    ),
    render: (s) => (
      <NameScreen value="" onClose={noop} preview={selectNamePreview(s)} />
    ),
  },
  {
    id: 'name-long',
    area: 'friends',
    title: '名前を決める (長い名前)',
    note: '長い名前 (12文字まで)。入力欄は1行のまま (名前は短いので広げない)。プレビューは折り返して収まる',
    fresh: true,
    variants: ['light', 'dark'],
    wide: (s) => (
      <NameSpread
        value={mockLongNamedFriend.name}
        onClose={noop}
        preview={selectNamePreview(s)}
      />
    ),
    render: (s) => (
      <NameScreen
        value={mockLongNamedFriend.name}
        onClose={noop}
        preview={selectNamePreview(s)}
      />
    ),
  },
  {
    id: 'qr-show',
    area: 'friends',
    title: 'QR コードを見せる',
    note: 'いつも明るい紙に墨の QR。見せるたびに変わり、5分で切れて替わる。残りの時間は墨の細い線で、両端から真ん中へなめらかに縮む (残りだけを描き、溝は描かない)。現れるときは上から刷られるように。名前を変えるのは設定から',
    wide: () => (
      <QrShowSpread
        vm={selectQrShow(initialFriendsLocal, 'gallery-qr', 272)}
        animate={false}
        onClose={noop}
      />
    ),
    render: () => (
      <QrShowScreen
        vm={selectQrShow(initialFriendsLocal, 'gallery-qr', 272)}
        animate={false}
        onClose={noop}
      />
    ),
  },
  {
    id: 'qr-show-connected',
    area: 'friends',
    title: 'QR コードを見せる (読み取られた)',
    note: '相手が「友だちになる」を押すと、その場で知らせる。2つの印が寄り添う。シェアの既定が「自分だけ」なら、これから残す食事を見せるかを1度だけ聞く (どちらも選んでいない状態で出し、答えるまで「閉じる」は出さない)',
    variants: ['light', 'dark', 'large'],
    wide: () => (
      <QrShowSpread
        vm={selectQrShow(
          initialFriendsLocal,
          'gallery-qr',
          120,
          mockNewFriend,
          {},
        )}
        onClose={noop}
      />
    ),
    render: () => (
      <QrShowScreen
        vm={selectQrShow(
          initialFriendsLocal,
          'gallery-qr',
          120,
          mockNewFriend,
          {},
        )}
        onClose={noop}
      />
    ),
  },
  {
    id: 'qr-show-connected-answered',
    area: 'friends',
    title: 'QR コードを見せる (読み取られた · 見せると答えた)',
    note: '答えは1文で返し、「閉じる」と、その下に控えめなボタンで「続けて QR コードを表示」を出す。既定は設定の「友だち」になる',
    variants: ['light', 'dark'],
    wide: () => (
      <QrShowSpread
        vm={selectQrShow(
          initialFriendsLocal,
          'gallery-qr',
          120,
          mockNewFriend,
          {
            answer: 'friends',
          },
        )}
        onClose={noop}
      />
    ),
    render: () => (
      <QrShowScreen
        vm={selectQrShow(
          initialFriendsLocal,
          'gallery-qr',
          120,
          mockNewFriend,
          { answer: 'friends' },
        )}
        onClose={noop}
      />
    ),
  },
  {
    id: 'qr-scan',
    area: 'friends',
    title: 'QR コードを読み取る',
    note: 'カメラはいつも暗い。閉じるは右上。読み取る側からも、自分のコードを見せる側に移れる',
    lightStatus: true,
    variants: ['light', 'large'],
    wide: () => (
      <QrScanSpread vm={selectQrScan('scanning', false)} onClose={noop} />
    ),
    render: () => <QrScanScreen vm={selectQrScan('scanning', false)} />,
  },
  {
    id: 'qr-scan-found',
    area: 'friends',
    title: 'QR コードを読み取る (はるかさん)',
    note: '「はるかさんと友だちになりますか？」。枠は金に変わって、コードに寄る',
    lightStatus: true,
    variants: ['light', 'large'],
    wide: () => (
      <QrScanSpread vm={selectQrScan('found', false)} onClose={noop} />
    ),
    render: () => <QrScanScreen vm={selectQrScan('found', false)} />,
  },
  {
    id: 'qr-scan-done',
    area: 'friends',
    title: 'QR コードを読み取る (はじめての友だち)',
    note: '友だちになった直後に、これから残す食事を「友だちにも見せますか？」と1度だけ聞く (見せる設定は友だち全員にかかるので、名前は出さない)。「見せる」「いまは自分だけ」はどちらも選んでいない状態で出し、答えるまで「閉じる」は出さない',
    lightStatus: true,
    fresh: true,
    variants: ['light', 'large'],
    wide: () => (
      <QrScanSpread vm={selectQrScan('done', true, {})} onClose={noop} />
    ),
    render: () => <QrScanScreen vm={selectQrScan('done', true, {})} />,
  },
  {
    id: 'qr-scan-done-self',
    area: 'friends',
    title: 'QR コードを読み取る (はじめての友だち · いまは自分だけ)',
    note: '答えは1文で返す。これまでの記録も、これから残す食事も自分だけのまま。食事ごとに「友だち」を選べることを添える',
    lightStatus: true,
    fresh: true,
    variants: ['light'],
    wide: () => (
      <QrScanSpread
        vm={selectQrScan('done', true, { answer: 'self' })}
        onClose={noop}
      />
    ),
    render: () => (
      <QrScanScreen
        vm={selectQrScan('done', true, {
          answer: 'self',
        })}
      />
    ),
  },
  {
    id: 'qr-scan-expired',
    area: 'friends',
    title: 'QR コードを読み取る (切れている)',
    note: 'スクリーンショットが回ってきたときなど',
    lightStatus: true,
    variants: ['light'],
    wide: () => (
      <QrScanSpread vm={selectQrScan('expired', false)} onClose={noop} />
    ),
    render: () => <QrScanScreen vm={selectQrScan('expired', false)} />,
  },
  {
    id: 'friend-meal',
    area: 'friends',
    title: '友だちの食事',
    note: '品ごとに撮ったままの写真とメモ。場所・種類・気持ちは見せない。下に、ふたりにだけ見えることを添えて、スタンプとメッセージ。スタンプはふつうの絵文字。いつも同じ代表の4つを並べ、右の「ほかのスタンプ」でシートを開く。何度でも送れる',
    tab: 'friends',
    wide: (s) => friendsSpread(s, initialFriendsLocal, { mealId: 'fm-3' }),
    render: (s) => meal(s, initialFriendsLocal, 'fm-3'),
  },
  {
    id: 'friend-meal-sent',
    area: 'friends',
    title: '友だちの食事 (送ったあと)',
    note: '押すたびに送る。印はほかの印と同じ押す動き (墨の重さ) で一度押され、触れた瞬間に軽く振動し、墨が引いて輪に戻る。押した状態は残さず、送ったものはやりとりに流れる。送ると右に「やりとりを見る」',
    tab: 'friends',
    variants: ['light', 'dark', 'large'],
    wide: (s) => friendsSpread(s, reacted, { mealId: 'fm-2' }),
    render: (s) => meal(s, reacted, 'fm-2'),
  },
  {
    id: 'friend-meal-burst',
    area: 'friends',
    title: '友だちの食事 (スタンプを送った瞬間)',
    note: '送った絵文字がたくさん、画面の下から上へ揺れながら流れて消える (止めた一瞬)。並びの印からもシートからも同じ。動きを減らす設定では流さない',
    tab: 'friends',
    variants: ['light', 'dark'],
    wide: (s) => {
      const vm = selectFriendMeal(s, reacted, 'fm-2')
      return friendsSpread(s, reacted, {
        page: vm ? (
          <FriendMealScreen
            vm={vm}
            onMore={noop}
            burst={{ stamp: '😋', n: 7 }}
            burstStill={0.42}
          />
        ) : undefined,
      })
    },
    render: (s) => {
      const vm = selectFriendMeal(s, reacted, 'fm-2')
      return vm ? (
        <FriendMealScreen
          vm={vm}
          onBack={noop}
          onMore={noop}
          burst={{ stamp: '😋', n: 7 }}
          burstStill={0.42}
        />
      ) : null
    },
  },
  {
    id: 'friend-meal-stamps',
    area: 'friends',
    title: 'ほかのスタンプ',
    note: 'ほかの SNS と同じく、基本の絵文字をすべて選べる (アプリは絵文字のライブラリから。モックは一部)。名前で探せ、上のタブで群へ飛ぶ。選ぶと、その絵文字に印が押されて送り、シートが下りる',
    variants: ['light', 'dark', 'large'],
    wideTab: 'friends',
    wide: (s) => mealSheetSpread(s, 'fm-3', <StampSheet />),
    render: (s) => (
      <WithSheet
        behind={meal(s, initialFriendsLocal, 'fm-3')}
        detent={largeDetent}
      >
        <StampSheet onClose={noop} />
      </WithSheet>
    ),
  },
  {
    id: 'friend-meal-stamps-search',
    area: 'friends',
    title: 'ほかのスタンプ (名前で探す)',
    note: 'カタカナとひらがなは、どちらで打っても見つかる',
    variants: ['light'],
    wideTab: 'friends',
    wide: (s) =>
      mealSheetSpread(s, 'fm-3', <StampSheet initialQuery="はーと" />),
    render: (s) => (
      <WithSheet
        behind={meal(s, initialFriendsLocal, 'fm-3')}
        detent={largeDetent}
      >
        <StampSheet initialQuery="はーと" onClose={noop} />
      </WithSheet>
    ),
  },
  {
    id: 'friend-meal-long',
    area: 'friends',
    title: '友だちの食事 (長い名前、写真のない品)',
    note: '長い品名と、写真のない品の札',
    tab: 'friends',
    variants: ['light', 'dark'],
    wide: (s) => friendsSpread(s, initialFriendsLocal, { mealId: 'fm-7' }),
    render: (s) => meal(s, initialFriendsLocal, 'fm-7'),
  },
  {
    id: 'report',
    area: 'friends',
    title: '通報 (友だちの食事)',
    note: '理由を選んで送る。通報したものは自分から見えなくなり、運営に届く。相手には知らせない',
    variants: ['light', 'dark', 'large'],
    wideTab: 'friends',
    wide: (s) => {
      const vm = selectReport(s, initialFriendsLocal, {
        type: 'meal',
        id: 'fm-2',
      })
      return mealSheetSpread(
        s,
        'fm-2',
        vm ? <ReportSheet vm={vm} initialReason="photo" /> : null,
      )
    },
    render: (s) => {
      const vm = selectReport(s, initialFriendsLocal, {
        type: 'meal',
        id: 'fm-2',
      })
      return (
        <WithSheet behind={meal(s, initialFriendsLocal, 'fm-2')} detent={0.78}>
          {vm ? (
            <ReportSheet vm={vm} initialReason="photo" onClose={noop} />
          ) : null}
        </WithSheet>
      )
    },
  },
  {
    id: 'message-menu',
    area: 'friends',
    title: 'メッセージの … (コピー・通報する)',
    note: '相手のメッセージの時刻の横の … から (長く押しても同じ)。そのメッセージを引いて、コピーと通報する。読んでいるその場で通報でき、選び直さない',
    variants: ['light', 'dark'],
    wide: (s) => {
      const vm = selectMessageSheet(s, initialFriendsLocal, 'msg-c5')
      return threadSheetSpread(
        s,
        'f-chinatsu',
        vm ? <MessageSheet vm={vm} /> : null,
      )
    },
    render: (s) => {
      const vm = selectMessageSheet(s, initialFriendsLocal, 'msg-c5')
      return (
        <WithSheet
          behind={thread(s, initialFriendsLocal, 'f-chinatsu')}
          detent={0.4}
        >
          {vm ? <MessageSheet vm={vm} onClose={noop} /> : null}
        </WithSheet>
      )
    },
  },
  {
    id: 'report-message',
    area: 'friends',
    title: '通報 (メッセージの … から)',
    note: '「通報する」を押すと、同じシートで理由へ進む',
    variants: ['light', 'dark'],
    wide: (s) => {
      const vm = selectMessageSheet(s, initialFriendsLocal, 'msg-c5')
      return threadSheetSpread(
        s,
        'f-chinatsu',
        vm ? <MessageSheet vm={vm} initialReport="reason" /> : null,
      )
    },
    render: (s) => {
      const vm = selectMessageSheet(s, initialFriendsLocal, 'msg-c5')
      return (
        <WithSheet
          behind={thread(s, initialFriendsLocal, 'f-chinatsu')}
          detent={0.78}
        >
          {vm ? (
            <MessageSheet vm={vm} initialReport="reason" onClose={noop} />
          ) : null}
        </WithSheet>
      )
    },
  },
  {
    id: 'report-done',
    area: 'friends',
    title: '通報 (送ったあと)',
    note: 'お礼と、続けてブロックする道',
    variants: ['light', 'dark'],
    wideTab: 'friends',
    wide: (s) => {
      const vm = selectReport(s, initialFriendsLocal, {
        type: 'meal',
        id: 'fm-2',
      })
      return mealSheetSpread(
        s,
        'fm-2',
        vm ? <ReportSheet vm={vm} initialStep="done" /> : null,
      )
    },
    render: (s) => {
      const vm = selectReport(s, initialFriendsLocal, {
        type: 'meal',
        id: 'fm-2',
      })
      return (
        <WithSheet behind={meal(s, initialFriendsLocal, 'fm-2')} detent={0.78}>
          {vm ? (
            <ReportSheet vm={vm} initialStep="done" onClose={noop} />
          ) : null}
        </WithSheet>
      )
    },
  },
  {
    id: 'threads',
    area: 'friends',
    title: 'メッセージ (スレッドの一覧)',
    note: '友だちごとに1つ。未読は朱の点。ほかの友だちには、やりとりがあることも中身も見えない',
    tab: 'friends',
    wideTab: null,
    wide: (s) => threadsSpread(s, initialFriendsLocal),
    render: (s) => (
      <ThreadsScreen vm={selectThreads(s, initialFriendsLocal)} onBack={noop} />
    ),
  },
  {
    id: 'threads-one',
    area: 'friends',
    title: 'メッセージ (1つ)',
    note: '少ないとき',
    tab: 'friends',
    state: allSeen,
    variants: ['light', 'dark', 'large'],
    wideTab: null,
    wide: (s) => threadsSpread(s, oneStamp),
    render: (s) => (
      <ThreadsScreen vm={selectThreads(s, oneStamp)} onBack={noop} />
    ),
  },
  {
    id: 'thread',
    area: 'friends',
    title: 'スレッド (千夏さん)',
    note: '相手は紙の色、自分は墨の短冊。スタンプはページに押す。どの食事への反応かは、上に添えた写真で分かる。ほかのメッセージのアプリと同じく、タブバーといまの食事の帯は隠し、書く欄を下に置く',
    wide: (s) => threadsSpread(s, initialFriendsLocal, 'f-chinatsu'),
    render: (s) => thread(s, initialFriendsLocal, 'f-chinatsu'),
  },
  {
    id: 'thread-one',
    area: 'friends',
    title: 'スレッド (スタンプ1つ)',
    note: '少ないとき。返事が届く場所を書いておく',
    state: allSeen,
    variants: ['light', 'dark', 'large'],
    wide: (s) => threadsSpread(s, oneStamp, mockLongNamedFriend.id),
    render: (s) => thread(s, oneStamp, mockLongNamedFriend.id),
  },
  {
    id: 'friend-list',
    area: 'friends',
    title: '友だちの一覧',
    note: '「友だちN人」から。いつから友だちか、… から友だちをやめる・ブロック、QR で足す',
    tab: 'friends',
    wide: (s) => friendListSpread(s, initialFriendsLocal),
    render: (s) => (
      <FriendListScreen
        vm={selectFriendList(s, initialFriendsLocal)}
        onBack={noop}
      />
    ),
  },
  {
    id: 'friend-list-one',
    area: 'friends',
    title: '友だちの一覧 (1人)',
    note: '少ないとき',
    tab: 'friends',
    state: allSeen,
    variants: ['light', 'dark', 'large'],
    wide: (s) => friendListSpread(s, oneFriendOneMeal),
    render: (s) => (
      <FriendListScreen
        vm={selectFriendList(s, oneFriendOneMeal)}
        onBack={noop}
      />
    ),
  },
  {
    id: 'unfriend',
    area: 'friends',
    title: '友だちをやめる・ブロック',
    note: '2つの道と、その意味。どちらも相手には知らせない',
    variants: ['light', 'dark', 'large'],
    wideTab: 'friends',
    wide: (s) => unfriendSpread(s, 'choose'),
    render: (s) => unfriend(s, 'choose'),
  },
  {
    id: 'unfriend-block',
    area: 'friends',
    title: '友だちをやめる・ブロック (ブロックの確認)',
    note: '何が起きるか、どこで解除できるかを書いて 1 度だけ確かめる',
    variants: ['light', 'dark'],
    wideTab: 'friends',
    wide: (s) => unfriendSpread(s, 'block'),
    render: (s) => unfriend(s, 'block'),
  },
]
