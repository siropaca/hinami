import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../components/Sheet'
import { selectMeal } from '../mock/selectors'
import { useMockStore } from '../mock/store'
import { MealActionsSheet } from '../screens/MealActionsSheet'
import { NotFound } from './NotFound'

/** The 「…」 sheet of a meal, connected to the mock store. */
export default function MealActionsRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const vm = selectMeal(state, id)
  const first = vm?.items[0]?.id
  return (
    <>
      <Stack.Screen options={sheetOptions([0.5, 1])} />
      <SheetFrame detent={0.5} onClose={() => router.back()}>
        {vm ? (
          <MealActionsSheet
            title={vm.title}
            onEdit={() => {
              router.back()
              if (first)
                router.push({
                  pathname: '/confirm/[id]',
                  params: { id: first },
                })
            }}
            onShare={() => {
              router.back()
              router.push('/settings/share')
            }}
            onAddItem={() => {
              router.back()
              router.push('/camera')
            }}
            onSplit={() => {
              router.back()
              router.push({
                pathname: '/split',
                params: { target: `meal:${vm.id}` },
              })
            }}
            onDelete={() => {
              dispatch({ type: 'deleteMeal', mealId: vm.id })
              router.dismissAll()
            }}
          />
        ) : (
          <NotFound />
        )}
      </SheetFrame>
    </>
  )
}
