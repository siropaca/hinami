# 好みの1問のカードの「あとで」と「付けない」: 事例の調査 (2026-12-07)

> **状態: 調べた事実**。日々のいちばん上の好みの1問のカード ([`compare.md`](../../../ux/compare.md) の「そのときの好み」) に、「この品には好みを付けない」を足すために調べた。どう組むかは、まだ決めていない。
>
> その後 (2026-12-08): この調べをもとに作った 5 案は採らなかった。続く調べ ([`2026-12-08-top-card`](../2026-12-08-top-card/README.md)) を経て、b「片付ける言葉を、紙の右上にまとめる」に決めた (記録の [`history/design.md`](../../history/design.md) の「2026-12-08 日々のカードの片付け方を決めた」)。この記録は直さない。今の決まりは [`design/README.md`](../../../design/README.md) から辿る。

いまのカードは、写真と「〇〇は、いかがでしたか？」と 4 つの印 (大好き / 好き / ふつう / 合わなかった) で、右上に「あとで」だけを置く。「あとで」(先送り) と「この品は聞かないで」(外す、食べていない) の両方が要るとき、ほかのアプリがどう組んでいるかを、公式のヘルプ、設計の記事、研究で調べた。出典で確かめられなかったことは「未確認」と書く。画面の見た目は出典の文から書き、スクリーンショットは作っていない。

## 結論

- **先送りと、1 件を外すは、別の操作に分けるのが広く使われている型**。Instagram は右上の X から「30 日止める」と「Not Interested」を、Spotify は「Hide」(30 日のスヌーズも) と「Exclude from your taste profile」を、Day One は「Dismiss Today's Prompt」と「Don't show Prompts」を分ける。日付や人や種類でまとめて止める操作は、カードの表ではなく、メニューの奥や設定に置く (Google フォト、Apple 写真、Google Discover)
- **「答えない」を選べないと、人は中間の答えに逃げ、データが汚れる**。両極の尺度の中間の答えの多くは「分からない」の言い換えだった (Sturgis ほか 2014)。答えを強いると、やめる人が増え、答えの質が落ちる (Décieux ほか 2015)。ランキングで「当てはまらない」と言えないと、その項目を順位に入れざるを得ない (SurveyMonkey)。HINAMI では「ふつう」がそのまま自分の順位の段になるので、効きが大きい
- **「付けない」は 5 つ目の好みではなく、好みの外に置く**。Untappd は空の評価を 0 と数えず平均に入れない。Spotify は外した曲を好みの分析に使わない。調査の手引きも、「分からない・該当なし」は選択肢の最後に置き、集計から除くよう勧める
- **ただし、はっきり見せるほど選ばれやすい。答えの印から離し、控えめに置き、取り消しで受ける**。「分からない」を明示すると、それを選ぶ人が 5〜30 ポイント増えるという報告がある。NN/g は、結果の違う操作を距離と見た目で離すよう勧め、Baymard は、頻繁で軽い操作には確認でなく取り消しを勧める
- **「行っていない」のボタンは、行動から推し量って聞くアプリの型**。Yandex マップは「I wasn't here」を置き、Google マップの通知は「行っていない場所に誤って評価する」おそれを指摘された。HINAMI の品は本人が撮って残したものなので、「食べていない」は好みの答えではなく、記録の誤りとして扱うのが筋

## 事例: 先送りと、外すを分けている

### Instagram (おすすめの投稿)

- おすすめの投稿の右上の X から「snooze all suggested posts for 30 days」で、30 日止める。「Not Interested」(… か X から) は、その投稿をすぐ消し、似たものを減らす。1 つの入口から、先送りと外すを選ばせる
- 出典: https://about.instagram.com/blog/tips-and-tricks/control-your-instagram-feed (2022-08-30)

### Spotify

- 「Hide」は、そのプレイリストでその曲を流さない。Hide から 30 日のスヌーズもできる。どちらも好みの分析 (taste profile) には効かない
- 別に「Exclude track from your taste profile」があり、外すと、その曲の過去と今後の再生が好みのまとめと推薦に効きにくくなる。「Include track in your taste profile」で戻せる。曲ごとの除外は 2025 年 10 月に出た
- 「流さない」と「好みに数えない」を別の操作にしている
- 出典: https://support.spotify.com/us/article/exclude-playlists-or-tracks-from-your-taste-profile/ 、https://techcrunch.com/2025/10/01/spotify-now-lets-you-exclude-tracks-from-your-taste-profile

### Google フォト (思い出)

- 思い出を開き、More → Hide から「Remove this memory」(この思い出だけ)、「Remove this photo from this memory」(この 1 枚)、「Hide this date from all memories」(この日をすべての思い出から) を選ぶ。写真そのものは消えない
- 人は 2 段。「Show less」は主役にしないが集合写真には出うる、「Blocked」は集合写真にも出さない。設定の Preferences → Memories で見直せる
- 出典: https://support.google.com/photos/answer/9454489

### Apple 写真 (メモリー)

- メモリーを長押しして「Feature Less」。人、場所、日、祝日ごとに、控えめにするか、まったく出さないかを選ぶ。戻すときは設定の「Reset Suggested Memories」。iOS 15 から
- 出典: https://support.apple.com/guide/personal-safety/ipsa4c9edc62/web 、https://9to5mac.com/2021/06/09/ios-15-photos-now-lets-you-mark-people-places-and-dates-to-suggest-less-often-as-featured-images/

### Day One (日記の 1 日 1 問)

- web と Windows では、問いの … から「Dismiss Today's Prompt」(今日の問いだけ下げる)、「See Recent Prompts」、「Don't show Prompts」(問いを出さない) を選ぶ。iOS は長押しで「View Entry」「Answer Again」など、Android は「Shuffle」で別の問いに替える。問いそのものは設定で止める
- 未確認: Dismiss のあと、次の日にまた問いが出るか
- 出典: https://dayoneapp.com/guides/daily-writing-prompts/

### Google Discover

- カードの More から「Not interested in [話題]」と「Don't show content from [出どころ]」。1 件ではなく、話題や出どころの単位で外す
- 出典: https://support.google.com/websearch/answer/2819496

## 事例: 場所と食の評価

### Google マップ

- 行った店について「How was [店名]?」と通知で聞く。止めるのは設定の通知の「Rate and Review Places」(iPhone は「Rate & Review Places」)
- 2018-07 に、通知の中で星を付けられる試験があった。Android Police は、店名が目立たないため、行っていない場所に誤って評価するおそれを指摘した
- 店について答える問いの「Know this place?」は、答えるか「Close」で閉じる
- 未確認: 評価の問いに「Not now」「I didn't go」「Don't ask again」のような選択肢があるか。公式の説明も記事も見つからなかった
- 出典: https://www.howtogeek.com/407789/how-to-stop-google-maps-review-requests-on-android-and-iphone 、https://9to5google.com/2018/07/10/google-maps-android-test-rating-notifications/ 、https://www.androidpolice.com/2018/07/10/google-maps-now-lets-quickly-mindlessly-rate-places-notification/ 、https://support.google.com/maps/answer/7384591

### Yandex マップ

- 行った場所の評価を通知で頼む。行っていない場所なら、通知を開き、画面下の「I wasn't here」を押す。通知は設定の「Place ratings」などで止める
- 調べた中で、「行っていない」を明示のボタンにした公式の例はこれだけだった
- 出典: https://yandex.com.tr/support/reviews/en/notifications.md

### Apple マップ

- 最近行った、または撮った場所について、評価や写真を勧める。勧めは端末の中で作り、Apple は読めない。評価は「Like」「Dislike」と、「Atmosphere」「Customer Service」のような項目ごと。勧めは設定の「Show Ratings and Photos Suggestions」でまとめて止める
- 未確認: 勧めを 1 件ずつ外す操作
- 出典: https://www.apple.com/legal/privacy/data/en/ratings-photos/ 、https://support.apple.com/en-us/guide/iphone/iphc3e29e15d/15.0/ios/15.0

### Swarm (Foursquare)

- 6.0 (2018-10-16) で、チェックインからその場で評価とヒントを残せるようにした。App Store の更新の記録には、評価を促す通知と、アプリを開かずに評価できる通知のボタンを足したとある
- 未確認: ボタンの文言と、飛ばす操作
- 出典: https://foursquare.com/resources/blog/news/swarm-60-a-social-way-to-discover-new-places/ 、https://apps.apple.com/us/app/id870161082

### Beli

- 「+」から「I liked it!」「It was fine」「I didn't like it」を選び、すでに付けた店と 2 択で比べて順位に挿す。比べる問いには「too tough」(決められない)、飛ばす、1 つ前に戻る、がある
- デザインの評では、飛ばしても「too tough」でも点に効くとされる。App Store のレビューには、「too tough はあるが、比べること自体から抜けたい」という声がある (検索の抜粋で確認)
- 出典: https://spoonuniversity.com/school/emory/rate-save-and-recommend-restaurants-on-app-beli/ 、https://ixd.prattsi.org/2022/02/design-critique-beli-ios-app/ 、https://apps.apple.com/us/app/beli/id1478375386

### Untappd と Letterboxd (評価なしで残せる)

- Untappd: チェックインの評価は任意で、付けるまで「Unrated」。空の評価は 0 と数えず、平均に入らない (ヘルプは直接開けず、検索の抜粋で確認)
- Letterboxd: 見た印、日記、評価、いいねは別々で、About のページは「ratings and likes (or neither)」と、どちらも使わなくてよいと書く。自分の映画は「No rating」で絞れる (検索の抜粋で確認)
- 出典: https://help.untappd.com/hc/en-us/articles/360034136372-How-are-ratings-determined-on-Untappd 、https://letterboxd.com/about/

### デリバリーと配車

- DoorDash: 品ごとに thumbs up / down。届いたあと、次にアプリを開いたときに聞く。評価、文、品の評価を好きに組み合わせてよい。付けられるのは頼んだ品だけで、いちばん新しい注文だけ。飛ばすボタンの有無は未確認
- Uber Eats: 料理に thumbs up / down と、決まったほめ言葉。料理の評価は公開せず、店にだけ伝える (アイルランドの規約、2022)。飛ばす操作は未確認
- Uber: 2018 年に、乗っている間にも評価できるようにし、降りてから付けてもよいとした。飛ばす操作は未確認
- 出典: https://help.doordash.com/en-us/consumers/article/frequently-asked-questions-most-liked-items-item-ratings 、https://www.uber.com/ie/en/legal/ratings-and-reviews-on-uber-eats/ 、https://techcrunch.com/2018/05/14/uber-mid-ride-rating

### Netflix と Apple Music (中間を置かない)

- Netflix: 「Not for me」「I like this」「Love this!」の 3 つ。見ていない、は選択肢にない。星から親指に替えたら、1 年以上の試験で評価の数が 200% 増えた (2017-04-05)。星は公開の平均と受け取られて迷わせ、親指は自分の好みを教えるためと伝わる、と説明する
- Apple Music: 長押しで「Love」か「Suggest Less Like This」
- 出典: https://help.netflix.com/en/node/9898 、https://about.netflix.com/en/news/goodbye-stars-hello-thumbs 、https://support.apple.com/en-kz/guide/iphone/get-personalized-recommendations-iph2b1748696/14.0

### 未確認のもの

- 食べログ、Retty、Vivino、Yelp で、聞かれた品を飛ばす・外す操作は見つからなかった。確かめられたのは、食べログの投稿ガイドが訪問日のない口コミを削除しうると書くこと、Retty が「行った」で投稿し「行きたい」で保存することだけ
- 出典: https://tabelog.com/help/review_guide/ 、https://apps.apple.com/jp/app/id473919569

## iOS の仕組み

### 通知のボタン

- 通知の詳細に最大 4 つのボタンを置け、アプリを開かずに済む操作を置く。例はカレンダーの「Snooze」。壊さない操作を優先し、壊す操作は別の見た目になる。Apple Watch のダブルタップは最初の壊さない操作を選ぶので、よく使う操作を先に置く
- HINAMI は、好みの問いにプッシュ通知を使わないと決めている ([`compare.md`](../../../ux/compare.md))
- 出典: https://developer.apple.com/design/human-interface-guidelines/notifications

### 操作できるウィジェット (iOS 17 から)

- ウィジェットとライブアクティビティに、App Intents で動く Button と Toggle を置ける。押すとアプリを開かずに処理し、ウィジェットを読み直す。ロック中は、認証して開くまで動かない。小・中・大のウィジェットと、ロック画面の丸と四角の部品で使える
- 出典: https://developer.apple.com/documentation/widgetkit/adding-interactivity-to-widgets-and-live-activities

### 評価を頼むときの指針

- 使ってもらってから頼む、作業の途中で頼まない、しつこく頼まない (1〜2 週間あける)。システムの頼みは 1 回のタップで閉じられ、365 日に 3 回まで
- 出典: https://developer.apple.com/design/human-interface-guidelines/ratings-and-reviews

## 研究と手引き

| 出典                                                                  | 分かったこと                                                                                                                                                                   |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Sturgis, Roberts, Smith (2014)。Sociological Methods & Research 43(1) | 両極の尺度の中間の答えの多くは、体裁を保った「分からない」(face-saving don't knows) だった。中間から「分からない」に移すと、結論が大きく変わる。関心の高い人ほどこの傾向が強い |
| Décieux ほか (2015)。Psihologija 40(4)                                | すべての問いに答えを強いると、途中でやめる人が増え、答えの質が落ちる。答えない正当な理由があるのに強いられることへの反発 (reactance) で説明する                                |
| Encyclopedia of Survey Research Methods「Don't Knows」                | 「分からない」を明示すると、それを選ぶ人が 5〜30 ポイント増える (本文は会員限定のため、検索の抜粋で確認)                                                                       |
| SurveyMonkey のヘルプ                                                 | N/A は、不正確な答えを選ぶ代わりに抜けられる道。N/A は加重平均に入れない。ランキングで当てはまらないと言えないと、順位に入れざるを得ず、悪いデータになる                       |
| アイオワ州の Qualtrics の手引き                                       | 「分からない・N/A」を置くなら、選択肢の最後に置き、分析から除く                                                                                                                |
| NN/g「Dangerous UX」(2021-02-14、Laubheimer)                          | 確かめる操作と壊す操作は離す。余白と、重ねた見た目の手がかりで違いを示す。誤りは、直すより防ぐほうが良い                                                                       |
| NN/g「Contextual Swipe」(2017-02-12、Angie Li)                        | スワイプは見えず、見つけにくい。スワイプは消す・外す操作に限る。繰り返す操作では、確認より目立つ取り消しを置く                                                                 |
| Baymard「Handling Accidental Taps」(2017-03-28)                       | 取り消せるのが最善。頻繁で軽い操作は確認を挟まず、まれで重い操作にだけ確認を置く                                                                                               |

- 出典: https://ideas.repec.org/a/sae/somere/v43y2014i1p15-38.html 、https://bib.bund.de/Publikation/2015/Implementation-of-the-forced-answering-option-within-online-surveys.html 、https://sk.sagepub.com/ency/edvol/embed/survey/chpt/dont-knows-dks 、https://help.surveymonkey.com/en/surveymonkey/create/not-applicable-option/ 、https://dxtraining.iowa.gov/digital-services/qualtrics/understanding-qualtrics-cx/guide-creating-great-surveys/rating-scales-best-practices 、https://www.nngroup.com/articles/proximity-consequential-options/ 、https://www.nngroup.com/articles/contextual-swipe/ 、https://baymard.com/blog/handling-accidental-taps-on-touch-devices

## 日本の書類の「斜線」

- 確かめられたこと: 表の空のセルに斜線を引くのは、空欄であることを明示するため (All About、2018)。斜線のセルは、入力できないか、空白にするべきセルを示す (CAD研究所)。斜線で「ここのセルには入力してはいけない」と一目で分かる (DIME、2024)。どれも表と Excel の話
- 未確認: 紙の申請書の記入要領が「該当しない欄には斜線を引く」と指示する公的な例と、書き足しを防ぐという目的。役所の記入例で確かめられたのは、訂正は二重線、当てはまるものにチェック、0 円は空欄、という指示だけだった
- 出典: https://allabout.co.jp/gm/gc/457196 、https://cad-kenkyujo.com/excel-syasen/ 、https://dime.jp/genre/1842245/

## 示唆 (HINAMI の好みの1問のカード)

1. **意味を分ける**。事例は、先送り、1 件を外す、まとめて止める、を別の操作にしている。HINAMI では次のように読める
   - あとで: いまは答えない。7 日のうちは、次に開いたときにまた聞きうる (いまの決まり)
   - この品は付けない: この品にはもう聞かない。品の記録は残す。種類のページの「好みがまだの品」にも、ランキングの「まだ」の段にも入れない
   - 食べていない (人の皿を撮った、撮っただけ): 好みではなく記録の誤り。記録を直す・消すへつなぐ。行動から推し量る Google マップや Yandex と違い、本人が撮って残した品なので起きにくい。カードの表に出すほどの頻度かは、作り手の使い方で確かめたい
   - まとめて止める (この種類は聞かない など) は、カードに出さず、設定か種類のページに置く (Google フォト、Apple 写真の型)。毎日のコーヒーのような同じ名前の品は、いまの決まりで聞き直さない
2. **「付けない」を 5 つ目の印として並べない**。4 つの印と同じ重さで並べると選ばれやすく (5〜30 ポイント)、隣どうしで押し間違える。逆に、置かないと「ふつう」が逃げ道になり、自分の順位の「ふつう」の段に、好みでない品が混ざる (Sturgis ほか)。4 つの印から離し、控えめに置く
3. **置き場所は、右上の「あとで」の側に寄せる**。事例の多くは、1 つの入口 (X、…、長押し) から先送りと外すを選ばせる (Instagram、Google フォト、Day One)。右上の行は「あとで」と並べるか、まとめるかを、押す数と見つけやすさで比べて決める
4. **確かめでなく、取り消しで受ける**。押したらカードを下げ、「この品には付けませんでした」と「戻す」を短く出す。あとから食事の詳細で、いつでも好みを付けられる (いまの「付け直す」の決まりと同じ)
5. **データは好みの値にしない**。「付けない」は別の状態として時刻とともに残し、好みの分析、ランキング、好みのことばに入れない (Untappd、Spotify、調査の手引き)。前の答えも残す決まり ([`data.md`](../../../data.md)) に合わせる
6. **HINAMI ならではの案: 捺印欄に斜線を引く** (2026-12-08 に作り手が採らなかった。押した瞬間の斜線の意味が分からず、すぐ畳んでよいため)。日本の表で、斜線は「空欄であることを明示する」印として使われる (出典あり)。しるしの一覧で捺印欄の形を使っている ([`achievements.md`](../../../ux/achievements.md)) ので、紙の記録帳の言葉に合う。押したとき、カードが下がる前に 4 つの印の欄へ斜線がすっと引かれ、「空けておいた」ことが見て分かる。紙の書類での慣行は未確認なので、画面の言葉で「斜線」を説明には使わず、見た目の動きにとどめる。読み上げは「この品には付けない」のように、何が起きるかで言う
7. **スワイプは近道にとどめる**。カードを横に払って「あとで」にする形を足すなら、見えるボタンの代わりにしない (NN/g)
8. **ホーム画面のウィジェットは、通知を使わずに聞ける別の入口**。iOS 17 から、ウィジェットに App Intents のボタンを置いて、アプリを開かずに 4 つの印を押せる。ロック中は動かない。好みをプッシュ通知で聞かない決まりとはぶつからない。入れるかは別の論点
