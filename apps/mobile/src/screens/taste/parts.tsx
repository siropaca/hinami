import type { Rank as RankValue } from '@hinami/domain'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Animated, Easing, type LayoutChangeEvent, View } from 'react-native'
import { Press } from '../../components/Motion'
import { Rank } from '../../components/Rank'
import { AchievementStamp, type UnearnedLook } from '../../components/Stamp'
import { useTheme } from '../../theme/theme'
import type { StampVM } from '../types'

/** How long a progress ring takes to draw itself (quiet motion: ease-out, no vibration). */
const ringDrawMs = 560

/** Props of DrawnStamp. */
export interface DrawnStampProps {
  readonly stamp: StampVM
  readonly size: number
  /** Wait before the ring starts drawing (to follow the stamp's fade-in). */
  readonly delay?: number
  /** How a stamp not earned yet is drawn (a design option to compare). */
  readonly unearned?: UnearnedLook
}

/**
 * An achievement stamp whose red progress ring draws itself once, from the top, when it appears.
 * Pressed stamps and Reduce Motion draw the final state at once.
 */
export function DrawnStamp({
  stamp,
  size,
  delay = 0,
  unearned,
}: DrawnStampProps) {
  const { reduceMotion } = useTheme()
  const target = stamp.date ? 0 : Math.min(1, stamp.progress ?? 0)
  const still = reduceMotion || target === 0
  const [progress, setProgress] = useState(still ? target : 0)
  useEffect(() => {
    if (still) {
      setProgress(target)
      return
    }
    const v = new Animated.Value(0)
    const id = v.addListener(({ value }) => setProgress(value))
    const anim = Animated.timing(v, {
      toValue: target,
      duration: ringDrawMs,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    })
    anim.start()
    return () => {
      anim.stop()
      v.removeListener(id)
    }
  }, [target, still, delay])
  return (
    <AchievementStamp
      shape={stamp.shape}
      size={size}
      subject={stamp.subject}
      date={stamp.date}
      bottom={stamp.bottom}
      progress={progress}
      progressText={stamp.progressText}
      tilt={stamp.tilt}
      secret={stamp.secret}
      unearned={unearned}
    />
  )
}

/** Wait before the rank is pressed, so the row is seen first. */
const settleDelayMs = 280

/** Props of SettlingRank. */
export interface SettlingRankProps {
  /** The rank before: pale (tentative), or an empty slot when it had no number. */
  readonly from: RankValue
  /** The decided rank, in gold. */
  readonly to: RankValue
  readonly size: number
  readonly width: number
  /** Called the moment the gold touches the paper (the route plays the selection haptic). */
  readonly onSettle?: () => void
}

/**
 * 順位が決まる: after a breath, the gold rank is pressed like foil (the shared Press, weight
 * gold: laid from just above, touching, the gold spreading without overshoot). The pale
 * tentative rank (or the empty slot) stays under it until the gold touches.
 */
export function SettlingRank({
  from,
  to,
  size,
  width,
  onSettle,
}: SettlingRankProps) {
  const [down, setDown] = useState(false)
  const [touched, setTouched] = useState(false)
  const settled = useRef(onSettle)
  settled.current = onSettle
  useEffect(() => {
    const t = setTimeout(() => setDown(true), settleDelayMs)
    return () => clearTimeout(t)
  }, [])
  const pale: RankValue =
    from.value === undefined
      ? { state: 'none' }
      : { state: 'tentative', value: from.value }
  return (
    <View style={{ width }}>
      {touched ? null : (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ position: 'absolute', top: 0, left: 0 }}
        >
          <Rank rank={pale} size={size} width={width} />
        </View>
      )}
      {down ? (
        <Press
          trigger="settle"
          weight="gold"
          onTouch={() => {
            setTouched(true)
            settled.current?.()
          }}
        >
          <Rank rank={to} size={size} width={width} />
        </Press>
      ) : (
        // Keeps the row's height until the gold is pressed.
        <View style={{ opacity: 0 }} accessibilityElementsHidden>
          <Rank rank={to} size={size} width={width} />
        </View>
      )}
    </View>
  )
}

/**
 * Measures the width a view gets (sheets are narrower than the screen on web).
 * @param initial - Width to use before the first layout.
 * @returns The width and the onLayout handler.
 */
export function useMeasuredWidth(
  initial: number,
): readonly [number, (e: LayoutChangeEvent) => void] {
  const [width, setWidth] = useState(initial)
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width)
    setWidth((prev) => (Math.abs(prev - w) > 1 ? w : prev))
  }, [])
  return [width, onLayout] as const
}
