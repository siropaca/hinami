import { useRouter } from 'expo-router'
import type { ConfirmScreenProps } from '../../screens/record/ConfirmScreen'
import { editOf, updateEdit, useRecordDraft } from './draft'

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
  const edit = editOf(draft, key)
  return {
    onMeal: () => router.push({ pathname: '/split', params: { target: key } }),
    onKind: () =>
      router.push({ pathname: '/kind-picker', params: { target: key } }),
    onPlace: () => router.push({ pathname: '/place', params: { target: key } }),
    onTime: () => router.push({ pathname: '/time', params: { target: key } }),
    // Opens the choice (見せる人) instead of flipping it on a press (2026-12-12, the maker).
    onShare: () => router.push({ pathname: '/share', params: { target: key } }),
    onAlsoIn: (name) =>
      updateEdit(key, { added: [...(edit.added ?? []), name] }),
    onMemo: setMemo,
    // これまでの記録 opens over the card; the card stays under it until a time is opened.
    onPrevious: (itemId) =>
      router.push({ pathname: '/previous/[id]', params: { id: itemId } }),
  }
}
