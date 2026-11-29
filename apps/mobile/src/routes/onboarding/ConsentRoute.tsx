import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { photos } from '../../mock/photos'
import { ConsentScreen } from '../../screens/onboarding/ConsentScreen'
import type { ConsentAnswers } from '../../screens/onboarding/types'
import { useSettings } from '../settings/store'

/**
 * 写真を AI に送る同意 and 判定の改善に使うか, as a full-screen cover. Asked once, before the first
 * photo is sent: the record area opens it on the first press of the camera button, before the
 * OS asks for the camera (`/consent?next=camera`, then the camera opens in its place). Answers
 * start empty every time it is shown.
 */
export default function ConsentRoute() {
  const router = useRouter()
  const { next } = useLocalSearchParams<{ next?: string }>()
  const { dispatch } = useSettings()
  const [answers, setAnswers] = useState<ConsentAnswers>({})
  return (
    <>
      <Stack.Screen
        options={{ presentation: 'fullScreenModal', gestureEnabled: false }}
      />
      <ConsentScreen
        answers={answers}
        onAnswer={setAnswers}
        photo={photos.coffee3}
        onClose={() => router.back()}
        onDone={() => {
          dispatch({ type: 'setConsent', answers })
          if (next === 'camera') router.replace('/camera')
          else router.back()
        }}
      />
    </>
  )
}
