import { photo as photoRatio } from '@hinami/design'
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
 * Where the 3:4 viewfinder sits, and where the preview keeps the photo after the shutter (the
 * same place and size, so the shot does not move when the preview takes over).
 */
export interface FinderBox {
  readonly top: number
  readonly width: number
  readonly height: number
  /** The bar above lies on the photo (a short screen). */
  readonly overlaid: boolean
  /** Where the top corner marks go: below the bar when it lies on the photo. */
  readonly cornerTop: number
}

/**
 * The viewfinder's box on this screen. The 3:4 finder always spans the full width. On a short
 * screen it moves up under the bar (the bar's glass lies on the photo) rather than shrinking by
 * height, which would leave black bars at its sides (小さな画面の決まり).
 * @returns The box.
 */
export function useFinderBox(): FinderBox {
  const insets = useSafeAreaInsets()
  const frame = useSafeAreaFrame()
  const edge = bottomEdge(insets.bottom)
  const width = frame.width
  const height = width / photoRatio.photoCapture
  const place = placeFinder(
    frame.height,
    insets.top,
    cameraBarHeight + 8,
    height,
    edge + shutterSize + shutterRoom * 2,
  )
  return {
    top: place.top,
    width,
    height,
    overlaid: place.overlaid,
    cornerTop: place.overlaid
      ? Math.max(cornerInset, insets.top + cameraBarHeight - place.top + 10)
      : cornerInset,
  }
}

/** Where the viewfinder sits on a page of a spread (and the preview's photo after it). */
export interface PageFinderBox {
  readonly top: number
  readonly left: number
  readonly width: number
  readonly height: number
}

/**
 * The viewfinder's box on the left page of a spread: 3:4 across the page's width, in the middle
 * of its height. Only a page too short for it would narrow it.
 * @returns The box.
 */
export function usePageFinder(): PageFinderBox {
  const frame = useSafeAreaFrame()
  const insets = useSafeAreaInsets()
  const room = frame.height - insets.top - insets.bottom
  const height = Math.min(frame.width / photoRatio.photoCapture, room)
  const width = height * photoRatio.photoCapture
  return {
    top: insets.top + (room - height) / 2,
    left: (frame.width - width) / 2,
    width,
    height,
  }
}
