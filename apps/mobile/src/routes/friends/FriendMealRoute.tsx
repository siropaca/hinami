import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { selectFriendMeal } from '../../mock/friends'
import { useMockStore } from '../../mock/store'
import { FriendMealScreen } from '../../screens/friends/FriendMealScreen'
import type { StampBurstSignal } from '../../screens/friends/StampBurst'
import { Gone } from './Gone'
import { sealTouchHaptic } from './haptics'
import {
  friendsDispatch,
  onStampSent,
  sendStamp,
  useFriendsLocal,
} from './store'

/**
 * 友だちの食事, connected to the mock. Opening it counts as seen (the tab badge goes down). Opened
 * at a print (?item=, pressed in the feed), it scrolls there.
 */
export default function FriendMealRoute() {
  const { id, item } = useLocalSearchParams<{ id: string; item?: string }>()
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const local = useFriendsLocal()
  const vm = selectFriendMeal(state, local, id)
  const seen = state.seenFriendMeals.includes(id)
  // Every stamp sent to this meal (from the row or the sheet) plays a burst.
  const [burst, setBurst] = useState<StampBurstSignal | undefined>(undefined)
  useEffect(
    () =>
      onStampSent((mealId, stamp) => {
        if (mealId === id) setBurst((b) => ({ stamp, n: (b?.n ?? 0) + 1 }))
      }),
    [id],
  )
  useEffect(() => {
    if (!seen) dispatch({ type: 'seeFriendMeal', id })
  }, [seen, id, dispatch])
  if (!vm) {
    return (
      <Gone
        message="この食事は、表示していません。通報したか、シェアが止められた食事かもしれません。"
        onBack={() => router.back()}
      />
    )
  }
  const ref = { type: 'friendMeal', id: vm.id } as const
  return (
    <FriendMealScreen
      vm={vm}
      focusKey={item}
      burst={burst}
      onBack={() => router.back()}
      onMore={() =>
        router.push({
          pathname: '/friend-report',
          params: { type: 'meal', id },
        })
      }
      onStamp={(stamp) => sendStamp(vm, state.now, stamp)}
      onMoreStamps={() =>
        router.push({ pathname: '/stamps/[id]', params: { id: vm.id } })
      }
      onStampTouch={sealTouchHaptic}
      onMessage={(text) =>
        friendsDispatch({
          type: 'send',
          friendId: vm.friendId,
          at: state.now,
          text,
          ref,
        })
      }
      onThread={() =>
        router.push({ pathname: '/thread/[id]', params: { id: vm.friendId } })
      }
    />
  )
}
