import { radius, textStyles } from '@hinami/design'
import { TextInput, View } from 'react-native'
import { PrimaryButton } from '../../components/Controls'
import { FadeIn } from '../../components/Motion'
import { NavBar, navBarHeight } from '../../components/NavBar'
import { Screen, useContentWidth } from '../../components/Screen'
import { Text } from '../../components/Text'
import { fontOf, useSpace, useTextScale, useTheme } from '../../theme/theme'
import { FriendMark } from './parts'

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
}: NameScreenProps) {
  const { colors, platform } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const width = useContentWidth()
  const name = value.trim()
  const initial = [...name][0] ?? ''
  const token = textStyles.heading
  const print = Math.floor((width - s('space4') * 2 - 12) / 3)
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
          style={{ marginTop: s('space3') }}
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
            onChangeText={(t) =>
              onChange?.([...t.replace(/\n/g, '')].slice(0, nameMax).join(''))
            }
            multiline
            submitBehavior="blurAndSubmit"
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
              paddingTop: 14,
              paddingBottom: 14,
              minHeight: Math.max(52, token.lineHeight * scale + 28),
              color: colors.ink,
              outlineWidth: 0,
            }}
          />
        </View>
        <Text
          variant="caption"
          color="inkSecondary"
          style={{ marginTop: s('space2') }}
        >
          {`${[...value].length} / ${nameMax} 文字`}
        </Text>

        <View style={{ marginTop: s('space8'), gap: s('space3') }}>
          <Text variant="footnote" color="inkSecondary">
            友だちの画面では、こう見えます
          </Text>
          <FadeIn
            style={{
              borderRadius: radius.radiusSlip,
              borderWidth: 1,
              borderColor: colors.rule,
              padding: s('space4'),
              gap: s('space2'),
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: s('space2'),
              }}
            >
              <FriendMark initial={initial} size={26} empty={!initial} />
              <Text
                variant="name"
                color={name ? 'ink' : 'inkSecondary'}
                style={{ flexShrink: 1 }}
              >
                {name || '名前'}
              </Text>
              <Text variant="caption" color="inkSecondary">
                12:30
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {[0, 1, 2].map((i) => (
                <View
                  key={i}
                  style={{
                    width: print,
                    height: print,
                    borderRadius: radius.radiusPhoto,
                    borderWidth: 1,
                    borderStyle: 'dashed',
                    borderColor: colors.rule,
                  }}
                />
              ))}
            </View>
          </FadeIn>
        </View>
        <View style={{ marginTop: s('space8') }}>
          <PrimaryButton
            label={changing ? '変える' : '決めて、次へ'}
            disabled={!name}
            onPress={onDone}
          />
        </View>
      </Screen>
    </View>
  )
}
