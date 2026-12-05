import { stampBurst } from '@hinami/design'
import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Text as RNText, View } from 'react-native'
import { useTheme } from '../../theme/theme'
import type { ReactionStamp } from './reactions'

/** One burst: the emoji sent, and a number that goes up with each send. */
export interface StampBurstSignal {
  readonly stamp: ReactionStamp
  readonly n: number
}

/** Props of StampBurst. */
export interface StampBurstProps {
  /** Each new signal plays a burst; bursts that overlap rise together. */
  readonly burst?: StampBurstSignal
  /** Draw one still moment of the burst, as a fraction of its length (the gallery). */
  readonly still?: number
}

/**
 * Many of the emoji just sent rise from the bottom of the screen to the top and fade, as
 * reactions do in other social apps. Drawn over the whole screen without taking touches. With
 * Reduce Motion it is not drawn: the seal's press already says it was sent.
 */
export function StampBurst({ burst, still }: StampBurstProps) {
  const { reduceMotion } = useTheme()
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [flights, setFlights] = useState<readonly StampBurstSignal[]>([])
  // A still moment (the gallery) is drawn even with Reduce Motion: nothing moves in it.
  const off = reduceMotion && still === undefined
  useEffect(() => {
    if (!burst || off) return
    // Once per signal (effects can run twice while developing).
    setFlights((f) => (f.some((x) => x.n === burst.n) ? f : [...f, burst]))
  }, [burst, off])
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(e) => setSize(e.nativeEvent.layout)}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflow: 'hidden',
      }}
    >
      {size.height > 0
        ? flights.map((f) => (
            <Flight
              key={f.n}
              signal={f}
              width={size.width}
              height={size.height}
              still={still}
              onDone={() => setFlights((all) => all.filter((x) => x.n !== f.n))}
            />
          ))
        : null}
    </View>
  )
}

/**
 * A small seeded random source, so a still burst draws the same way every time.
 * @param seed - Seed.
 * @returns A function giving numbers in [0, 1).
 */
function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** One emoji of a burst: where it rises, how big, how long, after how long. */
interface Rise {
  readonly x: number
  readonly size: number
  readonly ms: number
  readonly delay: number
  readonly sway: number
}

/**
 * Lays out the emoji of one burst.
 * @param width - Width of the screen.
 * @param random - Random source.
 * @returns The rises.
 */
function layOut(width: number, random: () => number): readonly Rise[] {
  const lerp = (r: { readonly min: number; readonly max: number }) =>
    r.min + (r.max - r.min) * random()
  return Array.from({ length: stampBurst.count }, () => {
    const size = Math.round(lerp(stampBurst.size))
    return {
      x: random() * Math.max(0, width - size),
      size,
      ms: lerp(stampBurst.riseMs),
      delay: random() * stampBurst.spreadMs,
      sway: lerp(stampBurst.sway) * (random() < 0.5 ? -1 : 1),
    }
  })
}

/**
 * One burst in flight; tells when every emoji has risen.
 * @returns The rising emoji.
 */
function Flight({
  signal,
  width,
  height,
  still,
  onDone,
}: {
  readonly signal: StampBurstSignal
  readonly width: number
  readonly height: number
  readonly still?: number
  readonly onDone: () => void
}) {
  const [rises] = useState(() =>
    layOut(
      width,
      seeded(still === undefined ? Math.random() * 2 ** 31 : signal.n),
    ),
  )
  const values = useRef(rises.map(() => new Animated.Value(0))).current
  // biome-ignore lint/correctness/useExhaustiveDependencies: a flight plays once, as it mounts
  useEffect(() => {
    if (still !== undefined) {
      const total = stampBurst.spreadMs + stampBurst.riseMs.max
      rises.forEach((r, i) => {
        const p = (still * total - r.delay) / r.ms
        values[i]?.setValue(Math.min(1, Math.max(0, p)))
      })
      return
    }
    const run = Animated.parallel(
      rises.map((r, i) =>
        Animated.timing(values[i] ?? new Animated.Value(0), {
          toValue: 1,
          duration: r.ms,
          delay: r.delay,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ),
    )
    run.start(({ finished }) => {
      if (finished) onDone()
    })
    return () => run.stop()
  }, [])
  return (
    <>
      {rises.map((r, i) => {
        const v = values[i]
        if (!v) return null
        return (
          <Animated.View
            // biome-ignore lint/suspicious/noArrayIndexKey: the rises never change order
            key={i}
            style={{
              position: 'absolute',
              left: r.x,
              top: 0,
              opacity: v.interpolate({
                inputRange: [0, 0.08, 0.65, 1],
                outputRange: [0, 1, 1, 0],
              }),
              transform: [
                {
                  translateY: v.interpolate({
                    inputRange: [0, 1],
                    outputRange: [height + r.size, height * 0.12],
                  }),
                },
                {
                  translateX: v.interpolate({
                    inputRange: [0, 0.25, 0.5, 0.75, 1],
                    outputRange: [0, r.sway, 0, -r.sway, 0],
                  }),
                },
                {
                  scale: v.interpolate({
                    inputRange: [0, 0.15, 1],
                    outputRange: [0.6, 1, 1],
                  }),
                },
              ],
            }}
          >
            <RNText
              allowFontScaling={false}
              style={{ fontSize: r.size, lineHeight: Math.round(r.size * 1.2) }}
            >
              {signal.stamp}
            </RNText>
          </Animated.View>
        )
      })}
    </>
  )
}
