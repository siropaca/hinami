import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { selectRecordForm } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { CardFrame, cardOptions } from '../../screens/record/parts'
import { RecordPhotoScreen } from '../../screens/record/RecordPhotoScreen'
import { NotFound } from '../NotFound'
import { updateEdit, useRecordDraft } from './draft'
import { formKeyOf, formStartOf, photosOfParams } from './RecordFormRoute'

/**
 * A photo of the record form, large (?photos= the form's photos, ?open= the one pressed), to name
 * it while seeing it and swipe on to the next. × goes back to the form, which reads the same draft.
 */
export default function RecordPhotoRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const params = useLocalSearchParams<{
    photos?: string
    open?: string
    place?: string
    meal?: string
  }>()
  const draft = useRecordDraft()
  const vm = selectRecordForm(
    state,
    photosOfParams(params),
    draft.edits,
    draft.regroup,
    formStartOf(state, params),
  )
  if (!vm || !params.open) return <NotFound />
  return (
    <>
      <Stack.Screen options={cardOptions()} />
      <CardFrame>
        <RecordPhotoScreen
          vm={vm}
          openKey={params.open}
          onName={(k, name) => updateEdit(formKeyOf(k), { name })}
          onClose={() => router.back()}
        />
      </CardFrame>
    </>
  )
}
