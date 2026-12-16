// Take the screenshots of a stage's patterns from the spec mock (Expo on the web) with headless
// Chrome over the DevTools protocol. Needs no extra packages: Node's fetch and WebSocket only.
//
// Usage:
//   node .claude/skills/stage-flow/scripts/shoot.mjs <stage number | stage folder> [--base <url>] [--only <id,id>]
//
// Each shot in stage.json mock.groups[].shots[] is opened at <base><shot.path> and saved as
// shots/mock/<id>.jpg. A shot may set device (see DEVICES), theme (light | dark) and wait (ms).
// The base is --base, else mock.base in stage.json. There is no default: the v0.1 prototype
// also runs on 8081, and shooting it by mistake is easy.
// Screenshots of the iOS app (shots/impl) are taken by shoot-ios.mjs, at the same sizes.

import { spawn } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { allShots, readStage, stageDir } from './build.mjs'

/**
 * Screen sizes in points, from docs/adr/0005-devices-and-layouts.md. The shots are twice these
 * (SCALE); shoot-ios.mjs makes the iOS app's shots the same size.
 */
export const DEVICES = {
  phone: { width: 393, height: 852 },
  pro: { width: 402, height: 874 },
  se: { width: 375, height: 667 },
  max: { width: 440, height: 956 },
  'duo-outer': { width: 466, height: 678 },
  'duo-open': { width: 669, height: 951 },
  'duo-book': { width: 951, height: 669 },
}
export const SCALE = 2
const CHROME =
  process.env.CHROME ??
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

/**
 * Waits for the given time.
 * @param {number} ms milliseconds
 * @returns {Promise<void>} resolves after the time
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Starts headless Chrome with a throwaway profile and returns its DevTools port.
 * @returns {Promise<{ port: number, stop: () => Promise<void> }>} the port and a stopper
 */
async function launch() {
  const profile = mkdtempSync(path.join(tmpdir(), 'stage-shoot-'))
  const proc = spawn(
    CHROME,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ],
    { stdio: 'ignore' },
  )
  const exited = new Promise((resolve) => proc.once('exit', resolve))
  const stop = async () => {
    proc.kill()
    await Promise.race([exited, sleep(5000)])
    rmSync(profile, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 200,
    })
  }
  const file = path.join(profile, 'DevToolsActivePort')
  for (let i = 0; i < 150; i++) {
    if (existsSync(file)) {
      const port = Number(readFileSync(file, 'utf8').split('\n')[0])
      if (port) return { port, stop }
    }
    await sleep(100)
  }
  await stop()
  throw new Error(`Chrome did not start (${CHROME})`)
}

/**
 * Connects to the first page target and returns a small DevTools client.
 * @param {number} port DevTools port
 * @returns {Promise<{ send: (method: string, params?: object) => Promise<any>, on: (method: string, fn: (params: any) => void) => () => void, close: () => void }>} client
 */
async function connect(port) {
  const targets = await (
    await fetch(`http://127.0.0.1:${port}/json/list`)
  ).json()
  const page = targets.find((t) => t.type === 'page')
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true })
    ws.addEventListener('error', reject, { once: true })
  })
  let next = 0
  const pending = new Map()
  const listeners = new Map()
  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data)
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id)
      pending.delete(msg.id)
      if (msg.error) reject(new Error(msg.error.message))
      else resolve(msg.result)
    } else if (msg.method) {
      for (const fn of listeners.get(msg.method) ?? []) fn(msg.params)
    }
  })
  return {
    send(method, params = {}) {
      next += 1
      const id = next
      ws.send(JSON.stringify({ id, method, params }))
      return new Promise((resolve, reject) =>
        pending.set(id, { resolve, reject }),
      )
    },
    on(method, fn) {
      const list = listeners.get(method) ?? []
      list.push(fn)
      listeners.set(method, list)
      return () =>
        listeners.set(
          method,
          (listeners.get(method) ?? []).filter((f) => f !== fn),
        )
    },
    close() {
      ws.close()
    },
  }
}

/**
 * Waits until no network request has been in flight for a while.
 * @param {Set<string>} inflight request ids in flight
 * @param {number} quiet milliseconds without requests
 * @param {number} limit milliseconds to give up after
 * @returns {Promise<void>} resolves when idle or at the limit
 */
async function networkIdle(inflight, quiet = 600, limit = 20000) {
  const start = Date.now()
  let idleSince = Date.now()
  while (Date.now() - start < limit) {
    if (inflight.size > 0) idleSince = Date.now()
    else if (Date.now() - idleSince >= quiet) return
    await sleep(100)
  }
}

/**
 * Opens one shot and saves it as a JPEG.
 * @param {Awaited<ReturnType<typeof connect>>} cdp client
 * @param {Set<string>} inflight request ids in flight
 * @param {string} url page to open
 * @param {Record<string, any>} shot shot data
 * @param {string} out output file
 * @returns {Promise<void>} resolves when saved
 */
async function shootOne(cdp, inflight, url, shot, out) {
  const device = DEVICES[shot.device ?? 'phone']
  if (!device) throw new Error(`unknown device "${shot.device}" for ${shot.id}`)
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    ...device,
    deviceScaleFactor: SCALE,
    mobile: true,
  })
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: shot.theme ?? 'light' },
      // Motion is turned down so that every shot shows the settled screen.
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ],
  })
  const loaded = new Promise((resolve) => {
    const off = cdp.on('Page.loadEventFired', () => {
      off()
      resolve()
    })
  })
  await cdp.send('Page.navigate', { url })
  await Promise.race([loaded, sleep(30000)])
  await networkIdle(inflight)
  await cdp.send('Runtime.evaluate', {
    expression: 'document.fonts.ready.then(() => true)',
    awaitPromise: true,
  })
  await sleep(shot.wait ?? 800)
  const { data } = await cdp.send('Page.captureScreenshot', {
    format: 'jpeg',
    quality: 82,
  })
  writeFileSync(out, Buffer.from(data, 'base64'))
}

/** Runs the command line. */
async function main() {
  const args = process.argv.slice(2)
  const flag = (name) => {
    const i = args.indexOf(name)
    return i >= 0 ? args[i + 1] : undefined
  }
  const dir = stageDir(
    args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')),
  )
  const stage = readStage(dir)
  const base = (flag('--base') || stage.mock?.base || '').replace(/\/$/, '')
  if (!base)
    throw new Error(
      'set mock.base in stage.json (the spec mock URL) or pass --base',
    )
  const only = flag('--only')?.split(',')
  const shots = allShots(stage).filter(
    (s) => s.path && (!only || only.includes(s.id)),
  )
  if (!shots.length) throw new Error('no shots with a path in stage.json')
  const outDir = path.join(dir, 'shots', 'mock')
  mkdirSync(outDir, { recursive: true })

  const chrome = await launch()
  try {
    const cdp = await connect(chrome.port)
    const inflight = new Set()
    cdp.on('Network.requestWillBeSent', (p) => inflight.add(p.requestId))
    cdp.on('Network.loadingFinished', (p) => inflight.delete(p.requestId))
    cdp.on('Network.loadingFailed', (p) => inflight.delete(p.requestId))
    await cdp.send('Page.enable')
    await cdp.send('Network.enable')
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true })
    for (const shot of shots) {
      const out = path.join(outDir, `${shot.id}.jpg`)
      inflight.clear()
      await shootOne(cdp, inflight, `${base}${shot.path}`, shot, out)
      console.log(`shots/mock/${shot.id}.jpg`)
    }
    cdp.close()
  } finally {
    await chrome.stop()
  }
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main().catch((error) => {
    console.error(error.message)
    process.exit(1)
  })
}
