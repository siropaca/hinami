/**
 * Reads the logo SVGs in docs/design/logo and writes src/logo.ts, so the app draws the
 * same shapes. Run after rebuilding the logo: `pnpm --filter @honome/design build:logo`.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const logoDir = resolve(here, '../../../docs/design/logo')
const out = resolve(here, '../src/logo.ts')

/**
 * Reads one SVG file from the logo folder.
 * @param name - File name.
 * @returns SVG source.
 */
function read(name: string): string {
  return readFileSync(resolve(logoDir, name), 'utf8')
}

/**
 * Extracts the plate rings and the chopstick paths of a symbol SVG.
 * @param svg - SVG source of a symbol.
 * @returns Rings, sticks, the gap width cut where sticks cross the plate, and the stick outline.
 */
function parseSymbol(svg: string) {
  const mask = svg.match(/<mask[\s\S]*?<\/mask>/)?.[0] ?? ''
  const gap = Number(mask.match(/stroke-width="([\d.]+)"/)?.[1] ?? 0)
  const rings = [
    ...svg.matchAll(
      /<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="none" stroke="[^"]+" stroke-width="([\d.]+)"/g,
    ),
  ].map((m) => ({
    cx: Number(m[1]),
    cy: Number(m[2]),
    r: Number(m[3]),
    width: Number(m[4]),
  }))
  const afterMask = svg.slice(svg.indexOf('</g>'))
  const sticks = [
    ...afterMask.matchAll(
      /<path d="([^"]+)" fill="[^"]+"(?: stroke="[^"]+" stroke-width="([\d.]+)")?/g,
    ),
  ].map((m) => m[1])
  const stickStroke = Number(
    afterMask.match(
      /<path d="[^"]+" fill="[^"]+" stroke="[^"]+" stroke-width="([\d.]+)"/,
    )?.[1] ?? 0,
  )
  return { rings, sticks, gap, stickStroke }
}

/**
 * Extracts the outlined letters of the wordmark.
 * @param svg - SVG source of the wordmark.
 * @returns View box and the transformed path.
 */
function parseWordmark(svg: string) {
  const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1] ?? ''
  const m = svg.match(/<path transform="([^"]+)" d="([^"]+)"/)
  if (!m) throw new Error('wordmark path not found')
  const t = m[1].match(/translate\(([-\d.]+) ([-\d.]+)\) scale\(([\d.]+)\)/)
  if (!t) throw new Error('wordmark transform not understood')
  return {
    viewBox,
    translateX: Number(t[1]),
    translateY: Number(t[2]),
    scale: Number(t[3]),
    d: m[2],
  }
}

/**
 * Extracts where the symbol sits on the app icon, and its colors.
 * @param svg - SVG source of the app icon.
 * @returns The icon's size, its ground, and the move, scale and color of the symbol on it.
 */
function parseAppIcon(svg: string) {
  const ground = svg.match(
    /<rect width="([\d.]+)" height="[\d.]+" fill="(#[0-9A-Fa-f]{6})"/,
  )
  const t = svg.match(
    /<g transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)">/,
  )
  const color = svg.match(/<circle [^>]*stroke="(#[0-9A-Fa-f]{6})"/)?.[1]
  if (!ground || !t || !color) throw new Error('app icon not understood')
  return {
    size: Number(ground[1]),
    ground: ground[2],
    translateX: Number(t[1]),
    translateY: Number(t[2]),
    scale: Number(t[3]),
    color,
  }
}

const symbol = parseSymbol(read('symbol-gold.svg'))
const simple = parseSymbol(read('symbol-simple-gold.svg'))
const wordmark = parseWordmark(read('wordmark-gold.svg'))
const appIcon = parseAppIcon(read('app-icon.svg'))

const body = `/**
 * Logo shapes, generated from docs/design/logo by scripts/build-logo.ts. Do not edit by hand.
 * The symbol "皿と箸" is drawn in a 100 x 100 box: plate rings, two chopsticks, and a gap of
 * \`gap\` cut into the rings where the sticks cross them.
 */

/** One ring of the plate. */
export interface LogoRing {
  readonly cx: number
  readonly cy: number
  readonly r: number
  readonly width: number
}

/** A symbol variant. */
export interface LogoSymbol {
  readonly rings: readonly LogoRing[]
  readonly sticks: readonly string[]
  readonly gap: number
  /** Extra outline stroke on the sticks (the simple variant thickens them). */
  readonly stickStroke: number
}

/** The full symbol, for 32px and up. */
export const logoSymbol: LogoSymbol = ${JSON.stringify(symbol, null, 2)}

/** The simple symbol, for 16 to 32px. */
export const logoSymbolSimple: LogoSymbol = ${JSON.stringify(simple, null, 2)}

/** The wordmark HONOME, outlined from Cormorant Garamond Medium. */
export const logoWordmark = ${JSON.stringify(wordmark, null, 2)} as const

/**
 * The app icon (app-icon.svg): a square of \`size\` filled with \`ground\`, and the full symbol in
 * \`color\`, its 100 x 100 box moved by \`translateX\`, \`translateY\` and scaled by \`scale\`, so
 * the plate's centre is the icon's centre.
 */
export const logoAppIcon = ${JSON.stringify(appIcon, null, 2)} as const
`

writeFileSync(out, body)
console.log(`wrote ${out}`)
