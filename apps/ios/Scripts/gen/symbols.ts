/**
 * Custom symbols: HONOME's own symbols (the four tabs in icons.ts and the marks of the top kinds
 * in groupMarks.ts), drawn in lines on the 24 grid, written as SF Symbols static templates. The
 * lines are outlined at the width of SF Symbols' own `circle` at each of the 9 weights and 3
 * scales (symbol-weights.json), so the OS picks the variant that matches the weight and size of
 * the text, as it does for SF Symbols.
 *
 * Outlining needs CoreGraphics, so symbols.swift does it on the Mac. Its output can shift a little
 * between versions of macOS, so the drift check does not write the symbols again: it compares a
 * hash of everything the symbols are made from (inputs.sha256) instead.
 */

import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  customSymbolPrefix,
  groupMarkSymbols,
  groupMarks,
  type IconElement,
  iconStroke,
  icons,
  noGroupMark,
  noGroupMarkSymbol,
} from '@honome/design'
import {
  iosRoot,
  num,
  round,
  swiftHeader,
  symbolsCatalog,
  writeOut,
} from './output.ts'
import {
  parsePath,
  pathData,
  type Segment,
  transformSegments,
} from './svg-path.ts'
import { contentsJson } from './xcode-json.ts'

/** The Swift script that outlines the lines. */
const swiftScript = join(iosRoot, 'Scripts/symbols.swift')

/** The measured widths of SF Symbols' `circle` (`task gen:ios:measure`). */
const weightsFile = join(iosRoot, 'Scripts/symbol-weights.json')

/** The hash of the inputs, beside the symbols. */
export const inputsHashFile = join(symbolsCatalog, 'inputs.sha256')

/** One custom symbol: its name, its drawing on the 24 grid, and the name of its Swift case. */
export interface CustomSymbolDef {
  readonly name: string
  readonly swiftCase: string
  readonly elements: readonly IconElement[]
  /** The top kind it marks (Kind.group), for groupMarks.ts; `null` for noGroupMark. */
  readonly group?: string | null
}

/**
 * Turns a symbol's name into the name of its Swift case.
 * @param name - The symbol's name (honome.tab.days).
 * @returns lowerCamelCase without the prefix (tabDays).
 */
function swiftCaseOf(name: string): string {
  return name
    .slice(customSymbolPrefix.length)
    .split('.')
    .map((part, i) =>
      i === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1),
    )
    .join('')
}

/**
 * Every custom symbol: the icons whose name starts with the prefix, then the marks of the top
 * kinds and noGroupMark.
 * @returns The symbols.
 */
export function customSymbols(): CustomSymbolDef[] {
  const fromIcons = Object.values(icons)
    .filter((icon) => icon.sf.startsWith(customSymbolPrefix))
    .map((icon) => ({
      name: icon.sf,
      swiftCase: swiftCaseOf(icon.sf),
      elements: icon.elements,
    }))
  const fromGroups = Object.entries(groupMarkSymbols).map(([group, name]) => {
    const elements = groupMarks[group]
    if (!elements) throw new Error(`no mark for ${group}`)
    return { name, swiftCase: swiftCaseOf(name), elements, group }
  })
  return [
    ...fromIcons,
    ...fromGroups,
    {
      name: noGroupMarkSymbol,
      swiftCase: swiftCaseOf(noGroupMarkSymbol),
      elements: noGroupMark,
      group: null,
    },
  ]
}

/** The weights of the template, left to right, with the x of their column. */
const weightColumns = [
  ['Ultralight', 559.711],
  ['Thin', 856.422],
  ['Light', 1153.13],
  ['Regular', 1449.84],
  ['Medium', 1746.56],
  ['Semibold', 2043.27],
  ['Bold', 2339.98],
  ['Heavy', 2636.69],
  ['Black', 2933.4],
] as const

/** The scales of the template, with the y of their baseline. */
const scaleRows = [
  ['S', 696, 'Small'],
  ['M', 1126, 'Medium'],
  ['L', 1556, 'Large'],
] as const

/** Scale letters. */
type ScaleName = (typeof scaleRows)[number][0]

/** Height of the cap line above the baseline in the template, typeset at 100 points (SF Pro). */
const capHeight = 70.459

/**
 * How the tab bar draws its symbols: the image views of the tab bar ask for 18 points at the
 * large scale (preferredSymbolConfiguration, read in the iOS 27.3 simulator). The symbols are
 * sized so that there one unit of the 24 grid is one point, and a tab's symbol stands as large
 * as in the spec mock, which draws the 24 grid at 24 points (docs/stages/0/tech.md). Elsewhere
 * they grow and shrink with the text as SF Symbols do.
 */
const tabBarSymbol = { pointSize: 18, scale: 'L' } as const satisfies {
  pointSize: number
  scale: ScaleName
}

/** The measured `circle`, per weight and scale, in template points. */
interface CircleWeights {
  readonly symbol: string
  readonly pointSize: number
  readonly weights: Readonly<
    Record<
      string,
      Readonly<
        Record<
          ScaleName,
          { readonly stroke: number; readonly outerDiameter: number }
        >
      >
    >
  >
}

/**
 * Reads the measured widths.
 * @returns The table.
 */
function readWeights(): CircleWeights {
  return JSON.parse(readFileSync(weightsFile, 'utf8')) as CircleWeights
}

/**
 * How large each scale draws, against the medium scale: the ratio of the diameters of the line
 * of `circle` at the regular weight.
 * @param weights - The table.
 * @returns The ratio per scale.
 */
function scaleRatios(weights: CircleWeights): Record<ScaleName, number> {
  const regular = weights.weights.Regular
  if (!regular) throw new Error('no Regular in symbol-weights.json')
  const middle = (s: ScaleName) => regular[s].outerDiameter - regular[s].stroke
  return { S: middle('S') / middle('M'), M: 1, L: middle('L') / middle('M') }
}

/** A shape handed to symbols.swift, in the coordinates of its variant. */
type Shape =
  | {
      readonly kind: 'path'
      readonly segments: readonly Segment[]
      readonly stroke: number | null
      readonly fill: boolean
    }
  | {
      readonly kind: 'circle'
      readonly cx: number
      readonly cy: number
      readonly r: number
      readonly stroke: number | null
      readonly fill: boolean
    }
  | {
      readonly kind: 'rect'
      readonly x: number
      readonly y: number
      readonly width: number
      readonly height: number
      readonly rx: number
      readonly stroke: number | null
      readonly fill: boolean
    }

/** One variant of one symbol to outline. */
interface Job {
  readonly key: string
  readonly shapes: readonly Shape[]
}

/** Where a variant sits in the template. */
interface Placement {
  readonly weight: string
  readonly scale: ScaleName
  /** The x of the left margin, where the variant's own coordinates start. */
  readonly left: number
  readonly right: number
  readonly baseline: number
  /** Template points per grid unit. */
  readonly unit: number
  /** The width of a line of 1.5 on the grid (iconStroke). */
  readonly stroke: number
}

/**
 * Where every variant sits: the 24 grid centred in its column, its middle on the middle of the
 * cap height (as SF Symbols centre on text), and the margins at the sides of the grid, so the
 * centring of the drawings on the grid is kept.
 * @param weights - The table.
 * @returns The placements, weight by weight within each scale.
 */
function placements(weights: CircleWeights): Placement[] {
  const ratios = scaleRatios(weights)
  // Template points per grid unit at the medium scale (the template is typeset at 100 points).
  const mediumUnit = 100 / (tabBarSymbol.pointSize * ratios[tabBarSymbol.scale])
  return scaleRows.flatMap(([scale, baseline]) =>
    weightColumns.map(([weight, column]) => {
      const unit = round(mediumUnit * ratios[scale])
      const measured = weights.weights[weight]?.[scale]
      if (!measured)
        throw new Error(`no ${weight}-${scale} in symbol-weights.json`)
      return {
        weight,
        scale,
        left: round(column - 12 * unit),
        right: round(column + 12 * unit),
        baseline,
        unit,
        stroke: round(measured.stroke),
      }
    }),
  )
}

/**
 * Moves an element of the grid into the coordinates of a variant.
 * @param el - The element.
 * @param at - The variant.
 * @returns The shape, with its line width.
 */
function shapeOf(el: IconElement, at: Placement): Shape {
  const u = at.unit
  const dy = -capHeight / 2 - 12 * u
  const stroke = el.fill
    ? null
    : round(at.stroke * ((el.w ?? iconStroke) / iconStroke))
  const fill = el.fill === true
  if (el.el === 'circle') {
    return {
      kind: 'circle',
      cx: round(el.cx * u),
      cy: round(el.cy * u + dy),
      r: round(el.r * u),
      stroke,
      fill,
    }
  }
  if (el.el === 'rect') {
    return {
      kind: 'rect',
      x: round(el.x * u),
      y: round(el.y * u + dy),
      width: round(el.width * u),
      height: round(el.height * u),
      rx: round((el.rx ?? 0) * u),
      stroke,
      fill,
    }
  }
  const segments = transformSegments(parsePath(el.d), u, 0, dy).map((s) => ({
    op: s.op,
    p: s.p.map(round),
  }))
  return { kind: 'path', segments, stroke, fill }
}

/**
 * The jobs for symbols.swift: every variant of every symbol.
 * @param symbols - The symbols.
 * @param weights - The table.
 * @returns The jobs.
 */
function jobsOf(
  symbols: readonly CustomSymbolDef[],
  weights: CircleWeights,
): Job[] {
  const at = placements(weights)
  return symbols.flatMap((symbol) =>
    at.map((p) => ({
      key: `${symbol.name}/${p.weight}-${p.scale}`,
      shapes: symbol.elements.map((el) => shapeOf(el, p)),
    })),
  )
}

/** The Node modules the symbols are written with, for the hash. */
const nodeTools = [
  'symbols.ts',
  'svg-path.ts',
  'xcode-json.ts',
  'output.ts',
].map((f) => join(import.meta.dirname, f))

/**
 * The hash of everything the symbols are made from: the jobs (the lines, the widths and the
 * placements), the measured table, and the tools.
 * @param jobs - The jobs.
 * @returns The hash, in hex.
 */
function inputsHash(jobs: readonly Job[]): string {
  const hash = createHash('sha256')
  hash.update(JSON.stringify(jobs))
  for (const file of [weightsFile, swiftScript, ...nodeTools]) {
    hash.update(`\0${file.slice(iosRoot.length)}\0`)
    hash.update(readFileSync(file))
  }
  return hash.digest('hex')
}

/** The style of the template's grey notes. */
const noteStyle = 'stroke:none;fill:black;font-family:sans-serif;font-size:13;'

/**
 * The template's notes and guides, the same in every symbol.
 * @param name - The symbol's name.
 * @param at - The placements.
 * @returns The lines of the Notes and Guides groups.
 */
function notesAndGuides(name: string, at: readonly Placement[]): string[] {
  const text = (x: number, y: number, body: string, extra = '', id = '') =>
    `<text${id ? ` id="${id}"` : ''} style="${noteStyle}${extra}" transform="matrix(1 0 0 1 ${num(x)} ${num(y)})">${body}</text>`
  const rule = (y: number) =>
    `<line style="fill:none;stroke:black;opacity:1;stroke-width:0.5;" x1="263" x2="3036" y1="${y}" y2="${y}"/>`
  const guide = (id: string, y: number) =>
    `<line id="${id}" style="fill:none;stroke:#27AAE1;opacity:1;stroke-width:0.5;" x1="263" x2="3036" y1="${num(y)}" y2="${num(y)}"/>`
  const margin = (id: string, x: number, baseline: number) =>
    `<line id="${id}" style="fill:none;stroke:#00AEEF;stroke-width:0.5;opacity:1.0;" x1="${num(x)}" x2="${num(x)}" y1="${num(baseline - 95.2)}" y2="${num(baseline + 24.1)}"/>`
  return [
    '<g id="Notes">',
    '<rect height="2200" id="artboard" style="fill:white;opacity:1" width="3300" x="0" y="0"/>',
    rule(292),
    text(263, 322, 'Weight/Scale Variations', 'font-weight:bold;'),
    ...weightColumns.map(([w, x]) => text(x, 322, w, 'text-anchor:middle;')),
    rule(1903),
    ...scaleRows.map(([, y, label]) =>
      text(263, y + 30, label, 'font-weight:bold;'),
    ),
    text(3036, 1933, 'Template v.3.0', 'text-anchor:end;', 'template-version'),
    text(3036, 1951, 'Requires Xcode 13 or greater', 'text-anchor:end;'),
    text(3036, 1969, `Generated from ${name}`, 'text-anchor:end;'),
    text(3036, 1987, 'Typeset at 100 points', 'text-anchor:end;'),
    '</g>',
    '<g id="Guides">',
    ...scaleRows.flatMap(([s, y]) => [
      guide(`Baseline-${s}`, y),
      guide(`Capline-${s}`, y - capHeight),
    ]),
    ...at.flatMap((p) => [
      margin(`left-margin-${p.weight}-${p.scale}`, p.left, p.baseline),
      margin(`right-margin-${p.weight}-${p.scale}`, p.right, p.baseline),
    ]),
    '</g>',
  ]
}

/**
 * Writes one symbol's template.
 * @param symbol - The symbol.
 * @param at - The placements.
 * @param outlines - The outline of each variant, by job key.
 * @param catalog - The catalog to write it into.
 */
function writeSymbol(
  symbol: CustomSymbolDef,
  at: readonly Placement[],
  outlines: ReadonlyMap<string, readonly Segment[]>,
  catalog: string,
): void {
  const variants = at.map((p) => {
    const segments = outlines.get(`${symbol.name}/${p.weight}-${p.scale}`)
    if (!segments)
      throw new Error(`no outline of ${symbol.name} ${p.weight}-${p.scale}`)
    return [
      `<g id="${p.weight}-${p.scale}" transform="matrix(1 0 0 1 ${num(p.left)} ${num(p.baseline)})">`,
      `<path d="${pathData(segments, num)}"/>`,
      '</g>',
    ]
  })
  const svg = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">',
    '<svg version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="3300" height="2200">',
    `<!--glyph: "${symbol.name}", generated by apps/ios/Scripts/gen-ios.ts from packages/design-->`,
    ...notesAndGuides(symbol.name, at),
    '<g id="Symbols">',
    ...variants.flat(),
    '</g>',
    '</svg>',
    '',
  ].join('\n')
  const folder = join(catalog, `${symbol.name}.symbolset`)
  writeOut(join(folder, `${symbol.name}.svg`), svg)
  writeOut(
    join(folder, 'Contents.json'),
    contentsJson({
      symbols: [{ filename: `${symbol.name}.svg`, idiom: 'universal' }],
    }),
  )
}

/**
 * Outlines the jobs with symbols.swift.
 * @param jobs - The jobs.
 * @returns The outline of each job, by key.
 */
function outline(jobs: readonly Job[]): Map<string, readonly Segment[]> {
  const out = execFileSync('xcrun', ['swift', swiftScript, 'outline'], {
    input: JSON.stringify({ jobs }),
    maxBuffer: 1 << 28,
  })
  const response = JSON.parse(out.toString('utf8')) as {
    outlines: Array<{ key: string; segments: Segment[] }>
  }
  return new Map(response.outlines.map((o) => [o.key, o.segments]))
}

/**
 * Writes every custom symbol into a symbols catalog, with the hash of its inputs.
 * @param symbols - The symbols.
 * @param catalog - The catalog: the app's, or one a run writes before it puts it in place.
 */
export function writeSymbols(
  symbols: readonly CustomSymbolDef[],
  catalog: string = symbolsCatalog,
): void {
  const weights = readWeights()
  const jobs = jobsOf(symbols, weights)
  const outlines = outline(jobs)
  const at = placements(weights)
  writeOut(join(catalog, 'Contents.json'), contentsJson())
  for (const symbol of symbols) writeSymbol(symbol, at, outlines, catalog)
  writeOut(join(catalog, 'inputs.sha256'), `${inputsHash(jobs)}\n`)
}

/**
 * Checks that the symbols were written from the inputs as they are now.
 * @param symbols - The symbols.
 * @returns A message when they were not, or undefined.
 */
export function checkSymbols(
  symbols: readonly CustomSymbolDef[],
): string | undefined {
  const want = inputsHash(jobsOf(symbols, readWeights()))
  let have = ''
  try {
    have = readFileSync(inputsHashFile, 'utf8').trim()
  } catch {
    return `${inputsHashFile} is missing`
  }
  return have === want
    ? undefined
    : 'the custom symbols were written from other inputs: write them again with `task gen:ios` on a Mac'
}

/**
 * Measures SF Symbols' `circle` with symbols.swift and writes symbol-weights.json.
 */
export function measureWeights(): void {
  const out = execFileSync('xcrun', ['swift', swiftScript, 'measure'])
  const measured = JSON.parse(out.toString('utf8')) as {
    symbol: string
    pointSize: number
    circles: Array<{
      weight: string
      scale: ScaleName
      stroke: number
      outerDiameter: number
    }>
  }
  const weights: Record<
    string,
    Record<string, { stroke: number; outerDiameter: number }>
  > = {}
  for (const c of measured.circles) {
    const row = weights[c.weight] ?? {}
    row[c.scale] = {
      stroke: round(c.stroke),
      outerDiameter: round(c.outerDiameter),
    }
    weights[c.weight] = row
  }
  const table = {
    symbol: measured.symbol,
    pointSize: measured.pointSize,
    weights,
  }
  writeOut(weightsFile, `${JSON.stringify(table, null, 2)}\n`)
}

/**
 * The Swift list of the custom symbols' names.
 * @param symbols - The symbols.
 * @returns The text of Symbols.swift.
 */
export function symbolsSwift(symbols: readonly CustomSymbolDef[]): string {
  const cases = symbols.map(
    (s) => `  case ${s.swiftCase} = ${JSON.stringify(s.name)}`,
  )
  const groups = symbols
    .filter((s) => typeof s.group === 'string')
    .map((s) => `    ${JSON.stringify(s.group)}: .${s.swiftCase},`)
  const none = symbols.find((s) => s.group === null)
  return [
    swiftHeader,
    'import SwiftUI',
    '',
    "/// HONOME's custom symbols (Symbols.xcassets), written from the drawings of packages/design",
    '/// (icons.ts, groupMarks.ts). Call a symbol by its case, never by its name written by hand.',
    'enum CustomSymbol: String, CaseIterable, Sendable {',
    ...cases,
    '',
    "  /// The mark of each top kind, by the top kind's name (Kind.group; groupMarks.ts).",
    '  static let groupMarks: [String: CustomSymbol] = [',
    ...groups,
    '  ]',
    '',
    '  /// The mark of an item without a kind yet: a dish under its lid (noGroupMark).',
    `  static let noGroupMark: CustomSymbol = .${none?.swiftCase ?? ''}`,
    '}',
    '',
    'extension Image {',
    "  /// One of HONOME's custom symbols.",
    '  init(_ symbol: CustomSymbol) {',
    '    self.init(symbol.rawValue)',
    '  }',
    '}',
    '',
  ].join('\n')
}
