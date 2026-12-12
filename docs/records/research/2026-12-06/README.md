# Expo か Swift か: HINAMI を作り切る技術の調査 (2026-12-06)

> **状態: 決めた (2026-12-06)**。作り手が b に決め、[ADR-0004](../../../adr/0004-native-per-platform.md) にした。以下は、決めるまでの調べ (作り手の指摘を受けて 3 度目に改めた版)。経緯は下の「改めた経緯」。ADR-0004 で次を改めた。
>
> - [ADR-0001](../../../adr/0001-monorepo-and-stack.md): ネイティブアプリは Expo → プラットフォームごとのネイティブ
> - [ADR-0002](../../../adr/0002-phase1-on-testflight.md): PHASE 1 で TestFlight に載せるのは SwiftUI のアプリ
> - [ADR-0003](../../../adr/0003-mock-on-expo-web.md): Expo のアプリはデザインのモックとして残すが、本番にはならない。トークン、言葉、モックのデータを、モックと本番の共通の正にする
>
> [`open-questions.md`](../../../open-questions.md) の「技術」のうち、Expo を前提にした項目 (ズーム、帯の 2 つの形、タブバーの縮み) も合わせて直す。詳しい調べは [`expo.md`](expo.md)、[`swift.md`](swift.md)、[`cases.md`](cases.md)、[`product.md`](product.md)。数字や仕様は出典のものを写しただけで、こちらで測ってはいない。

## 結論: プラットフォームごとにネイティブで作り、Expo はデザインのモックとして残す

推すのは **b. プラットフォームごとにネイティブで作る**。

- iOS は Swift と SwiftUI。要る部品だけ UIKit、TextKit、Metal を使う
- Android は、のちに Kotlin と Jetpack Compose で作る (iOS を先に出し、のちに Android も出す。[`concept.md`](../../../concept.md)、作り手の判断 2026-12-06)
- サーバーと、共有の web の頁は TypeScript
- Expo のアプリは、デザインの試作とモックとして残す (web の `/gallery`、動くモック、作り手の見直しの流れ)

技術は、実装の手間がかかってもよいとしたときに何を選ぶかで決める ([`AGENTS.md`](../../../../AGENTS.md) の「提案の姿勢」、作り手の指摘 2026-12-06)。決め手は、手間を問わなくても残る、質の差の 3 つ。

1. **殻の上限と、アプリと OS の間に層がないこと**。利用者がいちばん長く見るのは見返し (日々、アルバム、好み) で、前の版が「a で解けないこと」に挙げたのも、ここだった (画面から画面へのズーム、一覧と動きの上限、新しいナビゲーションの機能を初日に使うこと)。a で殻を上げる道は、画面をネイティブに書き直すことしかない。その行き着く先は、React Native の層が残った b になる。b は新しい UI の API を初日から使え、起動からシャッターまでに Hermes と React Native の初期化を挟まない。「撮ったら残る」に効く
2. **アプリと OS のすべての面を、1 つの描き方で描ける**。コントロール、ロック中の撮影、ウィジェット、Live Activities、App Clip に、印、札、明朝の組を、同じ SwiftUI の部品で出せる。a では同じ iPhone の上で、紙面が React Native と SwiftUI の 2 つの描き方に分かれる。このずれは手間をかけても消せない
3. **Android でも、いちばん良いのはネイティブ (Compose)**。「1 つのコード」は手間の利点で、質で比べると Android では Compose が上になる所がいくつもある。予測型の戻るとの共有要素の遷移、中くらいの機種での滑らかさ (日本の 40〜70 代は 6〜7 割が Android)、日本語の厳しい改行 (`LineBreak.Strictness.Strict`)、Glance のウィジェット、CameraX。2 つの OS のそろい方は、共有のコードではなく、仕様と共有のテストの事例で守る (下の「iOS と Android をそろえる仕組み」)

Expo をモックとして残すので、b の唯一の本当の損失 (リンク 1 つで誰でも開いて触れるモック) はなくなる。

**a が正しくなるのは**、(i) 同じ UI と振る舞いの web の完全版が要件になったとき、または (ii) 「iOS と Android で同じ見た目と振る舞い」を、それぞれの OS の作法より上に置くと作り手が決めたとき (下の「決めを変えうるもの」)。

## 2 つの案

| 案                                                   | 中身                                                                                                                                                                                                                                                                       | 質で見た良い所                                                                                                                     | 質で見た気になる所                                                                                                                                                               |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a. Expo を続け、記録の芯は SwiftUI で書いて組み込む  | 画面の殻 (日々、好み、友だち、検索、アルバム) は React Native。タブバーと帯は NativeTabs。カメラは SwiftUI の画面にし、Swift から UIKit のズームで開く (境は「開く」と「撮った品を返す」の 2 つ)。種類と名前の読み取り、ウィジェット、コントロール、ロック中の撮影は Swift | 記録の芯 (帯 → カメラ → シャッター) はネイティブで書ける。iOS と Android で同じ見た目と振る舞いになる                              | 見返しの殻 (画面から画面へのズーム、一覧と動き) の上限が React Native に縛られる。紙面が React Native と SwiftUI の 2 つの描き方に分かれる。Android も React Native の上限になる |
| **b. プラットフォームごとにネイティブで作る (推す)** | iOS は SwiftUI (部品ごとに UIKit、TextKit、Metal)。Android はのちに Compose。サーバーと共有の web の頁は TypeScript。Expo のアプリはデザインのモックとして残す                                                                                                             | 殻も芯も OS の面も、OS の部品と 1 つの描き方で書ける。新しい UI の API を初日から使える。Android でも Compose の作法と上限で作れる | 新しい部品は Apple の側でも不具合の報告が多い (帯とズーム)。iOS と Android のそろい方を、共有のコードではなく仕様と事例で守る必要がある                                          |

1 つのコードから両方の OS を出す 3 つ目の案 (Flutter、Compose Multiplatform、Skip) は置かなかった。どれも、どちらかの OS の上限を下げる。Flutter は自前で描くので OS の Liquid Glass を受け継がないという見方があり ([DEV Community、日付未確認](https://dev.to/subhanumajumder/is-ios-26s-liquid-glass-as-big-a-deal-for-flutter-as-were-making-it-out-to-be-55k2))、Skip は名前の分かる本番のアプリが見つからない ([Skip のブログ](https://skip.dev/blog/))。

## 要件ごとの比べ: 芯はどちらもネイティブに書け、差は殻、OS の面、Android に出る

判定の言葉は報告のもの。Expo は「そのまま」「若い」(既製の部品が若い)「Swift 要」(Expo の中で Swift を書く)。ネイティブは「標準」「手間」(UIKit などを包む)「不可」。手間の差は判定に入れていない。

| 要件                                                                            | Expo (a)                                                                                                                                                                                                                                                                                                                 | ネイティブ (b)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | HINAMI にとって                                                                                                                                                                        |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| いまの食事の帯、検索のタブ、縮むタブバー                                        | **そのまま** (NativeTabs が SDK 58 で stable。帯は react-native-screens が UIKit の `UITabAccessory` で組む)。帯は 2 つ同時に描かれ、状態を共有しない。縮みと仮想リストの相性は未確認 ([Expo docs](https://docs.expo.dev/router/advanced/native-tabs/))                                                                  | **標準** (`tabViewBottomAccessory`)。帯の中の `@State` がタブの切り替えで消える報告が 26.x で続き、DTS は状態を帯の外に置くよう勧めた。27.0 beta 5 で直ったという報告がある ([Forum 805923](https://developer.apple.com/forums/thread/805923))                                                                                                                                                                                                                                                                                                                            | 同じ OS の部品の上にある。差は小さい                                                                                                                                                   |
| 帯からカメラへのズーム                                                          | **Swift 要**。カメラを Swift から出し、UIKit の iOS 18 のズーム ([`preferredTransition`](https://developer.apple.com/documentation/uikit/uiviewcontroller/preferredtransition)) で開く。react-native-screens を通らないので約 1 秒の遅れを避けられる見込み (推測)                                                        | **標準**。`@Observable` や `ObservableObject` で帯からのズームが失敗する報告が 26.4 まで ([Forum 809806](https://developer.apple.com/forums/thread/809806))                                                                                                                                                                                                                                                                                                                                                                                                               | 記録の芯。どちらもネイティブで書け、どちらも未検証                                                                                                                                     |
| 画面から画面へのズーム (アルバムの表紙 → アルバム)                              | **若い**。`Link.AppleZoom` は alpha。素早く開け閉めすると約 1 秒の遅れが出ることがあり、原因は react-native-screens (issue [#42797](https://github.com/expo/expo/issues/42797) は開いたまま)。ヘッダーのある画面どうしの乱れは iOS の API そのもの ([Expo docs](https://docs.expo.dev/router/advanced/zoom-transition/)) | **標準** (`zoom(sourceID:in:)`)。戻るスワイプを途中でやめると元の絵が消える報告が 26.4 まで (検索の要約から)                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 見返しの芯。a では画面をネイティブに書き直すしか上げ方がない。**b が上**                                                                                                               |
| 写真の多いアルバム、一覧、動き                                                  | **そのまま** (FlashList v2 か LegendList と `expo-image`)。Reanimated は New Architecture で性能が落ちうると公式に認め、直している途中 ([Reanimated](https://docs.swmansion.com/react-native-reanimated/docs/guides/performance))                                                                                        | **標準** (`LazyVGrid`、要るところは `UICollectionView`。動きは Core Animation に渡せる)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 利用者がいちばん長く見る所。同じ条件の計測はないが、間に層がない分、上限は **b が上**                                                                                                  |
| 起動からシャッターまで                                                          | Hermes と React Native の初期化を経てから画面が出る                                                                                                                                                                                                                                                                      | 初期化の層がない。カメラは Deferred Start などで先にプレビューを出せる ([WWDC26 #303](https://developer.apple.com/videos/play/wwdc2026/303/))                                                                                                                                                                                                                                                                                                                                                                                                                             | 「撮ったら残る」。**b が上**                                                                                                                                                           |
| 文字組 (日本語の改行、約物、縦書き、ルビ)                                       | **そのまま**。React Native の `Text` も、内部で TextKit の `NSLineBreakStrategyPushOut` を使う (react-native 0.88.1 の `RCTTextPrimitivesConversions.h`)。約物の詰め、縦書き、ルビは Swift                                                                                                                               | **手間**。TextKit を直接使い、push-out に加えて、約物の詰め、縦書き、ルビ ([CTRubyAnnotation](https://developer.apple.com/documentation/coretext/ctrubyannotation))、独自の描き方 ([`TextRenderer`](https://developer.apple.com/documentation/swiftui/textrenderer)) まで使える。SwiftUI の `Text` だけでは改行の指定がないので、TextKit の部品を包む                                                                                                                                                                                                                     | 手間を問わなければ **b が上**。前の版の「Expo が先を行く」は手間の差だった                                                                                                             |
| OS の面 (コントロール、ロック中の撮影、ウィジェット、Live Activities、App Clip) | **Swift 要**。別のターゲットを Swift で書く。アプリの紙面は React Native、OS の面は SwiftUI になる                                                                                                                                                                                                                       | **標準**か**手間** (ロック中の撮影)。アプリと同じ SwiftUI の部品 (印、札、明朝の組) で描ける。アプリと拡張で UI を使い回せる ([Forum 756842](https://developer.apple.com/forums/thread/756842))                                                                                                                                                                                                                                                                                                                                                                           | 同じ iPhone で紙面の描き方が 2 つに分かれるか、1 つか。**b が上**。ロック中の撮影は PHASE 1 では後に回した                                                                             |
| 新しい iOS をその日に使う                                                       | 画面のない機能や拡張は、初日から Swift で書ける。画面とナビゲーションの層は Expo の対応を待つ (既製の部品は 8〜13 か月遅れた。[`cases.md`](cases.md) の時系列)                                                                                                                                                           | WWDC の beta の日から使える。代わりに、beta の間の名前の変更と、正式版のあとの不具合に付き合う ([iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes))                                                                                                                                                                                                                                                                                                                                                   | 毎年の新しい UI の仕組みを殻に入れられるのは **b**                                                                                                                                     |
| 種類と名前を読む                                                                | 外部の AI に送る形なら差はない。端末で行うなら、Vision と Foundation Models を画面のない Swift の関数にして呼ぶ                                                                                                                                                                                                          | **標準** (Foundation Models の画像入力。[Apple](https://developer.apple.com/documentation/foundationmodels/analyzing-images-with-multimodal-prompting))。縦書きは**手間**                                                                                                                                                                                                                                                                                                                                                                                                 | 今の決まりは外部の AI に送る形 ([`data.md`](../../../data.md))。差はない                                                                                                               |
| 紙の色の地図、ガラスの部品                                                      | **そのまま** (MapLibre React Native v11、`GlassView`)                                                                                                                                                                                                                                                                    | 地図は MapLibre で**手間** (MapKit は色を変えられず**不可**。[Apple](https://developer.apple.com/documentation/mapkit/mapstyle))。ガラスは**標準**                                                                                                                                                                                                                                                                                                                                                                                                                        | どちらも同じ地図とガラス。差はない                                                                                                                                                     |
| Android                                                                         | 同じコードから出せる。紙面はガラスを使わないので、違うのは OS の層だけ。上限は React Native のまま                                                                                                                                                                                                                       | Compose で作る。予測型の戻るとの共有要素の遷移 ([予測型の戻る](https://developer.android.com/guide/navigation/custom-back/predictive-back-gesture)、[共有要素](https://developer.android.com/develop/ui/compose/animation/shared-elements))、日本語の厳しい改行 ([`LineBreak.Strictness.Strict`](https://developer.android.com/reference/kotlin/androidx/compose/ui/text/style/LineBreak.Strictness))、Glance のウィジェット ([Glance](https://developer.android.com/develop/ui/compose/glance))、CameraX ([CameraX](https://developer.android.com/media/camera/camerax)) | 40〜70 代は 6〜7 割が Android ([モバイル社会研究所](https://www.moba-ken.jp/project/mobile/20260319.html))。中くらいの機種の滑らかさは、層のない Compose が上。質で比べると **b が上** |
| デザインの見直し                                                                | `/gallery` と動く web のモック                                                                                                                                                                                                                                                                                           | Expo のモックを残すので、同じ流れを保つ。本番は、アプリの中の見直しの一覧と、シミュレータの画面の写真で見る (下の「本番の見直し方」)                                                                                                                                                                                                                                                                                                                                                                                                                                      | どちらでも保てる。差はない                                                                                                                                                             |
| AI のエージェントと作る                                                         | Xcode 27 の MCP (build、test、シミュレータの起動、タッチ、画面の撮影) は、Expo が生成する `ios/` でも使える ([Xcode 27](https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes))                                                                                                           | 同じ道具に加え、Preview の描画を使える。新しい SwiftUI の API ほど誤りやすく、skill で補う ([SwiftLee](https://www.avanderlee.com/ai-development/swiftui-agent-skill-build-better-views-with-ai/))                                                                                                                                                                                                                                                                                                                                                                        | 厳密な比較はない。どちらも、確かめる仕組みで質が決まる                                                                                                                                 |

中くらいの機種の滑らかさの根拠は、Shop がネイティブにして Android の起動が 50% 速くなり、ほぼ手を入れずにフィードが 120FPS で動いたこと ([Shopify](https://shopify.engineering/shop-app-migration)。画面を一部減らしたので同じ条件ではない)、Discord の Android が New Architecture でカクついたこと ([Margelo](https://margelo.com/blog/margelo-discord-react-native-performance)) くらいで、厳密な計測はない。

## モックと本番: 層ごとに正を分ける

| 層                                                                  | 正                                                                           |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 決まりと理由                                                        | `docs/design`                                                                |
| 値 (色、文字の段、余白、動きの長さ、触覚)                           | トークンの JSON 1 つ。Swift、Kotlin、TypeScript を生成し、モックと本番が読む |
| 画面に出すもの、配置、流れ、言葉、状態の網羅 (空、大きな文字、明暗) | Expo のモック。本番はモックに従う                                            |
| 描き方と動き (ガラス、遷移、改行の結果、動きの物理、触覚、カメラ)   | 本番 (シミュレータと実機)                                                    |

- モックの代わりの描き方 (ガラス、カメラ、ズーム、web の改行、触覚、動きの物理) の一覧を docs に置く。そこでの違いは、ずれではない
- 気をつけること: モックで見えるのは React Native で描けるものだけ ([ADR-0003](../../../adr/0003-mock-on-expo-web.md))。React Native の上限を、デザインの上限にしない。ネイティブでしか出ない表現 (画面から画面へのズーム、Metal の墨のにじみ、縦書き、ガラスの変形) は、モックに仮の印を置き、本番の一覧で見直す

## ずれの見つけ方

- 利用者に見せる言葉は、すべて 1 つの JSON に置く。モックはそのまま読み、iOS の String Catalog と Android の strings.xml を生成する
- モックのデータ (`apps/mobile/src/mock`) を JSON に書き出し、本番の一覧も同じデータを読む。一覧の項目 (場所 × 画面 × 状態 × 明暗 × 文字の大きさ) を 1 つの JSON の目録にし、モックにある状態が本番にないと CI が落ちる
- モックも iOS シミュレータで動かす。同じ端末、データ、設定で、UI テストから両方のアプリの読み上げの木を読み、言葉は完全に一致、主な要素の位置と大きさは許容の幅に収まることを確かめる
- 2 つの画面の写真を並べ、大きな違いに印を付けた HTML の頁を作る。代わりの描き方の所は覆って比べない。作り手が見るのはこの頁
- 札の名前の改行 (`breakName`、`fitName`。`packages/design/src/linebreak.ts`)、日付、順位は、TypeScript の `packages/` を正の実装にし、入力と期待の JSON の事例を Swift と Kotlin のテストでも流す
- モックと本番の部品の対応表 (`CardWords`、`ButtonStack`、`BarEdge`、`Screen` など) を持つ。モックの部品が変わったら、対応する本番の部品に印が付く

## iOS と Android をそろえる仕組み

- トークンと SVG の元から、両方の OS の素材を生成する。データの型は、JSON Schema か OpenAPI から 3 つの言語に生成する
- 決まりの処理は、TypeScript の正の実装と、共有の事例で守る
- 順位の状態、しるしの定義と獲得、好みのことばは、サーバーを正にする
- UX の要件に ID を付け、両方の OS に同じ名前の受け入れテストを置く
- Kotlin Multiplatform は今は採らない。決まりの処理は約 500 行の純粋な関数で、共有の事例で足りる。同期の衝突の解決のような重い処理を端末に置くときに見直す。Skip、Flutter、Compose Multiplatform は、どちらかの OS の上限を下げる

## 本番の見直し方 (b のとき)

- アプリの中に見直し用の一覧 (debug の画面) を置き、Claude デスクトップの iOS シミュレータの枠で、その場で触って見る
- UI テストで、本物のシミュレータの画面を、明暗、文字の大きさ、コントラストごとに撮り、HTML の頁に集める。アプリ内ブラウザで見られる。swift-snapshot-testing は使わない (Liquid Glass を描かないという報告がある。[Classmethod](https://dev.classmethod.jp/en/articles/swift-snapshot-testing/)、第三者の記事で未確認)
- エージェントが自分で確かめるときは、Xcode 27 の Preview の変化の一覧を使う
- 手触り (120Hz、触覚、カメラ) は実機で見る

## 決めを変えうるもの

次のどちらかになったら、a が正しくなる。

1. 同じ UI と振る舞いの web の完全版が、要件になったとき
2. 「iOS と Android で同じ見た目と振る舞い」を、それぞれの OS の作法より上に置くと作り手が決めたとき

## 最初に試すこと

iOS 27 の実機で、いちばん難しい流れを SwiftUI で試作する。帯 → カメラへのズーム → シャッター → 戻る。アルバムの表紙 → アルバム。写真の多い一覧。SwiftUI にも 26.x の間、帯とズームの不具合の報告があったので ([`swift.md`](swift.md))、試作でどこに UIKit が要るかを決める。技術の選択を開き直すためのものではない。

## 事例 (確かさつき)

| 事例                         | 示すこと                                                                                                                                                                                                                                                                                                                                                                                                                                               | 確かさ                                                                                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| ADA の受賞作                 | 技術を確かめられた受賞作は、すべて Swift のネイティブ (2024–2026 の Tide Guide と Crouton。どちらも 1 人の開発者。それより前の Flighty は 2023、Habits は 2022)。RN / Expo の受賞・最終候補は見つからなかった ([Apple Newsroom](https://www.apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/)、[Tide Guide](https://developer.apple.com/news/?id=4r9b23wx)、[Crouton](https://developer.apple.com/news/?id=9x75y43e)) | 中。Apple は技術を公表せず、1 つずつ確かめた。「見つからない」は「作れない」の証明ではない。作り手の選び方の偏りも入る                           |
| RN / Expo の評価の高いアプリ | Partiful、Bluesky、Callie などがある。評価の場は Google Play や Expo の賞。Partiful は Live Activities を Swift / SwiftUI / WidgetKit で書いた (App Clip の言語は出典にない。[Software Mansion](https://swmansion.com/case-studies/partiful))                                                                                                                                                                                                          | 高 (技術)。Expo の顧客事例は Expo の宣伝を兼ねる                                                                                                 |
| Shopify、Coinbase、Discord   | 大手が RN からネイティブへ戻った。Shopify の理由は性能ではなく、AI のエージェントで 2 本のコードを持つ費用が下がったこと ([Shopify](https://shopify.engineering/back-to-native))                                                                                                                                                                                                                                                                       | Shopify は高 (一次情報)。Coinbase は求人だけ。Discord は CTO の X の投稿と報道だけで、社内の版で未公開。理由は手間の構造で、この調査の決め手の外 |
| Notion、Swiggy、Raindrop.io  | ネイティブ (SwiftUI) に移り、速く滑らかになった ([Notion](https://developer.apple.com/news/?id=tejokjnx)、[Raindrop.io](https://blog.raindrop.io/ios-ipados-app-5-0-8d5dc9c14751))                                                                                                                                                                                                                                                                     | 中。Notion と Swiggy は Apple の developer news で、Apple の宣伝を兼ねる                                                                         |
| Zenjob、Rosebud              | Expo へ移った理由は、人と速さ。Rosebud は凝った操作を避けた ([Rosebud](https://expo.dev/blog/how-rosebud-decided-to-go-native-with-expo))                                                                                                                                                                                                                                                                                                              | 中。Expo のブログ。理由は手間の話                                                                                                                |
| Expo 自身の記事 (2026-10)    | iOS がプロダクトのすべてのとき、出た週の Apple の API に頼るとき、Expo は "wrong pick" と書く。両方の OS が要る React / TypeScript のチームには Expo を勧め、決める前に同じ機能を両方で作るよう勧める ([Expo](https://expo.dev/articles/choosing-a-mobile-stack/which-mobile-stack-for-ai-coding-agents))                                                                                                                                              | 出典は 1 つ。HINAMI は両方の OS を出すので前者に当たらず、後者の勧めは 1 つのコードという手間の利点。どちらも決め手にならない                    |
| アニメーションの計測         | 500 個の View を動かし続けると、1 フレームの負荷は Reanimated と RN Animated で 4〜7 ms、Core Animation に渡す方式で約 0.01 ms。短い 1 回の動きは、どの方式でも足りる ([Expo Blog](https://expo.dev/blog/the-real-cost-of-react-native-animations-benchmarking-every-approach))                                                                                                                                                                        | 低〜中。1 つの計測で、著者は比べた方式の作者                                                                                                     |

事例は判断を決めない。大手の移行の理由の多くは費用の構造で、この調査の決め手の外にある。質について言えるのは、Apple に認められたアプリがネイティブに偏ることと、ネイティブに移って速く滑らかになったという報告 (多くは当事者か、宣伝を兼ねる) までになる。

## 手間 (情報。決め手にはしない)

- **b**: iOS のアプリを SwiftUI で作る (Expo のアプリの約 42,700 行は、モックと仕様の見本として残る)。のちに Android を Compose で作る。トークン、言葉、モックのデータの JSON と生成の仕組み、ずれを見つける仕組みを作る。OTA (EAS Update) はなく、直しは TestFlight に上げ直す
- **a**: 記録の芯の Swift、拡張のターゲットの config plugin、年 3〜4 回の SDK の更新
- 作り直しの量、持つコードや言語の数、かかる時間は決め手にしない ([`AGENTS.md`](../../../../AGENTS.md) の「提案の姿勢」)。手間はエージェントを並行で動かせば済む

## まとめ: 問いは「どちらで書くか」から「どこを正にするか」に変わった

モックを残すと、Expo の強み (誰でも触れる見直し) と、ネイティブの強み (描き方の上限) を、層で分けて両方とれる。画面に何を出すかの正はモックに、どう描きどう動くかの正は本番に置く。そうすると、ずれは手で見張るものではなく、言葉、データ、状態の目録、決まりの事例という 1 つの正から生成し、機械で見つけるものになる。iOS と Android をそろえるのも同じ考えで、共有のコードではなく、共有の正と事例で守る。

## 改めた経緯

1. 最初の版は b (Swift に移る) を推した。ただし理由に、質と手間が混ざっていた
2. 2 つのレビュー (一次情報との照合と、Expo の側からプロダクトの資料と照らすもの) が、比べ方の片寄り、事実の誤り、欠けた案 (芯だけを Swift で書く a) を見つけた。そこで 2 度目の版は a を推した
3. 作り手の 2026-12-06 の指摘 (実装の手間は選択の決め手にしない。Expo はプロトタイプのモックとして残す) で、2 度目の版の決め手の 2 と 3 (1 つのコードで Android へ、見直しの流れを保つ) が、手間と見直しの流れの話だったと分かった。結論を伝えずに別の判定役に選ばせたところ b を選び、Expo をモックに残す前提を足しても b のままだった。そこで 3 度目の版は b を推す

2 度目の版で直した事実の誤りは、今も有効。

- 「Android の版はガラスの紙面を持てない」を消した。紙面にガラスは使わない決まり
- 端末の AI を決め手から外した。今の決まりは写真を外部の AI に送る形で、端末で行うかは未決
- ロック中の撮影は、PHASE 1 で後に回したことを書いた
- ズームの遅れが出る条件と原因 (react-native-screens) と、ヘッダーの乱れは iOS の API そのものであることを書いた。SwiftUI の側の帯とズームの報告を足した
- Shopify の数字は起動の速さで同じ条件ではないこと、FlashList・Skia・Restyle は HINAMI が使っていないこと、Expo の記事の反対側の論点を足した
- Flighty の受賞の年 (2023)、Partiful の App Clip、`expo-ai` の表示 (alpha ではなく NEW)、`expo-apple-targets` の README (今は experimental と書いていない)、Android の比率 (MMD 研究所の 54.1%、モバイル社会研究所の 55.4%) を直した。4 つの報告の同じ誤りも直した

## 調べた報告

| 角度                                                                                         | 報告                       |
| -------------------------------------------------------------------------------------------- | -------------------------- |
| Expo で HINAMI の iOS の機能をどこまで作れるか (12 の要件と、新しい iOS への追いつき)        | [`expo.md`](expo.md)       |
| Swift (SwiftUI) で作るとどうなるか (要件、弱いところ、エージェントとの作業、配布、新しい OS) | [`swift.md`](swift.md)     |
| 実在のアプリとチームの事例 (ADA、移行、Liquid Glass への追従、性能、個人の開発者)            | [`cases.md`](cases.md)     |
| UI 以外 (市場、混ぜる構成、配り方、長く保つ手間、移る手間、web)                              | [`product.md`](product.md) |

前回の技術の調査は [`../2026-11-28/platform.md`](../2026-11-28/platform.md)。
