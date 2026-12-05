import {
  router as appRouter,
  Stack,
  useLocalSearchParams,
  useRouter,
} from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useState } from 'react'
import { placeAtKey, withSeasonRecords } from '../../mock/days'
import { selectCamera, shutterKeepAction } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { CameraScreen } from '../../screens/record/CameraScreen'
import { useSettings } from '../settings/store'
import { openOsSettings } from './nav'

/**
 * The consent sheet opens this long after the first shot has landed, once the ink date stamp
 * has been pressed beside it and has dried (the sheet would cover the strip).
 */
const consentAfterMs = 1100

/**
 * HINAMI's camera, opened from the strip's camera button (or 品を足す). The shutter keeps the
 * record and returns to the screen the record was started from. Nothing is asked before the
 * first shot: until the consent to send photos to the AI is answered, the shot is kept with its
 * kind left for later, and the consent opens as a sheet right after it has landed in the strip.
 * ?denied=1 shows the camera without permission, ?locked=1 the camera opened from the lock
 * screen, ?place= the camera opened from ここで残す on その場所の食事 (what is kept goes to a
 * meal at that place).
 */
export default function CameraRoute() {
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const { settings } = useSettings()
  const consented = settings.sendToAI !== undefined
  const params = useLocalSearchParams<{
    denied?: string
    locked?: string
    place?: string
  }>()
  const locked = params.locked === '1'
  const [lockedKept, setLockedKept] = useState(false)
  const place = params.place
    ? placeAtKey(withSeasonRecords(state), params.place)
    : undefined
  const vm = selectCamera(state, {
    permission: params.denied === '1' ? 'denied' : 'granted',
    locked,
    lockedKept,
    place,
  })
  return (
    <>
      <Stack.Screen
        options={{
          presentation: 'transparentModal',
          animation: 'fade',
          contentStyle: { backgroundColor: 'transparent' },
        }}
      />
      <StatusBar style="light" />
      <CameraScreen
        vm={vm}
        flyToStrip={!locked}
        onClose={() => router.back()}
        onShutter={() => {
          // The record is made at the shutter. The mock dispatches once the shot has flown
          // into the strip, so the ink stamp is pressed in view.
          dispatch(shutterKeepAction(state, consented, place))
          if (locked) {
            setLockedKept(true)
            return
          }
          router.back()
          if (!consented)
            // This screen is gone by then, so the app-wide router opens the sheet.
            setTimeout(() => appRouter.push('/consent'), consentAfterMs)
        }}
        onLibrary={() => router.push('/picker')}
        onNoPhoto={() => router.replace('/no-photo')}
        onSettings={openOsSettings}
      />
    </>
  )
}
