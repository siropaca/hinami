import { useRouter } from 'expo-router'
import { selectTaste } from '../mock/selectors'
import { useMockStore } from '../mock/store'
import { TasteScreen } from '../screens/TasteScreen'

/** 好み, connected to the mock store. */
export default function TasteRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  return (
    <TasteScreen
      vm={selectTaste(state)}
      onAchievements={() => router.push('/achievements')}
      onKind={(kindId) =>
        router.push({ pathname: '/kind/[id]', params: { id: kindId } })
      }
    />
  )
}
