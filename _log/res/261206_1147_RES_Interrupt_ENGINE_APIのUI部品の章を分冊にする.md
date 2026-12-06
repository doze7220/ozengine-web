# RES: 作業レポート Interrupt : ENGINE_APIのUI部品の章を分冊にする
* 参照元REQ: `./_log/req/261206_1147_Interrupt_ENGINE_APIのUI部品の章を分冊にする.md`

## 1. 作業目的
`oz/ENGINE_API.md` の26章（UI 部品）を分冊 `oz/ENGINE_API_UI.md` へ移し、26章を指す所と、エンジンの資料を「これだけ」としている所を、分冊を含む書き方に直す。コードの動きは変えない。

## 2. 実装内容
* 26章を、見出しからファイル末尾までそのまま `oz/ENGINE_API_UI.md` へ移した（先頭に指定の2行を付けた）。`oz/ENGINE_API.md` は1〜25章（最後は `## 25. キャンバスキャッシュ`）だけにした。
* 26章の中の1〜25章への章番号の参照11行を「`oz/ENGINE_API.md` N章」の形にした（要件7の diff の出力は11行の直しだけ）。
* 26章を指す所、エンジンの資料を「これだけ」とする所を直した。1章に分冊の段落を足した。
* `oz/FINGERPRINTS.txt` をコマンドで作り直した（`ENGINE_API_UI.md` の行が増えた）。`oz/VERSION` は変えていない。

## 3. 対象ファイル
* `oz/ENGINE_API_UI.md` : 新規
* `oz/ENGINE_API.md` : 更新（26章を削除、1章・18章・冒頭の直し）
* `oz/FINGERPRINTS.txt` : 更新（作り直し）
* `PROJECT_CONSTITUTION.md` : 更新（3章の2項）
* `README.md` : 更新
* `_doc/newgame/GAME_RULES.md` : 更新
* `_doc/newgame/NEW_GAME_GUIDE.md` : 更新
* `js/scenes/WindowScene.js` : 更新（コメントのみ）
* `test/FINGERPRINTS.test.js` : 更新（コメントのみ）
* `tools/check.mjs` : 更新（コメントのみ）

## 4. 詳細作業内容
* **作業内容**: 行番号は直した後のもの。
  * **要件1（26章の中の章番号の参照、`oz/ENGINE_API_UI.md`）**: 11行（直す前の `oz/ENGINE_API.md` の 1182・1195・1196・1264・1297・1441・1534・1536・1537・1539・1545 行）。作業前に `[0-9]+ ?章` で検索し直し、ほかには無かった。
    * `oz/ENGINE_API_UI.md:166`: `FPS（14章）` → `FPS（`oz/ENGINE_API.md` 14章）`、同じ行の `（22章 `Storage`）` → `（`oz/ENGINE_API.md` 22章 `Storage``（1行に2つ）
    * `:179`: `15章を参照` → `` `oz/ENGINE_API.md` 15章を参照``
    * `:180`: `（7章）` → `（`oz/ENGINE_API.md` 7章）`
    * `:248`: `（7章）` → `（`oz/ENGINE_API.md` 7章）`
    * `:281`: `Storage`（22章） → `Storage`（`oz/ENGINE_API.md` 22章）`
    * `:425`: `15章を参照` → `` `oz/ENGINE_API.md` 15章を参照``
    * `:518`: `（16章）` → `（`oz/ENGINE_API.md` 16章）`、同じ行の `（18章）` → `（`oz/ENGINE_API.md` 18章）`（1行に2つ）
    * `:520`: `（24章）` → `（`oz/ENGINE_API.md` 24章）`
    * `:521`: `24章「反応する条件と指の扱い」` → `` `oz/ENGINE_API.md` 24章「…」``
    * `:523`: `24章「キーとの関係」` → `` `oz/ENGINE_API.md` 24章「キーとの関係」``
    * `:529`: `15章を参照` → `` `oz/ENGINE_API.md` 15章を参照``
    * 直さなかった所: `:482` の `26章の最初の例と同じ`（26章自身を指す）。`:3` の先頭の説明文の `26章`・`1〜25章`（指定の文面）。
  * **要件2（26章を指す所）**:
    * `oz/ENGINE_API.md:19`: `（26章）` → `（`oz/ENGINE_API_UI.md` 26章）`
    * `oz/ENGINE_API.md:388`: `26章を参照。` → `` `oz/ENGINE_API_UI.md` 26章を参照。``
    * `_doc/newgame/NEW_GAME_GUIDE.md:425・427・429・431・438`: `oz/ENGINE_API.md` 26章 → `oz/ENGINE_API_UI.md` 26章（431 は `26章「既定の大きさ」` に名前を添えた）
    * `_doc/newgame/NEW_GAME_GUIDE.md:698`（9-5）: `UI 部品（26章）` → `UI 部品（`oz/ENGINE_API_UI.md` 26章）`
    * `js/scenes/WindowScene.js:38`: `（ENGINE_API 26章「注意」）` → `（oz/ENGINE_API_UI.md 26章「注意」）`
    * フォルダ図: `NEW_GAME_GUIDE.md:110` に `│   ├── ENGINE_API_UI.md` を足した。8-2 の `NEW_GAME_GUIDE.md:640` に `ENGINE_API_UI.md` を足した。
    * 9-5 のコマンド（`NEW_GAME_GUIDE.md:704`）: `grep -nE '^### .*(Engine\.debug|addScroll)' oz/ENGINE_API*.md`。期待する結果の文（`:707`）に「（行の頭にファイル名が付いて出る）」を足した（2行出れば前提を満たす、の判定は変えていない）。
  * **要件3（「これだけ」の所を分冊を含む書き方に）**:
    * `oz/ENGINE_API.md:3`: `このドキュメントだけで` → `このドキュメントと分冊（`oz/ENGINE_API_UI.md`）だけで`
    * `PROJECT_CONSTITUTION.md:24`: `` `oz/ENGINE_API.md` を更新`` → `` `oz/ENGINE_API.md`（UI 部品の公開APIなら分冊の `oz/ENGINE_API_UI.md`）を更新``
    * `PROJECT_CONSTITUTION.md:26`: `` `oz/ENGINE_API.md` だけを参照`` → `` `oz/ENGINE_API.md` と分冊（`oz/ENGINE_API_UI.md`）だけを参照``
    * `_doc/newgame/GAME_RULES.md:13・14・15・16`: 唯一の資料・含む括弧・だけを読む・無い、のそれぞれに分冊を足した。
    * `README.md:3`: `だけを見て開発` に分冊を足した。
    * `_doc/newgame/NEW_GAME_GUIDE.md:145`（旧144）・`151`（旧150、括弧に `ENGINE_API_UI.md`）・`152`（旧151）・`636`（旧635）・`642`（旧641）・`643`（旧642）: 分冊を足した。
    * `NEW_GAME_GUIDE.md:685・688・690`（旧684・687・689、9-4）: 見出しと伝える文に分冊を足し、`git diff -- oz/ENGINE_API.md oz/ENGINE_API_UI.md` にした。
    * `NEW_GAME_GUIDE.md:783・796・807・809`（旧782・795・806・808、10章）: 分冊を足した。795→796 は「`oz/ENGINE_API.md` か分冊（`oz/ENGINE_API_UI.md`）の <章>」。
    * `test/FINGERPRINTS.test.js:20`: `（oz/ENGINE_API.md だけの変更も含む）` → `（oz/ENGINE_API.md と分冊 oz/ENGINE_API_UI.md だけの変更も含む）`
    * `tools/check.mjs:27`: `公開APIと oz/ENGINE_API.md の同時更新` → `公開APIとドキュメントの同時更新（oz/ENGINE_API.md と分冊 oz/ENGINE_API_UI.md）`
    * `oz/ENGINE_API.md:21`: 1章の7つの箇条書きの後に、分冊の段落を足した（26章は分冊にある・章の番号は通し、このファイルは1〜25章・UI 部品を使わなければ分冊を読まなくてよい）。
  * **要件5（漏れの検索）**: 直す前後に `grep -rnE 'ENGINE_API|26 ?章' --exclude-dir=.git --exclude-dir=_log .` を実行。直した後に残った、直さなかった所は次のとおり。
    * 1〜25章の特定の章を指す参照（`NEW_GAME_GUIDE.md` の 2章・3章・6章・1章・20章など、`GAME_RULES.md:6`（1章・2章）・`:19`（23章））: 要件3「直さない所」の1つ目。
    * `NEW_GAME_GUIDE.md:189`（旧188）の `oz/ENGINE_API.md の1行目を読んで`: 同2つ目。
    * `_doc/PROJECT_MILESTONE.md`・`_doc/COWORK_STATUS*.md`・`_doc/BRIDGE_*.md`: 同3つ目。
    * `PROJECT_ARCHITECTURE.md:24・76`: 開発資料。本体は直さない（5章に書いた）。
    * `oz/ENGINE_API_UI.md:482` の 26章自身への参照: 要件1の直さない所。
    * 表に無く、新たに直した所は無い。
  * **要件6**: `test/FINGERPRINTS.test.js` の `HINT` のコマンドで `oz/FINGERPRINTS.txt` を作り直した。`ENGINE_API.md` の行が更新され、`ENGINE_API_UI.md` の行が増えた。`oz/VERSION` は未変更。
  * **要件7（確認）**:
    * 要件7の `diff` の出力は、`>` の行が11行（上の要件1の11行）だけ。
    * `oz/ENGINE_API.md` の最後の章の見出しは `## 25. キャンバスキャッシュ`。`## 26.` の行は無い。
    * 9-5 のコマンドは2行（`oz/ENGINE_API.md:90:### 開発モード（…）`、`oz/ENGINE_API_UI.md:126:### addTabs(spec)・addScroll(spec)`）が出た。
    * 構文チェック（`node --input-type=module --check`）: `tools/check.mjs`・`test/FINGERPRINTS.test.js`・`js/scenes/WindowScene.js` が合格。
    * `node --test`: pass 572 / fail 0。`node tools/check.mjs`: OK（93 ファイル）。
    * `git status`: 変更は上の対象ファイルと新規の `oz/ENGINE_API_UI.md` のみ。`_doc/BRIDGE_FROM_VECTOREDITOR*` は未接触。

## 5. 開発資料の更新予定
* **開発資料1章「層の地図」**: フォルダ図の `oz/` の中に、`ENGINE_API.md` の次の行として `ENGINE_API_UI.md` を足す。
* **開発資料3章「ソースの引き方」**: 「エンジンの使い方は `oz/ENGINE_API.md` にある。利用側（`js/`）の実装で参照してよいエンジンの資料はこれだけである（憲法3章）。」を、分冊（`oz/ENGINE_API_UI.md`。UI 部品の26章）を含む書き方にする。

## 6. 懸念事項・要確認ポイント
* 要件1の直しは各行にある参照すべてで、diff の行数（11行）は REQ の行番号の数と一致した。
* `NEW_GAME_GUIDE.md`・`README.md`・`PROJECT_CONSTITUTION.md` は作業ツリーが CRLF（git の `i/lf w/crlf`）。改行は変えていない（`git ls-files --eol` で確認）。
* `oz/ENGINE_API.md` の `git diff` では、`LF will be replaced by CRLF` の警告が出るが、既存の設定による。
