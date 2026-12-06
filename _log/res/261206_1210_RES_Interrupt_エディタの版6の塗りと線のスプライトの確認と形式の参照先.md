# RES: 作業レポート Interrupt : エディタの版6の塗りと線のスプライトの確認と形式の参照先
* 参照元REQ: `./_log/req/261206_1210_Interrupt_エディタの版6の塗りと線のスプライトの確認と形式の参照先.md`

## 1. 作業目的
OZ Vector Editor の書き出し形式が版6に上がったことへの対応。(1) `oz/ENGINE_API.md` 23章の形式の参照先を書き換える（残す変更）。(2) 確かめ用スプライトをタイトル画面に (a) `draw` 直呼び、(b) `CanvasCache` の2通りで並べて出す（確認の間だけの一時的な変更）。

## 2. 実装内容
* **残す変更（要件1）**: `oz/ENGINE_API.md` 23章「形式の記載箇所」の本文を、REQ指定の文面に置き換えた。`oz/FINGERPRINTS.txt` を HINT のコマンドで作り直した。`oz/VERSION` は変えていない。
* **一時的な変更（要件2・3）**: `assets/sprites/fill_check.js`（`_doc/BRIDGE_FROM_VECTOREDITOR_fill_check.js` を `cp` で写したもの）の追加と、`js/scenes/TitleScene.js` の変更。**確認用の一時的なものであり、コミットしない。確認後に設計AIが元に戻す。**
  * TitleScene: `fillCheck` と `CanvasCache` を import。`init` で `super.init()` の後に焼き付けを作成。`destroy`（新規）で `super.destroy()` の後に `dispose()`。`ui` レイヤーでボタンの後に `drawFillCheck` を呼び、(a) 原点 (250, 360)、(b) 原点 (1024, 360) に描き、(190) に `(a) draw` / `(b) CanvasCache`（24px sans-serif）を描く。`scale`・`rotate` は不使用。

## 3. 対象ファイル
* `./oz/ENGINE_API.md` : 更新（23章の1段落のみ。残す）
* `./oz/FINGERPRINTS.txt` : 更新（作り直し。残す）
* `./assets/sprites/fill_check.js` : 新規（写し。一時的）
* `./js/scenes/TitleScene.js` : 更新（一時的）
* `./_log/res/261206_1210_RES_Interrupt_エディタの版6の塗りと線のスプライトの確認と形式の参照先.md` : 新規

## 4. 詳細作業内容
* **作業内容**:
  * ENGINE_API.md 23章の段落置き換え、指紋一覧の作り直し。
  * `cp` で fill_check.js を写し、`cmp` で元ファイルとバイト単位で同一であることを確認（SAME）。
  * TitleScene.js の一時的変更（上記）。目印コメントは書いていない。
  * 検証: `node --input-type=module --check < js/scenes/TitleScene.js` 成功。`node --test` は pass 572 / fail 0。`node tools/check.mjs` は `check: OK（93 ファイル）`。
  * ブラウザでの目視確認（REQ注記の9点）は実装AIは行っていない（未実施）。

## 5. 開発資料の更新予定
* **該当なし**

## 6. 懸念事項・要確認ポイント
* REQ注記の9点のテストプレイの結果（2026-12-06、発注者。「全部OK」との回答）:
  1. (a)・(b) とも12の場面がそろって出る: OK
  2. (a) と (b) で形・色の違いがない: OK
  3. 半透明の所で後ろが透ける: OK
  4. グラデーション（線形・円形）が出る: OK
  5. 線の位置・端・角の描き分けが見える: OK
  6. (b) の端が欠けていない（四角い端の左端、＞の字のとがった先を含む）: OK
  7. 緑の色が出ていない: OK
  8. 機体がタイトル・プレイの両方で今までどおりに出る: OK
  9. コンソールに警告・エラーが出ていない: OK
* 【関連する責務】と実コードの相違は見つからなかった。
