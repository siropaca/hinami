/**
 * JSON in the form Xcode writes it (asset catalogs, String Catalogs), so that opening a
 * generated file in Xcode leaves no diff: keys sorted without regard to case, two spaces of
 * indent, `" : "` between a key and its value, slashes and letters outside ASCII as they are.
 */

/** A value that can be written as JSON. */
export type JsonValue =
  | string
  | number
  | boolean
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue }

/**
 * Orders keys as Xcode does: case-insensitively, then by code units.
 * @param a - One key.
 * @param b - The other key.
 * @returns Negative when a comes first.
 */
export function compareKeys(a: string, b: string): number {
  const la = a.toLowerCase()
  const lb = b.toLowerCase()
  if (la !== lb) return la < lb ? -1 : 1
  return a < b ? -1 : a > b ? 1 : 0
}

/**
 * Writes one value at an indent.
 * @param value - The value.
 * @param indent - The indent of the line the value starts on.
 * @returns The JSON text of the value.
 */
function write(value: JsonValue, indent: string): string {
  if (typeof value === 'string') return JSON.stringify(value)
  if (typeof value === 'number') {
    if (!Number.isFinite(value))
      throw new Error(`not a finite number: ${value}`)
    return String(value)
  }
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  const inner = `${indent}  `
  if (Array.isArray(value)) {
    if (value.length === 0) return `[\n\n${indent}]`
    const items = value.map((v: JsonValue) => `${inner}${write(v, inner)}`)
    return `[\n${items.join(',\n')}\n${indent}]`
  }
  const record = value as { readonly [key: string]: JsonValue }
  const keys = Object.keys(record).sort(compareKeys)
  if (keys.length === 0) return `{\n\n${indent}}`
  const entries = keys.map(
    (k) =>
      `${inner}${JSON.stringify(k)} : ${write(record[k] as JsonValue, inner)}`,
  )
  return `{\n${entries.join(',\n')}\n${indent}}`
}

/**
 * Writes a whole file of JSON as Xcode does.
 * @param value - The file's value.
 * @param trailingNewline - Asset catalogs end with a newline; String Catalogs do not.
 * @returns The file's text.
 */
export function xcodeJson(value: JsonValue, trailingNewline: boolean): string {
  return write(value, '') + (trailingNewline ? '\n' : '')
}

/** The `info` every Contents.json of an asset catalog carries. */
export const assetInfo = { author: 'xcode', version: 1 } as const

/**
 * The Contents.json of an asset catalog, or of a folder in one.
 * @param body - What the file holds besides `info`.
 * @returns The file's text.
 */
export function contentsJson(
  body: { readonly [key: string]: JsonValue } = {},
): string {
  return xcodeJson({ ...body, info: assetInfo }, true)
}
