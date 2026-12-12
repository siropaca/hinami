# 日々のトップのカード: スケッチ (使い捨て)

日々のいちばん上に 1 枚だけ出るカードの、片付け方と操作の置き方を考え直すための、使い捨てのページ。アプリのコードではない。gallery とは分けている (作り手の指摘。2026-12-08)。

- 見る: `docs-design` のサーバー (`.claude/launch.json`) を起動し、`http://127.0.0.1:4175/sketches/2026-12-08-top-card/` を開く
- 1 案だけ撮る: `./shoot.sh <key> <out.png> [light|dark]` (ヘッドレスの Chrome)
- 並べ方: `groups.js` がまとまり (推す案、いまのカード、推しにまとめた案、見送った案) を決め、`verdicts.js` が各案のまとまり、記号、レビューの結果を上書きする。推す案は `concepts/pick.js`

## 案の書き方

`concepts/<名前>.js` で `Sketch.add({...})` を呼ぶ。

| 項目                            | 中身                                                                                                           |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `key`                           | 英数字の一意の名前。CSS は必ず `.k-<key>` の下に書く (ほかの案を壊さない)                                      |
| `name` `lens` `idea`            | 案の名前、誰の目で作ったか、考え (1〜2 文)                                                                     |
| `points` `refs`                 | 操作ごとの動き (箇条)、取り入れた事例 (出典の名前)                                                             |
| `css`                           | この案の CSS (文字列)                                                                                          |
| `render(card, api)`             | カードの場所 (日々のロゴの下) に置く要素を返す。何も置かない案は `null`                                        |
| `setup(api)`                    | 任意。カードの外 (帯の上、日の見出し、写真の上など) を変えるとき。`api.phone` `api.body` `api.scroller` を触る |
| `after(kind, card, api, label)` | 任意。片付けたあとを自分で描くとき。`undefined` 以外を返すと、既定の動き (畳む、1 行の取り消し) をしない       |
| `extraCards`                    | 任意。この案だけ、下の段に足すカードの名前 (`base.js` の `cards`。例: 名前が長い品の `feelingLong`)                |

`card` の中身は `base.js` の `cards` を見る。`card.type` は `feeling` `yearly` `notice` `best` `album` `achievements` `hint`。好みの1問は `card.answers` (4 つの好み)、`card.dismiss` (あとで)、`card.never` (好みに入れない)。毎年の楽しみは `card.dismiss` (閉じる) と `card.never` (もう出さない)。ほかは `card.dismiss` (閉じる) だけ。開く先は `card.opens` (はじめのヒントは `null`)。`card.startAs` が `'never'` のカードは、片付けたあとの 1 行から始まり、「取り消す」でカードに戻る。

`api` の主なもの: `el(html)`、`photo(key, w, h)`、`icons.<名前>`、`lead(card)` (写真 1 枚、しるし、小さなアルバム)、`stamps()` (4 つの好みの印。押すと `answer` を呼ぶ)、`answer(label)`、`later()`、`close()`、`never()`、`open()`、`toast(text)` (何が起きたかを、電話の上の見出しに 2.6 秒出す。アプリの UI と紛れず、上の段の影とも重ならないよう、電話の中には出さない。作り手の指摘。2026-12-08)、`replace(node)`、`collapse()`、`redraw()`。
