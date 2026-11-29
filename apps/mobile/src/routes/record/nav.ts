import { useLocalSearchParams } from 'expo-router'
import { Linking, Platform } from 'react-native'
import { parseTarget, type RecordTarget, targetKey } from '../../mock/record'

/** Opens HINAMI's page in the OS settings (permissions live there; settings.md). */
export function openOsSettings() {
  if (Platform.OS === 'web') return
  Linking.openSettings().catch(() => undefined)
}

/**
 * Reads the record a sheet edits from the route's ?target= parameter.
 * @returns The target and its draft key, or undefined.
 */
export function useTarget(): { target: RecordTarget; key: string } | undefined {
  const { target } = useLocalSearchParams<{ target?: string }>()
  const t = parseTarget(target)
  return t ? { target: t, key: targetKey(t) } : undefined
}
