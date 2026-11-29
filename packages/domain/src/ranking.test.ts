import assert from 'node:assert/strict'
import { test } from 'node:test'
import { narrow, nextOpponentIndex, rankOf, settle } from './ranking.ts'

const order = ['A', 'B', 'C', 'D', 'E', 'F', 'G']

test('binary insertion follows the example in compare.md', () => {
  let lo = 0
  let hi = order.length
  const first = nextOpponentIndex(order, lo, hi)
  assert.equal(order[first ?? -1], 'D')
  ;({ lo, hi } = narrow(lo, hi, first ?? 0, true))
  const second = nextOpponentIndex(order, lo, hi)
  assert.equal(order[second ?? -1], 'B')
  ;({ lo, hi } = narrow(lo, hi, second ?? 0, false))
  assert.deepEqual({ lo, hi }, { lo: 2, hi: 3 })
  assert.deepEqual(rankOf({ order, pending: [{ itemId: 'H', lo, hi }] }, 'H'), {
    state: 'tentative',
    value: 3,
  })
  const third = nextOpponentIndex(order, lo, hi)
  assert.equal(order[third ?? -1], 'C')
  ;({ lo, hi } = narrow(lo, hi, third ?? 0, true))
  assert.deepEqual({ lo, hi }, { lo: 2, hi: 2 })
})

test('a pending item ties with the decided item at its highest place', () => {
  const tier = { order, pending: [{ itemId: 'H', lo: 2, hi: 3 }] }
  assert.deepEqual(rankOf(tier, 'H'), { state: 'tentative', value: 3 })
  assert.deepEqual(rankOf(tier, 'C'), { state: 'decided', value: 3 })
  assert.deepEqual(rankOf(tier, 'D'), { state: 'decided', value: 5 })
  assert.deepEqual(rankOf(tier, 'A'), { state: 'decided', value: 1 })
  assert.deepEqual(rankOf(tier, 'Z'), { state: 'none' })
})

test('cannot-compare items are skipped for the nearest other one', () => {
  assert.equal(nextOpponentIndex(order, 0, 7, new Set(['D'])), 2)
  assert.equal(nextOpponentIndex(order, 3, 3), undefined)
})

test('settling shifts later gaps of pending items', () => {
  const tier = settle(
    { order: ['A', 'B'], pending: [{ itemId: 'P', lo: 1, hi: 2 }] },
    'N',
    1,
  )
  assert.deepEqual(tier.order, ['A', 'N', 'B'])
  assert.deepEqual(tier.pending, [{ itemId: 'P', lo: 1, hi: 3 }])
})
