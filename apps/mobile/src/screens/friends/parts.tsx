import type { IconName } from '@hinami/design'
import { press, radius, textStyles } from '@hinami/design'
import { useEffect, useRef, useState } from 'react'
import {
  Animated,
  Easing,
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
import type { ReactionStamp } from './reactions'

/*
 * Small parts of 友だち. They live in this folder because only this area uses them; if another
 * area needs one (the reaction seal on the own meal detail, for example), move it to components/.
 */

/**
 * The small gold dot of a thread not read, at the end of its row as messaging apps place it.
 * Gold, as the ring around a friend with a meal not opened: what is new and waits to be opened.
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
          backgroundColor: colors.gold,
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

/** The square a seal fills, centering what is in it. */
const sealFace = {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  alignItems: 'center',
  justifyContent: 'center',
} as const

/**
 * One ring of a seal.
 * @param d - Diameter of the seal.
 * @param w - Line width.
 * @param inset - Inset from the seal's edge.
 * @param color - Line color.
 * @returns The ring.
 */
function sealRing(d: number, w: number, inset: number, color: string) {
  return (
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
}

/**
 * The inked face of a reaction seal at an exact diameter: the double ring in ink, tilted like a
 * seal pressed by hand, with the emoji. ReactionSeal presses it; the stamp sheet presses it on
 * the emoji chosen.
 */
export function SealInk({
  stamp,
  d,
  tilt = -6,
  glyph,
}: {
  readonly stamp: ReactionStamp
  readonly d: number
  readonly tilt?: number
  /** Size of the emoji (defaults to the seal's own). */
  readonly glyph?: number
}) {
  const { colors } = useTheme()
  const fontSize = glyph ?? Math.round(d * 0.46)
  return (
    <View style={[sealFace, { transform: [{ rotate: `${tilt}deg` }] }]}>
      {sealRing(d, Math.max(1.8, d * 0.034), 0, colors.ink)}
      {sealRing(d, Math.max(0.8, d * 0.012), Math.round(d * 0.08), colors.ink)}
      <RNText
        allowFontScaling={false}
        style={{
          fontSize,
          lineHeight: Math.round(fontSize * 1.2),
          textAlign: 'center',
        }}
      >
        {stamp}
      </RNText>
    </View>
  )
}

/** Props of ReactionSeal. */
export interface ReactionSealProps {
  readonly stamp: ReactionStamp
  /** Diameter of the seal (at least 44; it grows a little with large text). */
  readonly size?: number
  /** Pressed and kept: the inked double ring, tilted like a seal pressed by hand (the thread). */
  readonly pressed?: boolean
  readonly tilt?: number
  /**
   * Each time this goes up, the seal is pressed once with the shared press, holds a moment,
   * and the ink lifts back to the ring. A stamp sent from a meal is not kept on the meal.
   */
  readonly pressCount?: number
  /** The moment the seal touches the paper (the route plays a light haptic). */
  readonly onTouch?: () => void
}

/**
 * A reaction stamp: an ordinary emoji in a round seal. Waiting, the seal is a thin ring; sent,
 * it is pressed in ink with a double ring and a slight tilt (the shared Press, weight ink), so
 * sending still feels like pressing a stamp. On a meal the ink lifts again after a moment, ready
 * to be pressed again; in the thread it stays. Ink only: shu belongs to achievements, the
 * rectangle to feelings.
 */
export function ReactionSeal({
  stamp,
  size = 60,
  pressed = false,
  tilt = -6,
  pressCount = 0,
  onTouch,
}: ReactionSealProps) {
  const { colors } = useTheme()
  const scale = useTextScale()
  const d = Math.round(Math.max(44, size) * Math.min(Math.max(scale, 1), 1.3))
  const fontSize = Math.round(d * 0.46)
  // A press in progress: the ink layer is shown, and once it has touched, the ring gives way.
  const [inking, setInking] = useState(false)
  const [touched, setTouched] = useState(false)
  const ink = useRef(new Animated.Value(1)).current
  const lifting = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => {
    if (!pressCount) return
    clearTimeout(lifting.current)
    ink.stopAnimation()
    ink.setValue(1)
    setTouched(false)
    setInking(true)
  }, [pressCount, ink])
  useEffect(() => () => clearTimeout(lifting.current), [])
  /** The seal touched the paper: hold, then lift the ink back to the ring. */
  const touch = () => {
    setTouched(true)
    onTouch?.()
    lifting.current = setTimeout(() => {
      Animated.timing(ink, {
        toValue: 0,
        duration: press.liftMs,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!finished) return
        setInking(false)
        setTouched(false)
      })
    }, press.spreadMs + press.holdMs)
  }
  const mark = (
    <RNText
      allowFontScaling={false}
      style={{
        fontSize,
        lineHeight: Math.round(fontSize * 1.2),
        textAlign: 'center',
      }}
    >
      {stamp}
    </RNText>
  )
  const inked = <SealInk stamp={stamp} d={d} tilt={tilt} />
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: d, height: d }}
    >
      {pressed ? (
        inked
      ) : (
        <>
          <Animated.View
            style={[
              sealFace,
              {
                opacity:
                  inking && touched
                    ? ink.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 0],
                      })
                    : 1,
              },
            ]}
          >
            {sealRing(d, 1.2, 1, colors.inkSecondary)}
            {mark}
          </Animated.View>
          {inking ? (
            <Animated.View style={[sealFace, { opacity: ink }]}>
              <Press
                trigger={pressCount}
                weight="ink"
                onTouch={touch}
                style={sealFace}
              >
                {inked}
              </Press>
            </Animated.View>
          ) : null}
        </>
      )}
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
