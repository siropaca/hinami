import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../components/Sheet'
import { selectPreviousSheet } from '../mock/selectors'
import { useMockStore } from '../mock/store'
import { PreviousSheet } from '../screens/PreviousSheet'
import { NotFound } from './NotFound'

/**
 * これまでの記録, opened from 前にも (食事の詳細, the confirm card, 写真なしで残す, いまの食事の
 * シート), at the newest earlier record (?id=). A row closes every sheet and card over the tabs
 * and opens 食事の詳細 of that time at the item.
 */
export default function PreviousSheetRoute() {
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { state } = useMockStore()
  const vm = selectPreviousSheet(state, id ?? '')
  return (
    <>
      <Stack.Screen options={sheetOptions([0.5, 1])} />
      <SheetFrame detent={0.5} onClose={() => router.back()}>
        {vm ? (
          <PreviousSheet
            vm={vm}
            onClose={() => router.back()}
            onOpen={(itemId) => {
              router.dismissAll()
              router.push({ pathname: '/item/[id]', params: { id: itemId } })
            }}
          />
        ) : (
          <NotFound />
        )}
      </SheetFrame>
    </>
  )
}
