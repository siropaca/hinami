import { Stack, useRouter } from 'expo-router'
import { SheetFrame, sheetOptions } from '../../components/Sheet'
import { selectMeal } from '../../mock/selectors'
import { useMockStore } from '../../mock/store'
import { ShareChoices } from '../../screens/ShareChoices'
import { NotFound } from '../NotFound'
import {
  editOf,
  mealShareOf,
  setMealShare,
  updateEdit,
  useRecordDraft,
} from './draft'
import { useTarget } from './nav'

/** Height of the share sheet: the heading and the two answers. */
const shareSheetDetent = 0.5

/**
 * 見せ方 of the confirm card (?target=), as a sheet: the same choice as 見せる人 in the meal's
 * 「…」. A kept item answers for its whole meal; choosing closes the sheet.
 */
export default function ShareRoute() {
  const router = useRouter()
  const { state } = useMockStore()
  const draft = useRecordDraft()
  const t = useTarget()
  if (!t) return <NotFound />
  const itemId = t.target.type === 'item' ? t.target.itemId : undefined
  const meal = state.meals.find((m) => itemId && m.itemIds.includes(itemId))
  const share = meal
    ? mealShareOf(draft, meal)
    : (editOf(draft, t.key).share ?? 'self')
  const title = (meal && selectMeal(state, meal.id)?.title) ?? '食事'
  return (
    <>
      <Stack.Screen options={sheetOptions([shareSheetDetent])} />
      <SheetFrame detent={shareSheetDetent} onClose={() => router.back()}>
        <ShareChoices
          title={title}
          share={share}
          onChoose={(next) => {
            if (meal) setMealShare(meal, next)
            else updateEdit(t.key, { share: next })
            router.back()
          }}
        />
      </SheetFrame>
    </>
  )
}
