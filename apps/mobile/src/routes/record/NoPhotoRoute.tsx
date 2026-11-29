import { Stack, useRouter } from 'expo-router'
import { useState } from 'react'
import { noPhotoKeepAction, selectNoPhoto } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { NoPhotoScreen } from '../../screens/record/NoPhotoScreen'
import { CardFrame, cardOptions } from '../../screens/record/parts'
import { clearEdit, editOf, useRecordDraft } from './draft'

/** 写真なしで残す, from a long press on the camera button or the camera's 写真なし. */
export default function NoPhotoRoute() {
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const draft = useRecordDraft()
  const edit = editOf(draft, 'noPhoto')
  const [name, setName] = useState('')
  const vm = selectNoPhoto(state, name, edit)
  const close = () => {
    clearEdit('noPhoto')
    router.back()
  }
  return (
    <>
      <Stack.Screen options={cardOptions()} />
      <CardFrame>
        <NoPhotoScreen
          vm={vm}
          autoFocus
          onName={setName}
          onClose={close}
          onKind={() =>
            router.push({
              pathname: '/kind-picker',
              params: { target: 'noPhoto' },
            })
          }
          onPlace={() =>
            router.push({ pathname: '/place', params: { target: 'noPhoto' } })
          }
          onPrevious={(itemId) => {
            router.dismissAll()
            router.push({ pathname: '/item/[id]', params: { id: itemId } })
          }}
          onKeep={() => {
            if (!vm.canKeep) return
            dispatch(noPhotoKeepAction(name, edit))
            clearEdit('noPhoto')
            router.dismissAll()
          }}
        />
      </CardFrame>
    </>
  )
}
