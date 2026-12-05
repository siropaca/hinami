import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  achievementStampText,
  fitStampLine,
  fitStampSubject,
  stampDate,
  stampGeometry,
  stampMinSqueeze,
  stampSubjectSize,
  stampTilt,
  stampTiltRange,
} from './stamps.ts'

const shapes = ['circle', 'square', 'oval'] as const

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

test('short subjects are set at the largest size in every shape', () => {
  for (const shape of shapes)
    for (const subject of [
      'パン',
      '焼き鳥',
      'ラーメン',
      '同じ店',
      '鹿児島県',
    ]) {
      const f = fitStampSubject(subject, shape)
      assert.equal(f.size, stampSubjectSize.max, `${shape} ${subject}`)
      assert.equal(f.squeeze, 1, `${shape} ${subject}`)
    }
})

test('the subject stays between the band lines', () => {
  for (const shape of shapes) {
    const { band } = stampGeometry[shape]
    const f = fitStampSubject('ラーメン', shape)
    assert.ok(f.y - f.size * 0.88 > -band && f.y + f.size * 0.12 < band, shape)
  }
})

test('longer subjects are set smaller, then squeezed, up to a limit', () => {
  for (const subject of ['ウイスキー', 'ハンバーガー', 'クラフトビール']) {
    const f = fitStampSubject(subject, 'circle')
    assert.ok(f.size < stampSubjectSize.max && f.squeeze === 1, subject)
  }
  const ten = fitStampSubject('ノンアルコールビール', 'circle')
  assert.ok(ten.size === stampSubjectSize.min && ten.squeeze < 1 && ten.fits)
  const eleven = fitStampSubject('ノンアルコールカクテル', 'circle')
  assert.ok(!eleven.fits && eleven.squeeze < stampMinSqueeze)
})

test('counts fit the bottom line as set', () => {
  for (const shape of shapes)
    for (const bottom of ['2回', '100回', '50種類', '100軒', 'はじめて'])
      assert.equal(
        fitStampLine(
          bottom,
          shape,
          stampGeometry[shape].bottomY,
          achievementStampText.bottom.size,
        ).squeeze,
        1,
        `${shape} ${bottom}`,
      )
})
