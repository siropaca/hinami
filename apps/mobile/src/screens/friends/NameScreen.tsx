import { radius, textStyles } from '@hinami/design'
import { TextInput, View } from 'react-native'
import { PrimaryButton } from '../../components/Controls'
import { FadeIn } from '../../components/Motion'
import { NavBar, navBarHeight } from '../../components/NavBar'
import { Screen, useContentWidth } from '../../components/Screen'
import { Text } from '../../components/Text'
import { fontOf, useSpace, useTextScale, useTheme } from '../../theme/theme'
import { FeedEntry } from './FriendsScreen'
import type { FriendPrintVM } from './types'

/** The longest name, in characters. */
export const nameMax = 12

/** Props of NameScreen. */
export interface NameScreenProps {
  readonly value: string
  readonly onChange?: (v: string) => void
  readonly onDone?: () => void
  readonly onClose?: () => void
  /** Opened from settings (changing the name) rather than before the first QR code. */
  readonly changing?: boolean
  /** The user's latest meal, shown in the preview as friends will see it. */
  readonly preview: {
    readonly time: string
    readonly prints: readonly FriendPrintVM[]
  }
}

/**
 * 名前を決める: asked only when the friend features are used for the first time, right before
 * the QR code. A preview shows the name exactly as friends will see it in their feed.
 */
export function NameScreen({
  value,
  onChange,
  onDone,
  onClose,
  changing,
  preview,
}: NameScreenProps) {
  const { colors, platform } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const width = useContentWidth()
  const name = value.trim()
  const token = textStyles.heading
  return (
    <View style={{ flex: 1 }}>
      <NavBar onClose={onClose} />
      <Screen
        withChrome={false}
        topSpace={navBarHeight + s('space4')}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Text variant="titleLarge" accessibilityRole="header">
          {changing ? '名前を変える' : '名前を決める'}
        </Text>
        <Text
          variant="body"
          color="inkSecondary"
          style={{ marginTop: s('space2') }}
        >
          友だちに見える名前です。本名でなくてもかまいません。あとから設定で変えられます。
        </Text>
        <View
          style={{
            marginTop: s('space6'),
            backgroundColor: colors.surface,
            borderRadius: radius.radiusField,
            paddingHorizontal: s('space4'),
          }}
        >
          <TextInput
            value={value}
            onChangeText={(t) => onChange?.([...t].slice(0, nameMax).join(''))}
            placeholder="名前"
            placeholderTextColor={colors.inkSecondary}
            accessibilityLabel="名前"
            autoFocus={!changing}
            returnKeyType="done"
            onSubmitEditing={() => (name ? onDone?.() : undefined)}
            style={{
              ...fontOf('mincho', platform),
              fontSize: token.size * scale,
              lineHeight: token.lineHeight * scale,
              // One line: a name is short (12 letters at most), so the field never grows.
              height: Math.max(52, token.lineHeight * scale + 28),
              paddingVertical: 0,
              color: colors.ink,
              // The caret shows the focus; the browser's ring would box the field.
              outlineStyle: 'solid',
              outlineWidth: 0,
            }}
          />
        </View>
        <Text
          variant="caption"
          color="inkSecondary"
          align="right"
          style={{ marginTop: s('space2') }}
        >
          {`${[...value].length}/${nameMax}文字`}
        </Text>

        <View style={{ marginTop: s('space8'), gap: s('space3') }}>
          <Text variant="footnote" color="inkSecondary">
            友だちの画面では、こう見えます
          </Text>
          {/* The feed's own row, with the latest meal: exactly what friends will see. */}
          <FadeIn
            style={{
              borderRadius: radius.radiusSlip,
              borderWidth: 1,
              borderColor: colors.rule,
              padding: s('space4'),
            }}
          >
            <FeedEntry
              width={width - s('space4') * 2 - 2}
              pendingName={!name}
              entry={{
                friendId: 'me',
                name: name || '名前',
                id: 'name-preview',
                time: preview.time,
                prints: preview.prints,
                more: 0,
                unseen: false,
                a11yLabel: `${name || '名前'}、${preview.time}`,
              }}
            />
          </FadeIn>
        </View>
        <View style={{ marginTop: s('space8') }}>
          <PrimaryButton
            label={changing ? '変える' : '次へ'}
            disabled={!name}
            onPress={onDone}
          />
        </View>
      </Screen>
    </View>
  )
}
