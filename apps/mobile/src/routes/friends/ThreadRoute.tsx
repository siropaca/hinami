import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect } from 'react'
import { selectThread } from '../../mock/friends'
import { useMockStore } from '../../mock/store'
import { ThreadScreen } from '../../screens/friends/ThreadScreen'
import { Gone } from './Gone'
import { friendsDispatch, useFriendsLocal } from './store'

/** The thread with one friend, connected to the mock. Opening it marks it read. */
export default function ThreadRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { state } = useMockStore()
  const local = useFriendsLocal()
  const vm = selectThread(state, local, id)
  const count = vm?.entries.length ?? 0
  useEffect(() => {
    if (count > 0)
      friendsDispatch({ type: 'readThread', friendId: id, at: state.now })
  }, [count, id, state.now])
  if (!vm) {
    return (
      <Gone
        message="このやりとりは、表示できません。友だちをやめた人とのやりとりは見えなくなります。"
        onBack={() => router.back()}
      />
    )
  }
  return (
    <ThreadScreen
      vm={vm}
      onBack={() => router.back()}
      onMore={() =>
        router.push({
          pathname: '/friend-report',
          params: { type: 'thread', id },
        })
      }
      onReport={(messageId) =>
        router.push({
          pathname: '/friend-report',
          params: { type: 'message', id: messageId },
        })
      }
      onSend={(text) =>
        friendsDispatch({ type: 'send', friendId: id, at: state.now, text })
      }
      onRef={(ref) =>
        ref.type === 'friendMeal'
          ? router.push({
              pathname: '/friend-meal/[id]',
              params: { id: ref.id },
            })
          : router.push({ pathname: '/meal/[id]', params: { id: ref.id } })
      }
    />
  )
}
