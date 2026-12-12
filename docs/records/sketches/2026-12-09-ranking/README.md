# 種類のページの「自分の順位」: スケッチ (使い捨て)

種類のページの「自分の順位」の組みを、構造から考え直すための使い捨てのページ。アプリのコードではない。gallery とは分けている (作り手の指摘。2026-12-08)。

- 見る: `docs-design` のサーバー (`.claude/launch.json`) を起動し、`http://127.0.0.1:4175/sketches/2026-12-09-ranking/` を開く
- 1 案だけ撮る: `./shoot.sh <key> <out.png> [light|dark] [big]` (ヘッドレスの Chrome。電話を縦に伸ばして全部を写す。`big` で文字を大きく)
- 並べ方: `groups.js` がまとまり、`verdicts.js` が各案のまとまり、記号、レビューの結果を上書きする

## 案の書き方

`concepts/<名前>.js` で `Sketch.add({...})` を呼ぶ。1 つのファイルに 2 案まで。`index.html` が読むファイル名は `current` `editorial` `apps` `growth` `page` `play` (起こした 10 案) と `pick-a` `pick-b` `pick-c` (レビューを通して仕上げた 3 案)。見送った案は `?all=1` で出る。

| 項目                   | 中身                                                                                                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `key`                  | 英数字の一意の名前 (`<ファイル名>-1` など)。CSS は必ず `.k-<key>` の下に書く (ほかの案を壊さない)                                                     |
| `name` `lens` `idea`   | 案の名前、誰の目で作ったか、考え (1〜2 文)                                                                                                            |
| `points` `refs`        | 決まりと動き (箇条)、取り入れた事例 (出典の名前)                                                                                                      |
| `css`                  | この案の CSS (文字列)。電話の中の文字の大きさは `calc(<pt>px * var(--t))` で書く (文字を大きくで 1.35 倍になる)。順位の数字は上限 1.2 倍             |
| `render(kind, api)`    | 表紙の下 (`.slot`) に置く「自分の順位」の節を、見出しごと返す。何も置かない案は `null`                                                                |
| `setup(kind, api)`     | 任意。節の外 (すべての記録、表紙、見出しの並び) を変えるとき。すべての記録は `api.records()` (消す、置き換える、動かす)。`api.body` はページの中身全体 |
| `kinds`                | 任意。描く種類 (既定は `['cocktail', 'ramen', 'coffee']`)                                                                                            |

`kind` の中身は `base.js` の `kinds`。`kind.tiers` は好みの段 (`feeling` は `love` `like` `ok` `bad`、好みがまだの段は `undefined`、`label` は「大好き」など)。段の `entries` は品 (`id` `name` `place` `date` `photo` `times` `rank`)。`rank.state` は `decided` (金) `tentative` (墨の薄い色。入りうるいちばん上の順位) `none` (まだ比べていない。番号なし)。`kind.records` はすべての記録 (新しい順、`feeling` は好みの言葉)。`kind.char` は写真のない品の枠に入れる 1 字、`kind.cover` は表紙。

`api` の主なもの: `el(html)`、`photo(key, w, h)`、`thumb(entry, size)` (写真、または写真のない品の枠)、`rank(rank, size)` (いまのアプリの「1位」の印。まだ比べていない品は空の文字列)、`heading(title, {note, action})` (アプリの節の見出し。`action` を付けると右に金の言葉が出て、押すと比べるを開く)、`icons.<名前>`、`toast(text)` (何が起きたかを電話の上の見出しに出す)、`compare()`、`records()`、`ledger(kind)` (すべての記録を、口にした回ごとの日付の帳で描く。a と c が使う)、`redraw()`。要素に `data-open="<品の id>"` を付けると、押したときに品の詳細を開いたと出る。`data-act="compare"` は比べるを開く。
