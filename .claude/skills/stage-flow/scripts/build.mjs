// Build a stage page (段のカルテ) from docs/stages/<stage>/stage.json and tech.html.
//
// Usage:
//   node .claude/skills/stage-flow/scripts/build.mjs <stage number | stage folder> [--manifest]
//
// Writes index.html into the stage folder. With --manifest, prints the files to publish
// (index.html and the screenshots it uses) as JSON for the artifact publisher.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/** What a line of the scope can be about: spec, design, tech, business. */
const DO_KINDS = ['spec', 'design', 'tech', 'biz']

/** The name of the stage page (段のカルテ), decided by the maker. */
export const PAGE_NAME = '段のカルテ'

const here = path.dirname(fileURLToPath(import.meta.url))
export const repoRoot = path.resolve(here, '../../../..')

const PHASES = ['scope', 'mock', 'tech', 'impl', 'device']
const STATUSES = ['todo', 'doing', 'review', 'ok']
const CAPTION_MAX = 40
const STAGE_SLOT = '<script id="stage" type="application/json">{}</script>'
/** Text from templates/tech.html that must not reach a published page. */
const TECH_PLACEHOLDERS = [
  '決めたことを言い切る見出し',
  '作り手に何が起きるかを 1〜2 文で書く',
  '図が言っていること',
  '要点の説明を 2〜4 文で書く',
]
/** A length written as a number and a unit. The maker reads how it looks, not sizes. */
const SIZE_UNIT = /\d\s*(pt|mm|px)(?![a-z])/i

/**
 * Resolves a stage argument to its folder: a number looks in docs/stages, then docs/records/stages.
 * @param {string} arg stage number or folder path
 * @returns {string} absolute folder path
 */
export function stageDir(arg) {
  if (!arg) throw new Error('stage number or folder is required')
  if (!/^\d+$/.test(arg)) return path.resolve(arg)
  for (const base of ['docs/stages', 'docs/records/stages']) {
    const dir = path.join(repoRoot, base, arg)
    if (existsSync(dir)) return dir
  }
  throw new Error(
    `no folder for stage ${arg} in docs/stages or docs/records/stages`,
  )
}

/**
 * Reads stage.json of a stage folder.
 * @param {string} dir stage folder
 * @returns {Record<string, any>} the stage data
 */
export function readStage(dir) {
  return JSON.parse(readFileSync(path.join(dir, 'stage.json'), 'utf8'))
}

/**
 * Lists every shot of the mock in order.
 * @param {Record<string, any>} stage stage data
 * @returns {Array<Record<string, any>>} shots
 */
export function allShots(stage) {
  return (stage.mock?.groups ?? []).flatMap((g) => g.shots ?? [])
}

/**
 * Checks the stage data and returns problems as warnings.
 * @param {Record<string, any>} stage stage data
 * @param {string} dir stage folder
 * @returns {string[]} warnings
 */
function check(stage, dir) {
  const warn = []
  if (![...PHASES, 'done'].includes(stage.phase))
    warn.push(`phase must be one of ${PHASES.join(', ')}, done`)
  for (const key of PHASES) {
    const s = stage[key]?.status ?? 'todo'
    if (!STATUSES.includes(s))
      warn.push(`${key}.status "${s}" is not one of ${STATUSES.join(', ')}`)
    if (s === 'ok' && !stage[key]?.ok)
      warn.push(`${key} is ok but has no ok date`)
  }
  const seen = new Set()
  for (const shot of allShots(stage)) {
    if (!/^[a-z0-9-]+$/.test(shot.id ?? ''))
      warn.push(
        `shot id "${shot.id}" must be lowercase letters, digits and hyphens`,
      )
    if (seen.has(shot.id)) warn.push(`shot id "${shot.id}" is used twice`)
    seen.add(shot.id)
    if ([...(shot.caption ?? '')].length > CAPTION_MAX)
      warn.push(
        `caption of "${shot.id}" is longer than ${CAPTION_MAX} characters`,
      )
    for (const kind of ['mock', 'impl']) {
      const status = stage[kind]?.status ?? 'todo'
      if (
        status !== 'todo' &&
        status !== 'doing' &&
        !existsSync(path.join(dir, 'shots', kind, `${shot.id}.jpg`))
      ) {
        warn.push(`missing shots/${kind}/${shot.id}.jpg`)
      }
    }
  }
  for (const key of PHASES) {
    for (const a of stage[key]?.asks ?? []) {
      if (!a.q?.endsWith('？'))
        warn.push(`question in ${key} should end with "？": ${a.q}`)
      if (stage[key]?.status === 'ok' && !a.answer)
        warn.push(`${key} is ok but this question has no answer: ${a.q}`)
      const keys = (a.options ?? []).map((o) => o.key)
      if (a.pick && !keys.includes(a.pick))
        warn.push(`pick "${a.pick}" is not an option of: ${a.q}`)
    }
    for (const q of stage[key]?.asks ?? []) {
      for (const o of q.options ?? []) {
        if (o.image && !existsSync(path.join(dir, o.image)))
          warn.push(`missing ${o.image} (an option of "${q.q}")`)
        if (SIZE_UNIT.test(o.text ?? ''))
          warn.push(
            `write how it looks, not a size, in an option of "${q.q}": ${o.key}`,
          )
      }
      if (SIZE_UNIT.test(q.q ?? ''))
        warn.push(`write how it looks, not a size, in: ${q.q}`)
    }
    for (const r of stage[key]?.requests ?? []) {
      const text = typeof r === 'string' ? r : r?.text
      if (!text) warn.push(`a request in ${key} has no text`)
    }
  }
  warn.push(...checkPhases(stage))
  if (shown(stage, 'scope')) {
    for (const k of ['title', 'goal']) if (!stage[k]) warn.push(`${k} is empty`)
    const n = stage.scope?.do?.length ?? 0
    if (n < 1) warn.push('scope.do is empty')
    else if (n > 8) warn.push(`scope.do has ${n} lines (keep it to 5-8)`)
    for (const d of stage.scope?.do ?? []) {
      const kinds = typeof d === 'string' ? [] : (d.kinds ?? [])
      const text = typeof d === 'string' ? d : d.text
      if (!kinds.length) warn.push(`scope.do has no kinds: ${text}`)
      for (const k of kinds)
        if (!DO_KINDS.includes(k))
          warn.push(`unknown kind "${k}" in scope.do: ${text}`)
    }
    if ((stage.scope?.swaps?.length ?? 0) > 3)
      warn.push('scope.swaps has more than 3 stages')
    if (!stage.scope?.recommend) warn.push('scope.recommend is empty')
  }
  if (shown(stage, 'mock') && /:8081\b/.test(stage.mock?.base ?? ''))
    warn.push(
      'mock.base points at the v0.1 prototype (8081), not the spec mock',
    )
  if (shown(stage, 'tech')) {
    const techPath = path.join(dir, 'tech.html')
    const tech = existsSync(techPath) ? readFileSync(techPath, 'utf8') : ''
    if (!tech) warn.push('tech is shown but tech.html is missing')
    const body = tech.replace(/<!--[\s\S]*?-->/g, '')
    for (const t of TECH_PLACEHOLDERS)
      if (body.includes(t)) warn.push(`tech.html still has template text: ${t}`)
    const points = body.match(/<section class="points">([\s\S]*?)<\/section>/)
    const nPoints = points ? (points[1].match(/<li[\s>]/g) ?? []).length : 0
    const nDetails = (body.match(/<section class="detail"/g) ?? []).length
    if (!nPoints) warn.push('tech.html has no points (section class="points")')
    else if (nPoints !== nDetails)
      warn.push(
        `tech.html has ${nPoints} points but ${nDetails} detail sections`,
      )
    const words = body.replace(/<[^>]*>/g, ' ')
    const size = words.match(new RegExp(`.{0,12}${SIZE_UNIT.source}`, 'i'))
    if (size)
      warn.push(
        `write how it looks, not a size, in tech.html: ${size[0].trim()}`,
      )
    for (const image of techImages(dir))
      if (!existsSync(path.join(dir, image)))
        warn.push(`missing ${image} (an image in tech.html)`)
  }
  return warn
}

/**
 * Tells whether a phase is shown to the maker (in review or ok).
 * @param {Record<string, any>} stage stage data
 * @param {string} key phase key
 * @returns {boolean} true when the phase is in review or ok
 */
function shown(stage, key) {
  return ['review', 'ok'].includes(stage[key]?.status)
}

/**
 * Checks that the current phase and the phase statuses agree.
 * @param {Record<string, any>} stage stage data
 * @returns {string[]} warnings
 */
function checkPhases(stage) {
  const warn = []
  const at =
    stage.phase === 'done' ? PHASES.length : PHASES.indexOf(stage.phase)
  if (at < 0) return warn
  PHASES.forEach((key, i) => {
    const s = stage[key]?.status ?? 'todo'
    if (i < at && s !== 'ok')
      warn.push(`${key} comes before phase ${stage.phase} but is not ok`)
    if (i === at && s === 'todo')
      warn.push(`phase is ${key} but ${key}.status is todo`)
    if (i > at && s !== 'todo')
      warn.push(`${key} comes after phase ${stage.phase} but is not todo`)
  })
  return warn
}

/**
 * Renders index.html for a stage folder.
 * @param {string} dir stage folder
 * @returns {{ html: string, warnings: string[] }} page and warnings
 */
export function build(dir) {
  const stage = readStage(dir)
  const techPath = path.join(dir, 'tech.html')
  const techShown = (stage.tech?.status ?? 'todo') !== 'todo'
  const tech =
    techShown && existsSync(techPath)
      ? readFileSync(techPath, 'utf8').replace(/<!--[\s\S]*?-->/g, '')
      : ''
  const template = readFileSync(path.join(here, 'page.html'), 'utf8')
  const title = `段 ${stage.stage} ${stage.title}`
  const search = `HONOME の${PAGE_NAME}。段 ${stage.stage}「${stage.title}」の範囲、仕様のモックのスクショ、技術の要点、実装のスクショ、実機で試したことを、工程ごとのタブで見る。`
  const html = template
    .replaceAll('{{TITLE}}', escapeAttr(title))
    .replaceAll('{{SEARCH}}', escapeAttr(search))
    .replace('{{TECH_HTML}}', () => tech.trim())
    .replace(STAGE_SLOT, () => {
      const json = JSON.stringify({ ...stage, pageName: PAGE_NAME })
      return `<script id="stage" type="application/json">${json.replaceAll('<', '\\u003c')}</script>`
    })
  return { html, warnings: check(stage, dir) }
}

/**
 * Escapes text for an HTML attribute or element.
 * @param {string} text raw text
 * @returns {string} escaped text
 */
function escapeAttr(text) {
  return text.replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  )
}

/**
 * Lists the pictures that the options of the asks show (paths in the stage folder).
 * @param {object} stage stage.json
 * @returns {string[]} image paths
 */
export function askImages(stage) {
  return PHASES.flatMap((key) =>
    (stage[key]?.asks ?? []).flatMap((q) =>
      (q.options ?? []).map((o) => o.image).filter(Boolean),
    ),
  )
}

/**
 * Lists the pictures that tech.html shows (paths in the stage folder).
 * @param {string} dir stage folder
 * @returns {string[]} image paths
 */
export function techImages(dir) {
  const file = path.join(dir, 'tech.html')
  if (!existsSync(file)) return []
  const body = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '')
  return [...body.matchAll(/<img[^>]*\ssrc="(shots\/[^"]+)"/g)].map((m) => m[1])
}

/**
 * Lists the files to publish: index.html and the screenshots that exist.
 * @param {string} dir stage folder
 * @returns {Array<{ as: string, path: string }>} files
 */
export function manifest(dir) {
  const stage = readStage(dir)
  const files = [{ as: 'index.html', path: path.join(dir, 'index.html') }]
  for (const shot of allShots(stage)) {
    for (const kind of ['mock', 'impl']) {
      const file = path.join(dir, 'shots', kind, `${shot.id}.jpg`)
      if (existsSync(file))
        files.push({ as: `shots/${kind}/${shot.id}.jpg`, path: file })
    }
  }
  const techShown = (stage.tech?.status ?? 'todo') !== 'todo'
  for (const image of [
    ...askImages(stage),
    ...(techShown ? techImages(dir) : []),
  ]) {
    const file = path.join(dir, image)
    if (existsSync(file) && !files.some((f) => f.as === image))
      files.push({ as: image, path: file })
  }
  return files
}

/** Runs the command line. */
function main() {
  const args = process.argv.slice(2)
  const dir = stageDir(args.find((a) => !a.startsWith('--')))
  const { html, warnings } = build(dir)
  writeFileSync(path.join(dir, 'index.html'), html)
  for (const w of warnings) console.error(`warning: ${w}`)
  if (args.includes('--manifest'))
    console.log(JSON.stringify(manifest(dir), null, 2))
  else console.log(path.join(dir, 'index.html'))
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main()
