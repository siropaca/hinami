/**
 * Checks the Swift code of the iOS app for words and colors written into it. Words come from
 * packages/copy through the String Catalog (`Text(.tabsDays)`), colors from packages/design
 * through the asset catalog (`.gold`); the code outside the generated folders writes neither
 * (docs/stages/0/tech.md "packages から Swift へ", apps/ios/README.md "書き出す"). Runs on
 * Node's own type stripping, with no dependencies.
 *
 *   node apps/ios/Scripts/check-literals.ts            Checks every Swift file of the app, its UI
 *                                                      tests and its package
 *                                                      (`task check:ios:literals`, CI).
 *   node apps/ios/Scripts/check-literals.ts <file>...  Checks the given files.
 *
 * Words: a string literal as the words of a SwiftUI view or modifier (`Text("…")`,
 * `Text(verbatim: "…")`, `Button("…")`, `.navigationTitle("…")`, `String(localized: "…")` …).
 * Colors: a color made from its components (`Color(red:…)`, `UIColor(white:…)`,
 * `#colorLiteral(…)` …). Comments and the insides of strings are not read.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/** What a finding is about. */
export type FindingKind = 'words' | 'color'

/** A word or a color written into the code. */
export interface Finding {
  readonly kind: FindingKind
  /** Line, from 1. */
  readonly line: number
  /** Column, from 1. */
  readonly column: number
  /** The code that was found, up to the opening quote or the first component. */
  readonly code: string
}

/** Where the reader is in the source. */
type Context =
  | { readonly type: 'code'; readonly interpolation: boolean; depth: number }
  | {
      readonly type: 'string'
      readonly multiline: boolean
      readonly pounds: number
    }

/**
 * Blanks out the comments and the insides of the string literals of Swift source, keeping every
 * other character, the quotes and the line breaks where they are. Interpolations (`\(…)`) are
 * read as code.
 * @param source - Swift source.
 * @returns The source of the same length, with comments and string contents as spaces.
 */
export function maskSwift(source: string): string {
  const out: string[] = []
  const stack: Context[] = [{ type: 'code', interpolation: false, depth: 0 }]
  const blank = (text: string) => {
    for (const ch of text) out.push(ch === '\n' ? '\n' : ' '.repeat(ch.length))
  }
  let i = 0
  while (i < source.length) {
    const context = stack[stack.length - 1]
    if (!context) throw new Error('the reader lost its place')
    const rest = source.slice(i, i + 4)
    if (context.type === 'code') {
      if (rest.startsWith('//')) {
        const end = source.indexOf('\n', i)
        const stop = end < 0 ? source.length : end
        blank(source.slice(i, stop))
        i = stop
        continue
      }
      if (rest.startsWith('/*')) {
        let depth = 0
        let j = i
        while (j < source.length) {
          if (source.startsWith('/*', j)) {
            depth += 1
            j += 2
          } else if (source.startsWith('*/', j)) {
            depth -= 1
            j += 2
            if (depth === 0) break
          } else {
            j += 1
          }
        }
        blank(source.slice(i, j))
        i = j
        continue
      }
      const opening = /^(#*)("""|")/.exec(source.slice(i, i + 64))
      if (opening) {
        const [whole, pounds = '', quotes] = opening
        out.push(whole)
        i += whole.length
        stack.push({
          type: 'string',
          multiline: quotes === '"""',
          pounds: pounds.length,
        })
        continue
      }
      const ch = source[i] ?? ''
      if (context.interpolation && ch === '(') context.depth += 1
      if (context.interpolation && ch === ')') {
        if (context.depth === 0) {
          stack.pop()
          out.push(ch)
          i += 1
          continue
        }
        context.depth -= 1
      }
      out.push(ch)
      i += 1
      continue
    }
    const pounds = '#'.repeat(context.pounds)
    const escapeMark = `\\${pounds}`
    if (source.startsWith(escapeMark, i)) {
      const after = source[i + escapeMark.length] ?? ''
      if (after === '(') {
        blank(source.slice(i, i + escapeMark.length))
        out.push('(')
        i += escapeMark.length + 1
        stack.push({ type: 'code', interpolation: true, depth: 0 })
        continue
      }
      blank(source.slice(i, i + escapeMark.length + 1))
      i += escapeMark.length + 1
      continue
    }
    const closing = `${context.multiline ? '"""' : '"'}${pounds}`
    if (source.startsWith(closing, i)) {
      out.push(closing)
      i += closing.length
      stack.pop()
      continue
    }
    blank(source[i] ?? '')
    i += 1
  }
  return out.join('')
}

/** A string literal opening, as maskSwift leaves it. */
const quote = `#*"`

/** Views and types whose first argument is the words they show. */
const wordViews = [
  'Text',
  'Label',
  'Button',
  'Toggle',
  'Section',
  'TextField',
  'SecureField',
  'Link',
  'Menu',
  'Picker',
  'Stepper',
  'LabeledContent',
  'ContentUnavailableView',
  'LocalizedStringKey',
  'LocalizedStringResource',
]

/** Modifiers whose first argument is words shown or read out. */
const wordModifiers = [
  'navigationTitle',
  'navigationSubtitle',
  'accessibilityLabel',
  'accessibilityHint',
  'accessibilityValue',
  'alert',
  'confirmationDialog',
  'help',
  'badge',
]

/** The patterns of a finding, by kind. */
const patterns: readonly (readonly [FindingKind, RegExp])[] = [
  [
    'words',
    new RegExp(
      String.raw`(?<![\w.])(?:SwiftUI\.)?(?:${wordViews.join('|')})\s*\(\s*(?:verbatim\s*:\s*)?${quote}`,
      'g',
    ),
  ],
  [
    'words',
    new RegExp(
      String.raw`(?<![\w.])String\s*\(\s*localized\s*:\s*${quote}`,
      'g',
    ),
  ],
  [
    'words',
    new RegExp(
      String.raw`\.(?:${wordModifiers.join('|')})\s*\(\s*${quote}`,
      'g',
    ),
  ],
  [
    'color',
    /(?<![\w.])(?:SwiftUI\.)?(?:Color|UIColor|CGColor)\s*\(\s*(?:\.\w+\s*,\s*)?(?:red|hue|white|gray|displayP3Red|srgbRed|genericGrayGamma2_2Gray|hex|rgb|rgba)\s*:/g,
  ],
  ['color', /#colorLiteral\s*\(/g],
]

/**
 * Finds the words and colors written into Swift source.
 * @param source - Swift source.
 * @returns The findings, in the order of the source.
 */
export function findLiterals(source: string): Finding[] {
  const masked = maskSwift(source)
  const lineStarts = [0]
  for (let i = 0; i < source.length; i++) {
    if (source[i] === '\n') lineStarts.push(i + 1)
  }
  const position = (index: number) => {
    let line = 0
    while (line + 1 < lineStarts.length && (lineStarts[line + 1] ?? 0) <= index)
      line += 1
    return { line: line + 1, column: index - (lineStarts[line] ?? 0) + 1 }
  }
  const findings: Finding[] = []
  for (const [kind, pattern] of patterns) {
    for (const match of masked.matchAll(pattern)) {
      findings.push({
        kind,
        ...position(match.index),
        code: source.slice(match.index, match.index + match[0].length),
      })
    }
  }
  return findings.sort((a, b) => a.line - b.line || a.column - b.column)
}

/** The folder of apps/ios. */
const iosRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** The folders of Swift code that is checked, under apps/ios. */
const checkedFolders = ['HONOME', 'HONOMEUITests', 'Packages']

/** Folders that are skipped: written by gen-ios.ts, or by the Swift Package Manager. */
const skippedFolders = new Set(['Generated', '.build', '.swiftpm'])

/**
 * Lists the Swift files under a folder, leaving out the generated and build folders.
 * @param folder - The folder.
 * @returns The files' paths.
 */
function swiftFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name)
    if (entry.isDirectory())
      return skippedFolders.has(entry.name) ? [] : swiftFiles(path)
    return entry.name.endsWith('.swift') ? [path] : []
  })
}

/**
 * Whether a file is one to check: Swift, and not in a generated folder.
 * @param path - The file's path.
 * @returns Whether to check it.
 */
function isChecked(path: string): boolean {
  return (
    path.endsWith('.swift') &&
    !path.split(/[\\/]/).some((part) => skippedFolders.has(part))
  )
}

/** What to do about each kind of finding. */
const advice: Readonly<Record<FindingKind, string>> = {
  words:
    'words written in the code; add them to packages/copy, run `task gen:ios` and use the symbol (Text(.tabsDays))',
  color:
    'a color written in the code; add it to packages/design/src/colors.ts, run `task gen:ios` and use the asset (.gold)',
}

/**
 * Runs the check.
 * @param args - Files to check; none checks the whole app.
 * @returns The exit code.
 */
function main(args: readonly string[]): number {
  const files =
    args.length > 0
      ? args.map((a) => resolve(a)).filter(isChecked)
      : checkedFolders.flatMap((f) => swiftFiles(join(iosRoot, f)))
  let count = 0
  for (const file of files) {
    if (!statSync(file, { throwIfNoEntry: false })?.isFile()) continue
    for (const f of findLiterals(readFileSync(file, 'utf8'))) {
      count += 1
      console.error(
        `${relative(process.cwd(), file)}:${f.line}:${f.column}: ${advice[f.kind]}: ${f.code}`,
      )
    }
  }
  if (count === 0)
    console.log(`check:ios:literals: ${files.length} files clean`)
  return count === 0 ? 0 : 1
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  process.exitCode = main(process.argv.slice(2))
}
