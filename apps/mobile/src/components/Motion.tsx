import {
  type PressWeight,
  place,
  press,
  quietMotion,
  reducedMotionFadeMs,
} from '@hinami/design'
import { type ReactNode, useEffect, useRef } from 'react'
import {
  Animated,
  Easing,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { useTheme } from '../theme/theme'

/** Props of PressableScale. */
export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  readonly style?: StyleProp<ViewStyle>
  readonly children: ReactNode
  /** Scale while held. Defaults to the quiet press scale. */
  readonly scaleTo?: number
}

/**
 * A pressable that sinks a little while held and springs back (quiet motion, no vibration).
 * With Reduce Motion it dims instead.
 */
export function PressableScale({
  style,
  children,
  scaleTo = quietMotion.pressScale,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const { reduceMotion } = useTheme()
  const v = useRef(new Animated.Value(0)).current
  const to = (value: number) =>
    Animated.spring(v, {
      toValue: value,
      useNativeDriver: true,
      stiffness: 420,
      damping: 30,
      mass: 1,
    }).start()
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [1, scaleTo] })
  const opacity = v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.7] })
  return (
    <Pressable
      {...rest}
      onPressIn={(e) => {
        to(1)
        onPressIn?.(e)
      }}
      onPressOut={(e) => {
        to(0)
        onPressOut?.(e)
      }}
    >
      <Animated.View
        style={[style, reduceMotion ? { opacity } : { transform: [{ scale }] }]}
      >
        {children}
      </Animated.View>
    </Pressable>
  )
}

/** Props of FadeIn. */
export interface FadeInProps {
  readonly children: ReactNode
  /** Position among things appearing together; each waits a little longer. */
  readonly index?: number
  /** Extra delay in ms. */
  readonly delay?: number
  readonly style?: StyleProp<ViewStyle>
  /**
   * A stable key: the item is placed only the first time it appears in this session, so going
   * back to a screen does not replay it.
   */
  readonly once?: string
}

/** Keys of things already placed in this session. */
const placed = new Set<string>()

/**
 * Places its children like paper laid on the desk: it fades in while settling from just above
 * (a hair larger to its size), once. Items in a group pass their index to be laid one by one.
 */
export function FadeIn({
  children,
  index = 0,
  delay = 0,
  style,
  once,
}: FadeInProps) {
  const { reduceMotion } = useTheme()
  const already = once !== undefined && placed.has(once)
  const v = useRef(new Animated.Value(already ? 1 : 0)).current
  // biome-ignore lint/correctness/useExhaustiveDependencies: plays once on mount
  useEffect(() => {
    if (already) return
    if (once !== undefined) placed.add(once)
    const wait =
      delay + Math.min(index, quietMotion.staggerMax) * quietMotion.staggerMs
    Animated.timing(v, {
      toValue: 1,
      duration: place.ms,
      delay: wait,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [])
  const scale = v.interpolate({
    inputRange: [0, 1],
    outputRange: [reduceMotion ? 1 : place.fromScale, 1],
  })
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ scale }] }]}>
      {children}
    </Animated.View>
  )
}

/** Props of Press. */
export interface PressProps {
  readonly children: ReactNode
  /** Changing this replays the press (a new stamp). */
  readonly trigger: string | number
  readonly weight?: PressWeight
  /** Called at the moment the stamp touches the paper: fire the haptic here. */
  readonly onTouch?: () => void
  /** Wait in ms before pressing (while a sheet goes down over it). */
  readonly delay?: number
  readonly style?: StyleProp<ViewStyle>
}

/**
 * The one press shared by every stamp (date stamp, achievement stamp, rank): it descends,
 * touches (onTouch), and the ink spreads without overshoot. With Reduce Motion it fades.
 */
export function Press({
  children,
  trigger,
  weight = 'ink',
  onTouch,
  delay = 0,
  style,
}: PressProps) {
  const { reduceMotion } = useTheme()
  const v = useRef(new Animated.Value(0)).current
  // biome-ignore lint/correctness/useExhaustiveDependencies: replay when the trigger changes
  useEffect(() => {
    v.setValue(0)
    if (reduceMotion) {
      onTouch?.()
      Animated.timing(v, {
        toValue: 2,
        duration: reducedMotionFadeMs,
        useNativeDriver: true,
      }).start()
      return
    }
    Animated.timing(v, {
      toValue: 1,
      duration: press.descendMs,
      delay,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) return
      onTouch?.()
      Animated.timing(v, {
        toValue: 2,
        duration: press.spreadMs,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start()
    })
  }, [trigger, reduceMotion])
  const scale = reduceMotion
    ? 1
    : v.interpolate({
        inputRange: [0, 1, 2],
        outputRange: [press.fromScale[weight], press.touchScale, 1],
      })
  const translateY = reduceMotion
    ? 0
    : v.interpolate({
        inputRange: [0, 1, 2],
        outputRange: [press.fromY[weight], 0, 0],
      })
  const opacity = v.interpolate({
    inputRange: [0, 0.5, 1, 2],
    outputRange: [0, 0.7, 0.85, 1],
  })
  return (
    <Animated.View
      style={[style, { opacity, transform: [{ translateY }, { scale }] }]}
    >
      {children}
    </Animated.View>
  )
}

/**
 * Animates a value toward a target whenever the target changes (for sliding pills).
 * @param target - Where the value should go.
 * @param ms - Duration.
 * @returns The animated value.
 */
export function useAnimatedTo(
  target: number,
  ms: number = quietMotion.slideMs,
): Animated.Value {
  const { reduceMotion } = useTheme()
  const v = useRef(new Animated.Value(target)).current
  useEffect(() => {
    Animated.timing(v, {
      toValue: target,
      duration: reduceMotion ? 0 : ms,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start()
  }, [target, ms, reduceMotion, v])
  return v
}
