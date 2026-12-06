import { Stack, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../../components/Sheet'
import { photos } from '../../mock/photos'
import { lastKeptId, readingOf } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { ConsentScreen } from '../../screens/onboarding/ConsentScreen'
import { updateEdit } from '../record/draft'
import { useSettings } from '../settings/store'

/**
 * 写真を AI に送る同意, as a sheet opened right after the first record is kept (the camera
 * opens it). The photo just taken is the example. 続ける agrees to sending photos and to using
 * corrections to improve the judging, and the record kept before the answer is read now (the
 * mock fills in its kind and name); 送らずに続ける agrees to neither; with × nothing is decided,
 * the record keeps its kind for later, and the next shot asks again.
 */
export default function ConsentRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const { dispatch } = useSettings()
  const itemId = lastKeptId(state)
  const photoId = state.items.find((i) => i.id === itemId)?.photoId
  return (
    <>
      <Stack.Screen options={sheetOptions([1])} />
      <SheetFrame detent={0.94} onClose={() => router.back()}>
        <ConsentScreen
          photo={photoId ? photos[photoId] : undefined}
          onClose={() => router.back()}
          onAgree={() => {
            dispatch({
              type: 'setConsent',
              answers: { sendToAI: true, improve: true },
            })
            const read = readingOf(photoId)
            if (itemId && read) updateEdit(`item:${itemId}`, { read })
            router.back()
          }}
          onDecline={() => {
            dispatch({
              type: 'setConsent',
              answers: { sendToAI: false, improve: false },
            })
            router.back()
          }}
        />
      </SheetFrame>
    </>
  )
}
