/**
 * Writes the iOS app's files from the shared libraries (packages/): colors, tokens, words, the
 * names under the icons, custom symbols, the logo, the layers of the app icons and the paper's
 * grain. packages/ hands out plain data; turning it into what Xcode reads happens here, on the
 * side of the app that uses it (docs/stages/0/tech.md "packages から Swift へ"). The written files are committed, so
 * building the app needs no Node. Runs on Node's own type stripping, with no dependencies.
 *
 *   node apps/ios/Scripts/gen-ios.ts            Writes everything again (`task gen:ios`). The
 *                                               custom symbols need a Mac with Xcode.
 *   node apps/ios/Scripts/gen-ios.ts --check    Writes everything but the custom symbols, checks
 *                                               the symbols' input hash, and fails when git sees a
 *                                               change in the generated folders
 *                                               (`task gen:ios:check`, for CI and the hook).
 *   node apps/ios/Scripts/gen-ios.ts --measure  Measures SF Symbols' `circle` again into
 *                                               symbol-weights.json (`task gen:ios:measure`).
 */
import { execFileSync } from 'node:child_process'
import { join, relative } from 'node:path'
import { writeColors } from './gen/colors.ts'
import { writeGrain } from './gen/grain.ts'
import { iconFillProblem, writeIconLayers, writeWordmark } from './gen/logo.ts'
import {
  appGenerated,
  appIcons,
  configGenerated,
  emptyFolder,
  generatedFolders,
  iconAssets,
  packageGenerated,
  repoRoot,
  symbolsCatalog,
  writeOut,
} from './gen/output.ts'
import { writeAppNames, writeStrings } from './gen/strings.ts'
import {
  checkSymbols,
  customSymbols,
  measureWeights,
  symbolsSwift,
  writeSymbols,
} from './gen/symbols.ts'
import { writeTokens } from './gen/tokens.ts'
import { contentsJson } from './gen/xcode-json.ts'

/**
 * Writes everything that Node alone can write.
 */
function writePlain(): void {
  const assets = join(appGenerated, 'Assets.xcassets')
  writeOut(join(assets, 'Contents.json'), contentsJson())
  writeColors(assets)
  writeWordmark(assets)
  writeGrain(assets)
  writeStrings(appGenerated)
  writeAppNames(configGenerated)
  writeOut(join(appGenerated, 'Symbols.swift'), symbolsSwift(customSymbols()))
  writeTokens(packageGenerated)
  writeIconLayers(join(appIcons.production, 'Assets'), { band: false })
  writeIconLayers(join(appIcons.development, 'Assets'), { band: true })
}

/**
 * Checks the hand-made parts the generated files depend on: the fill of each app icon.
 * @returns What is wrong.
 */
function handMadeProblems(): string[] {
  return Object.values(appIcons).flatMap((icon) => iconFillProblem(icon) ?? [])
}

/**
 * Lists what git sees changed, added or removed in the generated folders.
 * @returns The lines of `git status --porcelain`.
 */
function driftedFiles(): string[] {
  const out = execFileSync(
    'git',
    [
      'status',
      '--porcelain',
      '--untracked-files=all',
      '--',
      ...generatedFolders.map((f) => relative(repoRoot, f)),
    ],
    { cwd: repoRoot, encoding: 'utf8' },
  )
  return out.split('\n').filter((l) => l.trim() !== '')
}

/**
 * Runs the generator.
 * @param args - The command line arguments.
 * @returns The exit code.
 */
function main(args: readonly string[]): number {
  const mode = args[0] ?? '--write'
  if (mode === '--measure') {
    measureWeights()
    console.log('wrote apps/ios/Scripts/symbol-weights.json')
    return 0
  }
  if (mode === '--write') {
    for (const folder of generatedFolders) emptyFolder(folder)
    writePlain()
    writeSymbols(customSymbols())
    for (const p of handMadeProblems()) console.warn(`gen:ios: ${p}`)
    console.log(
      `wrote ${generatedFolders.map((f) => relative(repoRoot, f)).join(', ')}`,
    )
    return 0
  }
  if (mode === '--check') {
    emptyFolder(appGenerated, [relative(appGenerated, symbolsCatalog)])
    emptyFolder(packageGenerated)
    emptyFolder(configGenerated)
    for (const folder of iconAssets) emptyFolder(folder)
    writePlain()
    const problems: string[] = handMadeProblems()
    const symbols = checkSymbols(customSymbols())
    if (symbols) problems.push(symbols)
    const drifted = driftedFiles()
    if (drifted.length > 0) {
      problems.push(
        `the generated files differ from their sources (change packages/ and run \`task gen:ios\`, then commit):\n${drifted.join('\n')}`,
      )
    }
    for (const p of problems) console.error(`gen:ios:check: ${p}`)
    if (problems.length === 0) console.log('gen:ios:check: up to date')
    return problems.length === 0 ? 0 : 1
  }
  console.error(`unknown option ${mode}`)
  return 2
}

process.exitCode = main(process.argv.slice(2))
