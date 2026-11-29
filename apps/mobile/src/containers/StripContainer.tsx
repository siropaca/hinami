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
import { useSettings } from '../routes/settings/store'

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

/** How long each beat of the strip stays before the next one. */
const beatMs = {
  kept: achievementBeatMs + 900,
  unlock: 2000,
  firstKind: 2200,
} as const

/**
 * The strip connected to the mock store and the router. It runs the beats after a record is
 * kept: 残しました (ink stamp) → 実績を解除 (red stamp) → はじめての種類 → back to quiet.
 */
export function StripContainer({
  placement,
}: {
  readonly placement?: StripPlacement
}) {
  const { state, dispatch } = useMockStore()
  const { settings } = useSettings()
  const router = useRouter()
  const vm = selectStrip(state)
  const phase = state.strip
  useEffect(() => {
    if (phase.type === 'idle') return
    if (phase.type === 'kept') haptic(keepMotion.haptic)
    if (phase.type === 'unlock') haptic(achievementMotion.haptic)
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
      onCamera={() =>
        // The first time, ask the consent to send photos to AI before the camera (data.md).
        settings.sendToAI === undefined
          ? router.push('/consent?next=camera')
          : router.push('/camera')
      }
      onCameraLong={() => router.push('/no-photo')}
    />
  )
}
