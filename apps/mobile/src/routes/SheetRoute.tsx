import { Stack, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../components/Sheet'
import { selectMealSheet } from '../mock/selectors'
import { useMockStore } from '../mock/store'
import { MealSheet } from '../screens/MealSheet'
import { NotFound } from './NotFound'

/** いまの食事のシート, opened from the strip. */
export default function SheetRoute() {
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const vm = selectMealSheet(state)
  // 直す opens the confirm card of the newest item (the one just kept); prints are newest first.
  const newest = vm?.thumbs[0]?.itemId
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
            onClose={() => router.back()}
            onEditItem={editItem}
            onOpenMeal={(id) => {
              router.back()
              router.push({ pathname: '/meal/[id]', params: { id } })
            }}
            onPrevious={(id) => {
              router.back()
              router.push({ pathname: '/previous/[id]', params: { id } })
            }}
            onEdit={() => {
              router.back()
              if (newest)
                router.push({
                  pathname: '/confirm/[id]',
                  params: { id: newest },
                })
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
      </SheetFrame>
    </>
  )
}
