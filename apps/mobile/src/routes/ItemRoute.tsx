import { useLocalSearchParams } from 'expo-router'
import { useMockStore } from '../mock/store'
import { MealAt } from './MealRoute'
import { NotFound } from './NotFound'

/**
 * An item opened from outside its meal (a kind's page, a ranking, 前にも, search): there is no
 * page of its own, so its meal opens at it.
 */
export default function ItemRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { state } = useMockStore()
  const item = state.items.find((i) => i.id === id)
  if (!item) return <NotFound />
  return <MealAt mealId={item.mealId} focusItemId={item.id} />
}
