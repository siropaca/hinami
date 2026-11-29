import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useState } from 'react'
import { nextSubject, selectCamera } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { CameraScreen } from '../../screens/record/CameraScreen'
import { openOsSettings } from './nav'

/**
 * HINAMI's camera, opened from the strip's camera button (or 品を足す). The shutter keeps the
 * record and returns to the screen the record was started from. ?denied=1 shows the camera
 * without permission, ?locked=1 the camera opened from the lock screen.
 */
export default function CameraRoute() {
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const params = useLocalSearchParams<{ denied?: string; locked?: string }>()
  const locked = params.locked === '1'
  const [lockedKept, setLockedKept] = useState(false)
  const vm = selectCamera(state, {
    permission: params.denied === '1' ? 'denied' : 'granted',
    locked,
    lockedKept,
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
          const s = nextSubject(state)
          // The record is made at the shutter. The mock dispatches once the shot has flown
          // into the strip, so the ink stamp is pressed in view.
          dispatch({
            type: 'keep',
            photoId: s.photo,
            kindId: s.kindId,
            name: s.name,
          })
          if (locked) setLockedKept(true)
          else router.back()
        }}
        onLibrary={() => router.push('/picker')}
        onNoPhoto={() => router.replace('/no-photo')}
        onSettings={openOsSettings}
      />
    </>
  )
}
