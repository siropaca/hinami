/**
 * The reaction stamps a friend's meal can receive (docs/ux/connect.md "反応": one of them).
 * Ordinary emoji, as in other social apps, so they are read at a glance (作り手の判断): four are
 * offered first in a row, and every basic emoji opens in a sheet under ほかのスタンプ.
 *
 * The app takes the emoji and their Japanese names from an emoji library (the candidate is
 * emojibase, with its ja data). The mock carries a part of each group in the same shape.
 *
 * - Never the owner's feeling words: 大好き / 好き are the owner's own answers and are never shown
 *   to friends, so ❤️ is read as ハート, not 好き.
 * - The four offered first read the same for a coffee, a bowl of ramen or a glass of wine.
 * - The word of each is for VoiceOver, the lists and the search; on screen the emoji speaks.
 */

/** A reaction stamp: the emoji itself. */
export type ReactionStamp = string

/** One reaction stamp: its emoji and the word VoiceOver reads (and the search matches). */
export interface ReactionDef {
  readonly key: ReactionStamp
  readonly label: string
}

/** A group of the sheet, in the order of the OS emoji keyboard. */
export interface ReactionGroup {
  readonly key: string
  readonly title: string
  /** The emoji standing for the group on its tab. */
  readonly icon: ReactionStamp
  readonly stamps: readonly ReactionDef[]
}

/**
 * Builds definitions from pairs.
 * @param pairs - Emoji and name, in order.
 * @returns The definitions.
 */
function defs(
  pairs: readonly (readonly [string, string])[],
): readonly ReactionDef[] {
  return pairs.map(([key, label]) => ({ key, label }))
}

/**
 * The four offered first, in a row under the meal, always the same (作り手の判断). Named for what
 * the sender means; the same emoji in the sheet reads the same. 👏 in place of 🤤: 🤤 says what 😋
 * says, and reads as desire for a person in English; 👏 praises a home-cooked meal or a first dish,
 * and 拍手 already says what is sent.
 */
export const quickReactions: readonly ReactionDef[] = defs([
  ['😋', 'おいしそう'],
  ['😍', 'すてき'],
  ['👏', '拍手'],
  ['👍', 'いいね'],
])

/** Every group of the sheet (a part of each in the mock). */
export const reactionGroups: readonly ReactionGroup[] = [
  {
    key: 'smileys',
    title: 'スマイリーと人',
    icon: '😀',
    stamps: defs([
      ['😀', 'にっこり'],
      ['😃', '笑顔'],
      ['😄', '目も笑う'],
      ['😁', '歯を見せて笑う'],
      ['😆', '大笑い'],
      ['😅', '冷や汗'],
      ['🤣', '笑い転げる'],
      ['😂', '笑う'],
      ['🙂', 'ほほえみ'],
      ['😉', 'ウインク'],
      ['😊', 'にこにこ'],
      ['😇', '天使'],
      ['🥰', 'しあわせ'],
      ['😍', 'すてき'],
      ['🤩', '目がきらきら'],
      ['😘', '投げキス'],
      ['😋', 'おいしそう'],
      ['😛', '舌を出す'],
      ['🤤', 'よだれ'],
      ['🤗', 'ハグ'],
      ['🤭', '口に手を当てる'],
      ['🤔', '考える'],
      ['😮', 'びっくり'],
      ['😲', '驚く'],
      ['🥹', 'うるうる'],
      ['😢', '泣く'],
      ['😭', '大泣き'],
      ['😌', 'ほっとする'],
      ['😴', '眠い'],
      ['🥱', 'あくび'],
      ['😎', 'サングラス'],
      ['🥳', 'パーティー'],
      ['😳', '赤くなる'],
      ['🫠', 'とける'],
      ['👀', '気になる'],
      ['👍', 'いいね'],
      ['👏', '拍手'],
      ['🙌', 'ばんざい'],
      ['🙏', 'ありがとう'],
      ['👌', 'オーケー'],
      ['✌️', 'ピース'],
      ['👋', '手を振る'],
      ['🤝', '握手'],
      ['💪', '力こぶ'],
      ['🫶', 'ハートの手'],
      ['🙋', '手を挙げる'],
      ['🙇', 'おじぎ'],
    ]),
  },
  {
    key: 'nature',
    title: '動物と自然',
    icon: '🐶',
    stamps: defs([
      ['🐶', '犬'],
      ['🐱', '猫'],
      ['🐻', 'くま'],
      ['🐼', 'パンダ'],
      ['🐰', 'うさぎ'],
      ['🐷', 'ぶた'],
      ['🐮', '牛'],
      ['🐔', 'にわとり'],
      ['🐟', '魚'],
      ['🐙', 'たこ'],
      ['🦀', 'かに'],
      ['🦐', 'えび'],
      ['🌸', '桜'],
      ['🌻', 'ひまわり'],
      ['🍁', 'もみじ'],
      ['🌿', 'ハーブ'],
      ['🌈', '虹'],
      ['☀️', '晴れ'],
      ['☔', '雨'],
      ['❄️', '雪'],
    ]),
  },
  {
    key: 'food',
    title: '食べ物と飲み物',
    icon: '🍙',
    stamps: defs([
      ['🍎', 'りんご'],
      ['🍊', 'みかん'],
      ['🍓', 'いちご'],
      ['🍑', 'もも'],
      ['🍇', 'ぶどう'],
      ['🍉', 'すいか'],
      ['🥑', 'アボカド'],
      ['🍅', 'トマト'],
      ['🍄', 'きのこ'],
      ['🍞', 'パン'],
      ['🥐', 'クロワッサン'],
      ['🧀', 'チーズ'],
      ['🍳', '目玉焼き'],
      ['🍔', 'ハンバーガー'],
      ['🍕', 'ピザ'],
      ['🍝', 'パスタ'],
      ['🍜', 'ラーメン'],
      ['🍛', 'カレー'],
      ['🍣', 'すし'],
      ['🍱', '弁当'],
      ['🍙', 'おにぎり'],
      ['🍚', 'ごはん'],
      ['🍢', 'おでん'],
      ['🥟', 'ギョーザ'],
      ['🍰', 'ケーキ'],
      ['🎂', 'バースデーケーキ'],
      ['🍩', 'ドーナツ'],
      ['🍦', 'ソフトクリーム'],
      ['🍮', 'プリン'],
      ['🍡', 'だんご'],
      ['☕', 'コーヒー'],
      ['🍵', 'お茶'],
      ['🧋', 'タピオカ'],
      ['🥤', 'ドリンク'],
      ['🍺', 'ビール'],
      ['🍷', 'ワイン'],
      ['🍶', '日本酒'],
      ['🥃', 'ウイスキー'],
      ['🍽️', 'いただきます'],
    ]),
  },
  {
    key: 'activities',
    title: 'アクティビティ',
    icon: '⚽',
    stamps: defs([
      ['🎉', 'お祝い'],
      ['🎊', 'くす玉'],
      ['✨', 'きらきら'],
      ['🎁', 'プレゼント'],
      ['🎈', '風船'],
      ['🏆', 'トロフィー'],
      ['🥇', '金メダル'],
      ['⚽', 'サッカー'],
      ['⚾', '野球'],
      ['🎾', 'テニス'],
      ['🎮', 'ゲーム'],
      ['🎨', '絵の具'],
    ]),
  },
  {
    key: 'travel',
    title: '旅行と場所',
    icon: '🚗',
    stamps: defs([
      ['🏠', '家'],
      ['🏪', 'コンビニ'],
      ['🏯', '城'],
      ['⛩️', '鳥居'],
      ['🗻', '富士山'],
      ['🏖️', 'ビーチ'],
      ['⛺', 'キャンプ'],
      ['♨️', '温泉'],
      ['🌅', '日の出'],
      ['🌃', '夜景'],
      ['🚃', '電車'],
      ['🚗', '車'],
      ['🚲', '自転車'],
      ['✈️', '飛行機'],
      ['🔥', '炎'],
      ['⭐', '星'],
    ]),
  },
  {
    key: 'objects',
    title: 'もの',
    icon: '💡',
    stamps: defs([
      ['💡', 'ひらめき'],
      ['📷', 'カメラ'],
      ['📸', 'フラッシュ'],
      ['🔔', 'ベル'],
      ['📝', 'メモ'],
      ['📚', '本'],
      ['🕯️', 'ろうそく'],
      ['🧂', '塩'],
      ['🥢', '箸'],
      ['🍴', 'フォークとナイフ'],
    ]),
  },
  {
    key: 'symbols',
    title: '記号',
    icon: '❤️',
    stamps: defs([
      ['❤️', 'ハート'],
      ['🧡', 'オレンジのハート'],
      ['💛', '黄色のハート'],
      ['💚', '緑のハート'],
      ['💙', '青いハート'],
      ['💜', '紫のハート'],
      ['🤍', '白いハート'],
      ['💕', 'ふたつのハート'],
      ['💯', '満点'],
      ['‼️', 'びっくりマーク'],
      ['❓', 'はてな'],
      ['⭕', 'まる'],
      ['✅', 'チェック'],
      ['🆗', 'OK'],
    ]),
  },
  {
    key: 'flags',
    title: '旗',
    icon: '🏁',
    stamps: defs([
      ['🇯🇵', '日本'],
      ['🇰🇷', '韓国'],
      ['🇨🇳', '中国'],
      ['🇹🇼', '台湾'],
      ['🇹🇭', 'タイ'],
      ['🇻🇳', 'ベトナム'],
      ['🇮🇳', 'インド'],
      ['🇮🇹', 'イタリア'],
      ['🇫🇷', 'フランス'],
      ['🇪🇸', 'スペイン'],
      ['🇩🇪', 'ドイツ'],
      ['🇬🇧', 'イギリス'],
      ['🇺🇸', 'アメリカ'],
      ['🇲🇽', 'メキシコ'],
      ['🏁', 'チェッカーフラッグ'],
    ]),
  },
]

const byKey = new Map(
  [...quickReactions, ...reactionGroups.flatMap((g) => g.stamps)].map((d) => [
    d.key,
    d,
  ]),
)

/**
 * Finds a reaction stamp.
 * @param key - The emoji.
 * @returns Its definition (an unknown emoji reads as itself).
 */
export function reactionOf(key: ReactionStamp): ReactionDef {
  return byKey.get(key) ?? { key, label: key }
}

/**
 * Folds katakana into hiragana, so らーめん finds ラーメン.
 * @param s - Text.
 * @returns The text with katakana as hiragana.
 */
function foldKana(s: string): string {
  return s.replace(/[ァ-ヶ]/g, (c) =>
    String.fromCharCode(c.charCodeAt(0) - 0x60),
  )
}

/**
 * Searches the stamps by their names.
 * @param query - What was typed (katakana and hiragana match each other).
 * @returns Matching stamps in the sheet's order, each once.
 */
export function searchReactions(query: string): readonly ReactionDef[] {
  const q = foldKana(query.trim().toLowerCase())
  if (!q) return []
  const seen = new Set<string>()
  const found: ReactionDef[] = []
  for (const g of reactionGroups) {
    for (const d of g.stamps) {
      if (seen.has(d.key) || !foldKana(d.label.toLowerCase()).includes(q))
        continue
      seen.add(d.key)
      found.push(d)
    }
  }
  return found
}
