/**
 * Marks of the top kinds (大分類: 麺, 酒, 肉 ... in docs/ux/kinds.md). An item without a photo
 * shows its top kind's mark: faintly behind the name on a slip, and in the frame of a small slip
 * in lists (作り手の指摘、2026-12-10). SF Symbols has no 麺, おにぎり or 餃子, so HINAMI draws these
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
 * The bowl shared by 麺 and 汁: the two differ only by what is on it (chopsticks and noodles,
 * or steam), so a bowl that was almost the same in both reads as neither the same nor different.
 */
const bowl: GroupMark = [
  p('M3.5 12h17'),
  p('M4.5 12c0 4 3.4 7 7.5 7s7.5-3 7.5-7'),
  p('M9.6 18.6l-.4 1.9h5.6l-.4-1.9'),
]

/**
 * Every top kind's mark, by the top kind's name (Kind.group). Parts are either joined or kept
 * at least 1 apart between the outer edges of their lines (2.5 between the centres): parts
 * almost touching run together when the mark is small.
 */
export const groupMarks: Readonly<Record<string, GroupMark>> = {
  /** A bowl with chopsticks lifting noodles. */
  麺: [
    ...bowl,
    p('M9 6.5l10.5-3.7'),
    p('M10 8.2l10.5-2.6'),
    p('M10.3 8c-.7 1.3.7 2.7 0 4'),
    p('M12.8 7.4c-.7 1.5.7 3.1 0 4.6'),
  ],
  /** An onigiri with its nori: a rounded top and a wide band, so it does not read as a house. */
  ご飯: [
    p(
      'M12 4c-1.5 0-2.8.8-3.6 2.1L4.5 13c-1.7 3.1.1 7 3.6 7h7.8c3.5 0 5.3-3.9 3.6-7l-3.9-6.9C14.8 4.8 13.5 4 12 4z',
    ),
    p('M7.5 20v-5h9v5'),
  ],
  /** A drumstick, the meat narrowing to the bone (a round head read as a magnifying glass). */
  肉: [
    p(
      'M9 15C8.5 12.8 7.6 8.6 10.8 5.4A5.52 5.52 0 0 1 18.6 13.2C15.4 16.4 11.2 15.5 9 15z',
    ),
    p('M9 15l-2.2 2.2'),
    c(5.1, 16.7, 1.35),
    c(7.3, 18.9, 1.35),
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
  /** A soup bowl with steam. */
  汁: [
    ...bowl,
    p('M8.5 9c-.9-1 .9-2 0-3'),
    p('M12 9c-.9-1 .9-2 0-3'),
    p('M15.5 9c-.9-1 .9-2 0-3'),
  ],
  /** Takoyaki in their boat, with a pick: the middle ball in front, the others behind it. */
  粉もの: [
    p('M3 14h18l-2.2 5.5H5.2z'),
    p('M4.9 14a2.7 2.7 0 1 1 4.7-2.64'),
    p('M9.7 14a2.7 2.7 0 1 1 4.6 0'),
    p('M14.4 11.36a2.7 2.7 0 1 1 4.7 2.64'),
    p('M13.55 10.4l3.35-5.6'),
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
   * A slice of bread. A croissant was drawn first, but a crescent with lines read as the gyoza
   * when small; the slice is the one shape of the set nothing else shares.
   */
  'パン・菓子': [
    p(
      'M6.5 20h11v-8.6c1.6-.7 2.8-2.2 2.8-4C20.3 5 18 3.5 15.5 3.8c-1-.2-2.3-.3-3.5-.3s-2.5.1-3.5.3C6 3.5 3.7 5 3.7 7.4c0 1.8 1.2 3.3 2.8 4z',
    ),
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
