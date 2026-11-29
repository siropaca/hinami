import { rankMotion, reducedMotionFadeMs } from '@hinami/design'
import type { Rank as RankValue } from '@hinami/domain'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Animated, Easing, type LayoutChangeEvent, View } from 'react-native'
import { Rank } from '../../components/Rank'
import { AchievementStamp } from '../../components/Stamp'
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
}

/**
 * An achievement stamp whose red progress ring draws itself once, from the top, when it appears.
 * Pressed stamps and Reduce Motion draw the final state at once.
 */
export function DrawnStamp({ stamp, size, delay = 0 }: DrawnStampProps) {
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
      top={stamp.top}
      date={stamp.date}
      bottom={stamp.bottom}
      progress={progress}
      progressText={stamp.progressText}
      tilt={stamp.tilt}
      secret={stamp.secret}
    />
  )
}

/** Wait before the rank settles, so the row is seen first. */
const settleDelayMs = 280

/**
 * Spring settings that settle in about rankMotion.durationMs with rankMotion.dampingRatio.
 * @returns Stiffness and damping for Animated.spring (mass 1).
 */
function rankSpring(): { stiffness: number; damping: number } {
  const omega = 4 / (rankMotion.dampingRatio * (rankMotion.durationMs / 1000))
  return {
    stiffness: omega * omega,
    damping: 2 * rankMotion.dampingRatio * omega,
  }
}

/** Props of SettlingRank. */
export interface SettlingRankProps {
  /** The rank before: pale (tentative), or an empty slot when it had no number. */
  readonly from: RankValue
  /** The decided rank, in gold. */
  readonly to: RankValue
  readonly size: number
  readonly width: number
  /** Called the moment the rank starts turning gold (the route plays the haptic). */
  readonly onSettle?: () => void
}

/**
 * 順位が決まる: the pale tentative rank (or the empty slot) gives way to the gold rank, which
 * settles on a spring (rankMotion). With Reduce Motion it is a short fade.
 */
export function SettlingRank({
  from,
  to,
  size,
  width,
  onSettle,
}: SettlingRankProps) {
  const { reduceMotion } = useTheme()
  const v = useRef(new Animated.Value(0)).current
  const settled = useRef(onSettle)
  settled.current = onSettle
  useEffect(() => {
    const anim = reduceMotion
      ? Animated.timing(v, {
          toValue: 1,
          duration: reducedMotionFadeMs,
          useNativeDriver: true,
        })
      : Animated.spring(v, {
          toValue: 1,
          mass: 1,
          ...rankSpring(),
          useNativeDriver: true,
        })
    const t = setTimeout(() => {
      settled.current?.()
      anim.start()
    }, settleDelayMs)
    return () => {
      clearTimeout(t)
      anim.stop()
    }
  }, [reduceMotion, v])
  const pale: RankValue =
    from.value === undefined
      ? { state: 'none' }
      : { state: 'tentative', value: from.value }
  const paleOpacity = v.interpolate({
    inputRange: [0, 0.6],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  })
  const goldOpacity = v.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  })
  const scale = reduceMotion
    ? 1
    : v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] })
  return (
    <View style={{ width }}>
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', top: 0, left: 0, opacity: paleOpacity }}
      >
        <Rank rank={pale} size={size} width={width} />
      </Animated.View>
      <Animated.View style={{ opacity: goldOpacity, transform: [{ scale }] }}>
        <Rank rank={to} size={size} width={width} />
      </Animated.View>
    </View>
  )
}

/**
 * Small dots for the stages of an achievement: pressed ones filled in shu, the rest outlined.
 * Decoration; the tile reads the stages in words.
 * @returns Row of dots.
 */
export function StagePips({
  pressed,
  total,
}: {
  readonly pressed: number
  readonly total: number
}) {
  const { colors } = useTheme()
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row', gap: 3, justifyContent: 'center' }}
    >
      {Array.from({ length: total }, (_, i) => (
        <View
          // biome-ignore lint/suspicious/noArrayIndexKey: dots have no identity
          key={i}
          style={{
            width: 5,
            height: 5,
            borderRadius: 2.5,
            borderWidth: 1,
            borderColor: i < pressed ? colors.shu : colors.rule,
            backgroundColor: i < pressed ? colors.shu : 'transparent',
          }}
        />
      ))}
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
