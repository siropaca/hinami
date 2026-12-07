import { radius, textStyles } from '@hinami/design'
import { ScrollView, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { PrimaryButton } from '../../components/Controls'
import { FadeIn } from '../../components/Motion'
import { NavBar, useNavBarSpace } from '../../components/NavBar'
import { bottomEdge, Screen, useContentWidth } from '../../components/Screen'
import { Spread } from '../../components/Spread'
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
  const s = useSpace()
  const width = useContentWidth()
  const name = value.trim()
  return (
    <View style={{ flex: 1 }}>
      <NavBar onClose={onClose} />
      <Screen
        withChrome={false}
        bar
        topSpace={s('space4')}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <NameHead changing={changing} />
        <NameField
          value={value}
          onChange={onChange}
          onDone={onDone}
          changing={changing}
        />
        <View style={{ marginTop: s('space8') }}>
          <NamePreview name={name} preview={preview} width={width} />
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

/**
 * The title and what the name is for.
 * @returns Heading and lead.
 */
function NameHead({ changing }: { readonly changing?: boolean }) {
  const s = useSpace()
  return (
    <>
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
    </>
  )
}

/**
 * The one-line field for the name, and how many letters are left.
 * @returns Field and count.
 */
function NameField({
  value,
  onChange,
  onDone,
  changing,
}: Pick<NameScreenProps, 'value' | 'onChange' | 'onDone' | 'changing'>) {
  const { colors, platform } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const name = value.trim()
  const token = textStyles.heading
  return (
    <>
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
    </>
  )
}

/**
 * How friends will see the name: the feed's own row with the latest meal, in a frame.
 * @returns Label and the framed row.
 */
function NamePreview({
  name,
  preview,
  width,
}: {
  readonly name: string
  readonly preview: NameScreenProps['preview']
  /** Width of the column the frame stands in. */
  readonly width: number
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <View style={{ gap: s('space3') }}>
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
  )
}

/**
 * 名前を決める on the iPhone Duo opened like a book (direction.md "広い画面", 全面を覆う画面): how
 * friends will see the name on the left page, as large as their feed shows it; the title, the
 * field and 次へ on the right page, where the right thumb reaches. × is the first button of the
 * side band.
 */
export function NameSpread(props: NameScreenProps) {
  const name = props.value.trim()
  return (
    <Spread
      left={<NamePreviewPage name={name} preview={props.preview} />}
      right={<NameFieldPage {...props} />}
    />
  )
}

/**
 * The left page of 名前を決める on a spread: the preview in the middle of the page.
 * @returns Page.
 */
function NamePreviewPage({
  name,
  preview,
}: {
  readonly name: string
  readonly preview: NameScreenProps['preview']
}) {
  const { colors } = useTheme()
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const navSpace = useNavBarSpace()
  const width = useContentWidth()
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: 'center',
        paddingTop: insets.top + navSpace,
        paddingHorizontal: s('space5'),
        paddingBottom: insets.bottom + s('space6'),
      }}
      showsVerticalScrollIndicator={false}
    >
      <NamePreview name={name} preview={preview} width={width} />
    </ScrollView>
  )
}

/**
 * The right page of 名前を決める on a spread: the title, the field, and the button at its foot.
 * @returns Page.
 */
function NameFieldPage({
  value,
  onChange,
  onDone,
  onClose,
  changing,
}: NameScreenProps) {
  const { colors } = useTheme()
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const name = value.trim()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <NavBar onClose={onClose} />
      <Screen
        withChrome={false}
        bar
        topSpace={s('space4')}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <NameHead changing={changing} />
        <NameField
          value={value}
          onChange={onChange}
          onDone={onDone}
          changing={changing}
        />
      </Screen>
      <View
        style={{
          paddingHorizontal: s('space5'),
          paddingTop: s('space3'),
          paddingBottom: bottomEdge(insets.bottom),
        }}
      >
        <PrimaryButton
          label={changing ? '変える' : '次へ'}
          disabled={!name}
          onPress={onDone}
        />
      </View>
    </View>
  )
}
