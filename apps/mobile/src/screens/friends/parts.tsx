import type { IconName } from '@hinami/design'
import { radius, textStyles } from '@hinami/design'
import { useState } from 'react'
import {
  Pressable,
  Text as RNText,
  TextInput,
  View,
  type ViewStyle,
} from 'react-native'
import { Glass } from '../../components/Glass'
import { Icon } from '../../components/Icon'
import { Press } from '../../components/Motion'
import { Text } from '../../components/Text'
import { fontOf, useSpace, useTextScale, useTheme } from '../../theme/theme'
import { type ReactionStamp, reactionOf } from './reactions'

/*
 * Small parts of 友だち. They live in this folder because only this area uses them; if another
 * area needs one (the reaction seal on the own meal detail, for example), move it to components/.
 */

/** Props of FriendMark. */
export interface FriendMarkProps {
  readonly initial: string
  readonly size?: number
  /** An empty seat: a thin ring with nothing in it (no friend yet). */
  readonly empty?: boolean
  /** A paper ring around the disc, for marks that overlap. */
  readonly ring?: boolean
}

/**
 * A friend's monogram: the first character of the name in mincho on a paper-toned disc.
 * Not a stamp (stamps are pressed things); just a quiet way to tell people apart in lists.
 * Decorative: the name is always written next to it.
 */
export function FriendMark({
  initial,
  size = 32,
  empty,
  ring,
}: FriendMarkProps) {
  const { colors, platform } = useTheme()
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: empty ? 'transparent' : colors.surface,
        borderWidth: empty ? 1 : ring ? 3 : 0,
        borderColor: empty ? colors.rule : colors.paper,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {empty ? null : (
        <RNText
          allowFontScaling={false}
          style={{
            ...fontOf('mincho', platform),
            fontSize: Math.round(size * 0.44),
            lineHeight: Math.round(size * 0.56),
            color: colors.ink,
          }}
        >
          {initial}
        </RNText>
      )}
    </View>
  )
}

/**
 * The small ink dot of something new (a meal not opened, a thread not read). Ink, not gold:
 * gold stays with selection, links and decided ranks.
 */
export function NewDot({ style }: { readonly style?: ViewStyle }) {
  const { colors } = useTheme()
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[
        {
          width: 7,
          height: 7,
          borderRadius: 3.5,
          backgroundColor: colors.ink,
        },
        style,
      ]}
    />
  )
}

/** A count in a small ink capsule (メッセージ 2), like the count on the tab. */
export function CountBadge({ count }: { readonly count: number }) {
  const { colors } = useTheme()
  return (
    <View
      style={{
        minWidth: 18,
        height: 18,
        borderRadius: 9,
        paddingHorizontal: 5,
        backgroundColor: colors.ink,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        variant="caption2"
        color="paper"
        allowFontScaling={false}
        style={{ fontSize: 11, lineHeight: 13, fontWeight: '600' }}
      >
        {String(count)}
      </Text>
    </View>
  )
}

/** A glass capsule with an icon, a short label and an optional count (control layer). */
export function GlassPill({
  icon,
  label,
  count = 0,
  onPress,
  a11yLabel,
}: {
  readonly icon: IconName
  readonly label: string
  readonly count?: number
  readonly onPress?: () => void
  readonly a11yLabel?: string
}) {
  const scale = Math.min(useTextScale(), 1.25)
  return (
    <Glass interactive style={{ minHeight: 44, borderRadius: 22 }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={
          a11yLabel ?? (count > 0 ? `${label}、未読 ${count}` : label)
        }
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 7,
          paddingLeft: 14,
          paddingRight: count > 0 ? 10 : 16,
        }}
      >
        <Icon name={icon} size={19} color="ink" />
        <Text
          variant="subhead"
          allowFontScaling={false}
          style={{
            fontWeight: '500',
            fontSize: Math.round(15 * scale),
            lineHeight: Math.round(20 * scale),
          }}
        >
          {label}
        </Text>
        {count > 0 ? <CountBadge count={count} /> : null}
      </Pressable>
    </Glass>
  )
}

/** Props of ReactionSeal. */
export interface ReactionSealProps {
  readonly stamp: ReactionStamp
  /** Diameter of the seal (at least 56; it grows a little with large text). */
  readonly size?: number
  /** Pressed: the inked double ring, tilted like a seal pressed by hand. */
  readonly pressed?: boolean
  readonly tilt?: number
  /** Press it with the shared stamp press when `pressed` turns on while shown (being sent). */
  readonly animate?: boolean
  /** The moment the seal touches the paper (the route plays a light haptic). */
  readonly onTouch?: () => void
  /** Write the word under the seal (off where the word is said beside it). */
  readonly labeled?: boolean
  /** Width the word under the seal may use (defaults to a little more than the seal). */
  readonly labelWidth?: number
}

/**
 * A reaction stamp: a round seal with only the first character of its word cut in mincho, like
 * the face of a hand seal, and the word written under it, across, in small mincho. Before it is
 * pressed the seal is a thin ring waiting for ink; once sent it is pressed in ink with a double
 * ring and a slight tilt (the shared Press, weight ink). Ink only: shu belongs to achievements,
 * the rectangle to feelings.
 */
export function ReactionSeal({
  stamp,
  size = 60,
  pressed = false,
  tilt = -6,
  animate = false,
  onTouch,
  labeled = true,
  labelWidth,
}: ReactionSealProps) {
  const { colors, platform } = useTheme()
  const s = useSpace()
  const scale = useTextScale()
  const d = Math.round(Math.max(56, size) * Math.min(Math.max(scale, 1), 1.3))
  const def = reactionOf(stamp)
  const fontSize = Math.round(d * 0.42)
  // A seal already pressed when it appears is drawn still; one pressed while shown is pressed.
  const [wasPressed] = useState(pressed)
  const [touched, setTouched] = useState(pressed)
  const mark = (
    <RNText
      allowFontScaling={false}
      style={{
        ...fontOf('minchoBold', platform),
        fontSize,
        lineHeight: Math.round(fontSize * 1.18),
        color: colors.ink,
        textAlign: 'center',
      }}
    >
      {def.mark}
    </RNText>
  )
  const ring = (w: number, inset: number, color: string) => (
    <View
      style={{
        position: 'absolute',
        top: inset,
        left: inset,
        right: inset,
        bottom: inset,
        borderRadius: d,
        borderWidth: w,
        borderColor: color,
      }}
    />
  )
  const face = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  } as const
  const inked = (
    <View style={[face, { transform: [{ rotate: `${tilt}deg` }] }]}>
      {ring(Math.max(1.8, d * 0.034), 0, colors.ink)}
      {ring(Math.max(0.8, d * 0.012), Math.round(d * 0.08), colors.ink)}
      {mark}
    </View>
  )
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ alignItems: 'center', gap: s('space1') }}
    >
      <View style={{ width: d, height: d }}>
        {pressed && touched ? null : (
          <View style={face}>
            {ring(1.2, 1, colors.inkSecondary)}
            {mark}
          </View>
        )}
        {pressed && animate && !wasPressed ? (
          <Press
            trigger={stamp}
            weight="ink"
            onTouch={() => {
              setTouched(true)
              onTouch?.()
            }}
            style={face}
          >
            {inked}
          </Press>
        ) : pressed ? (
          inked
        ) : null}
      </View>
      {labeled ? (
        <Text
          variant="nameSmall"
          align="center"
          color={pressed ? 'ink' : 'inkSecondary'}
          style={{ width: labelWidth ?? Math.max(d + 16, 72) }}
        >
          {def.label}
        </Text>
      ) : null}
    </View>
  )
}

/** A quiet button for actions that cannot be undone (友だちをやめる, ブロックする). */
export function DestructiveButton({
  label,
  onPress,
}: {
  readonly label: string
  readonly onPress?: () => void
}) {
  const { colors } = useTheme()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        minHeight: 52,
        borderRadius: 26,
        borderWidth: 1,
        borderColor: colors.ink,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 24,
        paddingVertical: 8,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text variant="body" color="ink" style={{ fontWeight: '600' }}>
        {label}
      </Text>
    </Pressable>
  )
}

/** Props of MessageField. */
export interface MessageFieldProps {
  readonly placeholder: string
  readonly onSend?: (text: string) => void
  /** Floating over the page (the thread): drawn on glass. Inline (a meal): on the paper. */
  readonly floating?: boolean
  readonly initialText?: string
}

/**
 * The field to write a message, with 送る. Messages are free text; what is checked before
 * sending is decided with the technology (docs/open-questions.md).
 */
export function MessageField({
  placeholder,
  onSend,
  floating,
  initialText = '',
}: MessageFieldProps) {
  const { colors, platform } = useTheme()
  const scale = useTextScale()
  const [text, setText] = useState(initialText)
  const can = text.trim().length > 0
  const send = () => {
    if (!can) return
    onSend?.(text.trim())
    setText('')
  }
  const token = textStyles.subhead
  const body = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingLeft: 16,
        paddingRight: 6,
        minHeight: 46,
      }}
    >
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        placeholderTextColor={colors.inkSecondary}
        multiline
        numberOfLines={1}
        maxLength={500}
        accessibilityLabel={placeholder}
        style={{
          flex: 1,
          ...fontOf('sans', platform),
          fontSize: token.size * scale,
          lineHeight: token.lineHeight * scale,
          color: colors.ink,
          paddingTop: 12,
          paddingBottom: 12,
          maxHeight: 140,
          outlineWidth: 0,
        }}
      />
      <Pressable
        onPress={send}
        disabled={!can}
        accessibilityRole="button"
        accessibilityLabel="送る"
        accessibilityState={{ disabled: !can }}
        hitSlop={6}
        style={{
          minHeight: 46,
          paddingHorizontal: 12,
          justifyContent: 'center',
        }}
      >
        <Text
          variant="subhead"
          color={can ? 'gold' : 'inkSecondary'}
          style={{ fontWeight: '600' }}
        >
          送る
        </Text>
      </Pressable>
    </View>
  )
  if (floating) {
    return (
      <Glass interactive style={{ borderRadius: 23 }}>
        {body}
      </Glass>
    )
  }
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: radius.radiusField,
      }}
    >
      {body}
    </View>
  )
}

/** A choice in a sheet (a reason, a message): the label, a note, and a check when chosen. */
export function ChoiceRow({
  label,
  note,
  selected,
  onPress,
}: {
  readonly label: string
  readonly note?: string
  readonly selected: boolean
  readonly onPress?: () => void
}) {
  const { colors } = useTheme()
  const s = useSpace()
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={({ pressed }) => ({
        minHeight: 52,
        paddingVertical: s('space3'),
        flexDirection: 'row',
        alignItems: 'center',
        gap: s('space3'),
        backgroundColor: pressed ? colors.surface : 'transparent',
      })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="body">{label}</Text>
        {note ? (
          <Text variant="footnote" color="inkSecondary">
            {note}
          </Text>
        ) : null}
      </View>
      <View style={{ width: 22, alignItems: 'center' }}>
        {selected ? <Icon name="check" size={20} color="gold" /> : null}
      </View>
    </Pressable>
  )
}
