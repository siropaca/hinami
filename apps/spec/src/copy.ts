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
  /**
   * The titles of the tabs' first pages: large titles under the logo on 好み, 友だち and 検索.
   * 日々 shows none (its page opens on the days), but its title is still read out, so VoiceOver
   * users hear which page they are on.
   */
  titles: {
    days: '日々',
    taste: '好み',
    friends: '友だち',
    search: '検索',
  },
  /** The logo at the top left of each tab's first page, as read out (its reading, AGENTS.md). */
  logo: 'ひなみ',
  /** The app's name under its icon on the home screen. For the maker to decide. */
  appName: 'HINAMI',
  /** いまの食事の帯 (recording.md "いまの食事の帯 (中身と ＋)"). */
  strip: {
    /**
     * Before the first record: points to the gold ＋. Shown only: VoiceOver reads the ＋'s hint
     * instead, so "プラス" and "記録する" are not heard as two things.
     */
    empty: '＋から、食べたもの、飲んだものを記録できます。',
    /** The gold ＋, as read out. */
    add: '記録する',
    /** The gold ＋'s hint, read out after its label. */
    addHint: '食べたもの、飲んだものを記録できます。',
  },
} as const

/** The four tabs, in the order of the tab bar. */
export type TabKey = keyof typeof copy.tabs
