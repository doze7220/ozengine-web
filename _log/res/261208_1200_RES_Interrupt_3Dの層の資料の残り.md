# RES: 作業レポート Interrupt : 3Dの層の資料の残り
* 参照元REQ: `./_log/req/261208_1200_Interrupt_3Dの層の資料の残り.md`

## 1. 作業目的
3D の層（`oz/three/`）を足した後に残っていた、`README.md`・`CLAUDE.md` の冒頭と `test/FINGERPRINTS.test.js` のドキュメントコメントの古い記述を、3D の層に合わせて直す。

## 2. 実装内容
REQ の要件1〜3の文面のとおりに置き換え・追記した。エンジン（`oz/`）、ゲームの土台、テストの動きは変えていない。

## 3. 対象ファイル
* `./README.md` : 更新（3行目の1か所）
* `./CLAUDE.md` : 更新（3行目に1文を追記）
* `./test/FINGERPRINTS.test.js` : 更新（`HINT` のドキュメントコメント2行目の括弧内）

## 4. 詳細作業内容
* **作業内容**:
  * 要件1: README.md の分冊の挙げ方に `oz/ENGINE_API_THREE.md` を足し、WebGL 2（同梱の Three.js）の一文を足した。
  * 要件2: CLAUDE.md の2文目の直後に、3D の層と WebGL 2 の1文を足した。
  * 要件3: FINGERPRINTS.test.js のコメントに `oz/ENGINE_API_THREE.md` を足した。
  * 要件4: `node --input-type=module --check < test/FINGERPRINTS.test.js` は構文OK。`node --test` は pass 719 / fail 0。`node tools/check.mjs` は OK（132 ファイル）。`oz/` は変えていないため指紋一覧は作り直していない。

## 5. 開発資料の更新予定
* 該当なし

## 6. 懸念事項・要確認ポイント
* 特になし
