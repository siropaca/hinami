# 事例: 個人向けのアプリは、店のデータをどこから取っているか (2026-12-10)

> 受け持ち: 店や場所を記録する個人向けのアプリが、店のデータをどこから取り、何の地図に出し、記録に何を持っているか。業務アプリは除く。
>
> 書き分け: **読んだ** (一次情報で確かめた。開けずに検索結果の抜粋で読んだものは「抜粋」と添える)、**測った** (自分で頁を取って確かめた)、**推測** (それ以外)。読んだ日はすべて 2026-12-10。
>
> 前の調べ (`docs/records/research/2026-12-10/map-places.md`) で調べた規約 (Apple、Google、OSM、Overture、Foursquare) は調べ直していない。
>
> 途中で、公開の Web 検索の回数の上限 (このターンの全エージェントで 200 回) に当たった。そのあとは、すでに集めた情報だけで書いた。分からなかったものは「分からなかった」と書いた。

## 要点

1. **組み方は大きく 2 つ**。(A) 大きな網 (食べログ、Retty、Foursquare、Meta、Snap) は**自前の店の DB**を持ち、利用者が足し、運営が直す。(B) 小さな記録アプリ (Untappd、Day One、Arc、Biter、昔の Pinterest) は**他社の店の API を借りる**。オープンデータ (Overture、OSM) を店の正本にした個人向けの記録アプリは、公表された事例が見つからなかった (読んだ・推測)
2. **店の提供元と地図の提供元を分ける形は、珍しくない**。Instagram (Meta の場所 + OSM の Daylight から Overture に替えた下地)、Pinterest の Place Pins (Foursquare の店 + Mapbox の地図)、Foursquare 自身 (Google の地図から Mapbox・OSM へ)、Snap Map (Mapbox・OSM の下地)、食べログ (自前の店 + Google の静的地図)、Retty (自前の店 + Yahoo! の地図)、Arc (Google・Mapbox の検索 + Mapbox の地図)。HINAMI の「地図は OSM、店は別」は、この型に入る (読んだ・測った)
3. **提供元は何度も替わる**。Instagram は Foursquare から Facebook の場所へ (2014)、Day One は Foursquare から Apple Maps へ (いまは Apple だけとスタッフが明言、2026-10)、Arc は Foursquare → Google Places → Mapbox 既定 → いまは Google (2023〜2026)、Meta の下地は OSM の Daylight から Overture へ。借りた先の方針が変わって記録が困った例もある (Untappd で、Foursquare の非公開の場所の扱いが変わり、自宅の場所が検索に出なくなった)。**HINAMI が名前・住所・位置を記録に写して持つのは、この替わりへの備えになる** (読んだ・推測)
4. **見つからない店の扱いは 3 通り**。(i) 共有の DB に足す (食べログ、Foursquare、Snap の提案)。(ii) 提供元で足してもらう (Untappd は Foursquare で作ってから約 24 時間、Letterboxd は TMDb で足して 30 時間以内)。(iii) **自分だけの店** (Mapstr: 作った場所は自分の地図にだけ残り、全体の DB に入らない)。HINAMI の「自分の店」は (iii) と同じ型 (読んだ)
5. **Instagram は 2015 年に、自由に名前を打って作る場所をやめた**。同じ版で場所の検索を出しており、記者は重複や誤字で検索が荒れるためと見ている (読んだ。理由は記者の推測)。HINAMI は足した店を共有の DB に入れないので、この問題は他人に及ばない。ただし、自分の記録の中での同じ店の重複は起きうる (推測)
6. **閉店しても、記録や頁を消すアプリは見当たらない**。食べログは、閉店した店の頁を「【閉店】」の題で、口コミと保存の数ごと残す (測った)。閉店にするのは運営が確かめてからで、確かでなければ「掲載保留」にする (読んだ)。Foursquare は機械学習で閉店らしさを 5 段で推す (読んだ)。個人の記録帳である HINAMI は、店の側の状態で記録を変えず、残す形が合う (推測)
7. **Overture の Meta 由来の店は、Facebook と Instagram で場所を付けるときに出る店と同じ元**。Overture は、Meta が Places 層を Facebook と Instagram の地図に入れ、利用者が場所を付けるときに出ると書いている (読んだ)。HINAMI の主な正本の網羅は「Instagram の場所のタグに出る店」に近い、と見てよい (推測)
8. **日本のグルメのサービス (食べログ、Retty、TERIYAKI) は、どれも自前の DB で、外に出していない**。Apple のマップの日本の飲食の情報には、食べログの店の情報が入っている (2015 年の契約。二次情報)。前の調べで Apple の網羅がオープンデータより高かったのは、これと関係しそう (推測)
9. **個人向けの記録アプリの多くは、店のデータの出どころを公表していない**。Beli、Corner、Mapstr、SARAH、もぐレコ、Journey は、プライバシーポリシー、規約、App Store のどこにも書いていなかった (読んだ)

## 組み方の型

| 型                                       | 例                                                                                                             | 見つからない店                             | HINAMI との近さ                                                                                         |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| 自前の店の DB (利用者が足し、運営が直す) | 食べログ、Retty、Foursquare・Swarm、Meta (Instagram)、Snap Map、サウナイキタイ                                 | 共有の DB に足す。審査や運営の確認がつく   | 遠い。DB を育てる人手と利用者の数が要る                                                                 |
| 他社の店の API を借りる                  | Untappd (Foursquare)、Day One (Apple Maps)、Arc (Google)、Biter (Google)、Pinterest の Place Pins (Foursquare) | 提供元で足す (Untappd)、または足せない     | 近いが、Apple と Google は記録に名前を持てない (前の調べ)。Foursquare は 24 時間より長く持てない (抜粋) |
| 借りた店 + 自分だけの店                  | Mapstr                                                                                                         | 自分の地図にだけ残り、全体の DB に入らない | **いちばん近い**。HINAMI の「自分の店」と同じ                                                           |
| 品の DB を借りる (参考: 店でなく品)      | Letterboxd (映画を TMDb から)                                                                                  | 提供元 (TMDb) で足すと 30 時間以内に来る   | 依存の形の参考                                                                                          |

## アプリごとの表

(a) 店のデータの提供元、(b) 地図、(c) 見つからない店を足せるか、(d) 閉店した店の扱い、(e) 出典と印。

### 海外の記録系

| アプリ                              | 種類               | (a) 店のデータ                                                                                                                                                                                                                    | (b) 地図                                                                                                                                                     | (c) 見つからない店                                                                                                                                              | (d) 閉店                                                                                                                                         | (e) 出典 |
| ----------------------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| **Instagram** (Meta)                | SNS の場所のタグ   | Meta 自前の場所 (Facebook の場所)。2014-03 に Foursquare から替え始めた (読んだ)。いまは Overture の Places 層も Facebook と Instagram の地図に入れ、場所を付けるときに出る (読んだ: Overture のブログ)                           | Meta 自前の下地。OSM の Daylight (2023 の記事の時点) から Overture の下地へ (読んだ)                                                                         | Instagram の中では作れない。2015-08 の 7.4.1 で、自分で作る場所をやめた (読んだ)。いまは Facebook のチェックインで作る形と第三者のガイドが書く (読んだ: 第三者) | 分からなかった                                                                                                                                   | I1〜I6   |
| **Pinterest** の Place Pins         | 場所の保存 (2013)  | Foursquare の API (読んだ: 報道の抜粋)                                                                                                                                                                                            | Mapbox の地図。Stamen がデザイン (読んだ: 報道と Mapbox のブログの抜粋)                                                                                      | 分からなかった                                                                                                                                                  | 分からなかった                                                                                                                                   | P1〜P2   |
| **Swarm** (Foursquare)              | チェックインの記録 | 自前の Foursquare Places (チェックイン、第三者のデータ、提携先のデータ) (読んだ: 抜粋)                                                                                                                                            | Google の地図から Mapbox Streets (OSM) に替えた (読んだ: Mapbox のブログの抜粋。年は 2012 と見るが推測)。いまの Swarm の地図は分からなかった                 | アプリで「Add a new place」。名前・住所・業種が要る (読んだ: ヘルプの抜粋)。Placemakers (旧 Superusers) が編集できる (読んだ)                                   | 閉店らしさを機械学習で 5 段に分ける (2021〜) (読んだ)。チェックインの履歴で閉店の店がどう見えるかは分からなかった                                | S1〜S4   |
| **Untappd**                         | ビールの記録       | Foursquare の Places をそのまま使う。「Untappd は場所を作らない」(読んだ: ヘルプの抜粋、Foursquare の事例)                                                                                                                        | 分からなかった                                                                                                                                               | Foursquare で場所を作り、そこでチェックインすると、約 24 時間で Untappd に来る (読んだ: ヘルプの抜粋)。通販・配達の店を足す記事もある                           | Foursquare が非公開の場所の検索の方針を変え、自宅の場所が出なくなった。作った本人か、前にチェックインした人などに限られた (読んだ: ヘルプの抜粋) | U1〜U3   |
| **Day One**                         | 日記               | iPhone と Mac では Apple Maps だけで、Foursquare は使っていない。初めの版は Foursquare の店の一覧から名前を取っていた (読んだ: 公式フォーラムのスタッフ、2026-10)                                                                 | 分からなかった (推測: MapKit)                                                                                                                                | 分からなかった                                                                                                                                                  | 分からなかった。場所の名前は記録に暗号化して持つ (読んだ: Location History のヘルプ)                                                             | D1〜D3   |
| **Arc Timeline**                    | 位置の自動記録     | Foursquare → Google Places (3.13.2、2023-10-10) → Mapbox を既定、Google を予備 (3.14.0、2023-11-06) → いまの方針は、場所の検索を打ったときだけ Google、名前のない訪問は Apple で住所を引く (2026-11-19) (読んだ)                  | Mapbox の地図 SDK (3.10.0、2023-05-05 に新しい SDK へ) (読んだ)                                                                                              | 場所をまとめる (Merge places) がある (読んだ)。自分で作る場所の有無は分からなかった                                                                             | 分からなかった                                                                                                                                   | A1〜A2   |
| **Polarsteps**                      | 旅の記録           | 分からなかった。プライバシーの頁の下に LocationIQ (OSM を使う住所の検索) のロゴのリンクがあるが、役目は書いていない (読んだ)                                                                                                      | Mapbox (Maps SDK、GL JS。2023 年に地図を作り直した) (読んだ)                                                                                                 | 地図の上で位置を手で選べる (読んだ: 抜粋)                                                                                                                       | —                                                                                                                                                | PS1〜PS2 |
| **Snapchat** の Snap Map            | SNS                | 自前の Places (Snap Places API に place_id と店の情報) (読んだ)。以前は Foursquare と Factual と組んだと報道 (読んだ: 抜粋、古い)                                                                                                 | Mapbox と OSM。2019 年の設定画面に「via Mapbox」「©OpenStreetMap」。OSM の帰属が足りないと OSM の側が指摘した (読んだ: OSM の wiki とメーリングリストの抜粋) | 「Suggest a Place」で運営に知らせる。名前・位置・業種・住所などの編集の提案もできる (読んだ)                                                                    | 「Report an issue」で知らせる (読んだ)                                                                                                           | SN1〜SN4 |
| **Mapstr**                          | 場所の保存         | 分からなかった (推測: Google。開発者がレビューへの返信で「gmaps の API は無料にできない」と書いた、と検索の抜粋にあった。本文では見つけられなかった)                                                                              | 「Mapstr が出す地図」とだけ書く。提供元は書いていない (読んだ)                                                                                               | **作った場所は自分の地図にだけ残り、Mapstr の全体の DB に入らない** (読んだ: App Store の説明)。Google マップや CSV、KML から取り込める                         | 分からなかった                                                                                                                                   | M1〜M2   |
| **Beli**                            | 店の順位の記録     | 分からなかった。プライバシー (2024-03-05)、規約 (2023-06-20)、App Store、Wikipedia に書いていない (読んだ)。「店とは組まない」と創業者 (読んだ: 抜粋)。200 万の店、5 万の都市 (読んだ: 報道の抜粋)                                | 分からなかった                                                                                                                                               | 分からなかった。TikTok と Instagram から「行きたい」に足せる (読んだ: Wikipedia)                                                                                | 分からなかった                                                                                                                                   | B1〜B3   |
| **Corner**                          | 場所の保存と共有   | 分からなかった (App Store に書いていない。サイトはボット除けで開けなかった)                                                                                                                                                       | 分からなかった                                                                                                                                               | App Store の特集は、どの店も誰かが足したと書く (読んだ: 抜粋)。TikTok と Instagram のリンクをピンにする (読んだ)                                                | 分からなかった                                                                                                                                   | C1       |
| **Biter**                           | 店の記録と共有     | Google Places API。「自前で買う・作るより広い」「店主がプロフィールを直すので、ほぼ実時間」(読んだ: Google の事例、2025-12)                                                                                                       | 分からなかった。ボタンで Google マップを開く                                                                                                                 | —                                                                                                                                                               | —                                                                                                                                                | BT1      |
| **Apple のジャーナル**              | 日記               | Apple Maps の場所。開発者向けの提案にも MapKit の識別子が付く (読んだ)                                                                                                                                                            | Apple                                                                                                                                                        | 分からなかった。ピンを手で動かせない、とのレビュー (読んだ: 抜粋)                                                                                               | 分からなかった                                                                                                                                   | AJ1〜AJ2 |
| **Google マップのリスト**           | 場所の保存         | Google                                                                                                                                                                                                                            | Google                                                                                                                                                       | 分からなかった (推測: 「不足している場所を追加」で公開の DB に足す)                                                                                             | 「編集を提案」で閉業を知らせ、審査のあと「閉業」の印が付く (読んだ: ヘルプの抜粋)                                                                | G1       |
| Letterboxd (参考)                   | 映画の記録         | 映画の情報はすべて TMDb (読んだ)                                                                                                                                                                                                  | —                                                                                                                                                            | TMDb で足す。30 時間以内に Letterboxd に来る (読んだ)                                                                                                           | TMDb の ID が消えると「Film not found」の頁になる (読んだ: 検索で見えた頁)                                                                       | L1       |
| Strava、Vivino、Delectable、Journey | —                  | 店の扱いの一次情報が見つからなかった。Strava は店を記録しない。Vivino はワインの DB で、店のタグは見つからなかった。Delectable は場所のタグがある (読んだ: App Store の抜粋) が、出どころは分からなかった。Journey は書いていない | —                                                                                                                                                            | —                                                                                                                                                               | —                                                                                                                                                | —        |

### 日本

| アプリ                                        | 種類           | (a) 店のデータ                                                                                                                                      | (b) 地図                                                                     | (c) 見つからない店                                                                                                                                                                           | (d) 閉店                                                                                                                                                                                                                                                                            | (e) 出典 |
| --------------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| **食べログ**                                  | 店の口コミ     | 自前。「みんなで作るレストランガイド」として、一般の利用者が任意で登録する (読んだ)。Apple のマップに店の情報を出している (2015 年の契約。二次情報) | ウェブの店の頁は Google の静的地図 (Static Maps API) (測った: 店の頁の HTML) | 会員が「新しくお店を登録」。原則は営業中の飲食店で、開店日未定、閉店済み、屋台・移動販売、スナック、社員食堂などは控える。例外もある (読んだ)。電話番号が要る、と利用者の日記 (読んだ: 抜粋) | 利用者の報告とネットの情報をもとに、運営が調べて「閉店」にする。確かでなければ「掲載保留」にして注意を出す。一般の利用者は閉店を編集できない (読んだ)。**閉店の店の頁は「【閉店】」の題で残り、口コミと保存の数 (5,913 人) も残る** (測った)。検索結果には出ないことがある (読んだ) | T1〜T6   |
| **Retty**                                     | 店の口コミ     | 自前。店名・住所・電話・営業時間は利用者の投稿にもとづく (読んだ)                                                                                   | ウェブの店の頁は Yahoo! の地図 (測った: HTML に yahoo-map の枠)              | 店の側には「店舗の新規登録」のフォームがある (読んだ)。利用者の側の流れは分からなかった。新しい店ほど同じ店が別の名前で重なる、との声 (読んだ: 口コミサイトの抜粋)                           | 閉店・移転・リニューアルは報告のフォーム。運営が確かめる間は「情報確認を行っております」と出す (読んだ: 抜粋)                                                                                                                                                                       | R1〜R3   |
| **SARAH**                                     | 料理単位の記録 | 分からなかった。メニューからお店の情報を開ける (読んだ)                                                                                             | 分からなかった                                                               | 分からなかった。「お店を先に選ぶ必要はありません」(読んだ: App Store)                                                                                                                        | 分からなかった                                                                                                                                                                                                                                                                      | SA1      |
| **TERIYAKI**                                  | 目利きが選ぶ店 | 自前。キュレーターが選んだ 1,600 店ほど (読んだ: App Store の抜粋)                                                                                  | 分からなかった                                                               | 利用者は足さない (推測)                                                                                                                                                                      | 分からなかった                                                                                                                                                                                                                                                                      | TE1      |
| **もぐレコ**                                  | 飲食店の記録   | 分からなかった。「お店で撮影した写真の位置情報から記録できる」「キーワードで検索」(読んだ)                                                          | 分からなかった                                                               | 分からなかった                                                                                                                                                                               | 2026-07-20 にサービスを終えた。理由は書いていない (読んだ)                                                                                                                                                                                                                          | MG1      |
| **さけのわ**                                  | 日本酒の記録   | 銘柄の DB。店を記録する機能は見つからなかった (推測)                                                                                                | —                                                                            | —                                                                                                                                                                                            | —                                                                                                                                                                                                                                                                                   | SK1      |
| **ラーメンデータベース**                      | ラーメンの記録 | 自前 (利用者の投稿) (推測)。いまは「閲覧のみ公開中 (ログイン・投稿は休止中)」(測った)                                                               | 分からなかった                                                               | —                                                                                                                                                                                            | —                                                                                                                                                                                                                                                                                   | RD1      |
| サウナイキタイ (参考)                         | サウナの記録   | 自前。「施設登録」の入口があり、ログインが要る (測った)                                                                                             | 分からなかった                                                               | 施設登録 (ログインの先は見ていない)                                                                                                                                                          | 分からなかった                                                                                                                                                                                                                                                                      | SI1      |
| カフェ巡りの記録 (cafelog、cafepin、Sweetory) | カフェの記録   | 分からなかった。cafelog は店の住所や営業時間を出す (読んだ: 抜粋)。出どころは書いていない                                                           | 分からなかった                                                               | 分からなかった                                                                                                                                                                               | 分からなかった                                                                                                                                                                                                                                                                      | CF1      |

## HINAMI に効く事例

### 1. Instagram: 店は自前、地図はオープンデータ、自由入力の場所はやめた

- 店 (場所) は Meta 自前。2014-03 に Foursquare から Facebook の場所に替え始めた (読んだ: Wikipedia、報道)。当時、Facebook の場所は人気の店が足りないと批判された (読んだ: TNW の抜粋)
- 下地は Meta 自前の地図で、OSM の Daylight を使っていた (2023-02 の Meta の技術ブログ)。そのあと Overture の下地に替えた (Overture の Meta の事例。読んだ)
- Overture は、Meta が Places 層を Facebook と Instagram の地図に直接入れ、店を探す、地図を見る、場所を付けるときに出ると書く (読んだ)。**HINAMI が主に使う Overture の店の 7〜9 割は Meta 由来** (前の調べ) なので、HINAMI の候補は、Instagram の場所のタグに出る店とほぼ同じ元から来る (推測)
- 2015-08 (7.4.1) に、名前を打って作る場所 (custom location) をやめ、同じ版で場所の検索を出した。記者は、検索できる場所の一覧に重複や誤字が混ざるのを避けるためと見ている (読んだ。理由は記者の推測で、Instagram は理由を出していない)
- HINAMI への含み: 利用者が足した店を**共有の DB に入れない**なら、この問題は他人の検索に及ばない (Mapstr と同じ)。自分の記録の中での重複 (同じ店を 2 回足す) は起きうるので、足すときに自分の過去の店を先に出すのがよい (推測)

### 2. Mapstr: 自分で作った場所は、自分の地図にだけ残す

- App Store の説明に、作った場所 (例: 秘密の浜辺) は自分の地図にだけ残り、Mapstr の全体の DB に入らない、とある (読んだ)
- 2025〜2026 の版の言葉に「すべての場所が地図にあるわけではない」(読んだ)。地図にない場所を足す道を大事にしている (推測)
- HINAMI の「自分の店」(ADR-0006) と同じ型。Mapstr の店の正本は公表されていない

### 3. Untappd: 店をすべて他社 (Foursquare) に任せた結果

- Untappd は場所を作らない。ない店は Foursquare で作り、そこでチェックインすると、約 24 時間で Untappd に来る (読んだ: ヘルプの抜粋。本文は 403 で開けなかった)
- Foursquare が非公開の場所の検索の方針を変えたとき、利用者の自宅の場所が Untappd の検索に出なくなった。Foursquare とつなぎ、作った本人か前にチェックインした人などに限られた (読んだ: ヘルプの記事名と抜粋)
- HINAMI への含み: 見つからない店を足す道を他社に任せると、(1) 足すのに別のアプリとアカウントが要り、(2) 反映を待たされ、(3) 他社の方針で記録の店が引けなくなる。HINAMI が「自分の店」をアプリの中で即座に作り、名前・住所・位置を記録に写すのは、3 つとも避けられる (推測)

### 4. Day One と Arc: 記録アプリは提供元を何度も替える

- Day One: 初めの版は Foursquare の店の一覧から名前を取っていた。いまは iPhone と Mac で Apple Maps だけ。Google からは取れない (読んだ: 公式フォーラムのスタッフ、2026-10)。場所の名前は記録に暗号化して持つ (読んだ)。Apple の規約で名前を持てるかは、前の調べ (Apple は Place ID だけ) と食い違って見えるが、Day One が名前をどう持っているかは分からない (推測)
- Arc Timeline: Foursquare → Google Places (2023-10-10) → Mapbox 既定・Google 予備 (2023-11-06) → いまの方針は Google (検索を打ったときだけ。文字と訪問のまわりの範囲を送る) と Apple (名前のない訪問の住所) (2026-11-19) (読んだ)。Foursquare の API が急に高くなった、とのレビューがある (読んだ: 利用者のレビューで、理由の公表はない)
- HINAMI への含み: 店の検索の提供元は、費用や規約で 3 年に 1 回くらい替わりうる (推測)。記録が提供元の ID に頼らず、名前・住所・位置を写して持っていれば、検索の提供元を替えても過去の記録はそのまま読める。前の調べの「記録に写すのは名前・住所・位置と元の ID」は、この点で正しい

### 5. 食べログ: 閉店した店の頁を残す

- 店の DB は利用者が作る (読んだ)。閉店は運営が、利用者の報告とネットの情報で調べて決める。誤ると店に損害を与えるので慎重にし、確かでなければ「掲載保留」にする (読んだ)
- 閉店した店の頁は消えない。題が「【閉店】」になり、本文に「このお店は現在閉店しております」と出て、口コミと保存の数 (5,913 人) も残っていた (測った: 北参道のイタリア料理の店の頁)
- HINAMI への含み: HINAMI は店の側の閉店を知る手立てを持たない (前の調べ: オープンデータに閉店の印はほぼない)。食べログのように運営が調べる人手もない。記録の店は「そのとき食べた店」として残し、閉店の印は、付けるなら利用者が付けるものにするのが合う (推測)

### 6. 店の提供元と地図の提供元を分ける形

| アプリ                  | 店                                | 地図                                 | 印                      |
| ----------------------- | --------------------------------- | ------------------------------------ | ----------------------- |
| Instagram               | Meta 自前                         | OSM (Daylight) → Overture の下地     | 読んだ                  |
| Pinterest の Place Pins | Foursquare                        | Mapbox (Stamen のデザイン)           | 読んだ (報道の抜粋)     |
| Foursquare・Swarm       | 自前                              | Google の地図 → Mapbox Streets (OSM) | 読んだ (抜粋。年は推測) |
| Snap Map                | 自前 (+ 昔は Foursquare、Factual) | Mapbox・OSM                          | 読んだ (抜粋)           |
| 食べログ (ウェブ)       | 自前                              | Google の静的地図                    | 測った                  |
| Retty (ウェブ)          | 自前                              | Yahoo! の地図                        | 測った                  |
| Arc Timeline            | Google・Mapbox の検索             | Mapbox                               | 読んだ                  |

- 店の提供元の地図を使わずに、店のデータだけを使う形は、自前の DB を持つ会社 (Meta、Foursquare、食べログ、Retty) では普通。他社の店を借りて別の地図に出したのは、Pinterest (Foursquare の店 + Mapbox) と Arc (Google の検索 + Mapbox の地図) (読んだ)。Arc の形が Google の規約に合うかは、この調べでは見ていない (推測: Google の店の結果を Google 以外の地図に出すのは、前の調べの 3.2.3(e) に触れうる)
- Snap Map は、OSM の帰属を設定の奥に隠し、OSM の側から指摘された (読んだ: OSM の wiki とメーリングリストの抜粋、2019〜2021)。HINAMI は ADR-0006 のとおり、地図の左下に「© OpenStreetMap」をたたまずに出すのがよい

### 7. 日本のグルメのサービスと Apple のマップ

- 食べログ、Retty、TERIYAKI は、どれも自前の店の DB を持ち、外部に API で出していない (読んだ・推測)。日本の個人の記録アプリ (もぐレコ、cafelog など) は、店のデータの出どころを公表していない (読んだ)
- Apple のマップでは、2015 年から食べログの店の情報が見られる。データ利用の契約は 2015-08-10 と、Mac お宝鑑定団の blog を引いた記事にある (読んだ: 二次情報)。のちに Apple のマップから食べログの予約もできるようになった (読んだ: 二次情報)
- 前の調べで、Apple の日本の飲食の店の網羅がオープンデータの約 2 倍だったのは、食べログの利用者が作った DB が Apple に入っていることと関係しそう (推測)。HINAMI が Apple の網羅に近づくには、利用者が足す道 (食べログと同じ「みんなで作る」ではなく、自分で作る) が要る、という前の調べの結論を補う

## 分からなかったこと

- **Beli、Corner、Mapstr、SARAH、もぐレコ、Journey の店の提供元**。公開の文書に書かれていない。アプリの中の「ライセンス」の画面や地図の隅の帰属を見れば分かる見込み (作り手に頼むもの、を参照)
- **オープンデータ (Overture、OSM、FSQ OS Places) を店の正本にした個人向けの記録アプリ**。公表された事例が見つからなかった。Overture を使う店の検索 API を作った人の投稿 (人と会う SNS から生まれた。初めは OSM を使い、網羅と扱いにくさで Overture に替えた) が 1 件あるだけ (読んだ)
- **Foursquare の Places API で、店の名前を記録に持てる期間**。Foursquare の使い方の決まりでは、ID は期限なく、ほかの項目は Enterprise で端末に 24 時間、それ以外は持てない、と検索の抜粋にあった。本文は読んでいない (Foursquare の規約は別の受け持ちの範囲)
- Swarm のいまの地図の提供元、Foursquare が Mapbox に替えた年 (2012 と見るが、検索の上限で確かめられなかった)
- 公開の Web 検索の上限に当たったので、さけのわ、ヒトサラ、カフェ巡りの記録アプリ、ホットペッパーの API を使う個人アプリの事例は浅い

## 作り手に登録を頼むもの

この受け持ちでは、登録が要るものはない。

代わりに、作り手の手で見てもらうとよいもの (アプリを入れて画面を見るだけ。ログインが要るものは無理に進めない):

| 何を                                      | どこを見るか                                                              | 分かること                                                  |
| ----------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Beli、Corner、Mapstr、SARAH の iOS アプリ | 設定の「ライセンス」「法的情報」「謝辞」、地図の隅の帰属 (© の表示、ロゴ) | 店の提供元 (Google、Foursquare、Apple、自前) と地図の提供元 |
| Beli、Mapstr                              | 店を探して見つからないときに出る画面 (「追加」「リクエスト」など)         | 見つからない店の扱い                                        |

## 測るとよいもの

1. **Instagram の場所のタグと Overture の突き合わせ**。前の調べで Overture になかった店 (恵比寿などの Apple の店) を 20〜30 件抜き、作り手の Instagram の場所の検索 (投稿を作る画面の「場所を追加」) に出るかを見る。出る店が多ければ、Meta の場所にはあるのに Overture に来ていない (Overture の信頼度や重複のまとめで落ちた) ことになり、Overture の取り込み方 (信頼度のしきい値) を調べる価値がある。出なければ、Meta の場所にもない店で、利用者が足すしかない (推測)。作り手のアカウントで見るだけで、投稿はしない
2. **作り手が実際に行く店での網羅**。作り手の Google マップの保存の一覧 (Google Takeout の「保存済み」) や、写真の位置から、行った店を 50〜100 件取り、Overture と OSM にある割合を数える。前の調べの網羅 (Apple の店を基準にした 53%) は、町の店すべてが相手で、HINAMI の利用者が実際に記録する店の網羅とは違う。PHASE 1 の手応えに近いのはこちら (推測)
3. **自分の店の重複**。PHASE 1 の 4 週間で、作り手と家族が足した「自分の店」のうち、同じ店を 2 回以上足した割合と、あとから Overture の店と同じと分かった割合を数える。Instagram が自由入力の場所をやめた理由 (重複) が、自分だけの店でも起きるかを見る

## 出典

すべて 2026-12-10 に読んだ。

- I1: [Instagram (Wikipedia、2021 の版)](https://webcf.waybackmachine.org/web/20211013071801/https://en.wikipedia.org/wiki/Instagram) / [Instagram Experiment Dumps Foursquare (MarTech)](https://martech.org/instagram-experiment-dumps-foursquare-location-tagging-ties-facebook-places-instead) / [Instagram's move to replace Foursquare ... premature (TNW)](https://thenextweb.com/news/instagrams-move-replace-foursquare-facebook-places-premature)
- I2: [PSA: Instagram has removed custom locations (TNW、2015-08-25)](https://thenextweb.com/news/psa-instagram-has-removed-custom-locations)
- I3: [Meta の技術ブログ: basemap の改善 (2023-02-07)](https://engineering.fb.com/2023/02/07/web/basemap-facebook-instagram-whatsapp-improvements/)
- I4: [Overture の Meta の事例](https://overturemaps.org/?p=1631) (最終更新 2026-08-18)
- I5: [Overture: Reaching billions with up-to-date places information](https://overturemaps.org/blog/2025/reaching-billions-with-up-to-date-places-information-in-overture/) (最終更新 2026-03-18)
- I6: [Instagram で場所を作る方法 (第三者のガイド)](https://www.imobie.com/location-change/add-custom-instagram-location.htm)
- P1: [Pinterest moves into travel (TNW、2013-11-21)](https://thenextweb.com/news/pinterest-moves-travel-launching-new-tools-help-users-plan-trips)、[Computerworld](https://www.computerworld.com/article/1391834/pinterest-tackles-mapping-with-new-place-pins-product.html)
- P2: [Mapbox のブログ: Pinterest](https://blog.mapbox.com/pinterest-scaling-beautiful-maps-f087eb9e0d3a) (抜粋)
- S1: [Foursquare Switches to MapBox Streets (Mapbox のブログ)](https://blog.mapbox.com/foursquare-switches-to-mapbox-streets-joins-the-openstreetmap-movement-29e6a17f4464) (403。抜粋)
- S2: [How to Add Location to Foursquare (ヘルプ)](https://support.foursquare.com/hc/en-us/articles/14901627020444-How-to-Add-Location-to-Foursquare) (403。抜粋)
- S3: [City Guide Sunset](https://foursquare.com/city-guide-sunset/) (Placemakers の記述。抜粋)
- S4: [FSQ/Places: Introducing our improved "Closed" model](https://foursquare.com/resources/blog/news/fsq-places-introducing-our-improved-closed-model/) (抜粋)
- U1: [Untappd のヘルプ 360034403331](https://help.untappd.com/hc/en-us/articles/360034403331) (403。抜粋)
- U2: [My home venue disappeared from Untappd](https://help.untappd.com/hc/en-us/articles/360034136392-My-home-venue-disappeared-from-Untappd-What-happened) (403。抜粋)
- U3: [Foursquare の事例: Untappd](https://foursquare.com/resources/case-studies/apps/beer-discovery-app-untappd-maps-brew-locations/) (抜粋)
- D1: [How does the Location Function Work? (Day One の公式フォーラム)](https://forums.dayoneapp.com/forums/topic/how-does-the-location-function-work/)
- D2: [Day One: Location History](https://dayoneapp.com/guides/tips-and-tutorials/location-history)
- D3: [Day One のプライバシーポリシー](https://dayoneapp.com/?p=1832) (2026-12-01 改定。提供元の記述なし)
- A1: [Arc Timeline の App Store (版ごとの説明)](https://apps.apple.com/us/app/arc-timeline-trips-places/id1063151918)
- A2: [Arc のプライバシー](https://www.bigpaua.com/arcapp/privacy) (2026-11-19 更新)
- PS1: [Polarsteps のプライバシー](https://www.polarsteps.com/privacy) (2026-10-01 改定)
- PS2: [Mapbox の事例: Polarsteps](https://www.mapbox.com/showcase/polarsteps)
- SN1: [Snap Places API (Lens Studio)](https://docs.lensstudio.com/develop/capabilities/cloud-networking-and-storage/remote-apis/snap-places-api)
- SN2: [How do I suggest a new Place on Snap Map?](https://help.snapchat.com/hc/en-us/articles/7204242259220-How-do-I-suggest-a-new-Place-on-Snap-Map)、[What are Places on Snap Map?](https://help.snapchat.com/hc/en-us/articles/7012298961684-What-are-Places-on-Snap-Map-How-do-I-find-them)、[Report a location or Place](https://help.snapchat.com/hc/en-us/articles/7012407194516-How-can-I-report-a-location-or-Place-on-Snap-Map) (抜粋)
- SN3: [OSM wiki: Snapchat](https://wiki.osm.org/wiki/Snapchat)、[osmf-talk 2020-06](https://lists.openstreetmap.org/pipermail/osmf-talk/2020-June/006905.html)、[talk-fr 2019-01](https://lists.openstreetmap.org/pipermail/talk-fr/2019-January/091482.html) (抜粋)
- SN4: Foursquare と Factual との提携の報道 ([TechCrunch](https://techcrunch.com/?p=1515094)、抜粋)
- M1: [Mapstr の App Store](https://apps.apple.com/us/app/mapstr-save-follow-places/id917288465)
- M2: [Mapstr のプライバシーポリシー](https://mapstr.com/politique-de-confidentialite) (測った: 頁を取って提供元の語を探した。分析、通知、保存先だけが載る)
- B1: [Beli のプライバシー](https://beliapp.com/app-privacy-policy) (2024-03-05)、[規約](https://beliapp.com/terms-of-service) (2023-06-20)
- B2: [Beli の App Store](https://apps.apple.com/us/app/beli/id1478375386)、[Wikipedia: Beli (app)](https://en.wikipedia.org/wiki/Beli_(app))
- B3: [Boston Globe (2026-08-04)](https://www.bostonglobe.com/2026/08/04/lifestyle/beli-restaurant-rating-app/) (抜粋)
- C1: [Corner の App Store](https://apps.apple.com/us/app/corner-curate-share-places/id1668282277)、[App Store の特集](https://apps.apple.com/au/iphone/story/id1872490011) (抜粋)
- BT1: [Biter と Google Maps Platform (Google Cloud のブログ、日本語版 2025-12-25)](https://cloud.google.com/blog/ja/products/maps-platform/finding-a-great-restaurant-has-never-been-easier-with-biter-app-and-google-maps-platform?hl=ja)
- AJ1: [Journaling Suggestions の更新 (Apple の開発者向け)](https://developer.apple.com/documentation/updates/journalingsuggestions.md) (抜粋)
- AJ2: [Apple launches Journal app (Apple Newsroom、2023-12)](https://www.apple.com/newsroom/2023/12/apple-launches-journal-app-a-new-app-for-reflecting-on-everyday-moments/) (抜粋)
- G1: [Mark a place reopened or closed on Google Maps](https://support.google.com/maps/answer/10552932) (抜粋)
- L1: [Letterboxd: Film data](https://letterboxd.com/about/film-data/)
- T1: [食べログ: 店舗情報について](https://tabelog.com/help/r_about_restaurant/)
- T2: [食べログ: 店舗の登録に基準はありますか？](https://help.tabelog.com/%E5%BA%97%E8%88%97%E3%81%AE%E7%99%BB%E9%8C%B2%E3%81%AB%E5%9F%BA%E6%BA%96%E3%81%AF%E3%81%82%E3%82%8A%E3%81%BE%E3%81%99%E3%81%8B%EF%BC%9F-64ce834eee1c18001bdb9f7c)、[検索しても見つからないお店がある](https://help.tabelog.com/%E6%A4%9C%E7%B4%A2%E3%81%97%E3%81%A6%E3%82%82%E8%A6%8B%E3%81%A4%E3%81%8B%E3%82%89%E3%81%AA%E3%81%84%E3%81%8A%E5%BA%97%E3%81%8C%E3%81%82%E3%82%8B-64ce834eee1c18001bdb9f1f) (抜粋)
- T3: [食べログ: 店舗の掲載状態について](https://tabelog.com/help/restaurant_status/)、[店舗が閉店・移転・休業した場合](https://help.tabelog.com/%E5%BA%97%E8%88%97%E3%81%8C%E9%96%89%E5%BA%97%E3%83%BB%E7%A7%BB%E8%BB%A2%E3%83%BB%E4%BC%91%E6%A5%AD%E3%81%97%E3%81%9F%E5%A0%B4%E5%90%88%E3%81%AF%E3%81%A9%E3%81%86%E3%81%99%E3%82%8C%E3%81%B0%E3%81%84%E3%81%84%E3%81%A7%E3%81%99%E3%81%8B%EF%BC%9F-64ce834eee1c18001bdb9f76) (抜粋)
- T4: 閉店した店の頁 `https://tabelog.com/tokyo/A1303/A130302/13001234/` (測った: 題の「【閉店】」、本文の「このお店は現在閉店しております」、保存の数、`maps.googleapis.com/maps/api/staticmap` の地図)
- T5: 電話番号の要る登録 ([利用者の日記](https://tabelog.com/rvwr/touhi/diarydtl/83254/)、抜粋)
- T6: Apple のマップで食べログ ([gori.me、2015-10-27](https://gori.me/?p=81767)。Mac お宝鑑定団 blog を引いた二次情報)、[予約の連携 (gori.me)](https://gori.me/apple/apple-news/111940) (抜粋)
- R1: [Retty 店舗情報の掲載方針について](https://retty.me/announce/publication-policy/)
- R2: [Retty 店舗様からのお問合せ](https://retty.me/announce/support/) (抜粋)
- R3: Retty の店の頁 `https://retty.me/area/PRE40/ARE129/SUB12901/100000873985/` (測った: `yahoo-map` の枠)、[口コミサイトの声](https://minhyo.jp/retty) (抜粋)
- SA1: [SARAH の App Store](https://apps.apple.com/jp/app/id916083595)
- TE1: [TERIYAKI の App Store](https://apps.apple.com/jp/app/teriyaki/id882395571) (抜粋)
- MG1: [もぐレコの App Store](https://apps.apple.com/app/id1659343566)
- SK1: [さけのわの App Store](https://apps.apple.com/jp/app/id725541484) (抜粋)
- RD1: [ラーメンデータベース よくある質問](https://ramendb.supleks.jp/faq) (測った: 頁の表示)
- SI1: [サウナイキタイ](https://sauna-ikitai.com/) と `https://sauna-ikitai.com/saunas/new` (測った: ログインの画面になる)
- CF1: [cafelog の App Store](https://apps.apple.com/lc/app/cafelog-%E8%87%AA%E5%88%86%E3%81%A0%E3%81%91%E3%81%AE%E3%82%AB%E3%83%95%E3%82%A7%E3%83%8E%E3%83%BC%E3%83%88/id6445938628) (404。検索の抜粋)
- その他: [Overture を使う店の検索 API を作った人の投稿 (Contra、2026-04)](https://contra.com/community/WmsaLAyj-affordable-places-api-280x-cheaper-alternative)、[VOYGR の比べ (dev.to、2026-11。売る側の記事)](https://dev.to/voygr/google-places-api-alternatives-in-2026-j9)、[Foursquare の使い方の決まり](https://developer.foursquare.com/docs/usage-guidelines) (抜粋)
