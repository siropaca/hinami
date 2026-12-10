import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useState } from 'react'
import { placeAtKey, withSeasonRecords } from '../../mock/days'
import { selectCamera, shutterKeepAction } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { CameraScreen } from '../../screens/record/CameraScreen'
import { useSettings } from '../settings/store'
import { openOsSettings } from './nav'

/**
 * HINAMI's camera, opened from the strip's camera button (or 品を足す). The shutter keeps the
 * record and returns to the screen the record was started from. Nothing is asked before the
 * first shot: sending photos to the AI was agreed on ようこそ, so even the first is judged at once.
 * With 写真を AI に送る off in 設定, the shot is kept with its kind left to be chosen by hand.
 * ?denied=1 shows the camera without permission, ?locked=1 the camera opened from the lock
 * screen, ?place= the camera opened from ここで残す on その場所の食事 (what is kept goes to a
 * meal at that place).
 */
export default function CameraRoute() {
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const { settings } = useSettings()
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
          dispatch(shutterKeepAction(state, settings.sendToAI, place))
          if (locked) {
            setLockedKept(true)
            return
          }
          router.back()
        }}
        onLibrary={() => router.push('/picker')}
        onNoPhoto={() => router.replace('/no-photo')}
        onSettings={openOsSettings}
      />
    </>
  )
}
