import { useEffect } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { useTheme } from '../theme/theme'

/**
 * How far the noise is stretched from its middle gray. Fractal noise stays close to the middle,
 * and laid over the paper as it comes it cannot be seen.
 */
const grainContrast = 2.6

/** Keeps the middle gray where it is when the noise is stretched. */
const grainIntercept = (1 - grainContrast) / 2

/**
 * Fine fractal noise, gray around the middle, as an SVG tile. Laid over the paper with the
 * overlay blend, it lightens and darkens the paper by turns and leaves its color as the token
 * says on average. The filter works in sRGB: in the default linear RGB, its middle gray comes
 * out lighter than the middle, and the grain turned the paper whiter and cooler.
 */
const grainTile = `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='g' x='0' y='0' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/><feComponentTransfer><feFuncR type='linear' slope='${grainContrast}' intercept='${grainIntercept}'/><feFuncG type='linear' slope='${grainContrast}' intercept='${grainIntercept}'/><feFuncB type='linear' slope='${grainContrast}' intercept='${grainIntercept}'/><feFuncA type='linear' slope='0' intercept='1'/></feComponentTransfer></filter><rect width='100%' height='100%' filter='url(#g)'/></svg>`

/** How strongly the grain shows on each paper (a look to judge on the device: design/README.md). */
const grainCss = `
[data-grain] {
  background-image: url("data:image/svg+xml;utf8,${encodeURIComponent(grainTile)}");
  background-size: 180px 180px;
  mix-blend-mode: overlay;
}
[data-grain="light"] { opacity: 0.3; }
[data-grain="dark"] { opacity: 0.22; }
`

/** Adds the grain's style to the page once. */
function useGrainStyle(): void {
  useEffect(() => {
    if (Platform.OS !== 'web' || document.getElementById('paper-grain')) return
    const style = document.createElement('style')
    style.id = 'paper-grain'
    style.textContent = grainCss
    document.head.appendChild(style)
  }, [])
}

/**
 * The paper's grain (紙の肌理), laid over the paper under the page. Whether the app has it is
 * still to be judged on the device, in daylight and in a dark restaurant (design/README.md
 * "実機で一緒に見るもの"), so the mock can turn it off (?grain=0). Drawn on web only for now; if
 * it is kept, its tile and strength move to packages/design for the iOS app to draw.
 */
export function PaperGrain() {
  const { appearance, grain } = useTheme()
  useGrainStyle()
  if (!grain || Platform.OS !== 'web') return null
  return (
    <View
      pointerEvents="none"
      {...({ dataSet: { grain: appearance } } as object)}
      style={StyleSheet.absoluteFill}
    />
  )
}
