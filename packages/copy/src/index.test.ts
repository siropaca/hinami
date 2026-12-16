import assert from 'node:assert/strict'
import { test } from 'node:test'
import { copy, copyTable } from './index.ts'

test('the flat table holds every word under its path', () => {
  assert.equal(copyTable['tabs.days'], copy.tabs.days)
  assert.equal(copyTable['strip.addHint'], copy.strip.addHint)
  assert.equal(copyTable.logo, copy.logo)
})

test('ids are dotted lower camel case, so each turns into one Swift name', () => {
  for (const id of Object.keys(copyTable)) {
    assert.match(id, /^[a-z][A-Za-z0-9]*(\.[a-z][A-Za-z0-9]*)*$/, id)
  }
})

test('no word is empty', () => {
  for (const [id, word] of Object.entries(copyTable)) {
    assert.ok(word.trim().length > 0, id)
  }
})
