/**
 * A number and its unit (2 品, 3 回) joined by a no-break space, so a line never breaks
 * between them when the text is large.
 * @param n - The number.
 * @param unit - The unit (品, 回, 件, 軒).
 * @returns "2 品" that stays on one line.
 */
export function qty(n: number, unit: string): string {
  return `${n} ${unit}`
}
