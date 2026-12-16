import assert from 'node:assert/strict'
import { test } from 'node:test'
import { space, spaceGrowth, spaceGrowthFactor } from './layout.ts'

test('spaces stay at the default text size and below', () => {
  assert.equal(spaceGrowthFactor(1), 1)
  assert.equal(spaceGrowthFactor(14 / 17), 1)
})

test('spaces grow half as fast as body text', () => {
  // xxxL: body 23 of 17. AX3: body 40 of 17. The iOS app's SpaceScalingTests expect the same.
  assert.equal(Math.round(space.space4 * spaceGrowthFactor(23 / 17)), 19)
  assert.equal(Math.round(space.space4 * spaceGrowthFactor(40 / 17)), 27)
})

test('spaces stop growing at three times body text', () => {
  const most = 1 + spaceGrowth.limit * spaceGrowth.rate
  assert.equal(spaceGrowthFactor(3), most)
  assert.equal(spaceGrowthFactor(53 / 17), most)
  assert.equal(most, 2)
})
