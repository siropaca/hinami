import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../../components/Sheet'
import { selectJoinSheet } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { JoinSheet } from '../../screens/record/JoinSheet'
import { NotFound } from '../NotFound'
import { joinItem, useRecordDraft } from './draft'
import { formStartOf, photosOfParams } from './RecordFormRoute'

/**
 * 品を選ぶ over the record form (?photos= the form's photos, ?item= the item to join to another):
 * choosing an item joins it and goes back to the form.
 */
export default function JoinRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const params = useLocalSearchParams<{
    photos?: string
    photo?: string
    item?: string
    place?: string
    meal?: string
  }>()
  const draft = useRecordDraft()
  const vm = params.item
    ? selectJoinSheet(
        state,
        photosOfParams(params),
        draft.edits,
        draft.regroup,
        params.item,
        formStartOf(state, params),
      )
    : undefined
  if (!vm || !params.item) return <NotFound />
  const item = params.item
  return (
    <>
      <Stack.Screen options={sheetOptions([0.62, 1])} />
      <SheetFrame detent={0.62} onClose={() => router.back()}>
        <JoinSheet
          vm={vm}
          onChoose={(to) => {
            joinItem(item, to)
            router.back()
          }}
        />
      </SheetFrame>
    </>
  )
}
