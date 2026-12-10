import type { Feeling, Rank } from '@hinami/domain'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { kindName } from '../../mock/selectors'
import { type MockAction, useMockStore } from '../../mock/store'
import {
  answerActions,
  applyActions,
  type CompareStep,
  cannotActions,
  nextCompareStep,
  rankNow,
  selectCompareQuestion,
  selectSettled,
} from '../../mock/taste'
import { CompareScreen } from '../../screens/taste/CompareScreen'
import type { CompareVM } from '../../screens/taste/types'
import { rankSettledHaptic } from './haptics'

/** A place decided in this sitting, shown until 続けて比べる. */
interface Settled {
  readonly feeling: Feeling
  readonly itemId: string
  readonly from: Rank
}

/**
 * The note shown when an item is left before its place is decided (nobody left to compare with).
 * @param name - The item's name.
 * @param rank - Its rank now.
 * @returns Note text.
 */
function leftNotice(name: string, rank: Rank): string {
  return rank.state === 'none'
    ? `「${name}」は、ほかに比べられる品がないので、まだ比べていない品のままにしました。`
    : `「${name}」は、ほかに比べられる品がないので、いまの仮の順位のままにしました。`
}

/** 比べる (modal), opened from 「自分の順位」 on a kind page. Every answer goes to the store at once. */
export default function CompareRoute() {
  const { kind } = useLocalSearchParams<{ kind: string }>()
  const router = useRouter()
  const { state, dispatch } = useMockStore()
  const [settled, setSettled] = useState<Settled>()
  const [notice, setNotice] = useState<string>()
  const [answered, setAnswered] = useState(0)
  const step = nextCompareStep(state, kind)
  const vm: CompareVM = settled
    ? selectSettled(state, kind, settled.feeling, settled.itemId, settled.from)
    : step
      ? selectCompareQuestion(state, step, notice)
      : {
          type: 'empty',
          kindName: kindName(kind),
          reason: answered > 0 ? 'done' : 'nothing',
        }
  const run = (current: CompareStep, actions: readonly MockAction[]) => {
    for (const a of actions) dispatch(a)
    const next = applyActions(state, actions)
    const following = nextCompareStep(next, kind)
    const left =
      following !== undefined && following.subjectId !== current.subjectId
    const name =
      state.items.find((i) => i.id === current.subjectId)?.name ??
      kindName(kind)
    setNotice(
      left
        ? leftNotice(
            name,
            rankNow(next, kind, current.feeling, current.subjectId),
          )
        : undefined,
    )
  }
  return (
    <>
      <Stack.Screen options={{ presentation: 'modal' }} />
      <CompareScreen
        vm={vm}
        onClose={() => router.back()}
        onChoose={(side) => {
          if (!step) return
          const from = rankNow(state, kind, step.feeling, step.subjectId)
          const result = answerActions(step, side === 'subject')
          setAnswered((n) => n + 1)
          if (result.settled) {
            for (const a of result.actions) dispatch(a)
            setNotice(undefined)
            setSettled({ feeling: step.feeling, itemId: step.subjectId, from })
            return
          }
          run(step, result.actions)
        }}
        onCannot={() => {
          if (step) run(step, cannotActions(step))
        }}
        onNext={() => setSettled(undefined)}
        onSettle={rankSettledHaptic}
      />
    </>
  )
}
