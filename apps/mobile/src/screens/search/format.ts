/**
 * A number and its counter (2品, 3回) with nothing between them, held together by a word joiner
 * (U+2060, invisible) so a line never breaks between them when the text is large.
 * @param n - The number.
 * @param unit - The counter (品, 回, 件, 軒).
 * @returns "2品" that stays on one line.
 */
export function qty(n: number, unit: string): string {
  return `${n}\u2060${unit}`
}
