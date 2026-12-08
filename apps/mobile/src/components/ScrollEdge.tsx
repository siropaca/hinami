import { useEffect, useRef } from 'react'
import { Animated, Platform, type ViewStyle } from 'react-native'
import { useTheme } from '../theme/theme'

/** How long the band takes to appear or go, in ms. */
const fadeMs = 160

/**
 * The blurred band behind a tab's top row (the wordmark and its buttons) once the page has
 * scrolled: what passes under the row is blurred on translucent paper and ends at a clean edge,
 * with no gradient, as the iOS 26 Photos tab does (direction.md "上の段"). At the top of the page
 * it is not drawn, and the buttons float on the paper alone. On web the browser blurs what is
 * behind; the iOS mock has no blur and lays the paper on a little thicker. Production iOS draws
 * this with the OS scroll edge effect (the hard style).
 * @returns The band, laid from the top of the screen down to the given height.
 */
export function ScrollEdge({
  visible,
  height,
}: {
  /** The page has scrolled, so something passes under the row. */
  readonly visible: boolean
  /** From the top of the screen to the band's lower edge. */
  readonly height: number
}) {
  const { colors, reduceMotion } = useTheme()
  const opacity = useRef(new Animated.Value(visible ? 1 : 0)).current
  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(visible ? 1 : 0)
      return
    }
    Animated.timing(opacity, {
      toValue: visible ? 1 : 0,
      duration: fadeMs,
      useNativeDriver: Platform.OS !== 'web',
    }).start()
  }, [visible, reduceMotion, opacity])
  const web = Platform.OS === 'web'
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height,
          zIndex: 19,
          opacity,
          backgroundColor: `${colors.paper}${web ? 'C2' : 'F2'}`,
        },
        // react-native-web passes this through to CSS.
        web
          ? ({ backdropFilter: 'blur(20px) saturate(1.4)' } as ViewStyle)
          : null,
      ]}
    />
  )
}
