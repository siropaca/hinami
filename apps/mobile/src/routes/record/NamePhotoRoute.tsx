import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { selectNamePhotoCamera } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { CameraScreen } from '../../screens/record/CameraScreen'
import { NotFound } from '../NotFound'
import { editOf, updateEdit, useRecordDraft } from './draft'
import { openOsSettings, useTarget } from './nav'

/**
 * 名前を読む写真を撮る: the second photo of an item (label, tag, package). The item stays one.
 * ?retake=1 is the confirm card's 撮り直す (the mock keeps the photo it has).
 */
export default function NamePhotoRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const draft = useRecordDraft()
  const t = useTarget()
  const { retake } = useLocalSearchParams<{ retake?: string }>()
  if (!t) return <NotFound />
  const edit = editOf(draft, t.key)
  const cam = selectNamePhotoCamera(state, t.target, edit)
  const vm =
    retake === '1'
      ? {
          ...cam,
          mode: 'item' as const,
          join: { label: '撮り直し', title: cam.forName, thumbs: [] },
          forName: undefined,
        }
      : cam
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
        onShutter={() => {
          // The preview stands for the label being shot (photo ids are the mock keys).
          if (retake !== '1') updateEdit(t.key, { namePhoto: cam.preview.id })
          router.back()
        }}
      />
    </>
  )
}
