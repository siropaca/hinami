# 構想段階のスライド

> **状態: その時点の写し。直さない**。構想段階 (2026-11-26 まで) に作ったスライドの元ファイル。今の決まりは [`concept.md`](../../../concept.md) と [`design/README.md`](../../../design/README.md) から辿る。

| パス | 中身 |
|---|---|
| `slides/concept-deck/` | 事業コンセプト提案書 (16 枚)。構想段階の版。2026-11-28 の改訂版は [`../concept-2026-11-28/`](../concept-2026-11-28/README.md) |
| `slides/design-deck/` | デザインの方向性の前の案「夜の帳面」(8 枚。2026-11-26)。採らなかった |
| `slides/*/view.html` | ブラウザで開けば全スライドを縦に並べて見られる簡易ビューア |

元ファイルの形式:

- `deck.json`: タイトル、スライドの順番 (`order`)、章立て、フォント
- `deck.css`: 全スライド共通のスタイル
- `slides/<id>.html`: 1 枚 1 ファイル。`<section>` 1 つで、1920×1080 のキャンバス
- `<x-shape>` や `<x-icon>` は元のスライドツール独自の要素。`view.html` では簡易表示になり、矢印やアイコンは正しく出ない

オンライン版 (claude.ai のアーティファクト。所有者のみ閲覧可):

- 事業コンセプト提案書: https://claude.ai/artifact/JRg5GNcNXj2hpbVMBpKpKt (構想段階の版。改訂版は別のアーティファクト。[`../concept-2026-11-28/`](../concept-2026-11-28/README.md))
- デザインの方向性: https://claude.ai/artifact/PYSNWeWn99ZucWaDkoypho
