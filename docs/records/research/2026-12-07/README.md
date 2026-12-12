# 対応する端末の調査: iPhone SE から iPhone Duo まで (2026-12-07)

> **状態: 決めた** ([ADR-0005](../../../adr/0005-devices-and-layouts.md))。対応する端末と向きを決めるために調べた事実。

作り手が iPhone Duo を使っているので、Duo に対応すると決めた (2026-12-07、作り手の判断)。iPhone SE と Duo の閉じた画面が小さいという指摘も受けた。画面の組みを決める前に、端末ごとの大きさと、OS の振る舞いを調べた。調べは 2 つの目 (事実の調べと、デザインのレビュー) で行った。

## 結論

- 画面の組みは、端末ではなく幅で決める。狭い組み (compact 幅) と、広い組み (regular 幅) の 2 つが要る。Apple の指針も、端末の種類や向きで組みを分けず、幅の分類で分けるよう求めている
- いちばん狭いのは、iPhone SE の拡大表示 (Display Zoom) の 320×568pt。ただし、拡大表示は当面、保証しない。ふだんの表示で崩れなければよしとし、落ち着いたら対応する (2026-12-07、作り手の判断)。いま保証するいちばん小さい画面は、SE のふだんの表示の 375×667pt
- Duo の閉じた外の画面は、横に広く背が低い (466×678pt)。さらに、操作の段 (タブバー、ナビの段) が画面の右の縦の帯に移るので、中身に使える幅は 380pt ほどになる。SE と同じくらい小さい
- Duo の開いた内の画面は、幅も高さも広い分類 (iPad と同じ) で、アプリの向きの指定は効かない。広い組みを持たないと、狭い組みを横に引き延ばしたままになる
- 記録の入口のいまの食事の帯 (`tabViewBottomAccessory`) が Duo でどこに出るかは、Apple の資料に書かれていない。閉じた外の画面は、作り手の実機で確かめた (中身の下に約 290pt の幅)。開いた内の画面は、まだ確かめていない

## 端末ごとの大きさ (pt)

| 端末                                 | 縦持ちの大きさ | 幅の分類 | 備考                                                                                |
| ------------------------------------ | -------------- | -------- | ----------------------------------------------------------------------------------- |
| iPhone SE (第 2・第 3 世代) 拡大表示 | 320×568        | compact  | いちばん狭く、いちばん低い。ホームボタンあり。上の安全域 20、下 0。当面は保証しない |
| iPhone SE (第 2・第 3 世代)          | 375×667        | compact  | iOS 26 と 27 が動くいちばん小さい画面                                               |
| iPhone 17                            | 402×874        | compact  | モックの既定                                                                        |
| iPhone 17 Pro Max                    | 440×956        | compact  | いちばん幅の広い iPhone                                                             |
| iPhone Duo 外 (閉じた)               | 466×678        | compact  | 横に持つと 678×466 (幅も高さも compact)                                             |
| iPhone Duo 内 (開いた)               | 669×951        | regular  | 横に持つと 951×669。左右に分けると、それぞれ半分                                    |

- iOS 26 と 27 が動くのは、iPhone 11 以降と iPhone SE (第 2・第 3 世代)。iOS 27 で外れた機種はない
- 拡大表示の大きさは Apple の公表がなく、実測のまとめによる。SE は 320×568、ほかの機種は 320〜375 の幅になる
- Duo の pt の大きさも Apple の公表がない。App Store のスクリーンショットの寸法から逆算した値で、シミュレータでの実測の報告とも合う。パネルの画素を 3 で割った 626×890 は誤り
- Duo は iOS 27.1 で発売された (2026-10-23)。シミュレータは Xcode 27.1 から使える

## Duo の振る舞い

| 場面           | 振る舞い                                                                                                                                                                                                                                                                                                             |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 操作の段       | 外の画面 (縦も横も) と、内の画面の横持ちでは、タブバー・ナビの段・ツールバーが、画面の横の縦の帯にまとまる。タブバーは帯の下に寄る。内の画面の縦持ちだけ、ふだんの横の段になる。ステータスバーと Dynamic Island も、外では右の縦の帯に入る                                                                           |
| いまの食事の帯 | `tabViewBottomAccessory` が Duo のどこに出るかは、Apple の資料にない。外の画面では、中身の下に約 290pt の幅のカプセルで出て、中身の幅の真ん中に置かれる。帯の下の端は、右の縦の帯のタブバーの下の端とそろう (作り手の実機のミュージックで確かめた。2026-12-07)。第三者の報告とも合う。内の画面ではまだ確かめていない |
| 向き           | 縦だけの指定は、外の画面では守られる。内の画面では効かず、全面にリサイズされる。iOS 27.1 の SDK で作ると、内の画面を半分の幅に留めることはできない                                                                                                                                                                   |
| 開け閉め       | アプリは動き続け、大きさの変化として受け取る。スクロールの位置、打っている文字、キーボードはおおむね保たれる                                                                                                                                                                                                         |
| 左右に分ける   | 内の画面だけで、半分ずつの Split View と、同じアプリの複数の窓が使える                                                                                                                                                                                                                                               |
| 半開き         | 開き具合の値は取れるが、レイアウトには使わない。折り目を避けた組みは、折り目の領域 (`ReservedRegion`) と `ArrangementView` で作る。本の形では、押せるものを折り目から離す。机に置く形では、上に見せるもの、下に操作を置く                                                                                            |
| シート         | 外の画面では、シートの中の段も縦の帯になる。内の画面では、シートは中央に出る                                                                                                                                                                                                                                         |
| カメラ         | 前面は、内と外のカメラを OS が自動で切り替える。内の画面でカメラを使う間、外の画面に別の画面を出せる (`CameraCaptureAccessory`)                                                                                                                                                                                      |

## Duo の開いた内の画面 (2026-12-07 に追って調べた)

Apple の HIG と準備の手引きは、取りに行っても本文が読めなかった。Apple の開発者フォーラムでの Apple の回答と、第三者のシミュレータでの実測による。

- 内の画面のもとの向きは横 (951×669pt)。本のように持つと、折り目は x 455〜495 の縦の帯 (約 40pt)。縦 (669×951pt) にすると、折り目は真ん中を横に走る (第三者の実測)
- 横では、タブバーとツールバーが右の縦の帯に移る (約 84pt。中身は 867pt)。縦では、ツールバーは上、タブバーは下の、ふだんの形 (第三者の実測)。縦の上下の安全域は、上 134pt、下 83pt と測られている (ナビの段とタブバーを含む値と見られる)
- タブは `TabView` で作れば、OS が縦の帯や横の段に置き替える。縦の帯では記号だけになるので、どのタブにも名前と記号を付ける (Apple の回答)
- 一覧と詳しくは `NavigationSplitView` で作る。閉じると 1 列にまとまり、開くと並ぶ (Apple の回答)。平らに開いたときは、半分ずつ (433.5pt ずつ) に分かれるという実測がある。本の形に曲げると、折り目の領域が効く
- シートは、内の画面では真ん中に出る (Apple の回答)
- 出典: [Apple の開発者フォーラム 847644](https://developer.apple.com/forums/thread/847644)、[847836](https://developer.apple.com/forums/thread/847836)、[Duo のシミュレータの実測 (第三者)](https://blakecrosley.com/blog/xcode-27-1-beta-iphone-duo-simulator)、[分割の実測 (第三者)](https://github.com/tsvb/applenugs/pull/5)

## シミュレータで確かめたこと (2026-12-07)

Xcode 27.2 (iOS 27.2) の iPhone Duo のシミュレータで、`TabView`、`tabViewBottomAccessory`、検索のタブ、`NavigationSplitView` だけを置いた試しのアプリを動かして測った。試しのアプリはリポジトリに入れていない。

| 場面                | 中身の大きさ・安全域        | 操作の段                                                                   | いまの食事の帯                                                     | 検索のタブの欄                   |
| ------------------- | --------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------ | -------------------------------- |
| 閉じた外の画面 (縦) | 382×644。上 0、下 34、右 84 | 右の縦の帯 (84pt)。上から時刻、ボタン、いちばん下に縦のタブバー (記号だけ) | 中身の下の真ん中に約 290pt。下の端は画面の下から 25pt              | 見出しの下、中身の上に幅いっぱい |
| 開いた内の画面 (横) | 867×635。上 0、下 34、右 84 | 右の縦の帯 (84pt)。外と同じ並び                                            | 中身の下の真ん中に約 775pt。見開きの両頁にまたがり、折り目を越える | 見出しの右、中身の右上に約 240pt |
| 開いた内の画面 (縦) | 669×835。上 82、下 34       | 上の段 (ボタンと時刻が同じ行)、下のタブバー (真ん中に約 400pt、記号と名前) | タブバーの上の真ん中に、タブバーと同じ約 400pt                     | 上の段 (iPad と同じ形)           |

- 帯の幅は、縦の帯があるときは、中身の幅から左右 46pt ずつ引いた幅になる (外 382 − 92 = 290、内 867 − 92 = 775)。作り手の Duo の写真から読んだ値とも合う。縦の帯の幅は、写真から 76pt と読んでいたが、84pt が正しい
- `NavigationSplitView` を既定のまま使うと、開いた内の画面の横では、左の列が 320pt、右の列が 547pt になり、折り目は右の列の中を通る。見開き (左の頁を折り目まで) にするには、左の列の幅を折り目に合わせて指定する
- 外の画面を横にしたとき (縦だけにするので HINAMI では使わない) は、縦の帯が左に移った

## Apple の指針 (HIG「Designing for iPhone Duo」)

- 姿勢ごとに組みを作らず、外は狭い組み、内は広い組みの 2 つにする
- 内の画面では、階層を 1 段多く並べて見せてよい。ただし、できることと階層は外と変えない
- 格子は偶数の列にする。折り目に合わせて組みを大きく変えない
- 折り目をまたぐ写真は、1 枚として読めない。見開きを勧める記述はない

## モックで見つかった、小さな画面の崩れ (SE、2026-12-07)

全画面の一覧を SE (375×667) で開き、iPhone 17 と比べた。ほとんどの画面はスクロールで収まる。崩れたのは次の所。どれも、画面ごとに直さず、[`direction.md`](../../../design/direction.md) の「小さな画面」の決まりで直した (2026-12-07)。

1. ラベルで探す: 下の 1 文が画面の外に切れる。下の安全域がない端末 (ホームボタンあり) を考えていなかった。→ 直した。下の端に固定するものは、下の安全域と 12pt の大きいほうを空ける決まりにした
2. 比べる: 大きな文字で、2 つめの品が画面の外に出る。→ 直した。品と答えをすべて最初の画面に出す決まりにし、写真が小さくなりすぎるときは 2 つを横に並べる
3. 気持ちがまだの品: 大きな文字で、4 つめの気持ちのボタンが画面の外に出る。→ 直した。比べると同じ決まりで、写真を残った高さに合わせて縮める
4. アルバムの「新しい出会い」: 品が 1 つも入らず、見出しだけのページになる。iPhone 17 の大きな文字でも 2 段目が切れる。→ 直した。どのページも見出しの下に品を 1 段は丸ごと見せる決まりにし、写真を縮める
5. 検索欄と、種類を選ぶシートの欄の案内が、大きな文字で「…」になる。→ 直した。案内は数語にし、例は欄の下のヒントに移す決まりにした
6. スレッド: 書く欄、帯、タブバーが重なり、大きな文字では画面の 4 割ほどを占める。→ 直した。スレッドではタブバーと帯を出さない決まりにした。あわせて、書く欄のあるシートは大きな段で開く決まりにした
7. カメラ: 3:4 のファインダーが高さで収まり、左右に黒い帯が出る。→ 直した。ファインダーはいつも幅いっぱいにし、背の低い画面では上の段を重ねる決まりにした
8. 種類のページの表紙が撮ったままの比率で、縦の写真が最初の画面を埋めていた。決まりは正方形なので、モックを直した

## 出典

- [iOS 27 の対応端末 (MacRumors)](https://www.macrumors.com/2026/09/14/ios-27-compatible-iphones/)
- [iPhone SE の拡大表示の大きさ (端末ごとの pt の一覧)](https://gist.github.com/ricsantos/e7baee6885626b9cb87c021a5097623f)、[SE 第 2 世代の実測](https://zenn.dev/fsh/articles/0bf22b800d1552)、[拡大表示に対応する機種 (Apple)](https://support.apple.com/guide/iphone/aside/iph077d2b9f5/13.0/ios)
- [iPhone Duo の仕様 (Apple)](https://www.apple.com/iphone-duo/specs/)、[技術仕様 (Apple サポート)](https://support.apple.com/en-us/148588)、[発表 (Apple Newsroom)](https://www.apple.com/newsroom/2026/09/apple-unveils-iphone-duo/)
- [App Store のスクリーンショットの寸法](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications)
- [HIG: Designing for iPhone Duo](https://developer.apple.com/design/human-interface-guidelines/designing-for-iphone-duo)
- [Preparing your app for iPhone Duo](https://developer.apple.com/documentation/technologyoverviews/preparing-your-app-for-iphone-duo)
- Tech Talk (2026 年 9 月): [111461](https://developer.apple.com/videos/play/tech-talks/111461/)、[111462](https://developer.apple.com/videos/play/tech-talks/111462/)、[111463](https://developer.apple.com/videos/play/tech-talks/111463/)、[111464](https://developer.apple.com/videos/play/tech-talks/111464/)、[111465](https://developer.apple.com/videos/play/tech-talks/111465/)、[111466](https://developer.apple.com/videos/play/tech-talks/111466/)
- [ReservedRegion](https://developer.apple.com/documentation/swiftui/reservedregion)、[UIHingeInteraction](https://developer.apple.com/documentation/uikit/uihingeinteraction)、[tabViewBottomAccessory](<https://developer.apple.com/documentation/swiftui/view/tabviewbottomaccessory(content:)>)
- [Apple の開発者フォーラム: Duo の Group Lab のまとめ](https://developer.apple.com/forums/thread/847644)、[内の画面の全面表示](https://developer.apple.com/forums/thread/847836)
- [Xcode 27.1 のリリースノート](https://developer.apple.com/documentation/xcode-release-notes/xcode-27_1-release-notes)
- 第三者: [Duo のシミュレータの実測](https://blakecrosley.com/blog/xcode-27-1-beta-iphone-duo-simulator)、[Duo での帯の出方の報告](https://github.com/tsvb/applenugs/pull/5)
- [App Review Guidelines 2.4.1 (iPhone のアプリは、できる限り iPad でも動かす)](https://developer.apple.com/app-store/review/guidelines/)、[Apple silicon の Mac に出さない設定](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/manage-availability-of-iphone-and-ipad-apps-on-macs-with-apple-silicon)
