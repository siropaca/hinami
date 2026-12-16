import assert from 'node:assert/strict'
import { test } from 'node:test'
import { logoLockupHorizontal, logoWordmark } from './logo.ts'

test('the horizontal lockup sets the plate centre on the middle of the letters and of its box', () => {
  const { height, symbol, wordmark } = logoLockupHorizontal
  const [, , , boxHeight = 0] = logoWordmark.viewBox.split(' ').map(Number)
  const plate = symbol.translateY + 50 * symbol.scale
  const letters = wordmark.translateY + (boxHeight * wordmark.scale) / 2
  assert.ok(Math.abs(plate - letters) < 0.01, `${plate} ${letters}`)
  assert.ok(Math.abs(plate - height / 2) < 0.01, `${plate} ${height / 2}`)
})
