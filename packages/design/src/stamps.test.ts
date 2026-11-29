import assert from 'node:assert/strict'
import { test } from 'node:test'
import { stampDate, stampTilt, stampTiltRange } from './stamps.ts'

test('stampTilt stays in range and is stable', () => {
  for (const seed of ['a', 'ach-coffee-10', 'record-2026-11-29', '']) {
    const t = stampTilt(seed)
    assert.ok(
      t >= stampTiltRange.min && t <= stampTiltRange.max,
      `${seed}: ${t}`,
    )
    assert.equal(stampTilt(seed), t)
  }
})

test('stampDate prints yy.mm.dd', () => {
  assert.equal(stampDate(new Date(2026, 10, 29)), '26.11.29')
  assert.equal(stampDate(new Date(2027, 0, 3)), '27.01.03')
})
