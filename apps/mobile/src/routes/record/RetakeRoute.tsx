import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { selectRetakeCamera } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { CameraScreen } from '../../screens/record/CameraScreen'
import { NotFound } from '../NotFound'
import { editOf, useRecordDraft } from './draft'
import { openOsSettings } from './nav'

/**
 * 撮り直す on the confirm card of a kept item: the camera, its pill naming the item. The mock
 * keeps the photo the item has.
 */
export default function RetakeRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const draft = useRecordDraft()
  const { id } = useLocalSearchParams<{ id: string }>()
  const vm = selectRetakeCamera(state, id, editOf(draft, `item:${id}`))
  if (!vm) return <NotFound />
  return (
    <>
      <Stack.Screen
        options={{
          presentation: 'fullScreenModal',
          animation: 'fade',
        }}
      />
      <StatusBar style="light" />
      <CameraScreen
        vm={vm}
        flyToStrip={false}
        onClose={() => router.back()}
        onSettings={openOsSettings}
        onLibrary={() => router.back()}
        onShutter={() => router.back()}
      />
    </>
  )
}
