import assert from 'node:assert/strict'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  buildsFolder,
  keptFolder,
  parseArgs,
  signingProblem,
} from './install-ios.ts'

test('the command line names the kind, the device and the commit', () => {
  assert.deepEqual(parseArgs(['daily', 'iPhone 16 Pro']), {
    kind: 'daily',
    target: { type: 'device', device: 'iPhone 16 Pro' },
    commit: 'main',
  })
  assert.deepEqual(
    parseArgs([
      'dev',
      '--simulator',
      'HONOME iPhone 16',
      '--commit',
      'abc1234',
    ]),
    {
      kind: 'dev',
      target: { type: 'simulator', simulator: 'HONOME iPhone 16' },
      commit: 'abc1234',
    },
  )
})

test('a wrong command line is refused', () => {
  for (const args of [
    [],
    ['nightly', 'iPhone'],
    ['daily'],
    ['daily', 'iPhone', '--simulator', 'x'],
    ['daily', 'iPhone', 'extra'],
    ['daily', 'iPhone', '--commit'],
    ['daily', 'iPhone', '--force'],
  ]) {
    assert.throws(() => parseArgs(args), Error, args.join(' '))
  }
})

test('builds are kept by number and kind, the simulator builds apart', () => {
  assert.equal(
    keptFolder('421', 'daily', { type: 'device', device: 'x' }),
    join(buildsFolder, '421', 'daily'),
  )
  assert.equal(
    keptFolder('421', 'dev', { type: 'simulator', simulator: 'x' }),
    join(buildsFolder, '421', 'dev-simulator'),
  )
})

test('signing needs a team other than the example, and the head of the bundle IDs', () => {
  assert.equal(
    signingProblem(
      'DEVELOPMENT_TEAM = TEAM123456\nHONOME_BUNDLE_ID_PREFIX = dev.honome.personal\n',
    ),
    undefined,
  )
  assert.match(
    signingProblem('HONOME_BUNDLE_ID_PREFIX = a\n') ?? '',
    /DEVELOPMENT_TEAM/,
  )
  assert.match(
    signingProblem('DEVELOPMENT_TEAM =\nHONOME_BUNDLE_ID_PREFIX = a\n') ?? '',
    /DEVELOPMENT_TEAM/,
  )
  assert.match(
    signingProblem(
      'DEVELOPMENT_TEAM = ABCDE12345\nHONOME_BUNDLE_ID_PREFIX = a\n',
    ) ?? '',
    /example/,
  )
  assert.match(
    signingProblem('DEVELOPMENT_TEAM = TEAM123456\n') ?? '',
    /HONOME_BUNDLE_ID_PREFIX/,
  )
})
