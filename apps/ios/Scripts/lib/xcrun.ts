/**
 * What the iOS tools (install-ios.ts, shoot-ios.ts) ask of Xcode's command line tools: the
 * simulators, a built app's Info.plist, the SDK of the Xcode that is chosen, and the UUIDs that
 * tie a build to its dSYM. Node only.
 */
import { join } from 'node:path'
import { type RunOptions, run } from './run.ts'

/**
 * Runs `xcrun simctl`.
 * @param args - Its arguments.
 * @param options - How to run it.
 * @returns Its standard output.
 */
export function simctl(
  args: readonly string[],
  options: RunOptions = {},
): Promise<string> {
  return run('xcrun', ['simctl', ...args], options)
}

/**
 * Reads a key of a property list.
 * @param file - The property list.
 * @param key - The key, or a path of keys (`TeamIdentifier.0`).
 * @returns Its value, as `plutil -extract … raw` writes it.
 */
export async function plistValue(file: string, key: string): Promise<string> {
  return (await run('plutil', ['-extract', key, 'raw', '-o', '-', file])).trim()
}

/**
 * Reads a key of a built app's Info.plist.
 * @param app - The .app folder.
 * @param key - The key.
 * @returns Its value.
 */
export function infoValue(app: string, key: string): Promise<string> {
  return plistValue(join(app, 'Info.plist'), key)
}

/**
 * The version of an SDK of the Xcode that is chosen (`xcode-select`, or DEVELOPER_DIR).
 * @param sdk - The SDK.
 * @returns Its version (`27.3`).
 */
export async function sdkVersion(sdk = 'iphonesimulator'): Promise<string> {
  return (await run('xcrun', ['--sdk', sdk, '--show-sdk-version'])).trim()
}

/**
 * Reads what `dwarfdump --uuid` writes: the UUID of each architecture of a binary or a dSYM.
 * @param text - What it wrote (`UUID: 1A2B… (arm64) /path`).
 * @returns The UUIDs by architecture.
 */
export function parseUuids(text: string): Record<string, string> {
  const uuids: Record<string, string> = {}
  for (const match of text.matchAll(
    /^UUID: ([0-9A-F]{8}(?:-[0-9A-F]{4}){3}-[0-9A-F]{12}) \(([^)]+)\)/gim,
  )) {
    const [, uuid = '', arch = ''] = match
    uuids[arch] = uuid.toUpperCase()
  }
  return uuids
}

/**
 * The UUIDs of a binary or a dSYM: what MetricKit's reports carry (binaryUUID) to find the
 * dSYM that reads them.
 * @param path - The binary, or the dSYM.
 * @returns The UUIDs by architecture.
 * @throws {Error} When it has none.
 */
export async function binaryUuids(
  path: string,
): Promise<Record<string, string>> {
  const uuids = parseUuids(await run('xcrun', ['dwarfdump', '--uuid', path]))
  if (Object.keys(uuids).length === 0) throw new Error(`no UUID in ${path}`)
  return uuids
}

/**
 * Whether a process of this Mac (a simulator's app runs as one) is running.
 * @param pid - The process.
 * @returns Whether it runs.
 */
export function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    // EPERM: it runs, as another user.
    return (error as NodeJS.ErrnoException).code === 'EPERM'
  }
}
