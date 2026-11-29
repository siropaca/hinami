import { useRouter } from 'expo-router'
import { selectThreads } from '../../mock/friends'
import { useMockStore } from '../../mock/store'
import { ThreadsScreen } from '../../screens/friends/ThreadsScreen'
import { useFriendsLocal } from './store'

/** メッセージ (the thread list), connected to the mock. */
export default function ThreadsRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const local = useFriendsLocal()
  return (
    <ThreadsScreen
      vm={selectThreads(state, local)}
      onBack={() => router.back()}
      onOpen={(id) => router.push({ pathname: '/thread/[id]', params: { id } })}
    />
  )
}
