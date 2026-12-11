import { useLocalSearchParams, type useRouter } from 'expo-router'
import { Linking, Platform } from 'react-native'
import { parseTarget, type RecordTarget, targetKey } from '../../mock/record'
import type { RecordWay } from '../../screens/record/AddMenu'

/** Where each way to record opens. */
const wayPaths = {
  shoot: '/camera',
  pick: '/picker',
  noPhoto: '/record-form',
} as const

/**
 * Opens a way to record: the camera, the photo picker, or the record form (写真なしで記録).
 * @param router - The router.
 * @param way - Which one.
 * @param opts - The place key chosen before (ここで記録), and whether this replaces the screen
 *   (the ＋ menu, which closes as it opens one).
 */
export function startRecord(
  router: ReturnType<typeof useRouter>,
  way: RecordWay,
  opts: { readonly place?: string; readonly replace?: boolean } = {},
) {
  const href = opts.place
    ? { pathname: wayPaths[way], params: { place: opts.place } }
    : wayPaths[way]
  if (opts.replace) router.replace(href)
  else router.push(href)
}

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
