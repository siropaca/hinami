import { type RefObject, useEffect, useRef } from 'react'
import type { ScrollViewInstance } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSpace } from '../theme/theme'
import { useNavBarSpace } from './NavBar'

/**
 * Opens a page at a spot below its top: once the spot's y on the page is known, the page scrolls
 * there in one go, clear of the status bar and the navigation bar that lie over it. A new spot
 * jumps again. No mark is left beside the spot: the page opening there says where it is.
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
