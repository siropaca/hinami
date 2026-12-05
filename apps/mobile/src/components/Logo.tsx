import {
  type LogoSymbol,
  logoSymbol,
  logoSymbolSimple,
  logoWordmark,
} from '@hinami/design'
import { useId } from 'react'
import Svg, { Circle, Defs, G, Mask, Path, Rect } from 'react-native-svg'
import { useTheme } from '../theme/theme'
import { Text } from './Text'

/** Props of LogoSymbol. */
export interface SymbolProps {
  readonly size: number
  readonly color?: string
}

/**
 * The symbol 皿と箸: plate rings with a pair of chopsticks crossing them. Below 32pt the
 * simple version (one thick ring, no gap) is used, as the logo rules say.
 */
export function SymbolMark({ size, color }: SymbolProps) {
  const { colors } = useTheme()
  const tint = color ?? colors.gold
  const spec: LogoSymbol = size < 32 ? logoSymbolSimple : logoSymbol
  const maskId = `gap-${useId().replace(/:/g, '')}`
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <Defs>
        <Mask
          id={maskId}
          maskUnits="userSpaceOnUse"
          x={-10}
          y={-10}
          width={120}
          height={120}
        >
          <Rect x={-10} y={-10} width={120} height={120} fill="white" />
          {spec.sticks.map((d) => (
            <Path
              key={d}
              d={d}
              fill="black"
              stroke="black"
              strokeWidth={spec.gap}
              strokeLinejoin="round"
            />
          ))}
        </Mask>
      </Defs>
      <G mask={`url(#${maskId})`}>
        {spec.rings.map((ring) => (
          <Circle
            key={ring.r}
            cx={ring.cx}
            cy={ring.cy}
            r={ring.r}
            fill="none"
            stroke={tint}
            strokeWidth={ring.width}
          />
        ))}
      </G>
      {spec.sticks.map((d) => (
        <Path
          key={d}
          d={d}
          fill={tint}
          stroke={spec.stickStroke ? tint : undefined}
          strokeWidth={spec.stickStroke || undefined}
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  )
}

/** Props of Wordmark. */
export interface WordmarkProps {
  /** Height of the wordmark box (the letters are about 60% of it). */
  readonly height: number
  readonly color?: string
}

/** The wordmark HINAMI, outlined from Cormorant Garamond Medium, in gold by default. */
export function Wordmark({ height, color }: WordmarkProps) {
  const { colors } = useTheme()
  const [, , vw, vh] = logoWordmark.viewBox.split(' ').map(Number)
  const width = ((vw ?? 0) / (vh ?? 1)) * height
  return (
    <Svg
      width={width}
      height={height}
      viewBox={logoWordmark.viewBox}
      accessibilityRole="image"
      accessibilityLabel="HINAMI"
    >
      <Path
        d={logoWordmark.d}
        fill={color ?? colors.gold}
        transform={`translate(${logoWordmark.translateX} ${logoWordmark.translateY}) scale(${logoWordmark.scale})`}
      />
    </Svg>
  )
}

/** The words set under the logo: what HINAMI is, in one phrase (味 holds food and drink alike). */
export const tagline = '味の記録帳'

/**
 * The tagline under the vertical logo set (ようこそ, the foot of 設定), letter-spaced like a
 * subtitle. The spacing also follows the last letter, so the same space is put before the
 * first one to keep the line centred under the wordmark.
 */
export function Tagline({ spacing }: { readonly spacing: number }) {
  return (
    <Text
      variant="caption"
      color="inkSecondary"
      style={{ letterSpacing: spacing, paddingLeft: spacing }}
    >
      {tagline}
    </Text>
  )
}
