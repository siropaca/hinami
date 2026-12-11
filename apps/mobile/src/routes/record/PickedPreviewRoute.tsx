import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { placeAtKey, withSeasonRecords } from '../../mock/days'
import {
  choiceOfPlace,
  pickedKeepAction,
  placeChoiceOf,
  selectPickedPreview,
} from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { PreviewScreen } from '../../screens/record/PreviewScreen'
import { NotFound } from '../NotFound'
import { clearEdit, editOf, updateEdit, useRecordDraft } from './draft'

/**
 * The preview of one photo picked from the library (?photo=): the same screen as after the
 * shutter, with × as 選び直す and no 「…」 (the photo is already in the photos app). The small
 * line gives the day and time the photo was taken. 保存 makes the record; × goes back to the
 * picker, and the place chosen here is forgotten. ?place= is the place of ここで記録, chosen from
 * the start.
 */
export default function PickedPreviewRoute() {
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const draft = useRecordDraft()
  const params = useLocalSearchParams<{ photo: string; place?: string }>()
  const key = `picked:${params.photo}`
  const edit = editOf(draft, key)
  const before = params.place
    ? placeAtKey(withSeasonRecords(state), params.place)
    : undefined
  // ここで記録 chose the place before the photo: it starts chosen.
  useEffect(() => {
    const p = before ? choiceOfPlace(before) : undefined
    if (p) updateEdit(key, { place: p })
  }, [before, key])
  const vm = selectPickedPreview(state, params.photo, edit.place)
  if (!vm) return <NotFound />
  return (
    <>
      <Stack.Screen
        options={{
          presentation: 'transparentModal',
          animation: 'fade',
          contentStyle: { backgroundColor: 'transparent' },
        }}
      />
      <StatusBar style="light" />
      <PreviewScreen
        vm={vm}
        onRetake={() => {
          clearEdit(key)
          router.replace(
            params.place
              ? { pathname: '/picker', params: { place: params.place } }
              : '/picker',
          )
        }}
        onPlace={() =>
          router.push({ pathname: '/place', params: { target: key } })
        }
        onVisit={(id) => {
          const p = placeChoiceOf(id)
          if (p) updateEdit(key, { place: p })
        }}
        onSave={() => {
          dispatch(pickedKeepAction(params.photo, edit))
          clearEdit(key)
          router.back()
        }}
      />
    </>
  )
}
