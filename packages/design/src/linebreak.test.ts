import assert from 'node:assert/strict'
import { test } from 'node:test'
import { breakName, fitName, phraseBreak } from './linebreak.ts'

const noStart = /^[ーぁぃぅぇぉっゃゅょァィゥェォッャュョ、。・）」]/

test('never starts a line with ー or a small kana', () => {
  for (const name of [
    'わが家のキーマカレー',
    '特製濃厚煮干し醤油らーめん 味玉のせ',
    'ブルゴーニュ ピノ・ノワール ヴィエイユ・ヴィーニュ 2019',
    'チョコレートケーキ',
  ]) {
    for (const per of [3, 4, 5, 6, 7, 8]) {
      for (const line of breakName(name, per) ?? []) {
        assert.ok(!noStart.test(line), `${name} @${per}: "${line}"`)
      }
    }
  }
})

test('breaks where the script changes', () => {
  assert.deepEqual(breakName('わが家のキーマカレー', 7, true), [
    'わが家の',
    'キーマカレー',
  ])
  assert.equal(breakName('わが家のキーマカレー', 5.4, true), undefined)
  assert.deepEqual(
    breakName('特製濃厚煮干し醤油らーめん 味玉のせ', 7.5, true),
    ['特製濃厚煮干し', '醤油らーめん', '味玉のせ'],
  )
})

test('keeps latin words whole and fits the box', () => {
  assert.deepEqual(breakName('Château Margaux 2015', 6), [
    'Château',
    'Margaux',
    '2015',
  ])
  const kima = fitName('わが家のキーマカレー', 92, 17, 9.5, 4)
  assert.deepEqual(kima.lines, ['わが家の', 'キーマカレー'])
  const f = fitName(
    'ブルゴーニュ ピノ・ノワール ヴィエイユ・ヴィーニュ 2019',
    92,
    17,
    9.5,
    4,
  )
  assert.ok(f.lines.length <= 4)
  assert.ok(f.fontSize >= 9.5)
})

test('cuts with an ellipsis when nothing fits', () => {
  const f = fitName(
    'とても長い名前がいくつも続いて終わらない品の名前です',
    30,
    12,
    9,
    2,
  )
  assert.equal(f.truncated, true)
  assert.equal(f.lines.length, 2)
  assert.ok(f.lines[1]?.endsWith('…'))
})

test('titles break after particles and commas', () => {
  assert.equal(
    phraseBreak('好き嫌いはないほうです', 6),
    '好き嫌いは\nないほうです',
  )
  assert.equal(phraseBreak('コーヒー、ふたたび', 6), 'コーヒー、\nふたたび')
  assert.equal(phraseBreak('三度ある', 6), '三度ある')
})
