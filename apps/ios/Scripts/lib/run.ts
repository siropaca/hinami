/**
 * Runs the Mac's command line tools for the iOS tools (install-ios.ts, shoot-ios.ts), and stops
 * them so that they clean up. Node ends at once on SIGINT and SIGTERM and skips `finally`, which
 * would leave a git worktree registered in the shared repository, the signing settings in the
 * temporary folder, or the simulators dark, at a large text size and booted. Once
 * `stopOnSignals()` listens, the first signal stops the command that runs and any wait, and
 * throws `Interrupted` from them, so that the `finally` blocks clean up on the way out; a second
 * signal ends at once. Commands run with `spawn`, not `spawnSync`, so that a signal is taken
 * while one runs. Node only.
 */
import { type ChildProcess, spawn } from 'node:child_process'
import { constants } from 'node:os'

/** The signals that stop a tool. */
const stopSignals = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const

/** A signal that stops a tool. */
export type StopSignal = (typeof stopSignals)[number]

/** Thrown when the tool was asked to stop, so that the `finally` blocks run on the way out. */
export class Interrupted extends Error {
  /** The signal that asked. */
  readonly signal: StopSignal

  /**
   * Makes the error.
   * @param signal - The signal that asked.
   */
  constructor(signal: StopSignal) {
    super(`stopped by ${signal}`)
    this.name = 'Interrupted'
    this.signal = signal
  }
}

/** The signal that asked the tool to stop, once one has. */
let stopSignal: StopSignal | undefined
/** The commands that run, to stop with the tool. */
const running = new Set<ChildProcess>()
/** The waits that run, to end with the tool. */
const waking = new Set<() => void>()

/**
 * Listens for SIGINT, SIGTERM and SIGHUP. The first stops the command that runs and the waits,
 * which throw `Interrupted`; the cleaning up that follows still runs commands (`cleanup`). A
 * second signal ends the tool at once.
 */
export function stopOnSignals(): void {
  for (const signal of stopSignals) {
    process.on(signal, () => {
      if (stopSignal) process.exit(exitCodeOf(new Interrupted(signal)))
      stopSignal = signal
      console.error(`\n${signal}: stopping, and putting things back …`)
      for (const child of running) child.kill(signal)
      for (const wake of waking) wake()
    })
  }
}

/**
 * Throws when the tool was asked to stop.
 * @throws {Interrupted} When it was.
 */
export function throwIfStopped(): void {
  if (stopSignal) throw new Interrupted(stopSignal)
}

/**
 * The exit code for an error that ended a tool: 128 and the signal's number when it was stopped
 * (130 for Ctrl-C), as a shell reports it, else 1.
 * @param error - The error.
 * @returns The exit code.
 */
export function exitCodeOf(error: unknown): number {
  return error instanceof Interrupted
    ? 128 + constants.signals[error.signal]
    : 1
}

/** How to run a command. */
export interface RunOptions {
  /** The folder to run it in. */
  readonly cwd?: string
  /** More environment values. */
  readonly env?: Readonly<Record<string, string>>
  /** Shows what it says as it runs (a build), instead of keeping it. */
  readonly show?: boolean
  /** Runs it even when the tool was asked to stop: to put things back. */
  readonly cleanup?: boolean
  /** What to give it on its standard input (nothing when not given). */
  readonly input?: string
}

/** A command that ended with an exit code other than 0. */
export class CommandFailed extends Error {
  /** Its exit code, or undefined when a signal the tool did not send ended it. */
  readonly code: number | undefined

  /**
   * Makes the error.
   * @param command - The command and its arguments.
   * @param code - Its exit code.
   * @param said - The end of what it wrote.
   */
  constructor(command: string, code: number | undefined, said: string) {
    super(`${command} failed${code === undefined ? '' : ` (${code})`}\n${said}`)
    this.name = 'CommandFailed'
    this.code = code
  }
}

/**
 * Runs a command and returns what it writes to its standard output.
 * @param command - The command.
 * @param args - Its arguments.
 * @param options - How to run it.
 * @returns Its standard output (empty when it is shown).
 * @throws {Interrupted} When the tool was asked to stop, before or while it runs (unless it
 *   cleans up).
 * @throws {CommandFailed} When it ends with an exit code other than 0; the error has the last
 *   30 lines it wrote.
 */
export function run(
  command: string,
  args: readonly string[],
  options: RunOptions = {},
): Promise<string> {
  if (!options.cleanup) throwIfStopped()
  return new Promise((resolve, reject) => {
    // Standard input is a pipe only when there is something to give: a command that ends before
    // it reads its input closes the pipe, and writing to it then fails with EPIPE (at once on
    // Linux), which would end the tool as an uncaught error.
    const stdin = options.input === undefined ? 'ignore' : 'pipe'
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: { ...process.env, ...options.env },
      stdio: options.show
        ? [stdin, 'inherit', 'inherit']
        : [stdin, 'pipe', 'pipe'],
    })
    running.add(child)
    if (child.stdin) {
      // A command that does not read all it is given is not a failure of the tool: its exit code
      // tells whether it worked.
      child.stdin.on('error', (error: NodeJS.ErrnoException) => {
        if (error.code !== 'EPIPE') reject(error)
      })
      child.stdin.end(options.input)
    }
    const out: Buffer[] = []
    const err: Buffer[] = []
    child.stdout?.on('data', (chunk: Buffer) => out.push(chunk))
    child.stderr?.on('data', (chunk: Buffer) => err.push(chunk))
    child.on('error', (error) => {
      running.delete(child)
      reject(error)
    })
    child.on('close', (code) => {
      running.delete(child)
      if (stopSignal && !options.cleanup) {
        reject(new Interrupted(stopSignal))
        return
      }
      const stdout = Buffer.concat(out).toString('utf8')
      if (code === 0) {
        resolve(stdout)
        return
      }
      const said = `${stdout}${Buffer.concat(err).toString('utf8')}`
        .trim()
        .split('\n')
        .slice(-30)
        .join('\n')
      reject(
        new CommandFailed(
          [command, ...args].join(' '),
          code ?? undefined,
          said,
        ),
      )
    })
  })
}

/**
 * Runs a command to put things back, whether or not it succeeds, and even when the tool was
 * asked to stop.
 * @param command - The command.
 * @param args - Its arguments.
 * @param options - How to run it.
 * @returns Whether it succeeded.
 */
export async function runToCleanUp(
  command: string,
  args: readonly string[],
  options: Omit<RunOptions, 'cleanup'> = {},
): Promise<boolean> {
  try {
    await run(command, args, { ...options, cleanup: true })
    return true
  } catch {
    return false
  }
}

/**
 * Runs a command whose exit code is the answer (`git merge-base --is-ancestor`).
 * @param command - The command.
 * @param args - Its arguments.
 * @param options - How to run it.
 * @returns Its exit code.
 * @throws {Interrupted} When the tool was asked to stop.
 * @throws {CommandFailed} When a signal the tool did not send ended it.
 */
export async function exitCode(
  command: string,
  args: readonly string[],
  options: RunOptions = {},
): Promise<number> {
  try {
    await run(command, args, options)
    return 0
  } catch (error) {
    if (error instanceof CommandFailed && error.code !== undefined)
      return error.code
    throw error
  }
}

/**
 * Waits for a time; ends at once when the tool is asked to stop.
 * @param ms - Milliseconds.
 * @throws {Interrupted} When the tool was asked to stop.
 */
export async function sleep(ms: number): Promise<void> {
  throwIfStopped()
  await new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer)
      waking.delete(done)
      resolve()
    }
    const timer = setTimeout(done, ms)
    waking.add(done)
  })
  throwIfStopped()
}

/**
 * Asks again and again until there is an answer.
 * @param what - What is waited for, for the error when it does not come.
 * @param ask - Gives the answer, or undefined while there is none yet.
 * @param timing - How often to ask and for how long, in milliseconds.
 * @returns The answer.
 * @throws {Error} When no answer comes in time.
 * @throws {Interrupted} When the tool was asked to stop.
 */
export async function waitFor<T>(
  what: string,
  ask: () => Promise<T | undefined> | T | undefined,
  timing: { readonly every: number; readonly limit: number },
): Promise<T> {
  const deadline = Date.now() + timing.limit
  for (;;) {
    const answer = await ask()
    if (answer !== undefined) return answer
    if (Date.now() > deadline)
      throw new Error(`${what} did not come in ${timing.limit / 1000} s`)
    await sleep(timing.every)
  }
}

/**
 * Runs a tool's main function: listens for the signals, and sets the exit code from what it
 * returns or throws.
 * @param main - The tool.
 */
export function runTool(main: () => Promise<number>): void {
  stopOnSignals()
  main().then(
    (code) => {
      process.exitCode = code
    },
    (error: unknown) => {
      console.error(error instanceof Error ? error.message : error)
      process.exitCode = exitCodeOf(error)
    },
  )
}
