/**
 * Processes for the tests of the tools that run commands (run.test.ts, shoot-ios.test.ts): a
 * command that does not stop on SIGTERM, and reading and killing what it leaves behind. Node only.
 */
import { readFileSync } from 'node:fs'

/** A shell command that does not stop on SIGTERM, and writes its pid to the file given as $1. */
export const HOLDS_ON_TERM = `trap '' TERM; echo $$ > "$1"; exec sleep 30`

/**
 * Reads the pid a command wrote.
 * @param file - The file it wrote it to.
 * @returns The pid.
 * @throws {Error} When the file has no pid, a positive whole number (empty while it is being
 *   written): 0 or a negative number would signal a whole process group.
 */
export function readPid(file: string): number {
  const text = readFileSync(file, 'utf8').trim()
  if (!/^[1-9]\d*$/.test(text)) throw new Error(`no pid in ${file}: "${text}"`)
  return Number(text)
}

/**
 * Kills a process of a test that may be left running, if it wrote its pid.
 * @param pidFile - The file it wrote its pid to.
 */
export function killLeft(pidFile: string): void {
  let pid: number
  try {
    pid = readPid(pidFile)
  } catch {
    // It never started, or did not write its pid.
    return
  }
  try {
    process.kill(pid, 'SIGKILL')
  } catch {
    // It has ended.
  }
}
