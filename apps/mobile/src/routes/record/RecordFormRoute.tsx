import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect } from 'react'
import { placeAtKey, withSeasonRecords } from '../../mock/days'
import {
  choiceOfPlace,
  type FormStart,
  noPhotoKey,
  recordFormKeepActions,
  selectRecordForm,
} from '../../mock/record'
import { type MockState, useMockStore } from '../../mock/store'
import { CardFrame, cardOptions } from '../../screens/record/parts'
import { RecordFormScreen } from '../../screens/record/RecordFormScreen'
import { NotFound } from '../NotFound'
import {
  clearRecordForm,
  cutMealAt,
  joinEarlierMeal,
  joinItem,
  toggleRemoved,
  unfold,
  updateEdit,
  useRecordDraft,
} from './draft'

/**
 * Reads the photos of the record form from the route: ?photos=a,b,c (any number), or ?photo=
 * (one, from links kept from before the form held many).
 * @param params - The route's parameters.
 * @returns Photo keys, none for 写真なしで記録.
 */
export function photosOfParams(params: {
  readonly photos?: string
  readonly photo?: string
}): string[] {
  return (params.photos ?? params.photo ?? '').split(',').filter(Boolean)
}

/** The route parameters that say where the record form started. */
export interface FormStartParams {
  /** ここで記録: the place chosen before the photos. */
  readonly place?: string
  /** 品を足す on a recorded meal: the meal everything goes into. */
  readonly meal?: string
}

/**
 * Where the record form started, as its route tells it.
 * @param state - Mock state.
 * @param params - The route's parameters.
 * @returns The place chosen before, or the meal added to.
 */
export function formStartOf(
  state: MockState,
  params: FormStartParams,
): FormStart {
  return {
    place: params.place
      ? placeAtKey(withSeasonRecords(state), params.place)
      : undefined,
    meal: params.meal
      ? state.meals.find((m) => m.id === params.meal)
      : undefined,
  }
}

/**
 * The parameters to carry from one screen of the record form to the next (the picker, a photo
 * large, 品を選ぶ), so each knows where the form started.
 * @param params - The route's parameters.
 * @returns ?place= and ?meal=, the ones given.
 */
export function startParams(params: FormStartParams): FormStartParams {
  return {
    ...(params.place ? { place: params.place } : {}),
    ...(params.meal ? { meal: params.meal } : {}),
  }
}

/**
 * The draft key of an item of the record form.
 * @param key - The photo, or noPhoto.
 * @returns picked:<photo>, or noPhoto.
 */
export function formKeyOf(key: string): string {
  return key === noPhotoKey ? key : `picked:${key}`
}

/**
 * The record form, where 写真を選択 (?photos=, any number) and 写真なしで記録 land, from the
 * strip's ＋ menu, ここで記録 (?place=: what is recorded goes to a meal at that place, chosen from
 * the start) or 品を足す on a recorded meal (?meal=: everything goes into that meal, at its time
 * and place, and 保存 goes back to it). 写真を選び直す goes back to the picker with the photos still
 * chosen, and what was written stays in the draft until 保存 or ×.
 */
export default function RecordFormRoute() {
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const params = useLocalSearchParams<{
    photos?: string
    photo?: string
    place?: string
    meal?: string
  }>()
  const keys = photosOfParams(params)
  const joined = keys.join(',')
  const start = formStartOf(state, params)
  const before = start.place
  const carry = startParams(params)
  const draft = useRecordDraft()
  // ここで記録 chose the place before the photos: every meal on the page starts there.
  useEffect(() => {
    const p = before ? choiceOfPlace(before) : undefined
    if (!p) return
    for (const k of joined.split(',').filter(Boolean))
      updateEdit(`picked:${k}`, { place: p })
  }, [before, joined])
  const vm = selectRecordForm(state, keys, draft.edits, draft.regroup, start)
  if (!vm) return <NotFound />
  const close = () => {
    clearRecordForm(keys)
    router.back()
  }
  return (
    <>
      <Stack.Screen options={cardOptions()} />
      <CardFrame>
        <RecordFormScreen
          vm={vm}
          autoFocus={keys.length === 0}
          onName={(k, name) => updateEdit(formKeyOf(k), { name })}
          onClose={close}
          onPickAgain={() =>
            router.replace({
              pathname: '/picker',
              params: { photos: joined, ...carry },
            })
          }
          onKind={(k) =>
            router.push({
              pathname: '/kind-picker',
              params: { target: formKeyOf(k) },
            })
          }
          onPlace={(mealId) =>
            router.push({
              pathname: '/place',
              params: { target: formKeyOf(mealId) },
            })
          }
          onPrevious={(itemId) =>
            router.push({ pathname: '/previous/[id]', params: { id: itemId } })
          }
          onPhoto={(k) =>
            router.push({
              pathname: '/record-photo',
              params: { photos: joined, open: k, ...carry },
            })
          }
          onToggle={toggleRemoved}
          onAction={(k, action) => {
            if (action === 'join')
              router.push({
                pathname: '/record-join',
                params: { photos: joined, item: k, ...carry },
              })
            else if (action === 'cut') cutMealAt(k)
            else if (action === 'remove') toggleRemoved(k)
            else {
              const item = vm.meals
                .flatMap((m) => m.items)
                .find((i) => i.key === k)
              unfold(item?.more.map((m) => m.key) ?? [])
            }
          }}
          onJoinTo={joinItem}
          onJoinEarlier={joinEarlierMeal}
          // As a row of これまでの記録 does: the form closes (what was written stays in the
          // draft) and 食事の詳細 opens.
          onKept={(mealId) => {
            router.dismissAll()
            router.push({ pathname: '/meal/[id]', params: { id: mealId } })
          }}
          onKeep={() => {
            if (!vm.canKeep) return
            for (const a of recordFormKeepActions(
              state,
              keys,
              draft.edits,
              draft.regroup,
              start,
            ))
              dispatch(a)
            clearRecordForm(keys)
            // Added to a recorded meal, it goes back to that meal, where the new items now stand.
            if (start.meal)
              router.dismissTo({
                pathname: '/meal/[id]',
                params: { id: start.meal.id },
              })
            else router.dismissAll()
          }}
        />
      </CardFrame>
    </>
  )
}
