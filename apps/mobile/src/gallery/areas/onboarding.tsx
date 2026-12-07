import { Spread } from '../../components/Spread'
import {
  initialSettings,
  selectDeleteAccount,
  selectNotif,
  selectWelcome,
} from '../../mock/settings'
import {
  NotifSamplePage,
  NotifScreen,
} from '../../screens/onboarding/NotifScreen'
import type { NotifVM } from '../../screens/onboarding/types'
import {
  WelcomeFrontispiece,
  WelcomeScreen,
} from '../../screens/onboarding/WelcomeScreen'
import {
  AccountDeletedScreen,
  AccountDeletedStaysPage,
} from '../../screens/settings/AccountScreen'
import type { GalleryEntry } from '../types'

/**
 * 通知のお願い on the book: the notification that would arrive, large on the left page, and the
 * question with its buttons on the right page (direction.md "広い画面").
 * @param vm - The page.
 * @param asking - The OS prompt is showing (centred on the whole screen).
 * @returns The spread.
 */
function notifSpread(vm: NotifVM, asking = false) {
  return (
    <Spread
      left={<NotifSamplePage vm={vm} />}
      right={<NotifScreen vm={vm} asking={asking} sampleBeside />}
    />
  )
}

/** Screens of はじめて開いたとき. The next steps (日々0件, the hint card) are in 日々. */
const screens: readonly GalleryEntry[] = [
  {
    id: 'welcome',
    area: 'onboarding',
    title: 'ようこそ',
    note: '1枚だけ。皿と箸が描かれ (皿の縁 → 箸を置く)、アルバムの最初のページに罫が引かれて朝 · 昼 · 夜が並ぶ。写真の下には時刻と、品の名前と店の名前を軽く添える (品や店まで残せると分かる程度で、本物のページの写しにはしない)。何ができるかを 3 行。「Google で続ける」を同意の言葉と一緒に下に留める (上だけがスクロールする)。同意の言葉には、写真を AI に送って種類と名前を読み取ることも 1 文で書き、別の同意の画面は作らない。一覧は動きを減らす設定で描く',
    fresh: true,
    wide: () => (
      <Spread
        left={<WelcomeFrontispiece />}
        right={<WelcomeScreen vm={selectWelcome()} titleBeside />}
      />
    ),
    render: () => <WelcomeScreen vm={selectWelcome()} />,
  },
  {
    id: 'welcome-signin',
    area: 'onboarding',
    title: 'ようこそ (Google のサインインの確かめ)',
    note: 'Google を選んだときだけ OS が出す確かめ。アプリでは OS が描く (モックは代わりに描く)',
    variants: ['light', 'dark'],
    fresh: true,
    wide: () => (
      <Spread
        left={<WelcomeFrontispiece />}
        right={<WelcomeScreen vm={selectWelcome()} titleBeside signingIn />}
      />
    ),
    render: () => <WelcomeScreen vm={selectWelcome()} signingIn />,
  },
  {
    id: 'notif',
    area: 'onboarding',
    title: '通知のお願い',
    note: '先に HINAMI の画面で、届く通知の例と4つの種類を見せる。「受け取る」だけ OS の許可へ、「あとで」は何も聞かない。2つのボタンは下に留める',
    fresh: true,
    wide: () => notifSpread(selectNotif(false, false)),
    render: () => <NotifScreen vm={selectNotif(false, false)} />,
  },
  {
    id: 'notif-os',
    area: 'onboarding',
    title: '通知のお願い (OS の許可)',
    note: '「受け取る」を押したときだけ出る。OS は1回しか聞けない',
    variants: ['light', 'dark'],
    wide: () => notifSpread(selectNotif(false, false), true),
    render: () => <NotifScreen vm={selectNotif(false, false)} asking />,
  },
  {
    id: 'notif-promo',
    area: 'onboarding',
    title: '通知のお願い (お知らせが宣伝を含むとき)',
    note: '宣伝を含むと決めたときだけ、受け取るかを別に聞く。既定はオフ (審査ガイドライン 4.5.4)',
    variants: ['light', 'dark', 'large'],
    wide: () => notifSpread(selectNotif(true, false)),
    render: () => <NotifScreen vm={selectNotif(true, false)} />,
  },
  {
    id: 'delete-account-done',
    area: 'onboarding',
    title: 'アカウントを削除したあと',
    note: '静かな最後のページ。「はじめの画面へ」でようこそに戻る',
    variants: ['light', 'dark'],
    wide: (s) => (
      <Spread
        left={
          <AccountDeletedStaysPage
            stays={selectDeleteAccount(s, initialSettings).stays}
          />
        }
        right={<AccountDeletedScreen />}
      />
    ),
    render: () => <AccountDeletedScreen />,
  },
]

/** Gallery entries of はじめて開いたとき. */
export const entries: readonly GalleryEntry[] = screens
