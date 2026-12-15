# HONOME のテキストロゴ: 字間 (使い捨て)

新しい名前 HONOME のテキストロゴの字間を決めるための、使い捨てのページ。名前は HONOME で進める (作り手の判断、2026-12-16、「HONOMEで進めます」。[`../../../stages/0/business.md`](../../../stages/0/business.md) の 1.6)。

- 見る: `docs-design` のサーバー (`.claude/launch.json`) を起動し、`http://127.0.0.1:4175/sketches/2026-12-16-honome-logo/` を開く。画面に入れた姿は [`check.jpg`](check.jpg) (ようこそと、タブの左上)
- 1 回め: いまの HINAMI と同じ組み方 (Cormorant Garamond Medium、字間 0.19em) で HONOME を組んだ。HINAMI の N と A、A と M の詰めは、HONOME に斜めの画の組がないので外した。作り手が「ロゴのHONOMEのカーニングを気持ち狭めて」と言った (2026-12-16)
- 2 回め (いまの案): 字間を 0.16em に狭めた。一律に狭めると、M と E (縦の画どうし) と N と O が、ほかの丸い O を挟む組より詰まって見えるので、M と E の間を 0.022em、N と O の間を 0.008em 開けた。丸い字の両脇は、字の端が中ほどでしか近づかないので、縦の画どうしより狭く組んでも同じ間に見える
- 組み方: [`../../../design/logo/build.py`](../../../design/logo/build.py) の組み方のまま、字を `HONOME`、`TRACK = 160`、`KERN = {('M', 'E'): 22, ('N', 'O'): 8}` にする (単位は 1/1000em)
- 決まったら: アプリと文書の名前を HONOME に置き換えるときに、[`../../../design/logo/`](../../../design/logo/README.md) のテキストロゴとセットを、この組み方で書き出し直し、ロゴの README の「テキストロゴ」と経緯に書く。このフォルダは記録へ移す
