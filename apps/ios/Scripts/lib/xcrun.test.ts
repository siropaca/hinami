import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isAlive, parseUuids } from './xcrun.ts'

test('the UUIDs of a binary are read by architecture', () => {
  assert.deepEqual(
    parseUuids(
      [
        'UUID: 1a2b3c4d-0000-1111-2222-333344445555 (arm64) /b/HONOME.app/HONOME',
        'UUID: 9F8E7D6C-0000-1111-2222-333344445555 (x86_64) /b/HONOME.app/HONOME',
      ].join('\n'),
    ),
    {
      arm64: '1A2B3C4D-0000-1111-2222-333344445555',
      x86_64: '9F8E7D6C-0000-1111-2222-333344445555',
    },
  )
  assert.deepEqual(parseUuids('error: no such file'), {})
})

test('a process is alive while it runs', () => {
  assert.equal(isAlive(process.pid), true)
  assert.equal(isAlive(2 ** 22 + 12345), false)
})
