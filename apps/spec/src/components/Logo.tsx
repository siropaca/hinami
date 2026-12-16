import { copy } from '@honome/copy'
import { logoWordmark } from '@honome/design'
import Svg, { Path } from 'react-native-svg'
import { useTheme } from '../theme/theme'

/** Props of Wordmark. */
export interface WordmarkProps {
  /** Height of the wordmark box (the capitals are about 60% of it). */
  readonly height: number
}

/**
 * The wordmark HONOME (docs/design/logo), outlined from Cormorant Garamond Medium so it needs no
 * font, in the gold of the paper it is on.
 */
export function Wordmark({ height }: WordmarkProps) {
  const { colors } = useTheme()
  const [, , vw = 0, vh = 1] = logoWordmark.viewBox.split(' ').map(Number)
  return (
    <Svg
      width={(vw / vh) * height}
      height={height}
      viewBox={logoWordmark.viewBox}
      accessibilityRole="image"
      accessibilityLabel={copy.logo}
    >
      <Path
        d={logoWordmark.d}
        fill={colors.gold}
        transform={`translate(${logoWordmark.translateX} ${logoWordmark.translateY}) scale(${logoWordmark.scale})`}
      />
    </Svg>
  )
}

/** Height of the wordmark at the left of a tab's top row. */
export const tabWordmarkHeight = 19
