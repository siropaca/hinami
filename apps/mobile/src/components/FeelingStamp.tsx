import { feelingStamp, quietMotion, withAlpha } from '@hinami/design'
import { type Feeling, feelingLabel, feelingOrder } from '@hinami/domain'
import { useEffect, useRef } from 'react'
import { Animated, Easing, Pressable, View } from 'react-native'
import { useSpace, useTheme } from '../theme/theme'
import { Text } from './Text'
import { useControlMaxWidth } from './widePage'

/** Props of FeelingStamp. */
export interface FeelingStampProps {
  readonly feeling: Feeling
  readonly pressed?: boolean
  readonly onPress?: () => void
  /** Show a pressed stamp as a label only (in details), without a button role. */
  readonly static?: boolean
  /** Grow to share the row's width (the four answers are justified across the row). */
  readonly grow?: boolean
}

/**
 * One face of the stamp: the outer frame, the inner frame and the word.
 * @returns The face.
 */
function Face({
  feeling,
  filled,
}: {
  readonly feeling: Feeling
  readonly filled: boolean
}) {
  const { colors, appearance } = useTheme()
  const s = useSpace()
  // On dark paper, unpressed frames step back a little so they do not outshine the photos.
  const ink =
    appearance === 'dark' && !filled ? withAlpha(colors.ink, 0.72) : colors.ink
  const fg = filled ? colors.paper : ink
  return (
    <View
      style={{
        flexGrow: 1,
        borderWidth: feelingStamp.outerStroke,
        borderColor: ink,
        borderRadius: feelingStamp.radius,
        backgroundColor: filled ? ink : 'transparent',
        padding: feelingStamp.innerInset - feelingStamp.innerStroke,
      }}
    >
      <View
        style={{
          flexGrow: 1,
          borderWidth: feelingStamp.innerStroke,
          borderColor: fg,
          borderRadius: Math.max(1, feelingStamp.radius - 1.5),
          paddingVertical:
            s(feelingStamp.paddingVertical) - feelingStamp.innerInset - 2,
          paddingHorizontal:
            s(feelingStamp.paddingHorizontal) - feelingStamp.innerInset - 2,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text variant="nameSmall" color={fg} numberOfLines={1}>
          {feelingLabel[feeling]}
        </Text>
      </View>
    </View>
  )
}

/**
 * One feeling stamp: a horizontal square seal with the word in mincho. Pressing it works like
 * pressing a seal: it sinks a little, then the ink fills it and the word and the inner frame
 * show the paper color. Never tilted, never grained, never colored per feeling.
 */
export function FeelingStamp({
  feeling,
  pressed = false,
  onPress,
  static: isStatic,
  grow,
}: FeelingStampProps) {
  const { reduceMotion } = useTheme()
  const ink = useRef(new Animated.Value(pressed ? 1 : 0)).current
  const sink = useRef(new Animated.Value(0)).current
  useEffect(() => {
    Animated.timing(ink, {
      toValue: pressed ? 1 : 0,
      duration: pressed ? quietMotion.stampInkMs : quietMotion.stampInkMs / 2,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start()
  }, [pressed, ink])
  const press = (to: number) =>
    Animated.spring(sink, {
      toValue: to,
      useNativeDriver: true,
      stiffness: 500,
      // Critically damped both ways: a stamp sinks and lifts, it never bounces.
      damping: 46,
      mass: 1,
    }).start()
  const scale = sink.interpolate({
    inputRange: [0, 1],
    outputRange: [1, reduceMotion ? 1 : quietMotion.stampSink],
  })
  const body = (
    <Animated.View style={{ flexGrow: grow ? 1 : 0, transform: [{ scale }] }}>
      <Face feeling={feeling} filled={false} />
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          opacity: ink,
        }}
      >
        <Face feeling={feeling} filled />
      </Animated.View>
    </Animated.View>
  )
  if (isStatic || !onPress) return body
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => press(1)}
      onPressOut={() => press(0)}
      accessibilityRole="button"
      accessibilityLabel={feelingLabel[feeling]}
      accessibilityState={{ selected: pressed }}
      hitSlop={4}
      style={{ flexGrow: grow ? 1 : 0 }}
    >
      {body}
    </Pressable>
  )
}

/** Props of FeelingRow. */
export interface FeelingRowProps {
  readonly value?: Feeling
  readonly onChange?: (f: Feeling) => void
}

/**
 * The four feeling stamps, justified across the row: each stamp keeps its word's width and the
 * rest of the row is shared equally, so the row always spans the full width. They wrap at
 * large text sizes and each line is justified the same way.
 */
export function FeelingRow({ value, onChange }: FeelingRowProps) {
  const s = useSpace()
  // On a page wider than any iPhone the four stop at a width, so each keeps a stamp's shape.
  const maxWidth = useControlMaxWidth()
  return (
    <View
      accessibilityRole="radiogroup"
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: s(feelingStamp.gap),
        maxWidth,
      }}
    >
      {feelingOrder.map((f) => (
        <FeelingStamp
          key={f}
          feeling={f}
          pressed={value === f}
          onPress={onChange ? () => onChange(f) : undefined}
          grow
        />
      ))}
    </View>
  )
}
