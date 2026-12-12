import {
  type Achievement,
  type Feeling,
  type Item,
  type Meal,
  type Place,
  settle,
  type TierRanking,
} from '@hinami/domain'
import {
  createContext,
  type ReactNode,
  useContext,
  useMemo,
  useReducer,
} from 'react'
import * as data from './data'

/** A beat that follows 保存しました: an achievement stamp, or a first kind. */
export type StripBeat =
  | { readonly type: 'unlock'; readonly achievementId: string }
  | { readonly type: 'firstKind'; readonly kindName: string }

/** What the strip above the tab bar is showing. */
export type StripPhase =
  /** Quiet: the current meal or the last record. */
  | { readonly type: 'idle' }
  /** Just saved: 保存しました with the ink date stamp. */
  | {
      readonly type: 'kept'
      readonly mealId: string
      readonly seq: number
      /** The beats still to come after this one. */
      readonly queue?: readonly StripBeat[]
      /** More than one record kept at once (from the photo library). */
      readonly count?: number
    }
  /** One beat later: an achievement stamp, one at a time. */
  | {
      readonly type: 'unlock'
      readonly mealId: string
      readonly achievementId: string
      readonly seq: number
      readonly queue?: readonly StripBeat[]
    }
  /** One beat later: a first kind (はじめて パン、お目見え). */
  | {
      readonly type: 'firstKind'
      readonly mealId: string
      readonly kindName: string
      readonly seq: number
      readonly queue?: readonly StripBeat[]
    }

/** The whole mock state. */
export interface MockState {
  readonly now: string
  readonly meals: readonly Meal[]
  readonly items: readonly Item[]
  readonly rankings: Readonly<
    Record<string, Partial<Record<Feeling, TierRanking>>>
  >
  readonly achievements: readonly Achievement[]
  readonly strip: StripPhase
  /** Cards on 日々 that were answered or closed. */
  readonly dismissed: readonly string[]
  /**
   * Cards put away for good (好みに入れない, もう出さない) and still shown as one line with
   * 取り消す. They join dismissed when 日々 is left (settlePutAway).
   */
  readonly putAway: readonly string[]
  /** Friend meals that were opened. */
  readonly seenFriendMeals: readonly string[]
  /** Pairs marked "比べられない". */
  readonly cannotCompare: readonly string[]
  /** Item ids kept in this session (取り消す works on these while the meal is current). */
  readonly keptThisSession: readonly string[]
  /** Achievement stages each kept item unlocked, so 取り消す can take them back. */
  readonly keptUnlocks: Readonly<
    Record<string, readonly { id: string; n: number }[]>
  >
}

/** Actions the mock understands. */
export type MockAction =
  | {
      readonly type: 'setFeeling'
      readonly itemId: string
      readonly feeling: Feeling
    }
  | { readonly type: 'dismiss'; readonly cardId: string }
  | { readonly type: 'putAway'; readonly cardId: string }
  | { readonly type: 'undoPutAway'; readonly cardId: string }
  | { readonly type: 'settlePutAway' }
  | {
      readonly type: 'keep'
      /** When the photo was taken (defaults to now). */
      readonly at?: string
      /**
       * The meal it goes into (the record form keeps a page of photos meal by meal): a recorded
       * meal's id, or the id of a meal to start. Left out, the open meal takes it.
       */
      readonly mealId?: string
      /** Where, when a new meal starts (defaults to the place of the last meal). */
      readonly place?: Place
      /**
       * The open meal's place from now on: a shop chosen on the preview for a meal whose shop
       * was not decided becomes the place of all its items.
       */
      readonly placeOfMeal?: Place
      readonly photoId?: string
      readonly name?: string
      /** Empty while the kind is not known (写真を AI に送る is off, none chosen): no achievement counts. */
      readonly kindId?: string
    }
  | { readonly type: 'stripNext' }
  | { readonly type: 'undoLast' }
  | {
      readonly type: 'settleRank'
      readonly kindId: string
      readonly feeling: Feeling
      readonly itemId: string
      readonly gap: number
    }
  | {
      readonly type: 'pendingRank'
      readonly kindId: string
      readonly feeling: Feeling
      readonly itemId: string
      readonly lo: number
      readonly hi: number
    }
  | { readonly type: 'cannotCompare'; readonly a: string; readonly b: string }
  | { readonly type: 'seeFriendMeal'; readonly id: string }
  | { readonly type: 'deleteMeal'; readonly mealId: string }
  | { readonly type: 'deleteItem'; readonly itemId: string }

/** The initial mock state. */
export const initialState: MockState = {
  now: data.mockNow,
  meals: data.meals,
  items: data.items,
  rankings: data.rankings,
  achievements: data.achievements,
  strip: { type: 'idle' },
  dismissed: [],
  putAway: [],
  seenFriendMeals: [],
  cannotCompare: [],
  keptThisSession: [],
  keptUnlocks: {},
}

/**
 * Whether two places are the same: the same shop, home, or the same area of the same kind.
 * @param a - A place.
 * @param b - Another place.
 * @returns True when a record at one belongs with a meal at the other.
 */
export function samePlace(a: Place, b: Place): boolean {
  if (a.type === 'shop' || b.type === 'shop')
    return a.type === 'shop' && b.type === 'shop' && a.shopId === b.shopId
  if (a.type === 'home' || b.type === 'home') return a.type === b.type
  return a.type === b.type && a.area === b.area
}

/**
 * Finds the meal a new record joins: the latest meal if it began within 90 minutes.
 * @param state - Mock state.
 * @returns The current meal, if any.
 */
export function currentMeal(state: MockState): Meal | undefined {
  const now = new Date(state.now).getTime()
  const latest = [...state.meals].sort((a, b) => b.at.localeCompare(a.at))[0]
  if (!latest) return undefined
  return now - new Date(latest.at).getTime() <= 90 * 60 * 1000
    ? latest
    : undefined
}

/**
 * Applies one action to the mock state.
 * @param state - Current state.
 * @param action - What happened.
 * @returns The next state.
 */
export function reducer(state: MockState, action: MockAction): MockState {
  switch (action.type) {
    case 'setFeeling': {
      const item = state.items.find((i) => i.id === action.itemId)
      // A re-rated item moves to its new tier as not compared yet (compare.md 「好みを付け直す」),
      // so it leaves the order and the pending places of the tier it was in.
      const old = item?.feeling
      const kind = item?.kindId
      const byKind = kind ? state.rankings[kind] : undefined
      const oldTier = old && byKind ? byKind[old] : undefined
      const rankings =
        kind && old && oldTier && old !== action.feeling
          ? {
              ...state.rankings,
              [kind]: {
                ...byKind,
                [old]: {
                  order: oldTier.order.filter((id) => id !== action.itemId),
                  pending: oldTier.pending.filter(
                    (p) => p.itemId !== action.itemId,
                  ),
                },
              },
            }
          : state.rankings
      return {
        ...state,
        rankings,
        items: state.items.map((i) =>
          i.id === action.itemId
            ? { ...i, feeling: action.feeling, feelingAt: state.now }
            : i,
        ),
      }
    }
    case 'dismiss':
      return { ...state, dismissed: [...state.dismissed, action.cardId] }
    case 'putAway':
      return { ...state, putAway: [...state.putAway, action.cardId] }
    case 'undoPutAway':
      return {
        ...state,
        putAway: state.putAway.filter((id) => id !== action.cardId),
      }
    case 'settlePutAway':
      if (state.putAway.length === 0) return state
      return {
        ...state,
        dismissed: [...state.dismissed, ...state.putAway],
        putAway: [],
      }
    case 'keep': {
      const open = currentMeal(state)
      // Saved at a chosen place (ここで記録 on その場所の食事): the open meal takes the record only
      // when it is at that place; otherwise a new meal starts there. A meal named by the record
      // form takes it when it exists, and starts with that id when it does not.
      const current = action.mealId
        ? state.meals.find((m) => m.id === action.mealId)
        : open && (!action.place || samePlace(open.place, action.place))
          ? open
          : undefined
      const at = action.at ?? state.now
      const seq = state.keptThisSession.length + 1
      const mealId = current?.id ?? action.mealId ?? `m-new-${seq}`
      const itemId = `${mealId}-k${seq}`
      const item: Item = {
        id: itemId,
        mealId,
        kindId: action.kindId,
        name: action.name,
        photoId: action.photoId,
      }
      const last = [...state.meals].sort((x, y) => y.at.localeCompare(x.at))[0]
      const meals = current
        ? state.meals.map((m) =>
            m.id === current.id
              ? {
                  ...m,
                  itemIds: [...m.itemIds, itemId],
                  place: action.placeOfMeal ?? m.place,
                }
              : m,
          )
        : [
            ...state.meals,
            {
              id: mealId,
              at,
              place: action.place ?? last?.place ?? { type: 'home' as const },
              itemIds: [itemId],
              mealPhotoIds: [],
            },
          ]
      const items = [...state.items, item]
      // Count the kind once per meal (achievements.md), before and after this record.
      const mealsWithKind = (list: readonly Item[]) =>
        new Set(
          list.filter((i) => i.kindId === action.kindId).map((i) => i.mealId),
        ).size
      const before = mealsWithKind(state.items)
      const after = mealsWithKind(items)
      // Alcohol counts distinct names (銘柄), never times.
      const namesOfKind = (list: readonly Item[]) =>
        new Set(
          list
            .filter((i) => i.kindId === action.kindId && i.name)
            .map((i) => i.name?.trim()),
        ).size
      const namesBefore = namesOfKind(state.items)
      const namesAfter = namesOfKind(items)
      const unlocked: { id: string; n: number }[] = []
      const counted = action.kindId !== undefined && action.kindId !== ''
      const achievements = state.achievements.map((a) => {
        if (!counted || a.kindId !== action.kindId) return a
        const was = a.breadth ? namesBefore : before
        const now = a.breadth ? namesAfter : after
        if (now === was) return a
        const stages = a.stages.map((st) => {
          if (st.unlockedAt || st.n > now) return st
          unlocked.push({ id: a.id, n: st.n })
          return { ...st, unlockedAt: at }
        })
        return { ...a, count: now, progressAt: at, stages }
      })
      const kindName =
        data.kinds.find((k) => k.id === action.kindId)?.name ?? ''
      const queue: StripBeat[] = [
        ...unlocked.map((u) => ({
          type: 'unlock' as const,
          achievementId: u.id,
        })),
        ...(counted && before === 0 && kindName
          ? [{ type: 'firstKind' as const, kindName }]
          : []),
      ]
      return {
        ...state,
        meals,
        items,
        achievements,
        keptThisSession: [...state.keptThisSession, itemId],
        keptUnlocks: { ...state.keptUnlocks, [itemId]: unlocked },
        strip: { type: 'kept', mealId, seq, queue },
      }
    }
    case 'stripNext': {
      const s = state.strip
      if (s.type === 'idle') return state
      const [next, ...rest] = s.queue ?? []
      if (!next) return { ...state, strip: { type: 'idle' } }
      const seq = s.seq
      return {
        ...state,
        strip:
          next.type === 'unlock'
            ? {
                type: 'unlock',
                mealId: s.mealId,
                achievementId: next.achievementId,
                seq,
                queue: rest,
              }
            : {
                type: 'firstKind',
                mealId: s.mealId,
                kindName: next.kindName,
                seq,
                queue: rest,
              },
      }
    }
    case 'undoLast': {
      const last = state.keptThisSession[state.keptThisSession.length - 1]
      if (!last) return state
      // 取り消すと、その品で押したしるしの印も消える (achievements.md).
      const taken = state.keptUnlocks[last] ?? []
      const achievements = state.achievements.map((a) => {
        const mine = taken.filter((t) => t.id === a.id)
        if (mine.length === 0) return a
        return {
          ...a,
          stages: a.stages.map((st) =>
            mine.some((t) => t.n === st.n)
              ? { ...st, unlockedAt: undefined }
              : st,
          ),
        }
      })
      return {
        ...state,
        achievements,
        items: state.items.filter((i) => i.id !== last),
        meals: state.meals
          .map((m) => ({
            ...m,
            itemIds: m.itemIds.filter((id) => id !== last),
          }))
          .filter((m) => m.itemIds.length > 0),
        keptThisSession: state.keptThisSession.slice(0, -1),
        strip: { type: 'idle' },
      }
    }
    case 'settleRank': {
      const byKind = state.rankings[action.kindId] ?? {}
      const tier = byKind[action.feeling] ?? { order: [], pending: [] }
      return {
        ...state,
        rankings: {
          ...state.rankings,
          [action.kindId]: {
            ...byKind,
            [action.feeling]: settle(tier, action.itemId, action.gap),
          },
        },
      }
    }
    case 'pendingRank': {
      const byKind = state.rankings[action.kindId] ?? {}
      const tier = byKind[action.feeling] ?? { order: [], pending: [] }
      const pending = [
        ...tier.pending.filter((p) => p.itemId !== action.itemId),
        { itemId: action.itemId, lo: action.lo, hi: action.hi },
      ]
      return {
        ...state,
        rankings: {
          ...state.rankings,
          [action.kindId]: {
            ...byKind,
            [action.feeling]: { order: tier.order, pending },
          },
        },
      }
    }
    case 'cannotCompare':
      return {
        ...state,
        cannotCompare: [...state.cannotCompare, `${action.a}|${action.b}`],
      }
    case 'deleteMeal': {
      const meal = state.meals.find((m) => m.id === action.mealId)
      if (!meal) return state
      const gone = new Set(meal.itemIds)
      return {
        ...state,
        meals: state.meals.filter((m) => m.id !== action.mealId),
        items: state.items.filter((i) => !gone.has(i.id)),
        strip: { type: 'idle' },
      }
    }
    case 'deleteItem': {
      const item = state.items.find((i) => i.id === action.itemId)
      if (!item) return state
      // A meal left with no items goes too: a meal is the items kept together.
      const meals = state.meals
        .map((m) =>
          m.id === item.mealId
            ? { ...m, itemIds: m.itemIds.filter((id) => id !== item.id) }
            : m,
        )
        .filter((m) => m.itemIds.length > 0 || m.mealPhotoIds.length > 0)
      return {
        ...state,
        meals,
        items: state.items.filter((i) => i.id !== item.id),
        strip: { type: 'idle' },
      }
    }
    case 'seeFriendMeal':
      return {
        ...state,
        seenFriendMeals: [...state.seenFriendMeals, action.id],
      }
  }
}

const StoreContext = createContext<{
  state: MockState
  dispatch: (a: MockAction) => void
} | null>(null)

/** Holds the mock state for the whole app. */
export function MockStoreProvider({
  children,
  initial = initialState,
}: {
  readonly children: ReactNode
  readonly initial?: MockState
}) {
  const [state, dispatch] = useReducer(reducer, initial)
  const value = useMemo(() => ({ state, dispatch }), [state])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

/**
 * Reads the mock store.
 * @returns State and dispatch.
 */
export function useMockStore() {
  const v = useContext(StoreContext)
  if (!v) throw new Error('useMockStore needs a MockStoreProvider')
  return v
}
