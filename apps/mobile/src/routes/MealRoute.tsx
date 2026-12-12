import { useLocalSearchParams, useRouter } from 'expo-router'
import { selectMeal } from '../mock/selectors'
import { useMockStore } from '../mock/store'
import { MealScreen } from '../screens/MealScreen'
import { NotFound } from './NotFound'

/**
 * 食事の詳細, connected to the mock store. Opened at an item (?item=), it scrolls there: that is
 * how an item opens from a kind's page, a ranking, これまでの記録 (前にも) or search. Opened at a
 * meal's own photo (?photo=), it scrolls to the meal's photos: a menu pressed in a meal's row.
 */
export default function MealRoute() {
  const { id, item, photo } = useLocalSearchParams<{
    id: string
    item?: string
    photo?: string
  }>()
  return <MealAt mealId={id} focusItemId={item} focusMealPhotoId={photo} />
}

/**
 * 食事の詳細 of a meal, opened at one of its items, at its own photos, or at its top.
 * @returns The screen.
 */
export function MealAt({
  mealId,
  focusItemId,
  focusMealPhotoId,
}: {
  readonly mealId: string
  readonly focusItemId?: string
  readonly focusMealPhotoId?: string
}) {
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const vm = selectMeal(state, mealId)
  if (!vm) return <NotFound />
  return (
    <MealScreen
      vm={vm}
      focusItemId={focusItemId}
      focusMealPhotoId={focusMealPhotoId}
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
      onChooseShop={() => {
        // The place is the meal's: the sheet edits it through the meal's first item.
        const first = state.meals.find((m) => m.id === vm.id)?.itemIds[0]
        if (first)
          router.push({
            pathname: '/place',
            params: { target: `item:${first}` },
          })
      }}
      onPhoto={(photoId) =>
        router.push({ pathname: '/photo/[id]', params: { id: photoId } })
      }
    />
  )
}
