import assert from 'node:assert/strict'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  type BuildRecord,
  buildsFolder,
  installCheckouts,
  keepArchive,
  keptFolder,
  keptProblem,
  keptRecords,
  lastBuildIs,
  leftBehind,
  lockOwner,
  parseArgs,
  signingMargin,
  signingOf,
  signingProblem,
  type Wanted,
  whyNotReuse,
  xcconfigSettings,
} from './install-ios.ts'

/**
 * Makes a folder for a test, removed when the test ends.
 * @param t - The test.
 * @param t.after - Runs a function when the test ends.
 * @returns The folder.
 */
function scratch(t: { after: (fn: () => void) => void }): string {
  const folder = mkdtempSync(join(tmpdir(), 'install-ios-test-'))
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  return folder
}

/** A build asked for, on the iPhone. */
const wanted: Wanted = {
  number: '421',
  commit: 'c421',
  kind: 'daily',
  platform: 'iphoneos',
  signing: { team: 'TEAM123456', bundleIdPrefix: 'dev.honome.personal' },
}

/** The record of the build asked for, as kept. */
const record: BuildRecord = {
  number: '421',
  commit: 'c421',
  kind: 'daily',
  configuration: 'Release-Production',
  platform: 'iphoneos',
  bundleId: 'dev.honome.personal',
  built: '2026-12-16T00:00:00.000Z',
  uuids: { arm64: 'AAAAAAAA-0000-0000-0000-000000000001' },
  archive: 'AAAAAAAA-0000-0000-0000-000000000001/HONOME.xcarchive',
  signedUntil: '2026-12-23T00:00:00.000Z',
  signing: { team: 'TEAM123456', bundleIdPrefix: 'dev.honome.personal' },
}

test('the command line names the kind, the devices and the commit', () => {
  assert.deepEqual(parseArgs(['daily', 'iPhone 16 Pro']), {
    kind: 'daily',
    platform: 'iphoneos',
    targets: ['iPhone 16 Pro'],
    commit: 'main',
  })
  assert.deepEqual(parseArgs(['dev', 'iPhone 16 Pro', 'iPhone Duo']).targets, [
    'iPhone 16 Pro',
    'iPhone Duo',
  ])
  assert.deepEqual(
    parseArgs([
      'dev',
      '--simulator',
      'HONOME iPhone 16',
      'HONOME iPhone 16',
      '--commit',
      'abc1234',
    ]),
    {
      kind: 'dev',
      platform: 'iphonesimulator',
      targets: ['HONOME iPhone 16'],
      commit: 'abc1234',
    },
  )
})

test('a wrong command line is refused', () => {
  for (const args of [
    [],
    ['nightly', 'iPhone'],
    ['daily'],
    ['daily', '--simulator'],
    ['daily', 'iPhone', '--commit'],
    ['daily', 'iPhone', '--commit', '--simulator'],
    ['daily', 'iPhone', '--force'],
  ]) {
    assert.throws(() => parseArgs(args), Error, args.join(' '))
  }
})

test('builds are kept by number and kind, the simulator builds apart', () => {
  assert.equal(
    keptFolder('421', 'daily', 'iphoneos'),
    join(buildsFolder, '421', 'daily'),
  )
  assert.equal(
    keptFolder('421', 'dev', 'iphonesimulator', '/b'),
    join('/b', '421', 'dev-simulator'),
  )
})

test('an xcconfig is read as Xcode reads it', () => {
  const settings = xcconfigSettings(
    [
      '// the team',
      'DEVELOPMENT_TEAM = TEAM123456 // the personal team',
      '#include? "Other.xcconfig"',
      'HONOME_BUNDLE_ID_PREFIX=dev.honome.old',
      'HONOME_BUNDLE_ID_PREFIX = dev.honome.personal',
      'OTHER[sdk=iphoneos*] = x',
    ].join('\n'),
  )
  assert.equal(settings.get('DEVELOPMENT_TEAM'), 'TEAM123456')
  assert.equal(settings.get('HONOME_BUNDLE_ID_PREFIX'), 'dev.honome.personal')
  assert.equal(settings.has('OTHER'), false)
})

test('signing needs a team other than the example, and the head of the bundle IDs', () => {
  assert.equal(
    signingProblem(
      'DEVELOPMENT_TEAM = TEAM123456\nHONOME_BUNDLE_ID_PREFIX = dev.honome.personal\n',
    ),
    undefined,
  )
  // A comment after the value is not the value.
  assert.equal(
    signingProblem(
      'DEVELOPMENT_TEAM = TEAM123456 // mine\nHONOME_BUNDLE_ID_PREFIX = dev.honome.personal // personal\n',
    ),
    undefined,
  )
  assert.match(
    signingProblem('HONOME_BUNDLE_ID_PREFIX = a\n') ?? '',
    /DEVELOPMENT_TEAM/,
  )
  assert.match(
    signingProblem(
      'DEVELOPMENT_TEAM = // none yet\nHONOME_BUNDLE_ID_PREFIX = a\n',
    ) ?? '',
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
  assert.deepEqual(signingOf(undefined), {})
  assert.deepEqual(signingOf('DEVELOPMENT_TEAM = T // x\n'), { team: 'T' })
})

test('a number kept for another commit stops the build', () => {
  assert.match(
    keptProblem([{ ...record, commit: 'other', kind: 'dev' }], wanted) ?? '',
    /kept for other/,
  )
  assert.equal(keptProblem([record], wanted), undefined)
})

test('the number does not go back for a kind', () => {
  const later = { ...record, number: '425', commit: 'c425' }
  assert.match(keptProblem([later], wanted) ?? '', /take the number back/)
  // Another kind, or the simulator, has numbers of its own.
  assert.equal(keptProblem([{ ...later, kind: 'dev' }], wanted), undefined)
  assert.equal(
    keptProblem([{ ...later, platform: 'iphonesimulator' }], wanted),
    undefined,
  )
  assert.equal(keptProblem([], wanted), undefined)
})

test('a kept build is installed again while its signing lasts', () => {
  const now = new Date('2026-12-18T00:00:00.000Z')
  assert.equal(whyNotReuse(record, wanted, now), undefined)
  assert.match(whyNotReuse(undefined, wanted, now) ?? '', /none/)
  assert.match(
    whyNotReuse(
      record,
      wanted,
      new Date(Date.parse(record.signedUntil ?? '') - signingMargin + 1),
    ) ?? '',
    /signing ends/,
  )
  assert.match(
    whyNotReuse({ ...record, signedUntil: undefined }, wanted, now) ?? '',
    /not known/,
  )
  assert.match(
    whyNotReuse(
      record,
      { ...wanted, signing: { ...wanted.signing, team: 'TEAM999999' } },
      now,
    ) ?? '',
    /Local.xcconfig/,
  )
  assert.match(
    whyNotReuse({ ...record, archive: undefined }, wanted, now) ?? '',
    /before builds were archived/,
  )
  // The simulator's builds are not signed.
  assert.equal(
    whyNotReuse(
      { ...record, platform: 'iphonesimulator', signedUntil: undefined },
      { ...wanted, platform: 'iphonesimulator' },
      now,
    ),
    undefined,
  )
})

test('an archive is kept by its UUID, and an archive made again keeps the earlier one', (t) => {
  const root = scratch(t)
  const folder = keptFolder('421', 'daily', 'iphoneos', root)
  /**
   * Makes an archive with a dSYM.
   * @param name - Its folder's name.
   * @returns The archive.
   */
  const made = (name: string) => {
    const archive = join(root, name)
    mkdirSync(join(archive, 'dSYMs/HONOME.app.dSYM'), { recursive: true })
    writeFileSync(join(archive, 'Info.plist'), name)
    return archive
  }
  const first = keepArchive(made('first.xcarchive'), folder, {
    ...record,
    uuids: { arm64: 'AAAAAAAA-0000-0000-0000-000000000001' },
  })
  assert.equal(
    first.archive,
    'AAAAAAAA-0000-0000-0000-000000000001/HONOME.xcarchive',
  )
  const second = keepArchive(made('second.xcarchive'), folder, {
    ...record,
    uuids: {
      x86_64: 'BBBBBBBB-0000-0000-0000-000000000003',
      arm64: 'BBBBBBBB-0000-0000-0000-000000000002',
    },
  })
  assert.equal(
    second.archive,
    'BBBBBBBB-0000-0000-0000-000000000002/HONOME.xcarchive',
  )
  for (const kept of [first, second]) {
    const archive = join(folder, kept.archive ?? '')
    assert.ok(existsSync(join(archive, 'dSYMs/HONOME.app.dSYM')))
    assert.deepEqual(
      JSON.parse(readFileSync(join(archive, '../build.json'), 'utf8')),
      kept,
    )
  }
  assert.ok(!existsSync(join(root, 'first.xcarchive')))
  // The kind's own record is the archive installed last.
  assert.deepEqual(
    JSON.parse(readFileSync(join(folder, 'build.json'), 'utf8')),
    second,
  )
  assert.deepEqual(
    keptRecords(root)
      .map((r) => r.archive)
      .sort(),
    [first.archive, second.archive, second.archive],
  )
})

test('the build history is read for its last build', () => {
  const history = JSON.stringify({
    firstOpened: '2026-12-16T00:00:00Z',
    entries: [
      { build: { number: '420', commit: 'c420' }, firstOpened: 'x' },
      { build: { number: '421', commit: 'c421' }, firstOpened: 'y' },
    ],
  })
  assert.equal(lastBuildIs(history, '421', 'c421'), true)
  assert.equal(lastBuildIs(history, '420', 'c420'), false)
  assert.equal(lastBuildIs(history, '421', 'other'), false)
  assert.equal(lastBuildIs('{"entries": [', '421', 'c421'), false)
})

test('the checkouts the tool made are found among the worktrees', () => {
  const porcelain = [
    'worktree /repo',
    'HEAD 1234',
    'branch refs/heads/main',
    '',
    'worktree /private/var/folders/x/T/honome-install-421-abc/checkout',
    'HEAD 5678',
    'detached',
    '',
    'worktree /repo/.claude/worktrees/agent-1',
    'HEAD 9abc',
    '',
  ].join('\n')
  assert.deepEqual(installCheckouts(porcelain), [
    '/private/var/folders/x/T/honome-install-421-abc/checkout',
  ])
})

test('a work folder is left behind when its run has ended', (t) => {
  const work = scratch(t)
  const alive = (pid: number) => pid === 100
  writeFileSync(join(work, 'pid'), '100\n')
  assert.equal(leftBehind(work, alive), false)
  writeFileSync(join(work, 'pid'), '200\n')
  assert.equal(leftBehind(work, alive), true)
  // Without a run's name, by its age.
  rmSync(join(work, 'pid'))
  assert.equal(leftBehind(work, alive), false)
  const old = new Date(Date.now() - 2 * 60 * 60 * 1000)
  utimesSync(work, old, old)
  assert.equal(leftBehind(work, alive), true)
})

test('the lock files of the builds are told by the work folder they belong to', () => {
  assert.equal(
    lockOwner(
      '_private_var_folders_ab_cd_T_honome-install-421-09Wt36_DerivedData_SourcePackages_workspace-state.json.lock',
    ),
    'honome-install-421-09Wt36',
  )
  assert.equal(lockOwner('honome-install-421-09Wt36'), undefined)
  assert.equal(
    lockOwner('_private_var_folders_ab_cd_T_other_DerivedData_x.lock'),
    undefined,
  )
})
