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
 * 残すときの画面 of a kept item (from the meal sheet's 直す). Kind, place, share and the meal apply at
 * once, as the card is only there to fix things; the memo is written on 完了, so × asks first
 * when a memo was being written.
 */
export default function ConfirmRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { state } = useMockStore()
  const draft = useRecordDraft()
  const { settings } = useSettings()
  // Before the consent is answered, the first record's kind waits (あとで).
  const opts: ConfirmOptions =
    settings.sendToAI === undefined ? { ai: 'waiting' } : {}
  const key = `item:${id}`
  const edit = editOf(draft, key)
  const base = selectConfirm(state, id, edit, opts)
  const initialMemo = useRef(base?.memo ?? '').current
  const [memo, setMemo] = useState(initialMemo)
  const [asking, setAsking] = useState(false)
  const actions = useConfirmActions(key, memo, setMemo)
  if (!base) return <NotFound />
  const vm = selectConfirm(state, id, { ...edit, memo }, opts) ?? base
  const dialog = asking
    ? closeDialogFor('kept', memo !== initialMemo)
    : undefined
  return (
    <>
      <Stack.Screen options={cardOptions()} />
      <CardFrame>
        <ConfirmScreen
          vm={vm}
          dialog={dialog}
          {...actions}
          onClose={() => {
            if (closeDialogFor('kept', memo !== initialMemo)) setAsking(true)
            else router.back()
          }}
          onDiscard={() => router.back()}
          onKeepEditing={() => setAsking(false)}
          onDone={() => {
            updateEdit(key, { memo })
            router.back()
          }}
          onRetake={() =>
            router.push({
              pathname: '/name-photo',
              params: { target: key, retake: '1' },
            })
          }
        />
      </CardFrame>
    </>
  )
}
