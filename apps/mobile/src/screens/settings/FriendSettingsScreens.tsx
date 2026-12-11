import { radius } from '@hinami/design'
import { TextInput, View } from 'react-native'
import { Text } from '../../components/Text'
import { fontOf, useSpace, useTextScale, useTheme } from '../../theme/theme'
import { ChoiceRow, SettingsGroup, SettingsPage } from './parts'

/** Props of NameScreen. */
export interface NameScreenProps {
  readonly name: string
  readonly onChange?: (name: string) => void
  readonly onBack?: () => void
}

/** 名前: the name friends see. Saved as it is typed. */
export function NameScreen({ name, onChange, onBack }: NameScreenProps) {
  const { colors, platform } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  return (
    <SettingsPage
      title="名前"
      lead="友だちに見える名前です。変えると、友だちの画面でも変わります。"
      onBack={onBack}
    >
      <View style={{ gap: s('space2') }}>
        <TextInput
          value={name}
          onChangeText={onChange}
          accessibilityLabel="名前"
          placeholder="名前"
          placeholderTextColor={colors.inkPlaceholder}
          maxLength={20}
          returnKeyType="done"
          style={{
            ...fontOf('mincho', platform),
            fontSize: 18 * scale,
            minHeight: 52,
            paddingHorizontal: s('space4'),
            paddingVertical: s('space3'),
            borderRadius: radius.radiusField,
            backgroundColor: colors.surface,
            color: colors.ink,
          }}
        />
        <Text variant="footnote" color="inkSecondary">
          20 文字まで入れられます。
        </Text>
      </View>
    </SettingsPage>
  )
}

/** Props of ShareDefaultScreen. */
export interface ShareDefaultScreenProps {
  readonly value: 'self' | 'friends'
  readonly onChange?: (v: 'self' | 'friends') => void
  readonly onBack?: () => void
}

/** はじめの見せ方: whether a new meal is kept for oneself or shown to friends. 自分だけ first. */
export function ShareDefaultScreen({
  value,
  onChange,
  onBack,
}: ShareDefaultScreenProps) {
  return (
    <SettingsPage
      title="はじめの見せ方"
      lead="新しい食事を記録したときに、はじめにどちらにしておくかを選べます。食事ごとに、あとから変えられます。"
      onBack={onBack}
    >
      <SettingsGroup>
        <ChoiceRow
          label="自分だけ"
          note="記録した食事は、ご自分にだけ見えます。見せたい食事だけ、友だちに見せられます。"
          selected={value === 'self'}
          onPress={() => onChange?.('self')}
        />
        <ChoiceRow
          label="友だち"
          note="記録した食事を、はじめから友だちにも見せます。"
          selected={value === 'friends'}
          onPress={() => onChange?.('friends')}
        />
      </SettingsGroup>
    </SettingsPage>
  )
}
