import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spaceGrowth, spaceGrowthFactor } from './layout.ts'

// The grown spaces themselves are shared cases (cases/scaledSpace.json, run by cases.test.ts).

test('spaces stop growing at three times body text', () => {
  const most = 1 + spaceGrowth.limit * spaceGrowth.rate
  assert.equal(spaceGrowthFactor(3), most)
  assert.equal(spaceGrowthFactor(53 / 17), most)
  assert.equal(most, 2)
})
