import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../components/Sheet'
import { kindName } from '../mock/selectors'
import { useMockStore } from '../mock/store'
import { ItemActionsSheet } from '../screens/ItemActionsSheet'
import { NotFound } from './NotFound'

/** The 「…」 sheet of one item on 食事の詳細, connected to the mock store. */
export default function ItemActionsRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const item = state.items.find((i) => i.id === id)
  const meal = item ? state.meals.find((m) => m.id === item.mealId) : undefined
  const several = (meal?.itemIds.length ?? 0) > 1
  return (
    <>
      <Stack.Screen options={sheetOptions([0.5, 1])} />
      <SheetFrame detent={0.5} onClose={() => router.back()}>
        {item ? (
          <ItemActionsSheet
            title={item.name ?? kindName(item.kindId) ?? ''}
            onEdit={() => {
              router.back()
              router.push({
                pathname: '/confirm/[id]',
                params: { id: item.id },
              })
            }}
            // Any other item of the meal can take it, in whatever order they were taken.
            onMerge={
              several
                ? () =>
                    router.replace({
                      pathname: '/item-join/[id]',
                      params: { id: item.id },
                    })
                : undefined
            }
            onMergeAll={several ? () => router.back() : undefined}
            onExclude={() => router.back()}
            onDelete={() => {
              dispatch({ type: 'deleteItem', itemId: item.id })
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
