import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useRef, useState } from 'react'
import {
  type ConfirmOptions,
  closeDialogFor,
  selectConfirm,
} from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { ConfirmScreen } from '../../screens/record/ConfirmScreen'
import { CardFrame, cardOptions } from '../../screens/record/parts'
import { NotFound } from '../NotFound'
import { useSettings } from '../settings/store'
import { editOf, updateEdit, useRecordDraft } from './draft'
import { useConfirmActions } from './useConfirmActions'

/**
 * 確認カード of a saved item (from the meal sheet's 編集する). Kind, place, time, share and the meal
 * apply at once, as the card is only there to fix things; the memo is written on 完了, so × asks
 * first when a memo was being written.
 */
export default function ConfirmRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { state } = useMockStore()
  const draft = useRecordDraft()
  const { settings } = useSettings()
  // With 写真を AI に送る off, nothing is judged: the kind is chosen by hand.
  const opts: ConfirmOptions = settings.sendToAI ? {} : { ai: 'off' }
  const key = `item:${id}`
  const edit = editOf(draft, key)
  const base = selectConfirm(state, id, edit, opts)
  const initialMemo = useRef(base?.memo ?? '').current
  const [memo, setMemo] = useState(initialMemo)
  const [asking, setAsking] = useState(false)
  const actions = useConfirmActions(key, setMemo)
  if (!base) return <NotFound />
  const vm = selectConfirm(state, id, { ...edit, memo }, opts) ?? base
  const dialog = asking ? closeDialogFor(memo !== initialMemo) : undefined
  return (
    <>
      <Stack.Screen options={cardOptions()} />
      <CardFrame>
        <ConfirmScreen
          vm={vm}
          dialog={dialog}
          {...actions}
          onClose={() => {
            if (closeDialogFor(memo !== initialMemo)) setAsking(true)
            else router.back()
          }}
          onDiscard={() => router.back()}
          onKeepEditing={() => setAsking(false)}
          onDone={() => {
            updateEdit(key, { memo })
            router.back()
          }}
          onRetake={() => router.push({ pathname: '/retake', params: { id } })}
          onPhoto={() => {
            if (vm.photo)
              router.push({
                pathname: '/photo/[id]',
                params: { id: vm.photo.id },
              })
          }}
        />
      </CardFrame>
    </>
  )
}
