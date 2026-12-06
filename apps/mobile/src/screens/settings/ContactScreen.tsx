import { radius } from '@hinami/design'
import { TextInput, View } from 'react-native'
import { PrimaryButton, SecondaryButton } from '../../components/Controls'
import { FadeIn } from '../../components/Motion'
import { Text } from '../../components/Text'
import { fontOf, useSpace, useTextScale, useTheme } from '../../theme/theme'
import { SettingRow, SettingsGroup, SettingsPage } from './parts'
import type { ContactVM } from './types'

/** Props of ContactScreen. */
export interface ContactScreenProps {
  readonly vm: ContactVM
  /** The words typed so far. */
  readonly text: string
  readonly onChangeText?: (text: string) => void
  readonly onSend?: () => void
  /** Sent: the page thanks and says when the answer comes. */
  readonly sent?: boolean
  readonly onBack?: () => void
}

/**
 * お問い合わせ (設定 → HINAMI について): one box for anything, a problem, a wish or a question,
 * with no kind to choose first, so writing is the only step. Where the answer goes and what is
 * sent along are written under it, so nothing leaves unseen. Where it is sent (a form on the
 * server or a mail service) is decided in the technical phase.
 */
export function ContactScreen({
  vm,
  text,
  onChangeText,
  onSend,
  sent,
  onBack,
}: ContactScreenProps) {
  const { colors, platform } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  if (sent)
    return (
      <SettingsPage title="お問い合わせ" onBack={onBack}>
        <FadeIn style={{ gap: s('space6') }}>
          <View style={{ gap: s('space2') }}>
            <Text variant="name" accessibilityRole="header">
              お問い合わせを受け付けました
            </Text>
            <Text variant="subhead" color="inkSecondary">
              {`送っていただき、ありがとうございます。内容を確かめて、${vm.replyTo} にお返事します。数日かかることがあります。`}
            </Text>
          </View>
          <SecondaryButton label="設定に戻る" onPress={onBack} />
        </FadeIn>
      </SettingsPage>
    )
  return (
    <SettingsPage
      title="お問い合わせ"
      lead="不具合やご意見、わからないことなど、なんでもお送りください。"
      onBack={onBack}
    >
      <TextInput
        multiline
        value={text}
        onChangeText={onChangeText}
        placeholder="お問い合わせの内容"
        placeholderTextColor={colors.inkSecondary}
        accessibilityLabel="お問い合わせの内容"
        style={{
          ...fontOf('sans', platform),
          fontSize: 15 * scale,
          lineHeight: 22 * scale,
          minHeight: 168,
          textAlignVertical: 'top',
          paddingHorizontal: s('space4'),
          paddingTop: s('space3'),
          paddingBottom: s('space3'),
          borderRadius: radius.radiusField,
          backgroundColor: colors.surface,
          color: colors.ink,
        }}
      />
      <SettingsGroup
        footnote={`一緒に、アプリのバージョン (${vm.version}) と、iPhone の機種と iOS のバージョンを送ります。不具合を確かめるのに使います。`}
      >
        <SettingRow label="お返事の送り先" value={vm.replyTo} />
      </SettingsGroup>
      <PrimaryButton
        label="送る"
        onPress={onSend}
        disabled={text.trim().length === 0}
      />
    </SettingsPage>
  )
}
