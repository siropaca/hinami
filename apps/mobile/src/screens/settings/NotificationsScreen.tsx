import { View } from 'react-native'
import { PrimaryButton, SecondaryButton } from '../../components/Controls'
import { Text } from '../../components/Text'
import { useSpace } from '../../theme/theme'
import {
  OsAlert,
  SettingRow,
  SettingsGroup,
  SettingsPage,
  SwitchRow,
} from './parts'
import type { NotificationsVM, NotifyKind } from './types'

/** Props of NotificationsScreen. */
export interface NotificationsScreenProps {
  readonly vm: NotificationsVM
  readonly onBack?: () => void
  readonly onSwitch?: (kind: NotifyKind, on: boolean) => void
  /** 受け取る (chose あとで in the tutorial): shows the OS prompt. */
  readonly onReceive?: () => void
  /** Opens the iPhone settings (Linking.openSettings in the app). */
  readonly onOpenOsSettings?: () => void
  /** The OS prompt is showing (the mock draws a stand-in). */
  readonly asking?: boolean
  readonly onAnswer?: (allow: boolean) => void
}

/**
 * 通知: stop each kind on its own. Someone who chose あとで in the tutorial sees what would
 * arrive and 「受け取る」 (only then does the OS ask). If it was turned off in the iPhone
 * settings, HINAMI cannot ask again, so it shows the way there.
 */
export function NotificationsScreen({
  vm,
  onBack,
  onSwitch,
  onReceive,
  onOpenOsSettings,
  asking,
  onAnswer,
}: NotificationsScreenProps) {
  const s = useSpace()
  const lead =
    vm.permission === 'granted'
      ? '種類ごとに止められます。記録をうながす通知は送りません。'
      : vm.permission === 'denied'
        ? 'iPhone の設定で、HINAMI の通知がオフになっています。受け取るときは、iPhone の設定からオンにしてください。'
        : '通知は、まだオフです。オンにすると、次のときにお知らせします。記録をうながす通知は送りません。'
  return (
    <SettingsPage
      title="通知"
      lead={lead}
      onBack={onBack}
      overlay={
        asking ? (
          <OsAlert
            title="“HINAMI”は通知を送信します。よろしいですか？"
            message="通知方法は、テキスト、サウンド、アイコンバッジが利用できる可能性があります。通知方法は“設定”で設定できます。"
            actions={[
              { label: '許可しない', onPress: () => onAnswer?.(false) },
              {
                label: '許可',
                preferred: true,
                onPress: () => onAnswer?.(true),
              },
            ]}
          />
        ) : undefined
      }
    >
      {vm.permission === 'granted' ? (
        <SettingsGroup>
          {vm.kinds.map((k) => (
            <SwitchRow
              key={k.kind}
              label={k.title}
              note={k.note}
              value={k.on}
              onChange={(on) => onSwitch?.(k.kind, on)}
            />
          ))}
        </SettingsGroup>
      ) : (
        <>
          <SettingsGroup>
            {vm.kinds.map((k) => (
              <SettingRow key={k.kind} label={k.title} note={k.note} />
            ))}
          </SettingsGroup>
          <View style={{ gap: s('space3') }}>
            {vm.permission === 'notAsked' ? (
              <PrimaryButton label="受け取る" onPress={onReceive} />
            ) : (
              <SecondaryButton
                label="iPhone の設定を開く"
                onPress={onOpenOsSettings}
              />
            )}
            <Text variant="footnote" color="inkSecondary" align="center">
              {vm.permission === 'notAsked'
                ? '押すと、通知を許可するかを iPhone がたずねます。'
                : 'オンにして戻ると、種類ごとに止められるようになります。'}
            </Text>
          </View>
        </>
      )}
    </SettingsPage>
  )
}
