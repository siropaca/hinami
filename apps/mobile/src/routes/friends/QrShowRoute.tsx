import type { Friend } from '@hinami/domain'
import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import {
  mockNewFriend,
  qrLifetimeSec,
  selectQrShow,
  shouldAskShare,
} from '../../mock/friends'
import { useMockStore } from '../../mock/store'
import { QrShowScreen } from '../../screens/friends/QrShowScreen'
import type { ShareChoice } from '../../screens/friends/types'
import { useSettings } from '../settings/store'
import { friendsDispatch, useFriendsLocal } from './store'

/**
 * Makes a fresh seed for a QR code.
 * @returns A seed that differs every time.
 */
function newSeed(): string {
  return `qr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * QR コードを見せる, a page of the friends tab (戻る, not ×). 読み取る側になる opens the camera over
 * it, so closing the camera comes back here. The code renews itself when it expires. In the mock, pressing the code
 * stands in for a friend reading it and pressing 友だちになる (production learns it from the
 * server and sends the push notification 友だちになりました).
 */
export default function QrShowRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const local = useFriendsLocal()
  const [seed, setSeed] = useState(newSeed)
  const [left, setLeft] = useState(qrLifetimeSec)
  const [connected, setConnected] = useState<Friend | undefined>()
  const { settings, dispatch: settingsDispatch } = useSettings()
  // The question after becoming friends: undefined when it is not asked this time.
  const [share, setShare] = useState<{ answer?: ShareChoice }>()
  useEffect(() => {
    if (connected) return
    const timer = setInterval(() => {
      setLeft((v) => {
        if (v > 1) return v - 1
        setSeed(newSeed())
        return qrLifetimeSec
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [connected])
  useEffect(() => {
    if (!local.myName)
      router.replace({ pathname: '/friend-name', params: { next: 'show' } })
  }, [local.myName, router])
  return (
    <QrShowScreen
      vm={selectQrShow(state, local, seed, left, connected, share)}
      onBack={() => router.back()}
      onScan={() =>
        router.push({ pathname: '/qr-scan', params: { from: 'show' } })
      }
      onCodePress={() => {
        if (shouldAskShare(local, settings.shareDefault)) {
          setShare({})
          friendsDispatch({ type: 'askShare' })
        }
        friendsDispatch({ type: 'addFriend', friend: mockNewFriend })
        setConnected(mockNewFriend)
      }}
      onShare={(answer) => {
        settingsDispatch({ type: 'setShareDefault', value: answer })
        setShare({ answer })
      }}
      onShowAgain={() => {
        setShare(undefined)
        setConnected(undefined)
        setSeed(newSeed())
        setLeft(qrLifetimeSec)
      }}
    />
  )
}
