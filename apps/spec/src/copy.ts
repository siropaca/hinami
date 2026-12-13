/**
 * 言葉の元: every word the app shows or reads out, in one place. The rules for the words are in
 * AGENTS.md ("アプリの中の言葉") and their setting in docs/design/direction.md ("組版"). The mock's
 * own tools (the desk view's switches, the gallery) are not the app and keep their words apart
 * (frame/labels.ts).
 */
export const copy = {
  /** The tabs. The bar shows their symbols only; these names are read out (navigation.md). */
  tabs: {
    days: '日々',
    taste: '好み',
    friends: '友だち',
    search: '検索',
  },
  /** The large titles under the logo on the first page of 好み, 友だち and 検索. */
  titles: {
    taste: '好み',
    friends: '友だち',
    search: '検索',
  },
  /** The logo at the top left of each tab's first page, as read out. */
  logo: 'HINAMI',
  /** いまの食事の帯 (recording.md "いまの食事の帯 (中身と ＋)"). */
  strip: {
    /** Before the first record: points to the gold ＋. */
    empty: '＋ から、食べたもの、飲んだものを記録できます。',
    /** The gold ＋, as read out. */
    add: '記録する',
  },
} as const

/** The four tabs, in the order of the tab bar. */
export type TabKey = keyof typeof copy.tabs
