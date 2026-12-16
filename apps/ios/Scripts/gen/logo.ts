/**
 * The logo, from packages/design logo.ts (itself written from docs/design/logo): the wordmark
 * HONOME as a vector image the app tints with the gold of the paper, and the three layers of
 * the app icon (墨の地, 皿, 箸) for Icon Composer.
 */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  type LogoRing,
  logoAppIcon,
  logoSymbol,
  logoWordmark,
  palettes,
} from '@honome/design'
import { num, writeOut } from './output.ts'
import { parsePath, pathData, transformSegments } from './svg-path.ts'
import { contentsJson } from './xcode-json.ts'

/** The asset name of the wordmark. Xcode names it `.logoWordmark` in Swift. */
export const wordmarkAsset = 'logoWordmark'

/**
 * Writes the wordmark as a template vector image: the app sizes it and tints it with the gold of
 * the paper (Color.gold), so one image serves the light and dark papers and high contrast.
 * @param catalog - The asset catalog folder.
 */
export function writeWordmark(catalog: string): void {
  const [, , width = '0', height = '0'] = logoWordmark.viewBox.split(' ')
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${logoWordmark.viewBox}">`,
    `<path transform="translate(${logoWordmark.translateX} ${logoWordmark.translateY}) scale(${logoWordmark.scale})" d="${logoWordmark.d}"/>`,
    '</svg>',
    '',
  ].join('\n')
  const folder = join(catalog, `${wordmarkAsset}.imageset`)
  writeOut(join(folder, `${wordmarkAsset}.svg`), svg)
  writeOut(
    join(folder, 'Contents.json'),
    contentsJson({
      images: [{ filename: `${wordmarkAsset}.svg`, idiom: 'universal' }],
      properties: {
        'preserves-vector-representation': true,
        'template-rendering-intent': 'template',
      },
    }),
  )
}

/**
 * A square SVG the size of the app icon.
 * @param body - What is drawn in it.
 * @returns The SVG text.
 */
function iconSvg(body: string): string {
  const s = logoAppIcon.size
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">\n${body}\n</svg>\n`
}

/** Moves a point of the symbol's 100 x 100 box onto the app icon. */
const onIcon = {
  scale: logoAppIcon.scale,
  x: (v: number) => logoAppIcon.translateX + v * logoAppIcon.scale,
  y: (v: number) => logoAppIcon.translateY + v * logoAppIcon.scale,
}

/**
 * A ring of the plate as a filled shape: the outer circle and the inner one drawn the other way,
 * so it fills with either fill rule. Icon Composer takes outlines better than strokes.
 * @param ring - The ring.
 * @returns Path data on the app icon.
 */
function ringPath(ring: LogoRing): string {
  const cx = onIcon.x(ring.cx)
  const cy = onIcon.y(ring.cy)
  const outer = (ring.r + ring.width / 2) * onIcon.scale
  const inner = (ring.r - ring.width / 2) * onIcon.scale
  const circle = (r: number, sweep: 0 | 1) =>
    `M${num(cx - r)} ${num(cy)}A${num(r)} ${num(r)} 0 1 ${sweep} ${num(cx + r)} ${num(cy)}A${num(r)} ${num(r)} 0 1 ${sweep} ${num(cx - r)} ${num(cy)}Z`
  return `${circle(outer, 1)}${circle(inner, 0)}`
}

/**
 * The band across the development build's icon, so that it is told apart from the app of every
 * day on the home screen (docs/stages/0/tech.md "構成 × 行き先"): a strip of 朱 below the plate.
 */
const developmentBand = {
  y: 816,
  height: 112,
  color: palettes.light.standard.shu,
}

/**
 * Writes the layers of an app icon: 皿 and 箸, and the band on the development build's. The
 * gaps the logo cuts where the sticks cross the plate are left out: on the icon, the depth
 * between the layers parts them (docs/design/logo/README.md "アプリのアイコン"). 墨の地 is not a
 * layer but the icon's fill in icon.json, which the system adapts for the dark, tinted and clear
 * looks; iconFillProblem keeps it the same as logo.ts.
 * @param folder - The Assets folder of the .icon.
 * @param options - Whether to add the development band.
 */
export function writeIconLayers(
  folder: string,
  options: { readonly band: boolean },
): void {
  const s = logoAppIcon.size
  const color = logoAppIcon.color
  writeOut(
    join(folder, 'plate.svg'),
    iconSvg(
      logoSymbol.rings
        .map((ring) => `<path d="${ringPath(ring)}" fill="${color}"/>`)
        .join('\n'),
    ),
  )
  writeOut(
    join(folder, 'chopsticks.svg'),
    iconSvg(
      logoSymbol.sticks
        .map((d) => {
          const segments = transformSegments(
            parsePath(d),
            onIcon.scale,
            logoAppIcon.translateX,
            logoAppIcon.translateY,
          )
          return `<path d="${pathData(segments, num)}" fill="${color}"/>`
        })
        .join('\n'),
    ),
  )
  if (options.band) {
    const { y, height, color: band } = developmentBand
    writeOut(
      join(folder, 'band.svg'),
      iconSvg(
        `<rect x="0" y="${y}" width="${s}" height="${height}" fill="${band}"/>`,
      ),
    )
  }
}

/**
 * Icon Composer's form of a color: `srgb:` and the channels from 0 to 1 with 5 decimals.
 * @param hex - A color as #RRGGBB.
 * @returns The color as Icon Composer writes it.
 */
function iconComposerColor(hex: string): string {
  const channel = (i: number) =>
    (Number.parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255).toFixed(5)
  return `srgb:${channel(0)},${channel(1)},${channel(2)},1.00000`
}

/**
 * Checks that the fill of a hand-made icon.json is 墨の地 of logo.ts, so that a change of the
 * ground color is not missed in the icon Icon Composer keeps.
 * @param icon - The `.icon` folder.
 * @returns What is wrong, or undefined.
 */
export function iconFillProblem(icon: string): string | undefined {
  const path = join(icon, 'icon.json')
  let data: unknown
  try {
    data = JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return `${path} is missing: make it in Icon Composer (apps/ios/README.md)`
  }
  const fill = (data as { fill?: { solid?: unknown } }).fill?.solid
  const expected = iconComposerColor(logoAppIcon.ground)
  return fill === expected
    ? undefined
    : `${path}: the fill is ${JSON.stringify(fill)}, but 墨の地 of logo.ts is ${expected}`
}
