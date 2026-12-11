import { Stack, useRouter } from 'expo-router'
import { AddMenuOverlay } from '../../screens/record/AddMenu'
import { startRecord } from './nav'

/**
 * The strip's ＋ menu (a stand-in for the OS menu on the button): 写真を撮る, 写真を選択,
 * 写真なしで記録. Choosing one takes this layer's place; a press anywhere else closes it.
 */
export default function AddMenuRoute() {
  const router = useRouter()
  return (
    <>
      <Stack.Screen
        options={{
          presentation: 'transparentModal',
          animation: 'none',
          contentStyle: { backgroundColor: 'transparent' },
        }}
      />
      <AddMenuOverlay
        onClose={() => router.back()}
        onShoot={() => startRecord(router, 'shoot', { replace: true })}
        onPick={() => startRecord(router, 'pick', { replace: true })}
        onNoPhoto={() => startRecord(router, 'noPhoto', { replace: true })}
      />
    </>
  )
}
