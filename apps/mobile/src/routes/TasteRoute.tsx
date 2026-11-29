import { useRouter } from 'expo-router'
import { useMockStore } from '../mock/store'
import { selectTasteSorted } from '../mock/taste'
import { TasteScreen } from '../screens/TasteScreen'
import { useTasteOrder } from './taste/tasteOrder'

/** 好み, connected to the mock store and the chosen order of the shelf. */
export default function TasteRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const { sort, manual } = useTasteOrder()
  return (
    <TasteScreen
      vm={selectTasteSorted(state, sort, manual)}
      onAchievements={() => router.push('/achievements')}
      onKind={(kindId) =>
        router.push({ pathname: '/kind/[id]', params: { id: kindId } })
      }
      onSort={() => router.push('/taste-sort')}
    />
  )
}
