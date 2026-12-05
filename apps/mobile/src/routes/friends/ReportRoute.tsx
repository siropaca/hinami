import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../../components/Sheet'
import { selectReport } from '../../mock/friends'
import { useMockStore } from '../../mock/store'
import { ReportSheet } from '../../screens/friends/ReportSheet'
import type { ReportTarget } from '../../screens/friends/types'
import { friendsDispatch, useFriendsLocal } from './store'

/**
 * Reads the report target from the route.
 * @param type - meal | message.
 * @param id - Meal or message id.
 * @returns The target.
 */
function targetOf(type: string | undefined, id: string): ReportTarget {
  if (type === 'message') return { type: 'message', id }
  return { type: 'meal', id }
}

/** 通報 (a sheet over a friend's meal; a message is reported from its own … sheet). */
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
            // Production sends the reason and the content to HINAMI's review queue.
            onReport={() => friendsDispatch({ type: 'report', id: target.id })}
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
