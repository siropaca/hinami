import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  groupMarkSymbols,
  groupMarks,
  noGroupMark,
  noGroupMarkSymbol,
} from './groupMarks.ts'
import {
  customSymbolPrefix,
  type IconElement,
  iconStroke,
  icons,
} from './icons.ts'

type Point = readonly [number, number]
type Bounds = { x0: number; y0: number; x1: number; y1: number }

/** Steps a curve is sampled at; fine enough that the extent is off by far less than 0.01. */
const steps = 64

/**
 * Splits path data into commands with their numbers. Arc flags may be written without spaces
 * ("a1 1 0 011 1"), so they are read one character at a time.
 * @param d - The path data.
 * @returns Each command letter with the numbers after it.
 */
function parsePath(d: string): { cmd: string; args: number[] }[] {
  const out: { cmd: string; args: number[] }[] = []
  const num = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i
  let i = 0
  let current: { cmd: string; args: number[] } | undefined
  while (i < d.length) {
    const ch = d[i] ?? ''
    if (/[a-z]/i.test(ch) && ch !== 'e' && ch !== 'E') {
      current = { cmd: ch, args: [] }
      out.push(current)
      i += 1
      continue
    }
    if (/[\s,]/.test(ch)) {
      i += 1
      continue
    }
    if (current === undefined)
      throw new Error(`path starts with a number: ${d}`)
    const isFlag =
      'aA'.includes(current.cmd) && [3, 4].includes(current.args.length % 7)
    if (isFlag) {
      current.args.push(Number(ch))
      i += 1
      continue
    }
    const m = num.exec(d.slice(i))
    if (m === null) throw new Error(`cannot read "${d.slice(i)}"`)
    current.args.push(Number(m[0]))
    i += m[0].length
  }
  return out
}

/**
 * Points along an elliptical arc, from the SVG endpoint form (SVG 1.1, appendix F.6.5).
 * @returns The sampled points, the end point included.
 */
function arcPoints(
  from: Point,
  radii: Point,
  rotation: number,
  large: boolean,
  sweep: boolean,
  to: Point,
): Point[] {
  let [rx, ry] = [Math.abs(radii[0]), Math.abs(radii[1])]
  if (rx === 0 || ry === 0) return [to]
  const phi = (rotation * Math.PI) / 180
  const [cos, sin] = [Math.cos(phi), Math.sin(phi)]
  const dx = (from[0] - to[0]) / 2
  const dy = (from[1] - to[1]) / 2
  const x1p = cos * dx + sin * dy
  const y1p = -sin * dx + cos * dy
  const scale = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry)
  if (scale > 1) {
    rx *= Math.sqrt(scale)
    ry *= Math.sqrt(scale)
  }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p
  const coef = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / den))
  const cxp = (coef * rx * y1p) / ry
  const cyp = (-coef * ry * x1p) / rx
  const cx = cos * cxp - sin * cyp + (from[0] + to[0]) / 2
  const cy = sin * cxp + cos * cyp + (from[1] + to[1]) / 2
  const angle = (ux: number, uy: number, vx: number, vy: number): number =>
    Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)
  const start = angle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry)
  let delta = angle(
    (x1p - cxp) / rx,
    (y1p - cyp) / ry,
    (-x1p - cxp) / rx,
    (-y1p - cyp) / ry,
  )
  if (!sweep && delta > 0) delta -= 2 * Math.PI
  if (sweep && delta < 0) delta += 2 * Math.PI
  const points: Point[] = []
  for (let k = 1; k <= steps; k += 1) {
    const t = start + (delta * k) / steps
    const [ex, ey] = [rx * Math.cos(t), ry * Math.sin(t)]
    points.push([cos * ex - sin * ey + cx, sin * ex + cos * ey + cy])
  }
  return points
}

/**
 * Points along a Bézier curve of any degree.
 * @param controls - The start, the control points and the end.
 * @returns The sampled points after the start.
 */
function bezierPoints(controls: readonly Point[]): Point[] {
  const points: Point[] = []
  for (let k = 1; k <= steps; k += 1) {
    let level = [...controls]
    const t = k / steps
    while (level.length > 1) {
      level = level.slice(1).map((q, j): Point => {
        const prev = level[j] ?? q
        return [prev[0] + (q[0] - prev[0]) * t, prev[1] + (q[1] - prev[1]) * t]
      })
    }
    const last = level[0]
    if (last !== undefined) points.push(last)
  }
  return points
}

/**
 * Every point a path passes through, with its curves sampled.
 * @param d - The path data (M L H V C S Q T A Z, absolute or relative).
 * @returns The points, in drawing order.
 */
function pathPoints(d: string): Point[] {
  const points: Point[] = []
  let pos: Point = [0, 0]
  let start: Point = [0, 0]
  let lastControl: Point | undefined
  let lastCmd = ''
  for (const { cmd, args } of parsePath(d)) {
    const rel = cmd === cmd.toLowerCase()
    const at = (x: number, y: number): Point =>
      rel ? [pos[0] + x, pos[1] + y] : [x, y]
    const upper = cmd.toUpperCase()
    const size = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 }[
      upper
    ]
    if (size === undefined) throw new Error(`unknown command ${cmd} in ${d}`)
    if (size === 0) {
      pos = start
      points.push(pos)
      lastControl = undefined
      lastCmd = upper
      continue
    }
    for (let i = 0; i < args.length; i += size) {
      const a = args.slice(i, i + size)
      const n = (j: number): number => a[j] ?? 0
      const reflect = (kinds: string): Point =>
        lastControl !== undefined && kinds.includes(lastCmd)
          ? [2 * pos[0] - lastControl[0], 2 * pos[1] - lastControl[1]]
          : pos
      let next: Point
      const kind = upper === 'M' && i > 0 ? 'L' : upper
      if (kind === 'M') {
        next = at(n(0), n(1))
        start = next
        points.push(next)
        lastControl = undefined
      } else if (kind === 'L' || kind === 'T') {
        next = at(n(0), n(1))
        if (kind === 'T') {
          const control = reflect('QT')
          points.push(...bezierPoints([pos, control, next]))
          lastControl = control
        } else {
          points.push(next)
          lastControl = undefined
        }
      } else if (kind === 'H') {
        next = [rel ? pos[0] + n(0) : n(0), pos[1]]
        points.push(next)
        lastControl = undefined
      } else if (kind === 'V') {
        next = [pos[0], rel ? pos[1] + n(0) : n(0)]
        points.push(next)
        lastControl = undefined
      } else if (kind === 'C' || kind === 'S') {
        const c1 = kind === 'C' ? at(n(0), n(1)) : reflect('CS')
        const c2 = kind === 'C' ? at(n(2), n(3)) : at(n(0), n(1))
        next = kind === 'C' ? at(n(4), n(5)) : at(n(2), n(3))
        points.push(...bezierPoints([pos, c1, c2, next]))
        lastControl = c2
      } else if (kind === 'Q') {
        const control = at(n(0), n(1))
        next = at(n(2), n(3))
        points.push(...bezierPoints([pos, control, next]))
        lastControl = control
      } else {
        next = at(n(5), n(6))
        points.push(
          ...arcPoints(pos, [n(0), n(1)], n(2), n(3) === 1, n(4) === 1, next),
        )
        lastControl = undefined
      }
      pos = next
      lastCmd = kind
    }
  }
  return points
}

/**
 * The extent a mark covers when drawn, its lines' width included (round caps and joins reach
 * half the width past the line's centre).
 * @param mark - The mark's elements, on the 24 grid.
 * @returns The covered box.
 */
function drawnBounds(mark: readonly IconElement[]): Bounds {
  const b: Bounds = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  for (const e of mark) {
    const half = e.fill === true ? 0 : (e.w ?? iconStroke) / 2
    const points: Point[] =
      e.el === 'path'
        ? pathPoints(e.d)
        : e.el === 'circle'
          ? [
              [e.cx - e.r, e.cy - e.r],
              [e.cx + e.r, e.cy + e.r],
            ]
          : [
              [e.x, e.y],
              [e.x + e.width, e.y + e.height],
            ]
    for (const [x, y] of points) {
      b.x0 = Math.min(b.x0, x - half)
      b.y0 = Math.min(b.y0, y - half)
      b.x1 = Math.max(b.x1, x + half)
      b.y1 = Math.max(b.y1, y + half)
    }
  }
  return b
}

test('reads arcs and relative curves the way a browser draws them', () => {
  const ring = drawnBounds([
    { el: 'path', d: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0' },
  ])
  for (const [got, want] of [
    [ring.x0, 3.25],
    [ring.y0, 3.25],
    [ring.x1, 20.75],
    [ring.y1, 20.75],
  ] as const)
    assert.ok(Math.abs(got - want) < 0.01, `${got} != ${want}`)
})

// A mark off the centre of the grid sits high or low in the frame of a small slip, as the
// frame centres the grid, not the drawing (作り手の指摘、2026-12-10「ものによっては四角で囲んだ時に
// 中心にない（上下の余白が違う）物がある」).
test('every mark is drawn at the centre of the grid', () => {
  for (const [name, mark] of [
    ...Object.entries(groupMarks),
    ['noGroupMark', noGroupMark] as const,
  ]) {
    const b = drawnBounds(mark)
    const across = b.x0 - (24 - b.x1)
    const down = b.y0 - (24 - b.y1)
    assert.ok(
      Math.abs(across) <= 0.1,
      `${name}: left ${b.x0.toFixed(2)}, right ${(24 - b.x1).toFixed(2)}`,
    )
    assert.ok(
      Math.abs(down) <= 0.1,
      `${name}: top ${b.y0.toFixed(2)}, bottom ${(24 - b.y1).toFixed(2)}`,
    )
  }
})

test('every mark ships as its own custom symbol', () => {
  assert.deepEqual(
    Object.keys(groupMarkSymbols).sort(),
    Object.keys(groupMarks).sort(),
  )
  const names = [
    ...Object.values(groupMarkSymbols),
    noGroupMarkSymbol,
    ...Object.values(icons).map((icon) => icon.sf),
  ]
  const custom = names.filter((n) => n.startsWith(customSymbolPrefix))
  assert.equal(new Set(custom).size, custom.length, 'a name is used twice')
  for (const name of custom) assert.match(name, /^[a-z0-9.]+$/, name)
})
