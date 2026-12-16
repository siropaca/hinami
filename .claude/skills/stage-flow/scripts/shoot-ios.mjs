// Take the screenshots of a stage's patterns from the iOS app (apps/ios) on the iOS simulators,
// as shoot.mjs takes them from the spec mock (docs/stages/0/tech.md "パターンを id で開く方法").
// Needs a Mac with Xcode; uses Node, xcodebuild and xcrun only (no extra packages).
//
// Usage:
//   node .claude/skills/stage-flow/scripts/shoot-ios.mjs <stage number | stage folder> [id ...]
//     [--no-build]
//
// Each shot in stage.json mock.groups[].shots[] (or only the ids given) is opened in the
// development build with the launch argument `-route <shot.path>` and saved as
// shots/impl/<id>.jpg, the size of the mock's shot (twice the points of its device).
//
// - The app is built from this checkout in the Release configuration of the development
//   destination (`-route` is read by the development builds alone), for the simulator, unsigned.
//   --no-build takes the last build again.
// - The device of a shot picks the simulator, found by its name and made when missing (never
//   deleted). The theme (shot.theme, or theme= in the path) and the text size (text= in the
//   path) are set on the simulator itself (`simctl ui`), so that the OS's parts follow them too.
//   The status bar shows 9:41, a full battery not charging, and no carrier name.
// - The iPhone Duo is folded by a UI test (ScreenshotTools.testSetPosture), as `simctl` has no
//   command for it: closed for duo-outer (the outer screen), open on its side for duo-open,
//   open as a book for duo-book (the inner screen).
// - A shot is taken once the screen has stopped changing: the app opened by `-route` does not
//   move, and the tool waits until three screenshots in a row are the same.
// - The path /app-icon is the home screen, in light above and dark below: both builds (the app
//   of every day and the development build) are put on it, a UI test (ScreenshotTools.
//   testShowHomeIcon) pages to their icons, and the UI tests' runner is taken off the simulator.
//   The tinted and clear icons are seen on the device.
//
// Do not take shots on the same simulators from two sessions at once.

import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { allShots, readStage, repoRoot, stageDir } from './build.mjs'
import { DEVICES, SCALE } from './shoot.mjs'

/** The iOS of the simulators the shots are taken on. */
const IOS_VERSION = '27.3'

/**
 * The simulator of each kind of device: its name and its device type. The names carry HONOME so
 * that the tool never takes another simulator; one is made when missing and never deleted.
 */
const SIMULATORS = {
  phone: { name: 'HONOME iPhone 16', type: 'iPhone-16' },
  pro: { name: 'HONOME iPhone 16 Pro', type: 'iPhone-16-Pro' },
  max: { name: 'HONOME iPhone 16 Pro Max', type: 'iPhone-16-Pro-Max' },
  se: { name: 'HONOME iPhone SE', type: 'iPhone-SE-3rd-generation' },
  duo: { name: 'HONOME iPhone Duo', type: 'iPhone-Duo' },
}

/** How the iPhone Duo is held for each Duo device of a shot, and which screen is taken. */
const DUO_FORMS = {
  'duo-outer': { posture: 'closed', display: 1 },
  'duo-open': { posture: 'open', display: 3 },
  'duo-book': { posture: 'book', display: 3 },
}

/** The text sizes of the spec mock (apps/spec/src/theme/textSize.ts) as `simctl ui` names them. */
const CONTENT_SIZES = {
  xs: 'extra-small',
  s: 'small',
  m: 'medium',
  l: 'large',
  xl: 'extra-large',
  xxl: 'extra-extra-large',
  xxxl: 'extra-extra-extra-large',
  ax1: 'accessibility-medium',
  ax2: 'accessibility-large',
  ax3: 'accessibility-extra-large',
  ax4: 'accessibility-extra-extra-large',
  ax5: 'accessibility-extra-extra-extra-large',
}

/** The status bar of every shot. */
const STATUS_BAR = [
  ['--time', '9:41'],
  ['--dataNetwork', 'wifi'],
  ['--wifiMode', 'active'],
  ['--wifiBars', '3'],
  ['--cellularMode', 'active'],
  ['--cellularBars', '4'],
  ['--operatorName', ''],
  ['--batteryState', 'discharging'],
  ['--batteryLevel', '100'],
].flat()

/** The path of the spec mock's shot of the home screen. */
const HOME_PATH = '/app-icon'

/** How long a screen is given before it is first looked at, and at most, in milliseconds. */
const SETTLE = { first: 1500, every: 300, limit: 20000, same: 3 }

const iosDir = path.join(repoRoot, 'apps/ios')
const here = path.dirname(fileURLToPath(import.meta.url))

/**
 * Waits for the given time, holding the process.
 * @param {number} ms milliseconds
 */
function sleep(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

/**
 * Runs a command and returns what it writes; throws with what it wrote to stderr when it fails.
 * @param {string} command the command
 * @param {string[]} args its arguments
 * @param {{ env?: Record<string, string>, cwd?: string }} [options] more environment, folder
 * @returns {string} its standard output
 */
function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd ?? repoRoot,
    env: { ...process.env, ...options.env },
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  })
  if (result.status !== 0) {
    const said = `${result.stdout ?? ''}${result.stderr ?? ''}`
      .trim()
      .split('\n')
      .slice(-30)
      .join('\n')
    throw new Error(`${command} ${args.join(' ')} failed\n${said}`)
  }
  return result.stdout
}

/**
 * Runs `xcrun simctl`.
 * @param {...string} args its arguments
 * @returns {string} its standard output
 */
function simctl(...args) {
  return run('xcrun', ['simctl', ...args])
}

/**
 * Reads a key of a built app's Info.plist.
 * @param {string} app the .app folder
 * @param {string} key the key
 * @returns {string} its value
 */
function infoValue(app, key) {
  return run('plutil', [
    '-extract',
    key,
    'raw',
    '-o',
    '-',
    path.join(app, 'Info.plist'),
  ]).trim()
}

/**
 * The folder the builds and the image tool are kept in, one for each checkout, outside it.
 * @returns {string} the folder
 */
function workFolder() {
  const key = createHash('sha1').update(repoRoot).digest('hex').slice(0, 10)
  return path.join(tmpdir(), 'honome-shoot-ios', key)
}

/**
 * Builds the development build (with the UI tests' runner) and, for the home screen, the app of
 * every day, in the Release configuration for the simulator, unsigned.
 * @param {string} work the work folder
 * @param {{ production: boolean, build: boolean }} options what to build, and whether to build
 * @returns {{ development: string, production?: string, runner: string, xctestrun: string, number: string, commit: string }} the built products and the build's number and commit
 */
function buildApp(work, options) {
  const derived = path.join(work, 'DerivedData')
  const products = path.join(derived, 'Build/Products')
  if (options.build) {
    const number = run('git', ['rev-list', '--count', 'HEAD']).trim()
    let commit = run('git', ['rev-parse', 'HEAD']).trim()
    const changed = run('git', [
      'status',
      '--porcelain',
      '--',
      'apps/ios',
      'packages',
    ]).trim()
    if (changed) {
      commit = `${commit}-dirty`
      console.warn(
        'apps/ios or packages has changes that are not committed; the shots show them',
      )
    }
    const settings = [
      '-destination',
      'generic/platform=iOS Simulator',
      '-derivedDataPath',
      derived,
      'CODE_SIGNING_ALLOWED=NO',
      `CURRENT_PROJECT_VERSION=${number}`,
      `HONOME_COMMIT=${commit}`,
    ]
    console.log(`building ${number} (${commit}) …`)
    run(
      'xcodebuild',
      [
        'build-for-testing',
        '-quiet',
        '-project',
        'HONOME.xcodeproj',
        '-scheme',
        'HONOME Dev',
        '-configuration',
        'Release-Development',
        ...settings,
      ],
      { cwd: iosDir },
    )
    if (options.production) {
      run(
        'xcodebuild',
        [
          'build',
          '-quiet',
          '-project',
          'HONOME.xcodeproj',
          '-scheme',
          'HONOME',
          '-configuration',
          'Release-Production',
          ...settings,
        ],
        { cwd: iosDir },
      )
    }
  }
  const development = path.join(
    products,
    'Release-Development-iphonesimulator/HONOME.app',
  )
  const production = path.join(
    products,
    'Release-Production-iphonesimulator/HONOME.app',
  )
  const runner = path.join(
    products,
    'Release-Development-iphonesimulator/HONOMEUITests-Runner.app',
  )
  const xctestrun = existsSync(products)
    ? readdirSync(products)
        .filter((f) => f.endsWith('.xctestrun'))
        .map((f) => path.join(products, f))
        .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0]
    : undefined
  for (const [what, file] of [
    ['the development build', development],
    ['the UI tests', runner],
    ['the UI tests (xctestrun)', xctestrun],
    ...(options.production ? [['the app of every day', production]] : []),
  ]) {
    if (!file || !existsSync(file))
      throw new Error(`no build of ${what}; run without --no-build`)
  }
  return {
    development,
    production: options.production ? production : undefined,
    runner,
    xctestrun: /** @type {string} */ (xctestrun),
    // What the build says of itself, also when an earlier build is taken again.
    number: infoValue(development, 'CFBundleVersion'),
    commit: infoValue(development, 'HONOMECommit'),
  }
}

/**
 * Compiles the image tool (shoot-ios-image.swift) into the work folder, when its source changed.
 * @param {string} work the work folder
 * @returns {string} the tool
 */
function imageTool(work) {
  const source = path.join(here, 'shoot-ios-image.swift')
  const key = createHash('sha1')
    .update(readFileSync(source))
    .digest('hex')
    .slice(0, 10)
  const tool = path.join(work, `shoot-ios-image-${key}`)
  if (!existsSync(tool)) run('xcrun', ['swiftc', '-O', '-o', tool, source])
  return tool
}

/**
 * Finds the iOS runtime the shots are taken on.
 * @returns {string} its identifier
 */
function runtime() {
  const { runtimes } = JSON.parse(simctl('list', 'runtimes', '-j'))
  const found = runtimes.find(
    (r) => r.platform === 'iOS' && r.version === IOS_VERSION && r.isAvailable,
  )
  if (!found)
    throw new Error(
      `no iOS ${IOS_VERSION} simulator runtime (Xcode → Settings → Components)`,
    )
  return found.identifier
}

/**
 * Finds the simulator of a kind of device, and makes it when it is missing.
 * @param {{ name: string, type: string }} wanted its name and device type
 * @param {string} runtimeId the iOS runtime
 * @returns {{ udid: string, name: string, state: string }} the simulator
 */
function simulator(wanted, runtimeId) {
  const { devices } = JSON.parse(simctl('list', 'devices', '-j'))
  const found = (devices[runtimeId] ?? []).find(
    (d) => d.name === wanted.name && d.isAvailable,
  )
  if (found) return found
  console.log(`making the simulator ${wanted.name}`)
  const udid = simctl(
    'create',
    wanted.name,
    `com.apple.CoreSimulator.SimDeviceType.${wanted.type}`,
    runtimeId,
  ).trim()
  return { udid, name: wanted.name, state: 'Shutdown' }
}

/**
 * Runs one of the UI tests of ScreenshotTools on a simulator.
 * @param {{ xctestrun: string }} built the build
 * @param {string} udid the simulator
 * @param {string} test the test's name
 * @param {Record<string, string>} values the environment values it reads (without TEST_RUNNER_)
 * @param {string} work the work folder
 */
function runTool(built, udid, test, values, work) {
  const result = path.join(work, `${test}.xcresult`)
  rmSync(result, { recursive: true, force: true })
  const env = Object.fromEntries(
    Object.entries(values).map(([k, v]) => [`TEST_RUNNER_${k}`, v]),
  )
  run(
    'xcodebuild',
    [
      'test-without-building',
      '-xctestrun',
      built.xctestrun,
      '-destination',
      `id=${udid}`,
      `-only-testing:HONOMEUITests/ScreenshotTools/${test}`,
      '-resultBundlePath',
      result,
    ],
    { env },
  )
}

/**
 * Takes a screenshot of a simulator's screen.
 * @param {string} udid the simulator
 * @param {number | undefined} display the screen (the Duo's outer 1, inner 3), or the only one
 * @param {string} file where to save it (PNG)
 * @returns {Buffer} the PNG
 */
function capture(udid, display, file) {
  simctl(
    'io',
    udid,
    'screenshot',
    '--type=png',
    '--mask=ignored',
    ...(display ? [`--display=${display}`] : []),
    file,
  )
  return readFileSync(file)
}

/**
 * Waits until the screen stops changing, and keeps its screenshot: three in a row the same.
 * @param {string} udid the simulator
 * @param {number | undefined} display the screen
 * @param {string} file where to save it (PNG)
 * @param {number} first how long to wait before the first look, in milliseconds
 * @returns {string} the file
 */
function settledCapture(udid, display, file, first) {
  sleep(first)
  const deadline = Date.now() + SETTLE.limit
  let previous
  let same = 1
  for (;;) {
    const png = capture(udid, display, file)
    same = previous?.equals(png) ? same + 1 : 1
    if (same >= SETTLE.same) return file
    if (Date.now() > deadline) {
      console.warn(`the screen did not stop changing; took ${file} as it was`)
      return file
    }
    previous = png
    sleep(SETTLE.every)
  }
}

/**
 * Whether a process of the host (a simulator's app runs as one) is still running.
 * @param {number} pid the process
 * @returns {boolean} whether it runs
 */
function alive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

/**
 * Reads what a shot asks of the simulator: the kind of device, the theme and the text size.
 * @param {Record<string, any>} shot the shot of stage.json
 * @returns {{ device: string, simulator: keyof typeof SIMULATORS, form?: { posture: string, display: number }, theme: string, contentSize: string }} the settings
 */
function settingsOf(shot) {
  const query = new URLSearchParams(shot.path.split('?')[1] ?? '')
  const device = shot.device ?? query.get('device') ?? 'phone'
  if (!DEVICES[device])
    throw new Error(`unknown device "${device}" for ${shot.id}`)
  const form = DUO_FORMS[device]
  const text = query.get('text') ?? 'l'
  const contentSize = CONTENT_SIZES[text]
  if (!contentSize)
    throw new Error(`unknown text size "${text}" for ${shot.id}`)
  return {
    device,
    simulator: form ? 'duo' : device,
    form,
    theme: shot.theme ?? query.get('theme') ?? 'light',
    contentSize,
  }
}

/**
 * Takes the home screen with the app's icons, in light above and dark below.
 * @param {Record<string, any>} state the run's state
 * @param {string} udid the simulator
 * @param {(name: string) => string} file a file in the work folder
 * @returns {string[]} the screenshots, light then dark
 */
function homeScreens(state, udid, file) {
  const { built, work } = state
  if (!built.production) throw new Error('the app of every day is not built')
  simctl('install', udid, built.production)
  // Opening each app once takes the mark of a new app off its icon.
  for (const app of [built.production, built.development]) {
    const bundle = infoValue(app, 'CFBundleIdentifier')
    simctl('launch', udid, bundle)
    sleep(1500)
    simctl('terminate', udid, bundle)
  }
  runTool(
    built,
    udid,
    'testShowHomeIcon',
    { HONOME_HOME_ICON: infoValue(built.production, 'CFBundleDisplayName') },
    work,
  )
  // The runner of the UI tests puts its own icon on the home screen.
  spawnSync('xcrun', [
    'simctl',
    'uninstall',
    udid,
    infoValue(built.runner, 'CFBundleIdentifier'),
  ])
  return ['light', 'dark'].map((theme) => {
    simctl('ui', udid, 'appearance', theme)
    return settledCapture(udid, undefined, file(`home-${theme}.png`), 1500)
  })
}

/**
 * Takes one shot.
 * @param {Record<string, any>} state the run's state
 * @param {Record<string, any>} shot the shot of stage.json
 * @param {string} out the JPEG to write
 */
function shootOne(state, shot, out) {
  const settings = settingsOf(shot)
  const sim = state.simulators[settings.simulator]
  const file = (name) => path.join(state.work, `${sim.udid}-${name}`)
  if (settings.form && state.posture !== settings.form.posture) {
    runTool(
      state.built,
      sim.udid,
      'testSetPosture',
      { HONOME_POSTURE: settings.form.posture },
      state.work,
    )
    state.posture = settings.form.posture
  }
  simctl('ui', sim.udid, 'appearance', settings.theme)
  simctl('ui', sim.udid, 'content_size', settings.contentSize)
  let screens
  if (shot.path.split('?')[0] === HOME_PATH) {
    if (settings.form)
      throw new Error(`${shot.id}: the home screen is taken on the iPhone only`)
    screens = homeScreens(state, sim.udid, file)
  } else {
    const said = simctl(
      'launch',
      '--terminate-running-process',
      sim.udid,
      state.bundle,
      '-route',
      shot.path,
    )
    const pid = Number(said.trim().split(':').pop())
    const screen = settledCapture(
      sim.udid,
      settings.form?.display,
      file('screen.png'),
      Math.max(SETTLE.first, shot.wait ?? 0),
    )
    if (!alive(pid))
      throw new Error(
        `${shot.id}: the app ended on -route ${shot.path} (a path it cannot open?)`,
      )
    screens = [screen]
  }
  const { width, height } = DEVICES[settings.device]
  run(state.imageTool, [
    out,
    String(width * SCALE),
    String(height * SCALE),
    ...screens,
  ])
}

/**
 * Boots a simulator when it is not running, and sets its status bar and the app on it.
 * @param {Record<string, any>} state the run's state
 * @param {keyof typeof SIMULATORS} kind the kind of device
 */
function prepare(state, kind) {
  if (state.simulators[kind]) return
  const sim = simulator(SIMULATORS[kind], state.runtimeId)
  if (sim.state !== 'Booted') {
    console.log(`booting ${sim.name}`)
    simctl('boot', sim.udid)
    state.booted.push(sim)
  }
  simctl('bootstatus', sim.udid, '-b')
  simctl('status_bar', sim.udid, 'override', ...STATUS_BAR)
  simctl('install', sim.udid, state.built.development)
  state.simulators[kind] = sim
}

/**
 * Puts the simulators back: the default theme and text size, the status bar of the OS, and shut
 * down when this run booted them. The iPhone Duo stays in the last form it was held in.
 * @param {Record<string, any>} state the run's state
 */
function restore(state) {
  for (const sim of Object.values(state.simulators)) {
    spawnSync('xcrun', ['simctl', 'ui', sim.udid, 'appearance', 'light'])
    spawnSync('xcrun', ['simctl', 'ui', sim.udid, 'content_size', 'large'])
    spawnSync('xcrun', ['simctl', 'status_bar', sim.udid, 'clear'])
  }
  for (const sim of state.booted) {
    spawnSync('xcrun', ['simctl', 'shutdown', sim.udid])
  }
}

/** Runs the command line. */
function main() {
  const args = process.argv.slice(2)
  const words = args.filter((a) => !a.startsWith('--'))
  const dir = stageDir(words[0])
  const ids = words.slice(1)
  const stage = readStage(dir)
  const shots = allShots(stage).filter(
    (s) => s.path && (ids.length === 0 || ids.includes(s.id)),
  )
  const missing = ids.filter((id) => !shots.some((s) => s.id === id))
  if (missing.length) throw new Error(`no shot named ${missing.join(', ')}`)
  if (!shots.length) throw new Error('no shots with a path in stage.json')
  // The simulators one after another, and the Duo's forms one after another.
  const order = shots.map((shot) => ({ shot, settings: settingsOf(shot) }))
  const kinds = [...new Set(order.map((o) => o.settings.simulator))]
  const postures = [
    ...new Set(order.map((o) => o.settings.form?.posture ?? '')),
  ]
  order.sort(
    (a, b) =>
      kinds.indexOf(a.settings.simulator) -
        kinds.indexOf(b.settings.simulator) ||
      postures.indexOf(a.settings.form?.posture ?? '') -
        postures.indexOf(b.settings.form?.posture ?? ''),
  )

  const work = workFolder()
  mkdirSync(work, { recursive: true })
  const built = buildApp(work, {
    production: shots.some((s) => s.path.split('?')[0] === HOME_PATH),
    build: !args.includes('--no-build'),
  })
  const state = {
    work,
    built,
    bundle: infoValue(built.development, 'CFBundleIdentifier'),
    imageTool: imageTool(work),
    runtimeId: runtime(),
    simulators: {},
    booted: [],
    posture: undefined,
  }
  const outDir = path.join(dir, 'shots', 'impl')
  mkdirSync(outDir, { recursive: true })
  try {
    for (const { shot, settings } of order) {
      prepare(state, settings.simulator)
      shootOne(state, shot, path.join(outDir, `${shot.id}.jpg`))
      console.log(`shots/impl/${shot.id}.jpg`)
    }
  } finally {
    restore(state)
  }
  console.log(
    `impl.commit ${built.commit.replace(/^(\w{7})\w*/, '$1')}, impl.build ${built.number}`,
  )
}

try {
  main()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
