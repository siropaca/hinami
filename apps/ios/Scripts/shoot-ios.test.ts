import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  DEVICES,
  type ShotSettings,
  shotSettings,
  TEXT_SIZES,
} from '../../../.claude/skills/stage-flow/scripts/build.mjs'
import {
  appsOutOfStep,
  CONTENT_SIZES,
  DUO_FORMS,
  hasSettled,
  type ListedApp,
  planShots,
  releaseLock,
  simulatorKind,
  takeLock,
} from './shoot-ios.ts'

/**
 * A shot's settings, read as the tools read them.
 * @param id - The shot's id.
 * @param path - Its path.
 * @param device - Its device, if it sets one.
 * @returns The settings.
 */
function shot(id: string, path: string, device?: string): ShotSettings {
  return shotSettings({ id, path, ...(device ? { device } : {}) })
}

test('every device of the mock has a simulator, and every text size its name', () => {
  for (const device of Object.keys(DEVICES)) simulatorKind(device)
  assert.equal(simulatorKind('duo-open'), 'duo')
  assert.equal(simulatorKind('se'), 'se')
  assert.throws(() => simulatorKind('duo'))
  assert.throws(() => simulatorKind('ipad'))
  for (const size of TEXT_SIZES) assert.ok(CONTENT_SIZES[size], size)
})

test('the shots are taken simulator by simulator, and on the Duo form by form', () => {
  const plan = planShots([
    shot('library-default', '/library'),
    shot('library-duo-outer', '/library?device=duo-outer'),
    shot('library-se', '/library?device=se'),
    shot('library-duo-open', '/library?device=duo-open'),
    shot('days-duo-outer', '/?device=duo-outer'),
    shot('library-ax-text', '/library?text=ax3'),
  ])
  assert.deepEqual(
    plan.map((p) => p.shot.id),
    [
      'library-default',
      'library-ax-text',
      'library-duo-outer',
      'days-duo-outer',
      'library-duo-open',
      'library-se',
    ],
  )
  assert.deepEqual(plan[2]?.form, DUO_FORMS['duo-outer'])
  assert.equal(plan[1]?.contentSize, 'accessibility-extra-large')
  assert.equal(plan[0]?.contentSize, 'large')
})

test('the home screen is not taken on the Duo', () => {
  assert.throws(
    () => planShots([shot('icon', '/app-icon?device=duo-outer')]),
    /iPhone only/,
  )
})

test('the screen has settled when its last screenshots are the same', () => {
  const a = Buffer.from([1, 2, 3])
  const b = Buffer.from([1, 2, 4])
  assert.equal(hasSettled([]), false)
  assert.equal(hasSettled([a, a]), false)
  assert.equal(hasSettled([a, a, a]), true)
  assert.equal(hasSettled([b, a, a, a]), true)
  assert.equal(hasSettled([a, a, b]), false)
  assert.equal(hasSettled([a, b, a]), false)
  assert.equal(hasSettled([a, a], 2), true)
})

test('one run at a time holds the lock of the simulators', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'shoot-ios-test-'))
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  const lock = join(folder, 'lock')
  const running = new Set([100])
  const alive = (pid: number) => running.has(pid)
  takeLock(lock, 100, alive)
  assert.equal(readFileSync(join(lock, 'pid'), 'utf8'), '100\n')
  assert.throws(() => takeLock(lock, 200, alive), /pid 100/)
  // Another run does not let go of a lock it does not hold.
  releaseLock(lock, 200)
  assert.ok(existsSync(lock))
  // A lock whose run ended without letting it go is taken over.
  running.delete(100)
  takeLock(lock, 200, alive)
  assert.equal(readFileSync(join(lock, 'pid'), 'utf8'), '200\n')
  releaseLock(lock, 200)
  assert.ok(!existsSync(lock))
  assert.ok(!existsSync(`${lock}.200`))
})

test('a simulator lists its apps as they are only when every listed build is there and every build there is listed', () => {
  const folder = '/sim/data/Containers/Bundle/Application'
  const before = `${folder}/AAAA/HONOME.app`
  const after = `${folder}/BBBB/HONOME.app`
  /**
   * The list of apps of a simulator with the OS's own apps and, if given, the build.
   * @param path - The build's .app, if it is listed.
   * @returns The list, as `simctl listapps` writes it.
   */
  const listing = (path?: string): Record<string, ListedApp> => ({
    'com.apple.mobilesafari': {
      ApplicationType: 'System',
      Path: '/runtime/Applications/MobileSafari.app',
    },
    ...(path
      ? { 'dev.honome.unsigned.dev': { ApplicationType: 'User', Path: path } }
      : {}),
  })
  assert.equal(appsOutOfStep(listing(after), [after]), undefined)
  assert.equal(appsOutOfStep(listing(), []), undefined)
  // Written over just before the shutdown: listed in the folder of the build before, now gone.
  assert.match(
    appsOutOfStep(listing(before), [after]) ?? '',
    /dev\.honome\.unsigned\.dev is listed at .*AAAA.*not there/,
  )
  // Taken off just before the shutdown: still listed.
  assert.match(appsOutOfStep(listing(before), []) ?? '', /AAAA.*not there/)
  // Put on just before the shutdown: not listed yet, so it would be written over unkept.
  assert.match(appsOutOfStep(listing(), [after]) ?? '', /BBBB.*not listed/)
})
