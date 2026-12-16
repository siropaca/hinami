/**
 * The patterns of every stage, read from the stages' own stage.json (mock.groups): the one list
 * the shooter (.claude/skills/stage-flow/scripts/shoot.mjs), the stage's chart and this
 * gallery all draw from. A stage being worked on is in docs/stages/<n>/, a closed one in
 * docs/records/stages/<n>/.
 */

/** One pattern: a screen in one state, opened from one URL. */
export interface Shot {
  readonly id: string
  /** The path to open, with its parameters (`/library?device=se`). */
  readonly path: string
  readonly caption: string
  readonly tags: readonly string[]
  /** The shooter's device (its viewport size); the URL's own device decides the screen. */
  readonly device?: string
  readonly theme?: 'light' | 'dark'
}

/** A named group of patterns. */
export interface ShotGroup {
  readonly title: string
  readonly shots: readonly Shot[]
}

/** One stage's patterns. */
export interface StagePatterns {
  readonly stage: number
  readonly title: string
  readonly groups: readonly ShotGroup[]
}

/** The stages' stage.json files, now and closed. */
const stageFiles = require.context(
  '../../../../docs',
  true,
  /^\.\/(?:records\/)?stages\/\d+\/stage\.json$/,
)

/**
 * Whether a value is a plain object.
 * @param value - Anything.
 * @returns True for an object that is not an array.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Reads one shot, or nothing when it has no id, path or caption.
 * @param value - The shot as written in stage.json.
 * @returns The shot.
 */
function shotOf(value: unknown): Shot | undefined {
  if (!isRecord(value)) return undefined
  const { id, path, caption, tags, device, theme } = value
  if (typeof id !== 'string' || typeof path !== 'string') return undefined
  return {
    id,
    path,
    caption: typeof caption === 'string' ? caption : '',
    tags: Array.isArray(tags)
      ? tags.filter((t): t is string => typeof t === 'string')
      : [],
    device: typeof device === 'string' ? device : undefined,
    theme: theme === 'dark' || theme === 'light' ? theme : undefined,
  }
}

/**
 * Reads one stage's patterns, or nothing when it has none yet.
 * @param value - The stage.json.
 * @returns The stage's patterns.
 */
function stageOf(value: unknown): StagePatterns | undefined {
  if (!isRecord(value) || typeof value.stage !== 'number') return undefined
  const mock = isRecord(value.mock) ? value.mock : {}
  const groups = (Array.isArray(mock.groups) ? mock.groups : [])
    .filter(isRecord)
    .map((g) => ({
      title: typeof g.title === 'string' ? g.title : '',
      shots: (Array.isArray(g.shots) ? g.shots : [])
        .map(shotOf)
        .filter((s): s is Shot => s !== undefined),
    }))
    .filter((g) => g.shots.length > 0)
  if (groups.length === 0) return undefined
  return {
    stage: value.stage,
    title: typeof value.title === 'string' ? value.title : '',
    groups,
  }
}

/**
 * Every stage's patterns, the latest stage first.
 * @returns The stages that have patterns.
 */
export function stagePatterns(): StagePatterns[] {
  return stageFiles
    .keys()
    .map((key) => stageOf(stageFiles(key)))
    .filter((s): s is StagePatterns => s !== undefined)
    .sort((a, b) => b.stage - a.stage)
}
