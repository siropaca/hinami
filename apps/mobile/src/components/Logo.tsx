import {
  type LogoSymbol,
  logoSymbol,
  logoSymbolSimple,
  logoWordmark,
} from '@hinami/design'
import { useId } from 'react'
import { View } from 'react-native'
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

/**
 * The wordmark at the left of a tab's top row (日々, 好み, 友だち, 検索), on the line of the
 * floating buttons. It stays in the row as the page scrolls, on the blurred band that comes
 * behind the row once the page has scrolled, and stays on the page when the buttons go to the
 * side band (iPhone Duo).
 * @returns The wordmark.
 */
export function TabWordmark() {
  return <Wordmark height={19} />
}

/** The horizontal set as the logo files draw it: the symbol box is 2.2 capitals tall. */
const lockupSymbolScale = 2.2

/** The space between the symbol's drawn edge and the wordmark, in capitals. */
const lockupGap = 0.8

/** Where the symbol is drawn inside its 100 box, left and right (the rest is margin). */
const symbolDrawn = { left: 0.14, right: 0.91 } as const

/**
 * The horizontal logo set (横組み): the symbol on the left and the wordmark on the right, in the
 * proportions of docs/design/logo (the plate's centre level with the middle of the capitals). The
 * smallest it may be drawn is 120pt wide, which a capital of 13pt reaches.
 */
export function HorizontalLogo({ cap }: { readonly cap: number }) {
  const box = cap * lockupSymbolScale
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="HINAMI"
      style={{ flexDirection: 'row', alignItems: 'center' }}
    >
      <View
        style={{
          marginLeft: -box * symbolDrawn.left,
          marginRight: cap * lockupGap - box * (1 - symbolDrawn.right),
        }}
      >
        <SymbolMark size={box} />
      </View>
      <Wordmark height={cap} />
    </View>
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
