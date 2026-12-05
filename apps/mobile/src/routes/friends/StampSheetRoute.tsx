import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../../components/Sheet'
import { selectFriendMeal } from '../../mock/friends'
import { useMockStore } from '../../mock/store'
import { StampSheet } from '../../screens/friends/StampSheet'
import { sealTouchHaptic } from './haptics'
import { sendStamp, useFriendsLocal } from './store'

/** ほかのスタンプ, opened from 友だちの食事 (the id is the friend's meal). */
export default function StampSheetRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { state } = useMockStore()
  const vm = selectFriendMeal(state, useFriendsLocal(), id)
  return (
    <>
      <Stack.Screen options={sheetOptions([0.7, 1])} />
      <SheetFrame detent={0.7} onClose={() => router.back()}>
        <StampSheet
          onPick={(stamp) => {
            if (vm) sendStamp(vm, state.now, stamp)
            router.back()
          }}
          onStampTouch={sealTouchHaptic}
          onClose={() => router.back()}
        />
      </SheetFrame>
    </>
  )
}
