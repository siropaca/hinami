import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { fitDetent, SheetFrame, sheetOptions } from '../components/Sheet'
import { selectMeal } from '../mock/selectors'
import { currentMeal, useMockStore } from '../mock/store'
import { MealActionsSheet } from '../screens/MealActionsSheet'
import { NotFound } from './NotFound'
import { mealShareOf, setMealShare, useRecordDraft } from './record/draft'
import { startRecord } from './record/nav'

/** The 「…」 sheet of a meal, connected to the mock store. */
export default function MealActionsRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const vm = selectMeal(state, id)
  const draft = useRecordDraft()
  return (
    <>
      <Stack.Screen options={sheetOptions(fitDetent)} />
      <SheetFrame detent={fitDetent} onClose={() => router.back()}>
        {vm ? (
          <MealActionsSheet
            title={vm.title}
            // The whole meal on the record form (one item alone is fixed from its own 「…」).
            onEdit={() => {
              router.back()
              router.push({
                pathname: '/meal-edit/[id]',
                params: { id: vm.id },
              })
            }}
            share={mealShareOf(draft, {
              id: vm.id,
              itemIds: vm.items.map((it) => it.id),
            })}
            onShareChange={(next) =>
              setMealShare({ itemIds: vm.items.map((it) => it.id) }, next)
            }
            // The camera records now, so it is offered on いまの食事 only (it joins the open meal).
            canShoot={currentMeal(state)?.id === vm.id}
            onAddItem={(way) => {
              router.back()
              startRecord(router, way, way === 'shoot' ? {} : { meal: vm.id })
            }}
            // The mock keeps items with one photo each: choosing only closes the sheet.
            onMergeAll={vm.items.length > 1 ? () => router.back() : undefined}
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
