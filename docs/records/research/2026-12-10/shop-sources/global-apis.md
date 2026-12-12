# 世界の商用の店 (POI) の検索 API とデータ (2026-12-10)

> 受け持ち: 日本で使える、世界の商用の店の検索 API と、買える店のデータ。前の調べ ([`docs/records/research/2026-12-10/map-places.md`](docs/records/research/2026-12-10/map-places.md)) と ADR-0006 の続き。
> 印: **読んだ** (一次情報で確かめた)、**測った** (自分で動かした)、**推測** (それ以外)。規約はすべて 2026-12-10 に読んだ。条項の原文は、決め手になるものだけを短く引く。
> 一次情報は 4 人で手分けして読み、決め手の条項 (Amazon 82.5、Foursquare の使い方の決まり、Stadia の ToS 30.4 と料金と出典、HERE の 2(a) と 7(c)、Google の 15〜16、Open Places API の規約) は、まとめる前に読み直した。
> アカウント・登録・API キー・有料の利用はしていない。測ったのは、キーの要らない公開の写し (Source Cooperative の FSQ OS Places) と、前の調べで手元に取った Overture だけ。

## 要点

1. **「選んだ店の名前・住所・位置を期限なく持てて、自前の MapLibre の地図と地図のない画面に出せる」商用の店の API は、大手にはない** (読んだ)。Foursquare Places API、Esri、HERE、TomTom、Azure Maps、Mapbox、Radar、Brave、Yelp、Tripadvisor、Google、Apple は、どれも保存を ID だけか、24 時間・30 日・6 か月までに限るか、自社の地図でしか出せない。POI のデータを売る会社 (Precisely、SafeGraph、dataplor ほか) は、契約が終わると消す義務か、社内の業務用に限る
2. **Amazon Location Service の Storage は、唯一「期限なく持てる」料金を出している** (SearchText・SearchNearby・GetPlace に $4/千回)。ただし AWS の規約 82.5(a) が、提供元が HERE のとき「日本の位置データの保存とキャッシュ」を一切禁じる。日本の提供元は公表されておらず、HERE の見込みが高い (推測)。AWS に書面で確かめるまで使えない
3. **使える見込みがあるのは、オープンデータを元にした、保存を許すホスト型だけ**。Stadia Maps (FSQ OS Places と OSM を引ける。Standard 月 $80 以上を契約している間だけ永続の保存を許す)、Open Places API (Overture をそのまま返す。保存は自由。ただし個人運営の新しいサービスで SLA なし)、Geoapify・LocationIQ・MapTiler (保存は自由だが店は OSM だけで、日本の飲食の網羅は 1 割)
4. **FSQ OS Places (Apache 2.0) は、Overture より日本の飲食を多く持つ** (測った。キーの要らない公開の写しの 2025-02-06 版)。日本の飲食は 133 万件、閉店の日付のないもの 116 万件 (Overture は 82 万件)。バー 24 万件、酒屋 4.4 万件 (Overture の酒屋は 0.8 万件)。5 つの駅の 500 m では、FSQ の飲食の 47% (2,187 件) が Overture にない。Overture の中の Foursquare 由来 (7.9 万件) は、FSQ の日本の飲食のごく一部しか表していない
5. **営業許可の一覧を物差しにすると** (国内の受け持ちが作った物差し。名前だけで照合)、FSQ の 2025-02 版は Overture の 2026-11 版より 5〜19 ポイント多く当たり、2 つを合わせると 63〜78% になる (Overture だけは 50〜62%)。吉祥寺の 1,239 件で Overture 62%、FSQ 69%、合わせて 78%。小布施町の 129 件で 52%、71%、73% (測った)。FSQ にだけ当たった組の 2 割ほどは別の店だったので、上乗せは少し小さく見るのがよい (吉祥寺の合わせた再現率は 75% 前後)
6. **商用の API を足すより、FSQ OS Places を Overture と並ぶ表として取り込むほうが筋が良い** (推測)。名前・住所・位置を期限なく持て、どの地図にも出せ、検索語も位置も外に送らない。ただし 2025-10 から配布にアカウントが要り、古い版には閉店した店が多く混ざる (2025-02 版の日本の飲食の 13% に閉店の日付が付き、付いていないものの 55% は、最後の確かめが 2023 年以前)
7. Google は 2025-06 から Places UI Kit を Google 以外の地図と使えるようにしたが、名前を写して持つ禁止は変わらない。Apple の Attachment 6 は 2026 年に変わっていない (読んだ)
8. **作り手に頼む登録**: (a) Foursquare の Places Portal の無料アカウント (最新の FSQ OS Places を取り、測り直す。最優先)、(b) Stadia Maps の 14 日の試用 (カード不要。日本の店がどれだけ当たるかを測る)。そのほかは頼まなくてよい

## 方法ごとの表

費用は、PHASE 1 = 月 1〜3 千回、1 万人 = 月 100〜300 万回、10 万人 = 月 1,000〜3,000 万回の検索として、公開の料金表から計算した (推測)。保存できない API は、店の名前を出すたびに引き直すので、実際はこれより多くかかる。

### 使える見込みがあるもの

| 方法                                            | 1 網羅 (日本の飲食)                                                                                                                          | 2 自前の地図・地図のない画面               | 3 期限なく持てるか                                                                     | 4 費用 (PHASE 1 / 1 万人 / 10 万人、月)                                    | 5 アカウント・契約                                                                                       | 6 鮮度                                                                     | 7 プライバシー                                       | 8 端末・圏外                         |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------ |
| **FSQ OS Places** (データを取り込む)            | 116 万件 (2025-02 版、閉店の日付なし。測った)。営業許可の物差しで 55〜71% (Overture は 50〜62%)、合わせて 63〜78% (測った)                   | 出せる。NOTICE の中身を保つ (読んだ)       | 持てる。Apache 2.0 で、取り消されない (読んだ)                                         | 無料 (データ)。検索のサーバーは自前                                        | Places Portal の無料アカウント (個人で可) か Hugging Face (組織名の宣伝利用に同意) か Snowflake (読んだ) | 毎月の版。`date_closed` あり。日本は 2025-08 から閉店の推定の対象 (読んだ) | 何も送らない                                         | 端末にもサーバーにも置ける           |
| **Stadia Maps** (ホスト型)                      | FSQ OS Places の絞った分 (約 1,400 万件 + 300 万件、世界) と OSM。日本の件数は非公表 (読んだ)。日本語の部分一致は改善中と自社が書く (読んだ) | 出せる。自社の地図に縛らない (FAQ。読んだ) | Standard 以上を契約している間だけ永続 (ToS 30.4)。Autocomplete の結果は対象外 (読んだ) | $80 / 約 $330〜780 / 約 $2,900〜8,900                                      | 個人で可。14 日の試用はカード不要 (読んだ)                                                               | 少なくとも毎月 (読んだ)                                                    | 利用者を追わない、と方針に書く。ログの保持日数は不明 | 不可 (Enterprise のオンプレミスは別) |
| **Open Places API** (ホスト型)                  | Overture をそのまま (日本 300 万件、全種類。読んだ)                                                                                          | 出せる (読んだ)                            | 持てる。「Everything, indefinitely」(読んだ)                                           | 2,500 回無料、$2.00〜0.63/千回 (前払い)。月 40 万回を超えると相談 (読んだ) | キーは個人で取れる。キーはサーバー側だけ (アプリから直接は呼べない)                                      | Overture に合わせるが保証なし (読んだ)                                     | 検索語と丸めた座標をログに残す (読んだ)              | 不可                                 |
| **Geoapify / LocationIQ / MapTiler** (ホスト型) | OSM だけ。前の調べで Apple の飲食の 9% (測った、前の調べ)                                                                                    | 出せる。OSM の帰属が要る (読んだ)          | 持てる (読んだ。MapTiler は FAQ で「ほとんどの使い方で」)                              | 無料 / $105〜500 / $950〜4,500 か要相談                                    | 個人で可                                                                                                 | OSM の取り込みに合わせる                                                   | 送る。Geoapify は 24 時間で消す (読んだ)             | 不可                                 |

### 確かめ待ち

| 方法                                    | 1 網羅                                                                                      | 2 自前の地図・地図のない画面                  | 3 期限なく持てるか                                                                                          | 4 費用 (月)                                                                       | 5 アカウント・契約                          | 6 鮮度                   | 7 プライバシー                         | 8 端末・圏外 |
| --------------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------ | -------------------------------------- | ------------ |
| **Amazon Location Service** (Places v2) | 日本の店は自己評価で最上位の「Comprehensive」(読んだ)。提供元は非公表 (HERE の見込み。推測) | ほかの地図に出すのを禁じる条項はない (読んだ) | **日本は持てない見込み**。Storage の料金はあるが、82.5(a) が HERE の日本の位置データの保存を禁じる (読んだ) | Core $0.50/千回、Stored $4/千回 (東京)。$0.5〜12 / $500〜12,000 / $5,000〜120,000 | AWS アカウント (個人、カード)。最低料金なし | 閉店の項目は見当たらない | 提供元へは匿名にして送る (FAQ。読んだ) | 不可         |

### 使えないもの (理由)

| 方法                                 | 使えない理由 (決め手)                                                                                                                                                                                                    | 網羅などの補足                                                                         |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| Foursquare Places API                | 期限なく持てるのは `fsq_place_id` だけ (速さのためだけ)。ほかの項目は従量課金では持てず、Enterprise でも端末に 24 時間 (使い方の決まり、2026-02-12。読んだ)。解約したら ID も消す (基本規約 14 条)                       | 日本 777 万件 (全種類、2023-04 の質で絞った数。読んだ)。Pro は 500 回無料、$15〜9/千回 |
| Esri ArcGIS Places                   | 「You cannot permanently store places or place details」(読んだ)。中身は FSQ OS Places の 2025-09 版                                                                                                                     | 自分で FSQ OS Places を取り込めば同じデータを持てる                                    |
| HERE (Geocoding & Search)            | 保存は 30 日まで。契約が終われば 30 日以内に使うのをやめる (Platform Terms 2(a)、7(c)、2026-11-14 施行。読んだ)。他社と比べて測ることも禁じる (3(c)(viii))                                                               | 日本の地図の元は GeoTechnologies (MapFan) (読んだ)。月 5,000 回無料                    |
| TomTom                               | 保存は禁止 (端末のキャッシュだけ) (11.4、2026-12-01。読んだ)。Orbis の検索の対応国に日本がない (読んだ)                                                                                                                  | 比べて測ることも禁じる (11.6.10)                                                       |
| Azure Maps                           | 他社の地図に出すのを禁じる。保存は 6 か月まで (Product Terms。読んだ)。新しい Search API に店の種類で探す口がない (読んだ)                                                                                               | Bing Maps for Enterprise は 2028-06-30 まで                                            |
| Mapbox Search Box                    | 店の結果は Mapbox の地図と一緒にしか使えない (Product Terms 2.7.5)。一時の結果は保存不可 (2.7.2)。2026-10-20 版で、日本向けの Product Terms も同じ (読んだ)                                                              | 前の調べの見立てどおり                                                                 |
| Radar                                | 30 日を超える保存と、店のデータベース作りを禁じる (Terms 2(d)。読んだ)                                                                                                                                                   | 無料枠なし、年契約                                                                     |
| Brave Search API (Place search)      | 一時の保存だけ。解約時に消す (Terms。読んだ)                                                                                                                                                                             | Yelp・Tripadvisor の評価を含む                                                         |
| Yelp Places API                      | 24 時間まで (API Terms 5(a)、2026-09-22)。個人のメールアドレスでは申し込めない (読んだ)                                                                                                                                  | 月 $229 から                                                                           |
| Tripadvisor (Terra Discover)         | 持てるのは Location ID だけ。ほかの利用者の投稿と並べてはいけない (Master Terms 3.4.5) (読んだ)。旧 Content API は 2026-08-31 に終了                                                                                     | 1 件ごとの課金                                                                         |
| POI のデータを売る会社               | Precisely: 契約中だけ、終われば消す。SafeGraph: 1 年で消す。dataplor: 社内の業務用だけ (見本の契約書)。Dewey は学術用、Data Axle・Echo・Xtract は日本外 (読んだ)                                                         | dataplor は閉店の扱いがいちばん良い (状態と履歴)。日本 1,500 万件超 (抜粋)             |
| Google Places (と Places UI Kit)     | 名前・住所を写して持てない (Terms 3.2.3(a)(iii))。Places API は Google 以外の地図に出せない (Service Terms 15.2)。UI Kit は 2025-06-04 から Google 以外の地図と使える (16.1) が、写して持つ禁止は残る (16.3(c)) (読んだ) | 2026 年の改定で、店の保存の条項は変わっていない                                        |
| Apple MapKit                         | Attachment 6 の 2.4、2.5 は 2025-12 の版と同じ (読んだ)                                                                                                                                                                  | 前の調べのまま                                                                         |
| Google を抜き出す業者 (SerpApi など) | Google の規約が、店の一覧のデータベースを作ることと写すことを禁じる。Google は 2025-12-19 に SerpApi を訴えた (読んだ)                                                                                                   | ウェブで調べてピンを立てる案は、別の受け持ち (web-lookup.md)                           |
| OpenCage                             | 店の検索に向かない (自社の FAQ) (読んだ)                                                                                                                                                                                 | 保存の条件は最良 (解約後も消さなくてよい)                                              |

国内の API (Yahoo! ローカルサーチ、ホットペッパー、ZENRIN) は国内の受け持ちが扱う。こちらで見た範囲では、Yahoo! は Web API が非商用だけでキャッシュも禁止、ホットペッパーは 24 時間以内に更新が要り第三者の DB への複製を禁止 (読んだ)。

## 1. 測ったこと: FSQ OS Places の日本 (2025-02-06 版)

### 手に入れ方

- 公式の配布 (Places Portal、Hugging Face、Snowflake) はアカウントが要る (読んだ)。公式の公開 S3 は LICENSE と NOTICE だけ (前の調べ)
- **Source Cooperative の `fused/fsq-os-places` に、2024-11-19、2024-12-03、2025-01-10、2025-02-06 の 4 版の写しがあり、キーなしで読める** (測った。Apache 2.0 なので再配布は正当)。位置で分けた GeoParquet で、2025-02-06 版は 81 ファイル、16.9 GB。DuckDB で緯度経度の範囲を絞って読むと、日本を囲む範囲 (経度 122〜154、緯度 20〜46) が 25 秒、443 MB で取れた
- 新しい版 (2025-03 以降) は、この写しにない。最新 (2026-11 の版、世界 1 億 958 万件) を測るには、作り手のアカウントが要る

### 件数 (測った)

| 項目                                         |             FSQ OS Places (2025-02-06) | Overture (2026-11-18.0、前の調べ) | OSM (前の調べ) |
| -------------------------------------------- | -------------------------------------: | --------------------------------: | -------------: |
| 日本の全件                                   | 4,784,917 (うち閉店の日付あり 410,020) |                         約 300 万 |              — |
| 飲食 (Dining and Drinking)                   |                              1,329,835 |                           821,158 |        206,393 |
| うち閉店の日付がない                         |                              1,160,945 |            — (閉店の項目はほぼ空) |              — |
| バー                                         |                                240,395 |                                 — |              — |
| カフェ・喫茶                                 |                                148,423 |                                 — |              — |
| パン屋                                       |                                 32,834 |                                 — |              — |
| 酒屋 (Liquor / Wine / Beer Store、Sake Shop) |                                 43,991 |                             7,878 |          6,908 |
| 日本語の名前がある (飲食、閉店の日付なし)    |                                    85% |              66〜89% (地点による) |        62〜93% |
| 住所がある (同)                              |                                    82% |                                 — |              — |

- 実数の目安 (経済センサスの飲食店 43 万事業所) の 2.7 倍ある。閉店の日付が付いていない閉店、重複、店でないものが多く混ざっていると見られる (推測)
- **鮮度**: 閉店の日付のない飲食 116 万件のうち、`date_refreshed` が 2024〜2025 年のものは 52.8 万件 (45%)。2010〜2013 年に作られた店が 49% を占める (Foursquare が日本で盛んだった頃。推測)。2024 年に作られた店は 3.96 万件
- `date_closed` の付いた飲食は 16.9 万件。年ごとに 2018 年 1.9 万、2023 年 1.9 万、2024 年 2.8 万
- **Overture の中の Foursquare 由来との関係**: Overture の日本を囲む範囲 (韓国の一部を含む) で、出典が Foursquare の記録は 31.9 万件 (全種類)。FSQ の日本の飲食 (閉店の日付なし) 116 万件のうち、ID が Overture の Foursquare 由来の記録と一致するのは 7.2 万件だけ。Overture は 1 件に 1 つの出典しか残さないので、Meta の記録とまとめられた FSQ の店は見えないが、それを入れても、FSQ の店の多くは Overture に入っていない (下の 5 地点を参照)

### 5 つの駅のまわり 500 m (測った)

前の調べと同じ 5 地点、同じ名前の照合の決まり (80 m 以内で名前が近い。`analyze.py` の関数をそのまま使った)。

| 地点         | Apple の飲食 (前の調べ) | Overture の飲食 | FSQ の飲食 (閉店の日付なし) | うち 2024 年以降に確かめ直し | FSQ のうち Overture にもある |  FSQ にしかない | Overture のうち FSQ にもある | 合わせた件数 |
| ------------ | ----------------------: | --------------: | --------------------------: | ---------------------------: | ---------------------------: | --------------: | ---------------------------: | -----------: |
| 恵比寿       |                   2,263 |           1,857 |                       2,695 |                        1,345 |                        1,421 |           1,274 |                  1,271 (68%) |        3,131 |
| 西荻窪       |                     734 |             617 |                         781 |                          492 |                          426 |             355 |                    414 (67%) |          972 |
| 金沢         |                     619 |             509 |                         742 |                          440 |                          412 |             330 |                    382 (75%) |          839 |
| たまプラーザ |                     249 |             277 |                         408 |                          225 |                          204 |             204 |                    189 (68%) |          481 |
| 小布施       |                      36 |              36 |                          57 |                           29 |                           33 |              24 |                     31 (86%) |           60 |
| **計**       |               **3,901** |       **3,296** |                   **4,683** |                    **2,531** |                    **2,496** | **2,187 (47%)** |              **2,287 (69%)** |    **5,483** |

- FSQ は、どの地点でも Overture より多く、Apple の件数も上回る。FSQ にしかない 2,187 件が、実在する店か、閉店・重複かは、この数だけでは分からない。前の調べの Apple の店は規約に合わせて消してあるので、Apple を基準にした再現率は測れなかった
- そこで、別の受け持ちが飲食店の営業許可の一覧で作った物差しで測った (次の表)

### 営業許可の物差しでの再現率 (測った)

物差しは、国内の受け持ちが作業中の `scripts/permit_ruler_lib.py` (2026-12-10 の状態)。営業許可を受けた飲食店のうち、店の名前で照合して見つかる割合。照合の決まりは物差しのもの (地域の語と「〜店」を除き、一般語は合わせない)。FSQ の写しに電話番号の列を入れていないので、**Overture も FSQ も名前だけ**で比べた (国内の受け持ちの Overture の数は、電話番号も使って 60% / 52% / 71%)。

| 物差し                                                                           | 許可の件数 | Overture (2026-11) | FSQ (2025-02、閉店の日付なし) | FSQ (2025-02、すべて) | Overture か FSQ |
| -------------------------------------------------------------------------------- | ---------: | -----------------: | ----------------------------: | --------------------: | --------------: |
| A: 5 地点の 500 m (厚労省の営業許可のオープンデータ。座標あり、100 m 以内で照合) |        186 |                50% |                           55% |                   56% |         **63%** |
| B: 小布施町 (長野県の一覧。町内すべてを、駅から 4 km 内の店と照合)               |        129 |                52% |                           71% |                   71% |         **73%** |
| B: 吉祥寺 (東京都の一覧。吉祥寺本町・南町を、駅から 1.5 km 内の店と照合)         |      1,239 |                62% |                           69% |                   73% |         **78%** |

許可を初めて受けた年で分けると (FSQ は閉店の日付なし。A のオープンデータは 2021 年からなので、A の「2023 年まで」は 2021〜2023 年):

| 物差し      | 2023 年まで: 件数 / Overture / FSQ | 2024 年から: 件数 / Overture / FSQ |
| ----------- | ---------------------------------- | ---------------------------------- |
| A: 5 地点   | 88 / 60% / 72%                     | 98 / 41% / 40%                     |
| B: 小布施町 | 55 / 51% / 82%                     | 74 / 53% / 62%                     |
| B: 吉祥寺   | 681 / 64% / 73%                    | 558 / 61% / 65%                    |

- **FSQ は、2 年近く古い版でも、Overture より 5〜19 ポイント多く当たる**。2 つを合わせると 63〜78% で、Overture だけより 13〜21 ポイント上がる
- 差は、前からある店 (2023 年までの許可) で大きい (小布施町 82% 対 51%)。2024 年からの店は、FSQ の版 (2025-02) が古いので差が縮む。最新の版なら上がる見込み (推測)
- 閉店の日付のある店まで含めると、吉祥寺で 69% が 73% になる。閉店の印が付いた店にも、営業許可のある店 (同じ名前の別の店、移転、印の誤り) が混ざる
- 注意: FSQ は Overture より候補が多いので、名前の照合の誤りも増えうる。B (吉祥寺と小布施町) で、FSQ にだけ当たり Overture に当たらなかった 214 組から 60 組を無作為に抜いて目で見ると、**別の店は 10〜12 組** (「ジャム」と「スコーン＆ジャム専門カフェ」、「小布施ハイウェイオアシス」と「ハイウェイオアシス交差点」、「マモカフェ」と「カフェド 銀座みゆき館」など)。残りの 48〜50 組は同じ店 (「沖縄酒場 ゆい」、「赤から吉祥寺北口店」と「赤から 吉祥寺店」、「KHUCHAI」と「KHAUCHAI」など)。この 2 割を差し引くと、合わせた再現率は吉祥寺で 75% 前後、小布施町で 69% 前後になる (推測)。Overture の側の照合の誤りは、国内の受け持ちが見ている
- 抜いた組は [`fsq_measure/fsq_only_samples.tsv`](fsq_measure/fsq_only_samples.tsv) (店の名前を含むので作業用の場所に置いた)

## 2. 方法ごとの詳細

### 2.1 FSQ OS Places (データを取り込む)

- 結論: **使える。Overture と並ぶ表として取り込むのがよい** (推測)。前の調べの「OSM と Overture を別の表で持ち、引いた結果を並べる段で重複をまとめる」形に、3 つ目の表として足す。ODbL の表 (OSM) と混ぜないこと、Overture とまとめた表を作るなら、Apache 2.0 と CDLA-Permissive-2.0 の帰属を両方保つこと
- 許諾: Apache 2.0。NOTICE.txt の中身を保つ (読んだ。公式の S3 の NOTICE.txt)。Foursquare の Places API の規約 (保存不可、Powered by Foursquare、ODbL との統合の禁止) は、API で受け取ったデータに当たり、OS Places を直接取り込むときは当たらない (読んだ。API の規約と OS Places の許諾は別の文書)
- **API と OS Places をつながない**: `fsq_place_id` は API と OS Places で同じ (読んだ。項目の説明で、旧 venue ID と同じ)。だが「API で探して ID だけ受け取り、名前は OS Places の表から引く」形は、API の規約 (ID の保存は速さのためだけ、AUP IV のデータセットの結合の禁止、解約時に受け取ったデータを消す義務) に触れるおそれがある (推測)。OS Places を自前で検索する形にする
- 配布: 2025-10 から、Places Portal (無料アカウント)、Hugging Face (ログインと、組織名・肩書・国の入力、組織名を Foursquare の宣伝に使ってよいという同意)、Snowflake (読んだ)。Portal の利用規約は、登録しないと読めない (読んだ: 公開のページがない)。Apache 2.0 のデータそのものに Portal の規約が条件を足すかは、登録して確かめる
- 鮮度: 毎月の版。日本は 2025-08 から閉店の推定 (Closed Model) の対象 (読んだ: リリースノート)。2026 年の日本の新しい店は、版ごとに 1.0〜3.8 万件 (読んだ: 2026-03〜09 の上位 10 か国の表)。2025-11 から Overture の取り込みを国ごとに始めた (英国、カナダ、豪州、仏独、韓国など)。リリースノートに日本の名はない (読んだ)
- 大きさ: 日本の範囲の全項目 (地物の形を除く 14 列) で 443 MB の parquet (測った)。飲食だけに絞り、名前・住所・位置・業種・日付に限れば、Overture の日本の飲食 (82 万件で表だけ 116 MB、前の調べ) の件数の比で 160 MB ほどの見込み (推測)

### 2.2 Stadia Maps

- 結論: **条件つきで使える。ホスト型で FSQ OS Places を引ける唯一の候補**。ただし日本の当たり方は測っていない
- 元のデータ: openstreetmap、openaddresses、whosonfirst、geonames、foursquare の 5 つ。Overture は入っていない (読んだ: Sources のページ)。Foursquare は質で絞った約 1,400 万件に、2026-04 に 300 万件を足した (読んだ: ブログ)。FSQ OS Places 全体 (1 億件超) よりかなり少ないので、日本の小さな店がどれだけ入っているかが鍵 (推測)
- 保存: ToS 30.4「Geocoding Results may be stored permanently (for example, saved as a column in your own database) for so long as you maintain an active Standard, Professional, or Enterprise subscription」(読んだ、2026-11-09 版)。**契約をやめたあとに持ち続けてよいとは書かれていない**。対象は Forward、Reverse、Structured、Place Lookup で、Autocomplete は対象外。8 条 5 項はクライアントのキャッシュを 7 日までとし、6 項は派生データベースの作成を禁じる (読んだ)
  - 逃げ道 (推測): 結果の `gid` が `foursquare:<fsq_place_id>` や `openstreetmap:...` なら、記録に写す名前・住所・位置を、自前で持つ FSQ OS Places (Apache 2.0) や OSM の写しから引き直せば、Stadia の契約に依らずに持てる。ただし、それなら初めから自前で検索すればよい
- 費用: Autocomplete v2 は 1 クレジット、Forward・Reverse・Place Lookup は 20 クレジット。Standard $80 (750 万クレジット、超過 2¢/千)、Professional $250 (2,500 万、1.5¢/千) (読んだ)。1 回の検索を 20 クレジットとして、PHASE 1 は保存のため Standard の $80、1 万人は $330〜775、10 万人は $2,900〜8,900 (推測)
- 日本語: 2026-07 のブログに「特定の東アジアの文字での部分一致を引き続き直している」(読んだ: ブログ)。2 文字の店名が引けるかは測るまで分からない
- 鍵の要らない入口は、ブラウザの localhost の開発用だけ (読んだ: 認証のページ)。curl から試すには、ブラウザの送る Origin を装う必要があるので、試していない

### 2.3 Open Places API

- 結論: **条件つき**。中身は Overture (2026-11-18.0) そのもので、HINAMI が自前で持つ Overture の表と同じ。自前のサーバーを持たずに済む点だけが利点
- 保存: data-rights のページに「Everything, indefinitely」「cache, store, redistribute, and mix」(読んだ)。規約 (2026-06-20 発効) 自体には保存の条項がない
- 制約: キーはサーバー側だけ (規約 1、3 条。アプリに埋め込めないので中継が要る)。SLA、稼働の保証、更新の予定の保証なし。サービスは止めることがある (7 条)。運営は個人で、会社名と国の表示がない (読んだ)
- 公開のデモで 2 回試した (測った: 公開のデモ): 恵比寿の座標で「ラーメン」は種類として読まれず、名前に「ラーメン」を含む遠い店が返った。「一蘭」は 4 km 以上先から返り、近い渋谷の店は出なかった

### 2.4 Geoapify、LocationIQ、MapTiler、OpenCage

- 保存はどれも自由か、ほぼ自由 (読んだ)。Geoapify の Places FAQ「cache, store, and redistribute the results ... without any additional limits」、LocationIQ の ToS「You can store response data forever」、MapTiler の FAQ「for most use cases, you are allowed to store the results ... permanently」(規約 6 条の見出しが「Usage Requiring Custom Agreement」で、少しあいまい)、OpenCage の FAQ「Do I have to delete the results after I stop being a customer? No」
- だが店は OSM だけ (Geoapify の Places は「We use the OpenStreetMap as the data source」、MapTiler の POI は OSM、LocationIQ の Nearby は osm_id。読んだ)。前の調べで、OSM は Apple の地図の飲食の 9% しか持たない。HINAMI が自前で OSM の表を持つのと網羅は変わらない
- OpenCage は店の検索に向かない (「we do not have all the restaurants and stores that Google has」。読んだ)

### 2.5 Amazon Location Service

- IntendedUse=Storage は、Geocode、ReverseGeocode、GetPlace、SearchText、SearchNearby で選べ、Autocomplete と Suggest では選べない (読んだ: 開発者ガイドの IntendedUse の表)。「If you are going to store the results (even for caching purposes), you must choose the storage option」
- **AWS Service Terms 82.5 (HERE を提供元にするとき、2026-12-04 更新)**: (a) "Store or cache any Location Data for Japan, including any geocoding or reverse-geocoding results." を禁じる (読んだ)
- 82.4(a) は、保存の例外を「経路を 30 日まで」「geocoding と reverse-geocoding の結果」「法令のため」と書き、店の検索の結果を名指ししていない (読んだ)。開発者ガイドの料金の説明 (Storage は期限なく持てる) と、規約の書き方がずれている
- 日本の POI は「Comprehensive」(読んだ: Data quality のページ)。新しい API は提供元を選べず、日本の提供元は書かれていない (読んだ)。HERE の見込み (推測)。HERE なら、Storage を選んでも日本の結果は持てない
- 82.4(d) は、ODbL などの継承型のライセンスと混ぜて開示の義務を生むことを禁じる (読んだ)。OSM の地図の上にピンを出すだけなら当たらない見込み (推測)
- 問い合わせるなら: (1) Places v2 の日本の提供元、(2) 日本の結果を Storage で期限なく持ってよいか、(3) 82.4(a) の例外に店の検索の結果が入るか。答えが「持てる」なら、日本で唯一の「商用の網羅 + 期限なく持てる」になる。費用は、検索は Core ($0.50/千回)、選んだ 1 件の GetPlace だけ Stored ($4/千回) にして、1 万人で月 $500〜1,500 + 保存分 (推測)

### 2.6 Foursquare Places API

- 使い方の決まり (2026-02-12 更新。読んだ): `fsq_place_id` は「unlimited caching (solely to improve the performance of your application)」。ほかの項目は、Enterprise で「24-hour local-device caching only (no server-based caching is permitted)」、Pay as You Go と Sandbox で「no caching permitted」
- 利用規範 (AUP) は、ODbL・CDLA などの share-alike のライセンスと統合して、Foursquare の配布が条件付けられることを禁じる (読んだ)。基本規約 14 条で、解約したら受け取ったデータのすべての複製を消す (読んだ)
- 日本の件数: 7,766,947 (全種類。「venue reality score が medium 以上」で数えた 2023-04 時点。251 か国で 3 位。読んだ: Supported countries の元の CSV)。これは Places API 全体の数で、OS Places の数ではない
- 料金: Pro は月 500 回無料 (宣伝文は 10,000 回で食い違い)、$15〜9/千回 (読んだ)

### 2.7 Esri ArcGIS Places

- 元は「September 2025 Open Source data from Foursquare」(読んだ)。REST の文書に「You cannot permanently store places or place details for future use.」(読んだ)
- 1 回の結果は 1 人の利用者にだけ、表示のためだけ (ArcGIS Location Platform Agreement 3.1 d.2、d.3)。友だちに記録を見せる機能とぶつかる (推測)
- 同じデータは FSQ OS Places を自分で取り込めば、制限なく、14 か月新しい版で持てる

### 2.8 HERE

- Platform Terms (2026-11-14 施行) 2(a) (読んだ): HERE 以外のものと重ねて表示する権利がある (iii)。ただし「The HERE Content for Japan may only be used with non-HERE content for point of interest, visual content or dynamic content (e.g., traffic).」キャッシュは「In the absence of a caching header, you may cache Results for up to 30 days」、その先は「Results may only be stored beyond the foregoing caching periods during the remainder of your Subscription Plan for record retention for audit and legal compliance purposes」
- 7(c): 終了から 30 日以内に HERE のものの利用と配布をやめる (読んだ)
- 3(c)(viii) は、他社のデータを比べるために HERE を使うことを禁じる (読んだ)。Overture や FSQ と網羅を比べる測り方は、規約に触れるおそれがある
- 保存の権利を買える契約が公開の料金表にない (住所の永続の結果を「要相談」とする行だけ)

### 2.9 TomTom、Azure Maps、Mapbox

- TomTom: 規約 (2026-12-01) 11.4 で保存を禁じ、11.6.1 で派生データベースを禁じる。Orbis の検索の対応国の表 (2024-11-28) に日本がなく、旧版も日本は市の単位までで店の欄がない (読んだ)。使ってよいアプリの定義が「人や車の位置を管理・追跡する機能を含む」で、文字どおりに読むと記録アプリは当たらない
- Azure Maps: Product Terms で、結果の保存は 6 か月か応答の期限の短いほうまで、他社の地図に出すのを禁じる。新しい Search (2026-01-01) には店の種類や近くを探す口がない (読んだ)
- Mapbox: Product Terms (2026-10-20) 2.7.5「not use any POI Results … except in conjunction with a Mapbox Map」、2.7.2 一時の結果は保存もキャッシュも不可、2.7.6 持てるのは Mapbox の ID だけ (読んだ)。日本向けの Japan Product Terms も同じ 2.7.5 を持つ。Search Box の対応地域は「米国・カナダ・欧州」

### 2.10 Radar、Brave、Yelp、Tripadvisor

- Radar: Terms 2(d)「(ii) use Radar's geocoding, autocomplete, or place search APIs to develop a database of addresses or points of interest; or (iii) pre-fetch, cache, index, or store any address or point of interest data ... for more than thirty (30) days」(読んだ)
- Brave Search API: Terms (2026-09-01) で「store, cache, or create a database of Search Results ... other than transient storage」を禁じ、解約時に消す。Place search は世界 2 億件で、Yelp・Tripadvisor の評価を含む (読んだ)
- Yelp Places API: API Terms (2026-09-22) 5(a) で 24 時間を超える保存を禁じる (事業者の ID は裏の照合のためだけ持てる)。5(g) で、Yelp の緯度経度を、オープンソースの地図に寄与する形で使うことを禁じる。会社のメールアドレスが要る (読んだ)
- Tripadvisor: 旧 Content API は 2026-08-31 に終わり、Terra Discover に移った。保存は Location ID だけ。3.4.5 で、ほかの利用者の投稿と並べることを禁じる。HINAMI は利用者の記録そのものなので当たる (読んだ)

### 2.11 POI のデータを売る会社

| 会社                                        | 日本                                                                | 決め手 (読んだ)                                                                                                                  |
| ------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Precisely (World POI)                       | 対象国に入る。件数は非公表                                          | Data APIs の説明 (2026-09-14):「caching ... is allowed during the license term」「upon expiration/termination ... shall delete」 |
| SafeGraph Places                            | 「例外の市場」として扱いがある (中身は不明)                         | ToS 冒頭「THIS IS A 1-YEAR LICENSE. YOU MUST DELETE THE DATA AFTER 1 YEAR.」第三者に見せてよいのは「non-material portions」だけ  |
| dataplor                                    | 日本 1,500 万件超 (抜粋)                                            | 見本の契約書 4.2「internal business purposes」、4.4 第三者が引ける形での公開を禁止                                               |
| Advan                                       | 米国・カナダの来店データ (SafeGraph の Patterns を 2022 年に買った) | 店名の出どころにならない                                                                                                         |
| Dewey、Data Axle、Echo Analytics、Xtract.io | 学術用か、日本外                                                    | —                                                                                                                                |
| Factori、Unacast、Veraset                   | 移動のデータの会社。条項は分からない                                | —                                                                                                                                |
| xMap                                        | 日本の飲食 60.9 万件、閉店の項目あり                                | 口コミ数・価格帯・予約まで持つので、他社のサイトから抜き出した可能性が高い (推測)。使わない                                      |

### 2.12 Google と Apple (2026 年の変化の確かめ)

- Google の Service Specific Terms (最終更新 2026-12-09。読んだ): 15.2 で Places API の内容を Google 以外の地図と使うことを禁じ、15.3 で緯度経度は 30 日まで。16.1「Customer may use Places UI Kit in Customer Applications with or without any map, including a non-Google Map. This clause will prevail over the No Use with Non-Google Maps clause of the Agreement.」ただし 16.3(c) で、キャッシュ、書き出し、Google の内容から内容を作ることの禁止は残る
  - HINAMI に当てはめると: UI Kit で Google の店の部品を MapLibre の地図の横に出すことはできるが、選んだ店の名前を記録に写すことはできない。持てるのは place_id だけで、閉店して引けなくなると名前は消える。前の調べの結論は変わらない (推測)
- Google の本体の規約 3.2.3 は 2025-07-14、2026-06-23、2026-08-26 の版で本文が同じ。EEA 向けの規約は請求先が EEA のときだけで、日本に当たらない (読んだ)
- Apple: Attachment 6 は、2025-12-13 の保存版と今のページで同じ (読んだ)

## 3. 作り手に登録を頼むもの

| 優先     | サービスと登録                                                          | 個人で可能か        | 費用                                          | 何のため                                                                                                                                                                                                                                                    |
| -------- | ----------------------------------------------------------------------- | ------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1        | **Foursquare の Places Portal の無料アカウント** (FSQ OS Places の取得) | 可 (無料アカウント) | 無料                                          | 最新の版 (2026-11) を取り、日本の飲食の件数、閉店の日付、Overture との重なり、営業許可の物差しでの再現率を測り直す。Portal の利用規約を読み、Apache 2.0 のデータに条件が足されていないかを確かめる。Hugging Face は組織名を宣伝に使う同意が要るので勧めない |
| 2        | **Stadia Maps の 14 日の試用**                                          | 可                  | 無料 (カード不要)。使うなら Standard 月 $80〜 | 日本の店がどれだけ当たるか (FSQ 由来がどれだけ入っているか、2 文字の店名、撮った位置の近くの店) を測る                                                                                                                                                      |
| 3 (任意) | Open Places API の無料キー                                              | 可                  | 無料 (2,500 回、カード不要)                   | 自前の Overture と同じ中身なので、測る価値は小さい。自前のサーバーを持たない形を比べるときだけ                                                                                                                                                              |
| 4 (任意) | AWS アカウントと、Amazon Location の問い合わせ                          | 可 (カード)         | 問い合わせは無料                              | 日本の Places v2 の提供元と、Storage で日本の結果を期限なく持てるかを、書面で確かめる。持てないと答えが来る見込みが高い (推測)                                                                                                                              |

頼まなくてよいもの: Foursquare Places API、Esri、HERE、TomTom、Azure Maps、Mapbox、Radar、Brave、Yelp、Tripadvisor、POI のデータを売る会社 (規約で記録に名前を持てない)。

## 4. 測るとよいもの

1. **最新の FSQ OS Places の網羅と閉店** (作り手の Portal のアカウントが要る): 日本の範囲を取り、この調べの [`fsq_vs_overture.py`](fsq_vs_overture.py) と [`fsq_permit_ruler.py`](fsq_permit_ruler.py) をそのまま回す。2025-02 版との差で、閉店の推定 (2025-08 から日本も対象) がどれだけ効いたかを見る。指標は、営業許可の物差しでの再現率と、FSQ にしかない店のうち物差しに合う割合
2. **FSQ にしかない店は本物か**: 5 地点の FSQ にしかない 2,187 件から 50〜100 件を抜き、営業許可の一覧 (住所) と照らす。合わないものを、閉店・重複・店でないものに分ける
3. **Stadia の日本の当たり方** (試用のキーが要る): 営業許可の物差し (吉祥寺 1,239 件) の店名を、吉祥寺駅を中心に Search と Autocomplete に投げ、正しい店が 5 件までに返る割合と、返った `gid` の出典 (foursquare か openstreetmap か) を数える。2 文字の店名 (松屋、鼎など) と、かなと漢字の揺れ (すし・寿司) も入れる。HERE と TomTom は規約で比べて測ることを禁じるので、測らない
4. **閉店の扱いを比べる**: FSQ の `date_closed` と、Overture の `operating_status` と、営業許可の廃業の日付を、同じ店で突き合わせる

## 測り方 (同じことをするための手順)

スクリプトは作業用の場所に置いた。

- [`fsq_extract_jp.py`](fsq_extract_jp.py): Source Cooperative の一覧 (curl で取った XML) からファイルの URL を作り、DuckDB (PyPI の duckdb 2.0.1) で日本を囲む範囲を取り出す

  ```sh
  curl -s "https://data.source.coop/fused/fsq-os-places/?list-type=2&prefix=2025-02-06/" -o list.xml
  python -I fsq_extract_jp.py list.xml fsq_jp_bbox_2025-02-06.parquet
  ```
- [`fsq_vs_overture.py`](fsq_vs_overture.py): 前の調べの `analyze.py` の照合の関数で、5 地点の FSQ と Overture を突き合わせる
- [`fsq_permit_ruler.py`](fsq_permit_ruler.py): 国内の受け持ちの `scripts/permit_ruler_lib.py` の物差し (営業許可の一覧) と照合の決まりで、FSQ と Overture の再現率を測る。FSQ の写しに電話番号の列を入れていないので、名前だけで照合した
- [`fsq_permit_samples.py`](fsq_permit_samples.py): 上の物差しの B で、FSQ にだけ当たった組を 60 組抜き出す (照合の誤りを目で見るため)
- 飲食の定義: FSQ の業種の 1 段目が `Dining and Drinking` のもの (1 つの店に複数の業種があれば、どれか 1 つ)。「閉店の日付なし」は `date_closed` が空のもの。入れ物 (Shopping Mall、Hotel、Train Station、Food Court など) は照合の相手から外した

## 出典 (2026-12-10 に読んだ)

- Foursquare: [使い方の決まり](https://docs.foursquare.com/fsq-developers-places/reference/usage-guidelines) (2026-02-12)、[API の利用許諾](https://foursquare.com/legal/terms/apilicenseagreement)、[基本規約](https://foursquare.com/legal/terms/enterprise-developermasterterms/)、[AUP](https://foursquare.com/legal/terms/places-api/aup/)、[料金](https://foursquare.com/pricing/)、[Supported countries](https://docs.foursquare.com/data-products/docs/supported-countries)、[FSQ OS Places のリリースノート](https://docs.foursquare.com/data-products/docs/fsq-os-places-release-notes)、[Access FSQ OS Places](https://docs.foursquare.com/data-products/docs/access-fsq-os-places)、[配り方の変更 (2025-10-08)](https://foursquare.com/resources/blog/data/evolving-fsq-open-source-places/)、[Source Cooperative の写し](https://source.coop/fused/fsq-os-places)
- Esri: [Places service](https://developers.arcgis.com/rest/places/)、[ArcGIS Places の Foursquare](https://doc.esri.com/en/arcgis-data/latest/arcgis-places/foursquare.html)、[ArcGIS Location Platform Agreement](https://www.esri.com/content/dam/esrisites/en-us/media/legal/platform/platform-legal.pdf) (2025-11-21)、[料金](https://location.arcgis.com/pricing/)
- Amazon: [AWS Service Terms](https://aws.amazon.com/service-terms/) の 82 節 (2026-12-04)、[IntendedUse](https://docs.aws.amazon.com/location/latest/developerguide/places-intended-use.html)、[Data quality](https://docs.aws.amazon.com/location/latest/developerguide/data-quality.html)、[Places の料金](https://docs.aws.amazon.com/location/latest/developerguide/places-pricing.html)、[FAQ](https://aws.amazon.com/location/faqs/)
- HERE: [HERE Platform Terms](https://www.here.com/en-gb/terms/here-platform-terms) (2026-11-14)、[料金](https://www.here.com/get-started/pricing)、[対応国](https://docs.here.com/geocoding-and-search/docs/coverage)、[地図データの供給元](https://www.here.com/en-gb/terms/general-content-supplier-terms-and-notices)
- TomTom: [規約](https://docs.tomtom.com/legal/terms-and-conditions/) (2026-12-01)、[Orbis の検索の対応国](https://docs.tomtom.com/search-api/documentation/tomtom-orbis-maps/product-information/market-coverage)、[料金](https://developer.tomtom.com/pricing)
- Azure: [Microsoft Product Terms (Azure Maps)](https://www.microsoft.com/licensing/terms/productoffering/MicrosoftAzureServices/MCA)、[Search v1 からの移行](https://learn.microsoft.com/en-us/azure/azure-maps/migrate-search-v1-api)、[Bing Maps for Enterprise の終了](https://blogs.bing.com/maps/2025-01/What-are-my-options-regarding-Bing-Maps-for-Enterprise-Retirement)
- Mapbox: [Product Terms](https://www.mapbox.com/legal/product-terms) (2026-10-20)、[Search Box API](https://docs.mapbox.com/api/search/search-box/)、[料金](https://www.mapbox.com/pricing)
- Stadia: [ToS 2026-11-09](https://stadiamaps.com/raw/terms-of-service/versions/2026-11-09.md)、[料金](https://stadiamaps.com/pricing/)、[Sources](https://docs.stadiamaps.com/geocoding-search-autocomplete/sources/)、[認証](https://docs.stadiamaps.com/authentication/)、[保存の権利](https://stadiamaps.com/raw/learn/geocoding-data-storage.md)
- Open Places API: [規約](https://openplacesapi.com/terms) (2026-06-20)、[Data rights](https://openplacesapi.com/data-rights)、[料金](https://openplacesapi.com/pricing)
- Geoapify: [Places API](https://www.geoapify.com/places-api/)、[規約](https://www.geoapify.com/term-and-conditions/)、[料金](https://www.geoapify.com/pricing/)。LocationIQ: [ToS](https://locationiq.com/tos)、[料金](https://locationiq.com/pricing)。MapTiler: [Cloud の規約](https://www.maptiler.com/terms/cloud/)、[Search](https://www.maptiler.com/search/)。OpenCage: [FAQ](https://opencagedata.com/faq)
- Radar: [Terms](https://radar.com/terms)、[料金](https://radar.com/pricing)。Brave: [Terms](https://api-dashboard.search.brave.com/documentation/resources/terms-of-service)、[Place search](https://api-dashboard.search.brave.com/documentation/services/place-search)
- Yelp: [API Terms](https://terms.yelp.com/developers/api_terms/)、[Places API](https://business.yelp.com/data/products/places-api/)。Tripadvisor: [Master Terms](https://docs.terra.tripadvisor.com/docs/api-master-terms.md)、[Caching policy](https://docs.terra.tripadvisor.com/docs/caching-policy.md)
- データを売る会社: [Precisely の Data APIs の説明](https://www.precisely.com/legal/data-integrity-suite-service-information/service-description-data-apis-september-14-2026/)、[SafeGraph ToS](https://www.safegraph.com/terms-of-service/)、[dataplor の見本の契約書](https://www.dataplor.com/sample-primary-services-agreement/)、[Advan の買収](https://advanresearch.com/insights/advan-acquires-safegraphs-patterns-business-expanding-leadership-in-location-intelligence-and-foot-traffic-analytics)
- Google: [Service Specific Terms](https://cloud.google.com/maps-platform/terms/maps-service-terms) (2026-12-09)、[Maps Platform の規約](https://cloud.google.com/maps-platform/terms)、[EEA の規約](https://cloud.google.com/terms/maps-platform/eea)、[SerpApi の訴え](https://blog.google/technology/safety-security/serpapi-lawsuit/)。Apple: [DPLA](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/)
- 統計: [令和 3 年経済センサス‐活動調査](https://www.stat.go.jp/data/e-census/2021/kekka/pdf/service_outline.pdf)
