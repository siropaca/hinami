import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  achievementStampText,
  achievementTopSpec,
  fitStampLine,
  type StampShape,
  stampDate,
  stampGeometry,
  stampMinSqueeze,
  stampTilt,
  stampTiltRange,
} from './stamps.ts'

/**
 * Fits the top line of an achievement stamp.
 * @param top - The word.
 * @param shape - The stamp's shape.
 * @returns How it sits.
 */
function fitTop(top: string, shape: StampShape = 'circle') {
  return fitStampLine(
    top,
    shape,
    stampGeometry[shape].topY,
    achievementTopSpec(top).size,
  )
}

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

test('short names and prefectures fit the top line as set', () => {
  for (const top of ['パン', '焼き鳥', 'ラーメン', 'ウイスキー', '家ごはん'])
    assert.equal(fitTop(top).squeeze, 1, top)
  for (const top of ['京都府', '鹿児島県', '都道府県'])
    assert.equal(fitTop(top, 'oval').squeeze, 1, top)
})

test('long kind names are squeezed sideways, not past the limit', () => {
  for (const top of [
    'ハンバーガー',
    'チョコレート',
    'クラフトビール',
    'アイスクリーム',
  ]) {
    const f = fitTop(top)
    assert.ok(f.squeeze < 1 && f.fits, `${top}: ${f.squeeze}`)
  }
  const tooLong = fitTop('スパークリングワイン')
  assert.ok(!tooLong.fits && tooLong.squeeze < stampMinSqueeze)
})

test('counts fit the bottom line as set', () => {
  for (const shape of ['circle', 'square', 'oval'] as const)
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
