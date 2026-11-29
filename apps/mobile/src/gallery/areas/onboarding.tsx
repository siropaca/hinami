import { photos } from '../../mock/photos'
import { selectNotif, selectWelcome } from '../../mock/settings'
import { ConsentScreen } from '../../screens/onboarding/ConsentScreen'
import { NotifScreen } from '../../screens/onboarding/NotifScreen'
import { WelcomeScreen } from '../../screens/onboarding/WelcomeScreen'
import { AccountDeletedScreen } from '../../screens/settings/AccountScreen'
import type { GalleryEntry } from '../types'

/** Stands in for navigation in the gallery, so the close button is drawn. */
function noop(): void {}

/** Gallery entries of はじめて開いたとき. The next steps (日々 0 件, the hint card) are in 日々. */
export const entries: readonly GalleryEntry[] = [
  {
    id: 'welcome',
    area: 'onboarding',
    title: 'ようこそ',
    note: '1 枚だけ。皿と箸が描かれ (皿の縁 → 箸を置く)、アルバムの最初の頁に罫が引かれて朝 · 昼 · 夜が並ぶ。何ができるかを 3 行、「Google で続ける」と同意の言葉。一覧は動きを減らす設定で描く',
    render: () => <WelcomeScreen vm={selectWelcome()} />,
  },
  {
    id: 'welcome-signin',
    area: 'onboarding',
    title: 'ようこそ (Google のサインインの確かめ)',
    note: 'OS が出す確かめ。アプリでは OS が描く (モックは代わりに描く)',
    variants: ['light', 'dark'],
    render: () => <WelcomeScreen vm={selectWelcome()} signingIn />,
  },
  {
    id: 'notif',
    area: 'onboarding',
    title: '通知のお願い',
    note: '先に HINAMI の画面で、届く通知の例と 4 つの種類を見せる。「受け取る」だけ OS の許可へ、「あとで」は何も聞かない',
    render: () => <NotifScreen vm={selectNotif(false, false)} />,
  },
  {
    id: 'notif-os',
    area: 'onboarding',
    title: '通知のお願い (OS の許可)',
    note: '「受け取る」を押したときだけ出る。OS は 1 回しか聞けない',
    variants: ['light', 'dark'],
    render: () => <NotifScreen vm={selectNotif(false, false)} asking />,
  },
  {
    id: 'notif-promo',
    area: 'onboarding',
    title: '通知のお願い (お知らせが宣伝を含むとき)',
    note: '宣伝を含むと決めたときだけ、受け取るかを別に聞く。既定はオフ (審査ガイドライン 4.5.4)',
    variants: ['light', 'dark', 'large'],
    render: () => <NotifScreen vm={selectNotif(true, false)} />,
  },
  {
    id: 'consent',
    area: 'onboarding',
    title: '写真を AI に送る同意 · 判定の改善に使うか',
    note: 'はじめてカメラのボタンを押したとき、カメラの許可の前に 1 回。2 つを別々に聞き、どちらにも印を付けておかない',
    render: () => (
      <ConsentScreen onClose={noop} answers={{}} photo={photos.coffee3} />
    ),
  },
  {
    id: 'consent-answered',
    area: 'onboarding',
    title: '写真を AI に送る同意 (答えたところ)',
    note: '2 つとも答えると「続ける」が押せる。答えはどちらも同じ重さ',
    variants: ['light', 'dark', 'large'],
    render: () => (
      <ConsentScreen
        onClose={noop}
        answers={{ sendToAI: true, improve: false }}
        photo={photos.coffee3}
      />
    ),
  },
  {
    id: 'delete-account-done',
    area: 'onboarding',
    title: 'アカウントを削除したあと',
    note: '静かな最後の頁。「はじめの画面へ」でようこそに戻る',
    variants: ['light', 'dark'],
    render: () => <AccountDeletedScreen />,
  },
]
