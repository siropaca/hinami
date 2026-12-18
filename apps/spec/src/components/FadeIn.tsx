import { place, quietMotion } from '@honome/design'
import { type ReactNode, useEffect, useRef } from 'react'
import {
  Animated,
  Easing,
  type StyleProp,
  View,
  type ViewStyle,
} from 'react-native'
import { useTheme } from '../theme/theme'

/** Props of FadeIn. */
export interface FadeInProps {
  readonly children: ReactNode
  /** Position in a group laid one by one. */
  readonly index?: number
  /** Wait this long before laying it, in ms. */
  readonly delay?: number
  readonly style?: StyleProp<ViewStyle>
}

/**
 * Lays its children like paper put down on the desk: they fade in while settling from a hair
 * larger, once (direction.md "静かな動き", packages/design `place`). With Reduce Motion they are
 * simply there, so a screen opened with motion reduced is settled from its first frame.
 */
export function FadeIn({ children, index = 0, delay = 0, style }: FadeInProps) {
  const { reduceMotion } = useTheme()
  const v = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current
  // biome-ignore lint/correctness/useExhaustiveDependencies: plays once, when first shown
  useEffect(() => {
    if (reduceMotion) {
      v.setValue(1)
      return
    }
    const wait =
      delay + Math.min(index, quietMotion.staggerMax) * quietMotion.staggerMs
    Animated.timing(v, {
      toValue: 1,
      duration: place.ms,
      delay: wait,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start()
  }, [])
  if (reduceMotion) return <View style={style}>{children}</View>
  const scale = v.interpolate({
    inputRange: [0, 1],
    outputRange: [place.fromScale, 1],
  })
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ scale }] }]}>
      {children}
    </Animated.View>
  )
}
