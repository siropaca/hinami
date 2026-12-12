import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../components/Sheet'
import { selectItemJoinSheet } from '../mock/record'
import { useMockStore } from '../mock/store'
import { JoinSheet } from '../screens/record/JoinSheet'
import { NotFound } from './NotFound'
import { joinItem } from './record/draft'

/**
 * 品を選ぶ for a recorded item (ほかの品とまとめる, from its 「…」 on 食事の詳細 or on the meal's
 * 編集する). The join is kept in the draft, so the meal's 編集する shows the item under the one it
 * joined; 食事の詳細 in the mock still shows one photo per item.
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
          <JoinSheet
            vm={vm}
            onChoose={(to) => {
              joinItem(id, to)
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
