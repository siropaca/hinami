import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../../components/Sheet'
import { selectDaySheet, withSeasonRecords } from '../../mock/days'
import { useMockStore } from '../../mock/store'
import { DaySheet } from '../../screens/days/DaySheet'
import { openMeal } from '../mealNav'
import { NotFound } from '../NotFound'

/**
 * その日の記録, opened from a date on カレンダー (?id= the day). Turning to another day replaces the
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
            onOpenMeal={(mealId, at) => {
              router.back()
              openMeal(router, mealId, at)
            }}
          />
        ) : (
          <NotFound />
        )}
      </SheetFrame>
    </>
  )
}
