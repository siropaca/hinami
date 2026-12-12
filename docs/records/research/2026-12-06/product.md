# 調査: Expo (React Native) を続けるか Swift に移るか — UI 以外の要素 (製品・事業・構成) (2026-12-06)

UI の作り心地以外 (市場、混ぜる構成、配り方、長く保つ手間、移る手間、web) を、エージェントが Web で調べたメモ。どちらかに寄せず、材料を並べる。数字は出典のものを写した。取得日はすべて 2026-12-06。2025 年以前の資料は「古いおそれ」と書き添えた。HINAMI の中の事実は、リポジトリのファイルを出典にした。

## 1. 市場: 日本の iOS と Android の比率、友だちの機能に Android が効くか

### Takeaway

日本のスマホの利用者は、調べ方によって iPhone 45〜49%・Android 51〜55% (利用者の調査) で、ほぼ半々からやや Android が多い。20 代は iPhone が約 7 割、30 代は半々、40 代以上は Android が約 6〜7 割。30〜50 代の人の家族 (とくに親の世代) と友だちには、Android の人がかなりの割合でいる見込みが高く、iOS だけでは友だちの機能から外れる人が出る。

### Cited Findings

- MMD 研究所「2026 年 8 月スマートフォン OS シェア調査」(公表 2026-09-17): メインで使うスマホは iPhone 45.6%、Android 54.1%、その他 0.4%。18〜79 歳の 40,000 人に 2026-08-01〜06 にネットで聞き、機種を把握している 34,838 人を集計。人口の構成に合わせてウエイトバックした — [MMD 研究所 (PDF)](https://mmdlabo.co.jp/PRESS_RELEASE/20260917-MMD.pdf)
- 同じ調査の年代別の「いちばん多い機種」: 10 代・20 代は iPhone 17、30 代は iPhone 16、40〜70 代は AQUOS。年代別の OS の比率そのものは、リリースの本文にはない — [MMD 研究所 (PDF)](https://mmdlabo.co.jp/PRESS_RELEASE/20260917-MMD.pdf)
- 2026 年 8 月の調査から対象を 18〜69 歳から 18〜79 歳に広げた。Android が前回より 3.3 ポイント増えたのには、70 代を入れたことも効いていると記事が指摘している (前回と単純には比べられない) — [すまほん!! (2026-09)](https://smhn.info/202609-mmd-japan-smartphone-os-share-survey)
- MMD 研究所の 2026 年 2 月の調査 (18〜69 歳、2026-02-01〜05): iPhone 49.0%、Android 50.8% — [ITmedia Mobile (2026-03-24)](https://www.itmedia.co.jp/mobile/articles/2603/24/news112.html)
- MMD 研究所の 2025 年 9 月の調査 (18〜69 歳、2025-09-12〜21): iPhone 48.3%、Android 51.4%。iPhone が多いのは 20 代女性 81.0%、10 代女性 73.7%、20 代男性 69.6%。Android が多いのは 60 代男性 65.0%、60 代女性 61.9%、50 代男性 61.2% (古いおそれ) — [ITmedia Mobile (2025-10-21)](https://www.itmedia.co.jp/mobile/articles/2510/21/news094.html)
- NTT ドコモ モバイル社会研究所 (公表 2026-03-19、2026 年 1 月の Web 調査、15〜79 歳、6,748 人): スマホの OS は Android 55.4%、iPhone 44.6%。年代別は、15〜19 歳が iPhone 約 6 割、20 代が iPhone 約 7 割 (Android 32.6%)、30 代がおおむね半々、40〜60 代が Android 約 6 割、70 代が Android 約 7 割。15〜19 歳・40 代・50 代の一部は標本が少なく参考値 — [モバイル社会研究所](https://www.moba-ken.jp/project/mobile/20260319.html)
- StatCounter (Web のアクセスの比率、端末の台数ではない): 2026 年 11 月の日本のモバイルは iOS 60.26%、Android 39.72% — [StatCounter](https://gs.statcounter.com/os-market-share/mobile/japan)
- 出典どうしの食い違い: 利用者の調査 (MMD、モバイル社会研究所) は Android が過半、アクセスの比率 (StatCounter) は iOS が 6 割。StatCounter は Web を見る量で数えるため、よく Web を見る層 (若い層、iPhone) に寄る — [StatCounter](https://gs.statcounter.com/os-market-share/mobile/japan); [モバイル社会研究所](https://www.moba-ken.jp/project/mobile/20260319.html)
- HINAMI の前提: 友だちの機能は最初の版から入れ、PHASE 1 から家族と使い、限定テストで知り合いに広げる — [`docs/concept.md`](../../../concept.md)。作り手以外に TestFlight で配るのは、家族にも PHASE 1 から — [`docs/adr/0002-phase1-on-testflight.md`](../../../adr/0002-phase1-on-testflight.md)

### Inferences

- 作り手が 30〜40 代なら、同年代の友だちはほぼ半々、親の世代 (60〜70 代) は 6〜7 割が Android と見込める。家族で使う PHASE 1 でも、Android の人が 1 人以上いる見込みは高い (年代別の比率からの推定。家族の端末は作り手に確かめる必要がある)
- 友だちの機能は、両方の人がアプリを入れて初めて成り立つ。Android の人が使えないと、「友だちの半分には届かない」形になりうる。一方で、記録の帳としての価値は一人で成り立つ設計 ([`docs/concept.md`](../../../concept.md) の「つながりは上乗せ」) なので、Android が要るのは主に友だちの機能と、家族・知り合いへの広げ方の部分
- PHASE 1 の関門 (作り手自身が 4 週間使い続けたいか) の判定には、Android は要らない。Android が効いてくるのは、家族を巻き込む段と、限定テスト以降
- iOS だけで始める場合の逃げ道として、Android の人には web で見るだけの頁を出す、という形もある (6 を参照)。ただし記録 (写真、位置) は web では弱い ([`docs/adr/0002-phase1-on-testflight.md`](../../../adr/0002-phase1-on-testflight.md))

### Gaps

- 「ある利用者の家族・友だちのうち何割が Android か」を直接測った調査は見つからなかった。年代の比率からの推定しかない。友だちどうしは同じ OS に寄る (若い層の iPhone のまとまり) 可能性もあるが、それを測った日本の資料は見つけていない
- MMD 研究所の 2026 年 8 月の年代別 OS 比率は、図にしかなく本文から読めなかった (会員向けの報告にある可能性)
- Kantar の日本の OS 比率 (販売ベース) は今回は当たっていない

## 2. 混ぜる構成の具体と、2025〜2026 年に誰が使っているか

### Takeaway

2026 年の Expo は、Swift を書きたいところだけ書ける形がかなり整った (SDK 56 で SwiftUI の部品 Expo UI と Widgets が安定、プロジェクト内に Swift のモジュールを置ける inline modules、SDK 58 で App Intents が alpha)。Expo を使う大きな公開アプリ (Bluesky) でも Swift は TypeScript の 1% ほどで、拡張 (App Clip、通知、共有、ウィジェット) に使われている。逆向き (SwiftUI のアプリに React Native を埋める) は道具はあるが alpha の段で、主に既存のネイティブのアプリ向け。別々のネイティブ 2 本 + 共有の芯 (KMP、Skip、Rust) は、2026 年に AI のエージェントを前提に選ぶ会社が出てきた (Shopify)。

### Cited Findings

**a. Expo のアプリに、要るところだけ Swift を足す**

- Expo SDK 56 (2026-05-21、React Native 0.85): プロジェクトの中に Expo のモジュールを直接置ける inline modules が入った。Swift と Kotlin のファイルを Xcode などでそのまま編集でき、Swift のモジュールから TypeScript の型を作る `expo-type-information` も入った。iOS の橋渡しは Objective-C++ の層を外し、Swift から JSI を直接呼ぶ形になった — [Expo SDK 56](https://expo.dev/changelog/sdk-56)
- 同じ SDK 56 で、Expo UI (`@expo/ui`) の SwiftUI と Jetpack Compose の API が安定版になった。自分で書いた SwiftUI の view や modifier を足して広げられる。Expo Widgets (iOS のウィジェットと Live Activities) も alpha から安定版になった — [Expo SDK 56](https://expo.dev/changelog/sdk-56); [Expo のブログ](https://expo.dev/blog/expo-ui-stable-sdk-56)
- Expo SDK 58 (2026-10-15、React Native 0.88、iOS 27 向け): Expo Modules 2.0 が beta。DSL ではなく、ふつうの Swift のクラスに注釈を付けて書く。iOS では同期の呼び出しが DSL より 2.5〜5.6 倍速いと Expo は報告。`expo-app-intents` (Siri、ショートカット、Spotlight、Apple Intelligence に操作を出す) が alpha。Expo UI に NavigationStack、NavigationSplitView などが入った — [Expo SDK 58](https://expo.dev/changelog/sdk-58)
- `expo-apple-targets` (`@bacons/apple-targets`): ウィジェットや App Clip などの Apple のターゲットを `/ios` の外に置いて生成する config plugin。今の README は experimental とは書いていない (前の版の記述をレビューで直した)。Expo の公式の部品ではない。expo 52 以上が前提 — [GitHub (EvanBacon/expo-apple-targets)](https://github.com/EvanBacon/expo-apple-targets)
- Bluesky の公式アプリ (social-app) は、Expo 58.0.23、React Native 0.88.1、react-native-web を使い、1 つのコードで Web・iOS・Android を出している。`modules/` には App Clip (BlueskyClip)、通知の拡張 (BlueskyNSE)、共有の拡張、ウィジェット、Expo のモジュール (GIF の表示、画像の圧縮など) が並ぶ — [GitHub (bluesky-social/social-app)](https://github.com/bluesky-social/social-app) (package.json と modules/ を 2026-12-06 に確認)
- GitHub の言語の内訳 (バイト数、linguist の推定、2026-12-06 取得): Bluesky は TypeScript 10,572,817 / Swift 97,256 (約 0.9%) / Kotlin 112,899。React Native の他のアプリ (Expo かどうかは未確認) では、Rainbow が TypeScript 10,397,872 / Swift 111,472 (約 1.1%)、Mattermost が TypeScript 20,596,563 / Swift 480,946 (約 2.3%)、Expensify が TypeScript 106,049,450 / Swift 146,360 (約 0.14%) — [Bluesky](https://github.com/bluesky-social/social-app); [Rainbow](https://github.com/rainbow-me/rainbow); [Mattermost](https://github.com/mattermost/mattermost-mobile); [Expensify](https://github.com/Expensify/App)
- HINAMI のいま: `apps/mobile` に Swift のファイルはない。依存は Expo の部品 (`expo-glass-effect`、`expo-symbols`、`expo-router` など) と `react-native-screens`、`react-native-svg`、`react-native-web` が中心 — [`apps/mobile/package.json`](../../../../apps/mobile/package.json)。タブバーと帯は expo-router の NativeTabs (OS の部品) で出している — [`docs/adr/0003-mock-on-expo-web.md`](../../../adr/0003-mock-on-expo-web.md)

**b. SwiftUI のアプリに React Native の画面を埋める (brownfield)、またはその逆**

- Expo の brownfield: Expo のプロジェクトを XCFramework に固めて既存のアプリに入れる「isolated」(SDK 55 から) と、既存のプロジェクトの中に Expo を置く「integrated」の 2 つ。概要の頁は、既存のネイティブのプロジェクトに Expo を入れる対応は alpha で、使えない機能もあるとしている。SDK 56 で 1 つのアプリに複数の Expo のアプリを入れる `multipleFrameworks` が実験的に入った — [Expo docs: brownfield](https://docs.expo.dev/brownfield/overview/); [Expo のブログ](https://expo.dev/blog/expo-brownfield-how-to-add-expo-to-your-existing-native-app-without-a-rewrite); [Expo SDK 56](https://expo.dev/changelog/sdk-56)
- Callstack の `react-native-brownfield`: 既存のアプリのナビゲーションに React Native の view や view controller を入れる。SwiftUI と Jetpack Compose に対応。v3 で Expo の config plugin が付いた。SwiftUI のアプリの 1 つのタブだけを React Native にする例がある — [GitHub (callstack/react-native-brownfield)](https://github.com/callstack/react-native-brownfield); [Callstack (v3)](https://callstack.com/blog/announcing-react-native-brownfield-v3-with-expo-config-plugin); [Callstack Incubator](https://incubator.callstack.com/articles/react-native-brownfield-swiftui)
- 逆向き (React Native の中に SwiftUI) は、Expo UI の `<Host>` と自作の SwiftUI の view で行う (上の a)。Callstack にも SwiftUI の view を React Native に出す手引きがある — [Callstack](https://callstack.com/blog/exposing-swiftui-views-to-react-native-an-integration-guide)
- Shopify はネイティブへの移行を、少しずつ置き換える brownfield ではなく、まっさらから作り直す形で進めた — [Shopify Engineering (2026-09-10)](https://shopify.engineering/back-to-native)

**c. iOS と Android を別々のネイティブで作り、芯だけ共有する**

- Shopify (2026-09-10): Shop アプリを React Native から Swift と Kotlin に移した。理由は、エージェントが実装・移植・テスト・レビューを十分にこなすようになり、2 回作る手間が決め手でなくなったこと (要約)。本体の Shopify アプリ (300 画面超、ウィジェット、Apple Watch、Siri ショートカット) も移行中で、POS などが続く — [Shopify Engineering: Native is now the future of mobile at Shopify](https://shopify.engineering/back-to-native)
- Shopify は業務の処理を UI から切り離して、頭のない形 (headless) で動かし、CLI でエージェントから操作できるようにしている。iOS と Android の機能をいつもそろえることを、共有のコードではなく、開発と出荷の手順で守る — [Shopify Engineering (2026-09-10)](https://shopify.engineering/shop-app-migration); [Shopify Engineering](https://shopify.engineering/back-to-native)
- Pareto Software の SmartReps (利用者約 1,700 人、2026-10-13): React Native から SwiftUI と Jetpack Compose の 2 本に移した。2 本で共有するのは、振る舞いの仕様、生成したサーバーの型、テストの材料、翻訳、絵で、実行するコードは共有していない。変更はいつも両方に入れる — [Pareto Software](https://www.paretosoftware.fi/posts/react-native-to-native-apps)
- Kotlin Multiplatform / Compose Multiplatform: Compose Multiplatform の iOS は 2025-05 の 1.8.0 で安定版。JetBrains の計測では、同じ UI の SwiftUI のアプリより約 9 MB 大きい。Compose を使わず、KMP で業務の処理だけを共有する形もとれる (古いおそれ。最新は 1.11.0、2026-05) — [JetBrains (2025-05)](https://blog.jetbrains.com/kotlin/2025/05/compose-multiplatform-1-8-0-released-compose-multiplatform-for-ios-is-stable-and-production-ready/); [JetBrains (2026-05)](https://blog.jetbrains.com/kotlin/2026/05/compose-multiplatform-1-11-0)
- Skip (SwiftUI から Android): 2026-01-21 の Skip 1.7 で無償・オープンソースになった。外部の出資はなく、今後は GitHub Sponsors と企業の協賛で支える — [Skip (2026-01-21)](https://skip.dev/blog/skip-is-free/)。Swift を Kotlin に変換する Skip Lite と、Android 向けにネイティブの Swift をコンパイルする Skip Fuse の 2 つの形がある。2025 年の最大の出来事は swift.org の Android 向け Swift SDK の公式化だとしている。「本番のアプリで使われている」とするが、名前は挙げていない — [Skip (2025-12-23)](https://skip.dev/blog/skip-2026/)
- Skip のブログの一覧 (個別の記事は未確認): Swift 6.3 で Android の SDK が公式に保守される対象になり (2026-03-26)、Skip 1.8 でそれが既定になった。Swift の実行環境と Foundation でアプリが約 60 MB 大きくなること、ビルドの時間とデバッグがまだ改善中であることを、Skip 自身が課題に挙げている — [Skip のブログ](https://skip.dev/blog/)
- Rust の芯: Mozilla の UniFFI は Rust から Swift と Kotlin の橋渡しを生成し、Firefox のモバイルで広く使われている — [GitHub (mozilla/uniffi-rs)](https://github.com/mozilla/uniffi-rs)

**d. TypeScript の処理を、将来のサーバーと web と共有し続ける**

- Expo Router は SDK 58 で、web の出力の既定が server になり、API routes (`+api.ts`) が既定で使える。EAS Hosting は API routes とサーバー関数を載せられる — [Expo docs: API routes](https://docs.expo.dev/router/web/api-routes/); [Expo docs: EAS Hosting](https://docs.expo.dev/eas/hosting/introduction/); [Expo SDK 58](https://expo.dev/changelog/sdk-58)
- Swift 側では、Apple の Swift OpenAPI Generator が OpenAPI の文書からクライアントのコードをビルドのときに作る (1.0 は 2023 年。古いおそれ) — [Swift.org](https://www.swift.org/blog/swift-openapi-generator-1.0/); [GitHub (apple/swift-openapi-generator)](https://github.com/apple/swift-openapi-generator)
- HINAMI の前提: 記録とアカウントはサーバーに置き、HINAMI 以外のアプリからも同じアカウントで読み書きできる形にする — [`docs/concept.md`](../../../concept.md)。サーバーの構成はまだ決めておらず、決めるときは姉妹アプリと記録を共有できる形にする — [`docs/open-questions.md`](../../../open-questions.md)
- `packages/domain` (記録の型、日付、順位) と `packages/design` (トークン、印、記号、ロゴ) は、テストを含めて約 2,300 行の TypeScript — リポジトリの `packages/*/src` (2026-12-06 に数えた)

### Inferences

- Expo を続ける場合の典型の形は、「画面は React Native、OS の部品は Expo UI と Expo の部品、OS の拡張 (ウィジェット、App Intents、共有、通知) は Swift」。Bluesky の比率からみて、Swift は全体の 1〜2% 程度に収まることが多い。HINAMI で Swift が要りそうなのは、写真の位置の読み出し、ウィジェット、Siri やショートカット、Live Activities (いまの食事の帯) あたり
- 逆向きの brownfield (SwiftUI のアプリに React Native を埋める) は、HINAMI のように新しく作るアプリには、道具の成熟度 (alpha) からみて選ぶ理由が薄い。主な用途は、大きな既存のネイティブのアプリに少しずつ入れる場合
- 別々のネイティブ 2 本は、Shopify と SmartReps のように「エージェントが 2 回書く」前提で成り立つ。ただし両社とも、仕様・テストの材料・機能をそろえる手順を先に整えており、その準備の手間がかかる。一人の作り手では、Android 版を後回しにして iOS だけ先に出す、という形になりやすい。Android も要るなら、Swift、Kotlin、TypeScript のサーバー、TypeScript の web の 4 つを一人で持つことになる (レビューで補った)
- Skip は 2026 年に無償化と公式の Android SDK で前に進んだが、名前の挙がる本番のアプリが少なく、資金は協賛頼み。数年保つ前提で選ぶには、ほかの選択肢より確かめることが多い
- TypeScript の芯 (`packages/domain`) は、Expo なら アプリ・web・TypeScript のサーバーで同じものを使える。Swift に移ると、アプリ側は Swift で書き直し、サーバーと web は TypeScript のまま、という二重になる。API の契約を OpenAPI に寄せれば型のずれは防げるが、日付や順位の処理そのものは 2 つの言語で持つことになる (または処理をサーバーに寄せる)

### Gaps

- 「ネイティブらしい Expo のアプリが平均でどれだけ Swift を書くか」の調査は見つからなかった。公開のアプリ数本の言語の比率だけで、Expo かどうかも Bluesky 以外は確かめていない
- Skip を本番で使う、名前の分かるアプリの一覧は見つからなかった
- Expo が 2026-11 に出したとされる Rust の実行環境「Exact」(1.0 前) は、二次の記事しか読めず、React Native との関係は確かめていない — [TechBytes](https://techbytes.app/posts/exact-a-new-cross-platform-ui-framework-by-the-expo/)

## 3. 試しと出荷: EAS Build / EAS Update、審査の決まり、費用、4 週間の家族のテスト

### Takeaway

EAS Update は JavaScript と絵などを審査なしで配り直せ、TestFlight の版にも届く。Apple の決まり (審査ガイドライン 2.5.2 と、開発者の規約 3.3.1(B)) は、アプリの目的を変えない解釈されるコードのダウンロードを認めており、バグの直しや画面の調整は範囲内と読める。費用は、家族のテストの規模なら Expo の無料の枠に収まる。Swift の場合は Xcode から直接 TestFlight に上げられ、Xcode Cloud は月 25 時間まで無料。4 週間のテストで OTA が効くのは、直しを家族の端末に即日届けられる点。

### Cited Findings

- EAS Update は、アプリのネイティブでない部分 (JavaScript、スタイル、画像) を配り直す。ネイティブのコードや依存、権限 (カメラ、位置)、Expo SDK の更新、新しいバイナリが要る変更は対象外で、ビルドし直す。runtime version で、ネイティブのコードが合う版にだけ届ける。更新は App Store と Play ストアのガイドラインに従う必要があると明記 — [Expo docs: EAS Update](https://docs.expo.dev/eas-update/introduction/)
- App Store 審査ガイドライン 2.5.2: アプリは、機能を加えたり変えたりするコードをダウンロード・インストール・実行してはならない (要約) — [Apple: App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- Apple Developer Program 使用許諾契約 3.3.1(B) (Executable Code): 実行可能なコードのダウンロードは不可。解釈されるコードは、(a) 宣伝した目的と違う機能を足してアプリの主な目的を変えない、(b) 署名やサンドボックスなど OS の安全の仕組みを回避しない、(c) App Store のアプリでほかのアプリの店を作らない、の 3 つを満たすときに限りダウンロードしてよい (要約) — [Apple Developer Program License Agreement](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/)
- 審査ガイドラインには、React Native などのフレームワークを名指しする決まりは見当たらない (4.2 の最低限の機能、4.2.6 のテンプレートから作ったアプリ、4.7 のミニアプリなどはある) — [Apple: App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- ビルドの profile ごとに channel を割り当て、その channel に出した更新だけがその版に届く。internal distribution の版はビルドしてすぐ配れるが、TestFlight は App Store Connect に上げて自動の処理を待つ — [Expo docs: build と updates](https://docs.expo.dev/build/updates/); [Expo docs: review の概要](https://docs.expo.dev/review/overview/)
- SDK 54 以降は、入っている版が実行中に別の channel の更新を取りにいける (channel surfing) — [Expo のブログ](https://expo.dev/blog/channel-surfing-for-expo-updates-how-to-switch-update-channels-at-runtime)
- EAS の料金 (expo.dev/pricing、2026-12-06 取得): Free は $0、Android と iOS それぞれ月 15 ビルドまで (低い優先の列)、更新の MAU 1,000 (超過の課金なし)、帯域 100 GiB。Starter は月 $19 + 従量、ビルドの枠 $45 分、MAU 3,000、超過は 1 MAU $0.005。Production は月 $199 + 従量、ビルドの枠 $225 分、MAU 50,000。枠を超えたビルドは iOS の medium が $2、large が $4、Android の medium が $1 — [Expo: Pricing](https://expo.dev/pricing)
- Expo の更新の MAU は「その期間に更新を 1 回以上ダウンロードした利用者」で数える — [Expo: Pricing](https://expo.dev/pricing)
- EAS Build はローカルでも動く (`eas build --local`)。macOS と Linux のみ。ツール (CocoaPods、fastlane など) は自分で入れ、キャッシュは使えない — [Expo docs: local builds](https://docs.expo.dev/build-reference/local-builds/)
- Development build は「自分専用の Expo Go」で、どのネイティブのライブラリも使え、ストアに出すアプリでは推奨。有料の Apple Developer のアカウントなしで iPhone に dev build を入れるには、ローカルでビルドするしかない — [Expo docs: development builds](https://docs.expo.dev/develop/development-builds/introduction/)
- Xcode Cloud: Apple Developer Program に月 25 時間のコンピュート時間が含まれる (2024-01 から)。使い残しは繰り越さない。追加は 100 時間で月 $49.99 — [Apple: Xcode Cloud](https://developer.apple.com/xcode-cloud/get-started); [Apple Developer News (2023-12)](https://developer.apple.com/news?id=ik9z4ll6)。250 時間 $99.99、1,000 時間 $399.99 という額は 2022〜2023 年の報道 (古いおそれ) — [9to5Mac](https://9to5mac.com/2023/12/07/free-hours-xcode-cloud-extended-apple-developers/)
- TestFlight: 内部テストは、App Store Connect のチームで役割 (Admin、Developer、Marketing など) を持つ人を 100 人まで。外部テストは 10,000 人まで、最初の版は App Review の承認が要り、グループに足した版は自動で審査に回る。招待はメールか公開リンク — [Apple: TestFlight](https://developer.apple.com/testflight/)
- TestFlight の版は、上げてから 90 日まで試せる — [App Store Connect Help](https://developer.apple.com/help/app-store-connect/test-a-beta-version/overview-of-testflight/)
- Google Play: 2023-11-13 以降に作った個人の開発者アカウントは、本番に出す前に、12 人以上が 14 日続けて参加するクローズドテストが要る — [Google Play Console ヘルプ](https://support.google.com/googleplay/android-developer/answer/14151465)
- HINAMI の決定: 作り手以外への TestFlight は、App Store Connect のチームに入れて内部テストで配るか、外部テストの審査を通す。家族には PHASE 1 から配る — [`docs/adr/0002-phase1-on-testflight.md`](../../../adr/0002-phase1-on-testflight.md)

### Inferences

- 4 週間の家族のテストでは、JavaScript の直し (文言、画面の崩れ、記録の不具合) を EAS Update で即日届けられる。外部テストで配る場合、TestFlight の新しい版はそのたびに審査に回るので、OTA の効きは大きい。内部テスト (家族を App Store Connect のチームに入れる) なら審査はないが、新しい版を上げて処理を待ち、家族がアプリを更新する手間は残る
- 写真の位置、通知、ウィジェットのようなネイティブの部分を直すときは、どちらを選んでも新しいビルドが要る。OTA が効くのは画面と処理の直しに限られる
- 費用はどちらも小さい。Expo は Free の枠 (iOS 月 15 ビルド、更新の MAU 1,000) とローカルのビルドで足り、Swift は Xcode からの直接の配信と Xcode Cloud の月 25 時間で足りる。Apple Developer Program の年会費はどちらも同じ
- Android 版を出す場合、Google Play の「12 人 × 14 日」の決まりが一人の作り手には重い。Expo なら同じコードで Android のビルドは出せるが、この手順は別に要る。Swift なら Android 版そのものがない
- OTA で「機能を足す」使い方は 3.3.1(B) の (a) に触れうる。目的を変えない直しと調整に留めるのが安全

### Gaps

- EAS Update そのものを理由にした審査の却下の最近の件数や事例 (2025〜2026 年) は、一次の資料では見つからなかった
- Xcode Cloud の 2026 年の追加の料金表 (250 時間、1,000 時間) は、Apple の頁で確かめられなかった
- Expo Go が 2026 年に対応する SDK の範囲は、今回の頁からは読めなかった

## 4. 一人の作り手が長く保つ手間

### Takeaway

Expo は年 3 回の SDK の更新 (各版の寿命は約 1 年) があり、2026 年は破壊的な変更を抑える方向に動いているが、SDK 56 と 58 には変更の一覧が長い。Swift でも、Apple の毎年の SDK の義務 (2026-04-28 から Xcode 26 必須) と Swift 6 の並行処理への移行がある。依存の切れる危険は React Native 側のほうが大きく、2026 年には Shopify が自社のライブラリの手放しを発表した。審査の扱いは、フレームワークで変わらない。

### Cited Findings

- Expo SDK は年 3 回出て、各版は最新の React Native に合わせる — [Expo docs: SDK reference](https://docs.expo.dev/versions/latest/)
- Expo SDK 57 (2026-06-30): 何年も年 3 回の大きな版を出してきたが、出し方を見直している。SDK の寿命は引き続き約 1 年。SDK 54 (2025-09) は次の SDK (2026 年 9〜10 月) まで重大な直しを受ける。SDK 57 は「いちばん簡単な更新」を目指し、React Native 0.86 は 0.85 から破壊的な変更なしを意図 — [Expo SDK 57](https://expo.dev/changelog/sdk-57)
- Expo SDK 56 (2026-05-21) の破壊的な変更の例: Expo Router が React Navigation から離れた (codemod あり)、`@expo/vector-icons` の非推奨、`expo-file-system` の一部が非同期に、iOS の最低が 16.4、Xcode の最低が 26.4 — [Expo SDK 56](https://expo.dev/changelog/sdk-56)
- Expo SDK 58 (2026-10-15) の破壊的な変更の例: iOS 27 の SDK でビルドするアプリは UIKit の scene ベースの生存期間が必須 (Expo は prebuild で SceneDelegate を作る)、React Native の Strict TypeScript API が既定、Expo Router の web の出力の既定が server、`File.write()` が非同期、Android の R8 が既定、Node.js の要件の引き上げ。更新の手引きは Claude Code での `expo-upgrade` のスキルの使用を勧めている — [Expo SDK 58](https://expo.dev/changelog/sdk-58)
- React Native 0.82 (2025-10-08) から New Architecture だけになり、古い構造に戻せない。古い構造だけのライブラリは動かない — [React Native blog](https://reactnative.dev/blog/2025/10/08/react-native-0.82); [Expo docs: New Architecture](https://docs.expo.dev/guides/new-architecture)
- Apple: 2026-04-28 から、App Store Connect に上げるアプリは Xcode 26 以降・iOS 26 の SDK でビルドする必要がある (フレームワークを問わない) — [Apple Developer News](https://developer.apple.com/news/upcoming-requirements/?id=04282026a)
- Swift 6 の言語モードは選んで入れる。厳しい並行処理の検査を入れると大量の警告と誤りが出ることがあり、Apple は target ごとに段階を踏む手順を示している (2024 年の資料。古いおそれ) — [Apple: Adopting Swift 6](https://developer.apple.com/documentation/swift/adoptingswift6); [Apple: strict concurrency への更新](https://developer.apple.com/documentation/swift/updating-an-app-to-use-strict-concurrency)
- 依存の手放しの例 (2026-09-10): Shopify は React Native Skia の協賛を 2026 年末までとし、作者が名前を変えて fork する。FlashList (週 約 200 万ダウンロード) は重大な互換の直しのみ続けて、引き取り手を探す。Restyle は 2026 年末で保守を止めてアーカイブする — [Shopify Engineering](https://shopify.engineering/back-to-native)。HINAMI はこの 3 つをどれも使っていないので、HINAMI の保つ手間の根拠にはならない (レビューで補った)
- Expo の立場 (Expo の記事、2026-10-08): Shopify の移行は、自社のチームとエージェントへの賭けに基づく 1 社の判断だとする。2 回作る予算と理由があるなら、また iOS と Android の見た目をわざと変えたいなら、React Native は考え直す場面としている (提供元の意見) — [Expo: What is React Native](https://expo.dev/articles/choosing-a-mobile-stack/what-is-react-native)
- HINAMI の依存は、ほぼ Expo の部品と、Expo が版を合わせる `react-native-screens`、`react-native-safe-area-context`、`react-native-svg`、`react-native-web` で、Expo の外の UI のライブラリは書体の包み 1 つ — [`apps/mobile/package.json`](../../../../apps/mobile/package.json)

### Inferences

- 一人の作り手にとって、Expo の毎年の手間は「年 3 回の SDK 更新 (多くは codemod とエージェントで済む) + 年 1 回の Apple の SDK 対応 (Expo が吸収)」。Swift の毎年の手間は「年 1 回の Xcode・iOS の更新 + Swift の言語の変化」。量で比べると Swift のほうが層が 1 つ少ない
- 依存が切れる危険は、Expo の外の React Native のライブラリを増やすほど大きくなる。HINAMI はいま Expo の部品にほぼ閉じており、この危険は小さい。Expo そのものが止まる危険は、Shopify の撤退のような事例はあっても、Expo 自身の資料からは読めない (Expo は Bluesky などが使い続けている)
- Shopify の移行は、React Native の New Architecture への移行と重なった時期でもあった (同社の記事が、移行にはネイティブのモジュールの見直しが要ったと書いている)。React Native を続けるなら、この種の大きな作り替えが数年に 1 度ある前提で見るのが妥当
- 審査の扱いは、どちらでも同じと見てよい。違いは OTA を使うかどうか (3. を参照) だけ

### Gaps

- Expo の SDK の更新に、一人の作り手が実際に何時間かけているかの調査は見つからなかった
- SwiftUI の毎年の非推奨・破壊的な変更を数えた資料は見つからなかった (Swift 6 の資料も 2024 年のもの)
- Expo (会社) の資金や事業の続く見込みについての一次の資料は、今回は当たっていない

## 5. 移る手間の情報 (判断の決め手にはしない)

### Takeaway

2026 年の事例 (Shopify、SmartReps) では、React Native のコードはそのまま使わず「振る舞いと画面の見本」としてエージェントに読ませ、SwiftUI で書き直している。HINAMI で残せるのは、トークンの値 (データ)、記録の型・日付・順位の考え方とテストの事例、画面の設計 (ギャラリーと docs)。書き直すのは約 4.3 万行の画面、ナビゲーション、web のモックの仕組み。

### Cited Findings

- Shopify の Shop アプリ (2026-09-10): エンジニア 1 人が 1 週間、エージェントで React Native のアプリを SwiftUI にできるだけ移す試作をした。本番には足りないが、機能ごとの移行ができると分かった。エージェントは、もとの実装を見本にできるときに特に効いたとしている。6 人の中心のエンジニアで、試作から 12 週間でストアに出した — [Shopify Engineering](https://shopify.engineering/shop-app-migration)
- 同じ記事: React Native のコードは、振る舞い、UI、状態、ナビゲーション、分析のイベント、アクセシビリティを移すときの見本に使った。業務の処理やデザインシステムのコードをそのまま使ったとは書いていない。生成したコードは重複や構成のずれ、性能の問題を生みうるので、ネイティブの知見は欠かせなかった。React Native の技術者は、宣言的な UI の考え方が近く、SwiftUI と Compose に早くなじめた — [Shopify Engineering](https://shopify.engineering/shop-app-migration)
- 同じ記事の結果: 起動 (コールドスタートからホームまで) が iOS で 23% 速く (3,200 ms → 2,466 ms)、Android で 50% 速く。移行で画面を一部減らしたので、同じ条件の比較ではない (レビューで補った)。落ちないセッションが 99.5% 超 → 99.95% 超。iOS のアプリの大きさは 1 MB 増 — [Shopify Engineering](https://shopify.engineering/shop-app-migration)
- SmartReps (2026-10-13): Claude Code と Codex がほとんどを書き、iOS の主な実装に約 4 日、Android に約 2 日 (試作と出荷の準備は別)。先に構成と仕様に手間をかけた。最初のエージェントの出力は見本と遠い UI で、エージェントが画面を見て比べる手段 (スクリーンショット) が要った。残したのはサーバー、デザイン、文言、見本。作者は、以前なら小さなチームで 2 本のネイティブを保つのは重すぎたと書いている — [Pareto Software](https://www.paretosoftware.fi/posts/react-native-to-native-apps)
- HINAMI のコードの量 (2026-12-06 に数えた): `apps/mobile` の `.ts` / `.tsx` が約 42,700 行、`packages/` が約 2,300 行 (テストを含む)。`packages/design` は色、文字、余白、動き、印、記号、ロゴを TypeScript のデータで持ち、`packages/domain` は記録の型、日付、順位とそのテスト — リポジトリの `apps/mobile/src`、`packages/*/src`
- デザイントークンを Swift に出す道具の例: Style Dictionary に `ios-swift/class.swift`、`ios-swift/enum.swift` の出力の形がある (詳細は未確認) — [GitHub (style-dictionary v3.0.0)](https://github.com/amzn/style-dictionary/releases/tag/v3.0.0)
- HINAMI の web のモック: Expo のアプリを react-native-web で web に出し、`/gallery` で全画面を並べる。iOS では NativeTabs、web では見た目の近い代わりを描く — [`docs/adr/0003-mock-on-expo-web.md`](../../../adr/0003-mock-on-expo-web.md)

### Inferences

- そのまま残るもの: トークンの値 (TS のデータなので JSON を経て Swift の定数に生成できる)、ロゴや記号の SVG の元 (SwiftUI では Path や画像の素材にする)、`packages/domain` の仕様とテストの事例 (Swift で書き直すときの検証の材料)、docs の UX とデザインの決まり、ギャラリーの画面 (見本のスクリーンショット)
- 書き直すもの: 画面と部品の約 4.3 万行、expo-router のナビゲーション、react-native-svg の描画、文字の段や改行の処理 (`linebreak.ts` は Swift に移す)、web のモックとギャラリーの仕組み (Swift なら Xcode の Preview か、別の仕組み)
- 事例からは、エージェントに React Native のアプリを「見本」として読ませると移行が速いことが分かる。ただし両社とも、画面を見比べる仕組みや仕様の準備に手間をかけている。HINAMI では、ギャラリーと docs がその見本の役を果たしうる
- 移ったあとも、TypeScript のサーバーと web を作るなら、`packages/domain` は TypeScript 側に残る (2-d を参照)

### Gaps

- 個人の開発者が 4 万行級の React Native のアプリを AI で SwiftUI に移した、行数と時間の分かる記録は見つからなかった (SmartReps は行数を出していない)
- Style Dictionary の現行版 (v4 以降) の Swift の出力の形は、公式の文書で確かめていない

## 6. web: あとで web の版が要るか、それぞれの選択でどうなるか

### Takeaway

HINAMI の最初の版には、全体公開も外への共有のリンクも入れない決まりだが、「あとから足せる」としている。食事の共有のリンクや公開の頁を足すなら、Expo は同じコード (Expo Router) で web の頁とディープリンクを出せ、Bluesky がこの形で web・iOS・Android を 1 本で出している。Swift に移ると、web は別のアプリ (TypeScript) として作ることになり、`packages/` はそちらで使い続けられる。

### Cited Findings

- HINAMI の決まり: 招待のリンクと外への共有 (LINE で店を勧めるなど) は最初の版に入れず、あとから足せる。全体公開とフォローも最初の版に入れない — [`docs/ux/connect.md`](../../../ux/connect.md)。公開範囲は食事ごとに「自分だけ / 友だち」 — [`docs/concept.md`](../../../concept.md)
- Expo Router: すべての画面に自動でディープリンクが付く。Android・iOS・web が同じナビゲーションの構造を持つ。web では静的な描画で検索に載せられ、ネイティブへのユニバーサルリンクも挙げている — [Expo docs: Expo Router](https://docs.expo.dev/router/introduction/)
- Expo SDK 56 で、初めの読み込みで頁のメタデータを決める `generateMetadata` が入った。SDK 58 で、データの loader、サーバーでの描画、middleware が実験から外れた — [Expo SDK 56](https://expo.dev/changelog/sdk-56); [Expo SDK 58](https://expo.dev/changelog/sdk-58)
- Expo UI の web の API はまだ実験の段 — [Expo SDK 56](https://expo.dev/changelog/sdk-56)
- Bluesky は「Web、iOS、Android 向けの Bluesky のアプリ」として、react-native-web を使う 1 つのコードから bsky.app も出している。App Clip のモジュールも持つ — [GitHub (bluesky-social/social-app)](https://github.com/bluesky-social/social-app)

### Inferences

- 共有のリンクの頁 (食事 1 つ、友だちの招待) は、アプリを入れていない人 (Android の人を含む) にも開ける入口になる。1. の「Android の人が外れる」問題の一部を、web の見るだけの頁で和らげられる
- Expo を続けると、いまの `/gallery` の仕組みのまま、同じ画面を web の共有の頁に育てられる。ただし共有の頁は検索に載せる、OG の画像を出すなど web 固有の要件が多く、アプリの画面をそのまま出すより、専用の軽い頁を Expo Router の中に作るほうが向く
- Swift に移ると、共有の頁や公開の頁は別の web のアプリ (Next.js など、TypeScript) になる。`packages/design` と `packages/domain` はそこで使い続けられるので、「アプリは Swift、web とサーバーは TypeScript」という 2 言語の形になる
- どちらを選んでも、ユニバーサルリンクには自分のドメインと、そこに置く apple-app-site-association のファイルが要る (Apple の Supporting associated domains の頁。本文は取得できず未確認: https://developer.apple.com/documentation/xcode/supporting-associated-domains)
- iOS の人に、アプリを入れずに共有の中身を見せる手段として App Clip もある。Expo でも Bluesky が App Clip を持っている

### Gaps

- 食の記録アプリで、共有のリンクの頁が利用者を増やした効果の数字は、今回は調べていない (別の担当の範囲の可能性)
- Expo Router の web の頁の性能 (react-native-web の重さ) を、専用の web の頁と比べた資料は見つけていない
