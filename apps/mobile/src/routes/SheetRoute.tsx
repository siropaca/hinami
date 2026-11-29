import { Stack, useRouter } from 'expo-router'
import { selectMealSheet } from '../mock/selectors'
import { useMockStore } from '../mock/store'
import { MealSheet } from '../screens/MealSheet'
import { NotFound } from './NotFound'

/** いまの食事のシート, opened from the strip. */
export default function SheetRoute() {
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const vm = selectMealSheet(state)
  return (
    <>
      <Stack.Screen
        options={{
          presentation: 'formSheet',
          sheetAllowedDetents: [0.62, 1],
          sheetGrabberVisible: true,
          sheetCornerRadius: 28,
        }}
      />
      {vm ? (
        <MealSheet
          vm={vm}
          onOpenMeal={(id) => {
            router.back()
            router.push({ pathname: '/meal/[id]', params: { id } })
          }}
          onPrevious={(id) => {
            router.back()
            router.push({ pathname: '/item/[id]', params: { id } })
          }}
          onEdit={() => {
            router.back()
            router.push({ pathname: '/meal/[id]', params: { id: vm.mealId } })
          }}
          onAddItem={() => {
            router.back()
            router.push('/camera')
          }}
          onUndo={() => {
            dispatch({ type: 'undoLast' })
            router.back()
          }}
        />
      ) : (
        <NotFound />
      )}
    </>
  )
}
