/**
 * Reads SVG path data into absolute segments of four kinds (M, L, C, Z), with arcs and
 * quadratic curves turned into cubic curves, so the drawings of packages/design can be moved,
 * scaled and handed to CoreGraphics without an SVG reader on the other side.
 */

/**
 * A segment in absolute coordinates: M or L with its end, Q and C with their controls first,
 * then their end, and Z. parsePath makes no Q; CoreGraphics may hand Q back.
 */
export interface Segment {
  readonly op: 'M' | 'L' | 'Q' | 'C' | 'Z'
  readonly p: readonly number[]
}

/** A point. */
type Point = readonly [number, number]

/** How many numbers each command takes. */
const arity: Readonly<Record<string, number>> = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  C: 6,
  S: 4,
  Q: 4,
  T: 2,
  A: 7,
  Z: 0,
}

/**
 * Splits path data into commands with their numbers. Arc flags may be written without spaces
 * ("a1 1 0 011 1"), so the numbers after an arc are read one by one.
 * @param d - The path data.
 * @returns Each command with its numbers, repeated commands split apart.
 */
function tokenize(d: string): Array<{ cmd: string; args: number[] }> {
  const out: Array<{ cmd: string; args: number[] }> = []
  const number = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i
  let i = 0
  let cmd = ''
  let args: number[] = []
  const flush = () => {
    const upper = cmd.toUpperCase()
    const n = arity[upper]
    if (n === undefined) throw new Error(`unknown path command ${cmd}`)
    if (n === 0) {
      out.push({ cmd, args: [] })
      return
    }
    if (args.length % n !== 0)
      throw new Error(`bad numbers after ${cmd}: ${args.join(' ')}`)
    for (let k = 0; k < args.length; k += n) {
      // After the first pair, numbers after M are lines.
      const c = k > 0 && upper === 'M' ? (cmd === 'M' ? 'L' : 'l') : cmd
      out.push({ cmd: c, args: args.slice(k, k + n) })
    }
  }
  while (i < d.length) {
    const ch = d.charAt(i)
    if (/[a-z]/i.test(ch) && ch !== 'e' && ch !== 'E') {
      if (cmd) flush()
      cmd = ch
      args = []
      i++
      continue
    }
    if (/[\s,]/.test(ch)) {
      i++
      continue
    }
    const upper = cmd.toUpperCase()
    const inArcFlag = upper === 'A' && [3, 4].includes(args.length % 7)
    if (inArcFlag && (ch === '0' || ch === '1')) {
      args.push(Number(ch))
      i++
      continue
    }
    const m = number.exec(d.slice(i))
    if (!m) throw new Error(`cannot read path data at "${d.slice(i, i + 12)}"`)
    args.push(Number(m[0]))
    i += m[0].length
  }
  if (cmd) flush()
  return out
}

/**
 * Turns an SVG arc into cubic curves (SVG 1.1 implementation notes, F.6.5 and F.6.6).
 * @param from - The start.
 * @param rxIn - The x radius.
 * @param ryIn - The y radius.
 * @param angle - The rotation of the ellipse, in degrees.
 * @param large - The large-arc flag.
 * @param sweep - The sweep flag.
 * @param to - The end.
 * @returns The curves, each with its two controls and its end.
 */
function arcToCubics(
  from: Point,
  rxIn: number,
  ryIn: number,
  angle: number,
  large: boolean,
  sweep: boolean,
  to: Point,
): number[][] {
  const [x1, y1] = from
  const [x2, y2] = to
  if (x1 === x2 && y1 === y2) return []
  let rx = Math.abs(rxIn)
  let ry = Math.abs(ryIn)
  if (rx === 0 || ry === 0) return [[x1, y1, x2, y2, x2, y2]]
  const phi = (angle * Math.PI) / 180
  const cos = Math.cos(phi)
  const sin = Math.sin(phi)
  const dx = (x1 - x2) / 2
  const dy = (y1 - y2) / 2
  const xp = cos * dx + sin * dy
  const yp = -sin * dx + cos * dy
  const lambda = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry)
  if (lambda > 1) {
    rx *= Math.sqrt(lambda)
    ry *= Math.sqrt(lambda)
  }
  const num = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp
  const den = rx * rx * yp * yp + ry * ry * xp * xp
  const coef = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / den))
  const cxp = (coef * rx * yp) / ry
  const cyp = (-coef * ry * xp) / rx
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2
  const angleOf = (ux: number, uy: number, vx: number, vy: number) => {
    const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)
    return a
  }
  const theta1 = angleOf(1, 0, (xp - cxp) / rx, (yp - cyp) / ry)
  let delta = angleOf(
    (xp - cxp) / rx,
    (yp - cyp) / ry,
    (-xp - cxp) / rx,
    (-yp - cyp) / ry,
  )
  if (!sweep && delta > 0) delta -= 2 * Math.PI
  if (sweep && delta < 0) delta += 2 * Math.PI
  const pieces = Math.ceil(Math.abs(delta) / (Math.PI / 2) - 1e-9)
  const step = delta / pieces
  const k = (4 / 3) * Math.tan(step / 4)
  const point = (t: number): Point => [
    cx + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin,
    cy + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos,
  ]
  const derivative = (t: number): Point => [
    -rx * Math.sin(t) * cos - ry * Math.cos(t) * sin,
    -rx * Math.sin(t) * sin + ry * Math.cos(t) * cos,
  ]
  const curves: number[][] = []
  for (let i = 0; i < pieces; i++) {
    const a = theta1 + step * i
    const b = a + step
    const [ax, ay] = point(a)
    const [bx, by] = i === pieces - 1 ? to : point(b)
    const [dax, day] = derivative(a)
    const [dbx, dby] = derivative(b)
    curves.push([
      ax + k * dax,
      ay + k * day,
      bx - k * dbx,
      by - k * dby,
      bx,
      by,
    ])
  }
  return curves
}

/**
 * Reads SVG path data into absolute segments.
 * @param d - The path data.
 * @returns The segments: M, L, C and Z only.
 */
export function parsePath(d: string): Segment[] {
  const out: Segment[] = []
  let cur: Point = [0, 0]
  let start: Point = [0, 0]
  // The last control point, for the smooth curves (S and T).
  let lastCubic: Point | undefined
  let lastQuad: Point | undefined
  for (const { cmd, args } of tokenize(d)) {
    const rel = cmd === cmd.toLowerCase()
    const upper = cmd.toUpperCase()
    const [ox, oy] = rel ? cur : [0, 0]
    const at = (i: number): Point => [
      (args[i] ?? 0) + ox,
      (args[i + 1] ?? 0) + oy,
    ]
    let nextCubic: Point | undefined
    let nextQuad: Point | undefined
    switch (upper) {
      case 'M': {
        cur = at(0)
        start = cur
        out.push({ op: 'M', p: [...cur] })
        break
      }
      case 'L': {
        cur = at(0)
        out.push({ op: 'L', p: [...cur] })
        break
      }
      case 'H': {
        cur = [(args[0] ?? 0) + ox, cur[1]]
        out.push({ op: 'L', p: [...cur] })
        break
      }
      case 'V': {
        cur = [cur[0], (args[0] ?? 0) + (rel ? cur[1] : 0)]
        out.push({ op: 'L', p: [...cur] })
        break
      }
      case 'C': {
        const c1 = at(0)
        const c2 = at(2)
        cur = at(4)
        out.push({ op: 'C', p: [...c1, ...c2, ...cur] })
        nextCubic = c2
        break
      }
      case 'S': {
        const c1: Point = lastCubic
          ? [2 * cur[0] - lastCubic[0], 2 * cur[1] - lastCubic[1]]
          : cur
        const c2 = at(0)
        cur = at(2)
        out.push({ op: 'C', p: [...c1, ...c2, ...cur] })
        nextCubic = c2
        break
      }
      case 'Q':
      case 'T': {
        const q: Point =
          upper === 'Q'
            ? at(0)
            : lastQuad
              ? [2 * cur[0] - lastQuad[0], 2 * cur[1] - lastQuad[1]]
              : cur
        const end = upper === 'Q' ? at(2) : at(0)
        // A quadratic curve is the cubic with its controls two thirds of the way to q.
        const c1: Point = [
          cur[0] + ((q[0] - cur[0]) * 2) / 3,
          cur[1] + ((q[1] - cur[1]) * 2) / 3,
        ]
        const c2: Point = [
          end[0] + ((q[0] - end[0]) * 2) / 3,
          end[1] + ((q[1] - end[1]) * 2) / 3,
        ]
        cur = end
        out.push({ op: 'C', p: [...c1, ...c2, ...cur] })
        nextQuad = q
        break
      }
      case 'A': {
        const end = at(5)
        for (const c of arcToCubics(
          cur,
          args[0] ?? 0,
          args[1] ?? 0,
          args[2] ?? 0,
          args[3] === 1,
          args[4] === 1,
          end,
        )) {
          out.push({ op: 'C', p: c })
        }
        cur = end
        break
      }
      case 'Z': {
        cur = start
        out.push({ op: 'Z', p: [] })
        break
      }
    }
    lastCubic = nextCubic
    lastQuad = nextQuad
  }
  return out
}

/**
 * Moves and scales segments: each point becomes (x * scale + dx, y * scale + dy).
 * @param segments - The segments.
 * @param scale - The scale.
 * @param dx - The move across.
 * @param dy - The move down.
 * @returns The new segments.
 */
export function transformSegments(
  segments: readonly Segment[],
  scale: number,
  dx: number,
  dy: number,
): Segment[] {
  return segments.map((s) => ({
    op: s.op,
    p: s.p.map((v, i) => (i % 2 === 0 ? v * scale + dx : v * scale + dy)),
  }))
}

/**
 * Writes segments as SVG path data.
 * @param segments - The segments.
 * @param format - How a number is written.
 * @returns The path data.
 */
export function pathData(
  segments: readonly Segment[],
  format: (n: number) => string,
): string {
  return segments
    .map((s) => (s.op === 'Z' ? 'Z' : `${s.op}${s.p.map(format).join(' ')}`))
    .join('')
}
