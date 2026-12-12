import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../components/Sheet'
import { selectItemJoinSheet } from '../mock/record'
import { useMockStore } from '../mock/store'
import { JoinSheet } from '../screens/record/JoinSheet'
import { NotFound } from './NotFound'

/**
 * 品を選ぶ from 食事の詳細 (an item's 「…」, ほかの品とまとめる). The mock does not join recorded
 * items (an item holds one photo there): choosing goes back to the meal.
 */
export default function ItemJoinRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { state } = useMockStore()
  const vm = selectItemJoinSheet(state, id)
  return (
    <>
      <Stack.Screen options={sheetOptions([0.62, 1])} />
      <SheetFrame detent={0.62} onClose={() => router.back()}>
        {vm ? (
          <JoinSheet vm={vm} onChoose={() => router.back()} />
        ) : (
          <NotFound />
        )}
      </SheetFrame>
    </>
  )
}
