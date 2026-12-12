import type { ReactNode } from 'react'
import { View } from 'react-native'
import { fitDetent, SheetFrame } from '../../components/Sheet'
import { Spread } from '../../components/Spread'
import {
  contactSampleImages,
  freshSettings,
  initialSettings,
  type SettingsState,
  selectAccount,
  selectBlocked,
  selectContact,
  selectDeleteAccount,
  selectHomes,
  selectLicenses,
  selectNews,
  selectNotInMemories,
  selectNotInTaste,
  selectNotice,
  selectNotifications,
  selectSettings,
} from '../../mock/settings'
import type { MockState } from '../../mock/store'
import {
  AccountScreen,
  DeleteAccountScreen,
} from '../../screens/settings/AccountScreen'
import { ContactScreen } from '../../screens/settings/ContactScreen'
import {
  NameScreen,
  ShareDefaultScreen,
} from '../../screens/settings/FriendSettingsScreens'
import { LicensesScreen } from '../../screens/settings/LicensesScreen'
import { NewsScreen, NoticeScreen } from '../../screens/settings/NewsScreen'
import { NotificationsScreen } from '../../screens/settings/NotificationsScreen'
import {
  AddPeriodSheet,
  SettingsListScreen,
} from '../../screens/settings/SettingsListScreen'
import { SettingsScreen } from '../../screens/settings/SettingsScreen'
import type { GalleryEntry } from '../types'
import { besideList, sheetBeside } from '../wide'

/** Stands in for navigation in the gallery, so the back button is drawn. */
function noop(): void {}

/** The version shown in the gallery (the app reads it from its config). */
const version = '0.1.0'

/** A new account a few days in: nothing hidden or learned yet, friends not started. */
const early: SettingsState = { ...freshSettings, permission: 'granted' }

/**
 * Settings with a long shop name among the hidden memories (checks long names).
 * @returns Settings.
 */
function withLongNames(): SettingsState {
  return {
    ...initialSettings,
    notInMemories: [
      {
        type: 'shop',
        id: 'nm-long',
        name: 'ワインと季節の料理 ル・プティ・ジャルダン 恵比寿本店',
        area: '恵比寿',
      },
      ...initialSettings.notInMemories,
    ],
  }
}

/**
 * Trims the mock to a single morning (for the sparse states).
 * @param s - Mock state.
 * @returns The state with only today's coffee.
 */
function oneMeal(s: MockState): MockState {
  const meal = s.meals.find((m) => m.id === 'm-1129-yuge')
  return {
    ...s,
    meals: meal ? [meal] : [],
    items: s.items.filter((i) => i.mealId === 'm-1129-yuge'),
    achievements: s.achievements.map((a) => ({
      ...a,
      stages: a.stages.map((st) => ({ ...st, unlockedAt: undefined })),
    })),
    rankings: {},
  }
}

/**
 * 設定 as the left page of a spread (iPhone Duo, open like a book), beside what it opened. It
 * covers both pages (direction.md "広い画面"), so × at the top of the side band closes it in
 * place of back, and the bars are hidden.
 * @param s - Mock state.
 * @param settings - Settings state.
 * @returns The list.
 */
function settingsList(s: MockState, settings: SettingsState) {
  return (
    <SettingsScreen
      onClose={noop}
      vm={selectSettings(s, settings, version)}
      mockRows={settings === initialSettings}
    />
  )
}

/**
 * 設定 with お知らせ, its first row, open beside it.
 * @param s - Mock state.
 * @param settings - Settings state.
 * @returns The spread.
 */
function settingsSpread(s: MockState, settings: SettingsState) {
  return (
    <Spread
      left={settingsList(s, settings)}
      right={<NewsScreen vm={selectNews(s, settings)} />}
      selected="news"
    />
  )
}

/**
 * アカウントを削除 on the book: アカウント, where it was opened, on the left page (its back
 * returns to 設定, its × closes 設定), the ribbon at the row.
 * @param page - アカウントを削除, the right page.
 * @returns The spread.
 */
function deleteAccountSpread(page: ReactNode): ReactNode {
  return (
    <Spread
      left={
        <AccountScreen
          onBack={noop}
          onClose={noop}
          vm={selectAccount(initialSettings)}
        />
      }
      right={page}
      selected="deleteAccount"
    />
  )
}

/**
 * The row of 設定 each screen is opened from: on the book, the ribbon marks it on the left page.
 * Keyed by the gallery entry.
 */
const openedFrom: Readonly<Record<string, string>> = {
  news: 'news',
  'news-one': 'news',
  'news-empty': 'news',
  'settings-notifications': 'notifications',
  'settings-notifications-later': 'notifications',
  'settings-notifications-asking': 'notifications',
  'settings-notifications-denied': 'notifications',
  'settings-sub': 'notInTaste',
  'settings-sub-taste-empty': 'notInTaste',
  'settings-sub-homes': 'homes',
  'settings-sub-memories': 'notInMemories',
  'settings-sub-empty': 'notInMemories',
  'settings-sub-blocked': 'blocked',
  'settings-name': 'name',
  'settings-share': 'share',
  'settings-contact': 'contact',
  'settings-contact-filled': 'contact',
  'settings-contact-images-full': 'contact',
  'settings-contact-sent': 'contact',
  'settings-licenses': 'licenses',
  account: 'account',
  'account-signed-out': 'account',
  'account-signout': 'account',
}

/** Screens of 設定 and お知らせ. */
const screens: readonly GalleryEntry[] = [
  {
    id: 'settings',
    area: 'settings',
    title: '設定',
    note: 'お知らせと通知を先頭に、記録 · 好みと思い出 · 写真と AI · 友だち · アカウント · HINAMI について。灰色の箱にせず、紙の上に節の罫で組む。足もとに奥付 (ロゴとバージョン)',
    tab: 'days',
    wide: (s) => settingsSpread(s, initialSettings),
    render: (s) => (
      <SettingsScreen
        onBack={noop}
        vm={selectSettings(s, initialSettings, version)}
        mockRows
      />
    ),
  },
  {
    id: 'settings-early',
    area: 'settings',
    fresh: true,
    title: '設定 (はじめたばかり)',
    note: '友だちの機能を使う前は、名前 · はじめの見せ方 · ブロックした人を出さない。0件の行は値を出さず、「なし」を並べない',
    tab: 'days',
    variants: ['light', 'dark'],
    wide: (s) => settingsSpread(s, early),
    render: (s) => (
      <SettingsScreen onBack={noop} vm={selectSettings(s, early, version)} />
    ),
  },
  {
    id: 'news',
    area: 'settings',
    title: 'お知らせ',
    note: '運営からのお知らせ (日々のカードで一度出したもの) と、さかのぼって獲得したしるしを新しい順に。未読は朱の点と「未読」の文字',
    tab: 'days',
    render: (s) => (
      <NewsScreen onBack={noop} vm={selectNews(s, initialSettings)} />
    ),
  },
  {
    id: 'news-one',
    area: 'settings',
    title: 'お知らせ (1件だけ)',
    note: 'はじめのうちは、ようこその 1 通だけ',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    render: (s) => {
      const vm = selectNews(s, initialSettings)
      return (
        <NewsScreen
          onBack={noop}
          vm={{ entries: vm.entries.filter((e) => e.id === 'n-2') }}
        />
      )
    },
  },
  {
    id: 'news-empty',
    area: 'settings',
    fresh: true,
    title: 'お知らせ (まだない)',
    note: '空の一行に、何がいつ並ぶかを書く',
    tab: 'days',
    variants: ['light', 'dark'],
    render: () => <NewsScreen onBack={noop} vm={{ entries: [] }} />,
  },
  {
    id: 'news-notice',
    area: 'settings',
    title: 'お知らせ (1 通を開く)',
    note: '短い手紙のように、日付 · 題 · 本文。プッシュ通知からもここに来る',
    tab: 'days',
    wide: (s) => {
      const vm = selectNotice('n-1')
      return (
        <Spread
          left={
            <NewsScreen
              onBack={noop}
              onClose={noop}
              vm={selectNews(s, initialSettings)}
            />
          }
          right={vm ? <NoticeScreen vm={vm} /> : null}
          selected="n-1"
        />
      )
    },
    render: () => {
      const vm = selectNotice('n-1')
      return vm ? <NoticeScreen onBack={noop} vm={vm} /> : null
    },
  },
  {
    id: 'settings-notifications',
    area: 'settings',
    title: '通知',
    note: '種類ごとに止める。記録をうながす通知は送らない',
    tab: 'days',
    render: () => (
      <NotificationsScreen
        onBack={noop}
        vm={selectNotifications(initialSettings)}
      />
    ),
  },
  {
    id: 'settings-notifications-later',
    area: 'settings',
    title: '通知 (はじめに「あとで」を選んだ人)',
    note: '何が届くかを見せてから「受け取る」。押したときだけ OS が許可を聞く',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    render: () => (
      <NotificationsScreen
        onBack={noop}
        vm={selectNotifications({ ...initialSettings, permission: 'notAsked' })}
      />
    ),
  },
  {
    id: 'settings-notifications-asking',
    area: 'settings',
    title: '通知 (OS の許可)',
    note: 'OS の確かめ (アプリでは OS が描く。モックは代わりに描く)',
    tab: 'days',
    variants: ['light', 'dark'],
    render: () => (
      <NotificationsScreen
        onBack={noop}
        vm={selectNotifications({ ...initialSettings, permission: 'notAsked' })}
        asking
      />
    ),
  },
  {
    id: 'settings-notifications-denied',
    area: 'settings',
    title: '通知 (iPhone の設定でオフ)',
    note: 'HINAMI からは聞き直せないので、iPhone の設定へ案内する',
    tab: 'days',
    variants: ['light', 'dark'],
    render: () => (
      <NotificationsScreen
        onBack={noop}
        vm={selectNotifications({ ...initialSettings, permission: 'denied' })}
      />
    ),
  },
  {
    id: 'settings-sub',
    area: 'settings',
    title: '好みに入れない',
    note: '一覧で見て戻す画面。期間と記録に分け、戻すは 1 タップ。期間はここから足す',
    tab: 'days',
    render: (s) => (
      <SettingsListScreen
        onBack={noop}
        vm={selectNotInTaste(s, initialSettings)}
      />
    ),
  },
  {
    id: 'settings-sub-add',
    area: 'settings',
    title: '好みに入れない · 期間を足す',
    note: 'シート (タブバーの上に開く)。はじめとおわりは OS の日付の選び方 (モックは閉じた形)',
    variants: ['light', 'dark', 'large'],
    // On the book, 好みに入れない, where the sheet was opened, moves to the left page and the
    // sheet is laid on the right page. The side band holds only the sheet's × while it is open.
    wide: (s) =>
      sheetBeside(
        <SettingsListScreen vm={selectNotInTaste(s, initialSettings)} />,
        <AddPeriodSheet from="2026年11月16日" to="2026年11月22日" />,
      ),
    render: (s) => (
      <View style={{ flex: 1 }}>
        <SettingsListScreen
          onBack={noop}
          vm={selectNotInTaste(s, initialSettings)}
        />
        <View
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        >
          <SheetFrame detent={fitDetent}>
            <AddPeriodSheet from="2026年11月16日" to="2026年11月22日" />
          </SheetFrame>
        </View>
      </View>
    ),
  },
  {
    id: 'settings-sub-homes',
    area: 'settings',
    title: '覚えた家',
    note: '地域と、家にした回数だけ。地図は点にせず、あたりを輪で示す',
    tab: 'days',
    render: (s) => (
      <SettingsListScreen onBack={noop} vm={selectHomes(s, initialSettings)} />
    ),
  },
  {
    id: 'settings-sub-memories',
    area: 'settings',
    title: '思い出に出さない',
    note: '食事 · 期間 · 店。長い店の名前も折り返して読める',
    tab: 'days',
    render: (s) => (
      <SettingsListScreen
        onBack={noop}
        vm={selectNotInMemories(s, withLongNames())}
      />
    ),
  },
  {
    id: 'settings-sub-blocked',
    area: 'settings',
    title: 'ブロックした人',
    note: '解除しても友だちには戻らない',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    render: (s) => (
      <SettingsListScreen
        onBack={noop}
        vm={selectBlocked(s, initialSettings)}
      />
    ),
  },
  {
    id: 'settings-sub-empty',
    area: 'settings',
    fresh: true,
    title: '思い出に出さない (まだない)',
    note: '罫で挟んだ空の一行に、何がいつ並ぶかの一文だけを置く。記号や点線の枠は置かない',
    tab: 'days',
    variants: ['light', 'dark'],
    render: (s) => (
      <SettingsListScreen onBack={noop} vm={selectNotInMemories(s, early)} />
    ),
  },
  {
    id: 'settings-sub-taste-empty',
    area: 'settings',
    fresh: true,
    title: '好みに入れない (まだない)',
    note: '空でも、期間を足す入口は残す',
    tab: 'days',
    variants: ['light', 'dark'],
    render: (s) => (
      <SettingsListScreen onBack={noop} vm={selectNotInTaste(s, early)} />
    ),
  },
  {
    id: 'settings-name',
    area: 'settings',
    title: '名前',
    note: '友だちに見える名前。打ったまま残る',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    render: () => <NameScreen onBack={noop} name="みさき" />,
  },
  {
    id: 'settings-share',
    area: 'settings',
    title: 'はじめの見せ方',
    note: '最初は「自分だけ」',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    render: () => <ShareDefaultScreen onBack={noop} value="self" />,
  },
  {
    id: 'settings-contact',
    area: 'settings',
    title: 'お問い合わせ',
    note: '「HINAMI について」の中。種類を選ばせず、1 つの欄に何でも書ける。その下で、画像を 3 枚まで添えられる (OS の写真の選び方で選ぶので、写真へのアクセスは求めない)。お返事の送り先と、一緒に送るもの (バージョン、機種、iOS のバージョン) を下に書く。欄が空のうちは「送る」を押せない',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    render: () => (
      <ContactScreen
        onBack={noop}
        vm={selectContact(initialSettings, '0.1.0')}
        text=""
      />
    ),
  },
  {
    id: 'settings-contact-filled',
    area: 'settings',
    title: 'お問い合わせ (書いて、画像を添えたところ)',
    note: '書くと「送る」が押せる。添えた画像は × で外せる',
    tab: 'days',
    variants: ['light', 'dark'],
    render: () => (
      <ContactScreen
        onBack={noop}
        vm={selectContact(initialSettings, '0.1.0')}
        text="このケーキの写真が、パンと判定されました。"
        images={contactSampleImages.slice(0, 1)}
      />
    ),
  },
  {
    id: 'settings-contact-images-full',
    area: 'settings',
    title: 'お問い合わせ (画像が 3 枚のとき)',
    note: '3 枚までで、それ以上は「画像を添える」が薄くなる。外すと、ほかの画像を選べる',
    tab: 'days',
    variants: ['light', 'large'],
    render: () => (
      <ContactScreen
        onBack={noop}
        vm={selectContact(initialSettings, '0.1.0')}
        text="記録の画面で、名前の欄を押しても開かないことがあります。"
        images={contactSampleImages}
      />
    ),
  },
  {
    id: 'settings-contact-sent',
    area: 'settings',
    title: 'お問い合わせ (送ったあと)',
    note: 'お礼と、お返事がどこに届くか。「設定に戻る」で戻る',
    tab: 'days',
    variants: ['light', 'dark'],
    render: () => (
      <ContactScreen
        onBack={noop}
        vm={selectContact(initialSettings, '0.1.0')}
        text=""
        sent
      />
    ),
  },
  {
    id: 'settings-licenses',
    area: 'settings',
    title: 'ライセンス',
    note: '「HINAMI について」の中。使っているオープンソースのソフトウェアとフォントを、ライセンスの名前と並べる。見本で、一覧はビルドのときに依存から作り、行から全文を開く (中身と作り方は技術のフェーズで決める)',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    render: () => <LicensesScreen onBack={noop} vm={selectLicenses()} />,
  },
  {
    id: 'account',
    area: 'settings',
    title: 'アカウント',
    note: 'Google でサインイン中、ログアウト、アカウントを削除',
    tab: 'days',
    render: () => (
      <AccountScreen onBack={noop} vm={selectAccount(initialSettings)} />
    ),
  },
  {
    id: 'account-signed-out',
    area: 'settings',
    title: 'アカウント (サインインしていないとき)',
    note: 'サインインしていないとき。PHASE 1 は「Google で続ける」だけ (App Store に出す前に Sign in with Apple を足す)',
    tab: 'days',
    variants: ['light', 'dark'],
    render: () => <AccountScreen onBack={noop} />,
  },
  {
    id: 'account-signout',
    area: 'settings',
    title: 'アカウント (ログアウトの確かめ)',
    note: '記録はなくならないことを先に言う',
    tab: 'days',
    variants: ['light', 'dark'],
    render: () => (
      <AccountScreen
        onBack={noop}
        vm={selectAccount(initialSettings)}
        confirmingSignOut
      />
    ),
  },
  {
    id: 'delete-account',
    area: 'settings',
    title: 'アカウントを削除',
    note: '消えるものを記録から数えて見せ、残るもの (端末の写真) も書く。墨だけで、赤や急かす言葉を使わない',
    tab: 'days',
    wide: (s) =>
      deleteAccountSpread(
        <DeleteAccountScreen
          onBack={noop}
          vm={selectDeleteAccount(s, initialSettings)}
        />,
      ),
    render: (s) => (
      <DeleteAccountScreen
        onBack={noop}
        vm={selectDeleteAccount(s, initialSettings)}
      />
    ),
  },
  {
    id: 'delete-account-sparse',
    area: 'settings',
    fresh: true,
    title: 'アカウントを削除 (記録が1回だけ)',
    note: '友だちを使う前、写真を端末に保存しない人。数が小さくても同じ形',
    tab: 'days',
    variants: ['light', 'dark', 'large'],
    state: oneMeal,
    wide: (s) =>
      deleteAccountSpread(
        <DeleteAccountScreen
          onBack={noop}
          vm={selectDeleteAccount(s, { ...early, keepPhotos: false })}
        />,
      ),
    render: (s) => (
      <DeleteAccountScreen
        onBack={noop}
        vm={selectDeleteAccount(s, { ...early, keepPhotos: false })}
      />
    ),
  },
  {
    id: 'delete-account-confirm',
    area: 'settings',
    title: 'アカウントを削除 (最後の確かめ)',
    note: 'OS の確かめでもう一度。アプリでは OS の Alert (削除は OS の赤)',
    tab: 'days',
    variants: ['light', 'dark'],
    wide: (s) =>
      deleteAccountSpread(
        <DeleteAccountScreen
          onBack={noop}
          vm={selectDeleteAccount(s, initialSettings)}
          confirming
        />,
      ),
    render: (s) => (
      <DeleteAccountScreen
        onBack={noop}
        vm={selectDeleteAccount(s, initialSettings)}
        confirming
      />
    ),
  },
]

/**
 * Gallery entries of 設定 and お知らせ. On the book, 設定 covers both pages without the bars, and a
 * screen opened from it is the right page beside it, the ribbon at its row (a newcomer's 設定 for
 * the newcomer's screens).
 */
export const entries: readonly GalleryEntry[] = screens.map((e) => ({
  ...(e.wide
    ? e
    : besideList(
        e,
        (s) => settingsList(s, e.fresh ? early : initialSettings),
        openedFrom[e.id],
      )),
  wideTab: null,
}))
