# 地図の描き方の試作 (map-render)

[`map-render.md`](../../map-render.md) の比べに使った試作。SwiftUI のアプリ 1 つで、A (MapKit) と B (MapLibre Native と Protomaps の地図) を、起動の引数で切り替えて描く。本番のコードではない。

タイル、字形、鉄道と駅の GeoJSON、ビルドの成果物、画面の写真は、リポジトリに入れない (`.gitignore`)。作業用のフォルダ (下の `DATA` と `OUT`) に置く。

## 要るもの

- Xcode 27.2 と、iOS 27.2 のシミュレータ (比べは iPhone 18 Pro で撮った)
- `brew install pmtiles tippecanoe xcodegen imagemagick`
- node と python3 (style の JSON と、鉄道と駅の GeoJSON を作る)
- リポジトリの `pnpm install` (ピンの数字の Cormorant Garamond を、モックの依存から写す)

アカウント、API キーは要らない。ダウンロードするのは、Protomaps の公開ビルド (`build.protomaps.com`) と、Protomaps の字形 (`protomaps.github.io/basemaps-assets`) と、MapLibre の公式の配布 (Swift Package) だけ。

## 作り直す

```sh
DATA=/path/to/work   # タイルと字形を置く所 (リポジトリの外)
OUT=/path/to/work    # ビルドと写真を置く所 (リポジトリの外)
cd docs/records/research/2026-12-10/spike/render

# 1. 関東の PMTiles (z0-15、約 410MB)、Noto Sans の字形、鉄道と駅の GeoJSON、style の JSON を作る
DATA=$DATA scripts/prepare.sh

# 2. XcodeGen でプロジェクトを作り、シミュレータ用にビルドする (最後に .app のパスを出す)
OUT=$OUT scripts/build.sh

# 3. シミュレータに入れて、比べの写真を撮る (all|maps|swiftui|album|fonts|inset)
SIM=<シミュレータの UDID> DATA=$DATA SHOTS=$OUT/shots APP=<2 の .app> scripts/shots.sh all

# 4. 報告の比べ画像 (横 600px) を作る
SHOTS=$OUT/shots DEST=../../images scripts/compose.sh
```

`prepare.sh` の `BUILD` で、Protomaps の毎日のビルドの日付を変えられる (既定は `20261209`)。日本全体の大きさは `pmtiles extract ... --dry-run` で測れる。

## 起動の引数

`xcrun simctl launch <UDID> local.spike.HinamiMapSpike -data $DATA -engine maplibre -scale city` のように渡す。

| 引数                                   | 中身                                                                                      |
| -------------------------------------- | ----------------------------------------------------------------------------------------- |
| `-engine`                              | `mapkit` (MKMapView)、`swiftui` (SwiftUI の Map)、`maplibre` (既定)                       |
| `-scale`                               | `street` (恵比寿、約 1km 幅)、`city` (約 8km 幅、既定)、`region` (約 80km 幅)             |
| `-dark`                                | `YES` で暗い紙面                                                                          |
| `-screen`                              | `map` (既定)、`album` (行った土地の静止画を A と B で作る)、`fonts` (書体の試験)          |
| `-data`                                | `prepare.sh` の `DATA`。下の 4 つの既定の置き場所になる                                   |
| `-tiles` `-glyphs` `-rail` `-stations` | PMTiles、字形のフォルダ、鉄道と駅の GeoJSON を個別に指す                                  |
| `-bottomInset`                         | 下を覆う帯の高さ (pt)。タブバーといまの食事の帯の代わりを描き、ロゴと表示をその上へ動かす |
| `-debugTiles`                          | `YES` で MapLibre のタイルの境を出す                                                      |
| `-AppleLanguages`                      | `"(en)"` などで端末の言語を変える (書体の試験に使う)                                      |

## ファイル

| ファイル                       | 中身                                                                                      |
| ------------------------------ | ----------------------------------------------------------------------------------------- |
| `project.yml`                  | XcodeGen の定義。MapLibre 7.1.0、Info.plist の `MLNIdeographicFontFamilyName`             |
| `Sources/AppleMapView.swift`   | A。MKMapView (落ち着いた表示、ピン、まとまり) と、SwiftUI の Map                          |
| `Sources/LibreMapView.swift`   | B。style の読み込み、ピンとまとまりの層                                                   |
| `Sources/AlbumSnapshots.swift` | 行った土地の静止画を、MKMapSnapshotter と MLNMapSnapshotter で作る                        |
| `Sources/FontTestView.swift`   | 書体の試験。UIKit で名前を指定した文字と、MapLibre の文字を並べる                         |
| `Sources/PinArt.swift`         | モックのピン (台紙、写真、回数、選んだときの金) を画像にする                              |
| `Sources/Places.swift`         | ピンの見本。モックの店に、恵比寿の 3 つ (試作だけ) と家を足した                           |
| `style/make-style.mjs`         | B の style を、モックの `MapStandIn.tsx` と `colors.ts` の値から作る (明暗の 2 つの JSON) |
| `scripts/extract_rail.py`      | 鉄道を JR、新幹線、ほかの会社に分け、つながる線を 1 本にする (z12 のタイルから)           |
| `scripts/extract_stations.py`  | 同じ名前で 800m 以内の駅の点を 1 つにまとめる (z14 のタイルから)                          |
