import { Stack, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../components/Sheet'
import { selectMealSheet } from '../mock/selectors'
import { useMockStore } from '../mock/store'
import { MealSheet } from '../screens/MealSheet'
import { NotFound } from './NotFound'
import { startRecord } from './record/nav'

/** いまの食事のシート, opened from the strip. */
export default function SheetRoute() {
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const vm = selectMealSheet(state)
  const editItem = (id: string) => {
    router.back()
    router.push({ pathname: '/confirm/[id]', params: { id } })
  }
  return (
    <>
      <Stack.Screen options={sheetOptions([0.62, 1])} />
      <SheetFrame detent={0.62} onClose={() => router.back()}>
        {vm ? (
          <MealSheet
            vm={vm}
            onEditItem={editItem}
            onOpenMeal={(id) => {
              router.back()
              router.push({ pathname: '/meal/[id]', params: { id } })
            }}
            onPrevious={(id) => {
              router.back()
              router.push({ pathname: '/previous/[id]', params: { id } })
            }}
            // 編集する opens the whole meal on the record form; a print opens its item's 確認カード.
            onEdit={() => {
              router.back()
              if (vm)
                router.push({
                  pathname: '/meal-edit/[id]',
                  params: { id: vm.mealId },
                })
            }}
            // いまの食事 shoots at once (the camera joins it); 前の食事's way adds to that meal.
            onAddItem={(way) => {
              router.back()
              if (vm)
                startRecord(router, way, vm.current ? {} : { meal: vm.mealId })
            }}
            onUndo={() => {
              dispatch({ type: 'undoLast' })
              router.back()
            }}
          />
        ) : (
          <NotFound />
        )}
      </SheetFrame>
    </>
  )
}
