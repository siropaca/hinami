import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { useMockStore } from '../mock/store'
import { achievementIdOfStamp, selectKindPageView } from '../mock/taste'
import { KindPageScreen } from '../screens/KindPageScreen'

/** 種類のページ, connected to the mock store. */
export default function KindRoute() {
  const { id, sub: initialSub } = useLocalSearchParams<{
    id: string
    sub?: string
  }>()
  const router = useRouter()
  const { state } = useMockStore()
  const [sub, setSub] = useState<string | undefined>(initialSub)
  return (
    <KindPageScreen
      vm={selectKindPageView(state, id, sub)}
      sub={sub}
      onSub={setSub}
      showLater
      onBack={() => router.back()}
      onItem={(itemId) =>
        router.push({ pathname: '/item/[id]', params: { id: itemId } })
      }
      onCompare={() =>
        router.push({ pathname: '/compare/[kind]', params: { kind: id } })
      }
      onPending={() =>
        router.push({ pathname: '/pending/[kind]', params: { kind: id } })
      }
      onStamp={(stampId) => {
        const achievement = achievementIdOfStamp(state, stampId)
        if (achievement)
          router.push({
            pathname: '/achievement/[id]',
            params: { id: achievement },
          })
      }}
    />
  )
}
