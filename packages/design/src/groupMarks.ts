/**
 * Marks of the top kinds (大分類: 麺, 酒, 肉 ... in docs/ux/kinds.md). An item without a photo
 * shows its top kind's mark: faintly behind the name on a slip, and in the frame of a small slip
 * in lists (作り手の指摘、2026-12-10). SF Symbols has no 麺, ご飯 or 餃子, so HONOME draws these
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
 * almost touching run together when the mark is small. Each drawing, its lines' width included,
 * sits at the centre of the grid with even margins: the frame of a small slip centres the grid,
 * so a drawing off its centre sits high or low in the frame (作り手の指摘、2026-12-10;
 * groupMarks.test.ts checks it).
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
    p('M3.5 12.75H20.5L17 20.75H7Z'),
    p('M8 5.75 20.5 3.25'),
    p('M8 8.75 20.5 6.25'),
    p('M8 8.75C7.2 10.25 8.8 11.25 8 12.75'),
    p('M11.5 8.05C10.7 9.85 12.3 11.05 11.5 12.75'),
  ],
  /**
   * Rice heaped in a bowl on its foot. Not an onigiri (作り手の指摘、2026-12-10「ご飯はおにぎり
   * じゃないほうがいい」): rice is mostly eaten from a bowl. The heap stays inside the rim so the
   * rim shows on both sides and it reads as a bowl, not a lid.
   */
  ご飯: [
    p(
      'M3.5 10.35H20.5L18 14.35C17 15.85 16 16.85 14.5 16.85H9.5C8 16.85 7 15.85 6 14.35Z',
    ),
    p('M9.5 16.85V19.85H14.5V16.85'),
    p(
      'M5.5 10.35C4.5 7.85 6 6.35 8 6.85C7.5 4.35 10 3.35 12 4.85C14 3.35 16.5 4.35 16 6.85C18 6.35 19.5 7.85 18.5 10.35',
    ),
  ],
  /**
   * A cut of meat with its round bone and a line of fat, as in the meat emoji. The drumstick
   * did not read as meat (作り手の指摘、2026-12-10「肉が肉に見えない」); the bone sits near the
   * edge, so it is not hidden behind the name on a slip.
   */
  肉: [
    p(
      'M3.72 17.67c-1.2-2.3 2.3-4.1 3-7.8C7.32 6.27 9.92 4.17 13.02 4.17c4.2 0 7.5 2.8 7.5 6.5 0 4.5-5.1 7.7-13.3 9.1-1.6.3-2.9-.5-3.5-2.1z',
    ),
    c(12.62, 8.97, 2),
    p('M6.82 16.47c4.3-.7 7.9-2.1 9.7-4.3'),
  ],
  /** A fish. */
  魚: [
    p(
      'M20.75 12c-1.6 2.9-4.3 5-7.5 5-3 0-5.4-1.9-7-5 1.6-3.1 4-5 7-5 3.2 0 5.9 2.1 7.5 5z',
    ),
    p('M6.25 12L3.25 8.5v7z'),
    fc(16.75, 11, 0.9),
  ],
  /** An egg with its shine (an empty oval read as 0 or O). */
  卵: [
    p(
      'M12 3.85c3.6 0 6.5 5.4 6.5 9.8a6.5 6.5 0 0 1-13 0c0-4.4 2.9-9.8 6.5-9.8z',
    ),
    p('M8.7 15.55a3.6 3.6 0 0 0 2.3 2.4'),
  ],
  /**
   * A round soup bowl with no foot, and steam (a spoon made it read as a western soup or as
   * ramen with its spoon; a foot made it read as rice).
   */
  汁: [
    p('M5 12H19C19 16.7 16.3 20 12 20S5 16.7 5 12Z'),
    p('M9 9C7 7.3 11 6.1 9 4'),
    p('M15 9C13 7.3 17 6.1 15 4'),
  ],
  /** Takoyaki in their boat, with a pick: the middle ball in front, the others behind it. */
  粉もの: [
    p('M3 13.85h18l-2.2 5.5H5.2z'),
    p('M4.9 13.85a2.7 2.7 0 1 1 4.7-2.64'),
    p('M9.7 13.85a2.7 2.7 0 1 1 4.6 0'),
    p('M14.4 11.21a2.7 2.7 0 1 1 4.7 2.64'),
    p('M15.3 7.33 16.9 4.65'),
  ],
  /** A fork and a knife (the shops took the storefront, so the two do not meet). */
  洋食: [
    p('M6.5 3.5V8a2.5 2.5 0 0 0 5 0V3.5'),
    p('M9 3.5v4'),
    p('M9 10.5v10'),
    p('M17.5 20.5v-17c-2.2 1.6-2.8 4.6-2.8 8.4h2.8'),
  ],
  /** A gyoza: pointed ends and its pleats on top (round ends read as a cloud or a bun). */
  中華: [
    p(
      'M3 15.87A9 7.5 0 0 1 5.1 10.87A2 2 0 0 1 8.2 8.87A2 2 0 0 1 12 8.17A2 2 0 0 1 15.8 8.87A2 2 0 0 1 18.9 10.87A9 7.5 0 0 1 21 15.87Q12 18.07 3 15.87z',
    ),
    p('M8.2 8.87l.9 1.9'),
    p('M12 8.17v2'),
    p('M15.8 8.87l-.9 1.9'),
  ],
  /**
   * A slice of bread with its crust drawn inside. The outline alone did not read as bread (作り手
   * の指摘、2026-12-10「パンもパンに見えない」; small, it read as a T-shirt); the crust is what
   * tells a slice of bread. A croissant read as the gyoza, a baguette as a plaster or a pill.
   */
  'パン・菓子': [
    p(
      'M5 20.19H19V11.69C20.5 10.19 20.5 7.19 18 5.69C14 3.19 10 3.19 6 5.69C3.5 7.19 3.5 10.19 5 11.69Z',
    ),
    p('M8 17.19H16V10.69C18 9.19 16 7.19 12 7.19S6 9.19 8 10.69Z'),
  ],
  /** A bottle and a glass, of no drink in particular. */
  酒: [
    p('M6.25 3.5h3'),
    p(
      'M6.75 3.5v3c0 .9-.4 1.7-1 2.3-.9.9-1.5 2.1-1.5 3.5v7.2c0 .6.4 1 1 1h5c.6 0 1-.4 1-1v-7.2c0-1.4-.6-2.6-1.5-3.5-.6-.6-1-1.4-1-2.3v-3',
    ),
    p('M14.75 13h5l-.7 6.7c-.1.5-.5.8-1 .8h-1.6c-.5 0-.9-.3-1-.8z'),
  ],
  /** A cup on its saucer, with steam. */
  飲み物: [
    p('M5.5 9.5h11v4a4.5 4.5 0 0 1-4.5 4.5h-2A4.5 4.5 0 0 1 5.5 13.5z'),
    p('M16.5 10.5h1.2a2.3 2.3 0 0 1 0 4.6H16.5'),
    p('M4 20h15'),
    p('M9 6.5c-.8-.9.8-1.6 0-2.5'),
    p('M13 6.5c-.8-.9.8-1.6 0-2.5'),
  ],
}

/**
 * The mark of an item without a kind yet: a dish under its lid, as what is under it is not known
 * yet. The symbol 皿と箸 was not used: drawn small in a frame, its ring and sticks read as a
 * no-entry sign (the mark of 好みに入れない).
 */
export const noGroupMark: GroupMark = [
  p('M3.5 15h17'),
  p('M5 15a7 7 0 0 1 14 0'),
  p('M12 8V6'),
  p('M10.5 6h3'),
  p('M5.5 18h13'),
]

/**
 * The custom symbol each mark ships as on iOS (custom symbols start with customSymbolPrefix in
 * icons.ts), by the top kind's name, and `none` for noGroupMark. Symbol names are ASCII, so they
 * name what each mark shows. apps/ios/Scripts/gen-ios.ts writes one symbol for every name here.
 */
export const groupMarkSymbols: Readonly<Record<string, string>> = {
  麺: 'honome.group.noodles',
  ご飯: 'honome.group.rice',
  肉: 'honome.group.meat',
  魚: 'honome.group.fish',
  卵: 'honome.group.egg',
  汁: 'honome.group.soup',
  粉もの: 'honome.group.konamono',
  洋食: 'honome.group.western',
  中華: 'honome.group.chinese',
  'パン・菓子': 'honome.group.bakery',
  酒: 'honome.group.alcohol',
  飲み物: 'honome.group.drinks',
}

/** The custom symbol of noGroupMark: a dish under its lid. */
export const noGroupMarkSymbol = 'honome.group.none'

/**
 * The mark of a top kind.
 * @param group - The top kind's name (Kind.group), if the item has a kind.
 * @returns Its mark, or the dish under its lid when there is no kind yet (or no mark for it).
 */
export function groupMarkOf(group: string | undefined): GroupMark {
  return (group === undefined ? undefined : groupMarks[group]) ?? noGroupMark
}
