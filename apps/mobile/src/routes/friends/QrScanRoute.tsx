import { Stack, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import {
  currentFriends,
  isMockNewFriendAdded,
  mockNewFriend,
  selectQrScan,
} from '../../mock/friends'
import { QrScanScreen } from '../../screens/friends/QrScanScreen'
import type { QrScanPhase } from '../../screens/friends/types'
import { friendsDispatch, useFriendsLocal } from './store'

/** How long the mock camera takes to "read" the code in the viewfinder. */
const readAfterMs = 1600

/**
 * QR コードを読み取る (always dark, covering everything). The mock reads the code on the
 * friend's phone in the viewfinder after a moment.
 */
export default function QrScanRoute() {
  const router = useRouter()
  const local = useFriendsLocal()
  const [phase, setPhase] = useState<QrScanPhase>('scanning')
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
        vm={selectQrScan(local, phase, first)}
        onClose={() => router.back()}
        onBefriend={() => {
          friendsDispatch({ type: 'addFriend', friend: mockNewFriend })
          setPhase('done')
        }}
        onRetry={() => setPhase('scanning')}
        onShowMine={() => router.replace('/qr-show')}
      />
    </>
  )
}
