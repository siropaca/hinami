import { Animated, View } from 'react-native'
import Svg, { Circle, G, Path } from 'react-native-svg'
import { useTheme } from '../theme/theme'

/** Props of PersonMark. */
export interface PersonMarkProps {
  readonly size?: number
  /** An empty seat: a thin ring with nothing in it (no friend yet). */
  readonly empty?: boolean
  /** A paper ring around the disc, for marks that overlap. */
  readonly ring?: boolean
}

/**
 * A person without a picture of their own: a quiet silhouette on a paper-toned disc, as the OS
 * and most social apps draw one. Not the first letter of the name (it read as a stamp, and
 * told nothing the name beside it did not). Decorative: the name is always written next to it.
 */
export function PersonMark({ size = 32, empty, ring }: PersonMarkProps) {
  const { colors } = useTheme()
  if (empty)
    return (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1,
          borderColor: colors.rule,
        }}
      />
    )
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: ring ? 3 : 0,
        borderColor: colors.paper,
        backgroundColor: colors.surface,
        // The round view clips the shoulders (no SVG clip ids, which repeat on a page).
        overflow: 'hidden',
      }}
    >
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <G fill={colors.inkSecondary} opacity={0.42}>
          <Circle cx={50} cy={40} r={17} />
          <Path d="M15 104c0-22 15.7-38 35-38s35 16 35 38z" />
        </G>
      </Svg>
    </View>
  )
}

/** Gap between a person's mark and the ring of something new, and the ring's width. */
const freshGap = 2
const freshStroke = 2

/**
 * The gold ring around a person's mark while they have something not yet seen, as social apps
 * ring the picture of someone with a new story. Laid over the mark (it takes no room), and faded
 * by `opacity` once seen.
 */
export function FreshRing({
  size,
  opacity,
}: {
  /** Size of the mark it surrounds. */
  readonly size: number
  readonly opacity: Animated.Value | number
}) {
  const { colors } = useTheme()
  const out = freshGap + freshStroke
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{
        position: 'absolute',
        left: -out,
        top: -out,
        width: size + out * 2,
        height: size + out * 2,
        borderRadius: (size + out * 2) / 2,
        borderWidth: freshStroke,
        borderColor: colors.gold,
        opacity,
      }}
    />
  )
}
