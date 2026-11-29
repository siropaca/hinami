import {
  type Achievement,
  type Feeling,
  type Item,
  type Meal,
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

/** What the strip above the tab bar is showing. */
export type StripPhase =
  /** Quiet: the current meal or the last record. */
  | { readonly type: 'idle' }
  /** Just kept: 残しました with the ink date stamp. */
  | { readonly type: 'kept'; readonly mealId: string; readonly seq: number }
  /** One beat later: an achievement stamp, one at a time. */
  | {
      readonly type: 'unlock'
      readonly mealId: string
      readonly achievementId: string
      readonly seq: number
    }
  /** One beat later: a first kind (実績 パン、お目見え). */
  | {
      readonly type: 'firstKind'
      readonly mealId: string
      readonly kindName: string
      readonly seq: number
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
  /** Friend meals that were opened. */
  readonly seenFriendMeals: readonly string[]
  /** Pairs marked "比べられない". */
  readonly cannotCompare: readonly string[]
  /** Item ids kept in this session (取り消す works on these while the meal is current). */
  readonly keptThisSession: readonly string[]
}

/** Actions the mock understands. */
export type MockAction =
  | {
      readonly type: 'setFeeling'
      readonly itemId: string
      readonly feeling: Feeling
    }
  | { readonly type: 'dismiss'; readonly cardId: string }
  | {
      readonly type: 'keep'
      readonly photoId?: string
      readonly name?: string
      readonly kindId: string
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

/** The initial mock state. */
export const initialState: MockState = {
  now: data.mockNow,
  meals: data.meals,
  items: data.items,
  rankings: data.rankings,
  achievements: data.achievements,
  strip: { type: 'idle' },
  dismissed: [],
  seenFriendMeals: [],
  cannotCompare: [],
  keptThisSession: [],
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
      // A re-rated item moves to its new tier as not compared yet (compare.md 「気持ちを付け直す」),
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
    case 'keep': {
      const current = currentMeal(state)
      const at = state.now
      const seq = state.keptThisSession.length + 1
      const mealId = current?.id ?? `m-new-${seq}`
      const itemId = `${mealId}-k${seq}`
      const item: Item = {
        id: itemId,
        mealId,
        kindId: action.kindId,
        name: action.name,
        photoId: action.photoId,
      }
      const meals = current
        ? state.meals.map((m) =>
            m.id === current.id ? { ...m, itemIds: [...m.itemIds, itemId] } : m,
          )
        : [
            ...state.meals,
            {
              id: mealId,
              at,
              place: {
                type: 'shop',
                shopId: 'yuge',
                name: '喫茶 ゆげ',
                area: '西荻窪',
              } as const,
              itemIds: [itemId],
              mealPhotoIds: [],
            },
          ]
      return {
        ...state,
        meals,
        items: [...state.items, item],
        keptThisSession: [...state.keptThisSession, itemId],
        strip: { type: 'kept', mealId, seq },
      }
    }
    case 'stripNext': {
      const s = state.strip
      if (s.type === 'kept') {
        const firstTime = state.keptThisSession.length === 1
        if (firstTime) {
          return {
            ...state,
            strip: {
              type: 'unlock',
              mealId: s.mealId,
              achievementId: 'kind-bread',
              seq: s.seq,
            },
          }
        }
        return { ...state, strip: { type: 'idle' } }
      }
      if (s.type === 'unlock') {
        return {
          ...state,
          strip: {
            type: 'firstKind',
            mealId: s.mealId,
            kindName: 'ジャム',
            seq: s.seq,
          },
        }
      }
      return { ...state, strip: { type: 'idle' } }
    }
    case 'undoLast': {
      const last = state.keptThisSession[state.keptThisSession.length - 1]
      if (!last) return state
      return {
        ...state,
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
