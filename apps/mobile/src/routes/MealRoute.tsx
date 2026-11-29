import { useLocalSearchParams, useRouter } from 'expo-router'
import { selectMeal } from '../mock/selectors'
import { useMockStore } from '../mock/store'
import { MealScreen } from '../screens/MealScreen'
import { NotFound } from './NotFound'

/** 食事の詳細, connected to the mock store. */
export default function MealRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const vm = selectMeal(state, id)
  if (!vm) return <NotFound />
  return (
    <MealScreen
      vm={vm}
      onBack={() => router.back()}
      onMore={() =>
        router.push({ pathname: '/meal-actions/[id]', params: { id: vm.id } })
      }
      onItem={(itemId) =>
        router.push({ pathname: '/item/[id]', params: { id: itemId } })
      }
      onFeeling={(itemId, feeling) =>
        dispatch({ type: 'setFeeling', itemId, feeling })
      }
    />
  )
}
