import { radius } from '@honome/design'
import { Image, PixelRatio, View } from 'react-native'
import { useTheme } from '../theme/theme'

/**
 * The address of a photo on Unsplash, cut square from its middle at the pixels the print needs.
 * @param id - The photo's id on Unsplash.
 * @param size - The print's side, in points.
 * @returns The URL.
 */
function unsplashSquare(id: string, size: number): string {
  const px = Math.round(size * Math.min(PixelRatio.get(), 3))
  return `https://images.unsplash.com/photo-${id}?w=${px}&h=${px}&fit=crop&crop=entropy&q=72&auto=format`
}

/**
 * A square print of a photo, with a printed photo's near-square corners (direction.md "写真").
 * The mock's sample photos come from Unsplash, as the prototype's do; the photo is never
 * altered. Decoration: the print around it carries what is read out.
 */
export function SquarePrint({
  unsplash,
  size,
}: {
  readonly unsplash: string
  readonly size: number
}) {
  const { colors } = useTheme()
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.radiusPhoto,
        overflow: 'hidden',
        backgroundColor: colors.surface,
      }}
    >
      <Image
        source={{ uri: unsplashSquare(unsplash, size) }}
        style={{ width: size, height: size }}
        accessibilityIgnoresInvertColors
      />
    </View>
  )
}
