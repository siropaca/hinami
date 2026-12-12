# 日々のいちばん上のカードの操作の形: 事例の調査 (2026-12-08)

> **状態: 調べた事実**。日々のいちばん上のカード ([`navigation.md`](../../../ux/navigation.md) の「いちばん上のカード」) で、答える操作と片付ける操作をどこに、どう置くかを決めるために調べた。どう組むかは、まだ決めていない。
>
> その後 (2026-12-08): 作り手が、b「片付ける言葉を、紙の右上にまとめる」を選んだ (記録の [`history/design.md`](../../history/design.md) の「2026-12-08 日々のカードの片付け方を決めた」)。この記録は直さない。今の決まりは [`design/README.md`](../../../design/README.md) から辿る。

前回の調査 ([`2026-12-07-feeling-card`](../2026-12-07-feeling-card/README.md)) では、操作の意味 (先送りと外すを分ける、答えない道) を調べた。それをもとに作った 5 つの案 (a. 柱に並べる、b. 柱と脚、c. 片付けてから選ぶ、d. 「…」にまとめる、e. 半券) は、作り手にすべて退けられた。今回は意味ではなく、形 (配置と操作) を調べる。作り手の指摘は次の 6 つで、最後の示唆で型ごとに照らす。

| 記号 | 作り手の指摘                                                                                         |
| ---- | ---------------------------------------------------------------------------------------------------- |
| A    | 同じ種類の操作 (片付ける) が、カードによってばらばらの位置にあるのはよくない                         |
| B    | 押さないと続きが分からない操作 (片付けてから選ばせる) はよくない                                     |
| C    | 日々のトップのカードは、すばやく操作したい。操作を「…」の中に入れるのはおかしい (常設の中身ならよい) |
| D    | カード全体を押せる作りと、カードの中に置いたボタンは相性が悪い                                       |
| E    | いきなり新しい概念 (チケットの半券の見立て) を持ち込むと、意味が分からない                           |
| F    | どれも今のデザイン (1 行目の右に片付ける言葉) に少し手を加えただけで、発想が狭い                     |

調べる範囲は、個人が楽しみで使うコンシューマーのアプリに絞った (作り手の指摘)。仕事の道具 (メール、タスク、チームの受信箱) の型は、楽しみの記録帳に合わないことがあるため、調べた分は末尾の付録に短く添えるだけにする。

調べは範囲を 5 つ (設計のガイドライン、Apple の純正アプリ、評価・写真・SNS・デートのアプリ、健康・習慣・日記のアプリ、日本のアプリと型にはまらない例) に分けて並行で行った。要になる事実 (Material Design の Card と Banner、Oura、Tinder の作り直し) は、ページを開き直して確かめた。画面の形は、アプリのスクリーンショットを集めたサイト (Mobbin、Page Flows、ScreensDesign、Spotted in Prod) でも確かめた (「スクリーンショットの集積で見た画面」)。出典で確かめられなかったことは「未確認」と書く。公式のヘルプが開けず、検索の抜粋だけで確かめたものは「(検索の抜粋で確認)」と書く。途中で検索の上限に達したため、いくつかのアプリは調べきれていない (「未確認・調べきれなかったもの」)。画面の見た目は出典の文と画像の説明から書き、スクリーンショットは作っていない。画像の URL は、出典のページに載っていたものを添える (ダウンロードはしていない)。

## 結論

- **押せるカードの中にボタンを置かない、が Material の決まり**。Material 3 は、カードを「ボタンを持つ押せない入れ物」か「ボタンを持たない、それ自体を押せるもの」のどちらかにし、押せる面に操作を重ねないとする。NHS のデザインシステムも同じ決まりを置く。Apple のウィジェットは全体のタップと中のボタンを両立させる仕組みだが、Apple ヘルスケアの全体を押せるカードの中の閉じるボタンには、キーボードで届かないという報告がある。作り手の指摘 D は、Material の側の決まりと重なる
- **すばやい判定を求めるアプリは、操作をカードの外に出し、カードのタップを「見る」だけにする**。Tinder はカードの下に巻き戻し、Nope、Super Like、Like、Boost の丸いボタンを 1 列に並べ、2026 年の作り直しで、この列を Liquid Glass の見た目にした。カードのタップは写真を送るか、プロフィールを開くだけで、判定はしない。Hinge は、答え (ハート) を写真と問いごとにカードの中に置き、プロフィールを飛ばす X は画面の左下に浮かせて、どのプロフィールでも同じ位置に置く
- **スワイプを使うアプリは、同じ操作を見えるボタンにも持たせ、ドラッグの途中で行き先を見せる**。Tinder は引く向きに Like と Nope の印を出し、Reigns は傾けると答えの言葉と、動く指標を見せる。Material 3 は、スワイプに押すだけの代わりを必ず用意し、1 枚に割り当てるスワイプを 1 つにするよう求める
- **片付ける操作の言葉と位置は、仕組みとして 1 つに決めている例が多い**。Material 2 の Banner は、言葉のボタン 2 つまでで、片付けるを左、応えるを右に置き、X だけで閉じない。iOS の通知は、どのアプリでも左へ払うと「消去」と「オプション」が出る。一か所だけ操作の型を変えた Bumble は、一貫しないと批判された
- **強い片付け (減らす、もう出さない) は、Apple と Google では長押しや「…」に入れる例が多い**。ただし HIG は、長押しの項目を見える場所からも使えるようにと求め、Apple News は「…」を見出しの下に出したままにする。Yahoo! JAPAN と LINE は、× を押したあとに、その場で 2 段目 (似た記事を減らす、理由) を聞く
- **片付けたあとは、次がすぐ出るか、短い取り消しを出す**。積み重ねたカードは、次の 1 枚が出る (Tinder)。取り消しは直前の 1 件だけにする例が多い (Tinder の巻き戻し、Hinge の取り消しの矢印)。戻せない「もう出さない」は不満を生む (Calm)

## 押せるカードと、中のボタン

### Material Design 3 の Card

- カードは「ボタンやリンクを持つ、押せない入れ物」か、「ボタンもリンクも持たず、それ自体を押せるもの」のどちらかにする。押せるものを重ねないためで、本文は "An action shouldn't be placed on an actionable surface." と書く
- 押せないカードはフォーカスの止まり先にならず、中のボタンが 1 つずつ止まり先になる。押せるカードは、カードそのものが止まり先になる
- ドラッグとスワイプには、1 本指で押すだけの代わり (カードを押すか長押しして開くメニューなど) を必ず用意する
- 1 枚のカードに割り当てるスワイプは 1 つだけで、使い道は片付けるか、状態を変える (旗を立てる、しまう) かにする。「…」は右上か右下に置く
- Material 3 の部品の一覧には、Banner がない
- 出典: https://m3.material.io/components/cards/accessibility 、 https://m3.material.io/components/cards/guidelines (どちらも日付なし。2026-12-08 に確かめた)

### Material 2 の Banner と Card

- Banner は、画面の上 (上のバーの下) に一度に 1 枚だけ出す。スマホでは中身と一緒にスクロールして画面の外へ出る。利用者が片付けるか、もとの状態が解けるまで残る
- Banner のボタンは、言葉のボタンで 2 つまで。片付けるボタンを左、応えるボタンを右に置き、文の下に置く (幅が足りれば同じ行)。強さの違うボタンを混ぜない (片方を推しているように見えるため)
- 閉じる X だけで片付ける形は避け、すべての操作を言葉のボタンで見せる。「閉じる」1 つだけのボタンも避け、片付けるボタンは、知らせに応える操作と組にする
- Banner の入れ物は、アプリの中で一貫した、目立つ場所に置く
- Card は、主の操作の範囲をカード自体にし、補助の操作を下端に置く。補助の操作が 3 つ以上なら「…」に入れる。並ぶカードの動きの決まりはそろえる
- 出典: https://m2.material.io/components/banners 、 https://m2.material.io/components/cards (日付なし。Material 2 はもう保守されていない。2026-12-08 に確かめた)
- 画像 (ページの中の図。どの図かは未確認): https://lh3.googleusercontent.com/IrCKC5PYOylgAiHk_SYHVSfkbW1NMexGkKiDZlzlZWaUxCoEY2ys3O1lKa0gtRRuOPpty6Ajb5Pdzycylwn-aS5B8P1KcGNNEGP_qUg=w1064-v0

### NHS と NN/g

- NHS: 押せるカードには、カードの操作 (card actions) を置けない。リンクが 2 つ以上なら、押せないカードを使う。カード全体をリンクで包まない
- NN/g (2016-11-06): カード全体を押すと詳細へ進む作りが多く、影がその目印になる。副の操作 (共有など) は横線で区切って下に置く
- 出典: https://service-manual.nhs.uk/design-system/components/card 、 https://www.nngroup.com/articles/cards-component/

### 押せる面を分ける技法 (Pickering、Roselli、Giraudel)

- Heydon Pickering (2018-06-04): 見出しのリンクを 1 つだけ置き、その疑似要素をカード全体に広げて、全体を押せるようにする。中の別のリンクは上に重ねて出す。「続きを読む」はリンクにせず、止まり先を増やさない
- Adrian Roselli (2020-02-17、2025-09-29 更新): カード全体をリンクで包むと、読み上げでカードの全文がリンクの名前になる。広げる面を中の操作の手前で止め、副の操作の場所を空ける。押せる的の間の何もない余白が、押し間違いを防ぐ
- Kitty Giraudel (2022-04-02): 同じ技法で、副のボタンを広げた面の上に出す。Roselli を引き、副の操作は重ねずに場所を空けるよう勧める
- 出典: https://inclusive-components.design/cards/ 、 https://adrianroselli.com/2020/02/block-links-cards-clickable-regions-etc.html 、 https://kittygiraudel.com/2022/04/02/accessible-cards/

### Apple のウィジェットとライブアクティビティ

- ウィジェットは、ボタンとトグル以外の場所を押すとアプリが開き、ボタンとトグルはアプリを開かずにその場で効く。全体を押せる面と中のボタンを両立させる仕組みで、Material 3 とは逆の決まりになる。押せるものを複数置くときは、押し間違えないように的の大きさに気を配る
- ライブアクティビティは、押すとアプリの該当の場所が開く。中のボタンは欠かせないものだけにし、置くなら 1 つに絞る。ロック画面の片付けるボタンは、システムが付ける
- 出典: https://developer.apple.com/design/human-interface-guidelines/widgets 、 https://developer.apple.com/design/human-interface-guidelines/live-activities (どちらも変更履歴の最終は 2026-10-13)

### 反例: 全体を押せるカードの中の閉じるボタン (Apple ヘルスケア)

- ヘルスケアの概要の下の「ヘルスケアをさらに活用」(メディカル ID の設定など) のカードは、カード全体を押せ、中に閉じるボタンがある
- フルキーボードアクセスでは、フォーカスがカード全体に乗り、閉じるボタンへ移れないという報告がある (Apple Developer Forums、2026-05)。全体を押せる面に閉じるボタンを重ねると、こうした行き止まりが起きうる実例になる
- 未確認: 閉じるボタンの位置
- 出典: https://developer.apple.com/forums/thread/825394

## 事例: 操作をカードの外に出す

### Tinder

- 操作は Nope (赤い X)、Like (緑のハート)、Super Like (青い星)、Boost、Rewind (巻き戻し。有料)
- Page Flows の画面 (2021-07 の版) では、写真のカードは画面の左右に余白を残した角丸の 1 枚で、その下の白い地に、左から巻き戻し (黄色の矢印)、Nope、Super Like、Like、Boost の 5 つの丸いボタンを 1 列に並べる。巻き戻しも同じ列の左端にある。カードの中には、下の端に名前と紹介文と「i」(プロフィールを開く) のボタンだけを置く
- X とハートは、写真の下にある (Tech Advisor、2023-04-26)。2026-03 の作り直しの発表は、この列を「Like and Nope bar」と呼び、Liquid Glass の見た目にした (TechCrunch、2026-03-12)
- カードのタップは見るためだけに使う。写真の右側で次の写真、左側で前の写真、下側でプロフィールが開く (TechCrunch、2017-07-18)。判定はスワイプとカードの外のボタンに分けるので、タップとボタンがぶつからない
- 同じ判定を、スワイプとボタンの両方に持たせる。右へ引くと写真に緑の Like、左へ引くと赤の Nope が広がる (It's Nice That、2023-04-03)。同じ記事は、はじめはボタンで進める形で、作り手が使いにくいと感じてスワイプに替えたと書く
- 判定すると、次のカードが出る。Rewind は、メイン画面の黄色い矢印で、直前の 1 件だけを戻す (公式ヘルプ。検索の抜粋で確認)
- 未確認: いま (2026 年) の列の並び、印が出始める引きの量、2026 年の作り直しが配られたか。Mobbin の Tinder は有料のプランでしか見られず、確かめられなかった
- 出典: https://pageflows.com/post/ios/finding-a-match/tinder/ (Page Flows。2026-12-08 に見た)、 https://www.techadvisor.com/article/726583/how-to-use-tinder.html 、 https://techcrunch.com/?p=3101549 、 https://techcrunch.com/2017/07/18/with-new-tappable-gestures-tinders-photos-become-more-like-stories/ 、 https://www.itsnicethat.com/features/how-design-has-impacted-relationships-thematic-graphic-design-030423 、 https://www.help.tinder.com/hc/en-us/articles/115004493323
- 画像: https://pageflows.com/media/videos/screenie_ce64be9e-3316-407a-ac27-ba4ec2ddc7a8.jpg (Page Flows。2021-07 の版)、 https://techcrunch.com/wp-content/uploads/2026/03/Tinder-revamp2026.png?w=1024 、 https://www.androidauthority.com/wp-content/uploads/2022/11/swipe-right-part-1-tinder.jpg 、 https://www.androidauthority.com/wp-content/uploads/2022/11/swipe-left-part-2-tinder.jpg

### Hinge

- プロフィールは縦に流して読む。答え (いいね) は、写真と問いの答えごとのハートでカードの中に置き、プロフィール全体を飛ばす X は 1 つだけ置く。部分への答えと、全体の片付けを分けている
- Page Flows の画面 (2023-02 の版) では、ハートは写真や問いのカードの右下に 1 つずつある。飛ばす X は、白い丸のボタンで、画面の左下、タブバーのすぐ上に浮かび、中身を流しても同じ位置に残る。取り消しの矢印 (直前がないときは薄い) は画面の右上、絞り込みの印の隣にある。名前の右に「…」がある
- カード全体へのタップはない
- 取り消しの矢印は、直前の飛ばした 1 件だけを戻す。無料は週 1 回 (公式ヘルプ。検索の抜粋で確認)
- 未確認: いま (2026 年) の版で同じ配置か
- 出典: https://pageflows.com/post/ios/general-browsing/hinge/ (Page Flows。2026-12-08 に見た)、 https://help.hinge.co/hc/en-us/articles/36311592824595-Discover-Feed 、 https://www.swipestats.io/blog/if-you-x-someone-on-hinge-what-happens (2026-08-14、第三者)
- 画像: https://pageflows.com/media/screenshots/IMG_6307.PNG (Page Flows。2023-02 の版)

### Bumble

- 取り消し (Backtrack。直前の左スワイプを戻す) の矢印は、画面の左上にあり、カードの外の上に置く (公式ヘルプ)
- 例外の「Best Bees」は、カードを押すと少し大きく前に出て、そこで初めて「好き / 好きでない」のボタンが出る。アプリのほかの場所でこのボタンを使っておらず、一貫しないと批判された (Gregory Docherty、2023-08-02)
- スワイプをやめると CEO が表明した (2026-05-14)。何に替えるかは書かれていない
- 出典: https://bumble.com/en/bff/help/撤销-意外-左-滑 、 https://gregorydocherty.substack.com/p/shag-marry-kill-part-2-bumble-design 、 https://finance.yahoo.com/markets/stocks/articles/bumble-kills-swipe-help-exhausted-104613121.html
- 画像: https://substackcdn.com/image/fetch/$s_!r_8P!,f_auto,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F8f5c2f40-9457-4fe4-8b41-f17b7a080a95_1600x1200.png

### Google フォト (思い出と整理)

- 思い出は、写真の格子の上にカルーセルで並ぶ。カルーセルのカードには操作がなく、思い出を開いた画面の下の「More」から、Hide (この思い出、この写真、この日付、人やペット) を選ぶ (意味は前回の調査)
- 写真を整理するスワイプは、左で消す、右で残す。残すの印はハートからチェックに替わり、「元に戻す」と「完了」は、右上の「Review and delete」1 つにまとめた (Android Authority、2025-09-25)
- 未確認: カルーセルの長押し、ホームの上の提案のカードの X
- 出典: https://support.google.com/photos/answer/9454489 、 https://www.androidauthority.com/google-photos-tinder-cleanup-tool-ready-3601128/

### Netflix (評価を 3 か所に出す)

- 評価は Not for me / I like this / Love this! の 3 つの親指
- 評価を出す場所は、詳細のページ、一時停止の画面とエピソードの終わり (2022-04)、再生中に画面を押すと上の中央 (2023-08 から iOS) の 3 か所。一度逃しても、ほかの場所で答えられる
- 行のタイトルの副の操作 (Continue Watching から外す) は、タイトルのメニューから「Remove From Row」を選ぶ
- 未確認: ホームに評価を頼むカードがあるか、メニューの位置
- 出典: https://help.netflix.com/en/node/9898 、 https://help.netflix.com/en/node/115312 、 https://techcrunch.com/2022/04/11/netflix-adds-a-two-thumbs-up-button-in-effort-to-learn-what-users-love-not-just-like/ 、 https://techcrunch.com/2023/08/07/netflix-updates-thumbs-rating-feature
- 画像: https://techcrunch.com/wp-content/uploads/2022/04/TwoThumbsUp_TouchPoint-Mobile.png?w=680 、 https://techcrunch.com/wp-content/uploads/2023/08/pasted-image-0.jpg?w=1024

## 事例: 操作をカードの中に見せたまま置く

### Oura (自動で見つけた活動を確かめるカード)

- Today の画面のいちばん上に出る。種類、時刻、長さ、消費カロリー、心拍を見せ、「確定」「Edit」(時刻、長さ、種類を直す)、「X」(誤って見つけたときに消す) の 3 つを置く。どれも見せたままで、スワイプに隠していない
- 確定すると、活動の一覧に入る。今日か昨日の分は、タイムラインにも入る。X で消すと、活動はまるごと消える
- HINAMI の好みの1問と同じく、「答える」「直す」「消す」を 1 枚に持つ確かめのカードで、いちばん近い例になる
- 未確認: 3 つの操作のカードの中での位置、消したあとに戻せるか
- 出典: https://support.ouraring.com/hc/en-us/articles/360063022993 (2026-12-03 更新。2026-12-08 に確かめた)
- 画像: https://ouraringhelp.zendesk.com/hc/article_attachments/37914643718803

### Apple ジャーナル (提案のカード)

- 写真、ワークアウト、行った場所などをまとめた「モーメント」の提案。カード本体を押すと添付のプレビューが開き、カードの中の右下のボタン (iOS 26 は「Write About This」、iOS 27 は「Journal Now」) を押すと、すぐ書き始める。本体とボタンの役を分けている
- 提案を消す「Remove」は、長押しのメニューだけにある。ヒントは見当たらない
- まとめて止めるのは、設定の「Show Suggested Moments」(iOS 26)
- 未確認: Remove のあとに取り消せるか
- 出典: https://support.apple.com/guide/iphone/write-in-your-journal-iph9824e83ce/26/ios/26 、 https://support.apple.com/guide/iphone/change-journal-settings-iphf965002cf/26/ios/26
- 画像: https://help.apple.com/assets/69F8EBBDF3B89A4F6E0C704C/69F8EBC43862495245036393/en_US/542e9342bf6de87f258defe2893da77c.png 、 https://cdn.macstories.net/journal_tappingasuggestion-1702406173973.png (iOS 17.2)

### Instagram と Strava (右上の小さな X)

- Instagram: おすすめの投稿は、カードの中の右上の X から「30 日止める」を選ぶ。「…」から「Not Interested」を選ぶと、すぐフィードから消える (意味は前回の調査)。選んだあとに Undo が出る (第三者の記事)。おすすめのアカウントの箱も、右上の X で 1 件ずつ外す
- Instagram の「Suggested for you」(Mobbin の画面。タブバーが浮いた形の版): 横に流れる人のカードの 1 枚ごとに、右上に小さな X、下に主のボタン「Follow back」を置く。列の見出しの右の「See all」と「…」から「Hide」を選ぶと、列ごと隠す。1 枚を外す X と、列を外す「…」の 2 段にしている
- Strava: フィードの中のおすすめのフォローは、カードの右上の X で外す。外しても 28 日だけで、永久ではない (サポート、2026-09-29)
- 未確認: Instagram の Undo の位置と、出ている時間
- 出典: https://mobbin.com/screens/7324668b-2dff-45e5-8e21-38fbd89a773f (Mobbin。2026-12-08 に見た)、 https://about.instagram.com/blog/tips-and-tricks/control-your-instagram-feed 、 https://transparency.meta.com/features/explaining-ranking/ig-suggested-accounts/ 、 https://www.idownloadblog.com/2021/03/18/how-to-disable-suggested-posts-instagram/ 、 https://support.strava.com/en-us/articles/15402047-how-does-strava-use-my-synced-contacts-and-connections

### Facebook (過去のこの日)

- フィードの投稿として出て、シェアできる。閉じた思い出は二度と出さず、閉じることが多い人には「過去のこの日」の数を減らす (Meta の技術ブログ、2016-03-30)。1 件を閉じることを、出す量の学習にも使う
- フィードの投稿を隠したあと (Mobbin の画面。フロー「Hiding a post」): 投稿は、その場で 1 枚の小さな面に畳まれ、「Why aren't you interested?」と理由のチップ (興味に合わない、スパムなど) を出し、その下に「Snooze (ページ名) for 30 days」「Report」「Undo」を並べる。次の投稿の右上には「…」と X がある。片付けた場所に、理由、強い片付け、取り消しをまとめて出す形になる
- 未確認: いまのフィードの「過去のこの日」のカードで、シェアと閉じるがどこにあるか
- 出典: https://mobbin.com/screens/0e5fc4fc-41c4-45dc-a1fd-96ab709bb934 (Mobbin。2026-12-08 に見た)、 https://engineering.fb.com/ml-applications/engineering-for-nostalgia-building-a-personalized-on-this-day-experience
- 画像: https://about.fb.com/wp-content/uploads/2015/03/image-5.png 、 https://about.fb.com/wp-content/uploads/2018/06/memories-product-flow-1.png?resize=960%2C648

### DoorDash (ホームの上の知らせのカードと、評価のシート)

- Mobbin の画面では、ホームのいちばん上に、DashPass への切り替えを勧める知らせのカードがある。右上に X、文の下に主のボタン (「Switch to DashPass account」) を置く
- 店の評価は、カードではなく、ホームの上に下から重なるシートで聞く。シートの上の端に料理の写真を敷き、その左上に丸い X、右上に「Help」を置く。中央に店のロゴと「How was Taco Bell?」、日付と金額、その下に「Disliked」「Liked」「Loved」の 3 つの印を横に並べ、いちばん下に、答えるとおすすめが良くなるという一文を置く。答えの印と X を、シートの上と中央に離している
- 届いたあと、次にアプリを開いたときに品の評価を頼む (公式ヘルプ。前回の調査)
- 未確認: 画面の撮られた時期、答えずに X で閉じたあと、また聞かれるか
- 出典: https://mobbin.com/screens/c6c06969-b9bc-4e90-88c9-7d901a36dce9 (Mobbin。2026-12-08 に見た)、 https://help.doordash.com/en-us/consumers/article/frequently-asked-questions-most-liked-items-item-ratings

### Spotify

- Smart Shuffle の勧める曲は、再生中の画面の「＋」で残し、「−」で外す。外すと、今後の勧めにも効く (コミュニティの公式の告知、2023-03)
- ホームのカードは、文脈メニューから「Not interested」を選ぶ (2023-06)
- 未確認: 「−」の位置、文脈メニューを長押しで開くか「…」で開くか
- 出典: https://community.spotify.com/t5/Your-Library/Introducing-Smart-Shuffle/td-p/5516566 、 https://community.spotify.com/t5/Implemented-Ideas/Discover-Please-add-a-quot-Not-Interested-quot-Button/idc-p/5596077

### Headspace と Calm (気分を聞くカード)

- Headspace: ダッシュボードの上に、進み具合のカードと「Check in」のボタンがある。押すと、どのチェックインをするかを選ぶ画面が重なって開く (screensdesign)
- Calm: 気分を聞くチェックインを、ホームの「For You」の下に置く。瞑想の前に気分を聞く画面には「Never Show Again」があり、一度押すと、アプリを入れ直さないと戻せないと公式のサポートが案内している (検索の抜粋で確認)。戻す道のない「もう出さない」の反例になる
- 出典: https://screensdesign.com/apps/headspace-meditation-sleep/ 、 https://support.calm.com/hc/en-us/articles/9699990936731-How-to-Use-Check-Ins 、 https://screensdesign.com/apps/calm/
- 画像: https://media.screensdesign.com/avs-pr-640/a9607b8746e9456a9aedd94197d71d38.webp (Headspace)、 https://media.screensdesign.com/avs-pr-640/c683b59d84f74f3daa5c016e611955ae.webp (Calm)

### Day One と日記のアプリ (問いのカード)

- Day One の iPhone は、今日の問いの文を押すと答え始める (新しい記録が開く)。「See more」でほかの問いを見る。長押しで「View Entry」「Answer Again」「Recent Prompts」。2025-03 から、シャッフルで別の問いに替えられる。Android は「Answer prompt」と、別の問いに替える矢印のボタンを並べる
- Day One は 2025-03-19 に、問いと「On This Day」を More のタブへ移した
- Stoic と Reflectly は、ホームの問いのカードに「Begin」のようなボタンを置く。閉じる・あとでの操作は見当たらない (screensdesign)
- 出典: https://dayoneapp.com/guides/daily-writing-prompts/ 、 https://screensdesign.com/apps/journal-mental-health-stoic/ 、 https://screensdesign.com/apps/reflectly-journal-ai-diary/
- 画像: https://i0.wp.com/dayoneapp.com/wp-content/uploads/2021/12/DO_iOS_DailyPrompt-1.png

## 事例: スワイプと長押しに置く

### iOS と Android の通知

- iOS: 通知を押すとアプリが開き、長押しでアプリの用意した操作 (4 つまで) が出る。左へ払うと「消去」と「オプション」が出る。オプションの中に、1 時間か今日だけ黙らせる、通知をオフ、設定を見る、がある。軽い片付けを表に、強い片付けを 1 段奥に置く
- Android: 左右どちらへ払っても片付く。少しだけ横へずらすと、時計 (スヌーズ) と設定の印が出る形があった (Android O、2017)。いまは、通知を広げて右の隅の印からスヌーズする
- 出典: https://support.apple.com/guide/iphone/view-and-respond-to-notifications-iph6534c01bc/26/ios/26 、 https://developer.apple.com/design/human-interface-guidelines/notifications 、 https://support.google.com/android/answer/9079661 、 https://9to5google.com/2024/03/19/android-notification-snoozing-how-to-use/

### Apple の純正アプリの長押しと「…」

- 写真のメモリーは、長押しで「Share Photos」「Add to Favorite Memories」「Feature Less」「Delete」。Feature Less は、日・場所・人のどれを減らすかを選ばせる。タイルの上に X はない
- Apple Music は、長押しで「Favorite」と「Suggest Less」を対で置く
- Apple News は、見出しの下に「…」をいつも見せ、そこから「Suggest More」「Suggest Less」を選ぶ。長押しに隠さず、目印を出したままにする例になる
- HIG は、長押しのメニューは隠れているので気づかれないことがあるとし、その項目を見える場所からも使えるようにと求める
- 出典: https://support.apple.com/guide/iphone/share-or-delete-memories-iph2af67b000/26/ios/26 、 https://support.apple.com/guide/iphone/tell-apple-music-what-you-enjoy-iph744ea4009/26/ios/26 、 https://support.apple.com/guide/iphone/see-news-stories-chosen-just-for-you-iph5b557ed3d/26/ios/26 、 https://developer.apple.com/design/human-interface-guidelines/context-menus

### メルカリ (長押しでおすすめを外す)

- ホームの「おすすめ」で、キーワードの題を長押しし、「このおすすめを非表示にする」を選ぶ。× や「…」はなく、見えない操作なので、告知の記事で教えている
- 出典: https://jp-news.mercari.com/articles/2024/06/21/voice/ (2024-06-21、2026-08-05 更新)

### Streaks (長押しで完了)

- 今日の習慣のアイコンを長押しすると、押している間に輪が満ちて完了し、音と軽い触覚が返る。短いタップは、小さな暦と統計に切り替わる
- 取り消しは、iPhone を振る。長押しを編集と思って誤って完了し、戻せないという声が App Store のレビューにある (検索の抜粋で確認)
- 出典: https://thesweetsetup.com/apps/best-habit-tracking-app-ios/ (2024-03-07)、 https://streaks.app/help/task_undo_completion/
- 画像: https://thesweetsetup.com/wp-content/uploads/2024/03/streaks1.jpg

### Slidebox (写真の整理)

- 上へ払うと捨てる (アプリの中のゴミ箱に入るだけで、空にするまで写真は残る)。左で残す。アルバムの名前を押すと、そこへ振り分ける
- 出典: https://thenextweb.com/news/slidebox-lets-you-tap-and-swipe-your-way-to-iphone-photo-management (2015-06-19)
- 画像: https://thenextweb.com/wp-content/blogs.dir/1/files/2015/06/delete.gif

## 日本のコンシューマーアプリ

### Yahoo! JAPAN (記事の右下の × と、その場の 2 段目)

- 「すべて」のタブの記事の右下の × を押すと、続けて「類似する記事の表示を減らす」が出る。× 1 つで、軽い片付けと、強い片付けの問いを順に出す
- 記事は非表示になり、似た記事は順に減る。取り消しの有無は書かれていない
- 出典: https://topblog.yahoo.co.jp/info/20240716.html (2024-07、2024-11-20 更新)
- 画像: https://s.yimg.jp/images/yjtop-common/blog/2407_dislike.png

### LINE (トークリストの上の帯)

- 広告の右上のボタンを押すと、その場で消える。右下の「︙」には「この広告を非表示」「この広告を通報」がある。ニュースや天気などのコンテンツの「︙」には「表示回数を増やす」「表示回数を減らす」がある
- 非表示にすると、理由を 3 つから選ばせ、「ご意見ありがとうございます」と出す
- カード全体は押せる (「i」以外を押すと広告のサイトへ移る、と記事が注意している)
- 未確認: LINE の公式ヘルプでの記載
- 出典: https://appllio.com/line-talklist-contents-option (2026-02-22、第三者の解説)
- 画像: https://appllio.com/sites/default/files/styles/portrait_lg_1/public/2026/02/13/r-line-talklist-contents-option-55.jpg 、 https://appllio.com/sites/default/files/styles/portrait_lg_1/public/2026/02/13/r-line-talklist-contents-option-5_0.jpg

### PayPay (ホームのアクションリスト)

- ホームの上のカードを押して案内を確かめ、手続きを終えると消える。非表示にできる項目だけ、右上の × でも消える
- 「新規ログイン」の帯は、翌日から翌々日に自動で消え、利用者の操作では消せない
- 未確認: 公式の説明 (第三者のブログでだけ確かめた)、クーポンのカードの閉じ方
- 出典: https://it-araiguma.com/paypay-new-login-notice-not-disappear/ (2026-11-03、2026-12-07 更新)

### メルカリ、食べログ、Retty、ホットペッパーグルメ、クックパッド (評価を頼む場所)

- メルカリは、評価を頼むものをホームのカードにしない。「やることリスト」に「評価してください」が届き、答えは「良かった」「残念だった」の 2 つで、あとではない。長く評価がないと事務局が促し、それでもなければ取引が自動で完了する
- 食べログは、お店のページの「行った」から口コミを投稿する。ホームで促すカードは確かめられなかった
- Retty は、iOS のトップにバナーを置き、新しい「メモリーズ」へ 1 回の押しで移れるようにした (2025-02-13)。バナーの閉じ方は書かれていない
- ホットペッパーグルメは、予約の履歴に「口コミを書く」ボタンを出す。来店の翌日から 20 日までで、期限が来ると自然に片付く (第三者の解説)
- クックパッドは、「つくれぽする」を押すと最近見たレシピを並べる。促しのカードではなく、答える先を一覧で出す (2022-07-12)
- 出典: https://help.jp.mercari.com/guide/articles/1016/ 、 https://help.tabelog.com/口コミの投稿方法-64ce834dee1c18001bdb9eac 、 https://prtimes.jp/main/html/rd/p/000000214.000004025.html 、 https://appllio.com/news/2022-07-12-29546-cookpad-new-function
- 画像: https://prcdn.freetls.fastly.net/release_image/4025/214/4025-214-f96245b21617e6894422f9acff23383a-1920x1005.jpg (Retty)

## 型にはまらない例、遊び心のある例

### Reigns (傾けると答えが見えるカード)

- カードを左に払うと No、右で Yes。Tinder から着想した (2016、Nerial)
- 一方へ少し傾けると、何を選ぶかが見え、王国への影響が画面の上の棒に出る。どの指標が動くかは前もって見えるが、増えるか減るかまでは分からない
- 押さなくても、離す前に結果の言葉が見える。見えない操作を、ドラッグの途中の言葉で教える例になる
- 未確認: 答えの言葉がカードのどこに出るか、どこまで動かすと決まるか
- 出典: https://en.wikipedia.org/wiki/Reigns_(video_game) 、 https://www.tapsmart.com/reviews/review-reigns/ (2016-08、2020 更新)、Gamezebo (2016-08-12)
- 画像: https://www.tapsmart.com/wp-content/uploads/2016/08/Reigns.gif 、 https://www.gamezebo.com/wp-content/uploads/2021/08/IMG_2522-1.png

### ゲームのログインボーナスと、Pokémon GO のスタンプ

- ログインボーナスは、もらえる物を上に置き、判を押す演出に目が向くようにする (東京コンセプション)。判の絵柄を毎日変える例もある。受け取る前に演出をはさむと、利用者の負担になるという指摘もある
- Pokémon GO のフィールドリサーチは、タスクの隅のゴミ箱で捨てる。1 日に 1 つスタンプが押され、7 つでブレイクスルーになる。連続でなくてよい
- 出典: https://appgameui.hatenablog.com/entry/2019/10/10/120000 (2019-10-10)、 https://scopelyexplore.helpshift.com/hc/faq/1096-types-of-research/
- 画像: https://cdn-ak.f.st-hatena.com/images/fotolife/a/appgameui/20191006/20191006231508.gif

### Anki (4 段の答えと、下の帯)

- 答えは 4 つ (Again / Hard / Good / Easy)。画面の下の帯の左に「Edit」、右に「More」を置き、More の中に旗、Bury (翌日まで隠す)、Suspend (止める) を入れる。4 段の答えと、先送り・外すを持つ点で、好みの1問と形が近い
- iPhone の AnkiMobile は、操作をタップ、スワイプ、上の帯に割り当てられる
- 出典: https://docs.ankiweb.net/studying.html 、 https://docs.ankiweb.net/ankimobile/study-tools

### Finch (習慣)

- 目標を押すと、中央に重なる画面で、完了、スキップ、統計、ふり返り、編集を選ぶ。スキップの確かめの画面の下に「Undo」と「Done」を置き、片付けた直後の画面の中で取り消せる
- 出典: https://screensdesign.com/apps/finch-self-care-pet/ (公式のヘルプは開けなかった)
- 画像: https://media.screensdesign.com/avs-pr-640/610119d042044b4db702528a83931f0b.webp 、 https://media.screensdesign.com/avs-pr-640/4c6cd01ec00c4a0181c3ef4f92548f98.webp

### あつまれ どうぶつの森 (手紙)

- 手紙は家の前のポストに 300 通までたまり、あふれると古いものから消える。お気に入りにした手紙は消えない。片付けを利用者に求めず、量で自然に流す
- 出典: https://nookipedia.com/wiki/Letter

## 片付けたあと

| 起きること                       | 事例                                                                                                                                                       |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 次の 1 枚がすぐ出る              | Tinder、Reigns、Google フォトの整理、Slidebox                                                                                                              |
| 直前の 1 件だけを戻せる          | Tinder (メイン画面の黄色い矢印。有料)、Hinge (取り消しの矢印。無料は週 1 回)、Bumble (画面の左上)                                                          |
| 片付けた画面の中に取り消しを置く | Finch (スキップの確かめの下に Undo)、Instagram (Not Interested のあとに Undo)、Facebook (隠した投稿をその場で畳み、理由のチップ、30 日止める、Undo を出す) |
| 片付けを学習に使う               | Facebook の過去のこの日 (閉じた思い出は出さず、閉じがちな人には数を減らす)、Spotify (「−」が今後の勧めに効く)                                              |
| 期間で戻ってくる                 | Strava (外したおすすめは 28 日で戻る)、Instagram (おすすめの投稿を 30 日止める)                                                                            |
| 時間で自然に消える               | ライブアクティビティ (終わって最長 4 時間)、PayPay の新規ログインの帯 (翌日から翌々日)、ホットペッパーの口コミ (20 日)                                     |
| 戻せない                         | Calm の Never Show Again (入れ直すまで戻らない)、Streaks (振って戻すのが分かりにくい)。どちらも不満の声がある                                              |

- Material 3 の Snackbar は、取り消しの言葉のボタンを 1 つ持ち、画面の下に出す。操作のあるものは、利用者が操作するか閉じるまで残る。一度に 1 つで、タブバーやよく押す場所にかぶせない (https://m3.material.io/components/snackbar/guidelines)
- Apple の HIG は、iPhone の取り消しを、振る・3 本指で左へ払うなどの標準の動作を基本にする。取り消しの確かめでは、何が戻るかを書く (https://developer.apple.com/design/human-interface-guidelines/undo-and-redo)。iOS 26 と 27 で、トーストのような取り消しの見せ方が入ったかは未確認

## iOS 26 と最新の Apple の純正アプリ

### Liquid Glass で変わった決まり

- Liquid Glass は、操作と移動の層 (タブバーなど) に使い、中身の層には使わない (HIG Materials、2025-06-09 と 2025-09-09 更新)。日々のカードは中身の層なので、ガラスにしない。Tinder が列をガラスにしたのは、写真の上に浮く操作の層だからと読める
- 閉じるは「Close」の文字にせず、標準の記号 (`xmark`) を使う (HIG Toolbars、2025-12-16 更新)。主の操作 (Done など) は目立つ形で 1 つだけにする
- 記号のボタンと文字のボタンを同じまとまりに入れない。1 つのボタンに見えるため (WWDC25「Get to know the new design system」)。意味がすぐ伝わらない操作は、記号より文字が良い
- 押せる範囲は 44×44pt 以上で、目立つボタンは 1 画面に 1〜2 個まで (HIG Buttons、2025-12-16 更新)
- iOS 26 では、Done は丸いチェック、閉じるは丸い X になり、ボタンは押すと浮き上がる (MacStories の iOS 26 のレビュー)
- 出典: https://developer.apple.com/design/human-interface-guidelines/materials 、 https://developer.apple.com/design/human-interface-guidelines/toolbars 、 https://developer.apple.com/design/human-interface-guidelines/buttons 、 https://developer.apple.com/videos/play/wwdc2025/356/ 、 https://www.macstories.net/stories/ios-and-ipados-26-the-macstories-review/3
- 画像: https://cdn.macstories.net/sat-01-jan-0001-10-14-47-1757664897582.png

### 純正アプリごとの扱い

| アプリ               | 提案・お知らせのカード                      | 見せたままの操作                                           | 隠した操作・まとめて止める道                                                       |
| -------------------- | ------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| ジャーナル           | モーメントの提案                            | 本体でプレビュー、右下で書き始める                         | 長押しの Remove。設定の Show Suggested Moments                                     |
| 写真                 | コレクションのメモリー                      | 本体で開く、右下の再生                                     | 長押しの Feature Less と Delete。Reset Suggested Memories                          |
| フィットネス         | サマリーのカード (リング、傾向、アウォード) | 本体で詳細を開くだけ                                       | 下の Edit Summary で並べ替えと削除。上の提案のカードと閉じ方は未確認               |
| ヘルスケア           | ピン留め、ハイライト、さらに活用            | ハイライトは本体で開くだけ。さらに活用はカードの中に閉じる | ピン留めは見出しの右の Edit                                                        |
| ウォレット           | 注文の追跡、おすすめ                        | 未確認                                                     | 右上の「…」の中の Orders、Offers and Promotions のオフ                             |
| マップ               | 評価と写真の提案、訪れた場所                | 訪れた場所は、行の右の「…」を見せたまま                    | 「…」に Wrong Location と Remove。提案は設定の Show Ratings and Photos Suggestions |
| News                 | Today の記事                                | 見出しの下の「…」をいつも見せる                            | 「…」に Suggest More と Suggest Less、まとまりには Stop Suggesting                 |
| Music                | ホームのアルバムやプレイリスト              | 本体で開く                                                 | 長押しの Favorite と Suggest Less                                                  |
| スマートスタック     | ウィジェットの提案                          | なし                                                       | 長押しの Edit Stack で Smart Rotate と Widget Suggestions                          |
| ライブアクティビティ | ロック画面の再生中の操作など                | 本体でアプリを開く                                         | iOS 27 から、左へ払うと右から消去のボタンが出る (再生中の操作)                     |

- iOS 27.x のヘルスケアは「インサイト」と「Longevity」のタブに作り直す (ニュースルーム 2026-11-03)。カードの操作は未確認
- 設定のいちばん上の宣伝 (iCloud+、無料体験、AppleCare+) は、閉じるボタンがいつもあるわけではなく、「Not Now」や X が効かない、「Don't Show Again」を押しても残る、という報告がある (2026-09)
- 出典: https://support.apple.com/guide/iphone/see-your-activity-summary-iph4c34a8a95/26/ios/26 、 https://support.apple.com/guide/iphone/view-your-health-data-iphe3d379c32/26/ios/26 、 https://9to5mac.com/2026/04/20/ios-26s-wallet-app-has-long-awaited-order-tracking-fix-heres-how-to-use-it/ 、 https://support.apple.com/guide/iphone/view-visited-places-iph0c2597c4f/26/ios/26 、 https://support.apple.com/guide/iphone/add-edit-and-remove-widgets-iphb8f1bf206/26/ios/26 、 https://www.macrumors.com/2026/06/09/ios-27-dismiss-now-playing-lock-screen-widget/ 、 https://www.apple.com/newsroom/2026/11/redesigned-health-app-expands-language-support/ 、 https://mjtsai.com/blog/2026/09/22/persistent-ads-in-ios-settings/
- 画像: https://help.apple.com/assets/69F8EBBDF3B89A4F6E0C704C/69F8EBC43862495245036393/en_US/163bc86fc45b8cfd53358d76e294be11.png (フィットネスのサマリー)、 https://help.apple.com/assets/69F8EBBDF3B89A4F6E0C704C/69F8EBC43862495245036393/en_US/d036f67197ad77787aab1e6c8b03819d.png (ヘルスケアの概要)、 https://help.apple.com/assets/69F8EBBDF3B89A4F6E0C704C/69F8EBC43862495245036393/en_US/e3c93ede889cda47551045ff0c7ff716.png (訪れた場所)、 https://images.macrumors.com/t/3fpHhez4jfjmXL1LSSnBJ4waMkg=/400x0/article-new/2026/06/lock-screen-now-playing-ios-27%402x-scaled.jpg?lossy (iOS 27 の再生中の操作)

### 純正アプリに通じる傾向

- カードの中に見せたままにする操作は、主の操作 1 つまでにする (ジャーナルの書き始める、写真の再生)。本体のタップは開くかプレビューに使う
- 減らす・消すは、ほとんど長押しに入れ、ヒントは出さない。例外は News とマップの訪れた場所で、「…」の目印を見せたままにする
- カードの上の X は少ない。確かめられたのは、ヘルスケアの「さらに活用」と、設定の宣伝だけで、どちらにも不具合や不満の報告がある
- まとめて止める道は、どのアプリも設定のトグルとリセットに置く
- 時間で古くなるもの (通知、再生中の操作) は、左へ払って消去を出す形にそろえている

## スクリーンショットの集積で見た画面

コンシューマーのアプリの画面に絞って当たった。見られた画面は、各事例の節にページの URL を出典として書いた。

| サイト          | 見られた範囲                                                                                                                     | 見た画面                                                                                                     |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Mobbin          | ログインした無料のプランで、検索 1 回につき上の 4 枚まで。Tinder と Beli は、アプリのページも上の 4 枚だけで、ほかは有料のプラン | DoorDash の評価のシートとホームの知らせのカード、Instagram の Suggested for you、Facebook の投稿を隠したあと |
| Page Flows      | ログインなしで、流れの画面の画像が開ける (版は 2021〜2023 年が多い)                                                              | Tinder の判定の画面 (2021-07)、Hinge の Discover (2023-02)                                                   |
| ScreensDesign   | ログインなしで見られる。課金のアプリが中心で、Tinder、Hinge、Bumble、Beli、Letterboxd、Strava、Day One、Oura は載っていなかった  | Headspace、Calm、Finch、Stoic、Reflectly (各節に書いた)                                                      |
| Spotted in Prod | ログインなしで見られるが、操作の動きは動画で、アプリのページは中身を後から読み込む                                               | 該当するアプリの動画は、見つけきれなかった (未確認)                                                          |
| Refero、Pttrns  | 当たっていない (未確認)                                                                                                          | なし                                                                                                         |

## 未確認・調べきれなかったもの

- 検索の上限に達したため、次は調べきれていない。Untappd、Vivino、Letterboxd (ホームに評価を頼むカードがあるか)、BeReal、Duolingo (ホームの上のカードの閉じ方)、Uber Eats (評価を頼む形と、閉じる位置)、楽天、ウェザーニュース。続けるなら、別の回で調べる
- Tinder と Hinge の、いま (2026 年) の版の配置。見られたのは Page Flows の 2021 年と 2023 年の版
- Beli の比べる画面の、2 枚のカードと「Too Tough」「Skip」の位置。Mobbin では有料のプランでしか見られなかった (Pratt IxD の GIF でも目で確かめられる。https://ixd.prattsi.org/wp-content/uploads/2022/02/beli.gif)
- Google マップの「Know this place?」と、行った店の評価の問いの、アプリの中での形
- Apple ヘルスケアの「さらに活用」の閉じるボタンの位置、フィットネスの上の提案のカード、ウォレットのおすすめのカードの閉じ方
- スマートスタックの長押しの「提案を減らす」系の言葉 (第三者の記事にだけある)
- 型にはまらない例のうち、紙や物の見立てで片付けるアプリ (付箋、手紙、はんこ) は、見つからなかった

## 示唆 (HINAMI のいちばん上のカードの形の型)

事例から、形の型を 10 に分けた。照らすのは冒頭の作り手の指摘 A〜F で、○は指摘に沿う、△は作りしだい、×は指摘に反する。

| 型                                                  | A   | B   | C   | D   | E   | F   |
| --------------------------------------------------- | --- | --- | --- | --- | --- | --- |
| 1. 操作の列をカードの外に出す                       | ○   | ○   | ○   | ○   | ○   | △   |
| 2. カードを押せない入れ物にし、開くもボタンにする   | ○   | ○   | ○   | ○   | ○   | ×   |
| 3. 押せる面と操作の帯を、同じ枠の中で余白で分ける   | ○   | ○   | ○   | △   | ○   | ×   |
| 4. スワイプと見える言葉の二重にし、行き先を見せる   | ○   | ○   | ○   | ○   | ○   | ○   |
| 5. 払う向きや深さで、片付けの強さを分ける           | △   | ×   | ○   | ○   | △   | ○   |
| 6. 角の 1 つの印にまとめ、片付けた場で 2 段目を聞く | ○   | ×   | △   | ×   | ○   | ×   |
| 7. 長押しや「…」に入れる                            | ○   | ×   | ×   | △   | ○   | ×   |
| 8. 積み重ね (束) で、次が出ることを見せる           | -   | ○   | -   | -   | ○   | ○   |
| 9. 時間で自然に下げ、片付けるボタンを減らす         | ○   | ○   | ○   | -   | ○   | ○   |
| 10. 物の動きに見立てる (判、栞、裏返す)             | -   | △   | -   | -   | ×   | ○   |

「-」は、その型だけでは決まらず、組む型で決まることを示す。

### 型 1. 操作の列を、カードの外に出す

- 形: カードは写真と文だけにし、そのすぐ下に、どの種類のカードでも同じ位置の操作の列を置く。カードのタップは開くだけにする。好みの1問は、答えの 4 つの印をカードの中に持ち、カード自体は押せない (Material 3 の「押せない入れ物」の側) ので、D とぶつからない
- 事例: Tinder (カードの下に 5 つの丸いボタンの列。巻き戻しも同じ列の左端)、Hinge (答えのハートは中身ごとに中、飛ばす X は画面の左下に浮かせて、どのプロフィールでも同じ位置)、Google フォトの思い出 (カルーセルのカードには操作がなく、開いた画面の下に置く)、Material 2 の Banner (文の下に、片付けるを左、応えるを右)
- Hinge の形は、好みの1問にそのまま重なる。答え (4 つの印) は中身に、片付ける操作は中身の外の決まった場所に置く
- 良い点: 片付けるが、どのカードでもいつも同じ列にそろう (A)。見えたまま 1 回で押せる (B、C)。押せるカードの中にボタンがない (D)。新しい呼び名が要らない (E)
- 危うい点: 言葉を 1 行目の右から下の列へ移しただけに見えうる (F)。型 4 や型 8 と組むと、カードの扱いそのものが変わる。列がカードの外にあると、日々の今日の並びの一部に見えうるので、カードと列を 1 つのまとまりに見せる余白が要る。SE (高さ 667pt) では、列の 1 行 (44pt 以上) の分だけ今日の写真が下がる。列の言葉は文字だけにし、記号と並べない (WWDC25)。中身の層なので、Tinder と違って列をガラスにしない

### 型 2. カードを押せない入れ物にし、開くも言葉のボタンにする

- 形: どのカードも全体を押せなくし、「開く」「閉じる」「もう出さない」を同じ行の言葉のボタンに並べる
- 事例: Material 3 の押せないカード、NHS、Material 2 の Banner
- 良い点: 決まりのとおりで、D を確実に満たす。片付けるも開くも同じ行にそろう (A)
- 危うい点: 写真を押しても開かない。写真が主役の日々で、写真が押せないのは不自然になる。開くがボタンの 1 つに降り、毎年の楽しみやアルバムの入口の引きが弱まる。知らせの帯 (Banner) そのものの形で、アルバムの紙面から遠い (F)

### 型 3. 押せる面と操作の帯を、同じ枠の中で余白で分ける

- 形: カードの上の部分 (写真と文) は押すと開き、下の帯に操作を並べる。押せる面を帯の手前で止め、間に余白をとる
- 事例: Apple ジャーナルの提案のカード (本体はプレビュー、右下で書き始める)、Apple のウィジェット、Roselli と Giraudel の技法、Material 2 の Card (補助の操作は下端)
- 良い点: 見えたまま、1 か所にそろう (A、B、C)
- 危うい点: 同じ枠の中に押せる面とボタンが並ぶので、作り手の言う相性の悪さが残る (D)。前回の b (柱と脚) に近く、F を越えにくい

### 型 4. スワイプと見える言葉の二重にし、ドラッグの途中で行き先を見せる

- 形: カードを横に払うと「いまは片付ける」(あとで、閉じる)。払う途中で、カードの上に行き先の言葉が濃くなる。同じ操作を、型 1 の列にも言葉で置く
- 事例: Tinder (スワイプと列の二重、Like と Nope の印)、Reigns (傾けると答えの言葉)、iOS の通知 (左へ払うと消去)、Google フォトの整理 (左で消す、右で残す)
- 良い点: どのカードも同じ向きで同じ意味にできる (A)。離す前に言葉で分かり、見える言葉も残る (B)。1 動作で済む (C)。スワイプはカード全体に効き、中にボタンを置かない (D)。通知やデートのアプリで知られた動きで、新しい概念にならない (E)。1 行目の右の手直しではない (F)
- 危うい点: スワイプは見つけにくく、見える言葉の代わりにはならない (Material 3、HIG、前回の NN/g)。1 枚に割り当てるスワイプは 1 つにとどめる (Material 3)。向きで 2 つの意味 (左はあとで、右は好みに入れない) に分けると、右は好きという Tinder の慣れとぶつかり、強い片付けを誤って選びやすい。好みの1問は 4 つの印が横に並ぶので、印の上から払い始めると、押したと受け取られないよう、払いと押しの見分けが要る

### 型 5. 払う向きや深さで、片付けの強さを分ける

- 形: 浅く払うと「いまは片付ける」、深く払うと「もう出さない」の類
- 事例: Android の通知 (少しずらすと道具が出る)、Reigns (左右で 2 択)。仕事の道具では Mailbox (付録)
- 良い点: ボタンなしで 2 つの強さを持てる (C、D、F)
- 危うい点: 深さの違いは見えず、押さないと分からない操作になる (B)。強い片付けを誤って深く引くと、戻すまで気づきにくい。見える言葉が別に要る

### 型 6. 角の 1 つの印にまとめ、片付けた場で 2 段目を聞く

- 事例: Yahoo! JAPAN (右下の × のあとに「類似する記事の表示を減らす」)、LINE (「︙」から非表示、続けて理由)、Instagram (右上の X から 30 日止める)、Facebook (隠した投稿をその場で畳み、理由、30 日止める、Undo を出す)
- 良い点: 角が 1 つで、位置はそろう (A)
- 危うい点: 前回の c (片付けてから選ぶ) と同じで、押さないと続きが分からない (B)。押せるカードの角に X を重ねる (D)。いまの形の手直しの範囲にとどまる (F)

### 型 7. 長押しや「…」に入れる

- 事例: Apple ジャーナル (Remove)、写真 (Feature Less)、Apple Music (Suggest Less)、Google Discover、Netflix (Remove From Row)
- 良い点: 表がすっきりする
- 危うい点: 作り手の指摘 B、C にそのまま反する (前回の d)。HIG も、長押しの項目は見える場所からも使えるようにと求める。この型が合うのは、常設の中身 (日々の食事、種類のページ) の副の操作で、作り手の指摘 C の但し書きと重なる

### 型 8. 積み重ね (束) で、片付けると次が出ることを見せる

- 形: いまのカードの下に、次のカードの縁が少し見える。片付けると、次の 1 枚が上がってくる
- 事例: Tinder、Reigns の山札、Google フォトの整理、Slidebox
- 良い点: 片付けたら何が起きるかが、押す前に見える (B)。よく知られた形で、新しい呼び名が要らない (E)。片付ける操作を、置き場所ではなく動きで見せる発想になる (F)
- 危うい点: 残りの枚数が見えると、片付けるべき仕事 (受信箱) に見え、楽しみの記録帳の調子とずれる。HINAMI は一度に 1 枚で、出せなかったものは次に開いたときに出す決まり ([`navigation.md`](../../../ux/navigation.md)) なので、縁の見せ方は、次が「ある」ことだけを伝える程度にとどめたい。A、C、D は、組む型 (1 か 4) で決まる

### 型 9. 時間で自然に下げ、片付けるボタンを減らす

- 形: 見たら、またはその日が終わったら自然に下がるカードには、片付けるボタンを置かない
- 事例: ライブアクティビティ (終わって最長 4 時間で消える)、PayPay の新規ログインの帯、ホットペッパーの口コミ (20 日)、メルカリ (評価のない取引を自動で完了)、どうぶつの森の手紙。HINAMI でも、好みの1問は 7 日で聞けなくなり、毎年の楽しみはその日が終わると下がる
- 良い点: ボタンが減るほど、そろえる数も減る (A)。片付ける操作の置き場所を考える前に、要る数を減らす発想になる (F)
- 危うい点: 好みの1問の「あとで」と「好みに入れない」は、作り手が要ると判断した操作で、時間に任せて消す使い方はしない。使えるのは、知らせのカード (ランキングが替わりました、アルバムを作成しました、さかのぼって獲得したしるし) の「閉じる」を、開いたら下がる・日が替わると下がるで置き換えられるかの検討。一度に 1 枚なので、自然に下がらないカードは後ろのカードを止める

### 型 10. 物の動きに見立てる (判を押す、栞を挟む、裏返す)

- 事例があるもの: ゲームのログインボーナスの判を押す演出、Pokémon GO のスタンプ。HINAMI は、しるしの一覧で捺印欄の形をすでに使っている ([`achievements.md`](../../../ux/achievements.md))
- 事例から考えた案: 角に栞を挟んで「あとで」、カードを裏返して「もう出さない」の類を並べる
- 良い点: HINAMI にしかない紙の手ざわりを出せる (F)
- 危うい点: 操作の意味を見立てに預けると、半券と同じく、いきなり新しい概念になる (E)。裏返すは、押さないと続きが分からない (B)。見立ては操作の置き場所には使わず、押したあとの動き (判を押してから畳む、など) にとどめると、E を避けやすい

### 組み合わせの見立て

- 指摘 A〜F をすべて満たしうるのは、型 1 (外の列) と型 4 (スワイプと行き先の言葉) の組で、型 8 (束) を足すと、片付けたあとに何が起きるかも見える。Tinder がほぼこの組み立てで、カードのタップは見るため、判定は外の列とスワイプ、という役の分け方まで HINAMI に移せる。好みの1問は、Hinge の「答えは中身に、飛ばすは中身の外の決まった場所に」が近い
- 型 9 は組み合わせとは別に、片付けるボタンが要るカードを減らす方向で使える。型 10 は、押したあとの動きにだけ使う
- 確かめたいこと: 型 1 の列と、日々の今日の並びの見分け (SE と Duo の閉じた画面)、好みの1問の 4 つの印の上で横に払ったときの見分け、強い片付け (好みに入れない、もう出さない) を列のどこに置くと誤って押しにくいか (前回の調査の「答えの印から離す」)

## 付録: 仕事の道具の型 (参考)

個人の楽しみの記録帳には合わないことがあるため、形だけを短く添える。

- Avec (iPhone のメール。1 通ずつの半画面のカード): 左に払うと Later、右で Done。払う間、カードの背景が灰か緑になり、文字が Later か Done の言葉に替わる。スワイプできないメールもあるため、同じ Later と Done のボタンをカードのプレビューにも置き、両脇にゴミ箱と Undo を並べる。Done のあとは、画面の上に取り消しの短い吹き出しが出る (TidBITS、2026-07-16。2026-12-08 に確かめた。 https://tidbits.com/2026/07/16/taming-email-overload-avec-makes-iphone-email-triage-almost-fun/ 。画像: https://tidbits.com/uploads/2026/07/Avec-swipes-scaled.jpg)
- Superhuman: 一覧の行はスワイプだけで、開いた 1 通では画面の下の固定の列に Done と Remind を置く。列を左へ振り切ると次の会話へ移る (検索の抜粋で確認。 https://new.superhuman.com/quick-skip-119341)
- Linear の Inbox: 行には常設のボタンを置かず、キーボードと右クリックに割り当てる。スヌーズした件は、時刻か新しい動きの早いほうで戻る (https://linear.app/docs/inbox)
- Gmail と Todoist: スワイプの左右に割り当てる操作を、利用者が選べる。Todoist は期限切れを節にまとめ、節に 1 つの「Reschedule」を置く。繰り返しのタスクを完了すると、左下に Undo が数秒出る (https://support.google.com/mail/answer/6576 、 https://todoist.com/help/articles/how-to-change-your-swipe-actions)
- Things 3: Inbox から項目を移すと、「x 件を移しました」という一時的な節が出て、別のリストへ移ると消える。片付けた跡を畳んだ 1 行で残す例 (https://culturedcode.com/things/support/articles/2803582/)
- Mailbox (2013) と Clear (2012): Mailbox は、短く右でアーカイブ (緑)、長く右で削除 (赤)、左でスヌーズの時刻の格子。Clear はボタンがなく、右へ払うと完了、左で削除 (https://www.macworld.com/article/220346/review-mailbox-for-iphone-belongs-in-your-dock.html 、 https://www.macstories.net/reviews/clear/)
- 業務向けのデザインシステム (GitHub Primer、Shopify Polaris、Atlassian、IBM Carbon): 閉じる X は右上に置くものが多い。Microsoft Fluent 2 は、操作が 1 つならカード全体をボタンにしてよく、複数ならカードの下端に並べる。全部の種類で X の位置をそろえよ、という明文の決まりは、どれにも見つからなかった (https://primer.style/product/components/banner/guidelines/ 、 https://atlassian.design/components/flag/usage 、 https://carbondesignsystem.com/components/notification/usage/ 、 https://fluent2.microsoft.design/components/web/react/core/card/usage)
- LinkedIn: おすすめの人の箱の右上に「Close」を置き、外した最新の 500 件は勧めない (https://www.linkedin.com/help/linkedin/answer/a550116)
