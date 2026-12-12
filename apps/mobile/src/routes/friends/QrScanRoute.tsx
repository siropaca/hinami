import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import {
  currentFriends,
  isMockNewFriendAdded,
  mockNewFriend,
  selectQrScan,
  shouldAskShare,
} from '../../mock/friends'
import { useMockStore } from '../../mock/store'
import { QrScanScreen } from '../../screens/friends/QrScanScreen'
import type { QrScanPhase, ShareChoice } from '../../screens/friends/types'
import { useSettings } from '../settings/store'
import { friendsDispatch, useFriendsLocal } from './store'

/** How long the mock camera takes to "read" the code in the viewfinder. */
const readAfterMs = 1600

/**
 * QR コードを読み取る (always dark, covering everything). The mock reads the code on the
 * friend's phone in the viewfinder after a moment.
 */
export default function QrScanRoute() {
  const router = useRouter()
  // Opened from QR コードを見せる (読み取る側になる): that page is under the camera.
  const { from } = useLocalSearchParams<{ from?: 'show' }>()
  const { state } = useMockStore()
  const local = useFriendsLocal()
  const { settings, dispatch: settingsDispatch } = useSettings()
  const [phase, setPhase] = useState<QrScanPhase>('scanning')
  // The question after becoming friends: undefined when it is not asked this time.
  const [share, setShare] = useState<{ answer?: ShareChoice }>()
  const [first] = useState(() => currentFriends(local).length === 0)
  const already = isMockNewFriendAdded(local)
  useEffect(() => {
    if (phase !== 'scanning') return
    const t = setTimeout(
      () => setPhase(already ? 'already' : 'found'),
      readAfterMs,
    )
    return () => clearTimeout(t)
  }, [phase, already])
  return (
    <>
      <Stack.Screen
        options={{ presentation: 'fullScreenModal', animation: 'fade' }}
      />
      <StatusBar style="light" />
      <QrScanScreen
        vm={selectQrScan(state, phase, first, share)}
        onClose={() => router.back()}
        onBefriend={() => {
          if (shouldAskShare(local, settings.shareDefault)) {
            setShare({})
            friendsDispatch({ type: 'askShare' })
          }
          friendsDispatch({ type: 'addFriend', friend: mockNewFriend })
          setPhase('done')
        }}
        onShare={(answer) => {
          settingsDispatch({ type: 'setShareDefault', value: answer })
          setShare({ answer })
        }}
        onRetry={() => setPhase('scanning')}
        onShowMine={() => {
          // QR コードを見せる is a page of the friends tab: close the camera, then open it (or
          // only close, when the camera was opened from it).
          router.back()
          if (from !== 'show') router.push('/qr-show')
        }}
      />
    </>
  )
}
