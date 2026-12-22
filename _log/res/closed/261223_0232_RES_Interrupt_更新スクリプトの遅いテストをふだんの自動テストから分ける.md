# RES: 作業レポート Interrupt : 更新スクリプトの遅いテストをふだんの自動テストから分ける
* 参照元REQ: `./_log/req/261223_0218_Interrupt_更新スクリプトの遅いテストをふだんの自動テストから分ける.md`

## 1. 作業目的
`test/updateGame.test.js` が git を何度も起動するため、`node --test` の全件が数秒から80秒以上（PC の状態によっては200秒以上）に延びた。遅いテストをふだんの実行から外し、決まった時だけ別のコマンド1行で全部動かせるようにする。

## 2. 実装内容
* 原因は git の起動の回数。テストは同期の処理（`spawnSync`）なので、並行に動かすためにプロセスを分けた。
* テストは登録する所で `fastTest`（12件）と `slowTest`（44件）に分けた。環境変数 `OZ_SLOW_TESTS` が無い・空なら遅いテストを `skip`、`k/N` なら登録順に N 組へ振り分けた k 組目だけを動かし、ほかの値はエラーにする。
* `tools/testSlow.mjs` が6つの `node --test` を同時に動かす。件数は TAP 出力（`--test-reporter=tap`）の末尾の `# tests`・`# pass`・`# fail` から読む。子の終了コードが 0 でない、件数が読めない、漏れがある、のいずれも失敗にする。

## 3. 対象ファイル
* `./test/updateGame.test.js` : 更新
* `./tools/testSlow.mjs` : 新規
* `./PROJECT_CONSTITUTION.md` : 更新（1章に「遅いテストのコマンド」の項を追記）

## 4. 詳細作業内容
* **作業内容**:
  * `test/updateGame.test.js`: `readGroup`・`addTest`・`fastTest`・`slowTest` を追加し、`test(` の呼び出しを置き換えた。`確かめられないときは止まる` の一覧には、登録の関数を持つ項目を足した（`git を実行できない` だけ `fastTest`）。テストの名前・中身・件数は変えていない。
  * `tools/testSlow.mjs`: 対象のテストファイルの一覧と組の数を定数に置いた。組ごとに1行、失敗した組はその出力を全部、最後の行に合計を出す。
  * `PROJECT_CONSTITUTION.md`: 要件3の文をそのまま追記した。
* **確認結果**（同じ PC、Node.js v24.15.0）:

| 対象 | 結果 | かかった時間 |
| --- | --- | --- |
| 変える前の `node --test`（全件。REQ の 2026-12-23 の計測） | 996 件 | 212 秒 |
| ふだんの `node --test` | 996 件、pass 952、fail 0、skipped 44 | 約 7.9 秒 |
| `node tools/testSlow.mjs`（Git Bash） | 56 件、fail 0、終了コード 0 | 約 23.7 秒 |
| `node tools/testSlow.mjs`（PowerShell） | 56 件、fail 0、終了コード 0 | 約 21.9 秒 |

  * 失敗の伝わり: 遅いテスト1件（`名前の変更は、決まった code のとき10回まで試す`）の期待値をわざと変えると、6組目が失敗 1 件になり、その組の出力が出て、終了コード 1 になった。元に戻して一致を確かめた。
  * `OZ_SLOW_TESTS` が `0/6`・`7/6`・`abc` のときは、エラーで終了コード 1。
  * 変えた `.js`・`.mjs` の構文チェック、`node tools/check.mjs`、`node tools/checkRepo.mjs` は合格。

## 5. 開発資料の更新予定
* **`tools/` の説明**： `PROJECT_ARCHITECTURE.md` 1章のフォルダの図の `tools/` の行の「ほかはこのリポジトリだけで使う（検査と、ゲームの oz/ の更新）」を、「ほかはこのリポジトリだけで使う」に縮める（用途は各ファイルの先頭の責務定義にある。本文は上限 5,000 字に対して 4,906 字なので、増やさない）。

## 6. 懸念事項・要確認ポイント
* 特になし
