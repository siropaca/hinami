import {
  achievementBeatMs,
  achievementMotion,
  keepMotion,
} from '@hinami/design'
import * as Haptics from 'expo-haptics'
import { useRouter } from 'expo-router'
import { useEffect } from 'react'
import { Platform } from 'react-native'
import { Strip, type StripPlacement } from '../components/Strip'
import { selectStrip } from '../mock/selectors'
import { useMockStore } from '../mock/store'

/**
 * Plays the haptic that belongs to a moment (no-op on web).
 * @param kind - Which feedback.
 */
function haptic(kind: 'impactLight' | 'impactMedium' | 'selection') {
  if (Platform.OS === 'web') return
  if (kind === 'selection') {
    Haptics.selectionAsync().catch(() => undefined)
    return
  }
  const style =
    kind === 'impactLight'
      ? Haptics.ImpactFeedbackStyle.Light
      : Haptics.ImpactFeedbackStyle.Medium
  Haptics.impactAsync(style).catch(() => undefined)
}

/**
 * How long each beat of the strip stays before the next one. The achievement comes one beat
 * after 残しました (achievementBeatMs), so it reads as the result of keeping, not a new notice.
 */
const beatMs = {
  kept: achievementBeatMs,
  unlock: 2000,
  firstKind: 2200,
} as const

/**
 * The strip connected to the mock store and the router. It runs the beats after a record is
 * kept: 残しました (ink stamp) → しるし (red stamp pressed over it) → はじめての種類 → quiet.
 * Haptics fire when a stamp touches the strip, not when the beat changes.
 */
export function StripContainer({
  placement,
}: {
  readonly placement?: StripPlacement
}) {
  const { state, dispatch } = useMockStore()
  const router = useRouter()
  const vm = selectStrip(state)
  const phase = state.strip
  useEffect(() => {
    if (phase.type === 'idle') return
    const t = setTimeout(
      () => dispatch({ type: 'stripNext' }),
      beatMs[phase.type],
    )
    return () => clearTimeout(t)
  }, [phase, dispatch])
  return (
    <Strip
      vm={vm}
      placement={placement}
      onPress={() => router.push('/sheet')}
      onCamera={() => router.push('/camera')}
      onCameraLong={() => {
        // The ring has filled: confirm the long press, then open 写真なしで残す.
        haptic('impactLight')
        router.push('/no-photo')
      }}
      onStampTouch={(w) =>
        haptic(w === 'shu' ? achievementMotion.haptic : keepMotion.haptic)
      }
    />
  )
}
