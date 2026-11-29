import { logoSymbol } from '@hinami/design'
import { useEffect, useId, useRef, useState } from 'react'
import { Animated, Easing } from 'react-native'
import Svg, { Circle, Defs, G, Mask, Path, Rect } from 'react-native-svg'
import { useTheme } from '../../theme/theme'

/** How long the symbol takes to draw itself, in ms. */
export const symbolDrawMs = 1500

/**
 * Plays a timeline from 0 to 1 once, with RN Animated driving a state (react-native-svg props
 * cannot be driven natively on web).
 * @param ms - Length of the timeline.
 * @param play - Play it; when false, it rests at the end.
 * @returns The current position, 0 to 1.
 */
function useTimeline(ms: number, play: boolean): number {
  const v = useRef(new Animated.Value(play ? 0 : 1)).current
  const [t, setT] = useState(play ? 0 : 1)
  useEffect(() => {
    if (!play) {
      setT(1)
      return
    }
    const id = v.addListener(({ value }) => setT(value))
    const anim = Animated.timing(v, {
      toValue: 1,
      duration: ms,
      easing: Easing.linear,
      useNativeDriver: false,
    })
    anim.start()
    return () => {
      anim.stop()
      v.removeListener(id)
    }
  }, [ms, play, v])
  return t
}

/**
 * The part of a timeline that belongs to one step, eased out.
 * @param t - Position on the whole timeline (0 to 1).
 * @param from - Where the step starts (0 to 1).
 * @param to - Where it ends.
 * @returns The step's progress, 0 to 1.
 */
function step(t: number, from: number, to: number): number {
  const p = Math.min(1, Math.max(0, (t - from) / (to - from)))
  return 1 - (1 - p) ** 3
}

/** Direction of the chopsticks (24° up to the right), in the 100 x 100 box. */
const along = {
  x: Math.cos((24 * Math.PI) / 180),
  y: -Math.sin((24 * Math.PI) / 180),
}

/**
 * The symbol 皿と箸 drawing itself, once: the plate's outer rim, then the inner rim, then the
 * pair of chopsticks laid across it, one after the other, sliding in along their own line from
 * the handle side. With Reduce Motion (and in the gallery) it is simply there.
 */
export function DrawnSymbol({
  size,
  color,
}: {
  readonly size: number
  readonly color?: string
}) {
  const { colors, reduceMotion } = useTheme()
  const tint = color ?? colors.gold
  const t = useTimeline(symbolDrawMs, !reduceMotion)
  const maskId = `draw-${useId().replace(/:/g, '')}`
  const rings = logoSymbol.rings.map((ring, i) => ({
    ring,
    p: step(t, i * 0.12, 0.5 + i * 0.1),
  }))
  const sticks = logoSymbol.sticks.map((d, i) => {
    const p = step(t, 0.52 + i * 0.1, 0.86 + i * 0.1)
    const off = (1 - p) * 9
    return {
      d,
      p,
      transform: `translate(${along.x * off} ${along.y * off})`,
    }
  })
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <Defs>
        <Mask
          id={maskId}
          maskUnits="userSpaceOnUse"
          x={-10}
          y={-10}
          width={120}
          height={120}
        >
          <Rect x={-10} y={-10} width={120} height={120} fill="white" />
          {sticks.map((st) => (
            <Path
              key={st.d}
              d={st.d}
              transform={st.transform}
              fill="black"
              stroke="black"
              strokeWidth={logoSymbol.gap}
              strokeLinejoin="round"
              opacity={st.p}
            />
          ))}
        </Mask>
      </Defs>
      <G mask={`url(#${maskId})`}>
        {rings.map(({ ring, p }) => {
          const length = 2 * Math.PI * ring.r
          return (
            <Circle
              key={ring.r}
              cx={ring.cx}
              cy={ring.cy}
              r={ring.r}
              fill="none"
              stroke={tint}
              strokeWidth={ring.width}
              strokeDasharray={`${length} ${length}`}
              strokeDashoffset={length * (1 - p)}
              transform={`rotate(-150 ${ring.cx} ${ring.cy})`}
              opacity={p > 0 ? 1 : 0}
            />
          )
        })}
      </G>
      {sticks.map((st) => (
        <Path
          key={st.d}
          d={st.d}
          transform={st.transform}
          fill={tint}
          opacity={st.p}
        />
      ))}
    </Svg>
  )
}
