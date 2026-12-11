import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { placeAtKey, withSeasonRecords } from '../../mock/days'
import {
  choiceOfPlace,
  noPhotoKeepAction,
  pickedKeepAction,
  selectNoPhotoForm,
  selectPickedForm,
} from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { CardFrame, cardOptions } from '../../screens/record/parts'
import { RecordFormScreen } from '../../screens/record/RecordFormScreen'
import { NotFound } from '../NotFound'
import { clearEdit, editOf, updateEdit, useRecordDraft } from './draft'

/**
 * The record form, where both 写真を選択 (one photo, ?photo=) and 写真なしで記録 land, from the
 * strip's ＋ menu or ここで記録 (?place=: what is recorded goes to a meal at that place, chosen from
 * the start). With a photo, 選び直す goes back to the picker; × closes either way.
 */
export default function RecordFormRoute() {
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const params = useLocalSearchParams<{ photo?: string; place?: string }>()
  const before = params.place
    ? placeAtKey(withSeasonRecords(state), params.place)
    : undefined
  const key = params.photo ? `picked:${params.photo}` : 'noPhoto'
  const draft = useRecordDraft()
  const edit = editOf(draft, key)
  const [name, setName] = useState('')
  // ここで記録 chose the place before the photo: it starts chosen.
  useEffect(() => {
    if (!params.photo) return
    const p = before ? choiceOfPlace(before) : undefined
    if (p) updateEdit(key, { place: p })
  }, [before, key, params.photo])
  const vm = params.photo
    ? selectPickedForm(state, params.photo, name, edit)
    : selectNoPhotoForm(state, name, edit)
  if (!vm) return <NotFound />
  const close = () => {
    clearEdit(key)
    router.back()
  }
  return (
    <>
      <Stack.Screen options={cardOptions()} />
      <CardFrame>
        <RecordFormScreen
          vm={vm}
          autoFocus={!params.photo}
          onName={setName}
          onClose={close}
          onPickAgain={() => {
            clearEdit(key)
            router.replace(
              params.place
                ? { pathname: '/picker', params: { place: params.place } }
                : '/picker',
            )
          }}
          onKind={() =>
            router.push({ pathname: '/kind-picker', params: { target: key } })
          }
          onPlace={() =>
            router.push({ pathname: '/place', params: { target: key } })
          }
          onPrevious={(itemId) =>
            router.push({ pathname: '/previous/[id]', params: { id: itemId } })
          }
          onKeep={() => {
            if (!vm.canKeep) return
            if (params.photo)
              dispatch(pickedKeepAction(params.photo, { ...edit, memo: name }))
            else dispatch(noPhotoKeepAction(state, name, edit, before))
            clearEdit(key)
            router.dismissAll()
          }}
        />
      </CardFrame>
    </>
  )
}
