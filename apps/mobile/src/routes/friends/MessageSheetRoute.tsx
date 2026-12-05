import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { Platform } from 'react-native'
import { SheetFrame, sheetOptions } from '../../components/Sheet'
import { selectMessageSheet } from '../../mock/friends'
import { useMockStore } from '../../mock/store'
import { MessageSheet } from '../../screens/friends/MessageSheet'
import { friendsDispatch, useFriendsLocal } from './store'

/** The browser's clipboard, where the mock runs on the web. */
interface WebClipboard {
  readonly navigator?: {
    readonly clipboard?: { readonly writeText: (t: string) => Promise<void> }
  }
}

/**
 * Copies words. The web mock uses the browser's clipboard; the app will use the OS pasteboard
 * (expo-clipboard, to be added with the app).
 * @param text - What to copy.
 */
function copy(text: string): void {
  if (Platform.OS !== 'web') return
  ;(globalThis as WebClipboard).navigator?.clipboard
    ?.writeText(text)
    .catch(() => undefined)
}

/** The … sheet of one of the friend's messages (also opened by a long press on it). */
export default function MessageSheetRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { state } = useMockStore()
  const vm = selectMessageSheet(state, useFriendsLocal(), id)
  // Low for コピー and 通報する; as tall as the report sheet once it goes on to the reasons.
  const [reporting, setReporting] = useState(false)
  const detent = reporting ? 0.78 : 0.4
  return (
    <>
      <Stack.Screen options={sheetOptions([detent, 1])} />
      <SheetFrame detent={detent} onClose={() => router.back()}>
        {vm ? (
          <MessageSheet
            vm={vm}
            onCopy={(text) => {
              copy(text)
              router.back()
            }}
            onReportStart={() => setReporting(true)}
            // Production sends the reason and the message to HINAMI's review queue.
            onReport={() => friendsDispatch({ type: 'report', id })}
            onBlock={() =>
              router.replace({
                pathname: '/friend-unfriend/[id]',
                params: { id: vm.report.friendId, step: 'block' },
              })
            }
            onClose={() => router.back()}
          />
        ) : null}
      </SheetFrame>
    </>
  )
}
