import { rankMotion } from '@hinami/design'
import * as Haptics from 'expo-haptics'
import { Platform } from 'react-native'

/**
 * The haptic of a rank settling into gold (selectionAsync). Skipped on web.
 */
export function rankSettledHaptic(): void {
  if (Platform.OS === 'web' || rankMotion.haptic !== 'selection') return
  Haptics.selectionAsync().catch(() => undefined)
}
