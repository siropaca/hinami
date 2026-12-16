/**
 * The logo, from packages/design logo.ts (itself written from docs/design/logo): the wordmark
 * HONOME as a vector image the app tints with the gold of the paper, and the three layers of
 * the app icon (墨の地, 皿, 箸) for Icon Composer.
 */

import { join } from 'node:path'
import {
  type LogoRing,
  logoAppIcon,
  logoSymbol,
  logoWordmark,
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
 * Writes the three layers of the app icon. The gaps the logo cuts where the sticks cross the
 * plate are left out: on the icon, the depth between the layers parts them
 * (docs/design/logo/README.md "アプリのアイコン").
 * @param folder - The Assets folder of the .icon.
 */
export function writeIconLayers(folder: string): void {
  const s = logoAppIcon.size
  const color = logoAppIcon.color
  writeOut(
    join(folder, 'ground.svg'),
    iconSvg(`<rect width="${s}" height="${s}" fill="${logoAppIcon.ground}"/>`),
  )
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
}
