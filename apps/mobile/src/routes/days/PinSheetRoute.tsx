import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../../components/Sheet'
import { selectPinSheet, withSeasonRecords } from '../../mock/days'
import { useMockStore } from '../../mock/store'
import { PinSheet } from '../../screens/days/PinSheet'
import { NotFound } from '../NotFound'
import { startRecord } from '../record/nav'

/** その場所の食事, opened from a pin on 日々's map (?keys= the place keys). */
export default function PinSheetRoute() {
  const router = useRouter()
  const { keys } = useLocalSearchParams<{ keys: string }>()
  const { state } = useMockStore()
  const s = withSeasonRecords(state)
  const vm = selectPinSheet(s, (keys ?? '').split(',').filter(Boolean))
  return (
    <>
      <Stack.Screen options={sheetOptions([0.5, 1])} />
      <SheetFrame detent={0.5} onClose={() => router.back()}>
        {vm ? (
          <PinSheet
            vm={vm}
            onOpenMeal={(id) => {
              router.back()
              router.push({ pathname: '/meal/[id]', params: { id } })
            }}
            onRecordHere={(way) => {
              if (!vm.recordAt) return
              router.back()
              startRecord(router, way, { place: vm.recordAt })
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
