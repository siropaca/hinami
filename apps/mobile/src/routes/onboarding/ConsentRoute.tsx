import { Stack, useRouter } from 'expo-router'
import { useState } from 'react'
import { SheetFrame, sheetOptions } from '../../components/Sheet'
import { photos } from '../../mock/photos'
import { lastKeptId, readingOf } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { ConsentScreen } from '../../screens/onboarding/ConsentScreen'
import type { ConsentAnswers } from '../../screens/onboarding/types'
import { updateEdit } from '../record/draft'
import { useSettings } from '../settings/store'

/**
 * 写真を AI に送る同意 and 判定の改善に使うか, as a sheet opened right after the first record is
 * kept (the camera opens it). The photo just taken is the example. Answers start empty every
 * time. With 送る, the record kept before the answer is read now (the mock fills in its kind and
 * name); with × nothing is decided, the record keeps its kind for later, and the next shot asks
 * again.
 */
export default function ConsentRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const { dispatch } = useSettings()
  const [answers, setAnswers] = useState<ConsentAnswers>({})
  const itemId = lastKeptId(state)
  const photoId = state.items.find((i) => i.id === itemId)?.photoId
  return (
    <>
      <Stack.Screen options={sheetOptions([1])} />
      <SheetFrame detent={0.94} onClose={() => router.back()}>
        <ConsentScreen
          answers={answers}
          onAnswer={setAnswers}
          photo={photoId ? photos[photoId] : undefined}
          onClose={() => router.back()}
          onDone={() => {
            dispatch({ type: 'setConsent', answers })
            const read = readingOf(photoId)
            if (answers.sendToAI && itemId && read)
              updateEdit(`item:${itemId}`, { read })
            router.back()
          }}
        />
      </SheetFrame>
    </>
  )
}
