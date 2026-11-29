import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { selectMultiConfirm } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { MultiConfirmScreen } from '../../screens/record/MultiConfirmScreen'
import { CardFrame, cardOptions } from '../../screens/record/parts'
import { toggleRemoved, useRecordDraft } from './draft'

/**
 * 確認 (複数枚). The mock store cannot keep records at their photos' own times yet, so 残す only
 * closes (see the report); the strip's "N 件を残しました" is shown in the gallery.
 */
export default function MultiConfirmRoute() {
  const { photos } = useLocalSearchParams<{ photos: string }>()
  const router = useRouter()
  const { state } = useMockStore()
  const draft = useRecordDraft()
  const keys = (photos ?? '').split(',').filter(Boolean)
  const vm = selectMultiConfirm(state, keys, draft.edits, draft.removed)
  return (
    <>
      <Stack.Screen options={cardOptions()} />
      <CardFrame>
        <MultiConfirmScreen
          vm={vm}
          onClose={() => router.back()}
          onKeep={() => router.dismissAll()}
          onToggle={toggleRemoved}
          onItem={(key) =>
            router.push({
              pathname: '/confirm/picked',
              params: { photo: key, multi: '1' },
            })
          }
          onKind={(key) =>
            router.push({
              pathname: '/kind-picker',
              params: { target: `picked:${key}` },
            })
          }
          onPlace={(key) =>
            router.push({
              pathname: '/place',
              params: { target: `picked:${key}` },
            })
          }
        />
      </CardFrame>
    </>
  )
}
