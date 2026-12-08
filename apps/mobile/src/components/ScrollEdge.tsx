import { useEffect, useRef, useState } from 'react'
import {
  Animated,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  type ScrollViewProps,
  type ViewStyle,
} from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { useTheme } from '../theme/theme'

/** How long the band takes to appear or go, in ms. */
const fadeMs = 160

/** The handler a page's scroll calls. */
type ScrollHandler = (e: NativeSyntheticEvent<NativeScrollEvent>) => void

/**
 * Whether a page has scrolled from its top, so something passes under the buttons at the top.
 * @param onScroll - The page's own scroll handler, still called.
 * @returns Whether it has scrolled, and the handler to put on the page's scroll.
 */
export function useScrolled(
  onScroll?: ScrollViewProps['onScroll'],
): readonly [boolean, ScrollHandler] {
  const [scrolled, setScrolled] = useState(false)
  const handle: ScrollHandler = (e) => {
    const past = e.nativeEvent.contentOffset.y > 0
    setScrolled((prev) => (prev === past ? prev : past))
    onScroll?.(e)
  }
  return [scrolled, handle]
}

/** Props of ScrollEdge. */
export interface ScrollEdgeProps {
  /** The page has scrolled, so something passes under the buttons. */
  readonly visible: boolean
  /** From the top of the screen to the band's lower edge. */
  readonly height: number
  /**
   * A lighter blur that fades out downward (the soft style), under buttons alone. Without it the
   * band is the thicker blur that ends at a clean edge (the hard style), under a tab's row with
   * the wordmark.
   */
  readonly soft?: boolean
  /** With soft: from the top of the screen to where the blur starts to fade. */
  readonly fadeFrom?: number
}

/**
 * The blur behind the buttons at the top once the page has scrolled, as iOS 26 does with its
 * scroll edge effect (direction.md "上の段"). Under a tab's row with the wordmark it is a band of
 * blur on translucent paper that ends at a clean edge (the Photos tab's コレクション); under
 * buttons alone it is lighter and fades out downward (an album in Photos). At the top of the page
 * it is not drawn, and the buttons float on the paper alone. On web the browser blurs what is
 * behind; the iOS mock has no blur and lays paper instead. Production iOS draws it with the OS
 * scroll edge effect (hard and soft).
 * @returns The blur, laid from the top of the screen down to the given height.
 */
export function ScrollEdge({
  visible,
  height,
  soft = false,
  fadeFrom = 0,
}: ScrollEdgeProps) {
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
  const fade = Math.max(0, Math.min(fadeFrom, height))
  const look: ViewStyle | null = web
    ? // react-native-web passes these through to CSS.
      soft
      ? ({
          backgroundColor: `${colors.paper}59`,
          backdropFilter: 'blur(8px)',
          maskImage: `linear-gradient(to bottom, #000 ${fade}px, transparent ${height}px)`,
          WebkitMaskImage: `linear-gradient(to bottom, #000 ${fade}px, transparent ${height}px)`,
        } as ViewStyle)
      : ({
          backgroundColor: `${colors.paper}C2`,
          backdropFilter: 'blur(20px) saturate(1.4)',
        } as ViewStyle)
    : soft
      ? null
      : { backgroundColor: `${colors.paper}F2` }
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
        },
        look,
      ]}
    >
      {!web && soft ? (
        <SoftPaper color={colors.paper} fadeAt={fade / height} />
      ) : null}
    </Animated.View>
  )
}

/**
 * The soft edge on the iOS mock, which has no blur: paper that thins out downward.
 * @returns A gradient filling its parent.
 */
function SoftPaper({
  color,
  fadeAt,
}: {
  readonly color: string
  /** Where the paper starts to thin out, from 0 (top) to 1 (bottom). */
  readonly fadeAt: number
}) {
  return (
    <Svg width="100%" height="100%" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="soft-edge" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={0.8} />
          <Stop offset={fadeAt} stopColor={color} stopOpacity={0.8} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#soft-edge)" />
    </Svg>
  )
}
