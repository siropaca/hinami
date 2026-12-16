/**
 * The plate of the symbol 皿と箸 (logo.ts) as shapes to fill, for drawing the logo without an SVG
 * mask. The logo's SVGs cut a gap into the plate's rings where the sticks cross them with a mask:
 * the sticks, stroked `gap` wide with round joins. Some renderers draw a mask at a coarse
 * resolution (the iOS asset catalog does), which blurs the cut. Where the sticks cross a ring, that
 * mask is the band between the sticks' outer long edges, each moved out by half the gap (the
 * holes of the two sticks overlap, the sticks being closer than the gap). So each ring falls into
 * two pieces, one on each side of the band, each bounded by two arcs and by two cuts along the
 * band's edge: the same shapes as the mask leaves, as outlines.
 */

import type { LogoRing, LogoSymbol } from './logo.ts'

/** A point or a vector in the symbol's 100 x 100 box. */
interface Vec {
  readonly x: number
  readonly y: number
}

/** A straight edge of the band: a point on it, its direction, and its normal toward the band. */
interface Edge {
  readonly at: Vec
  readonly along: Vec
  readonly inward: Vec
}

const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y })
const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y })
const times = (a: Vec, k: number): Vec => ({ x: a.x * k, y: a.y * k })
const dot = (a: Vec, b: Vec): number => a.x * b.x + a.y * b.y

/**
 * A vector of length 1 in the same direction.
 * @param v - The vector.
 * @returns The unit vector.
 */
function unit(v: Vec): Vec {
  const length = Math.hypot(v.x, v.y)
  return { x: v.x / length, y: v.y / length }
}

/**
 * Writes a number of a path to 3 decimals, without trailing zeros.
 * @param v - The number.
 * @returns Its text.
 */
function num(v: number): string {
  const rounded = Math.round(v * 1000) / 1000
  return String(Object.is(rounded, -0) ? 0 : rounded)
}

/**
 * The corners of a stick: its path is a quadrilateral (M, then three L) closed by the arc of its
 * tip, P0 → P1 and P2 → P3 being its long edges.
 * @param d - The stick's path data.
 * @returns The four corners.
 */
export function logoStickCorners(d: string): Vec[] {
  const corners = [...d.matchAll(/[ML]\s*(-?[\d.]+)[\s,]+(-?[\d.]+)/g)].map(
    (m) => ({ x: Number(m[1]), y: Number(m[2]) }),
  )
  if (corners.length !== 4) throw new Error(`a stick is not four corners: ${d}`)
  return corners
}

/**
 * The two edges of the band the mask cuts out of the rings.
 * @param symbol - The symbol.
 * @param centre - The plate's centre.
 * @returns The edges on either side of the band, each with its normal toward the band.
 */
function bandEdges(symbol: LogoSymbol, centre: Vec): readonly [Edge, Edge] {
  // Every long edge of every stick, moved out from its stick by half the gap.
  const sticks = symbol.sticks.map((d) => {
    const [p0, p1, p2, p3] = logoStickCorners(d) as [Vec, Vec, Vec, Vec]
    const middle = times(add(add(p0, p1), add(p2, p3)), 0.25)
    return [
      [p0, p1],
      [p2, p3],
    ].map(([a, b]) => {
      const along = unit(sub(b as Vec, a as Vec))
      let out = { x: -along.y, y: along.x }
      if (dot(out, sub(a as Vec, middle)) < 0) out = times(out, -1)
      return { at: add(a as Vec, times(out, symbol.gap / 2)), along }
    })
  })
  // Measure each edge as a distance from the plate's centre, across the sticks.
  const [first] = sticks
  if (!first?.[0]) throw new Error('the symbol has no sticks')
  const across = { x: -first[0].along.y, y: first[0].along.x }
  const measured = sticks.map((edges) =>
    edges
      .map((e) => {
        let normal = { x: -e.along.y, y: e.along.x }
        if (dot(normal, across) < 0) normal = times(normal, -1)
        return { ...e, normal, distance: dot(normal, sub(e.at, centre)) }
      })
      .sort((a, b) => a.distance - b.distance),
  )
  // The holes must overlap, or the band would leave a strip of the ring between the sticks.
  const spans = measured
    .map((edges) => ({ low: edges[0], high: edges[1] }))
    .sort((a, b) => (a.low?.distance ?? 0) - (b.low?.distance ?? 0))
  for (let i = 1; i < spans.length; i++) {
    if ((spans[i]?.low?.distance ?? 0) > (spans[i - 1]?.high?.distance ?? 0))
      throw new Error('the holes of the sticks do not meet')
  }
  const edges = measured.flat().sort((a, b) => a.distance - b.distance)
  const low = edges[0]
  const high = edges[edges.length - 1]
  if (!low || !high) throw new Error('the symbol has no sticks')
  return [
    { at: low.at, along: low.along, inward: low.normal },
    { at: high.at, along: high.along, inward: times(high.normal, -1) },
  ]
}

/**
 * Where an edge crosses a circle, in the order of the edge's direction.
 * @param edge - The edge.
 * @param centre - The circle's centre.
 * @param radius - The circle's radius.
 * @returns The two points.
 */
function crossings(
  edge: Edge,
  centre: Vec,
  radius: number,
): readonly [Vec, Vec] {
  const from = sub(edge.at, centre)
  const half = dot(edge.along, from)
  const rest = dot(from, from) - radius * radius
  const root = half * half - rest
  if (root <= 0) throw new Error('an edge of the band misses a ring')
  const s = Math.sqrt(root)
  return [
    add(edge.at, times(edge.along, -half - s)),
    add(edge.at, times(edge.along, -half + s)),
  ]
}

/**
 * The arc of a circle between two points, on the side of an edge away from the band, as the flags
 * of an SVG arc.
 * @param from - Where the arc starts.
 * @param to - Where it ends.
 * @param centre - The circle's centre.
 * @param radius - The circle's radius.
 * @param edge - The edge of the band.
 * @returns The SVG arc command to `to`.
 */
function arcAway(
  from: Vec,
  to: Vec,
  centre: Vec,
  radius: number,
  edge: Edge,
): string {
  const a = Math.atan2(from.y - centre.y, from.x - centre.x)
  const b = Math.atan2(to.y - centre.y, to.x - centre.x)
  const turn = (((b - a) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
  const middle = a + turn / 2
  const probe = {
    x: centre.x + radius * Math.cos(middle),
    y: centre.y + radius * Math.sin(middle),
  }
  // The positive turn (sweep 1, clockwise on the screen) when its middle is away from the band.
  const positive = dot(edge.inward, sub(probe, edge.at)) < 0
  const span = positive ? turn : 2 * Math.PI - turn
  return `A${num(radius)} ${num(radius)} 0 ${span > Math.PI ? 1 : 0} ${positive ? 1 : 0} ${num(to.x)} ${num(to.y)}`
}

/**
 * The piece of a ring on the far side of one edge of the band.
 * @param ring - The ring.
 * @param edge - The edge.
 * @returns The piece's outline as path data.
 */
function piece(ring: LogoRing, edge: Edge): string {
  const centre = { x: ring.cx, y: ring.cy }
  const outer = ring.r + ring.width / 2
  const inner = ring.r - ring.width / 2
  const [o1, o2] = crossings(edge, centre, outer)
  const [i1, i2] = crossings(edge, centre, inner)
  return [
    `M${num(o1.x)} ${num(o1.y)}`,
    arcAway(o1, o2, centre, outer, edge),
    `L${num(i2.x)} ${num(i2.y)}`,
    arcAway(i2, i1, centre, inner, edge),
    'Z',
  ].join('')
}

/**
 * The plate's rings with the gap cut where the sticks cross them, as shapes to fill: two pieces
 * per ring, in the order of the rings, in the symbol's 100 x 100 box. Draw them filled, and the
 * sticks over them, for the same drawing as the logo's SVGs.
 * @param symbol - The symbol (logoSymbol or logoSymbolSimple).
 * @returns Path data, one per piece.
 */
export function logoPlatePieces(symbol: LogoSymbol): string[] {
  return symbol.rings.flatMap((ring) => {
    const edges = bandEdges(symbol, { x: ring.cx, y: ring.cy })
    return edges.map((edge) => piece(ring, edge))
  })
}
