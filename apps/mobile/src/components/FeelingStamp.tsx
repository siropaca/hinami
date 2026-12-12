import {
  emWidth,
  feelingStamp,
  quietMotion,
  textStyles,
  withAlpha,
} from '@hinami/design'
import { type Feeling, feelingLabel, feelingOrder } from '@hinami/domain'
import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Pressable, View } from 'react-native'
import { useSpace, useTextScale, useTheme } from '../theme/theme'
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
 * How many stamps stand in a line: all four when their words fit, else two by two, else one by
 * one. Never three and one: a lone last stamp spans the line and outshines the others.
 * @param width - Width of the row.
 * @param stamp - Width a stamp needs for its word.
 * @param gap - Gap between stamps.
 * @returns 4, 2 or 1.
 */
function feelingColumns(
  width: number,
  stamp: (f: Feeling) => number,
  gap: number,
): 4 | 2 | 1 {
  const all = feelingOrder.reduce((sum, f) => sum + stamp(f), 0)
  if (all + gap * (feelingOrder.length - 1) <= width) return 4
  const widest = Math.max(...feelingOrder.map(stamp))
  return widest * 2 + gap <= width ? 2 : 1
}

/**
 * The four feeling stamps across the row. When the four words fit, each stamp keeps its word's
 * width and the rest of the row is shared equally, so the row spans the full width. When they do
 * not, they stand two by two in equal cells (one by one at the largest text sizes), so no stamp
 * is left alone on a line and outshines the others.
 */
export function FeelingRow({ value, onChange }: FeelingRowProps) {
  const s = useSpace()
  const scale = Math.min(
    useTextScale(),
    textStyles.nameSmall.maxScale ?? Number.POSITIVE_INFINITY,
  )
  // On a page wider than any iPhone the four stop at a width, so each keeps a stamp's shape.
  const maxWidth = useControlMaxWidth()
  const [width, setWidth] = useState<number>()
  const gap = s(feelingStamp.gap)
  // The frames add nothing to the padding: a stamp is its word and the padding either side.
  const stampWidth = (f: Feeling) =>
    emWidth(feelingLabel[f]) * textStyles.nameSmall.size * scale +
    s(feelingStamp.paddingHorizontal) * 2
  const columns =
    width === undefined ? 2 : feelingColumns(width, stampWidth, gap)
  const stamp = (f: Feeling) => (
    <FeelingStamp
      key={f}
      feeling={f}
      pressed={value === f}
      onPress={onChange ? () => onChange(f) : undefined}
      grow
    />
  )
  const lines =
    columns === 4
      ? [feelingOrder]
      : columns === 2
        ? [feelingOrder.slice(0, 2), feelingOrder.slice(2)]
        : feelingOrder.map((f) => [f])
  return (
    <View
      accessibilityRole="radiogroup"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ gap, maxWidth }}
    >
      {lines.map((line) => (
        <View key={line.join()} style={{ flexDirection: 'row', gap }}>
          {line.map((f) =>
            columns === 4 ? (
              stamp(f)
            ) : (
              // Equal cells: two by two, the longer word does not make its stamp the larger one.
              <View key={f} style={{ flex: 1 }}>
                {stamp(f)}
              </View>
            ),
          )}
        </View>
      ))}
    </View>
  )
}
