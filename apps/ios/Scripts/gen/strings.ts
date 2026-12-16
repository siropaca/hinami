/**
 * Words: the String Catalogs of the app, from 言葉の元 (packages/copy). Every word goes into
 * Localizable.xcstrings under its fixed id (`tabs.days`), marked as added by hand, so Xcode makes
 * a typed Swift name for it (`.tabsDays`, STRING_CATALOG_GENERATE_SYMBOLS) and does not take it
 * for a string found in the code. The name under the icon and how it is read out go into
 * InfoPlist.xcstrings.
 */

import { join } from 'node:path'
import { copyTable } from '@honome/copy'
import { writeOut } from './output.ts'
import { type JsonValue, xcodeJson } from './xcode-json.ts'

/** The language the app is written in, and so far the only one (ADR-0009). */
const language = 'ja'

/**
 * One entry of a String Catalog.
 * @param value - The word.
 * @returns The entry.
 */
function entry(value: string): JsonValue {
  return {
    extractionState: 'manual',
    localizations: {
      [language]: { stringUnit: { state: 'translated', value } },
    },
  }
}

/**
 * A String Catalog of words.
 * @param words - Each word under its key.
 * @returns The file's text.
 */
function catalog(words: Readonly<Record<string, string>>): string {
  const strings: Record<string, JsonValue> = {}
  for (const [key, value] of Object.entries(words)) strings[key] = entry(value)
  return xcodeJson({ sourceLanguage: language, strings, version: '1.0' }, false)
}

/**
 * Writes Localizable.xcstrings and InfoPlist.xcstrings.
 * @param folder - Where to put them.
 * @returns The ids of the words.
 */
export function writeStrings(folder: string): string[] {
  writeOut(join(folder, 'Localizable.xcstrings'), catalog(copyTable))
  writeOut(
    join(folder, 'InfoPlist.xcstrings'),
    catalog({
      CFBundleDisplayName: copyTable.appName,
      CFBundleSpokenName: copyTable.appNameSpoken,
    }),
  )
  return Object.keys(copyTable)
}
