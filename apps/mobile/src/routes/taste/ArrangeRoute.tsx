import { Stack, useRouter } from 'expo-router'
import { selectTaste } from '../../mock/selectors'
import { useMockStore } from '../../mock/store'
import { selectArrangeRows, selectTasteSorted } from '../../mock/taste'
import { ArrangeScreen } from '../../screens/taste/ArrangeScreen'
import { setTasteOrder, useTasteOrder } from './tasteOrder'

/** 自分で並べる: arrange the kind pages of 好み by hand. */
export default function ArrangeRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const { sort, manual } = useTasteOrder()
  const current = selectTasteSorted(state, sort, manual).kinds.map(
    (k) => k.kindId,
  )
  return (
    <>
      <Stack.Screen options={{ presentation: 'modal' }} />
      <ArrangeScreen
        rows={selectArrangeRows(state, current)}
        likedOrder={selectTaste(state).kinds.map((k) => k.kindId)}
        onDone={(order) => {
          setTasteOrder({ sort: 'manual', manual: order })
          router.back()
        }}
      />
    </>
  )
}
