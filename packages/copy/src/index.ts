/**
 * 言葉の元: every word the app shows or reads out, in one place. The spec mock (apps/spec) reads
 * it as it is, and the iOS app reads it through the String Catalogs that apps/ios/Scripts/gen-ios.ts
 * writes from `copyTable`, so both say the same words. The rules for the words are in AGENTS.md
 * ("アプリの中の言葉") and their setting in docs/design/direction.md ("組版"). The mock's own tools
 * (the desk view's switches, the gallery) are not the app and keep their words apart
 * (apps/spec/src/frame/labels.ts), and so do the development build's own screens
 * (`developmentCopy`).
 */
export const copy = {
  /**
   * The tabs. The bar shows their symbols only; these names are read out, and shown under the
   * symbols at the accessibility text sizes (navigation.md).
   */
  tabs: {
    days: '日々',
    library: 'ライブラリ',
    friends: '友だち',
    search: '検索',
  },
  /**
   * The titles of the tabs' first pages: large titles under the logo on ライブラリ, 友だち and
   * 検索. 日々 shows none (its page opens on the days), but its title is still read out, so
   * VoiceOver users hear which page they are on.
   */
  titles: {
    days: '日々',
    library: 'ライブラリ',
    friends: '友だち',
    search: '検索',
  },
  /** The logo at the top left of each tab's first page, as read out (its reading, AGENTS.md). */
  logo: 'ほのめ',
  /** The app's name under its icon on the home screen (docs/design/logo/README.md). */
  appName: 'HONOME',
  /**
   * How the app's name under its icon is read out (iOS CFBundleSpokenName): its reading, as the
   * letters alone do not say how to read them (AGENTS.md "アプリの中の言葉").
   */
  appNameSpoken: 'ほのめ',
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

/**
 * The words of the development build alone (行き先が開発, docs/stages/0/tech.md "プロジェクトの形"),
 * which sits on the same phone beside the app of every day: its name under the icon, how that is
 * read out, and the words of its own screens. Kept apart from `copy` so that the app of every day
 * carries none of them: the iOS app writes them into a String Catalog of their own
 * (Development.xcstrings), which the production destination leaves out of its build.
 */
export const developmentCopy = {
  /** The name under the development build's icon: the app's name with a mark. */
  appName: 'HONOME 開発',
  /** How the development build's name under its icon is read out. */
  appNameSpoken: 'ほのめ 開発',
  /** The quick action on the development build's icon that opens its screen. */
  open: '開発用の画面',
  /** The title of the development build's screen. */
  title: '開発用の画面',
  /** The section about the build that is running. */
  build: 'この版',
  /** The build number (CFBundleVersion). */
  buildNumber: '版の番号',
  /** The commit the build was made from. */
  commit: 'コミット',
  /** The builds installed on this phone, newest first. */
  history: '版の履歴',
  /** When the app, or a build of it, was first opened. */
  firstOpened: '初めて開いた日時',
  /** The reports MetricKit delivered (crashes, hangs). */
  reports: '落ちたときの記録',
  /** No report has come yet. */
  noReports: '落ちたときの記録はまだありません。',
  /** A file of the screen could not be read; the reason follows it. */
  unreadable: '読み込めませんでした。',
  /** Ends the app on purpose, to see that the report comes. */
  crash: 'わざと落とす',
  /** Asks before ending the app. */
  crashQuestion: 'アプリをわざと落としますか？',
  /** Ends the app. */
  crashConfirm: '落とす',
} as const

/** The four tabs, in the order of the tab bar. */
export type TabKey = keyof typeof copy.tabs

/** The paths to the words of a nested table of words, joined with dots. */
type CopyPaths<T, Prefix extends string = ''> = {
  readonly [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : CopyPaths<T[K], `${Prefix}${K}.`>
}[keyof T & string]

/** The fixed id of a word: its path in `copy`, joined with dots (`tabs.days`, `strip.add`). */
export type CopyId = CopyPaths<typeof copy>

/** The fixed id of a word of the development build: its path in `developmentCopy`. */
export type DevelopmentCopyId = CopyPaths<typeof developmentCopy>

/** A nested table of words, as `copy` is. */
interface WordTree {
  readonly [key: string]: string | WordTree
}

/**
 * Flattens a nested table of words into ids and words.
 * @param tree - The table.
 * @param prefix - The path of the table, with its trailing dot.
 * @returns Each word under its id, in the order of the table.
 */
function flatten(tree: WordTree, prefix: string): Array<[string, string]> {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [[`${prefix}${key}`, value] as [string, string]]
      : flatten(value, `${prefix}${key}.`),
  )
}

/**
 * Every word under its fixed id, flat (`tabs.days` → 日々): the form other platforms read, as
 * the String Catalogs of the iOS app.
 */
export const copyTable = Object.fromEntries(flatten(copy, '')) as Readonly<
  Record<CopyId, string>
>

/** The words of the development build under their fixed ids, flat, as `copyTable`. */
export const developmentCopyTable = Object.fromEntries(
  flatten(developmentCopy, ''),
) as Readonly<Record<DevelopmentCopyId, string>>
