import type { useRouter } from 'expo-router'
import type { MealFocus } from '../screens/types'

/**
 * Opens 食事の詳細: at its top, at an item (as from a kind's page), or at the meal's own photos
 * (?photo=), when a print of a meal's row on 日々, その日の記録 or その場所の食事 was pressed.
 * @param router - The router.
 * @param mealId - The meal.
 * @param at - The print pressed, if any.
 */
export function openMeal(
  router: ReturnType<typeof useRouter>,
  mealId: string,
  at?: MealFocus,
) {
  if (at && 'itemId' in at)
    router.push({ pathname: '/item/[id]', params: { id: at.itemId } })
  else if (at)
    router.push({
      pathname: '/meal/[id]',
      params: { id: mealId, photo: at.mealPhotoId },
    })
  else router.push({ pathname: '/meal/[id]', params: { id: mealId } })
}
