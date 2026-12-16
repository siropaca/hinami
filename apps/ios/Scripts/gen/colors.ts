/**
 * Colors: one color set per color token of packages/design (colors.ts), with the four palettes
 * (light and dark paper, each with and without Increase Contrast) as its appearances. Xcode
 * names them in Swift after the token (`Color.gold`, `Color.inkSecondary`).
 */

import { join } from 'node:path'
import { type ColorName, palettes } from '@honome/design'
import { writeOut } from './output.ts'
import { contentsJson, type JsonValue } from './xcode-json.ts'

/**
 * One color as Xcode writes an 8-bit sRGB color.
 * @param hex - The color as #RRGGBB.
 * @returns The `color` of a color set.
 */
function srgb(hex: string): JsonValue {
  const m = /^#([0-9A-F]{2})([0-9A-F]{2})([0-9A-F]{2})$/i.exec(hex)
  if (!m) throw new Error(`not a #RRGGBB color: ${hex}`)
  const [, red = '', green = '', blue = ''] = m
  return {
    'color-space': 'srgb',
    components: {
      alpha: '1.000',
      blue: `0x${blue.toUpperCase()}`,
      green: `0x${green.toUpperCase()}`,
      red: `0x${red.toUpperCase()}`,
    },
  }
}

/** The appearances of the four palettes, in the order Xcode lists them. */
export const paletteVariants = [
  { appearances: [], palette: palettes.light.standard },
  {
    appearances: [{ appearance: 'luminosity', value: 'dark' }],
    palette: palettes.dark.standard,
  },
  {
    appearances: [{ appearance: 'contrast', value: 'high' }],
    palette: palettes.light.highContrast,
  },
  {
    appearances: [
      { appearance: 'luminosity', value: 'dark' },
      { appearance: 'contrast', value: 'high' },
    ],
    palette: palettes.dark.highContrast,
  },
] as const

/**
 * Writes a color set for every color token into an asset catalog.
 * @param catalog - The asset catalog folder.
 * @returns The names of the colors.
 */
export function writeColors(catalog: string): ColorName[] {
  const folder = join(catalog, 'Colors')
  writeOut(join(folder, 'Contents.json'), contentsJson())
  const names = Object.keys(palettes.light.standard) as ColorName[]
  for (const name of names) {
    const colors = paletteVariants.map(({ appearances, palette }) => ({
      ...(appearances.length > 0 ? { appearances } : {}),
      color: srgb(palette[name]),
      idiom: 'universal',
    }))
    writeOut(
      join(folder, `${name}.colorset`, 'Contents.json'),
      contentsJson({ colors }),
    )
  }
  return names
}
