import assert from 'node:assert/strict'
import { test } from 'node:test'
import { type LogoSymbol, logoSymbol, logoSymbolSimple } from './logo.ts'
import { logoPlatePieces, logoStickCorners } from './logoPlate.ts'

/** A point in the symbol's box. */
interface Pt {
  readonly x: number
  readonly y: number
}

/**
 * How far a point is from a stick, as the mask's hole is drawn: the stick's quadrilateral (its
 * tip's arc lies outside the plate), stroked with round joins.
 * @param p - The point.
 * @param corners - The stick's corners.
 * @returns 0 inside the stick, else the distance to its outline.
 */
function distanceToStick(p: Pt, corners: readonly Pt[]): number {
  let inside = true
  let nearest = Number.POSITIVE_INFINITY
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i] as Pt
    const b = corners[(i + 1) % corners.length] as Pt
    const ab = { x: b.x - a.x, y: b.y - a.y }
    const ap = { x: p.x - a.x, y: p.y - a.y }
    const t = Math.max(
      0,
      Math.min(1, (ap.x * ab.x + ap.y * ab.y) / (ab.x * ab.x + ab.y * ab.y)),
    )
    nearest = Math.min(
      nearest,
      Math.hypot(p.x - (a.x + t * ab.x), p.y - (a.y + t * ab.y)),
    )
    if (ab.x * ap.y - ab.y * ap.x < 0) inside = false
  }
  return inside ? 0 : nearest
}

/**
 * Whether the mask of the logo's SVGs cuts a point out of the plate.
 * @param p - The point.
 * @param symbol - The symbol.
 * @returns True when the point is in a hole of the mask.
 */
function inHole(p: Pt, symbol: LogoSymbol): boolean {
  return symbol.sticks.some(
    (d) =>
      distanceToStick(p, orderCorners(logoStickCorners(d))) < symbol.gap / 2,
  )
}

/**
 * The corners turned to the order the inside test of distanceToStick takes (counterclockwise on
 * the screen).
 * @param corners - The corners.
 * @returns The corners, in that order.
 */
function orderCorners(corners: readonly Pt[]): Pt[] {
  let area = 0
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i] as Pt
    const b = corners[(i + 1) % corners.length] as Pt
    area += a.x * b.y - b.x * a.y
  }
  return area > 0 ? [...corners] : [...corners].reverse()
}

/** One arc of a piece: where it starts and ends, and which way it turns. */
interface Arc {
  readonly radius: number
  readonly from: number
  readonly to: number
  readonly positive: boolean
}

/**
 * Reads the two arcs of a piece (M, A, L, A, Z).
 * @param d - The piece's path data.
 * @param centre - The ring's centre.
 * @returns The outer arc and the inner arc, as angles.
 */
function arcsOf(d: string, centre: Pt): Arc[] {
  const n = (s: string | undefined) => Number(s)
  const m = d.match(
    /^M(\S+) (\S+)A(\S+) \S+ 0 [01] ([01]) (\S+) (\S+)L(\S+) (\S+)A(\S+) \S+ 0 [01] ([01]) (\S+) (\S+)Z$/,
  )
  if (!m) throw new Error(`not a piece: ${d}`)
  const angle = (x: string | undefined, y: string | undefined) =>
    Math.atan2(n(y) - centre.y, n(x) - centre.x)
  return [
    {
      radius: n(m[3]),
      from: angle(m[1], m[2]),
      to: angle(m[5], m[6]),
      positive: m[4] === '1',
    },
    {
      radius: n(m[9]),
      from: angle(m[7], m[8]),
      to: angle(m[11], m[12]),
      positive: m[10] === '1',
    },
  ]
}

/**
 * Whether an angle is on an arc.
 * @param a - The angle.
 * @param arc - The arc.
 * @returns True when the arc passes the angle.
 */
function onArc(a: number, arc: Arc): boolean {
  const turn = (v: number) =>
    (((v % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) as number
  return arc.positive
    ? turn(a - arc.from) <= turn(arc.to - arc.from)
    : turn(arc.from - a) <= turn(arc.from - arc.to)
}

for (const [name, symbol] of [
  ['the full symbol', logoSymbol],
  ['the simple symbol', logoSymbolSimple],
] as const) {
  test(`${name}: each ring falls into two pieces`, () => {
    assert.equal(logoPlatePieces(symbol).length, symbol.rings.length * 2)
  })

  test(`${name}: the pieces cover the rings where the mask leaves them, and only there`, () => {
    const pieces = logoPlatePieces(symbol)
    for (const [i, ring] of symbol.rings.entries()) {
      const centre = { x: ring.cx, y: ring.cy }
      const arcs = pieces.slice(i * 2, i * 2 + 2).map((d) => arcsOf(d, centre))
      // Just inside the ring's outer and inner edges, so that the points are on the ring.
      for (const [side, radius] of [
        [0, ring.r + ring.width / 2 - 0.01],
        [1, ring.r - ring.width / 2 + 0.01],
      ] as const) {
        for (let step = 0; step < 3600; step++) {
          const a = (step / 3600) * 2 * Math.PI - Math.PI
          const p = {
            x: centre.x + radius * Math.cos(a),
            y: centre.y + radius * Math.sin(a),
          }
          const covered = arcs.some((arc) => onArc(a, arc[side] as Arc))
          // Leave out the points right at the cut, where rounding decides.
          const nearCut = symbol.sticks.some((d) => {
            const gap =
              distanceToStick(p, orderCorners(logoStickCorners(d))) -
              symbol.gap / 2
            return Math.abs(gap) < 0.02
          })
          if (nearCut) continue
          assert.equal(covered, !inHole(p, symbol), `ring ${i} at ${a}`)
        }
      }
    }
  })
}
