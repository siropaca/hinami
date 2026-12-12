import { type RefObject, useEffect, useRef } from 'react'
import { Animated, type ScrollViewInstance } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSpace, useTheme } from '../theme/theme'
import { useNavBarSpace } from './NavBar'

/**
 * The gold line in the left margin beside the spot a page was opened at (an item pressed on
 * 日々, a kind's page or search): shown for a beat, then it fades, so the eye finds where it
 * landed without a mark staying on the page.
 */
export function FocusMark() {
  const { colors, reduceMotion } = useTheme()
  const s = useSpace()
  const v = useRef(new Animated.Value(1)).current
  useEffect(() => {
    Animated.timing(v, {
      toValue: 0,
      delay: 1800,
      duration: reduceMotion ? 0 : 700,
      useNativeDriver: true,
    }).start()
  }, [v, reduceMotion])
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: -11,
        top: s(6),
        width: 2,
        height: s('space5'),
        borderRadius: 1,
        backgroundColor: colors.gold,
        opacity: v,
      }}
    />
  )
}

/**
 * Opens a page at a spot below its top: once the spot's y on the page is known, the page scrolls
 * there in one go, clear of the status bar and the navigation bar that lie over it. A new spot
 * jumps again.
 * @param scroll - The page's scroll view.
 * @param spot - What the page was opened at; undefined when it opens at its top.
 * @returns Reports the spot's y on the page, whenever a layout tells more (undefined while it is
 *   not known yet).
 */
export function useJumpToSpot(
  scroll: RefObject<ScrollViewInstance | null>,
  spot: string | undefined,
): (y: number | undefined) => void {
  const s = useSpace()
  const insets = useSafeAreaInsets()
  const navBarHeight = useNavBarSpace()
  const done = useRef(false)
  const lastY = useRef<number | undefined>(undefined)
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new spot means a new jump
  useEffect(() => {
    done.current = false
    jump(lastY.current)
  }, [spot])
  /**
   * Scrolls to the spot the first time its y is known.
   * @param y - The spot's y on the page, or undefined while unknown.
   */
  function jump(y: number | undefined) {
    lastY.current = y
    if (spot === undefined || done.current || y === undefined) return
    done.current = true
    scroll.current?.scrollTo({
      y: Math.max(0, y - insets.top - navBarHeight - s('space4')),
      animated: false,
    })
  }
  return jump
}
