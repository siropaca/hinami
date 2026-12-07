import { radius } from '@hinami/design'
import type { Crop, Photo as PhotoData } from '@hinami/domain'
import { Image } from 'expo-image'
import { PixelRatio, View } from 'react-native'
import { useTheme } from '../theme/theme'
import { useSamplePrintStyle } from './Sample'

/**
 * Builds the image URL for a photo at a pixel size. Mock photos are stored as
 * "unsplash:<id>" and are fetched in the photo's own ratio.
 * @param photo - The photo.
 * @param w - Width in points.
 * @param h - Height in points.
 * @returns URL to load.
 */
export function photoUri(photo: PhotoData, w: number, h: number): string {
  if (!photo.uri.startsWith('unsplash:')) return photo.uri
  const id = photo.uri.slice('unsplash:'.length)
  const px = Math.min(PixelRatio.get(), 3)
  const W = Math.round(w * px)
  const H = Math.round(h * px)
  return `https://images.unsplash.com/photo-${id}?w=${W}&h=${H}&fit=crop&crop=entropy&q=72&auto=format`
}

/** Props of Thumb. */
export interface ThumbProps {
  readonly photo: PhotoData
  readonly size: number
  readonly crop?: Crop
}

/**
 * A square thumbnail. Items that share a photo show their own part (crop); otherwise the
 * photo is centered on its subject. The photo itself is never altered.
 */
export function Thumb({ photo, size, crop }: ThumbProps) {
  const { colors } = useTheme()
  const ratio = photo.width / photo.height
  const base = { width: size, height: size, borderRadius: radius.radiusPhoto }
  if (crop) {
    const scaled = size / crop.size
    const w = ratio >= 1 ? scaled * ratio : scaled
    const h = ratio >= 1 ? scaled : scaled / ratio
    return (
      <View
        style={[base, { overflow: 'hidden', backgroundColor: colors.surface }]}
      >
        <Image
          source={photoUri(photo, w, h)}
          style={{
            width: w,
            height: h,
            marginLeft: -crop.x * w,
            marginTop: -crop.y * h,
          }}
          transition={120}
        />
      </View>
    )
  }
  return (
    <Image
      source={photoUri(photo, size, size)}
      style={[base, { backgroundColor: colors.surface }]}
      contentFit="cover"
      transition={120}
      accessibilityIgnoresInvertColors
    />
  )
}

/** Props of OriginalPhoto. */
export interface OriginalPhotoProps {
  readonly photo: PhotoData
  /** Available width. */
  readonly width: number
  /** Tallest allowed height; longer photos shrink to fit instead of being cut. */
  readonly maxHeight: number
}

/** A photo in the ratio it was taken, never cut. Very long photos shrink to fit. */
export function OriginalPhoto({ photo, width, maxHeight }: OriginalPhotoProps) {
  const { colors } = useTheme()
  const sample = useSamplePrintStyle()
  const ratio = photo.width / photo.height
  let w = width
  let h = width / ratio
  if (h > maxHeight) {
    h = maxHeight
    w = maxHeight * ratio
  }
  return (
    <View style={[{ width, alignItems: 'center' }, sample]}>
      <Image
        source={photoUri(photo, w, h)}
        style={{
          width: w,
          height: h,
          borderRadius: radius.radiusPhoto,
          backgroundColor: colors.surface,
        }}
        contentFit="cover"
        transition={120}
        accessibilityIgnoresInvertColors
      />
    </View>
  )
}
