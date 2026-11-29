import { quietMotion } from '@hinami/design'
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
}

/**
 * Fades its children in while rising a few points, once, when it first appears.
 * Items in a group pass their index to appear one after another.
 */
export function FadeIn({ children, index = 0, delay = 0, style }: FadeInProps) {
  const { reduceMotion } = useTheme()
  const v = useRef(new Animated.Value(0)).current
  // biome-ignore lint/correctness/useExhaustiveDependencies: plays once on mount
  useEffect(() => {
    const wait =
      delay + Math.min(index, quietMotion.staggerMax) * quietMotion.staggerMs
    Animated.timing(v, {
      toValue: 1,
      duration: quietMotion.enterMs,
      delay: wait,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()
  }, [])
  const translateY = v.interpolate({
    inputRange: [0, 1],
    outputRange: [reduceMotion ? 0 : quietMotion.enterRise, 0],
  })
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY }] }]}>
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
