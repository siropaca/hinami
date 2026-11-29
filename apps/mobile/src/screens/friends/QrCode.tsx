import { paletteFor, quietMotion } from '@hinami/design'
import { useEffect, useMemo, useRef } from 'react'
import { Animated, Easing, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { SymbolMark } from '../../components/Logo'
import { useTheme } from '../../theme/theme'

/*
 * A stand-in for the friend QR code. It is drawn like a real code (finder patterns, timing,
 * alignment, a quiet zone and a clear center for the symbol) from a seed, so it changes every
 * time it is shown. Production generates a real, short-lived code (react-native-qrcode-svg or
 * a server-signed token rendered the same way) and raises the screen brightness while shown
 * (expo-brightness).
 */

/** Modules per side (a version 2 code). */
const modules = 25
/** Quiet zone around the code, in modules. */
const quiet = 2
/** Bands the code is printed in, top to bottom. */
const bands = 5

/**
 * A small deterministic hash of the seed and a cell, in 0..1.
 * @param seed - Seed text.
 * @param x - Column.
 * @param y - Row.
 * @returns Pseudo-random number.
 */
function cellNoise(seed: string, x: number, y: number): number {
  let h = 2166136261
  const s = `${seed}:${x}:${y}`
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  h ^= h >>> 15
  return (h >>> 0) / 0xffffffff
}

/**
 * Whether a module is dark in a finder pattern placed at (ox, oy), or undefined outside it.
 * @param x - Column.
 * @param y - Row.
 * @param ox - Left of the finder.
 * @param oy - Top of the finder.
 * @returns Dark, light, or not part of this finder.
 */
function finderAt(
  x: number,
  y: number,
  ox: number,
  oy: number,
): boolean | undefined {
  const dx = x - ox
  const dy = y - oy
  if (dx < -1 || dy < -1 || dx > 7 || dy > 7) return undefined
  if (dx === -1 || dy === -1 || dx === 7 || dy === 7) return false
  const ring = Math.max(Math.abs(dx - 3), Math.abs(dy - 3))
  return ring === 3 || ring <= 1
}

/**
 * Builds the module matrix of the stand-in code.
 * @param seed - Seed; a new seed gives a new pattern.
 * @returns Rows of dark (true) and light (false) modules.
 */
export function qrMatrix(seed: string): boolean[][] {
  const n = modules
  const center = Math.floor(n / 2)
  return Array.from({ length: n }, (_, y) =>
    Array.from({ length: n }, (_, x) => {
      const finder =
        finderAt(x, y, 0, 0) ??
        finderAt(x, y, n - 7, 0) ??
        finderAt(x, y, 0, n - 7)
      if (finder !== undefined) return finder
      const ax = Math.abs(x - (n - 7))
      const ay = Math.abs(y - (n - 7))
      if (ax <= 2 && ay <= 2) return Math.max(ax, ay) !== 1
      if (y === 6) return x % 2 === 0
      if (x === 6) return y % 2 === 0
      if (Math.abs(x - center) <= 3 && Math.abs(y - center) <= 3) return false
      return cellNoise(seed, x, y) < 0.48
    }),
  )
}

/**
 * The SVG path of the dark modules in a range of rows.
 * @param m - Matrix.
 * @param from - First row.
 * @param to - Row after the last.
 * @param cell - Module size.
 * @returns Path data.
 */
function bandPath(m: boolean[][], from: number, to: number, cell: number) {
  let d = ''
  for (let y = from; y < to; y++) {
    const row = m[y] ?? []
    for (let x = 0; x < row.length; x++) {
      if (!row[x]) continue
      const px = (x + quiet) * cell
      const py = (y + quiet) * cell
      d += `M${px} ${py}h${cell}v${cell}h${-cell}z`
    }
  }
  return d
}

/** Props of QrCode. */
export interface QrCodeProps {
  readonly seed: string
  readonly size: number
  /** Print the code band by band when it appears or changes. */
  readonly animate?: boolean
}

/**
 * The friend QR code, always dark modules on light paper (scanners need it), with the symbol
 * 皿と箸 in the middle. When it appears or is renewed it is printed from the top, band by band.
 */
export function QrCode({ seed, size, animate = true }: QrCodeProps) {
  const { highContrast, reduceMotion } = useTheme()
  const paper = paletteFor('light', highContrast)
  const cell = size / (modules + quiet * 2)
  const matrix = useMemo(() => qrMatrix(seed), [seed])
  const per = Math.ceil(modules / bands)
  const paths = useMemo(
    () =>
      Array.from({ length: bands }, (_, i) =>
        bandPath(matrix, i * per, Math.min(modules, (i + 1) * per), cell),
      ),
    [matrix, per, cell],
  )
  const values = useRef(
    Array.from({ length: bands }, () => new Animated.Value(animate ? 0 : 1)),
  ).current
  // biome-ignore lint/correctness/useExhaustiveDependencies: replays when the seed changes
  useEffect(() => {
    if (!animate) {
      for (const v of values) v.setValue(1)
      return
    }
    for (const v of values) v.setValue(0)
    Animated.stagger(
      reduceMotion ? 0 : quietMotion.staggerMs * 2,
      values.map((v) =>
        Animated.timing(v, {
          toValue: 1,
          duration: reduceMotion ? 200 : quietMotion.enterMs,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ),
    ).start()
  }, [seed])
  const logo = Math.round(cell * 5.4)
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="友だちになるための QR コード"
      style={{ width: size, height: size, backgroundColor: paper.paper }}
    >
      {paths.map((d, i) => (
        <Animated.View
          // biome-ignore lint/suspicious/noArrayIndexKey: bands are fixed
          key={i}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            opacity: values[i],
          }}
        >
          <Svg width={size} height={size} aria-hidden>
            <Path d={d} fill={paper.ink} />
          </Svg>
        </Animated.View>
      ))}
      <View
        style={{
          position: 'absolute',
          left: (size - logo) / 2,
          top: (size - logo) / 2,
          width: logo,
          height: logo,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <SymbolMark size={Math.round(logo * 0.86)} color={paper.gold} />
      </View>
    </View>
  )
}
