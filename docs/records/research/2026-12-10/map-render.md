# 地図の描き方を、動かして比べる: Apple の地図 (A) と HINAMI の紙面の地図 (B) (2026-12-10)

> **状態: 技術の確かめ**。これをもとに、B (紙面の地図) と、オープンデータを店の正本にすることを決めた ([ADR-0006](../../../adr/0006-paper-map-and-open-shop-data.md))。対象は [`open-questions.md`](../../../open-questions.md) の「判断待ち」の「デザイン」の 4 (マップの見た目) と、「技術」の MapKit の行。マップの仕様は [`ux/history.md`](../../../ux/days.md) の「マップ」、B の見た目の元はモックの `apps/mobile/src/screens/days/MapStandIn.tsx`。店の情報の元は、別の調べ ([`map-places.md`](map-places.md)) が扱う。
>
> - **A**: Apple の地図 (MapKit) を落ち着いた表示 (muted) で使い、ピンだけ HINAMI の形と金にする
> - **B**: OpenStreetMap の地図 (Protomaps の PMTiles) を MapLibre Native で描き、HINAMI の紙の色と書体を当てる
>
> 書き分け: **動かした** (試作で動かして確かめたこと)、**読んだ** (一次情報の文書やヘッダーで確かめたこと)、**推測** (それ以外の見立て)。
>
> 環境: Xcode 27.2、iOS 27.2 の iPhone 18 Pro のシミュレータ (402×874pt)、MapLibre Native iOS 7.1.0、Protomaps basemap 4.15.2 (2026-12-09 の毎日のビルド)。試作は [`spike/render/`](spike/render/README.md)。

## 先に結論

- **B は、モックの地図の見た目を、本物の地図でほぼそのまま描けた** (動かした)。明暗 2 つの紙面、ヒラギノの地名、区の名前の明朝、JR の白抜きの破線、60km より広いと陸と海と新幹線だけ。ピンのまとまりと、アルバムの静止画も作れた
- ただし B は、そのままでは描けない所が 2 つあった (動かした)
  - **鉄道**: Protomaps の地図は、z10 より広いと鉄道がなく、z11 では線に名前がない。街の既定の幅 (8〜11km) で JR を描き分けるには、鉄道のデータを自前で補う。JR か私鉄かは名前で推すしかなく、誤りが残る (Protomaps に事業者の属性がない)
  - **書体**: Info.plist で日本語の書体 (ヒラギノ) を指定しないと、英語に設定した iPhone では、地名が**中国の字形**で描かれる。英数字は、ヒラギノでなく Noto Sans で描かれ、混ざる
- **A は、地図の色を変える手段が iOS 27.2 にもない** (読んだ。SDK のヘッダー)。落ち着いた表示でも、明るい紙面では白地に緑の公園と青い水、暗い紙面では紺になり、紙の色とは合わない。ピンの形と金、ピンのまとまりは作れる (動かした)。ただし**SwiftUI の Map にはまとめる仕組みがなく**、MKMapView を包む
- **決め手は地図の外にある**: B にすると、Apple の店の検索結果を地図に出せない (Apple の規約 付属書 6 の 2.4。読んだ)。B を採るなら、店の検索をオープンデータで賄えることが前提になる ([`map-places.md`](map-places.md))
- 費用 (推測): B の配信は PHASE 1 では無料の枠に収まる。日本全体 (z15) のタイルは 2.6GB (測った)。アプリは MapLibre の分、約 8MB 大きくなる (圧縮して 3.2MB。測った)
- シミュレータでは、実機の描く速さ、電池、メモリは測れない。どちらも実機で確かめていない

| 街 (約 8km 幅) · 明るい紙面                          | 街 (約 8km 幅) · 暗い紙面                         |
| ---------------------------------------------------- | ------------------------------------------------- |
| ![A と B、街、明るい紙面](images/map-city-light.png) | ![A と B、街、暗い紙面](images/map-city-dark.png) |

## 1. 3 つの幅で見比べる (動かした)

同じ場所、同じピン (モックの店と家、恵比寿の 3 つ。恵比寿の 3 つは試作だけの見本) で、A と B を並べた。金のピンは選んだ店 (ビストロ ヴァン)。

| 幅                                       | 明るい紙面                                   | 暗い紙面                                  |
| ---------------------------------------- | -------------------------------------------- | ----------------------------------------- |
| 恵比寿の通り (約 1km、MapLibre の z14.6) | ![通り、明るい](images/map-street-light.png) | ![通り、暗い](images/map-street-dark.png) |
| 街 (約 8km、z11.6)                       | ![街、明るい](images/map-city-light.png)     | ![街、暗い](images/map-city-dark.png)     |
| 地域 (約 80km、z8.3)                     | ![地域、明るい](images/map-region-light.png) | ![地域、暗い](images/map-region-dark.png) |

見て分かること:

- A の明るい紙面は、白に近い地に、緑の公園、青い水、道路の番号の札が乗る。暗い紙面は紺。落ち着いた表示でも、色の数は減らない
- B は、紙 (生成り) と墨の 2 色の濃淡だけで描かれる。地域の幅では、陸と海と新幹線と 4 つの都市名 (さいたま市、東京都、川崎市、横浜市) だけになる
- A も B も、ピンは地名の上に描かれ、下の地名は隠れる (街の幅の渋谷、原宿の駅名など)

## 2. A と B の比べ

| 観点                      | A: Apple の地図 (落ち着いた表示)                                                                      | B: HINAMI の紙面 (MapLibre + Protomaps)                                                                  |
| ------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 紙の色と明暗              | **できない**。選べるのは標準と落ち着いた表示の 2 つだけ。暗い紙面は紺 (動かした、読んだ)              | **できる**。色、線の太さ、出す層を、明暗の 2 つの style で決める (動かした)                              |
| 地名の書体                | できない (Apple の書体のまま)                                                                         | かな・漢字はヒラギノ。明朝も太さも名前で選べる。英数字は Noto Sans (動かした)                            |
| JR の白抜きの破線         | できない                                                                                              | できる。ただし z12 より広い所は、鉄道のデータを自前で補う。JR の判別は名前頼みで誤りが残る (動かした)    |
| 60km より広いと陸と海だけ | できない (都市名、道、県の名前が出たまま)                                                             | できる。新幹線は補いのデータから描く (動かした)                                                          |
| ピンの形と金              | できる (動かした)                                                                                     | できる (動かした)                                                                                        |
| ピンのまとまり            | MKMapView でできる。SwiftUI の Map ではできない。まとめる距離は OS が決める (動かした、読んだ)        | できる。まとめる距離と、回数の足し方を style で決める (動かした)                                         |
| アルバムの静止画          | できる。ただし地図のデータの保存は一時的に限る規約があり、画像を長く持つのは危うい (動かした、読んだ) | できる。ODbL の生成物なので、表示を添えれば持てる (動かした、読んだ)                                     |
| ロゴと表示                | Apple のロゴと「Legal」は消せない。タブバーの上へは動かせた (動かした、読んだ)                        | MapLibre のロゴは要らない。「© OpenStreetMap」を見える字で出す。置き場所は自由 (動かした、読んだ)        |
| 店の検索                  | Apple の検索 (MapKit) を使える                                                                        | **Apple の検索結果は出せない**。オープンデータの検索をそろえる ([`map-places.md`](map-places.md))        |
| 手間                      | 小さい。MKMapView を包み、ピンを画像にする                                                            | 大きい。style (29 の層) を持ち、タイル、字形、鉄道の補いを作って配る。Protomaps の更新に付いていく       |
| 費用                      | かからない見込み (推測)                                                                               | PHASE 1 は無料の枠の内。利用者 1 万人で月 $5 ほど、10 万人で月 $46 ほど (推測。7 節)                     |
| アプリの大きさ            | 増えない                                                                                              | 約 8.1MB 増える (圧縮して 3.2MB。測った)                                                                 |
| 危うい点                  | 色は OS 任せで、こちらで決められない。ロゴを動かす方法が Apple の文書にない                           | 地図の質は OpenStreetMap 次第。配信を自前で持つ。英語の端末の字形 (指定すれば防げる)。実機の速さは未確認 |

## 3. A: Apple の地図で確かめたこと

### 色を変えられるか (読んだ、動かした)

- iOS 27.2 の SDK の `MKStandardMapConfiguration` で変えられるのは、`emphasisStyle` (`.default` と `.muted` の 2 つ)、`elevationStyle`、店の印の出し分け (`pointOfInterestFilter`)、渋滞の表示だけ。色や層を指定する API はない。SwiftUI の `MapStyle.standard(elevation:emphasis:pointsOfInterest:showsTraffic:)` も同じ
- 暗い紙面は、OS の暗い表示に付いてくる。落ち着いた表示でも紺になる (1 節の写真)
- 地図の上に半透明の色を重ねる (重ね方 `blendMode`) は、試していない。Apple の指針 (HIG) はコントラストのための重ね方を挙げる一方、規約の付属書 6 の 2.3 は地図のデータの加工を禁じる。どこまで許されるかは、文書から読み切れない (読んだ)

### ピンとまとまり (動かした)

![SwiftUI の Map ではピンが重なり、MKMapView ではまとまる](images/map-cluster.png)

- モックのピン (台紙、写真、回数の数字、選んだときの金) は、SwiftUI で描いて画像にし、`MKAnnotationView` に貼れた
- **SwiftUI の `Map` には、近いピンをまとめる API がない** (iOS 27.2 の SDK の swiftinterface に cluster の語が 1 つもない)。重なったまま描かれる
- `MKMapView` なら、`clusteringIdentifier` を付けると OS がまとめる。まとまりの絵 (写真が重なった台紙と、回数の合計) は自前で描ける。まとめるかどうかは、ピンの絵どうしが重なるかで OS が決める。指定できるのは重なりの形 (`collisionMode` の四角か円) だけで、距離は指定できない (読んだ。ヘッダー)
- 選んだ金のピンは、まとまりに吸い込まれないよう、まとめる対象から外した

### アルバムの静止画 (動かした)

![アルバムの小さな地図。上が A、下が B](images/map-album.png)

- `MKMapSnapshotter` に落ち着いた表示と店の印なしを渡し、暗い紙面は `traitCollection` で作れた。画像の左下に Apple のロゴが入る
- 時間は 0.38〜0.71 秒 (シミュレータ。実機の目安にはならない)
- 規約は、地図のデータの保存を一時的に限る (付属書 6 の 2.5)。静止画を作ってアルバムに長く持つのが許されるかは、文書から読み切れない。同じ問いが開発者フォーラムにあり、Apple の回答はない。毎回作り直すのが安全 (読んだ、推測)

### ロゴと「Legal」の置き場所 (動かした)

![ロゴと表示を、タブバーと帯の上に動かせるか](images/map-inset.png)

- 下に 150pt の帯 (タブバーといまの食事の帯の代わり) を置き、ロゴをその上に動かせるかを見た
- `MKMapView` は `layoutMargins`、SwiftUI の `Map` は `.safeAreaPadding(.bottom:)` で、ロゴと「Legal」が帯の上に動いた。ただし、この動かし方は Apple の文書に書かれていない (読んだ)
- HIG は、ロゴを一時的に覆うのはよいが、いつも覆ってはいけないとする。せり上がるシートがあるときは、その一番低い位置の 10pt 上に置く (読んだ)

## 4. B: HINAMI の紙面の地図で確かめたこと

### タイルの読み方 (動かした)

- MapLibre Native 7.1.0 は、端末の中の PMTiles を `pmtiles://file:///…` で直接読めた。手元の HTTP のサーバーは要らなかった
- 試作では、関東 (東経 139.0〜140.5 度、北緯 34.9〜36.5 度、z0〜15) を Protomaps の公開ビルドから切り出した。408MB
- MapLibre Native はベクタータイルを 512px で扱い、style の `tileSize` を 256 にしても変わらなかった。そのため、z11 の表示に z12 のタイル (鉄道の名前がある) を使う、という逃げ方はできなかった

### 紙面の style (動かした)

- モックの `MapStandIn.tsx` の決まり (色、線の太さ、破線、広い所と街の切り替え、区の名前の幅) を、`colors.ts` の値から明暗 2 つの style の JSON に起こした。29 の層 ([`make-style.mjs`](spike/render/style/make-style.mjs))
- 幅とズームの対応: 402pt の画面で、60km は z8.7、30km は z9.7、5km は z12.3
- モックにない足し物が 2 つある。デザインで決め直す
  - **町の名前** (恵比寿西、広尾など): 5km より狭い所で、明朝で薄く出す。モックは 5km より狭いと地名が出ず、通りの地図に名前が 1 つもなくなるため
  - **2 車線ほどの道** (secondary と tertiary): z13 より広い所では、太い道にせず、細い線 (網目) にした。太い道が多すぎて、モックの「主な道だけ」に見えなかったため

### 地名の書体 (動かした)

![書体の試験。骨・直・角の形で、日本と中国の字形を見分ける](images/map-fonts.png)

UIKit で名前を指定して描いた文字を基準にし、MapLibre の地図の文字と形を比べた。

- **Info.plist の `MLNIdeographicFontFamilyName` にヒラギノ角ゴを指定すると、端末の言語によらず、かなと漢字がヒラギノで描かれる**
- **指定しないと、端末の言語で字形が変わる**。日本語の端末ではヒラギノの形になるが、英語の端末では PingFang (中国の字形) になる。「直」「骨」の形が違う
- style の `text-font` の先頭に端末の書体の名前を書くと、その書体で描かれる。`Hiragino Mincho ProN W3` で明朝 (区の名前に使った)、`Hiragino Sans W6` で太字になった。名前が端末にない書体 (`Noto Sans Regular`) のときは、Info.plist の指定に戻る
- **英数字 (「JR」「1」) は、どの設定でも Noto Sans で描かれた**。MapLibre が端末の書体で描くのは、漢字、かな、ハングル、全角の字だけで、ほかはサーバーの字形 (PBF) を使うため (読んだ。文書とコード)。「JR 新宿駅」のような名前は、2 つの書体が混ざる
- MapLibre は、書体の組 (`["Hiragino Mincho ProN W3", "Noto Sans Regular"]`) の字形を、カンマでつないだ 1 つの名前で取りに行く。Protomaps の配る字形は 1 書体ずつなので、組の名前で字形を置き直す必要があった

### 鉄道 (動かした)

![B の鉄道。8km では JR は白抜きの破線、私鉄はひげ。1km では線路ごとに描かれる](images/map-rail.png)

Protomaps の地図の鉄道は、`roads` の層の `kind=rail` にある。調べると、次の穴があった (タイルを開いて数えた)。

| ズーム (402pt の幅)            | Protomaps の鉄道       | 試作でしたこと                                                  |
| ------------------------------ | ---------------------- | --------------------------------------------------------------- |
| z8.7〜11 (約 12.5〜60km)       | 鉄道がない             | z12 のタイルから作った補いのデータ (GeoJSON) から描く           |
| z11〜12 (約 6〜12.5km)         | 線はあるが、名前がない | 同じく補いのデータから描く。街の既定の幅 (8〜11km) はここに入る |
| z12 より狭い (約 6km より狭い) | 名前がある             | Protomaps の線を、名前で JR、新幹線、ほかの会社に分けて描く     |

- 補いのデータ: 関東の z12 のタイルの鉄道 10,456 本を、端がつながる線で 3,987 本にまとめ、形を間引いた。976KB。JR 1,815 本、新幹線 315 本、ほかの会社 1,857 本
- JR か私鉄かは、名前で推した (「新幹線」を含めば新幹線、私鉄の名前の一覧に当たればほかの会社、残りを JR)。Protomaps の地図には事業者 (operator) の属性がなく、線の名前しか手がかりがないため
- それでも誤りが残る。橋の名前が線の名前に入った区間 (「西田架道橋」「野火止用水橋梁」) は JR に、「相鉄・JR直通線」はほかの会社に分かれた
- 1km の幅では、線路が 1 本ずつ描かれる。並んで走る線 (山手線、埼京線など) の白抜きの破線が束になり、太い帯に見える
- 本番で鉄道を正しく分けるには、Protomaps の地図の作り (Java のコード) に事業者を足し、広い所にも鉄道を出すよう直して、自前でビルドする道がある (読んだ。Planetiler で作る。全世界で約 2 時間、64GB の RAM。日本だけの時間は書かれていない)

### 駅と地名 (動かした)

- Protomaps の駅は、事業者ごとに点がある。新宿が 2 つ、五反田が 3 つ、のように名前が重なって出た。同じ名前で 800m 以内の点を 1 つにまとめた (関東で 1,425 → 1,131)
- 広い所の都市名は、人口の段 (`population_rank` 12 以上) と都道府県庁の所在地で絞った。80km の幅で 4 つになった
- 名前の揺れがある。ひらがなだけの駅名 (「つくば」「みなとみらい」のように正式なものに混じって「とうきょう」)、英語の添え書き (「JR南武線 (Nambu Line)」) など

### ピンとまとまり (動かした)

- ピンは、SwiftUI で描いた画像を style の画像にし、記号の層 (symbol layer) で描いた。台紙の下の点が場所に重なる
- まとまりは、GeoJSON の `cluster` で作った。まとめる距離 (40pt)、まとめるのをやめるズーム (z16)、回数の合計 (`clusterProperties`) を style で決められる。合計の数字は、写真が重なった台紙の画像を 1〜80 まで用意して選んだ
- 選んだ金のピンは、別の層にして、まとめる対象から外した

### 静止画 (動かした)

- `MLNMapSnapshotter` に同じ style を渡して、明暗の静止画を作れた (3 節の写真の下)。時間は 0.11〜0.83 秒 (シミュレータ)
- 既定では、MapLibre のロゴと「© OpenStreetMap」が画像に入る。消す設定 (`showsLogo`、`showsAttribution`) はヘッダーにあるが、試していない (読んだ)

### ロゴと表示 (動かした)

- MapLibre のロゴと「i」のボタンを隠し、「© OpenStreetMap」を左下に小さく出した (押すと openstreetmap.org/copyright を開く)。帯の上へも動かせた (3 節の写真の下)

## 5. B の描き方で残る問題

| 問題                                                  | 分かったこと              | 手当て                                                                                |
| ----------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------- |
| 広い所の鉄道がない、z11 に名前がない                  | 動かした                  | 補いのデータ (試作) か、Protomaps の地図を自前でビルドする                            |
| JR と私鉄の判別の誤り                                 | 動かした                  | 同上。事業者の属性を足す                                                              |
| 英語の端末で中国の字形                                | 動かした                  | Info.plist の `MLNIdeographicFontFamilyName` にヒラギノを書く (試作で効いた)          |
| 英数字が Noto Sans で、ヒラギノと混ざる               | 動かした                  | デザインで受け入れるか、英数字の字形を別の書体で作って配る (ヒラギノは配れない。推測) |
| U+FFFF を超える字 (「𠮷」など) を端末の書体で描かない | MapLibre のコードで読んだ | 地名ではまれ。字形がないと描かれない (推測)                                           |
| 駅の点の重なり、名前の揺れ                            | 動かした                  | 名前でまとめる (試作)。揺れは OpenStreetMap を直すか、置き換えの表を持つ              |
| 地名がピンの下に隠れる (A も同じ)                     | 動かした                  | B は、ピンの層を地名の衝突の判定に入れれば、地名がピンを避ける (推測。試していない)   |
| 1km で線路が束になる                                  | 動かした                  | 狭い所では、JR の破線をやめて線路の線にする、などデザインで決める                     |

## 6. 表示 (クレジット) とライセンス (読んだ)

### 表示の決まり

- **OpenStreetMap**: 「© OpenStreetMap」を見える字で出し、openstreetmap.org/copyright にリンクする。地図の隅か横に置く。表示を見るのに操作を求めてはいけない。利用者が閉じたとき、地図を操作したとき、5 秒たったときは、たたんでよい。たたんだあとも「i」などから行けるようにする。初めから「i」のボタンだけにする MapLibre の既定の形では足りない (推測)
- **MapLibre**: ロゴを出す義務はない (静止画も同じ)。OpenStreetMap の表示が要る地図では、表示のボタンを隠さないよう書かれているが、自前で見える表示を出せば、OpenStreetMap の決まりは満たせる (推測)
- **Protomaps**: 「Protomaps」の表示はお願いで、義務ではない
- **Apple**: ロゴ、表示、リンクを、消したり、隠したり、変えたりしてはいけない (付属書 6 の 2.1)。隠す作りは、利用を止められる例に挙がっている (同 4)。位置は、HIG の余白 (左右 7pt、上下 10pt) を目安にする

### ライセンス

| 対象                                             | ライセンス                             | HINAMI で要ること                                                     |
| ------------------------------------------------ | -------------------------------------- | --------------------------------------------------------------------- |
| 地図のデータ (OpenStreetMap、Protomaps のタイル) | ODbL 1.0                               | 「© OpenStreetMap」を出す。タイルを表示するだけなら、共有の義務はない |
| 海岸線 (osmdata.openstreetmap.de)                | ODbL                                   | 同上                                                                  |
| Natural Earth (広い所の陸と境)                   | パブリックドメイン                     | なし                                                                  |
| 土地の被覆 (Daylight Landcover)                  | CC-BY 4.0                              | landcover の層を描くときだけ表示が要る。試作の style は描いていない   |
| Protomaps の地図のコード、go-pmtiles             | BSD-3                                  | 自前でビルドするとき                                                  |
| Protomaps の style                               | CC0                                    | なし (試作は使わず、自前で書いた)                                     |
| 字形 (Noto Sans)                                 | SIL OFL                                | アプリのライセンスの画面に載せる                                      |
| PMTiles の仕様                                   | パブリックドメインか CC0               | なし                                                                  |
| MapLibre Native                                  | BSD-2 (配布物の LICENSE.md で確かめた) | アプリのライセンスの画面に載せる                                      |

- 地図の画像やアルバムの静止画は ODbL の「生成物」(Produced Work) で、作っても派生データベースにはならない。好きな条件で持てる
- Protomaps を改変して商用で配るなら、「Protomaps」と違う名前にする

## 7. 日本全体のタイルと、配信の費用

### 大きさ (測った)

- `pmtiles extract --dry-run` で、Protomaps の 2026-12-09 のビルド (全世界 140GB) から日本を切り出す大きさを測った
  - 日本の陸地を囲む多角形 (自作の粗いもの)、z0〜15: **2.6GB**
  - 日本を囲む四角 (海を多く含む)、z0〜15: 3.7GB
  - 関東の四角、z0〜15: 408MB (実際に切り出した)
- アプリに入れて配るには大きすぎる。サーバーから配る

### Cloudflare R2 の料金 (読んだ)

- 保存: 1GB で月 $0.015 (2027-01-01 からの新しい契約は $0.0185)。毎月 10GB まで無料
- 読み出し (Class B): 100 万回で $0.36。毎月 1000 万回まで無料。転送料はかからない
- Protomaps の手引きは、R2 の前に Worker を置き、`/{z}/{x}/{y}.mvt` の形で配る。Worker は無料で 1 日 10 万回、有料は月 $5 で 1000 万回込み、超えると 100 万回で $0.30
- 端の置き場 (キャッシュ) を効かせるには、自前のドメインが要る。`r2.dev` の URL は開発用で、回数が絞られる
- Protomaps の手引きの試算: 月 1000 万タイル、キャッシュの当たり 50% で、Cloudflare なら月 $11.45 (無料の枠を含まない)

### 試算 (推測)

前提: 地図を 1 回開くと、ズームと移動で 50 枚のタイルを読む。キャッシュの当たりは 50%。保存の 2.6GB は無料の枠の内。ドメインの費用と、Worker の CPU 時間の課金は含めない。

| 規模                       | タイル (月) | R2 の読み出し                         | Worker                      | 計 (月) |
| -------------------------- | ----------- | ------------------------------------- | --------------------------- | ------- |
| PHASE 1 (10 人、1 日 3 回) | 4.5 万      | 無料の枠の内                          | 無料の枠の内                | **$0**  |
| 1 万人 (月 20 回)          | 1000 万     | 500 万回。無料の枠の内                | 有料の $5                   | 約 $5   |
| 10 万人 (月 20 回)         | 1 億        | 5000 万回。枠を超えた 4000 万回で $14 | $5 + 超えた 9000 万回で $27 | 約 $46  |

- Worker で `/{z}/{x}/{y}` の形にすると、ふつうのタイルと同じに扱われ、MapLibre のタイルのキャッシュとオフラインの取り置きが使える (推測)。`pmtiles://https://` で直接読む形は、MapLibre の文書が「取り置きとキャッシュに対応しない」とする (変更履歴には PMTiles のキャッシュを足したとあり、文書と食い違う。読んだ)
- Protomaps の地図は毎日ビルドされる。日本の分の切り出しと置き直しを、月に 1 回ほど回す仕組みが要る (推測)

## 8. アプリの大きさ (測った)

- 試作を Release で実機向け (arm64) にビルドし、MapLibre の分を測った
  - MapLibre.framework: **8.1MB** (うち本体 7.8MB)
  - zip で固めると 3.2MB
- App Store が端末ごとに削る分 (thinning) と、ダウンロードの大きさは、App Store Connect に上げないと分からない。ダウンロードの増え方は 3〜4MB ほどの見込み (推測)
- A は OS の MapKit を使うので、増えない

## 9. Mapbox (文書だけ。サインアップはしていない)

- B と同じく、style で色と書体を自由に決められる。Studio に書体を上げられる (読んだ)
- 端末の書体で、英数字も含めてすべての字を描く設定 (`allGlyphsRasterizedLocally`) がある。MapLibre の「英数字は Noto Sans」の問題が起きない (読んだ)
- 日本のデータに ZENRIN を使う (「一部の顧客向け」という但し書きがある)。OpenStreetMap より、鉄道や建物が細かい見込み (読んだ、推測)
- 使うにはアカウントとトークンが要る。モバイルは月の利用者数で課金し、2.5 万人まで無料、超えると 1000 人あたり $4.00 (読んだ)
- **ロゴと文字の表示の両方が要る**。ロゴを消せない (読んだ)
- 店の検索は Mapbox の地図に縛られる ([`map-places.md`](map-places.md))

## 10. エンジニアとしての推し

**B を推す。ただし、店の検索をオープンデータで賄えることが条件** ([`map-places.md`](map-places.md) の結論を待つ)。

- HINAMI の世界観 (紙の色の 2 つの紙面、墨と生成り、ヒラギノ) を地図にも通せるのは B だけ。A は色を変える手段が SDK になく、色を重ねる手は規約の上で危うい。暗い紙面が紺になる所は、紙面に合わせられない。地図は、日々とアルバムで何度も見る面なので、ここだけ OS の色になるのは世界観を割る
- B の 2 つの問題 (鉄道、書体) は、どちらも手当てが分かっていて、試作で効いた。書体は Info.plist の 1 行、鉄道はデータを補えば描ける
- 本番の B は、次の形が正しいと考える
  - 鉄道は、試作の名前で推すやり方ではなく、Protomaps の地図の作りに事業者を足して自前でビルドする。誤りが名前の揺れに左右されず、補いのデータという 2 つ目の元を持たずに済む
  - 配信は R2 の前に Worker を置き、`/{z}/{x}/{y}` で配る。端末のキャッシュとオフラインの取り置きが使え、圏外でも、前に見た地図が出る見込み (推測)
  - 「© OpenStreetMap」は自前の文字で出し、5 秒か操作でたたむ
- A と B を混ぜる形 (店を選ぶ画面は Apple の地図と検索、日々の地図とアルバムは B) は成り立たない。Apple の検索で選んだ店の位置は Map Data で、B の地図のピンに使えず (2.4)、長く持てない (2.5) (推測。規約を読んだ見立て)
- A を選ぶなら、SwiftUI の Map でなく MKMapView を包む (まとまりのため)。アルバムの静止画は保存せず、開くたびに作る
- 実機での速さ (ピンが 100 を超えたとき、暗い紙面の切り替え) は、どちらを採っても、本番の最初の試作で確かめる

## 11. 確かめていないこと

- 実機での描く速さ、電池、メモリ、発熱 (シミュレータでは測れない)
- ピンを押したときの選び方とシート (A の `MKMapView` の選択、B の `visibleFeatures(at:)`)
- VoiceOver。A のピンは view なので読み上げの要素になる。B の style の層のピンは view でないので、読み上げの要素を自前で足す (推測)
- 文字の大きさの設定 (Dynamic Type) に、地図の地名を合わせられるか
- R2 と Worker での配信、オフラインの取り置き
- A の地図に色を重ねる見た目と、それが規約で許されるか
- MapLibre の静止画からロゴと表示を消した見た目

## 出典

- OpenStreetMap: [Attribution Guidelines](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines)、[Licence and Legal FAQ](https://osmfoundation.org/wiki/Licence/Licence_and_Legal_FAQ)、[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)、[copyright](https://www.openstreetmap.org/copyright)
- Protomaps: [basemaps](https://github.com/protomaps/basemaps)、[LICENSE_DATA.md](https://raw.githubusercontent.com/protomaps/basemaps/main/LICENSE_DATA.md)、[Basemap Layers](https://docs.protomaps.com/basemaps/layers)、[Roads.java](https://raw.githubusercontent.com/protomaps/basemaps/main/tiles/src/main/java/com/protomaps/basemap/layers/Roads.java)、[Building a basemap](https://docs.protomaps.com/basemaps/build)、[Downloads](https://docs.protomaps.com/basemaps/downloads)、[毎日のビルド](https://build.protomaps.com/)、[basemaps-assets (字形)](https://github.com/protomaps/basemaps-assets)、[PMTiles](https://github.com/protomaps/PMTiles)、[go-pmtiles](https://github.com/protomaps/go-pmtiles)、[Cloudflare での配信](https://docs.protomaps.com/deploy/cloudflare)、[費用の試算](https://docs.protomaps.com/deploy/cost)
- MapLibre: [MapLibre Native iOS の文書](https://maplibre.org/maplibre-native/ios/latest/documentation/maplibre/)、[iOS の変更履歴](https://raw.githubusercontent.com/maplibre/maplibre-native/main/platform/ios/CHANGELOG.md)、[配布 (Swift Package)](https://github.com/maplibre/maplibre-gl-native-distribution)、[font-faces](https://maplibre.org/maplibre-style-spec/font-faces/)
- Apple: [HIG の Maps](https://developer.apple.com/design/human-interface-guidelines/maps)、[MKStandardMapConfiguration](https://developer.apple.com/documentation/mapkit/mkstandardmapconfiguration)、[MKMapSnapshotter](https://developer.apple.com/documentation/mapkit/mkmapsnapshotter)、[Place ID](https://developer.apple.com/documentation/mapkit/identifying-unique-locations-with-place-ids)、[Apple Developer Program License Agreement (付属書 6)](https://developer.apple.com/support/downloads/terms/apple-developer-program/Apple-Developer-Program-License-Agreement-English.pdf)、[静止画の保存を尋ねたフォーラムの問い](https://developer.apple.com/forums/thread/854613)
- Cloudflare: [R2 の料金](https://developers.cloudflare.com/r2/pricing/)、[公開バケット](https://developers.cloudflare.com/r2/buckets/public-buckets/)、[Workers の料金](https://developers.cloudflare.com/workers/platform/pricing/)
- Mapbox: [iOS の導入](https://docs.mapbox.com/ios/maps/guides/install/)、[料金](https://www.mapbox.com/pricing)、[表示の決まり](https://docs.mapbox.com/help/getting-started/attribution/)、[Streets v8](https://docs.mapbox.com/vector-tiles/mapbox-streets-v8/)、[地図のデータ](https://www.mapbox.com/about/maps)、[GlyphsRasterizationMode](https://docs.mapbox.com/ios/maps/api/11.36.1/documentation/mapboxmaps/glyphsrasterizationmode)
