import { Stack, useRouter } from 'expo-router'
import { fitDetent, SheetFrame, sheetOptions } from '../../components/Sheet'
import { selectSortSheet } from '../../mock/taste'
import { SortSheet } from '../../screens/taste/SortSheet'
import { setTasteOrder, useTasteOrder } from './tasteOrder'

/** 並べ替え on 好み. 自分で並べる goes on to the page that arranges by hand. */
export default function SortSheetRoute() {
  const router = useRouter()
  const { sort } = useTasteOrder()
  return (
    <>
      <Stack.Screen options={sheetOptions(fitDetent)} />
      <SheetFrame detent={fitDetent} onClose={() => router.back()}>
        <SortSheet
          vm={selectSortSheet(sort)}
          onChoose={(next) => {
            router.back()
            if (next === 'manual') router.push('/taste-arrange')
            else setTasteOrder({ sort: next })
          }}
        />
      </SheetFrame>
    </>
  )
}
