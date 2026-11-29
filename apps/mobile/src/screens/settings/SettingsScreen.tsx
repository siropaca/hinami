import { View } from 'react-native'
import { SymbolMark, Wordmark } from '../../components/Logo'
import { Rule } from '../../components/Screen'
import { Text } from '../../components/Text'
import { useSpace } from '../../theme/theme'
import { SettingRow, SettingsGroup, SettingsPage, SwitchRow } from './parts'
import type { SettingsVM } from './types'

/** Where a row of 設定 leads. */
export type SettingsLink =
  | 'news'
  | 'notifications'
  | 'homes'
  | 'notInTaste'
  | 'notInMemories'
  | 'name'
  | 'share'
  | 'blocked'
  | 'account'
  | 'feedback'
  | 'terms'
  | 'privacy'
  | 'replayOnboarding'
  | 'replayConsent'

/** Switches on 設定. */
export type SettingsSwitch = 'keepPhotos' | 'sendToAI' | 'improve'

/** Props of SettingsScreen. */
export interface SettingsScreenProps {
  readonly vm: SettingsVM
  readonly onBack?: () => void
  readonly onOpen?: (link: SettingsLink) => void
  readonly onSwitch?: (key: SettingsSwitch, on: boolean) => void
  /** Show the rows that exist only in the mock (replaying the first screens). */
  readonly mockRows?: boolean
}

/**
 * A count for a row's value: 2か所. Nothing is shown for none, so a new account's settings
 * do not read as a column of なし.
 * @param n - How many.
 * @param unit - Counter word.
 * @returns Value text, or undefined.
 */
function countText(n: number, unit: string): string | undefined {
  return n > 0 ? `${n} ${unit}` : undefined
}

/**
 * The colophon at the foot of 設定, like the last page of a book: the logo set, the name and
 * the edition (the version, quoted when contacting HINAMI).
 */
export function Colophon({ version }: { readonly version: string }) {
  const s = useSpace()
  return (
    <View
      accessible
      accessibilityLabel={`HINAMI、日次、バージョン ${version}`}
      style={{ alignItems: 'center', gap: s('space3') }}
    >
      <Rule style={{ alignSelf: 'stretch' }} />
      <View style={{ height: s('space4') }} />
      <SymbolMark size={44} />
      <Wordmark height={20} />
      <View style={{ alignItems: 'center', gap: 2 }}>
        <Text
          variant="caption"
          color="inkSecondary"
          style={{ letterSpacing: 2 }}
        >
          日次 · ひなみ
        </Text>
        <Text variant="caption" color="inkSecondary" selectable>
          {`バージョン ${version}`}
        </Text>
      </View>
    </View>
  )
}

/**
 * 設定 (the gear on 日々): everything decided elsewhere, gathered in one place. お知らせ comes
 * first, since it is the one row that changes. The rows for friends appear once the friends
 * feature is in use.
 */
export function SettingsScreen({
  vm,
  onBack,
  onOpen,
  onSwitch,
  mockRows,
}: SettingsScreenProps) {
  return (
    <SettingsPage title="設定" onBack={onBack}>
      <SettingsGroup>
        <SettingRow
          label="お知らせ"
          value={
            vm.unreadNews > 0 ? `新しいお知らせ${vm.unreadNews}件` : undefined
          }
          unread={vm.unreadNews > 0}
          onPress={() => onOpen?.('news')}
        />
        <SettingRow
          label="通知"
          value={vm.notifications}
          onPress={() => onOpen?.('notifications')}
        />
      </SettingsGroup>
      <SettingsGroup title="記録">
        <SwitchRow
          label="写真を端末に残す"
          note="撮った写真を、写真アプリにも残します。"
          value={vm.keepPhotos}
          onChange={(on) => onSwitch?.('keepPhotos', on)}
        />
        <SettingRow
          label="覚えた家"
          value={countText(vm.homes, 'か所')}
          onPress={() => onOpen?.('homes')}
        />
      </SettingsGroup>
      <SettingsGroup title="好みと思い出">
        <SettingRow
          label="好みに入れない"
          value={countText(vm.notInTaste, '件')}
          onPress={() => onOpen?.('notInTaste')}
        />
        <SettingRow
          label="思い出に出さない"
          value={countText(vm.notInMemories, '件')}
          onPress={() => onOpen?.('notInMemories')}
        />
      </SettingsGroup>
      <SettingsGroup
        title="写真と AI"
        footnote="送る前に、写真の位置の情報は消します。判定の改善には、顔と位置を外して使い、メモは使いません。"
      >
        <SwitchRow
          label="写真を AI に送る"
          note="種類と名前を、写真から読み取ります。"
          value={vm.sendToAI ?? false}
          onChange={(on) => onSwitch?.('sendToAI', on)}
        />
        <SwitchRow
          label="判定の改善に使う"
          note="直した種類と写真を、HINAMI の判定を良くするのに使います。"
          value={vm.improve ?? false}
          onChange={(on) => onSwitch?.('improve', on)}
        />
      </SettingsGroup>
      {vm.friends ? (
        <SettingsGroup title="友だち">
          <SettingRow
            label="名前"
            value={vm.friends.name}
            onPress={() => onOpen?.('name')}
          />
          <SettingRow
            label="はじめの見せ方"
            value={vm.friends.shareDefault}
            onPress={() => onOpen?.('share')}
          />
          <SettingRow
            label="ブロックした人"
            value={countText(vm.friends.blocked, '人')}
            onPress={() => onOpen?.('blocked')}
          />
        </SettingsGroup>
      ) : null}
      <SettingsGroup title="アカウント">
        <SettingRow
          label="アカウント"
          value={vm.account}
          onPress={() => onOpen?.('account')}
        />
      </SettingsGroup>
      <SettingsGroup title="HINAMI について">
        <SettingRow
          label="ご意見を送る"
          note="不具合やお問い合わせも、こちらからどうぞ。"
          onPress={() => onOpen?.('feedback')}
        />
        <SettingRow label="利用規約" onPress={() => onOpen?.('terms')} />
        <SettingRow
          label="プライバシーポリシー"
          onPress={() => onOpen?.('privacy')}
        />
      </SettingsGroup>
      {mockRows ? (
        <SettingsGroup
          title="モック"
          footnote="画面を確かめるための行で、アプリには出しません。"
        >
          <SettingRow
            label="はじめての画面を見る（モック）"
            onPress={() => onOpen?.('replayOnboarding')}
          />
          <SettingRow
            label="はじめての1品から試す（モック）"
            note="撮ると、写真を AI に送るかを聞くシートが開きます。"
            onPress={() => onOpen?.('replayConsent')}
          />
        </SettingsGroup>
      ) : null}
      <Colophon version={vm.version} />
    </SettingsPage>
  )
}
