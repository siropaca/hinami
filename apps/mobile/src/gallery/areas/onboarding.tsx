import { photos } from '../../mock/photos'
import { lastKeptId } from '../../mock/record'
import { selectNotif, selectWelcome } from '../../mock/settings'
import type { MockState } from '../../mock/store'
import { ConsentScreen } from '../../screens/onboarding/ConsentScreen'
import { NotifScreen } from '../../screens/onboarding/NotifScreen'
import { WelcomeScreen } from '../../screens/onboarding/WelcomeScreen'
import { AccountDeletedScreen } from '../../screens/settings/AccountScreen'
import type { GalleryEntry } from '../types'
import { firstShot, OverSheet } from './record'

/** Stands in for navigation in the gallery, so the close button is drawn. */
function noop(): void {}

/**
 * The photo of the first record (the shot just taken), the consent's example.
 * @param s - Mock state after the first shot.
 * @returns The photo.
 */
function firstPhoto(s: MockState) {
  const id = s.items.find((i) => i.id === lastKeptId(s))?.photoId
  return id ? photos[id] : undefined
}

/** Gallery entries of はじめて開いたとき. The next steps (日々0件, the hint card) are in 日々. */
export const entries: readonly GalleryEntry[] = [
  {
    id: 'welcome',
    area: 'onboarding',
    title: 'ようこそ',
    note: '1枚だけ。皿と箸が描かれ (皿の縁 → 箸を置く)、アルバムの最初の頁に罫が引かれて朝 · 昼 · 夜が並ぶ。何ができるかを 3 行。「Appleで続ける」を先に、「Google で続ける」を次に、同意の言葉と一緒に下に留める (上だけがスクロールする)。一覧は動きを減らす設定で描く',
    fresh: true,
    render: () => <WelcomeScreen vm={selectWelcome()} />,
  },
  {
    id: 'welcome-signin',
    area: 'onboarding',
    title: 'ようこそ (Google のサインインの確かめ)',
    note: 'Google を選んだときだけ OS が出す確かめ。アプリでは OS が描く (モックは代わりに描く)。Apple は OS のシートがそのまま開く',
    variants: ['light', 'dark'],
    fresh: true,
    render: () => <WelcomeScreen vm={selectWelcome()} signingIn />,
  },
  {
    id: 'notif',
    area: 'onboarding',
    title: '通知のお願い',
    note: '先に HINAMI の画面で、届く通知の例と4つの種類を見せる。「受け取る」だけ OS の許可へ、「あとで」は何も聞かない。2つのボタンは下に留める',
    fresh: true,
    render: () => <NotifScreen vm={selectNotif(false, false)} />,
  },
  {
    id: 'notif-os',
    area: 'onboarding',
    title: '通知のお願い (OS の許可)',
    note: '「受け取る」を押したときだけ出る。OS は1回しか聞けない',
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
    note: 'カメラの前には聞かない。はじめて残した直後に、帯へ日付印が押されてからシートで開く。いま撮った写真を見本にし、種類と名前の欄はまだ空のまま。2つを別々に聞き、どちらにも印を付けておかない。答えは行の右の印',
    fresh: true,
    state: firstShot,
    render: (s) => (
      <OverSheet state={s} detent={0.94}>
        <ConsentScreen onClose={noop} answers={{}} photo={firstPhoto(s)} />
      </OverSheet>
    ),
  },
  {
    id: 'consent-answered',
    area: 'onboarding',
    title: '写真を AI に送る同意 (答えたところ)',
    note: '2つとも答えると「続ける」が押せる。答えはどちらも同じ重さ。送るを選ぶと、いま残した記録もその場で読み取る',
    variants: ['light', 'dark', 'large'],
    fresh: true,
    state: firstShot,
    render: (s) => (
      <OverSheet state={s} detent={0.94}>
        <ConsentScreen
          onClose={noop}
          answers={{ sendToAI: true, improve: false }}
          photo={firstPhoto(s)}
        />
      </OverSheet>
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
