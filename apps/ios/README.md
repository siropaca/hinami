# apps/ios

HONOME の本番の iOS のアプリ (SwiftUI)。アプリ本体 (Xcode のプロジェクト) はこれから作る。いまあるのは、共有のライブラリ (`packages/`) から Swift の側のファイルを書き出す道具と、その書き出し先。決まりと理由は、段 0 の技術仕様 ([`docs/stages/0/tech.md`](../../docs/stages/0/tech.md) の「packages から Swift へ」)。

## 書き出す

| コマンド               | 内容                                                                                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `task gen:ios`         | 書き出すフォルダを消して、すべてを書き出し直す。記号を面にするのに Mac と Xcode が要る                                                   |
| `task gen:ios:check`   | 記号のほかを書き出し直し、git の差分が出ないか、記号の入力のハッシュが合うかを確かめる (CI 用)。ずれていれば落ちる                       |
| `task gen:ios:measure` | SF Symbols の `circle` の線の太さを測り直し、記号の太さの表 (`Scripts/symbol-weights.json`) を書き直す。Xcode を上げて太さが変わったとき |
| `task test:ios`        | Swift のパッケージのテストを流す                                                                                                         |

- `packages/` の色、言葉、記号、ロゴ、肌理、トークンを直したら、`task gen:ios` を流し、書き出したファイルも同じコミットに入れる。書き出したファイルは手で直さない
- 道具は Node 24 の型の取り除きでそのまま動き、依存を足さない。記号の線を面にする所だけ、Swift のスクリプト (`Scripts/symbols.swift`、Apple の標準の枠組みだけ) を呼ぶ
- 記号は、macOS の版で形が細かく揺れうるので、`gen:ios:check` では書き出し直さない。代わりに、元の線、太さの表、道具のハッシュ (`Symbols.xcassets/inputs.sha256`) を比べる。合わなければ、Mac で `task gen:ios` を流す

## つくり

| 場所                                                            | 中身                                                                                                                                                                       |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Scripts/gen-ios.ts`、`Scripts/gen/`                            | 書き出しの道具 (`@honome/ios`)                                                                                                                                             |
| `Scripts/symbols.swift`                                         | 記号の線を CoreGraphics で面にし、重なりを 1 つの形にまとめる。SF Symbols の `circle` の太さも測る                                                                         |
| `Scripts/symbol-weights.json`                                   | `circle` を太さ 9 段 × 大きさ 3 段で測った線の太さ (記号の太さの元)                                                                                                        |
| `HONOME/Generated/Assets.xcassets`                              | 色 (`Colors/`。明暗 × 高コントラストの 4 通り)、テキストロゴ (`logoWordmark`。ベクターのまま、テンプレートで描く)、紙の肌理 (`paperGrain`。@2x と @3x)                     |
| `HONOME/Generated/Symbols.xcassets`                             | カスタムシンボル (`honome.tab.*`、`honome.group.*`)。静的なテンプレートで、太さ 9 段 × 大きさ 3 段                                                                         |
| `HONOME/Generated/Symbols.swift`                                | カスタムシンボルの名前の一覧 (`CustomSymbol`)。名前を手で書かず、`Image(.tabDays)` のように呼ぶ                                                                            |
| `HONOME/Generated/Localizable.xcstrings`、`InfoPlist.xcstrings` | 言葉 (`packages/copy`)。キーは `tabs.days` のような id で、Xcode の記号の生成で `.tabsDays` と呼べる。ホーム画面の名前と読み (`CFBundleDisplayName`、`CFBundleSpokenName`) |
| `HONOME/AppIcon.icon/Assets`                                    | アプリのアイコンの層 (墨の地、皿、箸) の SVG。層の重ね方 (`icon.json`) は Icon Composer で作る                                                                             |
| `Packages/HONOMEKit`                                            | Swift のパッケージ。`HONOMEDesign` に、書き出したトークン (`Generated/Tokens.swift`) と、文字の拡大の頭打ち (`TextScaling.swift`) を置く                                   |

書き出す先のフォルダ (`HONOME/Generated`、`HONOME/AppIcon.icon/Assets`、`Packages/HONOMEKit/Sources/HONOMEDesign/Generated`) は、書き出すたびに消して作り直す。ほかのファイルを置かない。
