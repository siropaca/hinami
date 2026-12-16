/**
 * Fonts: the typefaces the app bundles (packages/design type.ts `bundledFonts`), copied from
 * their npm package into the HONOMEDesign module's resources (Generated/Fonts), with the font's
 * license beside them, as the license asks. HONOMEDesign registers them at run time
 * (BundledFonts.swift).
 *
 * Each file is checked against the SHA-256 that type.ts declares: a package that changes its
 * file is noticed before it reaches the app. The package is installed with the workspace (the
 * prototype loads it), not with the iOS app alone; where it is not installed (CI installs the
 * iOS app's packages alone), the check reads the committed copies against the declared hashes
 * instead, as it reads the custom symbols against their input hash.
 */
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, dirname, join } from 'node:path'
import { type BundledFont, bundledFonts } from '@honome/design'
import { repoRoot, writeOut } from './output.ts'

/** The folder of the fonts, inside the module's generated folder. */
export const fontsFolder = 'Fonts'

/** The name the license is written under, beside the fonts. */
const licenseName = (font: BundledFont) =>
  `${basename(font.package)}-${font.license}.txt`

/** The fonts, each once. */
function fonts(): BundledFont[] {
  const seen = new Set<string>()
  return Object.values(bundledFonts).filter((font) => {
    const key = `${font.package}/${font.file}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * The SHA-256 of bytes.
 * @param bytes - The bytes.
 * @returns The hash, in hex.
 */
function sha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex')
}

/**
 * Finds the folder of an installed package, from the workspace's packages that depend on it.
 * @param name - The package.
 * @param root - The root of the repository.
 * @returns The folder, or undefined when no workspace package has it installed.
 */
export function packageFolder(
  name: string,
  root = repoRoot,
): string | undefined {
  for (const group of ['apps', 'packages']) {
    if (!existsSync(join(root, group))) continue
    for (const dir of readdirSync(join(root, group))) {
      const manifest = join(root, group, dir, 'package.json')
      if (!existsSync(manifest)) continue
      try {
        return dirname(createRequire(manifest).resolve(`${name}/package.json`))
      } catch {
        // Not a dependency of this package, or not installed.
      }
    }
  }
  return undefined
}

/**
 * Writes the fonts and their licenses from their packages.
 * @param folder - The module's generated folder.
 * @throws When a package is not installed, or a file is not the one type.ts declares.
 */
export function writeFonts(folder: string): void {
  for (const font of fonts()) {
    const from = packageFolder(font.package)
    if (from === undefined) {
      throw new Error(
        `${font.package} is not installed: run pnpm install for the whole workspace`,
      )
    }
    const bytes = readFileSync(join(from, font.file))
    if (sha256(bytes) !== font.sha256) {
      throw new Error(
        `${font.package}/${font.file} is not the file type.ts declares (sha256): look at the new file, then set its sha256 and postScriptName in bundledFonts`,
      )
    }
    writeOut(join(folder, fontsFolder, basename(font.file)), bytes)
    writeOut(
      join(folder, fontsFolder, licenseName(font)),
      readFileSync(join(from, font.license)),
    )
  }
}

/**
 * Checks the fonts in a module's generated folder against type.ts, and, where the packages are
 * installed, against the packages.
 * @param folder - The module's generated folder.
 * @returns What is wrong.
 */
export function fontProblems(folder: string): string[] {
  const problems: string[] = []
  const expected = new Set<string>()
  for (const font of fonts()) {
    const name = basename(font.file)
    expected.add(name)
    expected.add(licenseName(font))
    const copy = join(folder, fontsFolder, name)
    if (!existsSync(copy)) {
      problems.push(`${name} is missing: run \`task gen:ios\``)
      continue
    }
    if (sha256(readFileSync(copy)) !== font.sha256) {
      problems.push(
        `${name} is not the file type.ts declares: run \`task gen:ios\``,
      )
    }
    const from = packageFolder(font.package)
    if (from === undefined) continue
    if (sha256(readFileSync(join(from, font.file))) !== font.sha256) {
      problems.push(
        `${font.package}/${font.file} changed: look at the new file, then set its sha256 and postScriptName in bundledFonts`,
      )
    }
    const license = join(folder, fontsFolder, licenseName(font))
    if (
      !existsSync(license) ||
      !readFileSync(license).equals(readFileSync(join(from, font.license)))
    ) {
      problems.push(
        `${licenseName(font)} differs from the package's: run \`task gen:ios\``,
      )
    }
  }
  const there = existsSync(join(folder, fontsFolder))
    ? readdirSync(join(folder, fontsFolder))
    : []
  for (const name of there) {
    if (!expected.has(name))
      problems.push(`${fontsFolder}/${name} is not a bundled font`)
  }
  return problems
}
