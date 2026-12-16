import { paperGrain } from '@honome/design'
import { useEffect } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { useTheme } from '../theme/theme'

const { tileSize, baseFrequency, numOctaves, contrast, opacity } = paperGrain

/** Keeps the middle gray where it is when the noise is stretched. */
const grainIntercept = (1 - contrast) / 2

/**
 * Fine fractal noise, gray around the middle, as an SVG tile. Laid over the paper with the
 * overlay blend, it lightens and darkens the paper by turns and leaves its color as the token
 * says on average. The filter works in sRGB: in the default linear RGB, its middle gray comes
 * out lighter than the middle, and the grain turned the paper whiter and cooler. The filter region
 * is the tile itself: left to the default 120%, the noise stitches at 216 and the tiles show a seam.
 */
const grainTile = `<svg xmlns='http://www.w3.org/2000/svg' width='${tileSize}' height='${tileSize}'><filter id='g' x='0' y='0' width='100%' height='100%' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='${baseFrequency}' numOctaves='${numOctaves}' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/><feComponentTransfer><feFuncR type='linear' slope='${contrast}' intercept='${grainIntercept}'/><feFuncG type='linear' slope='${contrast}' intercept='${grainIntercept}'/><feFuncB type='linear' slope='${contrast}' intercept='${grainIntercept}'/><feFuncA type='linear' slope='0' intercept='1'/></feComponentTransfer></filter><rect width='100%' height='100%' filter='url(#g)'/></svg>`

/** The tile, laid over the paper at the strength of each paper (packages/design paperGrain). */
const grainCss = `
[data-grain] {
  background-image: url("data:image/svg+xml;utf8,${encodeURIComponent(grainTile)}");
  background-size: ${tileSize}px ${tileSize}px;
  mix-blend-mode: overlay;
}
[data-grain="light"] { opacity: ${opacity.light}; }
[data-grain="dark"] { opacity: ${opacity.dark}; }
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
 * "実機で一緒に見るもの"), so the mock can turn it off (?grain=0). Drawn on web only; the iOS app
 * lays PNG tiles computed from the same values (packages/design paperGrain).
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
