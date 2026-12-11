import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { placeAtKey, withSeasonRecords } from '../../mock/days'
import { noPhotoKeepAction, selectNoPhoto } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { NoPhotoScreen } from '../../screens/record/NoPhotoScreen'
import { CardFrame, cardOptions } from '../../screens/record/parts'
import { clearEdit, editOf, useRecordDraft } from './draft'

/**
 * 写真なしで記録, from the strip's ＋ menu or ここで記録 (?place=: what is recorded goes to a meal at
 * that place).
 */
export default function NoPhotoRoute() {
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const params = useLocalSearchParams<{ place?: string }>()
  const before = params.place
    ? placeAtKey(withSeasonRecords(state), params.place)
    : undefined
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
          onPrevious={(itemId) =>
            router.push({ pathname: '/previous/[id]', params: { id: itemId } })
          }
          onKeep={() => {
            if (!vm.canKeep) return
            dispatch(noPhotoKeepAction(state, name, edit, before))
            clearEdit('noPhoto')
            router.dismissAll()
          }}
        />
      </CardFrame>
    </>
  )
}
