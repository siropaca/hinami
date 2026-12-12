# 事例: Expo / React Native と Swift のネイティブの、iOS での質の上限 (2026-12-06)

エージェントが Web で調べた報告。抽象的な比べ方ではなく、実在のアプリとチームの事例を集めた。両方向の証拠を同じ重みで拾うようにした。数字は出典のものを写しただけで、こちらで測ってはいない。出典の性格に注意する: Apple の developer news は Apple の宣伝を兼ね、Expo のブログと顧客事例は Expo の宣伝を兼ねる。Shopify や Discord の記事は当事者の一次情報。求人は日付が不明なものが多い。

略語: RN = React Native、ADA = Apple Design Awards。

## 1. デザインで評価の高いアプリは何で作られているか (ADA 2024–2026、食・写真の記録アプリ)

### Takeaway

ADA 2024–2026 の受賞・最終候補で、RN / Expo で作られたと確かめられたアプリは 1 つも見つからなかった。技術を確かめられた受賞作 (2024–2026 の Tide Guide と Crouton、それより前の (Not Boring) Habits (2022)、Flighty (2023)) はすべて Swift のネイティブ。RN / Expo の側にも、デザインで評価の高い消費者向けアプリ (Partiful、Bluesky、Rainbow、Callie、Rosebud) はあるが、評価の場は Google Play の賞や Expo 自身の賞で、Apple の賞ではない。食の記録で名の通った Beli は、RN でもネイティブでもなく、Angular と Ionic (Web 技術のハイブリッド) とみられる。

### Cited Findings

**ADA の受賞作 (Apple は技術を公表しない。個別に確かめた)**

- 2026 の受賞 12 作 (発表 2026-06-02)。Interaction の Moonlitt と、Visuals and Graphics の Tide Guide は、Apple の発表で Liquid Glass が挙げられた — [Apple Newsroom (2026-06-02)](https://www.apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/)
- Tide Guide は SwiftUI で作られ、独学の 1 人の開発者が作った。2023 の ADA 最終候補 — [Apple Developer News (2024-05-09)](https://developer.apple.com/news/?id=4r9b23wx)。2026 に受賞 — [Apple Newsroom (2026-06-02)](https://www.apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/)
- 2025 の受賞は CapWords、Play、Taobao、Speechify、Watch Duty、Feather など 12 作。最終候補 36 作のなかに、レシピ管理の Mela、iA Writer、Ground News、Opal などがある — [Apple Newsroom (2025-06)](https://www.apple.com/newsroom/2025/06/apple-unveils-winners-and-finalists-of-the-2025-apple-design-awards/)
- Speechify (2025 Inclusivity 受賞) の求人は、技術に Swift、Kotlin、React、TypeScript (フロント) を挙げ、RN は挙げない — [Speechify の求人 (Greenhouse、日付不明)](https://job-boards.greenhouse.io/speechify)。確信度: 中
- Ground News (2025 Social Impact 最終候補) の iOS の求人は Swift — [Built In の求人 (日付不明)](https://builtintoronto.com/job/senior-ios-engineer/8669993)。確信度: 中
- Crouton (2024 Interaction 受賞) はニュージーランドの個人開発者が夜に作ったレシピアプリで、Swift で作られた。SwiftUI かどうかは出典に書かれていない — [Apple Developer News (日付未確認)](https://developer.apple.com/news/?id=9x75y43e)、[Apple Newsroom (2024-06)](https://www.apple.com/newsroom/2024/06/apple-announces-winners-of-the-2024-apple-design-awards)
- (Not Boring) Habits (2022 ADA 受賞) は、3D を Blender で作り、SceneKit で組み、UIKit と SwiftUI のビューでつなぐ。「custom haptics」で爆発のような手応えを出す — [Apple Behind the Design (日付記載なし)](https://developer.apple.com/news/?id=9ab1g4r3)
- Expo には独自の賞 (Expo App Awards) がある。2026 の App of the Year は Chime (月間 1,000 万人超の銀行アプリ)、Most Creative は Skia の 1 枚のキャンバスで線を描くゲーム Doodle Brawl。Liquid Glass への言及はない — [Expo Blog (2026-11-24)](https://expo.dev/blog/expo-app-awards-2026-winners)
- ADA の最終候補になった RN / Expo のアプリを探したが、見つからなかった (検索で該当なし) — [Expo App Awards の検索結果 (2026-12-06 時点)](https://expo.dev/awards)

**アプリごとの技術 (確信度つき)**

| アプリ                    | 技術                                                                                                                                                                                                                        | 確信度                                                                | 出典                                                                                                                                                                                                                                                            |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bluesky                   | RN (TypeScript)。リポジトリに `eas.json` など Expo の設定がある                                                                                                                                                             | 高                                                                    | [GitHub README (2026-12-06 閲覧)](https://github.com/bluesky-social/social-app)                                                                                                                                                                                 |
| Partiful                  | RN + Expo (Expo Router、Reanimated、Gesture Handler)。Live Activities は Swift / SwiftUI / WidgetKit で別に書いた。App Clip もあるが、何で書いたかは出典に書かれていない (レビューで確かめた)。2024 の Google Play Best App | 高                                                                    | [Software Mansion の事例 (日付なし)](https://swmansion.com/case-studies/partiful)、[Expo の顧客事例 (日付なし)](https://expo.dev/customers/partiful)                                                                                                            |
| Rainbow (暗号資産の財布)  | RN (オープンソース)。Reanimated と Skia                                                                                                                                                                                     | 高                                                                    | [GitHub (2026-12-06 閲覧)](https://github.com/rainbow-me/rainbow)                                                                                                                                                                                               |
| Phantom                   | RN + Expo                                                                                                                                                                                                                   | 高                                                                    | [Expo の顧客事例 (日付なし)](https://expo.dev/customers/phantom)                                                                                                                                                                                                |
| Callie (心の健康)         | Expo + Reanimated + Skia。モバイルは 1 人。Expo App Awards 2025 の Most Creative                                                                                                                                            | 高 (Expo の発表)                                                      | [Expo の顧客事例 (日付なし)](https://expo.dev/customers/callie)                                                                                                                                                                                                 |
| Rosebud (AI の日記)       | Expo。React の PWA から 3 人で移った                                                                                                                                                                                        | 高 (Expo の発表)                                                      | [Expo Blog (2024-08-26、2025-08-06 更新)](https://expo.dev/blog/how-rosebud-decided-to-go-native-with-expo)                                                                                                                                                     |
| Kraken                    | RN。New Architecture を段階的に入れて性能の問題を直した                                                                                                                                                                     | 高                                                                    | [Kraken Blog (2024-10 ごろ)](https://blog.kraken.com/product/engineering/how-kraken-fixed-performance-issues-via-incremental-adoption-of-the-react-native-new-architecture)                                                                                     |
| Coinbase                  | RN (2021-01 から)。いまは RN から Swift / Kotlin への作り直しを求人で明示                                                                                                                                                   | 高 (RN)。中 (作り直しの範囲と時期)                                    | [Coinbase Blog (2021)](https://www.coinbase.com/blog/announcing-coinbases-successful-transition-to-react-native)、[Coinbase の求人 (日付不明)](https://www.coinbase.com/careers/positions/8417630)                                                              |
| Discord                   | RN (Android は 2022 から)。2026-11 に、Rust の共通部分とネイティブのビューへの作り直しを発表                                                                                                                                | 高 (RN)。作り直しは中 (CTO の X の投稿と報道だけ。社内の版で、未公開) | [Discord Blog (2025-03-05)](https://discord.com/blog/supercharging-discord-mobile-our-journey-to-a-faster-app)、[InfoQ (2026-11-19)](https://infoq.com/news/2026/11/discord-rust-rewrite-gpui-zed)                                                              |
| Shop (Shopify)            | RN (2020 から) → 2026-09 に完全にネイティブ (SwiftUI)                                                                                                                                                                       | 高                                                                    | [Shopify Engineering (2026-09-10)](https://shopify.engineering/shop-app-migration)                                                                                                                                                                              |
| Snackpass (食の注文)      | RN (求人。すでに締め切り、日付不明)                                                                                                                                                                                         | 中                                                                    | [Dynamite Jobs (日付不明)](https://dynamitejobs.com/company/snackpass/remote-job/senior-react-native-engineer)                                                                                                                                                  |
| **Beli (食の順位づけ)**   | Angular + Ionic (Web 技術のハイブリッド) とみられる。求人の技術欄が「Python, Django, PostgreSQL, Angular, Ionic, TypeScript, JavaScript, iOS, Android, Figma」                                                              | 中                                                                    | [Paraform の求人 (日付なし)](https://www.paraform.com/share/beli/cmponvwmk000p0djsnhvbwidb)。別の求人は「Django, Postgres, Angular」で iOS と Android の機能を作るとする ([Built In、4 か月前に再掲](https://builtin.com/job/senior-software-engineer/9396141)) |
| Flighty (ADA 2023 の受賞) | Swift (SwiftUI 90%、UIKit 10%)、The Composable Architecture                                                                                                                                                                 | 高                                                                    | [Flighty の求人 (日付なし)](https://flighty.com/careers/engineer)                                                                                                                                                                                               |
| Tide Guide                | SwiftUI                                                                                                                                                                                                                     | 高                                                                    | 上記                                                                                                                                                                                                                                                            |
| (Not Boring) Habits       | SceneKit + UIKit + SwiftUI                                                                                                                                                                                                  | 高                                                                    | 上記                                                                                                                                                                                                                                                            |
| BeReal                    | Swift、Combine、SwiftUI、SPM、Swift Concurrency                                                                                                                                                                             | 中〜高 (求人)                                                         | [Lever の求人 (日付不明)](https://jobs.lever.co/voodoo/f4c3320f-54db-4981-a565-624550bfb4fa)                                                                                                                                                                    |
| Notion                    | SwiftUI (Web を元にした作りから数年かけて移行)                                                                                                                                                                              | 高                                                                    | [Apple Developer News (2026-10-28)](https://developer.apple.com/news/?id=tejokjnx)                                                                                                                                                                              |
| Raindrop.io               | RN → Swift / SwiftUI (2023)                                                                                                                                                                                                 | 高                                                                    | [Raindrop.io Blog (2023-03-28)](https://blog.raindrop.io/ios-ipados-app-5-0-8d5dc9c14751)                                                                                                                                                                       |
| Retro (写真の日記)        | 未確認。CTO の Ryan Olson は Instagram の iOS の tech lead で、Instagram Stories を作った                                                                                                                                   | 低                                                                    | [TechCrunch (2023-07-07)](https://techcrunch.com/2023/07/07/retro-is-a-deeply-personal-photo-journaling-app-for-close-friends/)                                                                                                                                 |

### Inferences

- 「デザインの質で Apple に認められた iPhone のアプリ」は、確かめられた範囲ではネイティブに偏っている。RN では作れない、という証拠ではない。ADA を狙う作り手の多くが Apple の技術 (SwiftUI、SceneKit、Liquid Glass、Live Activities) を使い込む作り手で、そこに選択の偏りがある
- RN / Expo の評価の高いアプリにも、Partiful の Live Activities のように、見せどころを Swift / SwiftUI で書いた例がある。RN のアプリでも、iOS の深いところは Swift で書くのが普通になっている
- Beli のように、Web 技術のハイブリッドでも食の記録で大きく成功している。食の記録で人を集めるのは、描画の技術より、順位づけなどの体験の設計である、という一例になる (技術の質の上限の証拠ではない)

### Gaps

- Locket、Lapse、Things、Daylio、Amie、Zeller、Sorare、Letterboxd の技術は、一次情報も強い二次情報も見つからなかった。Day One は Wikipedia が Objective-C とするが、古い情報の可能性がある ([Wikipedia](https://en.wikipedia.org/wiki/Day_One_(app)))。Watch Duty (2025 Social Impact 受賞) も見つからなかった
- ADA の最終候補 36 作 × 3 年の全部の技術は確かめていない。アプリの中身 (バイナリ) を調べた記事も見つからなかった
- App Store の「App of the Day」に選ばれた RN / Expo のアプリの記録は見つからなかった
- Retro と Locket の技術は確かめられなかった

## 2. RN からネイティブへ (または逆に) 移ったチームと、その理由 (2023–2026)

### Takeaway

2025–2026 に、RN の代表的な大手が相次いでネイティブへ戻った。Shopify (2026-09)、Coinbase (求人で明示)、Discord (2026-11、Rust の共通部分 + ネイティブのビュー)。最大の理由は性能ではなく、AI のエージェントで「2 つのネイティブのコードを持つ費用」が下がったこと (Shopify、Coinbase)。起動の速さと滑らかさを理由にした移行 (Notion、Discord、Swiggy、Raindrop.io) もある。逆向き (ネイティブから Expo へ) の例は、少人数で速く出すことを理由にしたもの (Zenjob、Rosebud)。

### Cited Findings

**ネイティブへ移った例**

- **Shopify**: 2020 の RN への賭けを「extremely successful」としながら、Swift と Kotlin に移ると発表。理由は「LLMs changed one of the core assumptions behind our 2020 decision」。エージェントが実装・移植・テスト・レビューの多くを担えるので、2 つのコードを持つ費用が決め手でなくなった。ネイティブは「closer to platform capabilities and first-party tooling, with fewer framework and dependency layers」。性能については「React Native apps can be fast. Ours are.」とし、性能の救済ではないとする。Shop は試作から 12 週で App Store に出し、Shopify のアプリ (300 画面超、ウィジェット、Apple Watch、Siri ショートカット) も移行中 — [Shopify Engineering (2026-09-10)](https://shopify.engineering/back-to-native)
- Shopify は、RN Skia の支援を 2026 年末で終え、作者が名前を変えて fork する。FlashList は互換の問題の修正を続け、長期の引き受け手を話し合っている。Restyle はアーカイブ — [Shopify Engineering (2026-09-10)](https://shopify.engineering/back-to-native)。HINAMI はこの 3 つをどれも使っていない。Skia は作者が名前を変えて続ける (レビューで補った)
- Shop の移行のもう 1 つの理由は、控えていた New Architecture への移行の費用 (ネイティブのモジュール、描画、共有とプラットフォーム別の分け方を見直す必要があった) — [Shopify Engineering (2026-09-10)](https://shopify.engineering/shop-app-migration)
- 1 年半前の Shopify は、RN で「sub-500ms (P75) screen loads」「>99.9% crash-free sessions」を出し、「100% React Native should be an anti-goal」(ウィジェットのようにメモリの厳しいもの、ハードウェア、長い背景処理はネイティブ) と書いていた。弱みには、デバッグ、バージョンアップの重さ、外部ライブラリへの依存を挙げた — [Shopify Engineering (2025-01-13)](https://shopify.engineering/five-years-of-react-native-at-shopify)
- **Coinbase**: 求人で、小売のアプリを RN から Swift / Kotlin に「greenfield rewrite」し、AI のコード生成を使うとする。しばらく RN とネイティブが並び、エージェントで 2 つのリポジトリを同期する — [Coinbase の求人 (日付不明)](https://www.coinbase.com/careers/positions/8417630)。公式のブログの説明は見つからない
- **Discord**: CTO が X で、デスクトップ (Electron → Rust の GPUI) とモバイル (RN をやめ、ネイティブの iOS / Android のビュー + 共通の Rust の中身) の作り直し (Phoenix) を発表。モバイルの読み込みは 2 秒未満 (いまのアプリは約 5 秒) — [InfoQ (2026-11-19)](https://infoq.com/news/2026/11/discord-rust-rewrite-gpui-zed)、[CTO の投稿 (X)](https://x.com/svishnevskiy/status/2118081920194203799)。公開の時期は未定
- **Notion**: 元は Web 版を元に素早く作ったモバイルアプリ。数年かけて SwiftUI に移し、起動は「at least twice as fast」。「Performance is everything」— [Apple Developer News (2026-10-28)](https://developer.apple.com/news/?id=tejokjnx)
- **Swiggy** (インドの食の配達): Instamart と Dineout を「hybrid」(枠組みの名前は書かれていない) から Swift / SwiftUI に移した。理由は、読み込みの遅さ、大きな一覧での固まり、メモリ、アニメーションの不揃い、Core Animation や Apple Intelligence に届かないこと。数値は公開されていない — [Apple Developer News (2026-09-01)](https://developer.apple.com/news/?id=o5spbekm)
- **Raindrop.io**: RN から Swift / SwiftUI へ。理由は「poor performance and the inability to create native features like Widgets and Shortcuts integration」。結果は 120fps、アプリの大きさ半分、共有の拡張のクラッシュの解消 — [Raindrop.io Blog (2023-03-28)](https://blog.raindrop.io/ios-ipados-app-5-0-8d5dc9c14751)
- 参考 (ネイティブの中の移行): Tiimo は UIKit から SwiftUI へ。「You can just do way more with less code」— [Apple Developer (2025-06-09)](https://developer.apple.com/articles/tiimo)
- 歴史: Airbnb は 2018 年に RN をやめた ([Airbnb Engineering (2018-06-19)](https://medium.com/airbnb-engineering/sunsetting-react-native-1868ba28e30a)。本調査では開き直していない)

**RN / Expo へ移った例**

- **Zenjob**: 7〜8 年の Swift と Kotlin のアプリから Expo へ。理由は、機能を 2 度作る手間、プラットフォームごとの人の少なさ、リリースの遅さ。結果 (自己申告): 機能の lead time が週から日へ、OTA の更新でマージから 7 分で届く、採用が楽になった。見た目やネイティブらしさへの言及はない — [Expo Blog (2025-09-30)](https://expo.dev/blog/swift-to-react-native)
- **Rosebud**: React の PWA から Expo へ。Swift を学ばずに済み、Web と型やロジックを共有できることが理由。「complex or elaborate interactions」を作るより、プラットフォームの決まりの中で作ることを選んだ — [Expo Blog (2024-08-26、2025-08-06 更新)](https://expo.dev/blog/how-rosebud-decided-to-go-native-with-expo)
- **Set Dances** (個人): 10 年前の Objective-C のアプリを Expo で作り直し、主要な画面が 3〜4 時間でできた — [Expo Blog (2024-07-09)](https://expo.dev/blog/rebuilding-a-10-year-old-ios-app-with-expo)

### Inferences

- 2025–2026 の流れの変わり目は「AI のエージェントで、2 つの OS のネイティブを持つ費用が下がった」こと。RN の最大の利点 (1 つのコードで両 OS) の価値が、大手では下がっている。iPhone だけのアプリでは、この利点はもとから小さい
- ネイティブへ移った例の多くは、移ったあとに「速く、滑らかになった」と報告する。ただし Shopify 自身が言うように、RN のアプリが遅いと決まっているわけではない。差は、起動、メモリ、長い一覧、大量のアニメーションのような、上限の近くで出ている
- RN / Expo へ移った理由は、ほぼ「人と速さ」(少人数、Web の人材、OTA の更新)。デザインの質の上限を上げるために RN へ移った例は見つからなかった
- 採用の難しさを理由にネイティブへ戻った例は見つからなかった。理由は費用の構造の変化と性能

### Gaps

- Coinbase の作り直しの時期と理由を、公式に説明したものは見つからなかった
- Microsoft と Amazon の 2023–2026 の RN の動きは、今回は確かめていない
- Discord の新しいモバイルアプリは未公開で、iOS での実際の質は分からない

## 3. iOS 26 の Liquid Glass と、iOS 26 / 27 の新機能に RN / Expo がどれだけ速く追いついたか

### Takeaway

基本の部品 (ガラスの View、Liquid Glass のアイコン、ネイティブのタブ) は、iOS 26 の公開の 5 日前 (Expo SDK 54、2025-09-10) に出た。ただし、多くは beta や `unstable-` の扱いで、SwiftUI を React から使う Expo UI が安定版になったのは約 8 か月後 (SDK 56、2026-05-26)、ネイティブのタブの import から `unstable` が外れたのは約 13 か月後 (SDK 58、2026-10-15)。iOS 27 (2026-09-14) には約 1 か月後の SDK 58 で対応した。Expo 自身が「新しい Apple の API を出た週に使うことが前提なら Expo は wrong pick」と書いている。一方で、iOS 26 の Liquid Glass は、ネイティブの UIKit / SwiftUI の側にも不具合が多かった。

### Cited Findings

**時系列**

| 日付            | 出来事                                                                                                                                                                                                                                                         | 出典                                                                                                                                                     |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2025-09-10      | Expo SDK 54。`expo-glass-effect` (UIVisualEffectView を元にした `GlassView`)、Liquid Glass のアイコン (Icon Composer)、Expo UI (SwiftUI の部品を React から使う。beta)、ネイティブのタブ (beta、`unstable-` の import、「The API is still under development」) | [Expo Changelog (2025-09-10)](https://expo.dev/changelog/sdk-54)                                                                                         |
| 2025-09-11      | Callstack の `@callstack/liquid-glass`。ガラスのまとまりと融合 (`spacing`) と、押したときの反応 (`interactive`)。RN 0.80 以上、Expo Go 不可                                                                                                                    | [Callstack Blog (2025-09-11)](https://www.callstack.com/blog/how-to-use-liquid-glass-in-react-native)                                                    |
| 2025-09-12      | Expo UI で Liquid Glass (`glassEffect`、`GlassEffectContainer`、形の変わる遷移)。制約: SwiftUI の中では Yoga (flexbox) が使えない。`ZStack`、`LazyVStack`、`LazyHStack` は未対応。RN の部品を SwiftUI に入れると `UIViewRepresentable` で包まれる              | [Expo Blog (2025-09-12)](https://expo.dev/blog/liquid-glass-app-with-expo-ui-and-swiftui)                                                                |
| 2025-09-15      | iOS 26 の公開 (GitHub のモバイルアプリが同日に対応を告知)                                                                                                                                                                                                      | [GitHub Changelog (2025-09-15)](https://github.blog/changelog/2025-09-15-github-mobile-now-supports-ios-26-with-refined-visuals-and-smoother-navigation) |
| 2026-05-26      | Expo UI が安定版 (SDK 56)。何度かの破壊的変更のあと                                                                                                                                                                                                            | [Expo Blog (2026-05-26)](https://expo.dev/blog/expo-ui-stable-sdk-56)                                                                                    |
| 2026-09-14      | iOS 27 の公開                                                                                                                                                                                                                                                  | [MacRumors (2026-09-13)](https://macrumors.com/2026/09/13/ios-27-release-date-new-features/)                                                             |
| 2026-10-15      | Expo SDK 58「built for iOS 27」(scene のライフサイクル、大きさを変えられる iPhone のアプリ、iPhone Duo に発売日から対応)。Expo UI の `List` / `LazyVStack` が行を再利用、`NavigationStack` などのナビゲーションの部品が入る。App Intents は alpha              | [Expo Changelog (2026-10-15)](https://expo.dev/changelog/sdk-58)                                                                                         |
| 2026-10-15 以降 | NativeTabs の import が `expo-router/native-tabs` に (SDK 54〜57 は `expo-router/unstable-native-tabs`)                                                                                                                                                        | [Expo Router のドキュメント (2026-12-06 閲覧)](https://docs.expo.dev/router/advanced/native-tabs/)                                                       |

**ネイティブのタブ (NativeTabs) の、ドキュメントにある制約** — [Expo Router のドキュメント (2026-12-06 閲覧)](https://docs.expo.dev/router/advanced/native-tabs/)

- タブバーの高さを測れない。ネイティブのタブを入れ子にできない。実行中にタブを足し引きできない。すべてのタブの画面を最初に描く
- `FlatList` では、上に戻る・スクロールで縮む、が効かず、タブバーが透けて見えることがある
- iOS 26 では、タブバーの背景は JS の配色ではなく後ろの中身に従う。サイドバーと目立つタブには Xcode 27 が要る
- iOS 26 のダークモードで、ガラスのヘッダーのボタンがちらつくことがある (`ThemeProvider` で包めば直る)
- JS のタブより自由にカスタムできない

**RN のアプリで起きたこと**

- thoughtbot: JS のスタックからネイティブのスタックに替えたら、iOS 26 の Liquid Glass がいきなり当たり、アプリのデザインと合わなくなった。互換の設定 (`UIDesignRequiresCompatibility`) で戻すと、ロゴが切れた。ネイティブのナビゲーションバーは 44pt で、55pt のロゴが収まらない。JS のヘッダーなら はみ出しても許されていた — [thoughtbot (2026-07-13)](https://thoughtbot.com/blog/migrating-to-native-stack-navigation-with-a-surprise-from-ios-26)
- Liquid Glass への対応に時間がかかるアプリが多く、RN や Flutter のような共通の枠組みが摩擦を足している、という報道がある (二次情報、日付未確認) — [MacObserver](https://www.macobserver.com/?p=431960)
- RN はネイティブの部品を描くので、OS の Liquid Glass を自動で受け継ぐ、という見方もある (Flutter は自前で描くので受け継がない) — [DEV Community (日付未確認)](https://dev.to/subhanumajumder/is-ios-26s-liquid-glass-as-big-a-deal-for-flutter-as-were-making-it-out-to-be-55k2)
- Expo で SwiftUI の Twilight を RN に移す実験で、GPT-5.5 は Liquid Glass のネイティブのタブバーを使わず、偽物のタブバーを自作した — [Expo Blog (2026-08-05)](https://expo.dev/blog/fable-5-vs-gpt-5-6-sol-expo-apps)

**ネイティブの側も楽ではなかった**

- iOS 26 では UIKit / SwiftUI そのものに、検索バー、ツールバー、タブバーの不具合の報告が多い (例: `hidesBottomBarWhenPushed` でガラスが壊れる、ダークモードの遷移でツールバーのボタンが黒く光る、26.3/26.4 でツールバーのガラスの振る舞いが変わった) — [Apple Developer Forums 802302](https://developer.apple.com/forums/thread/802302)、[819974](https://developer.apple.com/forums/thread/819974)、[826356](https://developer.apple.com/forums/thread/826356)、[797701](https://developer.apple.com/forums/thread/797701)
- Apple は `UIDesignRequiresCompatibility` で Liquid Glass を外せる期間を設け、iOS 26 SDK で作ったアプリは iOS 27 上でもこの設定が効く — [Apple Developer Forums 832543](https://developer.apple.com/forums/thread/832543)

**Expo 自身の判断**

- 「iOS がプロダクトのすべてのとき、またはロードマップが新しい Apple の API を出た週に使うことに頼るとき、Expo は wrong pick」。Swift / SwiftUI は「iOS だけのプロダクト」や「Apple の API に出たその日から頼る機能」に向く — [Expo の記事 (2026-10-09)](https://expo.dev/articles/choosing-a-mobile-stack/which-mobile-stack-for-ai-coding-agents)
- 同じ記事の反対側の論点 (レビューで補った): React / TypeScript のチームで両方の OS が要るなら Expo を考える。ネイティブでうまく出せているチームは替えなくてよい。決める前に、同じ機能を両方で作ってみる。HINAMI は「iOS がプロダクトのすべて」かをまだ決めておらず、出た週の Apple の API が要る要件もない

**HINAMI の個別の機能に関わるもの**

- 端末の AI (Foundation Models): Callstack の `@react-native-ai/apple` が 2025-07-14 に preview。そのとき tool calling と LoRA は未対応で、iOS 26 の公開に合わせて安定版を目指すとした — [Callstack Blog (2025-07-14)](https://callstack.com/blog/on-device-apple-llm-support-comes-to-react-native)
- ロック画面のカメラ (LockedCameraCapture) の拡張の UI は SwiftUI のビューを受ける (UIKit は包めば使える)。Apple の技術者は「アプリと拡張の両方のターゲットにソースを入れれば、いまの UI を使い回せる」と答えた — [Apple Developer Forums 756842 (2024-06)](https://developer.apple.com/forums/thread/756842)。Expo 向けの既製の部品は見つからなかった

### Inferences

- 「見た目の基本 (ガラス、タブ、アイコン)」は iOS 26 の初日から RN / Expo でも出せた。差が出たのは、(a) 安定版になるまでの 8〜13 か月の、API の変更に付き合う手間、(b) ネイティブのタブの制約 (自由度、`FlatList` との相性)、(c) SwiftUI の中の一覧の再利用やナビゲーションが SDK 58 (約 13 か月後) まで揃わなかったこと
- iOS 27 への追従は約 1 か月。新しい OS の秋の公開から 1 か月、主要な新機能を待つことになる (初日に間に合うものもある)
- 写真のアルバムのように JS の部品で自前の見た目を組む画面は、OS の新しい見た目を自動では受け継がない。逆に、ネイティブの部品は、OS の変化 (44pt など) をそのまま受けるので、デザインが崩れることもある。これはネイティブの Swift のアプリでも同じ
- ロック画面のカメラは、RN を選んでも Swift / SwiftUI で別に書く。ネイティブなら、アプリの SwiftUI のビューを拡張でもそのまま使える。RN では、アプリの画面 (JS) を拡張で使い回せない (直接の出典はなく、Apple の回答と拡張の仕組みからの推論)。ただし、アプリのカメラを SwiftUI で書いて Expo に組み込めば、同じ SwiftUI のコードを拡張でも使える (レビューで補った)

### Gaps

- RN のアプリが iOS 26 で「ネイティブらしくない」と見えた期間を、数値やスクリーンショットで調べた記事は見つからなかった
- Bluesky、Partiful、Discord などが Liquid Glass にいつ対応したかの記録は見つからなかった
- WWDC25 (Liquid Glass の発表) の日付の一次情報は、今回は開いていない

## 4. 写真の多い一覧とアニメーションの性能 (New Architecture、Reanimated 4、FlashList v2、expo-image)

### Takeaway

RN と SwiftUI / UIKit を、写真の多い一覧で同じ条件で比べた、2025–2026 の厳密な比較は見つからなかった。いちばん強い証拠は、同じアプリを RN とネイティブで出した Shopify の Shop の数字 (iOS の起動 23% 速い、クラッシュするセッション 1/10。ただし起動の数字で、画面も一部減らしたので同じ条件の比較ではない) と、アニメーションの重さの計測 (Core Animation に任せる方式は、Reanimated の数百分の 1 の負荷)。Reanimated は New Architecture で性能が落ちる問題を公式に認め、2025–2026 にかけて直している途中。短い押した反応の動きはどの方式でも足りるが、たくさんの要素を同時に動かし続ける画面では差が出る。

### Cited Findings

- **同じアプリの RN とネイティブ (Shop)**: セッションの安定 99.5%+ → 99.95%+ (クラッシュするセッションが 1/10)。起動 (コールドスタートからホームまで) iOS 3200ms → 2466ms (23% 速い)、Android 4433ms → 2233ms (50% 速い)。移行で画面を一部減らしたので、同じ条件の比較ではない。写真の一覧の性能の根拠にはならない (レビューで補った)。iOS のアプリの大きさは 67MB → 68MB (ほぼ同じ)、Android は 293MB → 184MB。Android のフィードは「very little optimizations so far」で 120FPS。6 人の中心の技術者で移した — [Shopify Engineering (2026-09-10)](https://shopify.engineering/shop-app-migration)
- **アニメーションの重さ** (Expo SDK 55、RN 0.83、Reanimated 4.3.0、iPhone 15 Pro と Moto G8 Plus、release build): iOS で 500 個の View を動かし続けると、1 フレームの表示のコールバックの時間が Reanimated の shared value で 6.84ms、Reanimated の CSS で 4.16ms、RN Animated で 4.91ms。Core Animation に渡す方式 (react-native-ease) は約 0.01ms。Android では 500 個で予算 (16.67ms) に収まったのは ease だけ。著者の結論: 長く続く背景の動きで差が出る。短い 1 回の遷移はどの方式でも大抵足りる。指で動かすものとレイアウトの変わるものは Reanimated が要る — [Expo Blog、Janic Duplessis (2026-04-28)](https://expo.dev/blog/the-real-cost-of-react-native-animations-benchmarking-every-approach)。注意: 著者は ease の作者
- Reanimated の公式の性能のページは、New Architecture にするとアニメーションの性能が落ちることがあり、Expo SDK 53 以降 (New Architecture が既定) で起こりうる、Meta と直している、と書く — [Reanimated Docs (2026-12-06 閲覧)](https://docs.swmansion.com/react-native-reanimated/docs/guides/performance)
- Discord の Android は New Architecture で「animations and transitions felt like a 2006 PowerPoint slideshow」。原因は Reanimated と Fabric の Shadow Tree の組み合わせ (1 つの View を動かすのに約 100 のノードを複製)。直して、カクつくフレームが 26% 減った。直しは Reanimated 4.3.0 から既定 — [Margelo Blog (2026-04-21)](https://margelo.com/blog/margelo-discord-react-native-performance)
- Reanimated 4.2.0 は、New Architecture の性能の低下を調べて描画との関わり方を見直した — [Software Mansion (2025-12)](https://swmansion.com/blog/introducing-reanimated-4-2-0-71eea21ca861/)。4.4.2 は RN 0.86 に上げたあとアニメーションが止まる不具合を直した — [Software Mansion Changelog](https://swmansion.com/changelog/reanimated-4-4-2/)
- **FlashList v2**: New Architecture 専用に作り直し、スクロール中の空白を v1 より「up to 50%」減らした。ネイティブの一覧 (UICollectionView) との比較はない。計測の条件も書かれていない — [Shopify Engineering (2025-07-31)](https://shopify.engineering/flashlist-v2)
- **Discord の一覧と写真**: FlashList は安い Android で空白が出たので自前の FastList に戻した。iOS の写真の選択画面は、カメラから戻ると空白が出た。PhotoKit の opportunistic な配信で低画質の縮小画像を先に出し、256×256 にしてキャッシュに当て、4.5 秒の生成を消した。絵文字の選択は Android だけネイティブで作り直した — [Discord Blog (2025-03-05)](https://discord.com/blog/supercharging-discord-mobile-our-journey-to-a-faster-app)
- **Notion**: SwiftUI への移行で起動が 2 倍以上速くなった — [Apple Developer News (2026-10-28)](https://developer.apple.com/news/?id=tejokjnx)
- **Raindrop.io**: SwiftUI への移行で 120fps、メモリと電池の消費が減った — [Raindrop.io Blog (2023-03-28)](https://blog.raindrop.io/ios-ipados-app-5-0-8d5dc9c14751)
- 歴史: 古いアーキテクチャの RN、Flutter、SwiftUI の描画の比較で、SwiftUI が差をつけて最も速かった — [Theodo (2023-09)](https://blog.theodo.com/2023/09/ios-rendering-performance)
- Shopify は RN の時代も、性能の最適化、RN の土台の改善、更新への追従を「受け入れていたコスト」と書く — [Shopify Engineering (2026-09-10)](https://shopify.engineering/back-to-native)

### Inferences

- 押したときの手応え (短い 1 回の動き) と触覚だけなら、RN でも予算の内に収まる。差が出るのは、アルバムの多くの写真が同時に動き続ける、指に追従する、長い一覧を速くスクロールする、の 3 つ
- RN で写真の多い一覧を滑らかにするには、Discord のように、ネイティブの一覧や PhotoKit のキャッシュに下りる工夫が要る場面がある。そのたびに Swift を書くので、「Swift を書かなくて済む」利点は薄くなる
- New Architecture と Reanimated の組み合わせは、2025–2026 の間、版ごとに性能の低下と修正をくり返している。質の上限に近い画面ほど、依存の更新のたびに確かめ直す手間がかかる
- Shopify が FlashList と RN Skia から手を引くと、写真の一覧と描画の要の 2 つで、引き受け手が変わる。これらを使うアプリには依存のリスクになる (2027 以降の様子は未知)。ただし HINAMI は今どれも使っておらず、Skia は作者が続ける

### Gaps

- expo-image の性能を、ネイティブ (Kingfisher、Nuke、SwiftUI の `AsyncImage`) と比べた計測は見つからなかった
- SwiftUI の `LazyVGrid` と FlashList v2 を、写真のグリッドで比べた計測は見つからなかった
- Callstack や Software Mansion の、写真の多いフィードの公開の計測は見つからなかった
- State of React Native の調査で、性能やネイティブらしさがどれだけ悩みに挙がったかの全体の順位は確かめられなかった。前回の版 (2024-12〜2025-01 に実施) について、「New Architecture が多くの開発者の悩みのまま」とする報道 ([devclass (2025-03-04)](https://devclass.com/2025/03/04/react-native-survey-shows-rocky-path-for-new-architecture/)) と、「移行で問題を報告したのは 5%」とする Software Mansion のまとめ ([Software Mansion (日付未確認)](https://swmansion.com/blog/wstate-of-react-native-2024-our-key-takeaways-19a7c0039d36)) が食い違う (どちらも検索の抜粋で、本文は開いていない)

## 5. 個人・少人数の開発者の選択と、AI のコーディングエージェント (TypeScript/RN と Swift/SwiftUI)

### Takeaway

Apple に認められた個人の開発者 (Tide Guide、Crouton) は Swift / SwiftUI を選んでいる。Expo を選んだ少人数のチーム (Rosebud、Callie、Samio) の理由は、Web の人材と速さで、Rosebud は凝った操作を作らずプラットフォームの決まりに乗る方を選んだ。AI のエージェントについては、SwiftUI と RN を同じ条件で比べた厳密な比較は見つからなかった。2026 には Xcode がエージェント (Claude、Codex) を正式に組み込み、Shopify と Coinbase はエージェントを前提にネイティブへ戻った。一方で、エージェントの Swift は「書くのは得意、仕上げるのは苦手」という報告がある。

### Cited Findings

**個人・少人数の選択**

- Tide Guide: 映像の仕事から独学で始めた 1 人の開発者が SwiftUI で作り、2023 の ADA 最終候補、2026 に受賞 — [Apple Developer News (2024-05-09)](https://developer.apple.com/news/?id=4r9b23wx)、[Apple Newsroom (2026-06-02)](https://www.apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/)
- Crouton: 1 人の開発者が夜に作り、2024 の ADA を受賞。Swift と、カメラ、VisionKit、Core ML を使う — [Apple Developer News (日付未確認)](https://developer.apple.com/news/?id=9x75y43e)
- Callie: モバイルは 1 人、Expo + Reanimated + Skia、Expo App Awards 2025 の Most Creative — [Expo の顧客事例 (日付なし)](https://expo.dev/customers/callie)
- Rosebud: 3 人の React のチームが 5 か月で出した。プラットフォームの決まりの中で作り、「complex or elaborate interactions」は避けた — [Expo Blog (2024-08-26、2025-08-06 更新)](https://expo.dev/blog/how-rosebud-decided-to-go-native-with-expo)
- Samio: 1 人の開発者の Expo の教育アプリが、オランダの App Store の有料の教育で 2 位 — [Expo Blog (日付未確認)](https://expo.dev/blog/samio-learning-solo-developer-expo-case-study)
- Flutter から SwiftUI に移った個人の開発者は、ショートカット、Live Activities、Dynamic Island、ロック画面とホーム画面のウィジェットは「100% SwiftUI」のほうが楽だと書く — [Substack (日付未確認)](https://sebastianroehl.substack.com/p/from-flutter-to-swiftui-a-case-study)

**AI のエージェントと、言語・枠組み**

- Xcode 26.3 (2026-02-03 発表) で、Anthropic の Claude Agent と OpenAI の Codex が Xcode の中で動く。ドキュメントを引き、設定を変え、Xcode Previews を撮って自分で確かめる。MCP で他のエージェントもつなげる — [Apple Newsroom (2026-02)](https://www.apple.com/ca/newsroom/2026/02/xcode-26-point-3-unlocks-the-power-of-agentic-coding/)
- Expo の記事: RN の利点は、1 つの TypeScript で両 OS、TypeScript が GitHub で最も使われる言語になったこと (2025-08、Octoverse)、Expo の MCP。ただし「公開のコードの量は、モデルが見たものを示すだけで、機能を正しく仕上げる頻度ではない」。ネイティブは Xcode と Android Studio の公式のエージェントの道具がある。「うまく出せているネイティブのチームは、エージェントの既定の答えが RN だからといって替えるべきではない」。結論は、自分のいちばん難しい機能で両方を試すこと — [Expo の記事 (2026-10-09)](https://expo.dev/articles/choosing-a-mobile-stack/which-mobile-stack-for-ai-coding-agents)
- Shopify: LLM に RN のコードを渡して一度に書き直させると「a huge amount of unmaintainable code」になった。画面を小さな checkpoint に分け、テスト、実行中のアプリとの見た目の照合、2 回の敵対的なレビュー、人の承認を通す仕組み (Helix) を作った — [Shopify Engineering (2026-09-10)](https://shopify.engineering/back-to-native)。生成したコードは要件を満たしても、重複、設計のずれ、性能の問題を持ち込むので、ネイティブの専門の目は欠かせなかった。RN の宣言的な UI の考え方は SwiftUI と Compose にそのまま移った — [Shopify Engineering (2026-09-10)](https://shopify.engineering/shop-app-migration)
- Expo の実験: SwiftUI の睡眠記録アプリ (Live Activities を含む) を 3 つのモデルで Expo に書き直した。コードの健全さの点は Fable 5 が 88 (3 時間 25 分、約 559 ドル)、GPT-5.6 Sol が 86、GPT-5.5 が 76。GPT-5.5 はネイティブのタブバーを使わず偽物を作った — [Expo Blog (2026-08-05)](https://expo.dev/blog/fable-5-vs-gpt-5-6-sol-expo-apps)。注意: Expo の宣伝を兼ねる
- SWE-Bench Mobile: Xiaohongshu の本番の iOS のコード (Swift と Objective-C、約 50 万行) の 50 課題で、最良のエージェントでも成功は約 12%。触るファイルが 7 つ以上だと 2%。コードはビルドも実行もせず、差分の文字で採点 — [arXiv 2602.09540 (2026-02-10)](https://arxiv.org/html/2602.09540v1)
- エージェントの Swift は、最初の下書きは大抵正しく、ビルドのエラーは今のハーネスでほぼ片づく。残るのは、意図と違う振る舞い、並行処理の競合、直しては壊すくり返し、枠組みに逆らうコード。数値はない — [DEV Community、Joshua Brackin (2026-06-22)](https://dev.to/jbrackin/coding-agents-are-good-at-writing-swift-theyre-bad-at-finishing-it-md3)
- 開発者の意見の集約: Swift は学習データで少数派で、小さいモデルは弱い (Peter Steinberger)。一方で同氏はエージェントで SwiftUI のアプリを出している。Claude Code で質が上がったが、一度で仕上げるのは TypeScript より不安定という声もある。Apple の研究 (UICoder) は、UI のコードがコードのデータセットの 1% 未満のこともある、とする — [Michael Tsai のブログ (2025-12-31、2026-01-14 更新)](https://mjtsai.com/blog/?p=50608)。注意: 個人の意見の集まり

### Inferences

- 「AI に書かせるなら TypeScript が有利」という前提は、2026 には弱まった。TypeScript が学習データで多いのは確かだが、Xcode の公式の組み込み、Shopify と Coinbase のネイティブへの移行は、エージェントで Swift を書く道が実用になったことを示す
- どちらを選んでも、エージェントの成果の質は「確かめる仕組み」(ビルド、テスト、画面の照合、レビュー) で決まる、という点で出典が一致している (Shopify、Brackin、Expo、SWE-Bench Mobile)
- iPhone だけのアプリでは、RN の「1 つで両 OS」の利点が効かない。少人数の Expo の事例の利点 (Web の人材、Web とコードを共有) も、Web の版を持たないアプリには当てはまりにくい
- 個人で Apple に認められた例は、SwiftUI を使い込んだもの。ただし、これは「Swift でなければ届かない」ことの証明ではなく、そういう作り手が ADA を狙う、という偏りも含む

### Gaps

- SwiftUI と RN の同じ機能を、同じエージェントで作らせて比べた、第三者の厳密な比較は見つからなかった (Expo の記事も、それを各自でやるよう勧めている)
- (Not Boring)、Flighty、Retro の作り手が、2025–2026 に AI のエージェントをどう使っているかの発言は見つからなかった
- 日本の個人の開発者で、デザイン重視の iPhone のアプリに RN / Expo か Swift かを選んだ記録は、今回は探していない
