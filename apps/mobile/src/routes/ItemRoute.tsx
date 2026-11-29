import { useLocalSearchParams, useRouter } from 'expo-router'
import { selectItem } from '../mock/selectors'
import { useMockStore } from '../mock/store'
import { ItemScreen } from '../screens/ItemScreen'
import { NotFound } from './NotFound'

/** 品の画面, connected to the mock store. */
export default function ItemRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const vm = selectItem(state, id)
  if (!vm) return <NotFound />
  return (
    <ItemScreen
      vm={vm}
      onBack={() => router.back()}
      onEdit={() =>
        router.push({ pathname: '/confirm/[id]', params: { id: vm.id } })
      }
      onFeeling={(feeling) =>
        dispatch({ type: 'setFeeling', itemId: vm.id, feeling })
      }
      onKind={(kindId) =>
        router.push({ pathname: '/kind/[id]', params: { id: kindId } })
      }
      onMeal={(mealId) =>
        router.push({ pathname: '/meal/[id]', params: { id: mealId } })
      }
      onItem={(itemId) =>
        router.push({ pathname: '/item/[id]', params: { id: itemId } })
      }
    />
  )
}
