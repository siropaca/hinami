import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  type Achievement,
  type AchievementStage,
  stageStampWords,
  stageWords,
} from './model.ts'

/**
 * Makes an achievement for the cases, with what the cases vary.
 * @param fields - Subject, unit and whether it collects.
 * @returns The achievement.
 */
function achievement(
  fields: Pick<Achievement, 'subject'> &
    Partial<Pick<Achievement, 'unit' | 'collects'>>,
): Achievement {
  return {
    id: 'a',
    group: 'eat',
    shape: 'circle',
    condition: '',
    stages: [],
    count: 0,
    ...fields,
  }
}

const ten: AchievementStage = { n: 10, title: '' }

test('a stamp that collects shows the bare number; text says what was counted, with 目', () => {
  const shops = achievement({ subject: '店', unit: '軒', collects: true })
  assert.equal(stageStampWords(shops, ten), '10')
  assert.equal(stageWords(shops, ten), '10軒目')
  const kinds = achievement({ subject: '種類', unit: '種類', collects: true })
  assert.equal(stageStampWords(kinds, ten), '10')
  assert.equal(stageWords(kinds, ten), '10種類目')
  const prefectures = achievement({
    subject: '都道府県',
    unit: '都道府県',
    collects: true,
  })
  assert.equal(stageStampWords(prefectures, ten), '10')
  assert.equal(stageWords(prefectures, ten), '10都道府県目')
})

test('a stamp that counts its band again shows how it counts, in the stamp and in text', () => {
  const coffee = achievement({ subject: 'コーヒー' })
  assert.equal(stageStampWords(coffee, ten), '10回目')
  assert.equal(stageWords(coffee, ten), '10回目')
  const sameShop = achievement({ subject: '同じ店', unit: '回' })
  assert.equal(stageStampWords(sameShop, ten), '10回目')
  const sake = achievement({ subject: '日本酒', unit: '銘柄' })
  assert.equal(stageStampWords(sake, ten), '10銘柄目')
  assert.equal(stageWords(sake, ten), '10銘柄目')
})

test('a stage of one says its word, shorter in the stamp when it repeats the band', () => {
  const morning = achievement({ subject: '朝' })
  const stage: AchievementStage = {
    n: 1,
    title: '',
    word: '朝の一皿',
    stampWord: '一皿',
  }
  assert.equal(stageStampWords(morning, stage), '一皿')
  assert.equal(stageWords(morning, stage), '朝の一皿')
  const kyoto = achievement({ subject: '京都府' })
  const first: AchievementStage = { n: 1, title: '', word: 'はじめて' }
  assert.equal(stageStampWords(kyoto, first), 'はじめて')
  assert.equal(stageWords(kyoto, first), 'はじめて')
})
