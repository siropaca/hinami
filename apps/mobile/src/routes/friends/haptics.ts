import * as Haptics from 'expo-haptics'
import { Platform } from 'react-native'

/**
 * The haptic of a reaction seal touching the paper: light, like the ink date stamp (a reaction
 * is an ink seal of the same weight). Skipped on web.
 */
export function sealTouchHaptic(): void {
  if (Platform.OS === 'web') return
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined)
}
