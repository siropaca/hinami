import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { selectKindPage } from '../mock/selectors'
import { useMockStore } from '../mock/store'
import { KindPageScreen } from '../screens/KindPageScreen'

/** 種類の頁, connected to the mock store. */
export default function KindRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { state } = useMockStore()
  const [sub, setSub] = useState<string | undefined>()
  return (
    <KindPageScreen
      vm={selectKindPage(state, id, sub)}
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
    />
  )
}
