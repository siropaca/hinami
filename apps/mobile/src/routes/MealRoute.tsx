import { useLocalSearchParams, useRouter } from 'expo-router'
import { selectMeal } from '../mock/selectors'
import { useMockStore } from '../mock/store'
import { MealScreen } from '../screens/MealScreen'
import { NotFound } from './NotFound'

/**
 * 食事の詳細, connected to the mock store. Opened at an item (?item=), it scrolls there: that is
 * how an item opens from a kind's page, a ranking, これまでの記録 (前にも) or search.
 */
export default function MealRoute() {
  const { id, item } = useLocalSearchParams<{ id: string; item?: string }>()
  return <MealAt mealId={id} focusItemId={item} />
}

/**
 * 食事の詳細 of a meal, opened at one of its items or at its top.
 * @returns The screen.
 */
export function MealAt({
  mealId,
  focusItemId,
}: {
  readonly mealId: string
  readonly focusItemId?: string
}) {
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const vm = selectMeal(state, mealId)
  if (!vm) return <NotFound />
  return (
    <MealScreen
      vm={vm}
      focusItemId={focusItemId}
      onBack={() => router.back()}
      onMore={() =>
        router.push({ pathname: '/meal-actions/[id]', params: { id: vm.id } })
      }
      onItemMore={(itemId) =>
        router.push({ pathname: '/item-actions/[id]', params: { id: itemId } })
      }
      onFeeling={(itemId, feeling) =>
        dispatch({ type: 'setFeeling', itemId, feeling })
      }
      onPrevious={(itemId) =>
        router.push({ pathname: '/previous/[id]', params: { id: itemId } })
      }
      onPhoto={(photoId) =>
        router.push({ pathname: '/photo/[id]', params: { id: photoId } })
      }
    />
  )
}
