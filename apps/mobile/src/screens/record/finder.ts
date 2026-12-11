import { photo as photoRatio } from '@hinami/design'
import { useMemo, useRef, useState } from 'react'
import {
  type AccessibilityActionEvent,
  Animated,
  type GestureResponderHandlers,
  PanResponder,
} from 'react-native'
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { bottomEdge, placeFinder } from '../../components/Screen'

/** Height of the bar above the viewfinder (and above the preview's photo). */
export const cameraBarHeight = 52

/** Size of the shutter. */
export const shutterSize = 78

/** Room above and below the shutter row, at the least (a short screen). */
export const shutterRoom = 20

/** How far the finder's corner marks stay in from its edges. */
export const cornerInset = 14

/**
 * The frame of the viewfinder, and of the photo on the preview after the shutter: the same, so
 * the shot does not move when the preview takes over. It runs from the top of the screen, under
 * the clock and the bar, to where a 3:4 finder under the bar would end, across the full width.
 * Taller than 3:4, it shows the middle of the shot, cut a little at the sides; the photo kept is
 * 3:4 (direction.md "写真の比率").
 */
export interface FinderBox {
  readonly width: number
  /** From the top of the screen to the finder's foot. */
  readonly height: number
  /** Where the top corner marks go: below the bar, which lies on the photo. */
  readonly cornerTop: number
}

/**
 * The viewfinder's frame on this screen. Its foot is where a full-width 3:4 finder under the bar
 * would end; on a short screen that finder moves up under the bar rather than shrinking by
 * height (小さな画面の決まり), so the shutter keeps its room.
 * @returns The frame.
 */
export function useFinderBox(): FinderBox {
  const insets = useSafeAreaInsets()
  const frame = useSafeAreaFrame()
  const edge = bottomEdge(insets.bottom)
  const width = frame.width
  const place = placeFinder(
    frame.height,
    insets.top,
    cameraBarHeight + 8,
    width / photoRatio.photoCapture,
    edge + shutterSize + shutterRoom * 2,
  )
  return {
    width,
    height: place.top + width / photoRatio.photoCapture,
    cornerTop: insets.top + cameraBarHeight + 10,
  }
}

/** How far two fingers zoom the viewfinder in. */
export const maxZoom = 5

/** The viewfinder's zoom by pinching, and the same for VoiceOver. */
export interface PinchZoom {
  /** The viewfinder's scale (1 to maxZoom). */
  readonly scale: Animated.Value
  /** Give to the view the fingers touch (the viewfinder). */
  readonly handlers: GestureResponderHandlers
  /** The zoom as read aloud: 1倍, 2.5倍. */
  readonly label: string
  /** VoiceOver: swiping up or down on the viewfinder zooms by one step (adjustable). */
  readonly onAccessibilityAction: (e: AccessibilityActionEvent) => void
}

/**
 * Zoom by spreading two fingers on the viewfinder, as the OS camera does: there are no 1× and 2×
 * buttons. The zoom keeps where the fingers left it, between 1 and maxZoom. VoiceOver zooms by
 * one step with the adjustable swipes, so the zoom stays reachable without the gesture.
 * Production: expo-camera's zoom, from the same value.
 * @returns The scale and the handlers.
 */
export function usePinchZoom(): PinchZoom {
  const scale = useRef(new Animated.Value(1)).current
  const now = useRef(1)
  const [shown, setShown] = useState(1)
  const responder = useMemo(() => {
    let from: { distance: number; zoom: number } | undefined
    const end = () => {
      from = undefined
      setShown(now.current)
    }
    return PanResponder.create({
      onStartShouldSetPanResponder: (e) => e.nativeEvent.touches.length >= 2,
      onMoveShouldSetPanResponder: (e) => e.nativeEvent.touches.length >= 2,
      onPanResponderMove: (e) => {
        const [a, b] = e.nativeEvent.touches
        if (!a || !b) {
          from = undefined
          return
        }
        const distance = Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY)
        if (!from || from.distance === 0) {
          from = { distance, zoom: now.current }
          return
        }
        const z = Math.min(
          maxZoom,
          Math.max(1, (from.zoom * distance) / from.distance),
        )
        now.current = z
        scale.setValue(z)
      },
      onPanResponderRelease: end,
      onPanResponderTerminate: end,
    })
  }, [scale])
  const onAccessibilityAction = (e: AccessibilityActionEvent) => {
    const z =
      e.nativeEvent.actionName === 'increment'
        ? Math.min(maxZoom, Math.floor(now.current) + 1)
        : e.nativeEvent.actionName === 'decrement'
          ? Math.max(1, Math.ceil(now.current) - 1)
          : now.current
    now.current = z
    scale.setValue(z)
    setShown(z)
  }
  return {
    scale,
    handlers: responder.panHandlers,
    label: `${Math.round(shown * 10) / 10}倍`,
    onAccessibilityAction,
  }
}
