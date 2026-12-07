import { quietMotion } from '@hinami/design'
import { useEffect, useRef } from 'react'
import { Animated, Easing, View } from 'react-native'
import { AchievementStamp, DateStamp } from '../../components/Stamp'
import { useTheme } from '../../theme/theme'
import type { FriendSealVM } from './types'

/*
 * The friends seal (a design option to compare with the two marks): before the first friend, the
 * frame it will be pressed in; when a friendship is made, the round date stamp in vermilion, the
 * day the two met in its top field, 友だち in its band and ひなみ below, its two halves (one from
 * each person) joining as a 割印. Decoration: the words beside it say what happened.
 */

/** How far the seal leans, as the date stamp pressed by hand. */
const sealTilt = -4

/** The gap left between the two halves before they close, in points. */
const hairline = 1

/**
 * Where a half of the seal stands as the two join: apart, then a half hairline off the middle,
 * then at the middle.
 * @param t - The joining (0 apart, 1 a hairline between the halves, 2 whole).
 * @param apart - How far the half starts from the middle (negative to the left).
 * @returns Its sideways offset.
 */
function halfShift(
  t: Animated.Value,
  apart: number,
): Animated.AnimatedInterpolation<number> {
  return t.interpolate({
    inputRange: [0, 1, 2],
    outputRange: [apart, (Math.sign(apart) * hairline) / 2, 0],
  })
}

/**
 * One half of the friends seal: the whole seal drawn, and only its left or right half shown,
 * cut cleanly along its vertical middle.
 * @returns The half, size / 2 wide.
 */
function SealHalf({
  seal,
  size,
  side,
}: {
  readonly seal: FriendSealVM
  readonly size: number
  readonly side: 'left' | 'right'
}) {
  const { colors } = useTheme()
  return (
    <View style={{ width: size / 2, height: size, overflow: 'hidden' }}>
      <View style={{ marginLeft: side === 'left' ? 0 : -size / 2 }}>
        <DateStamp
          size={size}
          date={seal.date}
          band="友だち"
          tilt={sealTilt}
          color={colors.shu}
        />
      </View>
    </View>
  )
}

/**
 * The friends seal before the first friend, as the frame it will be pressed in (捺印欄): the outer
 * line and the band in thin rule, 友だち in the band and an empty date row, upright, as a stamp
 * not earned yet is drawn on しるしの一覧. No shu and no date: they are printed when a friendship
 * is made (SealJoin), the day the two met, as every stamp of HINAMI is pressed when it happens.
 * @returns The frame, hidden from VoiceOver.
 */
export function SealFrame({ size }: { readonly size: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <AchievementStamp
        shape="circle"
        size={size}
        subject="友だち"
        bottom=""
        unearned="frame"
      />
    </View>
  )
}

/**
 * The two halves of the friends seal join when a friendship is made: they come in from apart
 * and rest with a hairline between them, then the hairline closes and the seal is whole (quiet
 * motion). With Reduce Motion, or when not animated, the seal is whole at once.
 * @returns The joined seal, hidden from VoiceOver.
 */
export function SealJoin({
  seal,
  size = 72,
  animate = true,
}: {
  readonly seal: FriendSealVM
  readonly size?: number
  /** Play the joining (off in the gallery's still frames). */
  readonly animate?: boolean
}) {
  const { reduceMotion } = useTheme()
  const still = reduceMotion || !animate
  // 0: apart, 1: a hairline between the halves, 2: whole.
  const t = useRef(new Animated.Value(still ? 2 : 0)).current
  useEffect(() => {
    if (still) {
      t.setValue(2)
      return
    }
    const run = Animated.sequence([
      Animated.timing(t, {
        toValue: 1,
        duration: quietMotion.enterMs + 160,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.delay(200),
      Animated.timing(t, {
        toValue: 2,
        duration: quietMotion.exitMs,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
    ])
    run.start()
    return () => run.stop()
  }, [t, still])
  const apart = size * 0.25
  const opacity = t.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  })
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row' }}
    >
      <Animated.View
        style={{ opacity, transform: [{ translateX: halfShift(t, -apart) }] }}
      >
        <SealHalf seal={seal} size={size} side="left" />
      </Animated.View>
      <Animated.View
        style={{ opacity, transform: [{ translateX: halfShift(t, apart) }] }}
      >
        <SealHalf seal={seal} size={size} side="right" />
      </Animated.View>
    </View>
  )
}
