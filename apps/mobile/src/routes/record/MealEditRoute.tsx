import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { memoWithName, selectMealEditForm } from '../../mock/record'
import { useMockStore } from '../../mock/store'
import { CardFrame, cardOptions } from '../../screens/record/parts'
import { RecordFormScreen } from '../../screens/record/RecordFormScreen'
import { NotFound } from '../NotFound'
import {
  cutMealAt,
  editOf,
  joinEarlierMeal,
  unfold,
  updateEdit,
  useRecordDraft,
} from './draft'

/**
 * 編集する of a recorded meal (食事の詳細's 「…」, いまの食事のシート's 編集する): the record form with
 * every item of the meal. What is changed is in the record at once, as on the 確認カード (names,
 * kinds and places are kept per item, item:<id>); 完了 and × both close.
 */
export default function MealEditRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { state } = useMockStore()
  const draft = useRecordDraft()
  const vm = selectMealEditForm(state, id, draft.edits, draft.regroup)
  if (!vm) return <NotFound />
  return (
    <>
      <Stack.Screen options={cardOptions()} />
      <CardFrame>
        <RecordFormScreen
          vm={vm}
          onName={(k, name) => {
            const key = `item:${k}`
            updateEdit(key, {
              memo: memoWithName(state, k, editOf(draft, key), name),
            })
          }}
          onKind={(k) =>
            router.push({
              pathname: '/kind-picker',
              params: { target: `item:${k}` },
            })
          }
          // A meal's place is kept on its first item, which is the meal's id on the form.
          onPlace={(first) =>
            router.push({
              pathname: '/place',
              params: { target: `item:${first}` },
            })
          }
          onPrevious={(itemId) =>
            router.push({ pathname: '/previous/[id]', params: { id: itemId } })
          }
          // One item alone is fixed on its 確認カード, as from 食事の詳細.
          onPhoto={(k) =>
            router.push({ pathname: '/confirm/[id]', params: { id: k } })
          }
          onAction={(k, action) => {
            if (action === 'join')
              router.push({ pathname: '/item-join/[id]', params: { id: k } })
            else if (action === 'cut') cutMealAt(k)
            else if (action === 'unfold') {
              const item = vm.meals
                .flatMap((m) => m.items)
                .find((i) => i.key === k)
              unfold(item?.more.map((m) => m.key) ?? [])
            }
          }}
          onJoinEarlier={joinEarlierMeal}
          onClose={() => router.back()}
          onKeep={() => router.back()}
        />
      </CardFrame>
    </>
  )
}
