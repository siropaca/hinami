# 調査: HINAMI を Swift / SwiftUI でネイティブに作るとどうなるか (2026-12-06)

エージェントが Web で調べた報告。Swift 側だけを扱い、Expo と比べた結論は出さない (Expo 側は別の報告)。Apple のドキュメントは 2026-12-06 に閲覧した版。出典が 2026 年より前のものは「(2025・古い可能性)」のように書く。「検索結果の要約から」と書いたものは、本文を開いて確かめていない。

版の確認 (一次情報):

- iOS 27.0 (24A437) と Xcode 27 (27A266a) は、どちらも 2026-09-14 に公開された。今の最新は Xcode 27.2 (2026-10-29)、iOS 27.2 (2026-10-26) と 27.2.1 (2026-11-09)。Xcode 27.3 beta 2 (2026-11-16)、iOS 27.3 beta 3 (2026-11-30) が出ている — [Apple Developer Releases](https://developer.apple.com/news/releases/?id=10152026a)、[Xcode 27 の公開](https://developer.apple.com/news/releases/release-20260914h/)
- Xcode 27 は Swift 6.4 と iOS 27 SDK を含む。macOS Tahoe 26.6 以降が要る。実機のデバッグは iOS 17 以降 — [Xcode 27 Release Notes](https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes)。Xcode 27 は Apple silicon だけで動く — [Apple Newsroom 2026-06-08](https://www.apple.com/eg/newsroom/2026/06/apple-aids-app-development-with-new-intelligence-frameworks-and-advanced-tools/)

## 1. 要件ごとに、SwiftUI (iOS 26/27 SDK) でどう作るか。何がまだ難しいか、どこで UIKit が要るか

### Takeaway

HINAMI の要件の多くは SwiftUI の標準の API で作れる。UIKit を包む必要が出るのは、カメラのプレビュー、ロック中に撮る撮影拡張、紙の色の地図 (MapLibre)、日本語の改行を細かく決めたいときの 4 か所。MapKit では地図の色を変えられない。iOS 26 で入った新しい部品 (タブの上の帯、ズームの遷移) は、26.x の間ずっと不具合の報告が続いた。

| 要件                                                    | 判定                                                    | 一言                                                                        |
| ------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------- |
| Liquid Glass (帯、検索タブ、縮むタブバー、ガラスの部品) | 標準でそのまま作れる                                    | iOS 26 の API。帯とズームの報告が 26.x で続いた (帯の状態は帯の外に置く)    |
| ズームの遷移 (ボタン・表紙からカメラ・アルバムへ)       | 標準でそのまま作れる                                    | iOS 18 の API。戻るスワイプのあと元の絵が消える不具合が 26.4 まで報告された |
| 自前のカメラ                                            | 作れるが手間 (UIKit などが要る)                         | プレビューは UIView を包む。Apple の見本も同じ                              |
| 埋め込みの写真選び (許可なし)                           | 標準でそのまま作れる                                    | iOS 17 の `PhotosPicker` の inline                                          |
| 写真の位置                                              | 作れるが手間 (UIKit などが要る)                         | 写真ライブラリの許可を求めるか、元のファイルの EXIF を読む                  |
| コントロール、アクションボタンからアプリのカメラを開く  | 標準でそのまま作れる                                    | WidgetKit のコントロールと App Intents                                      |
| ロックしたまま撮れる撮影拡張 (LockedCameraCapture)      | 作れるが手間 (UIKit などが要る)                         | 別のターゲット。通信も App Group も使えない                                 |
| ウィジェット、ライブアクティビティ                      | 標準でそのまま作れる                                    | WidgetKit は SwiftUI で書く                                                 |
| Siri、App Intents、Spotlight                            | 標準でそのまま作れる                                    | iOS 27 で App Schemas と画面の理解                                          |
| Journaling Suggestions                                  | 標準でそのまま作れる                                    | 渡る情報は限られる (写真は画像と日時だけ)                                   |
| Foundation Models (端末のモデル、画像入力、PCC)         | 標準でそのまま作れる                                    | 対応端末と言語の条件がある。PCC は申請                                      |
| 文字認識 (日本語の縦書き)                               | 作れるが手間 (UIKit などが要る)                         | 縦書きに効くかを確かめた一次情報がない                                      |
| Visual Intelligence                                     | 標準でそのまま作れる                                    | iOS 26 から                                                                 |
| 紙の色の地図                                            | MapKit: 作れない・とても難しい / MapLibre: 作れるが手間 | MapKit の `MapStyle` に色の設定がない                                       |
| 文字 (日本語の改行、ヒラギノ、Dynamic Type、独自の書体) | 作れるが手間 (UIKit などが要る)                         | 書体と Dynamic Type は標準。改行の細かい制御は一次情報の API が見つからない |
| 判子・図形・押した感触・触覚                            | 標準でそのまま作れる                                    |                                                                             |
| 大量の写真の格子                                        | 標準でそのまま作れる                                    | 縮小画像と cache の設計が要る。重ければ `UICollectionView` を包む           |
| 端末内の保存と同期                                      | 保存: 標準でそのまま作れる / 同期と友だち: 作れるが手間 | SwiftData の CloudKit は共有に対応しない。友だちの機能はサーバーが要る      |

### Cited Findings

#### Liquid Glass: いまの食事の帯、検索タブ、縮むタブバー、ガラスの部品

- `tabViewBottomAccessory(content:)` は iOS 26.0 から。iPhone では、タブバーが普通の大きさのときは上に、縮んだときは inline に並ぶ — [Apple Docs: tabViewBottomAccessory(content:)](https://developer.apple.com/documentation/swiftui/view/tabviewbottomaccessory(content:))
- `TabViewBottomAccessoryPlacement` (`.expanded` / `.inline`) を `@Environment(\.tabViewBottomAccessoryPlacement)` で読み、帯の中身を出し分ける。iOS 26.0 から — [Apple Docs: TabViewBottomAccessoryPlacement](https://developer.apple.com/documentation/swiftui/tabviewbottomaccessoryplacement)
- 帯を出し入れするには `tabViewBottomAccessory(isEnabled:content:)` を使う、と Apple の DTS が案内した。DTS は「隠しても残る」を仕様とし、26.2 の `isEnabled:` を直し方とした (レビューで確かめた。なので 806373 は「不具合が続いた」の根拠としては弱い)。26.1 では「隠しても残る」「空の枠が残る」、新しい API でも「隠す・出すが遅い」報告がある — [Forum 806373](https://developer.apple.com/forums/thread/806373)、[Forum 803404](https://developer.apple.com/forums/thread/803404)、[Forum 803393](https://developer.apple.com/forums/thread/803393) (2025・検索結果の要約から)
- 26.1 で帯の中の View の `@State` がタブを切り替えると消える報告、AttributeGraph の循環の報告 (26.1 で直ったとの声もある)。`@State` が消える件は 26.x の間続き、DTS は状態を帯の外に置くよう勧めた (Expo が NativeTabs に課す決まりと同じ)。27.0 beta 5 で直ったという利用者の報告がある (レビューで補った)。inline の中身が出ない報告 — [Forum 805923](https://developer.apple.com/forums/thread/805923)、[Forum 801431](https://developer.apple.com/forums/thread/801431)、[Forum 790925](https://developer.apple.com/forums/thread/790925) (2025・検索結果の要約から)
- 帯から fullScreenCover へのズームが 26.1 beta 4 で壊れた報告。26.3 では直り、26.4 beta 1 で再発した報告。`@Observable` や `ObservableObject` を使うと帯からのズームが失敗するという報告が 26.4 まで続いた (809806。レビューで補った) — [Forum 804704](https://developer.apple.com/forums/thread/804704)、[Forum 809806](https://developer.apple.com/forums/thread/809806) (2025–2026・検索結果の要約から)
- `TabRole` (`.search`) は iOS 18.0 から。iOS 27 で `.prominent` が増えた (検索と同じく右に分かれるタブ) — [Apple Docs: TabRole](https://developer.apple.com/documentation/swiftui/tabrole)、[Swift with Majid 2026-06-08](https://swiftwithmajid.com/2026/06/08/what-is-new-in-swiftui-after-wwdc26/)
- `tabBarMinimizeBehavior(.onScrollDown)` は iOS 26.0 から — [Apple Docs: tabBarMinimizeBehavior](https://developer.apple.com/documentation/swiftui/view/tabbarminimizebehavior(_:))
- ナビゲーションバーの縮み方は、WWDC26 で `toolbarMinimizeBehavior` として発表されたが、iOS 27 の正式版では `toolbarMinimizationBehavior` に置き換わった — [WWDC26 SwiftUI ガイド](https://developer.apple.com/wwdc26/guides/swiftui/)、[iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- iOS 27 SDK でビルドした app では、`TabView` の選択が隠れたタブを指すとクラッシュしうる — [iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- 独自の部品のガラス: `glassEffect(_:in:)` (既定は `Glass.regular` を Capsule で)、`.regular.tint(_:).interactive()`、`GlassEffectContainer(spacing:)` で近い形を溶け合わせる、`glassEffectUnion`、`glassEffectID` と `GlassEffectTransition` (`.matchedGeometry` / `.materialize`) で形を変える、標準のボタンは `.buttonStyle(.glass)`。Apple は「容器を作りすぎたり、容器の外で効果を多く使ったりすると性能が落ちる。同時に画面に出す効果を絞る」と書く — [Apple Docs: Applying Liquid Glass to custom views](https://developer.apple.com/documentation/swiftui/applying-liquid-glass-to-custom-views)
- iOS 27 は Liquid Glass の透明度を利用者が変えるつまみを足し、アクセシビリティの設定にも合わせる — [Apple Newsroom 2026-06-08](https://www.apple.com/eg/newsroom/2026/06/apple-aids-app-development-with-new-intelligence-frameworks-and-advanced-tools/)。SwiftUI はガラスの色味などの変更を自動で当てる — [Swift with Majid 2026-06-08](https://swiftwithmajid.com/2026/06/08/what-is-new-in-swiftui-after-wwdc26/)。Liquid Glass を使う app は再ビルドなしで多くの改善を受ける — [MacRumors 2026-06-10](https://macrumors.com/2026/06/10/how-liquid-glass-is-changing-in-ios-27)、[9to5Mac 2026-06-12](https://9to5mac.com/2026/06/12/ios-27-fixes-liquid-glass-and-not-just-with-a-slider/) (検索結果の要約から。どちらの記事の記述かは特定できていない)

**判定: 標準でそのまま作れる**。ただし帯とズームの組み合わせは、iOS 27 の実機で確かめてから頼る。

#### ズームの遷移

- `NavigationTransition.zoom(sourceID:in:)` と `matchedTransitionSource(id:in:)` は iOS 18.0 から — [Apple Docs: zoom(sourceID:in:)](https://developer.apple.com/documentation/swiftui/navigationtransition/zoom(sourceid:in:))
- fullScreenCover にも `.navigationTransition(_:)` を付けられる。iOS 27 で「fullScreenCover のズーム中に `@FocusState` を立てても、キーボードがズームと一緒に動かない」不具合が直った — [iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- 戻るスワイプを途中でやめると元の View が消える。iOS 18 では出ず、26.3、26.4 でも残ったとの報告 (FB21078443) — [Forum 796805](https://developer.apple.com/forums/thread/796805)、[Forum 807715](https://developer.apple.com/forums/thread/807715) (2025–2026・検索結果の要約から)
- 回避の報告: `sourceID` を項目の識別子と合わせると直った。`matchedTransitionSource` を外すと消えないが、元の絵とつながらない — [Forum 810944](https://developer.apple.com/forums/thread/810944)、[Forum 796279](https://developer.apple.com/forums/thread/796279) (検索結果の要約から)
- fullScreenCover のズームで、元の行を消すと明るい表示のときだけ黒く光る (26.1)。タブの並びが変わるとズームの fullScreenCover が閉じてクラッシュする — [Forum 806833](https://developer.apple.com/forums/thread/806833)、[Forum 852844](https://developer.apple.com/forums/thread/852844) (検索結果の要約から)
- iOS 27 で `.navigationTransition(.crossFade)` が増えた。遷移を自分で組むことは今もできず、用意されたものから選ぶだけ — [Swift with Majid 2026-06-08](https://swiftwithmajid.com/2026/06/08/what-is-new-in-swiftui-after-wwdc26/)

**判定: 標準でそのまま作れる** (ボタンやアルバムの表紙からのズーム)。ズーム以外の独自の遷移は UIKit が要る。

#### 自前のカメラ

- Apple の見本 AVCam は iOS 27 / Xcode 27 向けに更新され、iOS 26 以降の実機で動く。SwiftUI と Swift の並行処理で作り、撮影は actor の `CaptureService` が受け持つ (main thread を止めないため) — [Apple Docs: AVCam](https://developer.apple.com/documentation/avfoundation/avcam-building-a-camera-app)
- プレビューは「SwiftUI は layer を直接使えない」ため、`AVCaptureVideoPreviewLayer` を載せた UIView の子クラスを `UIViewRepresentable` で包む。撮影の delegate は `withCheckedThrowingContinuation` で async に変える — [Apple Docs: AVCam](https://developer.apple.com/documentation/avfoundation/avcam-building-a-camera-app)
- AVCam は LockedCameraCapture を採り、ロック画面、コントロールセンター、アクションボタン、カメラコントロールから起動できる。撮影拡張とコントロールの拡張の 2 つのターゲットを足している — [Apple Docs: AVCam](https://developer.apple.com/documentation/avfoundation/avcam-building-a-camera-app)
- WWDC26 #303「素早く起動するカメラ app」: プレビューを先に出し、`AVCaptureSession` は main thread の外で作る。Deferred Start (iOS 26 以降) で起動が約 2 倍速くなった例。`isResponsiveCaptureEnabled`、`systemPressureState`、iOS 27 の `AVProVideoStorage` — [WWDC26 #303](https://developer.apple.com/videos/play/wwdc2026/303/)
- WWDC26 #304: 24MP・48MP の撮影、deferred photo processing — [WWDC26 #304](https://developer.apple.com/videos/play/wwdc2026/304) (検索結果の要約から)

**判定: 作れるが手間 (UIKit などが要る)**。UIView を 1 つ包み、AVFoundation を直接扱う。Apple の見本がそのまま土台になる。

#### 埋め込みの写真選び、PhotoKit、写真の位置

- `PhotosPicker` に `.photosPickerStyle(.inline)` を付けると画面に埋め込める (iOS 17 から)。別のプロセスで描かれ、選んだものだけが app に渡る。Apple は「写真ライブラリへのアクセスを求める必要はない」と言う。初めて出すと、選んだ写真だけを渡すという説明が自動で出る。`.photosPickerAccessoryVisibility`、`.photosPickerDisabledCapabilities`、選択を逐次受ける `.continuous` がある — [WWDC23 #10107](https://developer.apple.com/videos/play/wwdc2023/10107/) (2023・古い可能性。API は現行)、[Apple Docs: photosPickerStyle](https://developer.apple.com/documentation/swiftui/view/photospickerstyle(_:))
- PhotoKit の全アクセス (PHAsset) は従来どおり。iOS 27 で `PHAsset.addedDate` が nil を返す問題が直り、`PHAssetResource.originalFilename` は nullable の `filename` に置き換わった — [iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- 写真の位置: 許可なしの写真選びでは PHAsset が取れない。`loadFileRepresentation` で元のファイルを受け、ImageIO の `CGImageSourceCopyPropertiesAtIndex` で EXIF を読む方法が案内されている。iOS 17 で GPS が読めなかった報告もある — [Forum 660696](https://developer.apple.com/forums/thread/660696)、[Forum 742766](https://developer.apple.com/forums/thread/742766) (古い可能性・検索結果の要約から)

**判定: 埋め込みの写真選びは標準でそのまま作れる。写真の位置は作れるが手間** (全アクセスを求めるか、EXIF を読む。実機で確かめる)。

#### コントロール、アクションボタン、ロックしたまま撮る撮影拡張

- WidgetKit のコントロールから撮影拡張を開く。利用者がコントロールを、コントロールセンター、ロック画面、アクションボタンに置く。`CameraCaptureIntent` を app、コントロール、撮影拡張の 3 つのターゲットに入れる。`appContext` で 4KB まで状態を渡せる — [Apple Docs: Creating a camera experience for the Lock Screen](https://developer.apple.com/documentation/lockedcameracapture/creating-a-camera-experience-for-the-lock-screen)
- 撮影拡張の制約: 通信できない。App Group の共有コンテナを読み書きできない。止まると拡張の領域は消える。`AVCaptureEventInteraction` を使うカメラの画面がない、またはカメラの許可を求めていないと、起動してすぐ終了させられる — 同上
- 撮ったものは `sessionContentURL` か PhotoKit に保存し、app 側は `LockedCameraCaptureManager.shared.sessionContentUpdates` で受け取る。`openApplication(for:)` で app を開く (端末の認証が要る)。テンプレートは `UIImagePickerController` を `UIViewControllerRepresentable` で包む — 同上
- 開発者の報告: `AVCaptureSession` の撮影拡張が約 10 秒で閉じ、`UIImagePickerController` で直った。ロック画面から起動しない — [Forum 756842](https://developer.apple.com/forums/thread/756842)、[Forum 803667](https://developer.apple.com/forums/thread/803667) (2024–2025・古い可能性)

**判定: コントロールとアクションボタンからアプリのカメラを開くのは標準でそのまま作れる。ロックしたまま撮る撮影拡張は作れるが手間 (UIKit などが要る)**。

#### ウィジェット、ライブアクティビティ

- ライブアクティビティの画面は WidgetKit で作る (widget extension を足す)。更新は ActivityKit か push 通知。iOS 27 では Dynamic Island が縦横どちらでも出て、横向きでより多く見せる新しい形が増えた。充電中の StandBy にも出る — [WWDC26 #223](https://developer.apple.com/videos/play/wwdc2026/223/) (検索結果の要約から)
- 前回の調査で一次情報に照らしたこと: 動くのは 8 時間まで、そのあとロック画面に最長 4 時間。データは 4KB まで — [前回の調査](../2026-11-28/platform.md)、[Apple Docs: Live Activities](https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities)

**判定: 標準でそのまま作れる**。

#### Siri、App Intents、Spotlight

- iOS 27: App Schemas に合わせたエンティティを Siri が理解する。画面の内容の理解 (onscreen awareness)、semantic index、構造化された検索、app の中の検索 — [WWDC26 #240](https://developer.apple.com/videos/play/wwdc2026/240/)、[WWDC26 #343](https://developer.apple.com/videos/play/wwdc2026/343/) (検索結果の要約から)
- App Intents で、Siri の個人の文脈、app の操作、画面の理解につながる — [Apple Newsroom 2026-06-08](https://www.apple.com/eg/newsroom/2026/06/apple-aids-app-development-with-new-intelligence-frameworks-and-advanced-tools/)
- 既知の問題: `SpotlightSearchTool` を端末のモデルで既定の設定のまま使うと、道具の説明だけで文脈の上限を超える。`.focused()` の設定を使う。`@AppEntity(schema: .photos.asset)` が 27 SDK でコンパイルできなくなることがある — [iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)

**判定: 標準でそのまま作れる**。

#### Journaling Suggestions

- `JournalingSuggestionsPicker` は iOS 17.2 から。entitlement が要る — [Apple Docs: Journaling Suggestions](https://developer.apple.com/documentation/journalingsuggestions)
- 前回の調査で一次情報に照らしたこと: entitlement は Xcode で付けられ、申請制ではない。写真の候補で渡るのは画像と日時だけで、位置はない — [前回の調査](../2026-11-28/platform.md)、[Apple Docs: JournalingSuggestion.Photo](https://developer.apple.com/documentation/journalingsuggestions/journalingsuggestion/photo)

**判定: 標準でそのまま作れる** (渡る情報は限られる)。

#### Foundation Models (端末のモデル、画像入力、Private Cloud Compute)

- iOS 27 の Foundation Models は 1 つの Swift の API で、画像を受ける端末のモデル、サーバーのモデル、Claude・Gemini など言語モデルのプロトコルを満たすほかのモデルを扱える。Gemini を基にした次の Apple Foundation Models を Private Cloud Compute (PCC) で使える。Small Business Program で初回ダウンロードが 200 万未満の app は、PCC の API の費用がかからない — [Apple Newsroom 2026-06-08](https://www.apple.com/eg/newsroom/2026/06/apple-aids-app-development-with-new-intelligence-frameworks-and-advanced-tools/)
- 画像入力: `Attachment` で `CGImage`、`CIImage`、`CVPixelBuffer`、画像の URL を渡す。拡大縮小と色の変換は framework がやる。`@Generable` の enum で分類させられる。Vision の `OCRTool` と `BarcodeReaderTool` をセッションに足せる。独自の道具は `ImageReference` で画像を受ける。「まず端末のモデルで解析し、足りなければ `PrivateCloudComputeLanguageModel` へ」と Apple は書く — [Apple Docs: Analyzing images with multimodal prompting](https://developer.apple.com/documentation/foundationmodels/analyzing-images-with-multimodal-prompting)
- 画像も文章と同じ文脈の枠を使う。使ったトークン数は `response.usage.input.totalTokenCount`、枠の大きさは `contextSize` で取れる — [Classmethod 2026-09-15](https://dev.classmethod.jp/articles/afm3-image/)
- `PrivateCloudComputeLanguageModel` は iOS 27.0 から。セッションを作る 1 行を変えるだけで使える。使うには条件を満たし、管理された entitlement を申請する。`quotaUsage`、`contextSize`、`supportedLanguages` がある — [Apple Docs: PrivateCloudComputeLanguageModel](https://developer.apple.com/documentation/foundationmodels/privatecloudcomputelanguagemodel)
- iOS 27 の修正: PCC がシミュレータで動かない、道具の呼び出しが多すぎる、など — [iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- 使うには Apple Intelligence の対応端末が要る — [Apple Docs: Foundation Models](https://developer.apple.com/documentation/foundationmodels)。対応端末は iPhone 15 Pro、iPhone 16 以降 — [Apple Support 121115](https://support.apple.com/en-us/121115)。端末の言語が対応言語でないと使えない報告 — [Forum 805378](https://developer.apple.com/forums/thread/805378)。日本語は Apple Intelligence の対応言語 — [Apple Newsroom 2025-11](https://www.apple.com/hk/en/newsroom/2025/11/apple-intelligence-expands-to-new-languages-including-traditional-chinese/) (検索結果の要約から)

**判定: 標準でそのまま作れる** (対応端末と言語の条件がある。PCC は申請)。

#### 文字認識 (Vision) と日本語の縦書き

- `RecognizeDocumentsRequest` は iOS 26 から。文書の構造 (文字のまとまり、バーコード) を取る。26 言語。日本語が入るか、縦書きに効くかを確かめた一次情報は見つからなかった — [Apple Docs: RecognizeDocumentsRequest](https://developer.apple.com/documentation/vision/recognizedocumentsrequest)、[WWDC25 #272](https://developer.apple.com/videos/play/wwdc2025/272/) (2025)
- 古い `VNRecognizeTextRequest` では縦書きが読めない報告。DTS は日本語だけを指定して試すよう案内した。VisionKit の `ImageAnalyzer` は縦書きを読めた、という開発者の報告 — [Forum 772972](https://developer.apple.com/forums/thread/772972) (2025・検索結果の要約から)
- iOS 27 で `RecognizedText` が行を落とす報告 — [Forum 845452](https://developer.apple.com/forums/thread/845452) (検索結果の要約から)

**判定: 作れるが手間** (縦書き・毛筆は実機で確かめる。Foundation Models の画像入力や `OCRTool` と組み合わせる余地はある)。

#### Visual Intelligence

- iOS 26.0 から。`.visualIntelligence.semanticContentSearch` の schema。`IntentValueQuery` の `values(for:)` が `SemanticContentDescriptor` (`pixelBuffer`、`labels`) を受け、App Entity を返す — [Apple Docs: Visual Intelligence](https://developer.apple.com/documentation/visualintelligence)、[Apple Docs: semanticContentSearch](https://developer.apple.com/documentation/appintents/assistantschemas/visualintelligenceintent/semanticcontentsearch)、[WWDC26 #297](https://developer.apple.com/videos/play/wwdc2026/297) (検索結果の要約から)

**判定: 標準でそのまま作れる**。

#### 地図: MapKit と MapLibre

- MapKit for SwiftUI の `MapStyle` は `standard`、`hybrid`、`imagery` の 3 つ。設定は高さ (elevation)、強調 (emphasis)、POI、交通だけで、色や style の JSON を渡す口はない — [Apple Docs: MapStyle](https://developer.apple.com/documentation/mapkit/mapstyle)
- `MKMapView` の色相を回して暗くしてよいか (審査に通るか) という開発者の質問がある — [Forum 733493](https://developer.apple.com/forums/thread/733493) (2023・古い可能性)
- iOS 27 の Apple Maps の新しい 3D 表示を app で使えるかは、開発者が質問しているが答えは見当たらない — [Forum 840376](https://developer.apple.com/forums/thread/840376) (検索結果の要約から)
- MapLibre Native iOS は UIKit で、SwiftUI では包む必要がある。宣言的な wrapper の MapLibreSwiftUI がある。BSD 2-Clause — [MapLibre Native README](https://github.com/maplibre/maplibre-native)
- MapLibreSwiftUI (Stadia Maps が始め、MapLibre の公式のプロジェクトに移った) は、独自の layer、state と結んだカメラ、ジェスチャーを扱える — [Stadia Maps](https://stadiamaps.com/blog/maplibre-swiftui-dsl/)。2026-02 に iOS 26 と新しい SwiftSyntax に対応し、style の property の binding が増えた — [MapLibre Newsletter 2026-02](https://maplibre.org/news/2026-03-03-maplibre-newsletter-february-2026/) (検索結果の要約から)

**判定: MapKit で紙の色の地図は作れない・とても難しい。MapLibre なら作れるが手間** (UIKit の wrapper か MapLibreSwiftUI。地図のタイルと style を自分で用意する)。

#### 文字: 日本語の改行、ヒラギノ、Dynamic Type、独自の書体

- 独自の書体は `Font.custom(_:size:relativeTo:)` で Dynamic Type に合わせて伸びる。余白は `@ScaledMetric` で伸ばす。`.environment(\.dynamicTypeSize, .accessibility2)` で大きな文字を確かめる。SwiftUI は太字・斜体を合成しない — [Apple Docs: Applying custom fonts to text](https://developer.apple.com/documentation/swiftui/applying-custom-fonts-to-text)
- iOS 26 で行の高さを決める `lineHeight(_:)` (`.loose`、`.tight` など) が増えた — [Nil Coalescing](https://nilcoalescing.com/blog/AdjustingLineHeightInSwiftUIOniOS26/)、[Apple Docs: lineHeight](https://developer.apple.com/documentation/swiftui/view/lineheight(_:))
- iOS 27 SDK: 選択できる `Text` がシステムの選択の UI を使う。選択できる `Text` でも独自の `TextRenderer` が効く — [iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- SwiftUI の `Text` で日本語が単語の途中で折れる (「イノベーシ / ョン」)、行頭に句読点が来る、という報告。回避は Word Joiner (U+2060) と Zero Width Space (U+200B) を入れるか、BudouX の Swift 版 — [Classmethod 2023-12-05](https://dev.classmethod.jp/articles/japanese-line-breaks-in-swiftui) (2023・古い可能性)、[Zenn: BudouXText](https://zenn.dev/treastrain/articles/4e50cec3eac68b)
- iOS 17 で日本語などの改行が改善された — [WWDC23 #10058 のノート](https://www.wwdcnotes.com/notes/wwdc23/10058/) (2023・第三者のまとめ)
- UIKit には `UILabel.lineBreakStrategy` と `NSParagraphStyle.lineBreakStrategy` がある — [Apple Docs: lineBreakStrategy](https://developer.apple.com/documentation/uikit/uilabel/linebreakstrategy)。SwiftUI の `Text` に同じものがあるという一次情報は見つからなかった

**判定: 作れるが手間 (UIKit などが要る)**。書体と Dynamic Type は標準。日本語の折り返しを細かく決めるには、区切りを入れるか UIKit の文字の部品を包む。

#### 判子・図形・押した感触・触覚

- `sensoryFeedback(_:trigger:)` は iOS 17 から。値が変わったときに触覚を鳴らす — [Apple Docs: sensoryFeedback](https://developer.apple.com/documentation/swiftui/view/sensoryfeedback(_:trigger:))
- SF Symbols 7 (WWDC25) で、筆の動きのような Draw On / Draw Off、進み具合を見せる Variable Draw が入った — [WWDC25 #337](https://developer.apple.com/videos/play/wwdc2025/337/) (2025・検索結果の要約から)
- iOS 27 で `GeometryProxy.concentricCornerRadii` が入り、容器の角と同心の角を描ける — [iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)

**判定: 標準でそのまま作れる**。

#### 大量の写真の格子

- `LazyVGrid` は要るときに子を作る。Apple は「`Grid` が重いと計測で分かったときだけ lazy を使う」と書く — [Apple Docs: LazyVGrid](https://developer.apple.com/documentation/swiftui/lazyvgrid)
- WWDC25: macOS で 10 万件を超える List の読み込みが 6 倍速くなり、更新は最大 16 倍。すべての OS で改善があるが、iOS の数値は出ていない — [WWDC25 #256](https://developer.apple.com/videos/play/wwdc2025/256/) (2025・検索結果の要約から)
- 開発者の報告: PhotoKit と `LazyVGrid` でメモリを多く使う。原因は格子より、画像の縮小と cache の設計だという意見が多い — [Forum 700467](https://developer.apple.com/forums/thread/700467)、[CodeWithChris](https://codewithchris.com/photo-gallery-app-swiftui-part-2/) (古い可能性・検索結果の要約から)
- iOS 27 で、並べ替え (`reorderable()`、`reorderContainer(for:)`) と横スワイプの操作 (`swipeActionsContainer`) が List 以外 (`LazyVGrid`、`ScrollView` など) でも同じコードで使える — [WWDC26 SwiftUI ガイド](https://developer.apple.com/wwdc26/guides/swiftui/)、[Swift with Majid 2026-06-08](https://swiftwithmajid.com/2026/06/08/what-is-new-in-swiftui-after-wwdc26/)

**判定: 標準でそのまま作れる** (縮小画像と cache の設計が要る。計測して重ければ `UICollectionView` を包む)。

#### 端末内の保存と同期 (SwiftData、GRDB / SQLiteData)

- SwiftData の CloudKit は private database だけで、CloudKit の共有に対応しない、という回答 — [Forum 794600](https://developer.apple.com/forums/thread/794600?answerId=851024022) (2025・検索結果の要約から)
- iOS 26 のあと SwiftData と CloudKit の同期が止まる・不安定になる報告が続いた — [Forum 809311](https://developer.apple.com/forums/thread/809311)、[Forum 798951](https://developer.apple.com/forums/thread/798951) (検索結果の要約から)
- iOS 27 で、背景の actor で保存したときの `@Query` のデッドロックが直った — [iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- SQLiteData 1.0 (Point-Free、2025-09-18): GRDB の上に作った SwiftData の代わり。`@Table` で struct を型にし、`@FetchAll` などで SwiftUI と `@Observable` を更新する。CloudKit の同期と、ほかの人との共有に対応 — [Swift Forums](https://forums.swift.org/t/sqlitedata-1-0-an-alternative-to-swiftdata-with-cloudkit-sync-and-sharing/82211)。1.5.1 まで出ている — [newreleases.io](https://newreleases.io/project/github/pointfreeco/sqlite-data/release/1.5.1)

**判定: 端末内の保存は標準でそのまま作れる。同期と友だちは作れるが手間**。

### Inferences

- HINAMI で UIKit を包むのは、カメラのプレビュー (UIView 1 つ)、撮影拡張 (テンプレートが UIKit)、MapLibre の地図、日本語の改行を詰めたい箇所、の数か所で済む見込み。画面の大半は SwiftUI で書ける
- 「いまの食事の帯」は `tabViewBottomAccessory` そのもので、帯が縮んだときの形も `TabViewBottomAccessoryPlacement` で出し分けられる。ただし帯から fullScreenCover へのズームは、26.x で壊れたり直ったりした組み合わせなので、iOS 27 で早めに試作して確かめるのが安全
- 紙の色の地図を MapKit で作れないのは、Swift でも Expo でも同じ制約 (Apple の地図を使う限り)。紙の色にこだわるなら、どちらの技術でも MapLibre などの別の地図が要る
- 友だちの機能は、家族や友だちの間でデータを渡すので、SwiftData の CloudKit (共有に対応しない) では足りない。SQLiteData の CloudKit 共有か、自前のサーバーが要る。これは Swift にしても Expo にしても同じ論点
- Canvas、`Shape`、`keyframeAnimator`、ボタンの押下の状態 (`ButtonStyle.Configuration.isPressed`) で判子や押した感触を作るのは SwiftUI の基本の範囲と考えるが、この調査では一次情報を開いていない
- SwiftUI の system font は、日本語をヒラギノで描く (OS の既定)。一次情報では確かめていない

### Gaps

- `RecognizeDocumentsRequest` が日本語の縦書きや毛筆のラベルを読めるか。一次情報がなく、実機で試すしかない
- PhotosPicker で受けた写真に、GPS の EXIF が残るかどうか (OS の版、利用者の設定で変わるか)
- iOS 27 で `tabViewBottomAccessory` とズームの遷移の不具合がどこまで直ったか。iOS 27 の release notes に、これらの項目は見当たらなかった
- SwiftUI の `Text` の日本語の改行が iOS 26/27 でどう振る舞うか (文節で折るか)。2026 年の検証記事が見つからなかった
- WidgetKit のコントロールの iOS 27 での変更点は、資料を見つけられなかった
- SF Symbols 8 (WWDC26) の中身は確かめられなかった

## 2. 2026 年末の SwiftUI の弱いところ、要る最低の iOS、UIKit の橋渡しの量

### Takeaway

2026 年末の SwiftUI の弱いところは、新しい部品の不具合 (帯、ズーム、キーボード)、遷移を自分で組めないこと、文字の編集と細かな組版、地図の色、の 4 つ。最低の iOS は、Liquid Glass の API (帯、縮むタブバー、ガラス) を使うなら iOS 26。iOS 27 の機能 (画像入力、PCC など) は `if #available` で分ける形になる。デザインの凝った app でも UIKit の包みは部品単位で、画面単位にはならない、という見方が多いが、数字で示した資料はない。

### Cited Findings

- 遷移を自分で組めない。用意されたもの (zoom、crossFade、automatic) から選ぶだけ — [Swift with Majid 2026-06-08](https://swiftwithmajid.com/2026/06/08/what-is-new-in-swiftui-after-wwdc26/)
- キーボードまわり (iOS 26): toolbar の中の `TextField` で `@FocusState` が外れない、`.keyboard` の toolbar の余白がおかしい、26.1 で `.keyboard` の toolbar の項目が読み上げと UI テストから見えない、初めて focus したとき `TextField` の高さが縮む、iOS 27 でキーボードの toolbar が下の操作を塞ぐ — [Forum 797948](https://developer.apple.com/forums/thread/797948)、[Forum 799692](https://developer.apple.com/forums/thread/799692)、[Forum 807529](https://developer.apple.com/forums/thread/807529)、[Forum 806828](https://developer.apple.com/forums/thread/806828)、[Forum 846059](https://developer.apple.com/forums/thread/846059) (検索結果の要約から)
- 文字の編集: Mac の SwiftUI の app で、Journal の「元に戻す」が単語ではなく文ごと消える、と John Gruber が指摘。iOS の Journal にも同じ問題があると書く。主な批判は Mac の app について — [Daring Fireball 2026-06-07](https://daringfireball.net/2026/06/swiftui_only_makes_it_easy_to_develop_bad_apps)
- SwiftUI と UIKit の機能の差と、文書が framework ごとに分かれていて探しにくい、という指摘 — [Jordan Morgan 2022-11-23](https://www.swiftjectivec.com/the-real-challenge-with-swiftui) (2022・古い可能性)
- 新しい部品の不具合: 帯とズームは上の 1 の項目を参照 (iOS 26.0 から 26.4 まで報告が続いた)
- iOS の版で分けるもの: 帯、縮むタブバー、ガラス、Visual Intelligence は iOS 26.0 から — [Apple Docs: tabViewBottomAccessory](https://developer.apple.com/documentation/swiftui/view/tabviewbottomaccessory(content:))、[Apple Docs: Visual Intelligence](https://developer.apple.com/documentation/visualintelligence)。帯の出し入れの `isEnabled:` は 26.2 以降 (DTS の案内。レビューで 26.1 から直した) — [Forum 806373](https://developer.apple.com/forums/thread/806373)。PCC は iOS 27.0 から — [Apple Docs](https://developer.apple.com/documentation/foundationmodels/privatecloudcomputelanguagemodel)
- 逆に古い OS へ戻して使えるものもある: Xcode 27 の新しい `@State` (macro) は iOS 17 世代の OS まで効く。項目を結ぶ新しい `alert` と `confirmationDialog` は iOS 15 から使える — [iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- iOS 26 の普及: 2026-06-07 の Apple の数字で、直近 4 年の iPhone の 86% が iOS 26。2026-02 は 74% — [MacRumors 2026-06-09](https://www.macrumors.com/2026/06/09/ios-26-adoption-stats-wwdc/)、[9to5Mac 2026-02-13](https://9to5mac.com/2026/02/13/apple-announces-ios-26-usage-numbers-heres-how-they-compare/)
- 2026-04-28 から、App Store Connect に上げる app は Xcode 26 以降と iOS 26 SDK 以降でビルドする — [Apple: Upcoming requirements](https://developer.apple.com/news/upcoming-requirements/)
- iOS 27 SDK の要件: 起動画面が必須。scene ベースの life cycle を採らない app は起動しない — [iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- UIKit の橋渡しの実例 (一次情報): カメラのプレビューは `UIViewRepresentable` — [AVCam](https://developer.apple.com/documentation/avfoundation/avcam-building-a-camera-app)。撮影拡張のテンプレートは `UIViewControllerRepresentable` — [LockedCameraCapture](https://developer.apple.com/documentation/lockedcameracapture/creating-a-camera-experience-for-the-lock-screen)。MapLibre は UIKit — [MapLibre Native README](https://github.com/maplibre/maplibre-native)
- Xcode 27 には、Apple が作った「UIKit の大きさの変化」や「アクセシビリティ」向けの専門のエージェントが入っている — [Xcode 27 Release Notes](https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes)

### Inferences

- PHASE 1 (作り手と家族、TestFlight) の最低は iOS 26 が妥当に見える。Liquid Glass の帯と縮むタブバーを使う設計なので、それより下げる理由が薄い。iOS 27 の機能は `if #available(iOS 27, *)` で分ける
- 家族の端末が Apple Intelligence に対応しない (iPhone 15 Pro より前) と、Foundation Models の機能はその端末で使えない。これは Swift でも Expo でも同じ
- 「新しい部品の不具合」は、ネイティブで早く採れることの裏返し。iOS 26 の帯とズームは、出てから半年以上、point release ごとに挙動が揺れた
- 画面の多くは SwiftUI で済み、UIKit を包むのは 1 の Inferences の数か所。HINAMI の今のモック (約 4.2 万行) の規模感で、UIKit の部分は全体のごく一部にとどまると見る

### Gaps

- デザインの凝った iOS app で、UIKit の包みがどれくらいの割合になるかを数字で示した 2026 年の記事は見つからなかった
- iOS 26 に上げられない iPhone の機種 (家族の端末が対象外になるか) は確かめていない
- List や `NavigationStack` の性能・不具合を 2026 年の iOS 27 で測った資料は見つからなかった

## 3. 一人の開発者と AI エージェントの作業の流れ

### Takeaway

Xcode 26.3 (2026-02) から、Claude Agent SDK と Codex が Xcode の中で動き、Xcode の機能が MCP で外に開かれた。Claude Code からも `xcrun mcpbridge` で build、test、preview の画像化を使える。Xcode 27 では、preview を明暗・向き・文字の大きさごとに描く道具、シミュレータを起動して触る道具、debugger の道具が増え、Xcode でワークスペースを開かずに使える MCP server の試験版も出た。「全画面を明暗と文字の大きさで並べる」ことは、Xcode の preview の変化の一覧と snapshot test で作れる。弱いのは、モデルの知識が新しい API に追いつかないことと、Swift 6 の並行処理の厳しさ。web で動かないので、スマホのブラウザで見る今の流れはそのまま使えない。

### Cited Findings

**Xcode とエージェント**

- Xcode 26.3 (RC は 2026-02-03) は Claude Agent SDK を組み込み、Claude Code と同じ仕組み (subagent、背景の作業、plugin) が Xcode の中で動く。Claude は Xcode の Previews を取り込んで画面を見て、直せる。Xcode の機能は MCP で開かれ、Claude Code から CLI のまま Previews を取れる。それまでの Xcode 26 の Claude は、1 回ずつのやりとりだけだった — [Anthropic 2026-02-03](https://www.anthropic.com/news/apple-xcode-claude-agent-sdk)
- 外のエージェントをつなぐ手順: Xcode の設定の Intelligence で「Allow External Agents to Use Xcode Tools」を有効にし、`claude mcp add --transport stdio xcode -- xcrun mcpbridge` を実行する。先に Xcode でプロジェクトを開いておく — [Apple Docs: Giving external agents access to Xcode](https://developer.apple.com/documentation/xcode/giving-external-agents-access-to-xcode)
- 26.3 では、新しいエージェントのプロセスがつなぐたびに許可のダイアログが出る、という報告 — [dev.to](https://dev.to/arshtechpro/xcode-263-use-ai-agents-from-cursor-claude-code-beyond-4dmi) (検索結果の要約から)
- Xcode 27 の Coding Intelligence: Gemini と Antigravity が加わった。計画を Markdown で出して承認してから進める。Preview Snapshot の MCP の道具が、明暗、縦横、文字の大きさの変化を描き、ウィジェットのタイムラインとライブアクティビティの状態も描ける。エージェントがシミュレータを起動し、app を入れて起動し、タッチを送り、画面を撮れる。debugger、scheme、build settings、entitlements、Info.plist を扱う道具。String Catalog の翻訳の道具。plugin で skill、MCP、Agent Client Protocol (ACP) のエージェントを足せる。エージェントのファイル操作を見張る安全の層 — [Xcode 27 Release Notes](https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes)
- Xcode 27 beta 5 から、Xcode のワークスペースを開かずに動く MCP server の試験版 (`sudo xcrun mcp-server enable`)。署名されたエージェントに、ディレクトリの中のプロジェクトを長く使う許可を与えられる。試験版なので、設定によっては動かない — 同上
- Xcode 27.2 で、JSON の project 形式 (`.xcproj`) が使える。読みやすく、merge しやすく、「コーディングエージェントが編集しやすい」 — [Xcode 27.2 Release Notes](https://developer.apple.com/documentation/xcode-release-notes/xcode-27_2-release-notes)
- WWDC26 #259: エージェントの基の知識は最新の framework に追いつかないことがあり、Xcode は Apple Document Search を自動で呼んで最新の文書を引く — [WWDC26 #259](https://developer.apple.com/videos/play/wwdc2026/259/)
- Xcode 27 には SwiftUI の skill (「SwiftUI Specialist」と「What's New in SwiftUI」) が入っている — [Swift with Majid 2026-06-08](https://swiftwithmajid.com/2026/06/08/what-is-new-in-swiftui-after-wwdc26/)、[WWDC26 SwiftUI ガイド](https://developer.apple.com/wwdc26/guides/swiftui/)
- 作者の体験 (Codex と Claude Code を Xcode 26.3 で): Xcode の Codex は新しく入れ直したのと同じで、skill を何か所にも置き直す手間がある。`AGENTS.md` はそのまま効く — [Jordan Morgan 2026-02-04](https://swiftjectivec.com/Agentic-Coding-Codex-Claude-Code-in-Xcode/)

**全画面の一覧 (今の `/gallery` の代わり)**

- Xcode 27 の Previews: `#Preview(arguments:)` で引数ごとに preview を格子で並べる。大きさを自由に変える Resizable Canvas。別の言語で見る。コントラストの強弱、操作部品の枠の有無を切り替える。All Variants の表示がある。`PreviewProvider` は非推奨。`#Preview` の中は main actor で動く — [Xcode 27 Release Notes](https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes)
- swift-snapshot-testing は Swift Testing に対応 (`@Suite(.snapshots(record: .failed))`)。基準の画像を撮ったのと同じシミュレータで比べる必要がある — [GitHub: swift-snapshot-testing](https://github.com/pointfreeco/swift-snapshot-testing)
- swift-snapshot-testing は Liquid Glass を描かない、という第三者の報告がある (未確認。レビューで補った) — [Classmethod (2026-02-12)](https://dev.classmethod.jp/en/articles/swift-snapshot-testing/)
- Prefire は preview から snapshot test を作る (Prefire 5.4.0 以降と swift-snapshot-testing 1.18.0 以降) — [Prefire](https://github.com/BarredEwe/Prefire) (検索結果の要約から)
- SnapshotPreviews (Emerge) は、preview を明暗や Dynamic Type の組み合わせで撮れる — [Emerge Docs](https://docs.emergetools.com/docs/ios-snapshots) (検索結果の要約から)
- Xcode 27 のテスト: app が対応する向き、言語、明暗のすべての組み合わせで回す launch test の雛形。VoiceOver を UI テストで確かめる `XCUIVoiceOverService`。`swift test` の繰り返し実行 — [Xcode 27 Release Notes](https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes)

**hot reload**

- InjectionNext (InjectionIII の後継) は動いている app の関数を差し替える。SwiftUI では View に `.enableInjection()` などの小さな変更が要る。1.5.4 が 2026-04-01 に出た — [Swift Package Registry: InjectionNext](https://swiftpackageregistry.com/johnno1962/InjectionNext)、[InjectionIII README](https://github.com/johnno1962/InjectionIII) (検索結果の要約から)

**AI が書く SwiftUI の質と、Swift 6 の並行処理**

- エージェントがよくする誤り: 引数 1 つの古い `onChange()`、二重の `ScrollView`、`onAppear` と `onChange` に散らばる重複した state の同期。「今のモデルが学習したときには、いくつもの新しい API がまだなかった」。SwiftLee の skill 5.0.0 は Xcode 27 / SDK 27 で確かめ、`@State` の macro、項目を結ぶ alert、Document の protocol、`UIScreen.main` を使わない layout を案内する — [SwiftLee 2026-09-14](https://www.avanderlee.com/ai-development/swiftui-agent-skill-build-better-views-with-ai/)
- Paul Hudson の SwiftUI Pro skill (MIT): Claude Code、Codex、Gemini 向け。非推奨の API (`foregroundColor`、`cornerRadius`、`NavigationView`) を避けさせる。iOS 26 以降、Swift 6.2 以降を対象 — [GitHub: twostraws/SwiftUI-Agent-Skill](https://github.com/twostraws/SwiftUI-Agent-Skill) (検索結果の要約から)
- Xcode 26 の新しいプロジェクトは、既定の isolation が MainActor で、Approachable Concurrency も有効 — [Donny Wals](https://www.donnywals.com/setting-default-actor-isolation-in-xcode-26/) (2025)。beta で isolation のエラーが急に増えた、MainActor の既定が Sendable とぶつかる、という報告 — [Swift Forums: Explosion of Isolation Violations](https://forums.swift.org/t/explosion-of-isolation-violations-in-xcode-26-beta-6/81696)、[Swift Forums: MainActor conflicts with Sendable](https://forums.swift.org/t/default-actor-isolation-mainactor-conflicts-with-sendable/87819) (検索結果の要約から)
- Xcode 27 の `@State` の macro 化で、宣言に初期値を書いて init でも代入する書き方などがコンパイルできなくなった。`DocumentReader` などは `nonisolated` ではなく `@concurrent` を使う — [iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- Swift 6.4 (Xcode 27): 警告を狙って抑える仕組み、`anyAppleOS` のような簡単な availability の書き方、診断の改善 — [Apple Newsroom 2026-06-08](https://www.apple.com/eg/newsroom/2026/06/apple-aids-app-development-with-new-intelligence-frameworks-and-advanced-tools/)

### Inferences

- Claude Code を中心にする今の流れは、Swift でも保てる。`xcrun mcpbridge` (または Xcode 27 の `xcrun mcp-server`) で build、test、preview の画像化をエージェントに任せられ、エージェントが preview の画像を見て直す流れは、今の `/gallery` を見て直す流れに近い
- ただし、今の「HTML を作り、スマホのブラウザで見る」流れはなくなる。画面を見るのは Xcode の canvas、シミュレータ、実機 (TestFlight か直接の install) になる
- `/gallery` に当たるのは、(a) Xcode の preview の変化の一覧と `#Preview(arguments:)`、(b) snapshot test で明暗・文字の大きさの画像を書き出して並べる、(c) app の中に debug 用の一覧の画面を作る、の 3 つ。(b) の画像を HTML に並べれば、スマホのブラウザで見る形も作れる。ただしどれも動かない画像で、触れない (今の web のモックは押して動かせる)
- Xcode の MCP の道具のうち、build、test、シミュレータの起動、タッチ、画面の撮影は、Expo が生成する `ios/` のプロジェクトでも使える。SwiftUI に限られるのは Preview の描画だけ (レビューで補った)
- AI が書く SwiftUI は、iOS 26/27 の新しい API ほど誤りやすい。skill (Xcode に入っているもの、SwiftLee、Paul Hudson) と Apple Document Search で補う前提になる。Swift 6 の並行処理は、MainActor を既定にした新規のプロジェクトなら、摩擦はかなり減る
- Xcode 27 は macOS Tahoe 26.6 以降と Apple silicon が要る。開発に使う Mac がこの条件を満たすかを先に確かめる

### Gaps

- 「Swift Assist」という名前は 2026 年の資料に出てこなかった。Xcode 26 以降は「coding intelligence / coding assistant」とエージェントに置き換わったと見られるが、一次情報で確かめていない
- InjectionNext が Xcode 27 で動くかは確かめられなかった
- Prefire と SnapshotPreviews の最新版が Xcode 27 / Swift Testing でどう動くかは未確認
- AI エージェントが SwiftUI と React Native のどちらを上手に書くかを比べた信頼できる資料は見つからなかった

## 4. 配布: TestFlight、Xcode Cloud / fastlane、OTA がないこと

### Takeaway

TestFlight の内部テストなら審査なしで、100 人まで、ビルドは 90 日使える。ただし内部の試し手は App Store Connect のチームに役割付きで入る必要がある。外部テストは最初のビルドに審査が要る。Swift のコードを、EAS Update のように審査なしで差し替える仕組みはない (審査ガイドライン 2.5.2)。4 週間の家族のテストでは、直すたびに「ビルド → 上げる → 処理 → 入れ直す」を回すことになる。

### Cited Findings

- TestFlight: 内部の試し手は、Account Holder、Admin、App Manager、Developer、Marketing の役割を持つチームの 100 人まで。外部の試し手は 10,000 人まで。外部は最初のビルドが App Review の承認を受けている必要があり、グループに足したビルドは自動で審査に出る。1 人 30 台まで — [Apple: TestFlight](https://developer.apple.com/testflight/)
- ビルドは 90 日まで試せる — [App Store Connect Help: TestFlight overview](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview) (検索結果の要約から)
- 2026 年の後半、90 日より前に「期限切れ」になる、新しいビルドが入らない、という報告が続いている。Apple の公式の答えは見当たらない — [Forum 859388](https://developer.apple.com/forums/thread/859388)、[Forum 841782](https://developer.apple.com/forums/thread/841782) (検索結果の要約から)
- Xcode Cloud: Apple Developer Program に月 25 計算時間が含まれる。追加は 100 時間 $49.99/月から。TestFlight へ自動で配れる — [Apple: Xcode Cloud](https://developer.apple.com/xcode-cloud/)。2026 年に最大 2 倍速くなった — [Apple Newsroom 2026-06-08](https://www.apple.com/eg/newsroom/2026/06/apple-aids-app-development-with-new-intelligence-frameworks-and-advanced-tools/)
- 審査ガイドライン 2.5.2: app は自分の bundle で完結し、「app の機能を加えたり変えたりするコードをダウンロード、install、実行してはならない」 — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- PCC は TestFlight で試せる — [前回の調査](../2026-11-28/platform.md)

### Inferences

- 4 週間の家族のテストで OTA がないことの重さは、中くらい。誤字や余白の直しも、ビルドを上げ直さないと届かない。ただし内部テストなら審査を待たないので、直しをまとめて上げれば、1 回の往復は数十分程度に収まると見る (処理時間の公式の数字はない)
- 家族を内部の試し手にするには、App Store Connect のチームに Developer などの役割で入ってもらう必要がある。外部テストにすれば役割は要らないが、最初のビルドの審査を待つ
- 文言や設定のような「機能を変えない」データは、サーバーから配って差し替える設計にできる (2.5.2 の範囲で)。Swift のコードそのものは差し替えられない
- 2026 年後半の TestFlight の早期の期限切れの報告は、テストの期間中に家族の手元で app が使えなくなる危険として見ておく

### Gaps

- fastlane の 2026 年の状況 (Xcode 27 対応、`pilot` での TestFlight 配布) は調べていない
- TestFlight のビルドの処理時間と、外部テストの審査にかかる時間の公式の数字は見つからなかった
- Xcode 27 から CLI だけで TestFlight に上げる最新の手順 (`xcodebuild -exportArchive` の upload など) は確かめていない

## 5. 新しい OS の機能をその日に使える (iOS 26 と iOS 27 の例)

### Takeaway

ネイティブは、WWDC の beta の日 (iOS 26 は 2025-06-09、iOS 27 は 2026-06-08) から新しい API を使い始め、正式版 (iOS 27 は 2026-09-14) の日に出せる。HINAMI に関わる例は、iOS 26 の Liquid Glass の帯と縮むタブバー、Foundation Models、Visual Intelligence、文書の文字認識、iOS 27 の画像入力、PCC、目立つタブ、並べ替え、ライブアクティビティの横向き。ただし、その日に使える API は、beta の間に名前が変わったり、正式版のあとも不具合が直りきらなかったりする。

### Cited Findings

**iOS 26 (WWDC25、2025-06-09 に発表)** — [Apple Newsroom 2025-06-09](https://www.apple.com/newsroom/2025/06/apple-elevates-the-iphone-experience-with-ios-26/) (2025)

- Liquid Glass の部品: `tabViewBottomAccessory`、`TabViewBottomAccessoryPlacement`、`tabBarMinimizeBehavior` は iOS 26.0 から — [Apple Docs](https://developer.apple.com/documentation/swiftui/view/tabviewbottomaccessory(content:))、[Apple Docs](https://developer.apple.com/documentation/swiftui/view/tabbarminimizebehavior(_:))。`glassEffect`、`GlassEffectContainer`、`glassEffectID` — [Apple Docs](https://developer.apple.com/documentation/swiftui/applying-liquid-glass-to-custom-views)
- Visual Intelligence との連携 (iOS 26.0) — [Apple Docs](https://developer.apple.com/documentation/visualintelligence)
- `RecognizeDocumentsRequest` (iOS 26) — [Apple Docs](https://developer.apple.com/documentation/vision/recognizedocumentsrequest)
- カメラの Deferred Start (iOS 26 以降) — [WWDC26 #303](https://developer.apple.com/videos/play/wwdc2026/303/)
- `lineHeight(_:)` (iOS 26) — [Nil Coalescing](https://nilcoalescing.com/blog/AdjustingLineHeightInSwiftUIOniOS26/)

**iOS 27 (WWDC26 の beta 2026-06-08、正式版 2026-09-14)** — [Apple Developer Releases](https://developer.apple.com/news/releases/?id=10152026a)

- Foundation Models の画像入力 (`Attachment`)、PCC (`PrivateCloudComputeLanguageModel`、iOS 27.0)、ほかの会社のモデルを同じ API で — [Apple Docs](https://developer.apple.com/documentation/foundationmodels/analyzing-images-with-multimodal-prompting)、[Apple Docs](https://developer.apple.com/documentation/foundationmodels/privatecloudcomputelanguagemodel)、[Apple Newsroom 2026-06-08](https://www.apple.com/eg/newsroom/2026/06/apple-aids-app-development-with-new-intelligence-frameworks-and-advanced-tools/)
- SwiftUI: `Tab(role: .prominent)`、List 以外での並べ替えとスワイプの操作、`.navigationTransition(.crossFade)`、`AsyncImage` の HTTP cache、`toolbarMinimizationBehavior`、`textInputBorderShape`、状態バーの `toolbarColorScheme` — [Swift with Majid 2026-06-08](https://swiftwithmajid.com/2026/06/08/what-is-new-in-swiftui-after-wwdc26/)、[iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- カメラ: `AVProVideoStorage` (iOS 27) — [WWDC26 #303](https://developer.apple.com/videos/play/wwdc2026/303/)
- ライブアクティビティ: 横向きの Dynamic Island、StandBy — [WWDC26 #223](https://developer.apple.com/videos/play/wwdc2026/223/) (検索結果の要約から)
- Siri: App Schemas、画面の理解 — [WWDC26 #240](https://developer.apple.com/videos/play/wwdc2026/240/) (検索結果の要約から)
- Liquid Glass の透明度のつまみ。SwiftUI の標準の部品は、コードを変えずに新しい見た目を受ける — [Apple Newsroom 2026-06-08](https://www.apple.com/eg/newsroom/2026/06/apple-aids-app-development-with-new-intelligence-frameworks-and-advanced-tools/)、[Swift with Majid 2026-06-08](https://swiftwithmajid.com/2026/06/08/what-is-new-in-swiftui-after-wwdc26/)

**その日に使える API の不安定さ**

- WWDC26 で発表した `toolbarMinimizeBehavior` は、正式版で `toolbarMinimizationBehavior` に置き換わった — [WWDC26 SwiftUI ガイド](https://developer.apple.com/wwdc26/guides/swiftui/)、[iOS 27 Release Notes](https://developer.apple.com/documentation/ios-ipados-release-notes/ios-ipados-27-release-notes)
- iOS 26 の帯とズームの遷移は、26.0 から 26.4 まで point release ごとに不具合の報告が続いた (1 の項目を参照)

### Inferences

- HINAMI でネイティブの早さが効くのは、(1) 名前を読む施策での Foundation Models の画像入力、(2) Visual Intelligence から記録を探す、(3) ロック画面から撮る、(4) 帯と縮むタブバーの Liquid Glass の動き。どれも WWDC の日から試作できる
- 早く使える代わりに、beta の間の名前の変更と、正式版のあとの不具合に付き合う必要がある。個人のテストでは、毎年 6 月から 9 月に作り直しの手間が出る

### Gaps

- Expo / React Native が同じ機能に対応した日付との比較は、この報告の範囲外 (Expo 側の報告で扱う)
- iOS 27 の Visual Intelligence と WidgetKit のコントロールの新しい API は、一次情報を確かめられなかった
