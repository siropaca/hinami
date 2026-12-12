import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { selectNamePreview } from '../../mock/friends'
import { useMockStore } from '../../mock/store'
import { NameScreen } from '../../screens/friends/NameScreen'
import type { QrSide } from './qr'
import { friendsDispatch, useFriendsLocal } from './store'

/**
 * 名前を決める. Before the first QR code (?next=show|scan) it goes on to that QR screen;
 * opened from settings or the QR screen it only changes the name.
 */
export default function NameRoute() {
  const { next } = useLocalSearchParams<{ next?: QrSide }>()
  const router = useRouter()
  const local = useFriendsLocal()
  const { state } = useMockStore()
  const [draft, setDraft] = useState(local.myName ?? '')
  const changing = local.myName !== undefined
  return (
    <>
      <Stack.Screen options={{ presentation: 'modal' }} />
      <NameScreen
        value={draft}
        onChange={setDraft}
        changing={changing}
        preview={selectNamePreview(state)}
        onClose={() => router.back()}
        onDone={() => {
          const name = draft.trim()
          if (!name) return
          friendsDispatch({ type: 'setName', name })
          if (next === 'scan') router.replace('/qr-scan')
          else {
            router.back()
            // QR コードを見せる is a page of the friends tab, not a modal over this one.
            if (next === 'show') router.push('/qr-show')
          }
        }}
      />
    </>
  )
}
