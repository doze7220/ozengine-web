# RES: 作業レポート Interrupt : エディタの版7の不透明度と切り抜きのスプライトの確認
* 参照元REQ: `./_log/req/261207_0933_Interrupt_エディタの版7の不透明度と切り抜きのスプライトの確認.md`

## 1. 作業目的
エディタの書き出し形式の版7（不透明度・切り抜き）の確かめ用スプライトを、タイトル画面に4通りの描き方で出し、目で確かめられるようにする。

## 2. 実装内容
* 要件1・2の変更（`assets/sprites/layer_check.js` の追加と `js/scenes/TitleScene.js` の変更）は確認用の一時的なものである。コミットせず、確認後に設計AIが元に戻す。残す変更は無い（資料も変えない）。
* `assets/sprites/layer_check.js` は `_doc/BRIDGE_FROM_VECTOREDITOR_layer_check.js` の写し（`cmp` でバイト単位に同一を確認済み）。
* `TitleScene` に、画面1〜3の切り替え（Digit1〜3）、焼き付け2つ（倍率1・2）の作成と手放し、画面ごとの描画を足した。

## 3. 対象ファイル
* `./assets/sprites/layer_check.js` : 新規（写し。一時的）
* `./js/scenes/TitleScene.js` : 更新（一時的）

## 4. 詳細作業内容
* **作業内容**:
  * 【関連する責務】と実コードに相違は無かった。
  * `init` で `super.init()` の後に `CanvasCache.create` を2つ作成、`destroy` を足して `super.destroy()` の後に `dispose()`。
  * `onKeyDown(code)` で `super.onKeyDown(code)` の後に画面を切り替え。
  * `draw` の `ui` レイヤーで、画面1は従来の表示に (a)(b) を足し、画面2は (c)、画面3は (d) のみを描く。文字は `drawText`（`24px sans-serif`、左寄せは `'left'`）。
  * 補助メソッド `drawCheckSide` を足した（画面1の (a)(b) と文字の共通処理）。
  * 検証: 構文チェック OK、`node --test` は pass 572 / fail 0、`node tools/check.mjs` は「check: OK（93 ファイル）」。

## 5. 開発資料の更新予定
* **該当なし**： 該当なし

## 6. 懸念事項・要確認ポイント
* 実装AIはブラウザでの目視確認を行っていない。REQ「実装統括AIへの注記」のテストプレイ13点の結果は、発注者の確認後に追記・申し送りされる。
* 【関連する責務】と実コードの相違は特になし。
