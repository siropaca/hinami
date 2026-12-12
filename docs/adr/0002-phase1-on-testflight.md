# 0002. PHASE 1 は Expo のアプリを TestFlight で使う

- 状態: 一部を置き換え。PHASE 1 で TestFlight に載せるのは、SwiftUI の iOS のアプリにした ([ADR-0004](0004-native-per-platform.md) で置き換え)。TestFlight で使うことは続ける。作り手は段 2 (撮って保存する) から、自分の iPhone に入れた版でふだんの記録に使い (ある程度できるまでは TestFlight ではなく ipa を直接入れる)、PHASE 1 の 4 週間は公開の最初の版の機能がそろってから取る ([ADR-0007](0007-spec-mock-and-staged-delivery.md))
- 日付: 2026-11-27

## 背景

PHASE 1 では、作り手が 4 週間、覚えておきたい食をすべて記録する。そのあと、家族や知り合いに使ってもらう限定テストを挟む ([`../concept.md`](../concept.md))。

> 2026-11-28 の注記: PHASE 1 の合否は数えずに作り手の手応えで決め、友だちの機能まで入れて、作り手と家族で使う形に改めた。限定テストは知り合いに広げる段になった ([`../concept.md`](../concept.md) の「進め方」)。この ADR の決定 (Expo のアプリを TestFlight で使う) は変わらない。(2026-12-06 に、載せるアプリを SwiftUI の iOS のアプリに置き換えた。[ADR-0004](0004-native-per-platform.md))

2026-11-27 のレビューで、web のプロトタイプでは PHASE 1 の記録ができないと指摘された ([`../reviews/2026-11-27-review.md`](../records/reviews/2026-11-27-review.md))。

- 写真の位置、端末への保存、オフライン、通知が、web では取れないか不安定
- iOS Safari は、選んだ写真の位置情報を消す場合がある ([WebKit bug 257534](https://bugs.webkit.org/show_bug.cgi?id=257534))。写真から店を出す流れを試せない

## 決定

- PHASE 1 で使い込むのは、Expo のアプリ ([ADR-0001](0001-monorepo-and-stack.md) のネイティブアプリ) にする
- 作り手の iPhone には TestFlight で入れる。限定テストの人にも TestFlight で配る

## 結果

- PHASE 1 から、本番と同じ写真・位置・通知の扱いで記録を試せる
- web (Vite + React) のプロトタイプを残すかは、技術の確認のときに決める (2026-11-29 の注記: 作らないことにした。全画面のデザインと web のモックは、Expo のアプリを web で動かして作る。[ADR-0003](0003-mock-on-expo-web.md))
- 作り手以外に TestFlight で配るときは、App Store Connect のチームに入れて内部テストで配るか、Apple のベータ版の審査 (外部テスト) を通す。家族には PHASE 1 から配る
