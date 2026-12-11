import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import {
  closeDialogFor,
  pickedKeepAction,
  selectPickedConfirm,
} from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { ConfirmScreen } from '../../screens/record/ConfirmScreen'
import { CardFrame, cardOptions } from '../../screens/record/parts'
import { NotFound } from '../NotFound'
import { clearEdit, editOf, updateEdit, useRecordDraft } from './draft'
import { useConfirmActions } from './useConfirmActions'

/**
 * 確認カード of a photo picked from the library, opened from 確認 (複数枚) (?multi=1): 完了 only
 * goes back to the list. Without ?multi=1 (a link kept from before one photo went to the record
 * form), nothing is recorded until 完了; × asks before dropping the photo.
 */
export default function PickedConfirmRoute() {
  const { photo, multi } = useLocalSearchParams<{
    photo: string
    multi?: string
  }>()
  const inMulti = multi === '1'
  const router = useRouter()
  const { dispatch, state } = useMockStore()
  const draft = useRecordDraft()
  const key = `picked:${photo}`
  const edit = editOf(draft, key)
  const [memo, setMemo] = useState(edit.memo ?? '')
  const [asking, setAsking] = useState(false)
  const actions = useConfirmActions(key, setMemo)
  const vm = selectPickedConfirm(state, photo, { ...edit, memo }, inMulti)
  if (!vm) return <NotFound />
  const leave = () => {
    clearEdit(key)
    router.back()
  }
  return (
    <>
      <Stack.Screen options={cardOptions()} />
      <CardFrame>
        <ConfirmScreen
          vm={vm}
          dialog={asking ? closeDialogFor(vm.mode, false) : undefined}
          {...actions}
          onClose={() => {
            if (inMulti) router.back()
            else setAsking(true)
          }}
          onDiscard={leave}
          onKeepEditing={() => setAsking(false)}
          onDone={() => {
            if (inMulti) {
              updateEdit(key, { memo })
              router.back()
              return
            }
            dispatch(pickedKeepAction(photo, { ...edit, memo }))
            clearEdit(key)
            router.dismissAll()
          }}
        />
      </CardFrame>
    </>
  )
}
