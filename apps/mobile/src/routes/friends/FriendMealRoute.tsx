import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect } from 'react'
import { selectFriendMeal } from '../../mock/friends'
import { useMockStore } from '../../mock/store'
import { FriendMealScreen } from '../../screens/friends/FriendMealScreen'
import { Gone } from './Gone'
import { sealTouchHaptic } from './haptics'
import { friendsDispatch, useFriendsLocal } from './store'

/** 友だちの食事, connected to the mock. Opening it counts as seen (the tab badge goes down). */
export default function FriendMealRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const local = useFriendsLocal()
  const vm = selectFriendMeal(state, local, id)
  const seen = state.seenFriendMeals.includes(id)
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
      onBack={() => router.back()}
      onMore={() =>
        router.push({
          pathname: '/friend-report',
          params: { type: 'meal', id },
        })
      }
      onStamp={(stamp) =>
        friendsDispatch({
          type: 'send',
          friendId: vm.friendId,
          at: state.now,
          stamp,
          ref,
        })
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
