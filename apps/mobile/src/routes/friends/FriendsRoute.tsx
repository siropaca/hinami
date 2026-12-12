import { useRouter } from 'expo-router'
import { selectFriendsTab } from '../../mock/friends'
import { useMockStore } from '../../mock/store'
import { FriendsScreen } from '../../screens/friends/FriendsScreen'
import { openQr } from './qr'
import { useFriendsLocal } from './store'

/** 友だち (the tab), connected to the mock. */
export default function FriendsRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const local = useFriendsLocal()
  return (
    <FriendsScreen
      vm={selectFriendsTab(state, local)}
      onOpenMeal={(id, item) =>
        router.push({
          pathname: '/friend-meal/[id]',
          params: item ? { id, item } : { id },
        })
      }
      onThreads={() => router.push('/threads')}
      onFriendList={() => router.push('/friend-list')}
      onShowQr={() => openQr(router, local, 'show')}
      onScanQr={() => openQr(router, local, 'scan')}
    />
  )
}
