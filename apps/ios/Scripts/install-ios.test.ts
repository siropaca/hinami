import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { type TestContext, test } from 'node:test'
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

const firstUdid = '00000000-0000000000000001'
const secondUdid = '00000000-0000000000000002'
const identity = `  1) ${'A'.repeat(40)} "Apple Development: Example"`

/** Runs the CLI in a disposable checkout, with every Apple command replaced. */
function installFixture(
  t: TestContext,
  options: {
    readonly matching?: string
    readonly valid?: string
    readonly registered?: readonly string[]
    readonly localProfiles?: readonly (readonly string[])[]
    readonly archiveDevices?: readonly string[]
  } = {},
) {
  const root = realpathSync(scratch(t))
  const home = join(root, 'home')
  const temp = join(root, 'temp')
  const bin = join(root, 'bin')
  const ios = join(root, 'apps/ios')
  const scripts = join(ios, 'Scripts')
  const config = join(ios, 'Config')
  const profiles = join(
    home,
    'Library/Developer/Xcode/UserData/Provisioning Profiles',
  )
  for (const folder of [temp, bin, config, scripts, profiles])
    mkdirSync(folder, { recursive: true })
  copyFileSync(
    join(import.meta.dirname, 'install-ios.ts'),
    join(scripts, 'install-ios.ts'),
  )
  cpSync(join(import.meta.dirname, 'lib'), join(scripts, 'lib'), {
    recursive: true,
  })
  writeFileSync(join(config, 'Local.example.xcconfig'), '')
  writeFileSync(
    join(config, 'Local.xcconfig'),
    'DEVELOPMENT_TEAM = T\nHONOME_BUNDLE_ID_PREFIX = example.app\n',
  )
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: root }).toString().trim()
  git('init', '-q', '-b', 'main')
  git('add', 'apps/ios/Config/Local.example.xcconfig')
  git(
    '-c',
    'user.name=Fixture',
    '-c',
    'user.email=fixture.invalid',
    '-c',
    'commit.gpgSign=false',
    '-c',
    'core.hooksPath=/dev/null',
    'commit',
    '-qm',
    '試験用',
  )
  const preload = join(root, 'preload.mjs')
  writeFileSync(
    preload,
    `
    import os from 'node:os'
    import { syncBuiltinESMExports } from 'node:module'
    os.homedir = () => ${JSON.stringify(home)}
    os.tmpdir = () => ${JSON.stringify(temp)}
    syncBuiltinESMExports()
  `,
  )
  const log = join(root, 'commands')
  const registered = join(root, 'registered')
  writeFileSync(registered, JSON.stringify(options.registered ?? []))
  const expires = new Date(Date.now() + 7 * 86400_000).toISOString()
  for (const [index, devices] of (options.localProfiles ?? []).entries()) {
    writeFileSync(
      join(profiles, `${index}.mobileprovision`),
      JSON.stringify({
        ExpirationDate: expires,
        ProvisionedDevices: devices,
        TeamIdentifier: ['T'],
        Entitlements: {
          'application-identifier': 'T.example.app',
          'get-task-allow': true,
        },
      }),
    )
  }
  const fakeCommand = `#!${process.execPath}
    const { appendFileSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs')
    const { basename, join } = require('node:path')
    const command = basename(process.argv[1])
    const args = process.argv.slice(2)
    const after = (key) => args[args.indexOf(key) + 1]
    const print = (value) => console.log(typeof value === 'string' ? value : JSON.stringify(value))
    const registered = ${JSON.stringify(registered)}
    const devices = JSON.parse(readFileSync(registered, 'utf8'))
    appendFileSync(${JSON.stringify(log)}, JSON.stringify([command, ...args]) + '\\n')
    if (command === 'security' && args[0] === 'find-identity') {
      print(args.includes('-v') ? ${JSON.stringify(options.valid ?? identity)} : ${JSON.stringify(options.matching ?? identity)})
    } else if (command === 'security' && args[0] === 'cms') {
      print(readFileSync(after('-i'), 'utf8'))
    } else if (command === 'xcrun' && args[2] === 'info') {
      const target = after('--device')
      const first = target === 'First iPhone' || target === ${JSON.stringify(firstUdid)}
      const hardware = { udid: first ? ${JSON.stringify(firstUdid)} : ${JSON.stringify(secondUdid)}, reality: 'physical', platform: 'iOS' }
      print({ result: first ? { properties: { hardware } } : { hardwareProperties: hardware } })
    } else if (command === 'xcodebuild' && args[0] === 'build' &&
               args.includes('-allowProvisioningUpdates') && args.includes('-allowProvisioningDeviceRegistration')) {
      const udid = after('-destination').split('=')[1]
      writeFileSync(registered, JSON.stringify([...devices, udid]))
    } else if (command === 'xcodebuild' && args[0] === 'archive') {
      if (!devices.length) {
        console.error('Your team has no devices from which to generate a provisioning profile.')
        process.exit(1)
      }
      const app = join(after('-archivePath'), 'Products/Applications/HONOME.app')
      mkdirSync(app, { recursive: true })
      writeFileSync(join(app, 'Info.plist'), JSON.stringify({
        CFBundleVersion: '1', HONOMECommit: ${JSON.stringify(git('rev-parse', 'HEAD'))},
        CFBundleExecutable: 'HONOME', CFBundleIdentifier: 'example.app',
      }))
      writeFileSync(join(app, 'embedded.mobileprovision'), JSON.stringify({
        ExpirationDate: ${JSON.stringify(expires)},
        ProvisionedDevices: ${JSON.stringify(options.archiveDevices ?? null)} ?? devices,
        TeamIdentifier: ['T'],
        Entitlements: { 'application-identifier': 'T.example.app', 'get-task-allow': true },
      }))
    } else if (command === 'plutil' && args[0] === '-extract') {
      const payload = JSON.parse(readFileSync(args.at(-1) === '-' ? 0 : args.at(-1), 'utf8'))
      const value = args[1].split('.').reduce((object, key) => object?.[key], payload)
      if (value === undefined) process.exit(1)
      print(value)
    } else if (command === 'xcrun' && args[0] === 'dwarfdump') {
      print('UUID: AAAAAAAA-0000-0000-0000-000000000001 (arm64)')
    } else if (command !== 'xcrun' || args[2] !== 'install') {
      console.error('Unexpected command', command, args)
      process.exit(1)
    }
  `
  for (const tool of ['security', 'xcrun', 'xcodebuild', 'plutil'])
    writeFileSync(join(bin, tool), fakeCommand, { mode: 0o755 })
  return (...targets: string[]) => {
    writeFileSync(log, '')
    const result = spawnSync(
      process.execPath,
      [
        '--import',
        preload,
        join(scripts, 'install-ios.ts'),
        'daily',
        ...targets,
      ],
      {
        cwd: root,
        encoding: 'utf8',
        env: { ...process.env, PATH: [bin, process.env.PATH].join(delimiter) },
        timeout: 20_000,
      },
    )
    assert.ifError(result.error)
    const calls = readFileSync(log, 'utf8')
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as string[])
    return { ...result, calls }
  }
}

test('a new Mac lets Xcode create an identity and register both iPhones before archiving once', (t) => {
  const install = installFixture(t, {
    valid: '0 valid identities found',
    matching: '0 identities found',
  })
  const result = install('First iPhone', secondUdid)
  assert.equal(result.status, 0, result.stderr)
  const builds = result.calls.filter(([command]) => command === 'xcodebuild')
  assert.deepEqual(
    builds.map((call) => call[1]),
    ['build', 'build', 'archive'],
  )
  for (const [call, udid] of [
    [builds[0], firstUdid],
    [builds[1], secondUdid],
  ] as const) {
    assert.ok(call)
    assert.ok(call.includes(`id=${udid}`))
    assert.ok(call.includes('-allowProvisioningUpdates'))
    assert.ok(call.includes('-allowProvisioningDeviceRegistration'))
  }
  const installs = result.calls.filter((call) => call[3] === 'install')
  assert.equal(installs.length, 2)
  assert.equal(installs[0]?.at(-1), installs[1]?.at(-1))
})

test('an existing invalid development identity stops before Xcode with the WWDR instructions', (t) => {
  const result = installFixture(t, { valid: '0 valid identities found' })(
    'First iPhone',
  )
  assert.equal(result.status, 1)
  assert.match(
    result.stderr,
    /https:\/\/www\.apple\.com\/certificateauthority\/AppleWWDRCAG3\.cer/,
  )
  assert.match(result.stderr, /ログイン.*キーチェーン/)
  assert.equal(
    result.calls.some(([command]) => command === 'xcodebuild'),
    false,
  )
})

test('adding an iPhone rebuilds a kept archive and only provisions the uncovered iPhone', (t) => {
  const install = installFixture(t, {
    registered: [firstUdid],
    localProfiles: [[firstUdid]],
  })
  const initial = install('First iPhone')
  assert.equal(initial.status, 0, initial.stderr)
  assert.deepEqual(
    initial.calls
      .filter(([command]) => command === 'xcodebuild')
      .map((call) => call[1]),
    ['archive'],
  )
  const result = install('First iPhone', secondUdid)
  assert.equal(result.status, 0, result.stderr)
  const builds = result.calls.filter(([command]) => command === 'xcodebuild')
  assert.deepEqual(
    builds.map((call) => call[1]),
    ['build', 'archive'],
  )
  assert.ok(builds[0]?.includes(`id=${secondUdid}`))
  const reused = install('First iPhone', secondUdid)
  assert.equal(reused.status, 0, reused.stderr)
  assert.equal(
    reused.calls.some(([command]) => command === 'xcodebuild'),
    false,
  )
})

test('an archive missing one requested iPhone is never installed', (t) => {
  const install = installFixture(t, {
    registered: [firstUdid, secondUdid],
    localProfiles: [[firstUdid, secondUdid]],
    archiveDevices: [firstUdid],
  })
  const result = install('First iPhone', secondUdid)
  assert.equal(result.status, 1)
  assert.match(result.stderr, new RegExp(secondUdid))
  assert.equal(
    result.calls.some((call) => call[3] === 'install'),
    false,
  )
})
