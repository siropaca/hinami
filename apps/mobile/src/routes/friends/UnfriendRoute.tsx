import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { fitDetent, SheetFrame, sheetOptions } from '../../components/Sheet'
import { selectUnfriend } from '../../mock/friends'
import { useMockStore } from '../../mock/store'
import {
  UnfriendSheet,
  type UnfriendStep,
} from '../../screens/friends/UnfriendSheet'
import { friendsDispatch, useFriendsLocal } from './store'

/** 友だちをやめる・ブロック (a sheet over the friend list, or after a report). */
export default function UnfriendRoute() {
  const { id, step } = useLocalSearchParams<{
    id: string
    step?: UnfriendStep
  }>()
  const router = useRouter()
  const { state } = useMockStore()
  const local = useFriendsLocal()
  const vm = selectUnfriend(state, local, id)
  return (
    <>
      <Stack.Screen options={sheetOptions(fitDetent)} />
      <SheetFrame detent={fitDetent} onClose={() => router.back()}>
        {vm ? (
          <UnfriendSheet
            vm={vm}
            initialStep={step}
            onUnfriend={() => {
              friendsDispatch({ type: 'unfriend', friendId: id })
              router.back()
            }}
            onBlock={() => {
              friendsDispatch({ type: 'block', friendId: id })
              router.back()
            }}
            onClose={() => router.back()}
          />
        ) : null}
      </SheetFrame>
    </>
  )
}
