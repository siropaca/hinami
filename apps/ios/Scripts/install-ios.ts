/**
 * Makes a build of the iOS app from a commit and installs it on the maker's iPhone
 * (docs/stages/0/tech.md "版を作って入れる道具"). Runs on Node's own type stripping, with no
 * dependencies; needs a Mac with Xcode.
 *
 *   node apps/ios/Scripts/install-ios.ts <daily | dev> <device> [--commit <ref>]
 *   node apps/ios/Scripts/install-ios.ts <daily | dev> --simulator <name | udid> [--commit <ref>]
 *
 * - daily is the app of every day (Release × Production), dev the development build
 *   (Release × Development). Both sit side by side on one iPhone.
 * - The build is made from a commit (main's tip unless --commit says another) checked out with
 *   `git worktree` into a folder of its own outside the repository, so that changes in the
 *   working tree, which other sessions share, never get into a build. The folder is removed
 *   afterwards.
 * - The build number (CFBundleVersion) is the count of commits up to the commit, and the
 *   commit's SHA goes into the Info.plist (HONOMECommit).
 * - The .app and its dSYM are kept in ~/Library/Developer/HONOME/builds/<number>/<kind>/, with
 *   build.json, to read the reports of the build's crashes.
 * - The device is the iPhone's name, UDID or another identifier `xcrun devicectl` takes
 *   (`xcrun devicectl list devices` lists them). The build is signed with the team of
 *   apps/ios/Config/Local.xcconfig, which git does not hold: it is copied from this checkout or
 *   the main one.
 * - --simulator builds for the simulator, unsigned, installs it there, opens it and reads the
 *   build history the app writes: a check of the tool without an iPhone.
 */
import { spawnSync } from 'node:child_process'
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

/** The root of this checkout. */
const repoRoot = resolve(import.meta.dirname, '../../..')

/** Where the builds are kept, one folder for each build number. */
export const buildsFolder = join(homedir(), 'Library/Developer/HONOME/builds')

/** The kinds of build: their scheme and configuration. */
export const kinds = {
  daily: { scheme: 'HONOME', configuration: 'Release-Production' },
  dev: { scheme: 'HONOME Dev', configuration: 'Release-Development' },
} as const

/** A kind of build. */
export type Kind = keyof typeof kinds

/** Where the build goes: the maker's iPhone or a simulator. */
export type Target =
  | { readonly type: 'device'; readonly device: string }
  | { readonly type: 'simulator'; readonly simulator: string }

/** What the command line asks for. */
export interface Request {
  readonly kind: Kind
  readonly target: Target
  readonly commit: string
}

/** What is written beside each kept build, to match it with its crash reports. */
export interface BuildRecord {
  readonly number: string
  readonly commit: string
  readonly kind: Kind
  readonly configuration: string
  readonly platform: 'iphoneos' | 'iphonesimulator'
  readonly bundleId: string
  readonly built: string
}

/**
 * Reads the command line.
 * @param args - The arguments.
 * @returns What it asks for.
 * @throws When it cannot be read.
 */
export function parseArgs(args: readonly string[]): Request {
  const usage =
    'usage: install-ios.ts <daily | dev> (<device> | --simulator <name | udid>) [--commit <ref>]'
  const rest = [...args]
  let commit = 'main'
  let simulator: string | undefined
  const words: string[] = []
  while (rest.length > 0) {
    const arg = rest.shift() ?? ''
    if (arg === '--commit' || arg === '--simulator') {
      const value = rest.shift()
      if (!value) throw new Error(`${arg} needs a value\n${usage}`)
      if (arg === '--commit') commit = value
      else simulator = value
    } else if (arg.startsWith('--')) {
      throw new Error(`unknown option ${arg}\n${usage}`)
    } else {
      words.push(arg)
    }
  }
  const [kind, device, ...extra] = words
  if (kind !== 'daily' && kind !== 'dev') throw new Error(usage)
  if (extra.length > 0 || (device && simulator) || (!device && !simulator))
    throw new Error(usage)
  return {
    kind,
    target: simulator
      ? { type: 'simulator', simulator }
      : { type: 'device', device: device ?? '' },
    commit,
  }
}

/**
 * The folder a build is kept in.
 * @param number - The build number.
 * @param kind - The kind of build.
 * @param target - Where it goes.
 * @returns The folder.
 */
export function keptFolder(number: string, kind: Kind, target: Target): string {
  const name = target.type === 'device' ? kind : `${kind}-simulator`
  return join(buildsFolder, number, name)
}

/**
 * Whether the signing settings are filled in, not left as in Local.example.xcconfig.
 * @param text - The text of Local.xcconfig.
 * @returns What is wrong, or undefined.
 */
export function signingProblem(text: string): string | undefined {
  const team = /^\s*DEVELOPMENT_TEAM\s*=\s*(\S*)\s*$/m.exec(text)?.[1]
  if (!team) return 'DEVELOPMENT_TEAM is not set'
  if (team === 'ABCDE12345')
    return 'DEVELOPMENT_TEAM is still the example of Local.example.xcconfig'
  if (!/^\s*HONOME_BUNDLE_ID_PREFIX\s*=\s*\S+/m.test(text))
    return 'HONOME_BUNDLE_ID_PREFIX is not set'
  return undefined
}

/**
 * Runs a command; throws with the end of what it said when it fails.
 * @param command - The command.
 * @param args - Its arguments.
 * @param cwd - The folder to run it in.
 * @param show - Whether to show what it says as it runs (the build).
 * @returns Its standard output, when it is not shown.
 */
function run(
  command: string,
  args: readonly string[],
  cwd = repoRoot,
  show = false,
): string {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    stdio: show ? 'inherit' : 'pipe',
    maxBuffer: 256 * 1024 * 1024,
  })
  if (result.status !== 0) {
    const said = `${result.stdout ?? ''}${result.stderr ?? ''}`
      .trim()
      .split('\n')
      .slice(-30)
    throw new Error(`${command} ${args.join(' ')} failed\n${said.join('\n')}`)
  }
  return result.stdout ?? ''
}

/**
 * Finds Local.xcconfig in this checkout, or in the main checkout when this is a worktree.
 * @returns Its path, or undefined.
 */
function findLocalConfig(): string | undefined {
  const relativePath = 'apps/ios/Config/Local.xcconfig'
  const common = resolve(
    repoRoot,
    run('git', ['rev-parse', '--git-common-dir']).trim(),
  )
  return [
    join(repoRoot, relativePath),
    join(dirname(common), relativePath),
  ].find((p) => existsSync(p))
}

/**
 * Reads a key of a built app's Info.plist.
 * @param app - The .app folder.
 * @param key - The key.
 * @returns Its value.
 */
function infoValue(app: string, key: string): string {
  return run('plutil', [
    '-extract',
    key,
    'raw',
    '-o',
    '-',
    join(app, 'Info.plist'),
  ]).trim()
}

/**
 * Keeps the .app and its dSYM, with a record of the build.
 * @param products - The folder the build wrote them to.
 * @param folder - Where to keep them.
 * @param record - The record of the build.
 * @returns The kept .app.
 * @throws When the folder holds a build of another commit under the same number.
 */
function keep(products: string, folder: string, record: BuildRecord): string {
  const recordFile = join(folder, 'build.json')
  if (existsSync(recordFile)) {
    const before = JSON.parse(readFileSync(recordFile, 'utf8')) as BuildRecord
    if (before.commit !== record.commit) {
      throw new Error(
        `${folder} keeps build ${record.number} of ${before.commit}, not of ${record.commit}. ` +
          'Its dSYM reads that commit’s crash reports: move it away by hand if it is not needed',
      )
    }
  }
  rmSync(folder, { recursive: true, force: true })
  mkdirSync(folder, { recursive: true })
  for (const name of ['HONOME.app', 'HONOME.app.dSYM']) {
    const from = join(products, name)
    if (!existsSync(from)) throw new Error(`the build made no ${name}`)
    cpSync(from, join(folder, name), {
      recursive: true,
      verbatimSymlinks: true,
    })
  }
  writeFileSync(recordFile, `${JSON.stringify(record, null, 2)}\n`)
  return join(folder, 'HONOME.app')
}

/**
 * Installs the build on a simulator, opens it, and reads back the build it wrote in its history.
 * @param app - The .app.
 * @param simulator - The simulator's name or UDID.
 * @returns The last entry of the build history.
 */
function installOnSimulator(app: string, simulator: string): string {
  const bundleId = infoValue(app, 'CFBundleIdentifier')
  spawnSync('xcrun', ['simctl', 'boot', simulator])
  run('xcrun', ['simctl', 'bootstatus', simulator, '-b'])
  run('xcrun', ['simctl', 'install', simulator, app])
  run('xcrun', [
    'simctl',
    'launch',
    '--terminate-running-process',
    simulator,
    bundleId,
  ])
  const data = run('xcrun', [
    'simctl',
    'get_app_container',
    simulator,
    bundleId,
    'data',
  ]).trim()
  const history = join(
    data,
    'Library/Application Support/HONOME/BuildHistory.json',
  )
  for (let i = 0; i < 50 && !existsSync(history); i++) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200)
  }
  if (!existsSync(history))
    throw new Error('the app did not write its build history')
  return readFileSync(history, 'utf8')
}

/**
 * Runs the tool.
 * @param args - The command line arguments.
 * @returns The exit code.
 */
function main(args: readonly string[]): number {
  const request = parseArgs(args)
  const { scheme, configuration } = kinds[request.kind]
  const onDevice = request.target.type === 'device'
  const commit = run('git', [
    'rev-parse',
    '--verify',
    `${request.commit}^{commit}`,
  ]).trim()
  const number = run('git', ['rev-list', '--count', commit]).trim()

  const localConfig = findLocalConfig()
  if (onDevice) {
    const problem = localConfig
      ? signingProblem(readFileSync(localConfig, 'utf8'))
      : 'apps/ios/Config/Local.xcconfig is missing'
    if (problem) {
      console.error(
        `${problem}. Copy apps/ios/Config/Local.example.xcconfig to Local.xcconfig and write the team and the head of the bundle IDs:\n\n${readFileSync(join(repoRoot, 'apps/ios/Config/Local.example.xcconfig'), 'utf8')}`,
      )
      return 1
    }
  }

  const work = mkdtempSync(join(tmpdir(), `honome-install-${number}-`))
  const checkout = join(work, 'checkout')
  console.log(`build ${number} (${commit}) of ${request.kind}, in ${checkout}`)
  try {
    run('git', ['worktree', 'add', '--detach', checkout, commit])
    if (localConfig)
      copyFileSync(
        localConfig,
        join(checkout, 'apps/ios/Config/Local.xcconfig'),
      )
    const platform = onDevice ? 'iphoneos' : 'iphonesimulator'
    const derived = join(work, 'DerivedData')
    run(
      'xcodebuild',
      [
        'build',
        '-quiet',
        '-project',
        'HONOME.xcodeproj',
        '-scheme',
        scheme,
        '-configuration',
        configuration,
        '-destination',
        onDevice ? 'generic/platform=iOS' : 'generic/platform=iOS Simulator',
        '-derivedDataPath',
        derived,
        ...(onDevice
          ? ['-allowProvisioningUpdates']
          : ['CODE_SIGNING_ALLOWED=NO']),
        `CURRENT_PROJECT_VERSION=${number}`,
        `HONOME_COMMIT=${commit}`,
      ],
      join(checkout, 'apps/ios'),
      true,
    )
    const products = join(
      derived,
      'Build/Products',
      `${configuration}-${platform}`,
    )
    const built = join(products, 'HONOME.app')
    const record: BuildRecord = {
      number,
      commit,
      kind: request.kind,
      configuration,
      platform,
      bundleId: infoValue(built, 'CFBundleIdentifier'),
      built: new Date().toISOString(),
    }
    if (
      infoValue(built, 'CFBundleVersion') !== number ||
      infoValue(built, 'HONOMECommit') !== commit
    )
      throw new Error('the build does not carry its number and commit')
    const folder = keptFolder(number, request.kind, request.target)
    const app = keep(products, folder, record)
    console.log(`kept ${folder} (${record.bundleId})`)

    if (request.target.type === 'device') {
      run(
        'xcrun',
        [
          'devicectl',
          'device',
          'install',
          'app',
          '--device',
          request.target.device,
          app,
        ],
        repoRoot,
        true,
      )
      console.log(
        `installed on ${request.target.device}. The first time, trust the developer on the iPhone: Settings → General → VPN & Device Management`,
      )
    } else {
      const history = installOnSimulator(app, request.target.simulator)
      console.log(
        `installed and opened on ${request.target.simulator}; its build history:\n${history}`,
      )
    }
    return 0
  } finally {
    spawnSync('git', ['worktree', 'remove', '--force', checkout], {
      cwd: repoRoot,
    })
    spawnSync('git', ['worktree', 'prune'], { cwd: repoRoot })
    rmSync(work, { recursive: true, force: true })
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(import.meta.filename)
) {
  try {
    process.exitCode = main(process.argv.slice(2))
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}
