import { useRouter } from 'expo-router'
import { useMockStore } from '../../mock/store'
import type { ConfirmScreenProps } from '../../screens/record/ConfirmScreen'
import {
  editOf,
  mealShareOf,
  setMealShare,
  updateEdit,
  useRecordDraft,
} from './draft'

/**
 * The confirm card's field actions, shared by the kept and the picked card: each field opens its
 * sheet for this record, and taps on chips change the record's draft.
 * @param key - Draft key of the record (item:<id>, picked:<photo>).
 * @param setMemo - Changes the memo being written.
 * @returns Callbacks for ConfirmScreen.
 */
export function useConfirmActions(
  key: string,
  setMemo: (m: string) => void,
): Pick<
  ConfirmScreenProps,
  | 'onMeal'
  | 'onKind'
  | 'onPlace'
  | 'onTime'
  | 'onShare'
  | 'onAlsoIn'
  | 'onMemo'
  | 'onPrevious'
> {
  const router = useRouter()
  const draft = useRecordDraft()
  const { state } = useMockStore()
  const edit = editOf(draft, key)
  // A kept item answers for its whole meal, as 見せる人 in the meal's 「…」 does.
  const keptId = key.startsWith('item:') ? key.slice('item:'.length) : undefined
  const keptMealId = state.items.find((i) => i.id === keptId)?.mealId
  const keptMeal = state.meals.find((m) => m.id === keptMealId)
  return {
    onMeal: () => router.push({ pathname: '/split', params: { target: key } }),
    onKind: () =>
      router.push({ pathname: '/kind-picker', params: { target: key } }),
    onPlace: () => router.push({ pathname: '/place', params: { target: key } }),
    onTime: () => router.push({ pathname: '/time', params: { target: key } }),
    onShare: () => {
      if (keptMeal) {
        const now = mealShareOf(draft, keptMeal)
        setMealShare(keptMeal, now === 'friends' ? 'self' : 'friends')
        return
      }
      updateEdit(key, {
        share: edit.share === 'friends' ? 'self' : 'friends',
      })
    },
    onAlsoIn: (name) =>
      updateEdit(key, { added: [...(edit.added ?? []), name] }),
    onMemo: setMemo,
    // これまでの記録 opens over the card; the card stays under it until a time is opened.
    onPrevious: (itemId) =>
      router.push({ pathname: '/previous/[id]', params: { id: itemId } }),
  }
}
