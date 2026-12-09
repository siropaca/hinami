/**
 * Marks of the top kinds (大分類: 麺, 酒, 肉 ... in docs/ux/kinds.md). An item without a photo
 * shows its top kind's mark: faintly behind the name on a slip, and in the frame of a small slip
 * in lists (作り手の指摘、2026-12-10). SF Symbols has no 麺, ご飯 or 餃子, so HINAMI draws these
 * itself, like the stamps and the logo. They are drawn in the manner of the other icons (the 24
 * grid, 1.5 lines, round caps and joins) so they sit with them; on iOS they ship as custom
 * symbols made from these drawings. An item without a kind yet shows a dish under its lid
 * (noGroupMark); an item of その他 (その他の麺) shows its top kind's mark.
 */
import type { IconElement } from './icons.ts'

/** The drawing of a top kind's mark, on the 24 grid. */
export type GroupMark = readonly IconElement[]

const p = (d: string): IconElement => ({ el: 'path', d })
const c = (cx: number, cy: number, r: number): IconElement => ({
  el: 'circle',
  cx,
  cy,
  r,
})
const fc = (cx: number, cy: number, r: number): IconElement => ({
  el: 'circle',
  cx,
  cy,
  r,
  fill: true,
})

/**
 * Every top kind's mark, by the top kind's name (Kind.group). Parts are either joined or kept
 * at least 1 apart between the outer edges of their lines (2.5 between the centres): parts
 * almost touching run together when the mark is small.
 *
 * 麺, 汁 and ご飯 are told apart by their vessels as well as by what is on them: 麺 a ramen bowl
 * with straight sides, 汁 a round soup bowl, and only ご飯 a rice bowl on a foot. When they
 * shared one bowl and differed only by what was on it, they read as one thing (作り手の指摘、
 * 2026-12-10「麺と汁の器のデザインを変えたい」).
 */
export const groupMarks: Readonly<Record<string, GroupMark>> = {
  /**
   * A ramen bowl with straight sides and no foot, and slanting chopsticks lifting noodles
   * (level chopsticks read as a shelf or a lid when small).
   */
  麺: [
    p('M3.5 12.5H20.5L17 20.5H7Z'),
    p('M8 5.5 20.5 3'),
    p('M8 8.5 20.5 6'),
    p('M8 8.5C7.2 10 8.8 11 8 12.5'),
    p('M11.5 7.8C10.7 9.6 12.3 10.8 11.5 12.5'),
  ],
  /**
   * Rice heaped in a bowl on its foot. Not an onigiri (作り手の指摘、2026-12-10「ご飯はおにぎり
   * じゃないほうがいい」): rice is mostly eaten from a bowl. The heap stays inside the rim so the
   * rim shows on both sides and it reads as a bowl, not a lid.
   */
  ご飯: [
    p('M3.5 11.5H20.5L18 15.5C17 17 16 18 14.5 18H9.5C8 18 7 17 6 15.5Z'),
    p('M9.5 18V21H14.5V18'),
    p(
      'M5.5 11.5C4.5 9 6 7.5 8 8C7.5 5.5 10 4.5 12 6C14 4.5 16.5 5.5 16 8C18 7.5 19.5 9 18.5 11.5',
    ),
  ],
  /**
   * A cut of meat with its round bone and a line of fat, as in the meat emoji. The drumstick
   * did not read as meat (作り手の指摘、2026-12-10「肉が肉に見えない」); the bone sits near the
   * edge, so it is not hidden behind the name on a slip.
   */
  肉: [
    p(
      'M3.7 17c-1.2-2.3 2.3-4.1 3-7.8C7.3 5.6 9.9 3.5 13 3.5c4.2 0 7.5 2.8 7.5 6.5 0 4.5-5.1 7.7-13.3 9.1-1.6.3-2.9-.5-3.5-2.1z',
    ),
    c(12.6, 8.3, 2),
    p('M6.8 15.8c4.3-.7 7.9-2.1 9.7-4.3'),
  ],
  /** A fish. */
  魚: [
    p(
      'M20.5 12c-1.6 2.9-4.3 5-7.5 5-3 0-5.4-1.9-7-5 1.6-3.1 4-5 7-5 3.2 0 5.9 2.1 7.5 5z',
    ),
    p('M6 12L3 8.5v7z'),
    fc(16.5, 11, 0.9),
  ],
  /** An egg with its shine (an empty oval read as 0 or O). */
  卵: [
    p(
      'M12 3.5c3.6 0 6.5 5.4 6.5 9.8a6.5 6.5 0 0 1-13 0c0-4.4 2.9-9.8 6.5-9.8z',
    ),
    p('M8.7 15.2a3.6 3.6 0 0 0 2.3 2.4'),
  ],
  /**
   * A round soup bowl with no foot, and steam (a spoon made it read as a western soup or as
   * ramen with its spoon; a foot made it read as rice).
   */
  汁: [
    p('M5 11.5H19C19 16.2 16.3 19.5 12 19.5S5 16.2 5 11.5Z'),
    p('M9 8.5C7 6.8 11 5.6 9 3.5'),
    p('M15 8.5C13 6.8 17 5.6 15 3.5'),
  ],
  /** Takoyaki in their boat, with a pick: the middle ball in front, the others behind it. */
  粉もの: [
    p('M3 14h18l-2.2 5.5H5.2z'),
    p('M4.9 14a2.7 2.7 0 1 1 4.7-2.64'),
    p('M9.7 14a2.7 2.7 0 1 1 4.6 0'),
    p('M14.4 11.36a2.7 2.7 0 1 1 4.7 2.64'),
    p('M15.3 7.475 16.9 4.8'),
  ],
  /** A fork and a knife (the shops took the storefront, so the two do not meet). */
  洋食: [
    p('M6 3.5V8a2.5 2.5 0 0 0 5 0V3.5'),
    p('M8.5 3.5v4'),
    p('M8.5 10.5v10'),
    p('M17 20.5v-17c-2.2 1.6-2.8 4.6-2.8 8.4h2.8'),
  ],
  /** A gyoza: pointed ends and its pleats on top (round ends read as a cloud or a bun). */
  中華: [
    p(
      'M3 16.2A9 7.5 0 0 1 5.1 11.2A2 2 0 0 1 8.2 9.2A2 2 0 0 1 12 8.5A2 2 0 0 1 15.8 9.2A2 2 0 0 1 18.9 11.2A9 7.5 0 0 1 21 16.2Q12 18.4 3 16.2z',
    ),
    p('M8.2 9.2l.9 1.9'),
    p('M12 8.5v2'),
    p('M15.8 9.2l-.9 1.9'),
  ],
  /**
   * A slice of bread with its crust drawn inside. The outline alone did not read as bread (作り手
   * の指摘、2026-12-10「パンもパンに見えない」; small, it read as a T-shirt); the crust is what
   * tells a slice of bread. A croissant read as the gyoza, a baguette as a plaster or a pill.
   */
  'パン・菓子': [
    p(
      'M5 20H19V11.5C20.5 10 20.5 7 18 5.5C14 3 10 3 6 5.5C3.5 7 3.5 10 5 11.5Z',
    ),
    p('M8 17H16V10.5C18 9 16 7 12 7S6 9 8 10.5Z'),
  ],
  /** A bottle and a glass, of no drink in particular. */
  酒: [
    p('M7 3.5h3'),
    p(
      'M7.5 3.5v3c0 .9-.4 1.7-1 2.3-.9.9-1.5 2.1-1.5 3.5v7.2c0 .6.4 1 1 1h5c.6 0 1-.4 1-1v-7.2c0-1.4-.6-2.6-1.5-3.5-.6-.6-1-1.4-1-2.3v-3',
    ),
    p('M15.5 13h5l-.7 6.7c-.1.5-.5.8-1 .8h-1.6c-.5 0-.9-.3-1-.8z'),
  ],
  /** A cup on its saucer, with steam. */
  飲み物: [
    p('M5 10.5h11v4a4.5 4.5 0 0 1-4.5 4.5h-2A4.5 4.5 0 0 1 5 14.5z'),
    p('M16 11.5h1.2a2.3 2.3 0 0 1 0 4.6H16'),
    p('M3.5 21h15'),
    p('M8.5 7.5c-.8-.9.8-1.6 0-2.5'),
    p('M12.5 7.5c-.8-.9.8-1.6 0-2.5'),
  ],
}

/**
 * The mark of an item without a kind yet: a dish under its lid, as what is under it is not known
 * yet. The symbol 皿と箸 was not used: drawn small in a frame, its ring and sticks read as a
 * no-entry sign (the mark of 好みに入れない).
 */
export const noGroupMark: GroupMark = [
  p('M3.5 17.5h17'),
  p('M5 17.5a7 7 0 0 1 14 0'),
  p('M12 10.5V8.5'),
  p('M10.5 8.5h3'),
  p('M5.5 20.5h13'),
]

/**
 * The mark of a top kind.
 * @param group - The top kind's name (Kind.group), if the item has a kind.
 * @returns Its mark, or the dish under its lid when there is no kind yet (or no mark for it).
 */
export function groupMarkOf(group: string | undefined): GroupMark {
  return (group === undefined ? undefined : groupMarks[group]) ?? noGroupMark
}
