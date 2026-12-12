# 調査: HINAMI の iOS 固有の機能を Expo でどこまで作れるか (2026-12-06)

「Expo で最後まで行けるか、Swift (SwiftUI) のほうが良いか」という問いのうち、Expo の側だけを調べたエージェントの報告。Swift の側の評価はしていない。どちらかに寄せず、要件ごとに「今の Expo で作れるか、何で作るか、どれくらい熟しているか、足りないときに何が要るか」を書く。

- 時点は 2026-12-06。出典は一次 (Expo / React Native / Apple の文書、リリースノート、リポジトリ、npm) を優先した。2026 年より前の出典には「(古い可能性)」と付けた
- Expo の文書に日付がないものは、文書の `modificationDate` か閲覧日 (2026-12-06) を書いた。npm の版と日付は 2026-12-06 に registry.npmjs.org で確かめた
- HINAMI の今の依存: `expo ~58.1.0`、`react-native 0.88.1`、`react-native-screens ~4.30.1`、`expo-glass-effect ~58.0.6`、`expo-image`、`expo-symbols`、`react-native-svg` (`apps/mobile/package.json`)。Reanimated、FlashList、カメラ、地図はまだ入っていない

判定の一覧 (詳しくは各節):

| #   | 要件                                             | 判定                                                                        |
| --- | ------------------------------------------------ | --------------------------------------------------------------------------- |
| 1   | Liquid Glass のタブバー、帯、検索タブ、縮み      | そのまま作れる (縮みと仮想リストの相性だけ実機で確かめる)                   |
| 2   | ガラスの部品、@expo/ui                           | そのまま作れる                                                              |
| 3   | ズームの遷移                                     | 部品はあるが若い (alpha/beta)                                               |
| 4   | カメラ、写真の選択、PhotoKit、位置               | そのまま作れる                                                              |
| 5   | コントロール (Control Center 等)、ロック中の撮影 | Swift を書けば作れる (Expo の中で)。ロック中の撮影は手間が大きい            |
| 6   | ホーム画面のウィジェット、Live Activities        | そのまま作れる (凝った見た目は Swift)                                       |
| 7   | 端末内 AI、OCR (縦書き)                          | 部品はあるが若い (alpha/beta)。縦書きの OCR は Swift を書けば作れる         |
| 8   | 地図 (紙の色、ヒラギノのラベル)                  | そのまま作れる (MapLibre)                                                   |
| 9   | 写真の多いアルバムの性能                         | そのまま作れる (計測は要る)                                                 |
| 10  | 日本語の組版、Dynamic Type、欧文フォント         | そのまま作れる (OpenType の細かな機能は Swift)                              |
| 11  | 通知、裏の処理、端末内の DB、ログイン、QR、触覚  | そのまま作れる                                                              |
| 12  | 新しい iOS への追いつき                          | 部品は数週間〜1 年遅れる。初日に使うなら Swift を書けば作れる (Expo の中で) |

## 0. 前提 (環境) の確認

### Takeaway

前提はほぼ正しい。ただし `expo-ai` は SDK 58 には入っておらず、次の SDK 向けの新しい部品 (文書の表示は NEW で、alpha の表示はない。npm は 0.3.0 と canary。レビューで直した)。`expo-maps` は SDK 57 まで alpha と明記され、SDK 58 の文書で alpha の表示が消えた。

### Cited Findings

- iOS 27 の一般公開は 2026-09-14 (Apple が 2026-09-09 の発表会で告知。報道による。Apple の newsroom は直接読めなかった) — [9to5Mac (2026-09-09)](https://9to5mac.com/2026/09/09/apple-confirms-ios-27-release-date-september-14/)
- Expo SDK 58 の正式版は 2026-10-15。React Native 0.86 → 0.88。「SDK 58 is built for iOS 27」 — [Expo Changelog: SDK 58 (2026-10-15)](https://expo.dev/changelog/sdk-58)
- SDK 58 の beta は 2026-09-15 (iOS 27 公開の翌日) に出た。beta は 3〜4 週間 — [Expo Changelog: SDK 58 Beta (2026-09-15)](https://expo.dev/changelog/sdk-58-beta)
- `expo-app-intents` は alpha。「will frequently experience breaking changes」 — [Expo docs: AppIntents (SDK 58, 2026-10-15 更新)](https://docs.expo.dev/versions/v58.0.0/sdk/app-intents/)
- `expo-widgets` は SDK 56 で stable に上がった (SDK 55 では alpha) — [Expo Changelog: SDK 56 (2026-05-21)](https://expo.dev/changelog/sdk-56)
- `expo-ai` の文書は `unversioned` (次の SDK) にだけあり、SDK 58 と latest の頁は 404。文書の表示は NEW (alpha の表示はない。レビューで直した)、npm の最新は 0.3.0 (2026-11-17) と canary — [Expo docs: AI (unversioned, 2026-12-01 更新)](https://docs.expo.dev/versions/unversioned/sdk/ai); [npm: expo-ai](https://www.npmjs.com/package/expo-ai)
- `expo-maps` は SDK 57 の文書に `isAlpha: true`、SDK 58 の文書には無い。SDK 58 の changelog に昇格の告知は見つからなかった — [Expo docs: Maps SDK 57](https://docs.expo.dev/versions/v57.0.0/sdk/maps/); [Expo docs: Maps SDK 58 (2026-09-15 更新)](https://docs.expo.dev/versions/v58.0.0/sdk/maps/)
- `expo-apple-targets` の対応ターゲットの表 (46 種) に、LockedCameraCapture (Capture Extension) は無い — [GitHub: EvanBacon/expo-apple-targets README (2026-12-06 閲覧)](https://github.com/EvanBacon/expo-apple-targets)
- SDK 58 が同梱する版: `react-native-screens ~4.30.1`、`react-native-reanimated 4.7.1`、`react-native-worklets 0.13.0`、`@shopify/flash-list ~2.3.2`、`react-native-maps 1.29.11`、`@expo/ui ~58.1.0`、`expo-widgets ~58.0.31`、`expo-app-intents ~0.5.20` — [expo/expo sdk-58: bundledNativeModules.json](https://github.com/expo/expo/blob/sdk-58/packages/expo/bundledNativeModules.json)

### Inferences

- 「expo-ai は alpha」は正確ではない。正しくは「SDK 58 の外にある、次の SDK 向けの新しい部品 (0.x)」。今の HINAMI (SDK 58) に入れるなら、SDK の版と揃っていない部品を入れることになる

### Gaps

- iOS 27 の公開日は報道で確かめた。Apple の一次の頁は読めなかった

### 判定

前提の確認のため判定なし。

## 1. Liquid Glass のタブバー (NativeTabs、下の帯、検索タブ、スクロールで縮む)

### Takeaway

NativeTabs は SDK 58 で stable になり、下の帯 (BottomAccessory)、検索タブ、縮み (minimizeBehavior) はどれも使える。帯が 2 つ描かれて状態を共有しない点は今も同じ。縮みは ScrollView では動き、FlatList では動かないと公式に書かれている。FlashList と LegendList は公式の記載がなく、実機で確かめる必要がある。

### Cited Findings

- SDK 58 で Native tabs、toolbars、standard navigation integration が stable。import は `expo-router/unstable-native-tabs` (SDK 54〜57) から `expo-router/native-tabs` (SDK 58〜) へ — [Expo Changelog: SDK 58 (2026-10-15)](https://expo.dev/changelog/sdk-58); [Expo Blog: Expo Router SDK 58 (2026-11-30)](https://expo.dev/blog/expo-router-sdk-58-even-more-native)
- 下の帯は `NativeTabs.BottomAccessory` (SDK 55〜)。置き場所は `'regular'` (タブバーの上) と `'inline'` (縮んだタブバーの横) で、`NativeTabs.BottomAccessory.usePlacement()` で切り替える — [Expo docs: Native tabs (2026-11-10 更新)](https://docs.expo.dev/router/advanced/native-tabs/)
- 「Two instances of the bottom accessory component are rendered simultaneously (one for each placement) and state is not shared between them」。状態は props、context、外のストアに持ち上げる — [Expo docs: Native tabs (2026-11-10 更新)](https://docs.expo.dev/router/advanced/native-tabs/)
- React Navigation の native bottom tabs (同じ react-native-screens の上) も「The content is rendered twice for both placements, but only one is visible at a time」と書く — [React Navigation docs: Native Bottom Tabs (2026-12-06 閲覧)](https://reactnavigation.org/docs/native-bottom-tab-navigator)
- 帯の機能は PR #41239 で 2025-12-01 に入った — [expo/expo PR 一覧 (minimizeBehavior で検索)](https://github.com/expo/expo/issues?q=minimizeBehavior)
- `role="search"` のタブは iOS 26 以降で別の丸いボタンとして出る。SDK 58 からは、選ぶと画面の検索欄が自動で開く (iOS 26.1+、`disableAutomaticSearchActivation` で止められる)。`role` を切り替えるとタブが作り直され、状態が消える — [Expo docs: Native tabs](https://docs.expo.dev/router/advanced/native-tabs/)
- iOS 27 の beta で「search の帯が丸いボタンで出なくなった」という issue #47119 があり、2026-07-01 に閉じられた — [expo/expo issues (minimizeBehavior で検索)](https://github.com/expo/expo/issues?q=minimizeBehavior)
- 縮みは `<NativeTabs minimizeBehavior="onScrollDown">`。FlatList について「Features like scroll-to-top and minimize-on-scroll aren't supported」。スクロールの端の検出も失敗しうる — [Expo docs: Native tabs](https://docs.expo.dev/router/advanced/native-tabs/)
- ScrollView は画面の最初の子に置く。包むなら包む View に `collapsable={false}` を付ける (上に戻る、端の透明化のため) — [Expo docs: Native tabs](https://docs.expo.dev/router/advanced/native-tabs/)
- SDK 58 の新機能: `prominent` (縮んでも別の面に残るタブ、Xcode 27 / iOS 27)、`preferredPlacement="sidebar"` (iOS 27) — [Expo docs: Native tabs](https://docs.expo.dev/router/advanced/native-tabs/)
- 制限: ネイティブのタブの入れ子は不可。実行中のタブの追加・削除は不可 (作り直しで状態が消える)。iOS 26 以降は `backgroundColor` などの背景の指定が効かない — [Expo docs: Native tabs](https://docs.expo.dev/router/advanced/native-tabs/)
- 別のライブラリ (react-native-bottom-tabs 1.1.0) で、縮みが LegendList や FlashList で動かないという報告と、`contentScrollView(for:)` を差し替えて子孫の UIScrollView を探すパッチ — [GitHub Gist: pugson (2026-03-24)](https://gist.github.com/pugson/0ea6124c2590984793a8a6afbfcaa1f4)
- SwiftUI そのものでも、`NavigationStack(path:)` の中などで `.tabBarMinimizeBehavior(.onScrollDown)` が効かない報告がある — [Apple Developer Forums 799604 (2025、古い可能性)](https://developer.apple.com/forums/thread/799604)

### Inferences

- 「いまの食事」の帯は BottomAccessory にそのまま載る。ただし帯の中身は 2 つ同時に描かれるので、記録の状態 (いま撮った品、件数など) は帯の外のストアに置く設計が前提になる
- 縮みは「画面の最初の子にある UIScrollView」を見つける仕組みに見える (文書の書きぶりと、別ライブラリのパッチから)。FlashList v2 と LegendList は内側で ScrollView を使うが、外側を View で包んでいるかで結果が変わりうる。HINAMI の日々や好みの画面が仮想リストになるなら、実機の確認が要る
- 縮みが効かない場合も、Expo の中で Swift を少し書いて (Expo Modules API で `contentScrollView(for:)` を補う等) 直せる見込み。ただし react-native-screens の中に手を入れることになり、版を上げるたびに確かめが要る

### Gaps

- FlashList v2 / LegendList と `minimizeBehavior` の組み合わせについて、Expo または react-native-screens の公式な記載や issue は見つからなかった
- 帯の 2 つの描画が性能 (カメラのサムネイルを帯に出す場合など) に効くかの資料は見つからなかった

### 判定

「そのまま作れる」(縮みと仮想リストの相性だけは実機で確かめる)。

## 2. 自前の View のガラス (expo-glass-effect) と @expo/ui (RN の中の SwiftUI)

### Takeaway

`expo-glass-effect` の `GlassView` / `GlassContainer` (interactive、tint、合体) が使え、`@expo/ui` の SwiftUI 部品は SDK 56 で stable になった。SwiftUI の `glassEffect` の modifier も JSX から使える。

### Cited Findings

- `expo-glass-effect` は SDK 54 で登場 (`<GlassView>`、`<GlassContainer>`、UIVisualEffectView ベース) — [Expo Changelog: SDK 54 (2025-09-10、古い可能性)](https://expo.dev/changelog/sdk-54)
- SDK 58 の props: `glassEffectStyle` (`'regular'` / `'clear'` / `'none'`、切り替えのアニメーション指定つき)、`isInteractive`、`tintColor`、`colorScheme`、`GlassContainer` の `spacing` (合体し始める距離)。iOS 26 未満と他の環境では普通の `View` になる — [Expo docs: GlassEffect (SDK 58, 2026-10-02 更新)](https://docs.expo.dev/versions/v58.0.0/sdk/glass-effect/)
- 注意: 「Apple does not recommend opacity values below 1 on GlassView or its parent views」「At very low opacity, the glass effect does not render」。`isLiquidGlassAvailable()` は「透明度を下げる」の設定を見ないので `AccessibilityInfo.isReduceTransparencyEnabled()` を併せて使う — [Expo docs: GlassEffect](https://docs.expo.dev/versions/v58.0.0/sdk/glass-effect/)
- SDK 58 では iOS 27 SDK で作ると `isLiquidGlassAvailable` が true を返す — [Expo Changelog: SDK 58](https://expo.dev/changelog/sdk-58)
- `@expo/ui` の SwiftUI と Jetpack Compose の API は SDK 56 で stable。新規テンプレートにも入った — [Expo Changelog: SDK 56 (2026-05-21)](https://expo.dev/changelog/sdk-56)
- SDK 54 では beta、SDK 55 でも beta (名前の変更あり) だった — [Expo Changelog: SDK 54](https://expo.dev/changelog/sdk-54); [Expo Changelog: SDK 55 (2026-02-25)](https://expo.dev/changelog/sdk-55)
- 部品: Host、HStack/VStack/ZStack、List、LazyVStack、NavigationStack、NavigationSplitView、Toolbar、TabView、BottomSheet、ContextMenu、Menu、Popover、DatePicker、Picker、TextField、Gauge、SwipeActions、RNHostView ほか。RN の部品を子に置ける (UIViewRepresentable で包まれる) — [Expo docs: Expo UI (SDK 58, 2026-09-23 更新)](https://docs.expo.dev/versions/v58.0.0/sdk/ui/)
- modifier に `glassEffect({ glass: { interactive, tint, variant: 'regular' | 'clear' | 'identity' }, shape })` と `glassEffectId(id, namespaceId)` (GlassEffectContainer 内での形の受け渡し) がある — [Expo docs: SwiftUI modifiers (SDK 58)](https://docs.expo.dev/versions/v58.0.0/sdk/ui/swift-ui/modifiers/)
- 制限: Host の中では Yoga (flexbox) が使えず、HStack/VStack で組む。RN の部品を挟むと SwiftUI の文脈を出るので、また Host で包む — [Expo docs: Expo UI](https://docs.expo.dev/versions/v58.0.0/sdk/ui/)
- SDK 58 の破壊的変更: Host が中身を上寄せに、HStack/VStack/GlassEffectContainer の `spacing` 未指定がシステム既定に。SDK 58 で List / LazyVStack が行を使い回すようになった — [Expo Changelog: SDK 58](https://expo.dev/changelog/sdk-58)

### Inferences

- 帯、浮くボタン、写真の上の小さな面のような「RN の View にガラスを敷く」用途は `GlassView` で足りる。ガラス同士が溶け合う動き (glassEffectId) が欲しい所だけ `@expo/ui` の SwiftUI で組む、という使い分けになる
- `@expo/ui` は stable だが、SDK ごとに既定の余白などが変わっている (SDK 58)。版を上げるたびに見た目の確認が要る

### Gaps

- `GlassView` の `isInteractive` をマウント後に切り替えられるかは、今の文書に記載がない

### 判定

「そのまま作れる」。

## 3. ズームの遷移 (ボタンや表紙からカメラ・アルバムを開く)

### Takeaway

expo-router の `Link.AppleZoom` (iOS 18 のナビゲーションのズーム遷移) が SDK 55 からあるが、2026-12 でも alpha。Reanimated の Shared Element Transitions は 4.8 で既定で有効になったが、SDK 58 が同梱するのは 4.7.1 で、まだ実験フラグの裏。

### Cited Findings

- 「Zoom transition is an alpha API available on iOS only in Expo SDK 55 and later. The API is subject to breaking changes.」— [Expo docs: Zoom transition (2026-04-02 更新)](https://docs.expo.dev/router/advanced/zoom-transition/)
- API: `Link.AppleZoom` (元の要素を包む、子は 1 つ、`<Link asChild>` の中に置く)、`Link.AppleZoomTarget` (行き先の揃え)、`alignmentRect`、`usePreventZoomTransitionDismissal`。`Link.Trigger` の `withAppleZoom` は簡略形。対応は iOS 18+ — [Expo docs: Link (SDK 58)](https://docs.expo.dev/versions/v58.0.0/sdk/router/link/)
- 既知の問題: ヘッダーのある画面どうしでは乱れる。文書は、この乱れの原因を iOS のズームの API そのものとしている (なので SwiftUI でも起こりうる)。開閉に約 1 秒の遅れが出ることがあり、とくに素早く開け閉めしたときに出る。「This latency is higher than what you would see with native iOS apps using the same zoom transition API」。原因は react-native-screens の側で、issue [#42797](https://github.com/expo/expo/issues/42797) は開いたまま (レビューで補った)。router の Stack でしか動かない — [Expo docs: Zoom transition](https://docs.expo.dev/router/advanced/zoom-transition/)
- `Link.Preview` と組むときは行き先を `presentation: 'fullScreenModal'` などのモーダルにする。`usePreventZoomTransitionDismissal` はモーダルの画面では効かない — [Expo docs: Zoom transition](https://docs.expo.dev/router/advanced/zoom-transition/)
- SDK 55 の時点の告知: 「Apple zoom transition for interactive shared element transitions」。状態の表示はなし — [Expo Changelog: SDK 55 (2026-02-25)](https://expo.dev/changelog/sdk-55); [Expo Blog: Expo Router v55 (2026-03-02)](https://expo.dev/blog/expo-router-v55-more-native-navigation-more-powerful-web)
- SDK 58 の changelog と Router の記事に、ズームの遷移の昇格の記載はない — [Expo Changelog: SDK 58](https://expo.dev/changelog/sdk-58); [Expo Blog: Expo Router SDK 58 (2026-11-30)](https://expo.dev/blog/expo-router-sdk-58-even-more-native)
- Reanimated の Shared Element Transitions: 4.8 以降は既定で有効、4.2〜4.7 は `ENABLE_SHARED_ELEMENT_TRANSITIONS` の実験フラグの裏。Expo の SDK は古い版を固定しうるので 4.8+ を入れて作り直すよう書いている。web では動かない — [Reanimated docs: Shared Element Transitions (2026-12-06 閲覧)](https://docs.swmansion.com/react-native-reanimated/docs/shared-element-transitions/overview)
- Reanimated の最新は 4.8.1 (2026-12-04)。SDK 58 の同梱は 4.7.1 — [npm: react-native-reanimated](https://www.npmjs.com/package/react-native-reanimated); [bundledNativeModules.json (sdk-58)](https://github.com/expo/expo/blob/sdk-58/packages/expo/bundledNativeModules.json)
- Reanimated の機能フラグの頁は、まだ「not yet production ready」と書いている (4.8 の既定化に追いついていない可能性) — [Reanimated docs: Feature flags](https://docs.swmansion.com/react-native-reanimated/docs/guides/feature-flags/)

### Inferences

- カメラを開く (ボタン → 全画面) は、`Link.AppleZoom` でボタンを包み、行き先を `fullScreenModal` にする形が文書の範囲で最も近い。文書が「モーダルの画面での dismiss の hook」に触れているので、モーダルへのズーム自体は想定されている。ただしボタンからのズームの例は文書になく、実機で確かめる必要がある
- アルバムの表紙 → アルバムは、文書の例 (サムネイルの格子 → 詳細) そのもの。ただし HINAMI の画面にはヘッダー (戻る・閉じるの段) があるので、「ヘッダーで乱れる」問題に当たる可能性が高い
- 約 1 秒の遅れは、記録を何度も開け閉めする HINAMI の使い方では目立ちうる

### Gaps

- `router.push` (命令的な遷移) でズームを使えるかは文書に記載がない
- Reanimated 4.8 を SDK 58 に入れたときの互換 (worklets 0.13.0 との組み合わせ) の公式な表は確かめていない

### 判定

「部品はあるが若い (alpha/beta)」。

## 4. カメラ、写真の選択、PhotoKit、写真の位置

### Takeaway

シャッターだけの自前のカメラは `expo-camera` でも `react-native-vision-camera` v5 でも作れる。速さと画質の調整 (quality prioritization、メモリ上の写真、RAW、複数カメラ) は VisionCamera v5 が上。システムの写真選択は `expo-image-picker` が PHPickerViewController を使い、許可なしで選べる。記録済みの写真を隠す自前の一覧は、`expo-media-library` の新しい API (SDK 56 で stable) で全件を問い合わせ、`expo-image` の `ph://` で描ける。

### Cited Findings

- `expo-camera` (SDK 58): `takePictureAsync` の `quality`、`skipProcessing` (「reduces image delivery time significantly」だが向きがずれうる)、`shutterSound`、`exif`、`additionalExif`。レンズ選択 (`selectedLens`、超広角・望遠、iOS のみ)、`flash`、`zoom`、`mirror`、`animateShutter`、`active` (iOS)。同時に動くプレビューは 1 つ — [Expo docs: Camera (SDK 58, 2026-09-15 更新)](https://docs.expo.dev/versions/v58.0.0/sdk/camera/)
- `expo-camera` は QR などのバーコードを読め、`launchScanner` は iOS 16+ の DataScannerViewController を使う。SDK 58 で `scanDocumentAsync` (VNDocumentCameraViewController) が入った — [Expo docs: Camera](https://docs.expo.dev/versions/v58.0.0/sdk/camera/); [Expo Changelog: SDK 58](https://expo.dev/changelog/sdk-58)
- `expo-camera` の文書に、撮影の速さと画質の優先 (quality prioritization)、frame processor の記載はない — [Expo docs: Camera](https://docs.expo.dev/versions/v58.0.0/sdk/camera/)
- VisionCamera v5 (2026-04-16 発表): Nitro Modules で書き直し、Constraints API、出力を部品として付ける形、`capturePhoto()` がメモリ上の写真を返す、手動のピント・露出・WB、HDR / Log、深度、RAW (DNG / ProRAW)、複数カメラ、Metal の GPU リサイズ。バーコード、位置、リサイズ、Skia、worklets は別パッケージ — [Margelo Blog: What's new in VisionCamera V5 (2026-04-16)](https://margelo.com/blog/whats-new-in-visioncamera-v5)
- VisionCamera の最新は 5.2.5 (2026-11-25) — [npm: react-native-vision-camera](https://www.npmjs.com/package/react-native-vision-camera)
- v5 の `qualityPrioritization` は `'speed' | 'balanced' | 'quality'`。速く撮りたいときは `'speed'` を勧める。容器は JPEG / HEIC / DNG / native — [VisionCamera: QualityPrioritization (5.0.11 のソース)](https://cdn.jsdelivr.net/npm/react-native-vision-camera@5.0.11/src/specs/common-types/QualityPrioritization.ts); [VisionCamera docs: Performance](https://visioncamera.margelo.com/docs/performance); [VisionCamera: TargetPhotoContainerFormat](https://visioncamera.margelo.com/api/react-native-vision-camera/type-aliases/TargetPhotoContainerFormat)
- v5 は `capturePhoto()` (メモリ上) と `capturePhotoToFile()` (ファイル) を持つ。メモリ上の写真は dispose しないとカメラが詰まりうる — [VisionCamera docs: Taking Photos](https://visioncamera.margelo.com/docs/guides/taking-photos)
- `expo-image-picker` の iOS の実装は、`allowsEditing` が false でカメラでないとき `PHPickerViewController` を使う (`PHPickerConfiguration(photoLibrary: .shared())`、`selectionLimit`、`.ordered`)。編集ありのときは `UIImagePickerController` — [expo/expo: ImagePickerModule.swift (main, 2026-12-06 閲覧)](https://github.com/expo/expo/blob/main/packages/expo-image-picker/ios/ImagePickerModule.swift)
- 選んだ写真の `assetId` は `PHPickerResult.assetIdentifier`。EXIF は元のデータから読む — [expo/expo: MediaHandler.swift (main)](https://github.com/expo/expo/blob/main/packages/expo-image-picker/ios/MediaHandler.swift)
- 文書: 写真の選択に許可の要求は要らない。ただし iOS の動画を編集なし・Passthrough で読むときはライブラリの許可が要る。`orderedSelection` (iOS 15+)。EXIF の GPS について文書が書くのは「カメラで撮ったときは GPS が入らない」だけ — [Expo docs: ImagePicker (SDK 58, 2026-09-15 更新)](https://docs.expo.dev/versions/v58.0.0/sdk/imagepicker/)
- Apple: システムの写真選択を使うだけなら写真へのアクセス許可は要らない — [Apple: Delivering an enhanced privacy experience in your photos app](https://developer.apple.com/documentation/photokit/delivering-an-enhanced-privacy-experience-in-your-photos-app)
- `expo-media-library` は SDK 56 で新しいオブジェクト指向の API が stable に (古い API は非推奨) — [Expo Changelog: SDK 56](https://expo.dev/changelog/sdk-56)
- SDK 58 の `expo-media-library`: `Query` (種類・作成日時・アルバムで絞る、`orderBy`、`limit` / `offset`、軽い `exeForMetadata()`)、`Asset.getLocation()` (緯度経度、無ければ null)、`getCreationTime()`、`getExif()`、`asset.id` は iOS で `ph://`。限定アクセス (`accessPrivileges: 'limited'`) と `presentPermissionsPicker()`。古い `*Async` は `expo-media-library/legacy` へ移り、元の場所で呼ぶと実行時に例外 — [Expo docs: MediaLibrary (SDK 58, 2026-09-15 更新)](https://docs.expo.dev/versions/v58.0.0/sdk/media-library/)
- SDK 58 の破壊的変更: `Asset.getUri()` が写真アプリで編集後の版を返すようになった。元の版は `version: AssetUriVersion.ORIGINAL` — [Expo Changelog: SDK 58](https://expo.dev/changelog/sdk-58)
- `expo-image` の iOS には `PhotoLibraryAssetLoader` (写真ライブラリの資産を読む) がある — [expo/expo sdk-58: expo-image/ios/Loaders](https://github.com/expo/expo/tree/sdk-58/packages/expo-image/ios/Loaders)

### Inferences

- 「撮ったら残る」のシャッターだけのカメラは、どちらでも作れる。速さ (シャッターから保存まで) を詰めるなら VisionCamera v5 の `'speed'` とメモリ上の写真が効く。`expo-camera` は SDK と一緒に上がる安心がある代わりに、撮影の調整の幅が狭い
- PHPicker には「記録済みの写真を除く」機能がない (Apple の API の性質。PHPickerConfiguration に除外の指定は無いと理解しているが、この調査では Apple の頁で確かめていない)。隠すには、全件アクセスの許可を得て、`expo-media-library` の `Query` と `expo-image` で自前の格子を組む必要がある。許可の求め方は UX の判断になる
- 写真の位置は、自前の格子なら `Asset.getLocation()` で読める。PHPicker 経由なら `assetId` を `expo-media-library` に渡すか、EXIF の GPS を読む

### Gaps

- PHPicker 経由の EXIF に GPS が残るか (利用者が選択時に位置を外す設定) について、Expo の文書と Apple の頁で確かめられなかった
- `expo-media-library` の `getExif()` は型が `Promise<undefined>` と説明 (EXIF の表) が食い違っている
- iPhone のカメラコントロール (物理ボタン、`AVCaptureEventInteraction`) を `expo-camera` / VisionCamera v5 が扱えるかの記載は見つからなかった
- `expo-camera` と VisionCamera v5 の撮影の遅延を比べた計測は見つからなかった

### 判定

「そのまま作れる」。

## 5. ロック画面・コントロールセンター・アクションボタンからの入口 (ControlWidget、LockedCameraCapture)

### Takeaway

Expo の公式の部品には、どちらもない。`expo-widgets` はコントロールを作れず、`expo-app-intents` (alpha) はインテントを Swift で書く。コントロールは `expo-apple-targets` で Swift のターゲットとして作れる。ロック中の撮影 (Capture Extension) は `expo-apple-targets` の対応表にも無く、Swift の拡張と、それを足す config plugin を自分で書くことになる。

### Cited Findings

- Apple: LockedCameraCapture は iOS 18.0+。Control Center、ロック画面、アクションボタンから、ロックしたまま撮れる — [Apple: LockedCameraCapture (2026-12-06 閲覧)](https://developer.apple.com/documentation/lockedcameracapture)
- Apple: Capture Extension の制約。「can't access the network」「can't read from or write to the App Group's shared container」、止まると容器が消える、`AVCaptureEventInteraction` を使うカメラの画面が無いと起動直後に終了する。`CameraCaptureIntent` を「app target, control widget extension target, and camera capture extension target」の 3 つに含める。`appContext` は 4 KB まで。撮ったものは `sessionContentURL` か PhotoKit に置き、アプリは `LockedCameraCaptureManager.sessionContentUpdates` で受け取る。拡張の入口は SwiftUI の `LockedCameraCaptureExtension` / `LockedCameraCaptureUIScene` — [Apple: Creating a camera experience for the Lock Screen](https://developer.apple.com/documentation/lockedcameracapture/creating-a-camera-experience-for-the-lock-screen)
- Apple: コントロールは WidgetKit で作り、アクションの実行、アプリの特定の画面を開く、Capture Extension を開く、ができる — [Apple: Creating controls to perform actions across the system](https://developer.apple.com/documentation/widgetkit/creating-controls-to-perform-actions-across-the-system)
- `expo-widgets` (SDK 58) の文書に、コントロール (ControlWidget) の記載はない。対応はホーム画面とロック画面のウィジェット、Live Activities — [Expo docs: Widgets (SDK 58, 2026-11-03 更新)](https://docs.expo.dev/versions/v58.0.0/sdk/widgets/)
- `expo-app-intents`: alpha。「You cannot create App Intent types dynamically from JavaScript at runtime. Declare the AppIntent types you need in Swift.」`npx expo-app-intents init` が Swift の雛形を作る。JS は `useAppIntents()` などで呼び出しを受ける。App Shortcuts は 10 個まで。文書にアクションボタン、コントロール、LockedCameraCapture の記載はない — [Expo docs: AppIntents (SDK 58)](https://docs.expo.dev/versions/v58.0.0/sdk/app-intents/)
- `expo-app-intents` の npm の初版は 2026-06-08 (WWDC26 の日)、最新は 0.5.20 (2026-12-02) — [npm: expo-app-intents](https://www.npmjs.com/package/expo-app-intents)
- `expo-apple-targets`: `/targets` に置いた Swift のターゲットを prebuild で Xcode のプロジェクトにつなぐ。対応表は 46 種 (widget、app-intent、share、notification-service など) で、「I haven't tested all of these and they may not work」。コントロールの節があり「Control widgets are a type of widget that appears in the control center, Siri suggestions, the lock screen, and Shortcuts」。インテントは `[target]/_shared/*.swift` に置くとアプリとウィジェットの両方に入る。要件に Xcode 16、Expo SDK 53+ — [expo-apple-targets README (packages/apple-targets)](https://raw.githubusercontent.com/EvanBacon/expo-apple-targets/main/packages/apple-targets/README.md); [GitHub: EvanBacon/expo-apple-targets](https://github.com/EvanBacon/expo-apple-targets)
- `@bacons/apple-targets` の最新は 5.0.0 (2026-07-17) — [npm: @bacons/apple-targets](https://www.npmjs.com/package/@bacons/apple-targets)
- 対応表に Capture Extension (LockedCameraCapture) の種類はない — [GitHub: EvanBacon/expo-apple-targets](https://github.com/EvanBacon/expo-apple-targets)
- ロック画面のコントロールから Capture Extension が開かない (Control Center からは開く) という報告。投稿者は、拡張の Info.plist にカメラ、位置、写真の利用目的の文を足して直したと書いた。Apple の回答はない — [Apple Developer Forums 803667 (2025-10、古い可能性)](https://developer.apple.com/forums/thread/803667)

### Inferences

- コントロール (押すとアプリのカメラを開く) は、`expo-apple-targets` の widget ターゲットに Swift で `ControlWidget` を書き、インテントを `_shared` に置けば作れる。アプリ側は deep link (expo-router の URL) で撮影画面を開ければよく、RN 側の変更は小さい
- ロック中の撮影は、(1) Swift で Capture Extension を書く (UI も SwiftUI / UIKit、RN は載せない前提)、(2) そのターゲットを足す config plugin を書くか `expo-apple-targets` に種類を足す、(3) アプリ側で `LockedCameraCaptureManager` から写真を受け取る Swift のモジュール (Expo Modules API) を書く、の 3 つが要る。拡張は App Group にも書けないので、記録の DB へ直接は入れられず、アプリを開いたときに取り込む流れになる
- (2) は `expo prebuild --clean` (SDK 57 から既定) で ios フォルダが作り直されるため、手で Xcode を触る方法は保てない — [Expo Changelog: SDK 57 (2026-06-30)](https://expo.dev/changelog/sdk-57)

### Gaps

- `expo-app-intents` で書いた Swift のインテントを、`expo-apple-targets` のウィジェットのターゲットと共有できるかは確かめられなかった
- `expo-apple-targets` で Capture Extension を動かした例は見つからなかった

### 判定

「Swift を書けば作れる (Expo の中で)」。コントロールは中くらいの手間、ロック中の撮影は手間が大きい。

## 6. ホーム画面のウィジェットと Live Activities

### Takeaway

`expo-widgets` (SDK 56 で stable) で、JSX と `@expo/ui` の SwiftUI 部品から、ホーム画面・ロック画面のウィジェットと Live Activities を作れる。Swift を書く必要はないが、ウィジェットの中で使えるのは `@expo/ui` の部品だけで、hooks や非同期の処理は書けない。Callstack の Voltra も別の選択肢。

### Cited Findings

- 「enables the creation of iOS home screen widgets and Live Activities using Expo UI components, without writing native code」。部品は `'widget'` の指示から始め、bundler が別のランタイムに切り出す — [Expo docs: Widgets (SDK 58, 2026-11-03 更新)](https://docs.expo.dev/versions/v58.0.0/sdk/widgets/)
- 大きさ: `systemSmall`〜`systemExtraLarge` (iPad)、ロック画面の `accessoryCircular` / `accessoryRectangular` / `accessoryInline` — [Expo docs: Widgets](https://docs.expo.dev/versions/v58.0.0/sdk/widgets/)
- 既知の制限: 「no React hooks, app state, or asynchronous work」、他のモジュールを import できない、`@expo/ui/swift-ui` の部品だけ。iOS 17+ は根に `containerBackground` が要る — [Expo docs: Widgets](https://docs.expo.dev/versions/v58.0.0/sdk/widgets/)
- データ: `updateSnapshot`、`updateTimeline` (iOS)、`reload()`。共有の `widgetsDirectory` (App Group の中のフォルダ、`groupIdentifier` の既定は `group.<bundle id>`) — [Expo docs: Widgets](https://docs.expo.dev/versions/v58.0.0/sdk/widgets/)
- 押せるウィジェット: `Button` の `onPress` が返す値が新しい props になり、アプリが動いていなくても再描画される (iOS 17+) — [Expo docs: Widgets](https://docs.expo.dev/versions/v58.0.0/sdk/widgets/)
- Live Activities: `createLiveActivity` でロック画面の banner と Dynamic Island の各状態を定義。SDK 58 で `staleDate`、安定した ActivityKit の識別子、実行時の設定変更が入った — [Expo docs: Widgets](https://docs.expo.dev/versions/v58.0.0/sdk/widgets/); [Expo Changelog: SDK 58](https://expo.dev/changelog/sdk-58)
- 履歴: SDK 55 で alpha、SDK 56 で stable (事前の描画が不要に)、SDK 58 で Android 版 — [Expo Changelog: SDK 55](https://expo.dev/changelog/sdk-55); [SDK 56](https://expo.dev/changelog/sdk-56); [SDK 58](https://expo.dev/changelog/sdk-58)
- Voltra (Callstack): JSX を独自の React レンダラで SwiftUI に変換し、Live Activities、Dynamic Island、ホーム画面のウィジェットを作る。Live Activities の中では JS を動かさない。サーバー側で JSX から push の内容を作るパッケージもある — [Voltra docs](https://www.use-voltra.dev/); [Callstack Blog: Say hello to Voltra (日付未確認)](https://callstack.com/blog/live-activities-and-widgets-with-react-say-hello-to-voltra)
- `voltra` の最新は 2.7.1 (2026-11-27) — [npm: voltra](https://www.npmjs.com/package/voltra)
- Swift で書くなら `expo-apple-targets` の `widget` ターゲット — [GitHub: EvanBacon/expo-apple-targets](https://github.com/EvanBacon/expo-apple-targets)

### Inferences

- 「今日の記録」「前にも」のような写真と文字の静かなウィジェットは `expo-widgets` で足りる見込み。写真はアプリが共有フォルダに縮小版を書き、ウィジェットは props で受ける形になる
- `@expo/ui` に無い SwiftUI の表現 (細かな文字組、独自の描画) を使いたくなったら、そのウィジェットだけ `expo-apple-targets` で Swift に切り替えられる。ウィジェットを Swift で書く必要は、もう「必須」ではなく「表現の幅のための選択」になった

### Gaps

- `expo-widgets` のウィジェットで、カスタムフォント (Cormorant Garamond) が使えるかは確かめていない
- HINAMI で Live Activities を使う場面 (食事の途中など) は UX で決まっていないため、深くは調べていない

### 判定

「そのまま作れる」(凝った見た目を求める場合は Swift)。

## 7. 端末内の AI (Foundation Models) と OCR (日本語の縦書き)

### Takeaway

Foundation Models は Expo 公式の `expo-ai` (新しい部品、SDK 58 の外) か、Callstack の `@react-native-ai/apple` で呼べる。iOS 27 の画像の入力は `expo-ai` の文書に書かれている。OCR は Expo 公式の Vision のモジュールが無く、コミュニティのモジュールか自前の Swift になる。縦書きの日本語は Vision の標準の要求では読めない報告があり、向きを変える工夫が要る。

### Cited Findings

- `expo-ai`: Apple の Foundation Models、Android の Gemini Nano (ML Kit Prompt API)、ブラウザの Prompt API を 1 つの API で。文書の表示は NEW (alpha ではない) — [Expo docs: AI (unversioned, 2026-12-01 更新)](https://docs.expo.dev/versions/unversioned/sdk/ai)
- `expo-ai` の iOS: 生成は iOS 26+ が要る (配布の下限は 16.4 のままでよい)。Xcode 26.4+ でビルド。ストリーミング、構造化出力 (端末で制約つき生成し、JS でも検証)、ツール呼び出し、セッション (`createSessionAsync()`、`dispose()` まで履歴を保つ) — [Expo docs: AI](https://docs.expo.dev/versions/unversioned/sdk/ai)
- 画像の理解は iOS 27 と Xcode 27 が要る。「On iOS 26, the language model receives the labels and the image tool's recognized data; it cannot see the image pixels.」`Tools.ocr` と `Tools.barcode` は iOS 26+ — [Expo docs: AI](https://docs.expo.dev/versions/unversioned/sdk/ai)
- 使えるかは `getAvailabilityAsync()` で見る。Apple Intelligence 対応の端末、有効化、モデルの準備が要り、モデルのダウンロードを始めたり進みを見たりはできない。Expo Go では動かない — [Expo docs: AI](https://docs.expo.dev/versions/unversioned/sdk/ai)
- `expo-ai` の npm の最新は 0.3.0 (2026-11-17)。SDK 58 の版の文書は無い — [npm: expo-ai](https://www.npmjs.com/package/expo-ai)
- WWDC26 (2026-06-08 の記事) で Foundation Models に画像の入力、custom skills、サーバーのモデルを同じ Swift の API で呼ぶ仕組みが入った。上位機種向けに、より強い端末内モデルも。Callstack は React Native AI に取り込み中と書いた — [Callstack Blog: On-device AI after WWDC 2026 (2026-06-08)](https://callstack.com/blog/on-device-ai-after-wwdc-2026-whats-new)
- `@react-native-ai/apple` の最新は 0.13.0 (2026-11-11)。画像の入力に対応したかは確かめられなかった — [npm: @react-native-ai/apple](https://www.npmjs.com/package/@react-native-ai/apple); [GitHub: callstackincubator/ai](https://github.com/callstackincubator/ai)
- Vision の縦書き: `VNRecognizeTextRequest` が縦書きの日本語で何も返さないという質問に、Apple の DTS が「行を 90 度回して横書きにしてから読む」「`RecognizeTextRequest` の `perform(on:orientation:)` で向きを指定する」「認識の言語を日本語だけにする」を勧めた — [Apple Developer Forums 772972 (2025-01、古い可能性)](https://developer.apple.com/forums/thread/772972)
- `RecognizeDocumentsRequest` は iOS 26+ で、文書の構造 (段落、表) を返す。WWDC25 では 26 言語に対応と説明 — [Apple: RecognizeDocumentsRequest](https://developer.apple.com/documentation/vision/recognizedocumentsrequest); [WWDC25 Session 272 (2025-06、古い可能性)](https://developer.apple.com/videos/play/wwdc2025/272/)
- iOS 27 の `RecognizedText` が行を取りこぼすという報告がある — [Apple Developer Forums 845452 (日付未確認)](https://developer.apple.com/forums/thread/845452)
- コミュニティの OCR: `expo-text-extractor` 2.0.0 (2026-02-28)、日本語などを足した fork の `@zhanziyang/expo-text-extractor` 1.0.2 (2026-01-06、iOS は Vision)、VisionCamera v5 向けの `react-native-vision-camera-ocr-plus` 2.1.2 (2026-11-04) — [npm: expo-text-extractor](https://www.npmjs.com/package/expo-text-extractor); [@zhanziyang/expo-text-extractor README](https://cdn.jsdelivr.net/npm/@zhanziyang/expo-text-extractor@1.0.2/README.md); [npm: react-native-vision-camera-ocr-plus](https://www.npmjs.com/package/react-native-vision-camera-ocr-plus)
- `expo-camera` の `scanDocumentAsync` は VisionKit の書類スキャナで、ページの画像と PDF を返す (文字は返さない) — [Expo docs: Camera](https://docs.expo.dev/versions/v58.0.0/sdk/camera/)

### Inferences

- 品の名前を写真から起こす (品書き、ラベル) のような用途は、Foundation Models を `expo-ai` か `@react-native-ai/apple` から呼べば JS で書ける。ただしどちらも 1.0 前で、`expo-ai` は SDK 58 の外にある。今入れるなら、版の追随の手間を見込む
- 縦書き (日本酒のラベル、品書き) を確実に読むには、Vision の `RecognizeTextRequest` に向きと言語を指定する数十行の Swift を Expo Modules API で書くのが近道。コミュニティのモジュールは向きの指定を持つか確かめられていない
- iOS 27 の画像の入力を使えば、OCR を経ずにモデルに直接読ませる道もある。ただし Apple Intelligence の対応機種と、日本語の出来に左右される

### Gaps

- Apple Intelligence の端末内モデルの日本語の出来 (品名の抽出など) の資料は、この調査の範囲では見つからなかった
- `RecognizeDocumentsRequest` が日本語の縦書きを読めるか、26 言語に日本語が入るかは確かめられなかった
- `@react-native-ai/apple` の対応機能の一覧 (2026-11 時点) は読めなかった

### 判定

「部品はあるが若い (alpha/beta)」。縦書きの OCR は「Swift を書けば作れる (Expo の中で)」。

## 8. 地図 (紙の色の地図、ヒラギノのラベル)

### Takeaway

`expo-maps` (Apple Maps) は SDK 58 で alpha の表示が外れたが、iOS ではスタイルを細かく変えられない。紙の色の地図を自分で塗るなら MapLibre React Native v11 (New Architecture 専用、2026 年に正式版) が向く。

### Cited Findings

- `expo-maps` は iOS で Apple Maps、iOS 17+。タップの callback など一部は iOS 18+。マーカー (SF Symbols、monogram)、注釈、線・面・円、地図の種類、明暗、POI の絞り込み、Look Around、カメラ操作。`mapStyleOptions` と `mapId` は Android だけ。iOS ではアニメーション時間を指定できない。クラスタリングの記載なし — [Expo docs: Maps (SDK 58, 2026-09-15 更新)](https://docs.expo.dev/versions/v58.0.0/sdk/maps/)
- `expo-maps` は SDK 57 まで alpha — [Expo docs: Maps (SDK 57)](https://docs.expo.dev/versions/v57.0.0/sdk/maps/)
- `react-native-maps` 1.29.11 (2026-09-27) を SDK 58 が同梱。1.21.0 (2025-04) で Fabric 対応、1.22.0 以降は New Architecture でないと不具合が多いと README が警告 — [bundledNativeModules.json (sdk-58)](https://github.com/expo/expo/blob/sdk-58/packages/expo/bundledNativeModules.json); [react-native-maps README (1.24.3、古い可能性)](https://unpkg.com/react-native-maps@1.24.3/README.md)
- MapLibre React Native v11 は New Architecture だけに対応する最初の版で、2026-04 のニュースレターで告知。API は MapLibre GL JS に合わせて作り直し。v11.0.0-beta.1 は 2026-02-06 — [MapLibre Newsletter April 2026 (2026-05-02)](https://maplibre.org/news/2026-05-02-maplibre-newsletter-april-2026/); [MapLibre RN: Getting started](https://maplibre.org/maplibre-react-native/docs/setup/getting-started); [MapLibre RN: v11 migration](https://maplibre.org/maplibre-react-native/docs/setup/migrations/v11)
- `@maplibre/maplibre-react-native` の最新は 11.5.2 (2026-12-01) — [npm: @maplibre/maplibre-react-native](https://www.npmjs.com/package/@maplibre/maplibre-react-native)

### Inferences

- 紙の色、墨の道、金・朱のしるしのような HINAMI の世界観の地図は、MapLibre のスタイル JSON で全部の層の色を決められる。Apple Maps (expo-maps、react-native-maps) は明暗と POI の絞り込みまでで、紙面の色にはできない
- MapLibre を使うなら、地図のタイル (OpenStreetMap 由来など) の配信元を別に用意する必要がある。費用と利用規約は別に調べる
- MapLibre のラベルは、通常は配信するグリフ (PBF) で描く。ヒラギノで描くには、MapLibre Native の「CJK を端末のフォントで描く」設定を使うことになると理解しているが、この調査では確かめていない

### Gaps

- MapLibre React Native v11 で、日本語のラベルを端末のヒラギノで描く設定 (`localIdeographFontFamily` に当たるもの) があるかは確かめられなかった
- 日本の地図タイルの配信元 (費用、品質) は調べていない

### 判定

「そのまま作れる」(MapLibre を使う)。

## 9. 写真の多いアルバムの性能 (格子、120Hz、メモリ、New Architecture、Hermes)

### Takeaway

New Architecture は SDK 55 から必須で、Hermes V1 は SDK 56 から既定。リストは FlashList v2 と LegendList v3 が New Architecture 向けに作り直されている。120Hz は SDK 58 のテンプレートで有効。写真の格子は `expo-image` の縮小・使い回しの機能で組める。実際の滑らかさは HINAMI の画面で計る必要がある。

### Cited Findings

- SDK 55 で Legacy Architecture を削除し、`newArchEnabled` も消えた — [Expo Changelog: SDK 55 (2026-02-25)](https://expo.dev/changelog/sdk-55)
- Hermes V1 は React Native 0.84 で既定 — [React Native Blog: 0.84 (2026-02-11)](https://reactnative.dev/blog/2026/02/11/react-native-0.84)
- Expo では SDK 56 で Hermes V1 が既定 (`useHermesV1` で戻せる)。SDK 56 で worklets / Reanimated を使うとメモリが増える不具合があり、SDK 57 (`expo@57.0.9`) で直った — [Expo Changelog: SDK 56](https://expo.dev/changelog/sdk-56); [Expo Changelog: SDK 57 (2026-06-30)](https://expo.dev/changelog/sdk-57)
- Static Hermes (AOT のネイティブ化) は Hermes V1 とは別で、まだ開発中 — [Hermes static_h README](https://raw.githubusercontent.com/meta/hermes/static_h/README.md); [Callstack: Hermes V1 talk](https://www.callstack.com/events/hermes-v1-what-it-is-what-it-isnt-and-whats-next)
- SDK 56 で Expo のモジュールの呼び出しが Swift/C++ から直接 JSI になり、呼び出しが速くなった — [Expo Changelog: SDK 56](https://expo.dev/changelog/sdk-56)
- FlashList v2 は New Architecture 専用の JS だけの作り直し (2025-07-31 の Shopify の記事)。最新は 2.3.3 (2026-10-01)。SDK 58 は ~2.3.2 を同梱 — [Shopify Engineering: FlashList v2 (2025-07-31、古い可能性)](https://shopify.engineering/flashlist-v2); [npm: @shopify/flash-list](https://www.npmjs.com/package/@shopify/flash-list); [bundledNativeModules.json](https://github.com/expo/expo/blob/sdk-58/packages/expo/bundledNativeModules.json)
- LegendList は「100% JS」。`recycleItems`、`maintainVisibleContentPosition`。masonry と列の結合はまだ — [GitHub: LegendApp/legend-list (2026-12-06 閲覧)](https://github.com/LegendApp/legend-list)
- `@legendapp/list` の最新は 3.9.3 (2026-12-06)、4.0.0-next あり — [npm: @legendapp/list](https://www.npmjs.com/package/@legendapp/list)
- `expo-image`: `allowDownscaling` (既定で表示の大きさに縮める)、`recyclingKey` (FlashList などで前の画像が一瞬出るのを防ぐ)、iOS の早めの縮小 (メモリを減らす)、メモリ・ディスクのキャッシュ — [Expo docs: Image (SDK 58, 2026-11-06 更新)](https://docs.expo.dev/versions/v58.0.0/sdk/image/)
- 120Hz: iOS は Info.plist の `CADisableMinimumFrameDurationOnPhone` が要り、RN 0.82 からテンプレートで有効 — [Reanimated docs: Performance](https://docs.swmansion.com/react-native-reanimated/docs/guides/performance)
- Expo SDK 58 の素のテンプレートの Info.plist にも `CADisableMinimumFrameDurationOnPhone = true` が入っている — [expo/expo sdk-58: expo-template-bare-minimum Info.plist](https://github.com/expo/expo/blob/sdk-58/templates/expo-template-bare-minimum/ios/HelloWorld/Info.plist)
- SDK 58 で `@expo/ui` の List / LazyVStack が行を使い回すようになった (SwiftUI のリストという別の道) — [Expo Changelog: SDK 58](https://expo.dev/changelog/sdk-58)

### Inferences

- スクロール自体は UIScrollView なので 120Hz で動く。重くなるのは、新しいセルを JS で作って描く所 (速く投げたときの白抜け) と、画像の復号。FlashList v2 か LegendList で使い回し、`expo-image` で表示の大きさに縮めて読む、が基本の形
- 端末の写真 (`ph://`) を格子に並べる場合は、`expo-image` が写真ライブラリを読めるが、縮小版を PhotoKit から効率よく受け取れるか (PHCachingImageManager 相当) は Expo の文書に書かれていない。数千枚の格子は、計測して足りなければ Swift の格子 (`@expo/ui` の LazyVGrid 相当は未確認) に切り替える判断になる
- 写真の多い画面のメモリは、Hermes V1 で JS 側が軽くなっても、画像の復号が支配する。`expo-image` の縮小を外さないことが大事

### Gaps

- Expo / RN で写真の格子の FPS やメモリを Swift と比べた、2026 年の計測は見つからなかった
- `expo-image` が `ph://` の資産を読むときに、縮小版を直接受け取るか、元の画像を読むかは確かめていない

### 判定

「そのまま作れる」(計測は要る)。

## 10. 文字組 (日本語の改行、ヒラギノ、Dynamic Type、Cormorant Garamond)

### Takeaway

RN 0.88 の `Text` は、文字の大きさの設定 (アクセシビリティの大きさまで)、Dynamic Type の段 (`dynamicTypeRamp`)、改行の方式 (`lineBreakStrategyIOS`)、可変フォントに対応している。足りないのは、OpenType の機能の細かな指定 (約物を詰める `palt` など) と縦書き。日本語の禁則は OS の文字組に任せる形になる。

### Cited Findings

- RN 0.88 の `Text` の文書 (2026-10-27 更新): `dynamicTypeRamp` (iOS、`caption2`〜`largeTitle`、既定 `body`)、`lineBreakStrategyIOS` (`none` / `standard` / `hangul-word` / `push-out`、iOS 14+、既定 `none`)、`allowFontScaling` (既定 true)、`maxFontSizeMultiplier`、`adjustsFontSizeToFit` / `minimumFontScale`、`selectable`。日本語・CJK の改行の記載はない — [React Native docs: Text](https://reactnative.dev/docs/text)
- `fontFamily` は 1 つの名前だけで、CSS のような代わりのフォントの並びは指定できない。木の全体に既定のフォントを付ける仕組みもない — [React Native docs: Text](https://reactnative.dev/docs/text)
- `fontVariant` は `small-caps`、`oldstyle-nums`、`lining-nums`、`tabular-nums`、`proportional-nums` の列挙。`fontVariationSettings` (可変フォントの軸) がある。任意の OpenType 機能 (`font-feature-settings`) の prop はない。縦書き (writing mode) もない — [React Native docs: Text Style Props (2026-11-23 更新)](https://reactnative.dev/docs/text-style-props)
- SDK 58 で `expo-font` が可変フォントに対応 — [Expo Changelog: SDK 58](https://expo.dev/changelog/sdk-58)
- Apple: Dynamic Type は AX3 で 200% 超、AX5 で本文 300% 超になる — [App Store Connect Help: Larger Text evaluation criteria](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/larger-text-evaluation-criteria)
- Apple: カスタムフォントも、システムのフォントと同じ Dynamic Type の振る舞いをすべき (ネイティブでは `UIFontMetrics` で行う) — [Apple HIG: Typography](https://developer.apple.com/design/human-interface-guidelines/typography); [Deque: Supports Dynamic Type](https://docs.deque.com/devtools-mobile/2025.7.2/en/supports-dynamic-type)

### Inferences

- RN の iOS の `Text` は、OS の文字組 (TextKit / Core Text) で描くので、禁則 (行頭の「。」「」」を避けるなど) は UILabel と同じ規則で働くはず。RN 独自の改行の実装ではない。ただしこの点は RN の文書に書かれておらず、確かめていない
- ヒラギノは、日本語の文字に対してシステムのフォントの代わりとして自動で使われる。`fontFamily` を指定しないか、iOS に入っているヒラギノの名前を直接指定すれば使える
- Cormorant Garamond (今 `@expo-google-fonts` で入れている) は、`allowFontScaling` で利用者の文字の大きさに合わせて伸びる。`dynamicTypeRamp` で、どの段 (本文、見出し) の伸び方に合わせるかも選べる
- HINAMI の組版の決まり ([`../../design/direction.md`](../../../design/direction.md) の「組版」: 行の終わりまで詰め、OS の禁則に従い、最後の行に 1 字を残さない) は、`lineBreakStrategyIOS="push-out"` の 1 つで満たしている (`apps/mobile/src/components/Text.tsx`。レビューで補った)
- `palt` (約物の詰め) や、和欧の間の調整のような細かな組版を `Text` でしたい場合は、Swift の文字の部品を Expo Modules API で書く必要がある。SwiftUI でも `palt` は UIFont の記述子で指定する手間がかかる点は同じ (Apple の資料では未確認)

### Gaps

- RN の iOS の `Text` が禁則をどう扱うかを明記した一次資料は見つからなかった。実機で「。」「」」の行頭を確かめる必要がある
- `lineBreakStrategyIOS="standard"` が日本語の改行にどう効くかの資料は見つからなかった

### 判定

「そのまま作れる」(OpenType の細かな機能や縦書きは Swift)。

## 11. 通知、裏の処理、端末内の DB、Google / Apple のログイン、QR、触覚

### Takeaway

どれも Expo の stable な部品か、広く使われるライブラリで足りる。裏の処理は iOS の BGTaskScheduler の性質上、いつ動くかを OS が決める。

### Cited Findings

- `expo-notifications`: APNs の端末トークンと Expo のトークンを取れる。SDK 58 で、他のライブラリの `UNUserNotificationCenterDelegate` に転送、`threadIdentifier` のまとめ、前面での通知が既定で表示に — [Expo docs: Notifications (SDK 58, 2026-11-02 更新)](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/); [Expo Changelog: SDK 58](https://expo.dev/changelog/sdk-58)
- `expo-background-task`: BGTaskScheduler (Info.plist に `processing`)。`minimumInterval` は既定 12 時間・最短 15 分で、iOS では夜間などにまとまって動くことが多い。シミュレータでは動かない。アプリを上にスワイプして終了すると、次に開くまで動かない — [Expo docs: BackgroundTask (SDK 58, 2026-09-15 更新)](https://docs.expo.dev/versions/v58.0.0/sdk/background-task/)
- `expo-sqlite`: FTS3/4/5 (`enableFTS`)、SQLCipher (`useSQLCipher`)。SDK 58 で `interruptSync()`、libSQL の対応を削除 — [Expo docs: SQLite (SDK 58, 2026-11-03 更新)](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/); [Expo Changelog: SDK 58](https://expo.dev/changelog/sdk-58)
- `expo-apple-authentication`: iOS のネイティブの `ASAuthorizationAppleIDButton` を描く。名前とメールは初回のログインでしか来ないので保存する。シミュレータでは `getCredentialStateAsync` が必ず失敗する — [Expo docs: AppleAuthentication (SDK 58, 2026-11-02 更新)](https://docs.expo.dev/versions/v58.0.0/sdk/apple-authentication/)
- Google のログイン: `@react-native-google-signin/google-signin` (config plugin あり、Expo Go 不可)。最新 17.0.0 (2026-10-29)。無料版は旧 SDK、Universal 版 (Android の Credential Manager など) は有料 — [Expo guide: Google authentication (2026-11-02 更新)](https://docs.expo.dev/guides/google-authentication/); [react-native-google-signin: Expo setup](https://react-native-google-signin.github.io/docs/setting-up/expo); [npm](https://www.npmjs.com/package/@react-native-google-signin/google-signin)
- QR: `expo-camera` のバーコード読み取り (`qr` ほか) と、iOS 16+ の DataScannerViewController (`launchScanner`) — [Expo docs: Camera](https://docs.expo.dev/versions/v58.0.0/sdk/camera/)。VisionCamera v5 ではバーコードは別パッケージ — [Margelo Blog (2026-04-16)](https://margelo.com/blog/whats-new-in-visioncamera-v5)
- 触覚: `expo-haptics` の `selectionAsync`、`notificationAsync`、`impactAsync` — [Expo docs: Haptics (SDK 58, 2026-09-15 更新)](https://docs.expo.dev/versions/v58.0.0/sdk/haptics/)

### Inferences

- Google だけと決めたログインは `@react-native-google-signin` の無料版で足りる (iOS は旧 SDK でも動く)
- 裏の処理で「夜に写真を整理する」程度はできるが、「撮った直後に必ず送る」のような即時性は BGTaskScheduler に頼れない。iOS 26 の `BGContinuedProcessingTask` (前面から続ける長い処理) を Expo が扱うかは、文書に記載がない
- `expo-haptics` は UIFeedbackGenerator の 3 種の型の範囲。Core Haptics の独自の振動の型 (AHAP) を使うなら Swift が要る (文書に記載がないことからの推測)
- 端末内の検索で日本語の全文検索を FTS5 でする場合、既定の分かち書きは日本語に向かない (trigram などが要る)。これは SQLite の性質で、Swift でも同じ

### Gaps

- `expo-background-task` が iOS 26 の `BGContinuedProcessingTask` に対応しているかは、文書に記載がなかった

### 判定

「そのまま作れる」。

## 12. 新しい iOS への追いつき (WWDC25 / WWDC26 からの速さ) と、SDK ごとの手間

### Takeaway

大きな見た目 (ガラスのアイコン、ガラスの部品、ネイティブのタブ) は iOS 26 公開の数日前の SDK 54 に beta で入った。細部 (下の帯、ズーム) は 5 か月後の SDK 55、stable 化は 1 年以上後。iOS 27 は公開翌日に SDK 58 の beta、1 か月後に正式版。SDK は 2026 年に 4 回出て、毎回なにかしらの破壊的変更がある。

### Cited Findings

- WWDC25 → iOS 26 の流れ:
  - Expo Router のネイティブのタブの PR は 2025-08-07 に merge — [expo/expo PR #37912](https://github.com/expo/expo/issues?q=minimizeBehavior)
  - SDK 54 (2025-09-10、iOS 26 公開の約 5 日前): Icon Composer のガラスのアイコン、`expo-glass-effect`、`@expo/ui` の beta、NativeTabs の beta (`unstable-` の import) — [Expo Changelog: SDK 54 (古い可能性)](https://expo.dev/changelog/sdk-54)
  - Expo Router v6 の記事 (2025-09-11) はネイティブのタブを「early beta」と書いた — [Expo Blog: Expo Router v6 (古い可能性。検索の要約で確認、本文は未読)](https://expo.dev/blog/expo-router-v6)
  - 下の帯の PR は 2025-12-01 に merge、SDK 55 (2026-02-25) で提供。同じ SDK でズームの遷移 (alpha) — [expo/expo PR #41239](https://github.com/expo/expo/issues?q=minimizeBehavior); [Expo Changelog: SDK 55](https://expo.dev/changelog/sdk-55); [Expo Blog: Expo Router v55 (2026-03-02)](https://expo.dev/blog/expo-router-v55-more-native-navigation-more-powerful-web)
  - `@expo/ui` と `expo-widgets` の stable は SDK 56 (2026-05-21)。NativeTabs の stable は SDK 58 (2026-10-15) — [SDK 56](https://expo.dev/changelog/sdk-56); [SDK 58](https://expo.dev/changelog/sdk-58)
- WWDC26 → iOS 27 の流れ:
  - WWDC26 は 2026-06-08 (Callstack の記事の日付)。同じ日に `expo-app-intents` の npm の初版 — [Callstack Blog (2026-06-08)](https://callstack.com/blog/on-device-ai-after-wwdc-2026-whats-new); [npm: expo-app-intents](https://www.npmjs.com/package/expo-app-intents)
  - SDK 57 (2026-06-30) は WWDC 直後だが iOS 27 の機能は無い。のちの `expo@57.0.23` で、iOS 27 SDK に要る scene の life cycle を opt-in で入れた — [Expo Changelog: SDK 57](https://expo.dev/changelog/sdk-57)
  - iOS 27 の beta で、search のタブが丸く出ない不具合の issue (2026-07-01 に閉) — [expo/expo issues](https://github.com/expo/expo/issues?q=minimizeBehavior)
  - SDK 58 beta は 2026-09-15 (iOS 27 公開の翌日)。正式版は 2026-10-15。EAS Build の Xcode 27 の環境は正式版の時点でも「coming soon」 — [SDK 58 Beta](https://expo.dev/changelog/sdk-58-beta); [SDK 58](https://expo.dev/changelog/sdk-58)
  - iOS 27 の新しいタブ (`prominent`、サイドバー) と iPhone Duo への対応は SDK 58 に入った — [Expo docs: Native tabs](https://docs.expo.dev/router/advanced/native-tabs/); [Expo Changelog: SDK 58](https://expo.dev/changelog/sdk-58)
  - iOS 18 (2024) のズームの遷移は、2026-12 でも alpha — [Expo docs: Zoom transition](https://docs.expo.dev/router/advanced/zoom-transition/)
- SDK の頻度: 2026 年は SDK 55 (2-25)、56 (5-21)、57 (6-30)、58 (10-15)。SDK の文書は「New Expo SDK versions are released three times each year」と書き、同じ頁で「React Native は年 6 回で、Expo SDK もこの頻度に沿うことを目指す」とも書く。SDK 57 の changelog は「大きな版の間に、破壊的変更のない小さな版を挟む」方向を探っていると書く — [Expo docs: SDK reference (SDK 58)](https://docs.expo.dev/versions/v58.0.0/); [Expo Changelog: SDK 57](https://expo.dev/changelog/sdk-57)
- SDK ごとの主な破壊的変更 (iOS に関係するもの):
  - SDK 55: Legacy Architecture の削除 — [SDK 55](https://expo.dev/changelog/sdk-55)
  - SDK 56: iOS の下限 15.1 → 16.4、Xcode 26.4 以上、`expo/fetch` が既定の fetch に、`expo-router` が react-navigation に依存しなくなる (codemod あり)、`expo-file-system` の `copy` / `move` が非同期に、MediaLibrary などが新しい API に — [SDK 56](https://expo.dev/changelog/sdk-56)
  - SDK 57: `expo prebuild` が既定で ios / android を作り直す — [SDK 57](https://expo.dev/changelog/sdk-57)
  - SDK 58: scene の life cycle (`SceneDelegate.swift` の生成、AppDelegate を手で直していれば移行が要る)、iOS 27 では `requireFullScreen` が効かず画面の大きさが変わりうる、expo-router のナビゲーションの中核の作り直し (移行ガイドあり)、`File.write()` が非同期に、`expo-sqlite` の libSQL 削除、前面の通知が既定で表示、`InteractionManager` などの削除、MediaLibrary の `getUri()` の意味の変更 — [SDK 58](https://expo.dev/changelog/sdk-58); [Expo Blog: Expo Router SDK 58](https://expo.dev/blog/expo-router-sdk-58-even-more-native)

### Inferences

- Expo のチームは、Apple の大きな発表に「OS 公開の前後」で見た目の要を合わせてくる。一方で、その OS の細かな新機能が Expo の部品に stable で揃うまでは、半年から 1 年以上かかっている
- HINAMI にとっての意味: Liquid Glass やタブのような「OS の顔」は Expo の版上げで追える。Apple の新しい API (iOS 27 の画像入力、Capture Extension、コントロールなど) を初日から使いたい場合は、Expo の部品を待たず、Expo Modules API や `expo-apple-targets` で Swift を書くことになる
- SDK を年 3〜4 回上げる手間は、毎回の移行ガイドの対応と、ネイティブの依存の確かめ。iOS 27 では resizable (画面の大きさが変わる) が強制され、iPhone Duo のような新しい形も出たので、画面の組みが固定の大きさに頼らないことが前提になる

### Gaps

- WWDC25 の直後 (2025-06) に Expo が iOS 26 の beta 対応を出した記事は見つからなかった
- SDK を上げる平均の工数の資料は見つからなかった

### 判定

「Swift を書けば作れる (Expo の中で)」。Expo の部品だけで追うなら、新しい iOS の機能は数週間 (見た目の要) から 1 年以上 (細部の stable) 遅れる。
