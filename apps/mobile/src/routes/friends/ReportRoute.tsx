import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../../components/Sheet'
import { selectReport } from '../../mock/friends'
import { useMockStore } from '../../mock/store'
import { ReportSheet } from '../../screens/friends/ReportSheet'
import type { ReportTarget } from '../../screens/friends/types'
import { friendsDispatch, useFriendsLocal } from './store'

/**
 * Reads the report target from the route.
 * @param type - meal | message | thread.
 * @param id - Meal, message or friend id.
 * @returns The target.
 */
function targetOf(type: string | undefined, id: string): ReportTarget {
  if (type === 'thread') return { type: 'thread', friendId: id }
  if (type === 'message') return { type: 'message', id }
  return { type: 'meal', id }
}

/** 通報 (a sheet over a friend's meal or the thread). */
export default function ReportRoute() {
  const { type, id } = useLocalSearchParams<{ type?: string; id: string }>()
  const router = useRouter()
  const { state } = useMockStore()
  const local = useFriendsLocal()
  const target = targetOf(type, id)
  const vm = selectReport(state, local, target)
  return (
    <>
      <Stack.Screen options={sheetOptions([0.78, 1])} />
      <SheetFrame detent={0.78} onClose={() => router.back()}>
        {vm ? (
          <ReportSheet
            vm={vm}
            onReport={(_reason, messageId) => {
              // Production sends the reason and the content to HINAMI's review queue.
              const reported = target.type === 'thread' ? messageId : target.id
              if (reported) friendsDispatch({ type: 'report', id: reported })
            }}
            onBlock={() =>
              router.replace({
                pathname: '/friend-unfriend/[id]',
                params: { id: vm.friendId, step: 'block' },
              })
            }
            onClose={() => router.back()}
          />
        ) : null}
      </SheetFrame>
    </>
  )
}
