import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  clockTime,
  dayHeading,
  dayNote,
  dayOf,
  minuteOfDay,
  shortDay,
} from './dates.ts'

const today = { y: 2026, m: 11, d: 29 }

test('the day starts at 5:00', () => {
  assert.deepEqual(dayOf(new Date(2026, 10, 29, 4, 59)), {
    y: 2026,
    m: 11,
    d: 28,
  })
  assert.deepEqual(dayOf(new Date(2026, 10, 29, 5, 0)), {
    y: 2026,
    m: 11,
    d: 29,
  })
})

test('a day runs from 5:00 to 4:59', () => {
  assert.equal(minuteOfDay(5, 0), 0)
  assert.equal(minuteOfDay(23, 59), 18 * 60 + 59)
  assert.equal(minuteOfDay(0, 0), 19 * 60)
  assert.equal(minuteOfDay(4, 59), 24 * 60 - 1)
  assert.ok(minuteOfDay(1, 0) > minuteOfDay(23, 0))
})

test('headings read 今日, 昨日, then the date', () => {
  assert.equal(dayHeading(today, today), '今日')
  assert.equal(dayHeading({ y: 2026, m: 11, d: 28 }, today), '昨日')
  assert.equal(dayHeading({ y: 2026, m: 11, d: 25 }, today), '11月25日')
  assert.equal(dayHeading({ y: 2025, m: 12, d: 31 }, today), '2025年12月31日')
  assert.equal(dayNote({ y: 2026, m: 11, d: 28 }, today), '11月28日 土曜日')
  assert.equal(shortDay({ y: 2026, m: 11, d: 3 }, today), '11/3')
  assert.equal(shortDay({ y: 2025, m: 11, d: 30 }, today), '2025年11月30日')
  assert.equal(clockTime(new Date(2026, 10, 29, 9, 5)), '9:05')
})
