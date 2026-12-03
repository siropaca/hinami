import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../../components/Sheet'
import { selectDaySheet, withSeasonRecords } from '../../mock/days'
import { useMockStore } from '../../mock/store'
import { DaySheet } from '../../screens/days/DaySheet'
import { NotFound } from '../NotFound'

/**
 * その日の記録, opened from a date on 暦 (?id= the day). Turning to another day replaces the
 * day in place, so closing the sheet always returns to the calendar.
 */
export default function DaySheetRoute() {
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { state } = useMockStore()
  const s = withSeasonRecords(state)
  const vm = selectDaySheet(s, id ?? '')
  return (
    <>
      <Stack.Screen options={sheetOptions([0.6, 1])} />
      <SheetFrame detent={0.6} onClose={() => router.back()}>
        {vm ? (
          <DaySheet
            vm={vm}
            onDay={(day) => router.setParams({ id: day })}
            onOpenMeal={(mealId) => {
              router.back()
              router.push({ pathname: '/meal/[id]', params: { id: mealId } })
            }}
            onChooseShop={(mealId) => {
              const first = s.meals.find((m) => m.id === mealId)?.itemIds[0]
              if (!first) return
              router.back()
              router.push({
                pathname: '/place',
                params: { target: `item:${first}` },
              })
            }}
          />
        ) : (
          <NotFound />
        )}
      </SheetFrame>
    </>
  )
}
