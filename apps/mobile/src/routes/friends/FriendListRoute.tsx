import { useRouter } from 'expo-router'
import { selectFriendList } from '../../mock/friends'
import { useMockStore } from '../../mock/store'
import { FriendListScreen } from '../../screens/friends/FriendListScreen'
import { openQr } from './qr'
import { useFriendsLocal } from './store'

/** 友だちの一覧, connected to the mock. */
export default function FriendListRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const local = useFriendsLocal()
  return (
    <FriendListScreen
      vm={selectFriendList(state, local)}
      onBack={() => router.back()}
      onFriendMenu={(id) =>
        router.push({ pathname: '/friend-unfriend/[id]', params: { id } })
      }
      onShowQr={() => openQr(router, local, 'show')}
      onScanQr={() => openQr(router, local, 'scan')}
    />
  )
}
