import { copy } from '@honome/copy'
import {
  type LogoPlacement,
  logoLockupHorizontal,
  logoPlatePieces,
  logoSymbol,
  logoWordmark,
  wordmarkHeight,
} from '@honome/design'
import Svg, { G, Path } from 'react-native-svg'
import { useTheme } from '../theme/theme'

/** Width and height of the wordmark's box, in its own units. */
const [, , wordmarkBoxWidth = 0, wordmarkBoxHeight = 1] = logoWordmark.viewBox
  .split(' ')
  .map(Number)

/** The wordmark's letters, moved into its box. */
const wordmarkTransform = `translate(${logoWordmark.translateX} ${logoWordmark.translateY}) scale(${logoWordmark.scale})`

/** The plate's rings with the gap cut where the sticks cross them, as shapes to fill. */
const platePieces = logoPlatePieces(logoSymbol)

/**
 * The SVG transform that puts a part of a lockup in its place.
 * @param placement - Where the part sits.
 * @returns The transform.
 */
function placed(placement: LogoPlacement): string {
  return `translate(${placement.translateX} ${placement.translateY}) scale(${placement.scale})`
}

/** Props of Wordmark. */
export interface WordmarkProps {
  /** Height of the wordmark box (the letters fill it). */
  readonly height?: number
}

/**
 * The wordmark HONOME (docs/design/logo), outlined from Cormorant Garamond Medium so it needs no
 * font, in the gold of the paper it is on. At the top left of each tab's first page it is
 * `wordmarkHeight` tall.
 */
export function Wordmark({ height = wordmarkHeight }: WordmarkProps) {
  const { colors } = useTheme()
  return (
    <Svg
      width={(wordmarkBoxWidth / wordmarkBoxHeight) * height}
      height={height}
      viewBox={logoWordmark.viewBox}
      accessibilityRole="image"
      accessibilityLabel={copy.logo}
    >
      <Path
        d={logoWordmark.d}
        fill={colors.gold}
        transform={wordmarkTransform}
      />
    </Svg>
  )
}

/**
 * The horizontal lockup (docs/design/logo "セット"): the symbol 皿と箸 at the left and the
 * wordmark at the right, the plate's centre on the middle of the letters, in the gold of the
 * paper. Its wordmark is `wordmarkHeight` tall, as at the top left of the tabs' first pages, so
 * the logo keeps its size from the launch screen to the first page. The plate is drawn from
 * shapes with the gap already cut (logoPlatePieces), as the iOS app draws it, not with the
 * mask of the logo's SVGs. Decoration: nothing is read out.
 */
export function Lockup() {
  const { colors } = useTheme()
  const lockup = logoLockupHorizontal
  const scale = wordmarkHeight / (wordmarkBoxHeight * lockup.wordmark.scale)
  return (
    <Svg
      width={lockup.width * scale}
      height={lockup.height * scale}
      viewBox={`0 0 ${lockup.width} ${lockup.height}`}
      aria-hidden
    >
      <G transform={placed(lockup.symbol)}>
        {[...platePieces, ...logoSymbol.sticks].map((d) => (
          <Path key={d} d={d} fill={colors.gold} />
        ))}
      </G>
      <G transform={placed(lockup.wordmark)}>
        <Path
          d={logoWordmark.d}
          fill={colors.gold}
          transform={wordmarkTransform}
        />
      </G>
    </Svg>
  )
}
