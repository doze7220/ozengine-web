# RES: 作業計画・作業レポート (Interrupt) : 検査のスクリプトをエンジンに含め、`oz/README.md` を入口にする
* 参照元REQ: `./_log/req/261211_1937_Interrupt_検査のスクリプトをエンジンに含めREADMEを入口にする.md`

## 1. 作業目的
OZ Engine を使うゲームのプロジェクトの AI が、エンジンの使い方と決まりを `oz/` の中だけから辿れるようにする。発注者はゲームの立ち上げのときに「このプロジェクトは OZ Engine を使う。`oz/` の中を見て」と言うだけにする。
そのために次を行う。
* `oz/` を見た AI が最初に読む入口 `oz/README.md` を作り、今は `_doc/newgame/`（OZ Engine のリポジトリにだけある）にある「設定・憲法に貼る文面・照合・更新・版ごとの注意・連絡票」を README へ移す（`GAME_RULES.md`・`settings.example.json` は消し、手順書は土台を写すときの作業だけにする）。
* 決まりの検査のスクリプトの共通の部分（検査の処理・表を当てる処理）と、どのゲームにも当てはまる「エンジンの標準の決まり」を `oz/tools/` に置く。ゲームの検査は `oz/tools/` を呼ぶ小さい `tools/check.mjs`（表だけ）にする。
* ozengine-web の検査を「土台をゲームとして写したときの検査（`tools/check.mjs`。ゲームに写す）」と「ozengine-web だけの検査（`tools/checkRepo.mjs`。写さない）」に分け、今の決まりを1つも落とさない。
* 検査のスクリプトの手入れの残り（COWORK_STATUS 3章の (1)〜(5)）を直し、版を 0.3.1 に上げる。

## 2. アーキテクチャ設計

### 全体の形（ファイルの置き場と import の向き）

```
oz/
├── README.md              # 新規。oz/ の入口（読む順番・読んでよい所・設定・貼る文面・検査の設定・更新・版ごとの注意・連絡票）
└── tools/                 # 新規。決まりの検査の共通の部分（ブラウザでは読まない。Node.js で実行する）
    ├── checkScan.mjs      # tools/ から git mv（中身はほぼそのまま）
    ├── checkSource.mjs    # tools/ から git mv
    ├── checkDeps.mjs      # tools/ から git mv（責務定義を「ルートの HTML の入口の参照先」に直す。allow なし＋拒否の行に対応）
    ├── checkTokens.mjs    # tools/ から git mv（代入の記号の式の部品 assignTo を足す）
    ├── checkDocs.mjs      # tools/ から git mv
    ├── checkRunner.mjs    # 新規。表を引数で受け取り、ファイルを集め・各検査に当て・並べて出力する（今の tools/check.mjs の表以外の処理）
    └── checkGame.mjs      # 新規。エンジンの標準の決まりと、ゲームの検査の入口（ゲームの表に標準の決まりを足して当てる）
tools/
├── check.mjs              # 土台の固有の表だけ（oz/tools/checkGame.mjs を呼ぶ）。新しいゲームにはこれを写す
└── checkRepo.mjs          # 新規。ozengine-web だけの検査の表（oz/tools/checkRunner.mjs を呼ぶ）。ゲームに写さない
```

import の向き（検査の表 `DEPENDENCIES` と開発資料1章を同じ形にする）:
* `oz/tools/**` → `oz/tools/**` と `node:*` だけ。
* `tools/**` → `tools/**`・`oz/tools/**`・`node:*`。
* `test/**` → `oz/src/**`・`oz/three/src/**`・`oz/tools/**`・`tools/**`・`node:*`。
* `oz/index.js`・`oz/src/**`・`oz/three/**`・`js/**`・ルートの HTML は `oz/tools/` を参照しない（`oz/index.js`・`oz/src/**`・`oz/three/**` は今の `DEPENDENCIES` の allow に入っていないので違反になる。`js/**` は標準の決まりの「エンジンの内部の import の拒否」で、ルートの HTML は標準の決まりの「HTML の参照先」で違反になる）。

### 要件1: 入口 `oz/README.md`
見出しは次のとおりに決める（手順書 `NEW_GAME_GUIDE.md` から案内するので、この番号と名前で作る。タスク8はこの節の番号を参照する）。

```
# OZ Engine（oz/ の入口）
## 1. このフォルダについて
## 2. 読む順番
## 3. 読んでよい所・いけない所
## 4. ゲームの `.claude/settings.json`
## 5. 憲法に貼る文面
### 5-1. 貼り方
### 5-2. 貼る文面
## 6. 開発資料・`CLAUDE.md`・`README.md` に書くこと
### 6-1. 開発資料（`PROJECT_ARCHITECTURE.md`）
### 6-2. `CLAUDE.md`・`README.md`
## 7. 決まりの検査（`tools/check.mjs`）
### 7-1. 最小の形
### 7-2. 表の書き方
### 7-3. エンジンの標準の決まり
### 7-4. 憲法1章の検査コマンド
## 8. `oz/` の確かめ方（版と指紋の照合）
## 9. `oz/` の更新のしかた
### 9-1. 手順
### 9-2. 更新が必要かの確かめ方
### 9-3. `oz` の置き換え方
### 9-4. 資料の変わった点に合わせる
### 9-5. 3D の層を使い始める
## 10. 版ごとの置き換えの注意
### 10-1. 0.2.0 に置き換えるとき
### 10-2. 0.3.0 に置き換えるとき
### 10-3. 0.3.1 に置き換えるとき
## 11. エンジンの不足を伝える（連絡票）
```

* 中身の出どころ: 1章＝`GAME_RULES.md` の「前置き」のリポジトリの場所と `oz/VERSION`。4章＝`settings.example.json` の JSON と手順書4章（土台を写すときだけの話（「Step 0 の手順の順4」など）を除き、どのゲームにも当てはまる説明・配置の手順・効くまで・防げない経路と対策・確かめ方の表）。5章＝`GAME_RULES.md` の「この文面の使い方」・手順書 8-1 の憲法の部分（1章の実行環境・検証コマンドの例、3章への貼り方）と、囲みの中身（下の「5-2 の文面の直し方」で直す）。6章＝手順書 8-1 の `CLAUDE.md`・`README.md` と 8-2。7章＝新規（要件2・3で作る表の形）。8章＝手順書5章（5-1〜5-9。コマンドを含む）。9章＝手順書 9-1〜9-4 と、9-7 のうち土台の見本に関わらない部分（前提の確かめ方と、`oz/ENGINE_API_THREE.md` 27章の節への案内だけ。27章の中身は書き写さない）。10章＝手順書 9-1 の末尾の「前の版に応じた注意」の文・9-6・9-8 と新しい 0.3.1。11章＝手順書10章。
* 移すときの注意（README から手順書の章を参照しない）: 移す文の中の手順書の章・節への参照と、消すファイルへの参照は、README の中の節への参照に書き換える。特に、手順書 9-8 の「（9-5 と同じ形。…9-2 と同じく CR を取り除いて比べる）」の「9-5 と同じ形」（9-5 は手順書に残る節）は README の中の節（CR を取り除いて比べる形は README 9-2）への参照に書き換え、9-6 の表の順3の「`GAME_RULES.md` の「この文面の使い方」」は README 5-1 への参照に書き換える。
* README は `oz/` と一緒にゲームへ届く。README から手順書（OZ Engine のリポジトリの `_doc/newgame/NEW_GAME_GUIDE.md`）へは、1章で「土台をまるごと写して新しいゲームを作るときの作業はそちら」と1か所だけ案内する。それ以外で手順書の章を参照しない（手順書の「7-2 の起動の確認」などは、README では「静的サーバで開き、コンソールにエラーが無いことを確かめる」と書く）。
* README に `oz/ENGINE_API.md` と分冊の中身を書き写さない（章・節への案内だけにする）。
* 2章の読む順番: `oz/README.md` → `oz/ENGINE_API.md` → 必要な分冊（UI 部品を使うなら `oz/ENGINE_API_UI.md`、3D の層を使うなら `oz/ENGINE_API_THREE.md`。使わない分冊は読まなくてよい）。
* 3章: 読んでよい＝`oz/README.md`・`oz/ENGINE_API.md`・`oz/ENGINE_API_UI.md`・`oz/ENGINE_API_THREE.md`・`oz/VERSION`・`oz/FINGERPRINTS.txt`・`oz/tools/`（読んでよいが直さない）。読んではいけない＝`oz/src/`・`oz/three/src/`・`oz/three/vendor/`。`oz/` の中はどこも編集・追加・削除しない。
* 4章の設定: 規則は今の4つのまま（`Read(/oz/src/**)`・`Read(/oz/three/src/**)`・`Read(/oz/three/vendor/**)`・`Edit(/oz/**)`）。`oz/tools/` は読めるままにする（`Read(/oz/**)` にしない理由に、README と `oz/tools/` を足す）。確かめ方の表の4に「`oz/README.md` の1行目」を足す。

**5-2 の文面の直し方**（`GAME_RULES.md` の囲みの中身を元にし、次だけを変える。ほかの項は文を変えない）
* 「前置き」: エンジンの資料の入口は `oz/README.md`（読む順番と読んでよい所はそこに書いてある）で、使い方は `oz/ENGINE_API.md` と分冊、と書く（「唯一の資料は ENGINE_API.md と分冊」を README を含む形に直す）。
* 新しい項「エンジンの更新の後」: `oz/` が置き換わったら（`oz/VERSION` が変わったら）、まず `oz/README.md` を読み直す（10章の版ごとの注意を含む）。
* 「エンジンの編集禁止」: 含むものの列挙に `oz/README.md`・`oz/tools/` を足す。
* 「エンジンの内部を読むことの禁止」: 「エンジンについて知るには `oz/README.md`・`oz/ENGINE_API.md` と分冊だけを読む」に直す。読んでよいものに `oz/tools/`（決まりの検査のスクリプト。読んでよいが直さない）を足す。
* 「エンジンの不足への対応」: 書き方の参照先を「`oz/README.md` 11章」に直す。資料の列挙に README を含める。
* 「入口の一本化」: `oz/tools/` を import しないことを足す（`oz/tools/` はゲームの `tools/check.mjs` だけが import する）。
* 「基礎処理の直書き禁止」の次に新しい項「音と保存はエンジンを使う」: `AudioContext`（`webkitAudioContext` を含む）を自分で作らず `Sound` を使う。`localStorage` を使わず `Storage` を使う（標準の決まりと同じにする）。
* 「時間の受け渡し」: 使ってはならない時間の取得を、標準の決まりと同じ `performance.now()`・`Date.now()`・`new Date()`（引数なし）・イベントの `timeStamp`・`currentTime` と書く。
* 新しい項「決まりの検査」: ゲームの決まりの検査は `node tools/check.mjs`（`oz/tools/` を呼ぶ）。ルートの HTML の入口は `tools/`・`oz/tools/` を参照しない。`oz/tools/` の標準の決まり（README 7-3）は表で外せない。
* 文面と標準の決まりの対応は、7-3 に「この決まりは、文面のどの項を検査するか」の表で書く（検査できない決まりは文面だけにある）。

### 要件2: `oz/tools/` の共通の部分と、エンジンの標準の決まり

**`oz/tools/checkRunner.mjs`（新規）** — 責務: 決まりの表を引数で受け取り、作業ツリーのファイルを集めて各検査に当て、結果を並べて出力する。プロジェクト固有の名前（フォルダ名・ファイル名・語）は持たない。
* export: `defineRules(table)`（深く凍結して返すだけ。今の `deepFreeze`。項目名の検査はしない）、`checkFiles(files, rules)`（入口で表の項目名を検査する。下の表の後の箇条）、`collectFiles(root, rules)`、`formatViolation(v)`、`runCheck(root, rules, label)`（合格なら `${label}: OK（N ファイル）` の1行、違反があれば1件1行で出して `process.exitCode = 1`）、`isDirectRun(moduleUrl)`（今の `isDirectRun` を、呼ぶ側の `import.meta.url` を受け取る形にしたもの）。
* 入口で今と同じく BOM を除き、改行を LF に、パスの区切りを `/` にそろえる。結果はパス・行・出た順に並べる（今と同じ）。
* 表の形（タスク3で決める今の形からの変更。各項目の意味は `checkRunner.mjs` の表の型のドキュメントコメントに書き、README 7-2 にも利用者向けに書く）:

| 項目 | 必須 | 意味（変更点） |
| --- | --- | --- |
| `SOURCE_ROOTS` | 必須 | 集めるフォルダ（今と同じ） |
| `SOURCE_EXTENSIONS` | 必須 | ソースの拡張子（今と同じ） |
| `SKIP_PATHS` | 任意 | 集めない・検査しないパス（今と同じ） |
| `HTML_FILES` | 任意 | ルートの HTML の入口（今と同じ） |
| `HTML_FORBIDDEN_REFS` | 任意 | HTML が参照してはいけない先（今と同じ） |
| `IMPORT_MAP` | 任意 | import map（今と同じ。無いと裸の指定は解決できず違反） |
| `DEPENDENCIES` | 任意 | import の向き（今と同じ。上から最初に合った行） |
| `DENIED_IMPORTS` | 任意 | 新規。`{ scope, targets, except, message }[]`。`scope` に合うファイルの import の解決先が `targets` に合い `except` に合わなければ違反（`importの向き`）。`DEPENDENCIES` の行が無いファイルにも当たる。1つの import に違反は1件だけ（拒否に当たったら allow の照合はしない） |
| `FORBIDDEN_TOKENS` | 任意 | 語の行（今と同じ） |
| `NAMES` | 任意 | `{ file, scope, rule, allowLiterals }`。`allowLiterals` は新規で `{ value, scope }[]`（`scope` に合うファイルでは、その値を直書きとみなさない） |
| `HEAD` | 任意 | `{ scope, marker, maxLines }`。`scope` は新規（今は全ソースと HTML に当てている）。HTML も `scope`（例 `*.html`）に合うときだけ見る |
| `DOC_COMMENTS` | 任意 | 新規（今の `DOC_COMMENT_CONSTS` を置き換える）。`{ scope, consts }`。`scope` に合うソースにドキュメントコメントの検査を当て、`consts` に合うものは 0字下げの const・let も見る |
| `SAMPLE_MARKERS` | 任意 | `{ scope, whole, begin, end }`（今の `SAMPLE_MARKERS` と `SAMPLE_MARKER_TEXTS` を1つにする） |
| `REEXPORT_ONLY` | 任意 | 今と同じ |
| `DOC_FILES` | 任意 | `{ pattern, maxChars, maxItemChars, bodyStart }`（今の `DOC_FILE_PATTERN` と `DOC_LIMITS` を1つにする） |
| `TEST_PLACEMENT` | 任意 | 今と同じ |

* 任意の項目が無いときは、その検査をしない（空の一覧と同じ）。表に上の一覧に無い項目名があれば `Error` を投げる（綴りの誤りで検査が黙って外れないように）。必須の項目が無いときも `Error`。
* 表の項目名の検査（知らない項目名・必須の項目）の置き場: `defineRules` ではなく、`checkFiles` の入口と `runCheck` の入口（`collectFiles` の前）で行う。`defineRules` は凍結だけにする（ゲームの表は `checkRunner.mjs` の知らない `GAME_SCOPE` を持ったまま `defineRules` で凍結されるため）。ゲームの検査では、`checkGame.mjs` の `withStandardRules` が `GAME_SCOPE` を取り除いて標準の決まりを足した後の表を `checkFiles`／`runCheck` に渡すので、そこで検査される。

**`oz/tools/checkGame.mjs`（新規）** — 責務: エンジンの標準の決まり（どのゲームにも当てはまる決まり）を持ち、ゲームの表に足して検査する（ゲームの検査の入口）。
* export: `PATTERNS`（標準の決まりの語の式。凍結。`storage`（localStorage の式）・`audioContext`・`frameAndEvents`（`requestAnimationFrame`・`addEventListener`・`getContext`）・`time`（`performance.now`・`Date.now`・`new Date()`・`.timeStamp`）・`soundTime`（`.currentTime` の式）・`windowAdd`（今の3つの式）。`tools/checkRepo.mjs` もこの式を使い回す）、`withStandardRules(table)`、`checkGameFiles(files, table)`、`runGameCheck(root, table)`、`runGameCheckIfDirect(moduleUrl, table)`（呼ぶ側のファイルの1つ上のフォルダをルートとして、直接実行されたときだけ `runGameCheck`）、`defineRules`（`checkRunner.mjs` のものをそのまま export する。ゲームの `tools/check.mjs` が `checkGame.mjs` だけを import すれば済むように。凍結だけなので `GAME_SCOPE` を持つゲームの表もそのまま通る）。
* ゲームの表は `checkRunner.mjs` の表の項目に、必須の `GAME_SCOPE`（標準の決まりを当てるゲーム側の範囲の glob。土台では `['js/**']`）を足したもの。ゲームの表の項目名（知らない項目名・必須の項目）は、`checkGameFiles`・`runGameCheck` が `withStandardRules` の結果を `checkRunner.mjs` の `checkFiles`・`runCheck` に渡したときに検査される（`GAME_SCOPE` の有無と中身は `withStandardRules` が検査する）。
* `withStandardRules(table)` が足すもの（ゲームの表で外せない。外す口は作らない。README 7-3 に書く）:
  * `FORBIDDEN_TOKENS` の先頭に、`scope: GAME_SCOPE`・`allowedIn: []` の次の行（決まりの名前は今と同じにする。今のテストが名前で絞っているため）:
    * `責務の持ち主`: `localStorage`（「localStorage は使わず、エンジンの Storage を使います」）／`AudioContext`・`webkitAudioContext`（「AudioContext は作らず、エンジンの Sound を使います」）
    * `利用側の基礎処理`: `requestAnimationFrame`・`addEventListener`・`getContext`
    * `時間の取得`: `performance.now`・`Date.now`・`new Date()`・`.timeStamp`／`.currentTime`
    * `windowへの追加`: 今の3つの式
  * `DENIED_IMPORTS` の先頭に `{ scope: GAME_SCOPE, targets: ['oz/**'], except: ['oz/index.js', 'oz/three/index.js'], message: … }`（`oz/src/`・`oz/three/src/`・`oz/three/vendor/`（`three`）・`oz/tools/` などを import すると `importの向き` の違反）。
  * `HTML_FORBIDDEN_REFS` の先頭に `tools/**`・`oz/tools/**`。
  * `GAME_SCOPE` を取り除いた表を返す（`checkGameFiles`・`runGameCheck` がそれを `checkRunner.mjs` の `checkFiles`・`runCheck` に渡し、そこで表の項目名が検査される）。
* `withStandardRules` は、`GAME_SCOPE` が無い・空のとき、`SOURCE_ROOTS` に `oz`・`oz/` で始まるもの・`.`・空文字があるとき、`GAME_SCOPE` の glob が `oz/` で始まるときに `Error` を投げる（ゲームの検査は `oz/` の中を集めない。ゲームの AI に `oz/src/` の中身を開かせないため。`oz/` が書き換わっていないことは指紋の照合で確かめる）。
* `oz/tools/` の中には、土台のファイル名（`js/names.js`・`soundSettings.js` など）・ozengine-web の `test/` の置き場・`js/` のフォルダ名を書かない（コメントも。例の文には一般の言葉を使う）。標準の決まりの範囲は `GAME_SCOPE` で受け取る。

**手入れの残り**
* (1) `oz/tools/checkTokens.mjs` に `assignTo(target)` を足す（`target` の RegExp の `source` に、代入の記号の式 `\s*(?:[-+*/%&|^]|\*\*|<<|>>>?|&&|\|\||\?\?)?=(?![=>])` をつないだ `g` 付きの RegExp を返す。代入の記号の式はこのファイルの定数1か所だけに書く）。`Sound` の音量・`window.名前`・`window[…]`・`globalThis.名前` の4つの式は、どれも `assignTo` で作る（`checkGame.mjs`・`tools/check.mjs`・`tools/checkRepo.mjs`）。
* (2) `tools/check.mjs` と `tools/checkRepo.mjs` の先頭の【書き足す手順】に、「検査するフォルダ（`SOURCE_ROOTS`）を足したら、`HEAD`・`DOC_COMMENTS`（定数まで求めるか）・`SAMPLE_MARKERS` の範囲にそのフォルダを入れるかを見直す」「`.js`・`.mjs` 以外の拡張子のソースを置くことにしたら `SOURCE_EXTENSIONS`」を残す。
* (3) `NAMES.allowLiterals`（上の表）。土台の表では `allowLiterals: []`（使わない）。
* (4) `tools/checkRepo.mjs` の「検査しないもの」に、`test/` は責務の持ち主・時間の取得・windowへの追加の対象にしない（持ち主のテストが偽の `localStorage` などを変数名に使うため）を書く。開発資料2章の1文はタスク9。
* (5) `oz/tools/checkDeps.mjs` の先頭の責務定義を「ルートの HTML の入口の参照先の検査」に直す（`checkHtmlRefs` のドキュメントコメントの「index.html のような HTML」も「ルートの HTML の入口」にする）。

### 要件3: 土台の検査と ozengine-web だけの検査の分け方

* `tools/check.mjs`（土台。ゲームに写す）: `oz/tools/checkGame.mjs` の `defineRules`・`checkGameFiles`・`runGameCheckIfDirect` と `oz/tools/checkTokens.mjs` の `assignTo` だけを import し、表 `RULES` と、テスト用の `checkFiles(files)`（`checkGameFiles(files, RULES)` を返す）を export し、末尾で `runGameCheckIfDirect(import.meta.url, RULES)` を呼ぶ。
  * `SOURCE_ROOTS: ['js']`、`GAME_SCOPE: ['js/**']`、`HTML_FILES: ['index.html', 'three.html']`、`HEAD.scope: ['js/**', '*.html']`、`DOC_COMMENTS: { scope: ['js/**'], consts: ['js/**'] }`、`SAMPLE_MARKERS.scope: ['js/**']`、`DOC_FILES`（今の形と値）、`IMPORT_MAP`（今と同じ）、`DEPENDENCIES: [{ from: 'js/**', allow: ['oz/index.js', 'oz/three/index.js', 'js/**', 'assets/**'] }]`、`NAMES: { file: 'js/names.js', scope: ['js/**'], rule: '責務の持ち主', allowLiterals: [] }`、`FORBIDDEN_TOKENS` は下の表の「土台」の行。`tools/` は集めない（ゲームの `tools/check.mjs` は `oz/tools/` を import するので、ゲーム側の範囲に入れない）。
  * 出力は `check: OK（N ファイル）`（今と同じ）。
* `tools/checkRepo.mjs`（ozengine-web だけ。写さない）: `oz/tools/checkRunner.mjs`・`oz/tools/checkGame.mjs` の `PATTERNS`・`oz/tools/checkTokens.mjs` の `assignTo` を import し、表 `REPO_RULES` と `checkFiles(files)` を export し、直接実行のときだけ `runCheck(root, REPO_RULES, 'checkRepo')`。
  * `SOURCE_ROOTS: ['oz', 'js', 'test', 'tools']`（`js/` は自動テストの置き場の検査のためだけに集める。`js/` に当たる行は `TEST_PLACEMENT` だけ）、`SKIP_PATHS: ['oz/three/vendor/**']`、`HTML_FILES: ['index.html', 'three.html']`・`HTML_FORBIDDEN_REFS: ['test/**']`（HTML の責務定義は土台が見るので、`HEAD.scope` に HTML を入れない）、`HEAD.scope: ['oz/**', 'test/**', 'tools/**']`、`DOC_COMMENTS: { scope: ['oz/**', 'test/**', 'tools/**'], consts: ['oz/**', 'tools/**'] }`、`IMPORT_MAP`（今と同じ）、`REEXPORT_ONLY`・`TEST_PLACEMENT`（今と同じ）、`DEPENDENCIES` は今の `oz/` の行と、新しい `oz/tools/**`・`test/**`・`tools/**` の行（要件4の向き）。
* 憲法1章の検査コマンド: `node tools/check.mjs && node tools/checkRepo.mjs`（リポジトリのルートで実行する。どちらも合格なら終了コード 0）。

**今の決まりの置き場（検査を弱めない）**

| 今の決まり（今の範囲） | 土台 `tools/check.mjs`（標準の決まりを含む） | ozengine-web だけ `tools/checkRepo.mjs` |
| --- | --- | --- |
| 責務定義（全ソース・ルートの HTML） | `js/**`・`*.html` | `oz/**`・`test/**`・`tools/**` |
| ドキュメントコメント（全ソース。定数は `oz/`・`js/`・`tools/`） | `js/**`（定数も） | `oz/**`・`test/**`・`tools/**`（定数は `oz/**`・`tools/**`） |
| サンプルの目印（`js/**`） | `js/**` | — |
| 入口の再export（`oz/index.js`・`oz/three/index.js`） | — | 同じ |
| importの向き `js/**` | `DEPENDENCIES` の `js/**` の行＋標準の `DENIED_IMPORTS` | — |
| importの向き `oz/index.js`・`oz/three/index.js`・`oz/three/src/**`・`oz/src/Engine.js`・`Assets.js`・`Ui*.js`・`oz/src/**` | — | 同じ行 |
| importの向き `test/**`（`oz/tools/**` を足す）・`tools/**`（`oz/tools/**` を足す）・新しい `oz/tools/**` | — | 要件4の行 |
| HTML の参照先 `test/**` | — | `HTML_FORBIDDEN_REFS: ['test/**']` |
| HTML の参照先 `tools/**`（新しく `oz/tools/**`） | 標準の決まり | — |
| 責務の持ち主 `localStorage`（`oz/**`・`js/**`、`Storage.js` だけ） | 標準（`GAME_SCOPE`） | `oz/**`、`oz/src/Storage.js` だけ |
| 責務の持ち主 `AudioContext`（`oz/**`・`js/**`、`Sound.js` だけ） | 標準（`GAME_SCOPE`） | `oz/**`、`oz/src/Sound.js` だけ |
| 責務の持ち主 URL の読み取り（`oz/**`・`js/**`、`js/main.js` だけ） | `js/**`、`js/main.js` だけ | `oz/**`、どこにも許さない |
| 責務の持ち主 `Storage` の呼び出し（`oz/**`・`js/**`、`Storage.js`・`oz/index.js`・`soundSettings.js`） | `js/**`、`js/scenes/soundSettings.js` だけ | `oz/**`、`oz/src/Storage.js`・`oz/index.js` だけ |
| 責務の持ち主 `Sound` の音量への代入（`oz/**`・`js/**`、`Sound.js`・`soundSettings.js`） | `js/**`、`js/scenes/soundSettings.js` だけ | `oz/**`、`oz/src/Sound.js` だけ |
| 利用側の基礎処理（`js/**`） | 標準（`GAME_SCOPE`） | — |
| 時間の取得 `performance.now` など（`oz/**`・`js/**`、`GameLoop.js`・`Time.js`） | 標準（`GAME_SCOPE`） | `oz/**`、`oz/src/GameLoop.js`・`oz/src/Time.js` だけ |
| 時間の取得 `currentTime`（`oz/**`・`js/**`、`Sound.js`） | 標準（`GAME_SCOPE`） | `oz/**`、`oz/src/Sound.js` だけ |
| 時間の取得 `requestAnimationFrame`（`oz/**`、`GameLoop.js`・`Time.js`） | — | 同じ |
| windowへの追加（`oz/**`・`js/**`） | 標準（`GAME_SCOPE`） | `oz/**` |
| エンジンのDOM操作（`oz/**`） | — | 同じ |
| テストのグローバル（`test/**`） | — | 同じ |
| 名前の値の直書き（`js/**`、`js/names.js`） | 同じ（`allowLiterals: []`） | — |
| 自動テストの置き場（集めた全ソース） | — | `oz/`・`js/`・`test/`・`tools/` を集めて同じ |
| 開発資料の大きさ・項目の長さ（ルートの `PROJECT_ARCHITECTURE*.md`） | 同じ | — |
| 同梱の Three.js を集めない（`oz/three/vendor/**`） | `oz/` を集めない | 同じ |

* 強くなるもの: `js/` から `oz/` の入口以外への import が、`DEPENDENCIES` の行が無くても標準の決まりで違反になる。`oz/tools/` の向き・HTML から `oz/tools/` への参照。
* `oz/**` の語の行は `oz/tools/` にも当たる（今の検査で、移した後の中身で違反が出ないことを確かめてある）。

**「検査しないもの」のコメントの置き場**: 今の `tools/check.mjs` の【検査しないもの】を3つに分ける。標準の決まりに関わるもの（AudioContext の `resume()`、`new Date(0)`・括弧の無い `new Date`、window の別名・`window[a[0]]`・`Object.defineProperty(globalThis, …)`、コメント・リテラルの中の語、動的 import の扱い）は `oz/tools/checkGame.mjs`、土台に関わるもの（URL の読み取りの `?.`・別名、`Sound` の別名・`Object.assign(Sound, …)`、名前の値の直書きの対象外、目印を消しても起動できること）は `tools/check.mjs`、ozengine-web だけのもの（憲法3章のうち判定できないもの、`oz/three/vendor/`、Sound が currentTime を予定時刻だけに使うか、`test/` を持ち主・時間・window の対象にしない理由、テストのグローバルの `Object.defineProperty(globalThis, '…')`、各ファイルの責務定義に書いた個別の import の制限、package.json を作らないこと）は `tools/checkRepo.mjs`。

### 要件4: 自動テスト
* 今の `test/check.test.js` の65のテストは、すべて同じファイルに残す。今の `test/check.test.js` は `checkFiles` を `../tools/check.mjs` から import している。その import をやめ、同じ名前の補助関数 `checkFiles(files)`（`tools/check.mjs` の `checkFiles` と `tools/checkRepo.mjs` の `checkFiles` を両方呼び、結果をつないでパス・行・出た順に並べ直す。JSDoc つき）をファイルの中に新しく書く（2つの表を合わせたものが今の1つの表と同じ決まりになることを、今のテストの入力と期待値のまま確かめる）。`formatViolation` は `oz/tools/checkRunner.mjs` から import する。期待値は変えない（変えないと通らないものが出たら、分け方の誤りとして直す）。
* 新しく足すテスト（名前は開発資料3章の規則）:
  * `test/checkRunner.test.js`: 表をテストの中で渡して、表の検査（知らない項目名・必須の項目が無いと `checkFiles` が `Error` を投げ、`defineRules` は投げないこと）、任意の項目が無ければその検査をしないこと、`HEAD.scope`・`DOC_COMMENTS`・`SAMPLE_MARKERS`・`DOC_FILES` の範囲、`DENIED_IMPORTS`（拒否と例外、行の無いファイルにも当たる、1つの import に1件）、`NAMES.allowLiterals`（範囲の中だけ外れ、範囲の外とほかの値は違反のまま）、`runCheck` の出力の形は対象にしない（`formatViolation` は今のテストで見ている）。
  * `test/checkTokens.test.js`: `assignTo` が、代入の記号（`=`・`+=`・`**=`・`>>>=`・`&&=`・`||=`・`??=` など）を拾い、`==`・`===`・`=>`・`>=`・`<=`・`!=` を拾わないこと、`g` 付きであること。
  * `test/checkGame.test.js`: `GAME_SCOPE` を `['src/**']` のように土台と違う範囲で渡したときに標準の決まり（語の5種・エンジンの内部の import の拒否（`oz/src/`・`oz/three/src/`・`three`・`oz/tools/`）・HTML の `tools/`・`oz/tools/`）が当たり、範囲の外には当たらないこと。ゲームの表の `FORBIDDEN_TOKENS` が空でも当たること（外せない）。`GAME_SCOPE` が無い・`SOURCE_ROOTS` に `oz` があると `Error`。
  * `test/checkRepo.test.js`: `REPO_RULES` が `js/` に `TEST_PLACEMENT` 以外を当てないこと、`oz/tools/` の import の向き（`oz/tools/` と `node:` だけ）、`tools/`・`test/` から `oz/tools/` を import してよいこと。
  * `test/check.split.test.js`: `tools/check.mjs` の `checkFiles` だけで、`js/` の違反（標準の決まり・URL・Storage・音量・名前・目印・`oz/src/` の import）が出て、`oz/` のファイルには何も当てないこと。
* `test/` の import の向きに `oz/tools/**` を足す（タスク1）。

### 要件5・7: 資料
* `_doc/newgame/GAME_RULES.md`・`settings.example.json` は `git rm` で消す（中身は README 4章・5章）。
* `NEW_GAME_GUIDE.md` は章の番号を変えない（ほかの節からの参照を保つため）。移した章・節は見出しを残し、本文を「README の何章へ移した」の案内1〜2行にする。
  * 残す: 1章（目的・読む人・用語。付属ファイルの表は手順書だけにし、README を案内）、2章（流れの表。Step 0 の順に「Claude Code に `oz/README.md` を読ませる」を入れ、設定・照合・憲法は README の節を案内）、3章（3-3 の表に `tools/check.mjs`（ファイル。`tools/` の中のこのファイルだけ）を足し、`tools/checkRepo.mjs` は写さないと書く。3-4 の形に `oz/README.md`・`oz/tools/`・`tools/check.mjs` を足す）、6章、7章（7-2 の起動の確認に `node tools/check.mjs` が `check: OK` になることを足す）、8-3（初回コミットに `tools/check.mjs` を含める）、9-5、9-7 のうち土台の見本の部分（`three.html` は写さない・残さない、自分のページは README 9-5 と27章から作る）。
  * 6章に新しい節「6-5. 検査の表の見直し」: 見本を消すと `js/scenes/soundSettings.js` が消え、`tools/check.mjs` の表の `Storage` の呼び出しと `Sound` の音量の行の持ち主（`allowedIn`）が無いファイルを指す。そのままでも合格する（どこでも呼べない＝違反として出る側）。ゲームで保存・音量の持ち主を決めたら、表のその行の `allowedIn` と開発資料2章を直す REQ を作る。
  * README へ移す: 4章・5章・8-1・8-2・9-1〜9-4・9-6・9-7 の見本以外・9-8・10章。
* `oz/ENGINE_API.md` 3行目を「エンジンの資料の入口は `oz/README.md`。このドキュメントと分冊は公開 API の使い方を書き、README とこの3つでエンジンを使うゲームを実装できる」形に直す（1章の中身は変えない）。
* 憲法: 1章の検査コマンド（タスク5）。3章「ゲーム固有知識の混入禁止」に `oz/tools/` も同じ（土台のファイル名・`test/` の置き場を書かない）を足す。「入口の一本化」に「`oz/tools/` はブラウザでは読まない決まりの検査のスクリプトで、公開APIの入口ではない（`oz/index.js`・`oz/src/`・`oz/three/` から import しない）」を足す。「公開APIとドキュメントの同時更新」は変えない。「利用側の実装で `oz/src/` を読むことの禁止」の参照してよい資料に `oz/README.md` を足す。
* ルートの `README.md`: 「`oz/ENGINE_API.md` と分冊だけを見て」を「`oz/README.md`（エンジンの資料の入口）から読み、`oz/ENGINE_API.md` と分冊を見て」に直す。
* `CLAUDE.md`: エンジンの資料の入口の記述が無い（`PROJECT_CONSTITUTION.md` への案内だけ）ので変えない。
* `oz/VERSION` を `0.3.1` にし、`oz/` を変えたタスクの最後に毎回 `oz/FINGERPRINTS.txt` を作り直す（`test/FINGERPRINTS.test.js` の `HINT` のコマンド。手で編集しない）。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./oz/tools/` - 決まりの検査の共通の部分とエンジンの標準の決まり（新規。ブラウザでは読まない）
    *   `./oz/README.md` - `oz/` の入口の資料（新規）
    *   `./tools/` - 土台の検査（`check.mjs`。ゲームに写す）と ozengine-web だけの検査（`checkRepo.mjs`。新規）
    *   `./test/` - 検査の自動テスト（`check.test.js` の更新と、`checkRunner`・`checkTokens`・`checkGame`・`checkRepo`・`check.split` のテストの新規）
    *   `./_doc/newgame/` - 手順書（土台を写すときの作業だけにする）
*   **関連する論理クラス**: `checkRunner`（表を当てる共通の処理）、`checkGame`（標準の決まり・ゲームの検査の入口）、`checkScan`・`checkSource`・`checkDeps`・`checkTokens`・`checkDocs`（各検査の処理。移動）、表 `RULES`（土台）・`REPO_RULES`（ozengine-web だけ）

### 参照する責務
*   開発資料1章: `oz/` はエンジン本体（ゲームへ丸ごとコピーされる単位）。`tools/` は決まりの検査のスクリプト（入口は `tools/check.mjs`）。`test/` は自動テスト（`oz/` の外に置く）。依存は「利用側の `js/` → `oz/index.js` と `oz/three/index.js`」。`test/` → `oz/src/`・`oz/three/src/`（相対パスで直接 import し、入口は import しない）と `tools/`。`oz/`・`js/`・`assets/`・ルートの HTML は `test/`・`tools/` を参照しない。`tools/` は `tools/` の中だけを import し、`oz/`・`js/` は import しない（文字として読むだけ）。
*   開発資料2章（責務の持ち主）: `localStorage` → `oz/src/Storage.js` だけ。`AudioContext` の作成と再開 → `oz/src/Sound.js` だけ。名前の値 → `js/names.js` だけ。開発モードの判定（URL の `?debug`） → `js/main.js` だけ。保存（`Storage` の呼び出し）と音量・ミュートの `Sound` への書き込み → `js/scenes/soundSettings.js` だけ。
*   開発資料3章: 決まりの検査の表 `RULES` と、層の地図・責務の持ち主・憲法3章を変えたときに直す所（先頭のコメント）は `tools/check.mjs` にある。`test/` と `tools/` は `package.json` を作らず Node.js の標準モジュールだけを使う。テストの名前は `test/<対象モジュール名>[.<観点>].test.js`、`test/` にテスト以外の `.js` を置かない。
*   今の先頭の責務定義: `tools/check.mjs`＝決まりの検査の入口。表 RULES を1か所に持ち、ファイルを集めて各検査に当て、結果をまとめて出力する（検査の処理は `tools/check*.mjs`、ここにはプロジェクト固有の決まり）。`checkScan.mjs`＝共通の下ごしらえ（JS の切り分け・行番号・glob）と検査の型。`checkSource.mjs`＝書き方と置き場の検査（範囲と値は引数で受け取る）。`checkDeps.mjs`＝import の向きの検査と HTML の参照先の検査（表は持たない）。`checkTokens.mjs`＝語の検査と名前の値の直書き（語の一覧・範囲は持たない）。`checkDocs.mjs`＝開発資料の大きさの検査（上限は引数）。`test/check.test.js`＝`tools/check.mjs` の自動テスト（文字列の入力だけで確かめる。ファイルは書かない）。`test/FINGERPRINTS.test.js`＝指紋一覧が `oz/` と一致することのテスト（作り直しのコマンドは `HINT` のドキュメントコメント）。
*   土台の `js/` の責務定義（表に名前が出るもの）: `js/names.js`＝複数の場所で使う名前の値だけを持つ置き場（ほかで直書きしない）。`js/main.js`＝利用側のエントリポイント（このファイルの外で URL を読まない）。`js/scenes/soundSettings.js`＝土台の音の設定の保存と Sound への反映（外で Storage を呼ばず、Sound の音量に代入しない。ファイル全体が見本）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章の層の地図: `oz/` の下に `README.md`（`# oz/ の入口の資料`）と `tools/`（`# 決まりの検査の共通の部分とエンジンの標準の決まり（Node.js で実行し、ブラウザでは読まない）`）を足す。`tools/` の注記を `# check.mjs は土台の検査（ゲームに写す）、checkRepo.mjs はこのリポジトリだけの検査` にする。`tools/` の2つの検査と `oz/tools/` の役割は、この1章にだけ書く（3章では繰り返さない。開発資料の冒頭の「同じ事実は1か所にだけ書く」）。`_doc/newgame/` の注記（今は「ゲームのプロジェクトを作るとき・更新するときに使う資料」）を、手順書が土台を写すときの作業だけになる今の形（例「土台を写して新しいゲームを作るときの手順書」）に直す（ゲームの更新の手順は README へ移るため）。
*   1章の依存の向き: `test/` の行に `oz/tools/` を足す。`tools/` の行を「`tools/` → `tools/`・`oz/tools/`・`node:*`。`oz/src/`・`js/` は import しない（文字として読むだけ）」にする。新しい行「`oz/tools/` → `oz/tools/` と `node:*` だけ。`oz/index.js`・`oz/src/`・`oz/three/`・`js/`・ルートの HTML は `oz/tools/` を参照しない」。
*   2章: 「`test/` はこの章の対象外（理由は `tools/checkRepo.mjs` の先頭のコメント）」の1文を足す。
*   3章: 「エンジンの使い方」の行を「`oz/README.md`（入口）→ `oz/ENGINE_API.md` と分冊」に、利用側が参照してよいエンジンの資料を「README とこの3つ」にする。「決まりの検査」の行を「表は `tools/check.mjs` と `tools/checkRepo.mjs`（役割は1章）。直す所は各表のファイルの先頭のコメント」程度にとどめる（2つの表と `oz/tools/` の役割は書かない）。「ソースの引き方」の例のコマンドの `git ls-files` に `'oz/tools/*.mjs'` を足す。
*   本文は今 4,254 字（1章から、改行を除く）。5,000 字を超えないこと（超えそうなら言い回しを短くする）。

## 3. タスクリスト
*   [x] タスク1: 検査の処理の5ファイルを `oz/tools/` へ git mv し、import の向きを直す
    *   **監査** : あり（ファイルをまたぐ移動・import の向きの変更）
    *   **対象ファイル** :
        *   `./tools/checkScan.mjs` → `./oz/tools/checkScan.mjs` : 移動（git mv）
        *   `./tools/checkSource.mjs` → `./oz/tools/checkSource.mjs` : 移動（git mv）
        *   `./tools/checkDeps.mjs` → `./oz/tools/checkDeps.mjs` : 移動（git mv）、更新（責務定義）
        *   `./tools/checkTokens.mjs` → `./oz/tools/checkTokens.mjs` : 移動（git mv）
        *   `./tools/checkDocs.mjs` → `./oz/tools/checkDocs.mjs` : 移動（git mv）
        *   `./tools/check.mjs` : 更新（import のパス・表の行）
        *   `./test/check.test.js` : 更新（向きのテストの追加）
        *   `./oz/FINGERPRINTS.txt` : 作り直し
    *   **作業内容** :
        *   5ファイルを `git mv` で `oz/tools/` へ移す（5ファイルの中の import は `./checkScan.mjs` で同じフォルダなので変えない）。
        *   `tools/check.mjs` の import を `../oz/tools/check*.mjs` に直す。表 `RULES` の `DEPENDENCIES` に `{ from: 'oz/tools/**', allow: ['oz/tools/**', 'node:*'] }` を `oz/index.js` の行より前に足し、`test/**` の allow に `oz/tools/**`、`tools/**` の allow に `oz/tools/**` を足す。`HTML_FORBIDDEN_REFS` に `oz/tools/**` を足す。先頭のコメントの「tools/check*.mjs」を `oz/tools/check*.mjs` に直す。
        *   (5) `oz/tools/checkDeps.mjs` の責務定義を「ルートの HTML の入口の参照先の検査」に直し、`checkHtmlRefs` のドキュメントコメントの「index.html のような HTML」を「ルートの HTML の入口」にする。移した5ファイルのコメントに、土台のファイル名・`js/`・ozengine-web の `test/` の置き場などのプロジェクト固有の名前が無いことを `grep` で確かめ、あれば一般の言葉に直す（拾う候補: `checkScan.mjs` の例の `js/**`、`checkDeps.mjs` の `index.html` と例の `test/a.js`）。
        *   `test/check.test.js` に、`oz/tools/` の向き（`oz/tools/x.mjs` から `./checkScan.mjs`・`node:fs` は合格、`../index.js`・`../src/Time.js`・`../../js/names.js`・`../../tools/check.mjs` は違反）、`tools/x.mjs`・`test/a.test.js` から `../oz/tools/checkScan.mjs` は合格、`js/a.js` から `../oz/tools/checkScan.mjs` は違反、`oz/src/A.js`・`oz/index.js` から `oz/tools/` は違反、`index.html` の `./oz/tools/x.mjs` の参照は違反、のテストを足す（JSDoc の補助関数は今のものを使う）。
        *   `oz/FINGERPRINTS.txt` を作り直す。変更・追加した `.mjs`・`.js` の構文チェック、`node --test`（fail 0）、`node tools/check.mjs`（OK）を確かめる。JSDoc の漏れが無いことを確かめ、4章に記録する。開発資料に影響があれば2章の更新予定へ追記する。

*   [x] タスク2: 表以外の処理を `oz/tools/checkRunner.mjs` へ移し、表を引数で受け取る形にする
    *   **監査** : あり（ファイルをまたぐ移動・検査の処理）
    *   **対象ファイル** :
        *   `./oz/tools/checkRunner.mjs` : 新規
        *   `./tools/check.mjs` : 更新（表と薄い入口だけにする）
        *   `./test/check.test.js` : 更新（import 先）
        *   `./oz/FINGERPRINTS.txt` : 作り直し
    *   **作業内容** :
        *   `tools/check.mjs` の `deepFreeze`・`matchesAny`・`isSource`・`checkFiles`・`formatViolation`・`walk`・`collectFiles`・`main`・`isDirectRun` を `oz/tools/checkRunner.mjs` へ移し、表を引数 `rules` で受け取る形にする（`defineRules(table)`・`checkFiles(files, rules)`・`collectFiles(root, rules)`・`formatViolation(v)`・`runCheck(root, rules, label)`・`isDirectRun(moduleUrl)`）。表の形はこのタスクでは今のまま（項目名も同じ）。処理の順・並べ方・出力の文は変えない。
        *   `tools/check.mjs` は表 `RULES`（`defineRules` で凍結）と `checkFiles(files)`（`checkRunner` の `checkFiles(files, RULES)` を返す）を export し、直接実行のときだけ `runCheck(root, RULES, 'check')` を呼ぶ形にする。先頭の責務定義を「土台の決まりの表を持ち、oz/tools/ の検査に渡す入口」に直す。
        *   `checkRunner.mjs` の先頭に責務定義（3行以内）と、表の各項目の意味を、表の型（`@typedef`）のドキュメントコメントに書く。プロジェクト固有の名前を書かない。
        *   `test/check.test.js` の `formatViolation` の import を `../oz/tools/checkRunner.mjs` に直す（`checkFiles` は `../tools/check.mjs` のまま）。
        *   `oz/FINGERPRINTS.txt` を作り直し、構文チェック・`node --test`・`node tools/check.mjs` を確かめる。JSDoc の漏れを確かめ、4章に記録する。開発資料に影響があれば2章へ追記する。

*   [x] タスク3: 表の形を直し、手入れの残り (1)・(3) を入れる
    *   **監査** : あり（検査の処理と表の形の変更）
    *   **対象ファイル** :
        *   `./oz/tools/checkRunner.mjs` : 更新（表の形・表の検査・`DENIED_IMPORTS`・`allowLiterals`）
        *   `./oz/tools/checkDeps.mjs` : 更新（`checkImports` の allow なし・拒否の行）
        *   `./oz/tools/checkTokens.mjs` : 更新（`assignTo`）
        *   `./tools/check.mjs` : 更新（表を新しい形に書き直す）
        *   `./test/checkRunner.test.js` : 新規
        *   `./test/checkTokens.test.js` : 新規
        *   `./oz/FINGERPRINTS.txt` : 作り直し
    *   **作業内容** :
        *   2章「要件2」の表の形にする: `HEAD.scope`、`DOC_COMMENTS`（`DOC_COMMENT_CONSTS` を置き換え）、`SAMPLE_MARKERS`（`SAMPLE_MARKER_TEXTS` を1つに）、`DOC_FILES`（`DOC_FILE_PATTERN`・`DOC_LIMITS` を1つに）、`DENIED_IMPORTS`（新規）、`NAMES.allowLiterals`（新規）。必須は `SOURCE_ROOTS`・`SOURCE_EXTENSIONS`、ほかは任意で、無ければその検査をしない。知らない項目名・必須の項目が無いときは `Error` を投げる。この表の項目名の検査は `checkFiles` の入口と `runCheck` の入口（`collectFiles` の前）で行い、`defineRules` は凍結だけにする（タスク4の `checkGame.mjs` の `withStandardRules` が `GAME_SCOPE` を取り除いて標準の決まりを足した後の表が、`checkFiles`／`runCheck` の呼び出しのときに検査されるようにするため。2章「要件2」）。
        *   `checkDeps.mjs` の `checkImports(file, scan, allow, importMap, denied = [])` にする: `denied` は `{ targets, except, message }[]`。解決できない指定はいつも違反。解決先が拒否に当たれば拒否の違反1件だけ（中身は行の `message` と解決先）、当たらなければ `allow` が `null` のときは合格、配列なら今と同じ照合。`checkRunner.mjs` は、`DEPENDENCIES` の行か `DENIED_IMPORTS` の行（`scope` が合うもの）があるファイルに `checkImports` を呼ぶ。
        *   `allowLiterals`: 名前の値の検査で、`scope` に合うファイルでは、その `value` を名前の値の集まりから除いて `checkNameLiterals` に渡す。
        *   (1) `checkTokens.mjs` に `assignTo(target)` と、代入の記号の式の定数（1か所）を足す。`tools/check.mjs` の `Sound` の音量・`window.名前`・`window[…]`・`globalThis.名前` の4つの式を `assignTo` で作る（できる正規表現は今と同じ中身にする）。
        *   `tools/check.mjs` の表を新しい形で書き直す（値・範囲は今と同じ。`HEAD.scope` は `['oz/**', 'js/**', 'test/**', 'tools/**', '*.html']`、`DOC_COMMENTS` は `{ scope: ['oz/**', 'js/**', 'test/**', 'tools/**'], consts: ['oz/**', 'js/**', 'tools/**'] }`。`NAMES.allowLiterals: []`）。先頭の【書き足す手順】を新しい項目名に直す（(2) の2つの文を残す）。
        *   `test/checkRunner.test.js`・`test/checkTokens.test.js` を足す（2章「要件4」。表はテストの中で `defineRules` で作り、`js/`・`oz/` 以外のフォルダ名（例 `src/`・`lib/`）も使って、範囲が表から来ることを確かめる）。`test/check.test.js` の今のテストはこのタスクでは期待値を変えずに通ること。
        *   `oz/FINGERPRINTS.txt` を作り直し、構文チェック・`node --test`・`node tools/check.mjs` を確かめる。JSDoc の漏れを確かめ、4章に記録する。開発資料に影響があれば2章へ追記する。

*   [x] タスク4: エンジンの標準の決まり（`oz/tools/checkGame.mjs`）を作る
    *   **監査** : あり（標準の決まり・表の項目名の検査の置き場・`oz/tools/` に固有の名前を書かないこと）
    *   **対象ファイル** :
        *   `./oz/tools/checkGame.mjs` : 新規
        *   `./test/checkGame.test.js` : 新規
        *   `./oz/FINGERPRINTS.txt` : 作り直し
    *   **作業内容** :
        *   2章「要件2」の `checkGame.mjs` を作る（`PATTERNS`・`withStandardRules`・`checkGameFiles`・`runGameCheck`・`runGameCheckIfDirect`・`defineRules` の export。`windowAdd` の式は `assignTo` で作る）。`checkGameFiles`・`runGameCheck` は `withStandardRules` の結果を `checkRunner.mjs` の `checkFiles`・`runCheck` に渡す（表の項目名はそこで検査される。2章「要件2」）。先頭の責務定義の後に、標準の決まりの一覧と、外せないこと、「検査しないもの」（2章の置き場の分け方のうち標準の決まりに関わるもの）を書く。プロジェクト固有の名前を書かない（2章「要件2」の最後の箇条）。
        *   `test/checkGame.test.js` を足す（2章「要件4」。表はテストの中で `defineRules` で作り、`GAME_SCOPE` は `['src/**']` のように土台と違う範囲で渡す）。
        *   `tools/check.mjs`・`test/check.test.js` はこのタスクでは変えない（表の分割はタスク5）。このタスクだけで、構文チェック・`node --test`（fail 0）・今の検査コマンド `node tools/check.mjs`（OK。新しい `oz/tools/checkGame.mjs` も今の表の `oz/**` の行に当たる）に合格する状態で終える。
        *   `oz/FINGERPRINTS.txt` を作り直す。JSDoc の漏れを確かめ、4章に記録する。開発資料に影響があれば2章へ追記する。

*   [x] タスク5: 土台の検査（`tools/check.mjs`）と ozengine-web だけの検査（`tools/checkRepo.mjs`）に分ける
    *   **監査** : あり（表の分け方・検査を弱めないこと・import の向き）
    *   **対象ファイル** :
        *   `./tools/check.mjs` : 更新（土台の表だけにする）
        *   `./tools/checkRepo.mjs` : 新規
        *   `./test/check.test.js` : 更新（補助 `checkFiles` を2つの検査を合わせたものにする。責務定義）
        *   `./test/checkRepo.test.js` : 新規
        *   `./test/check.split.test.js` : 新規
        *   `./PROJECT_CONSTITUTION.md` : 更新（1章の検査コマンドだけ）
        *   `./oz/FINGERPRINTS.txt` : 作り直し（`oz/` を変えていなければ中身は変わらない）
    *   **作業内容** :
        *   2章「要件3」のとおり、`tools/check.mjs` を土台の表だけにし（`checkGame.mjs` を呼ぶ）、`tools/checkRepo.mjs` を作る。2章の「今の決まりの置き場」の表の行を1つずつ置く。どちらのファイルにも、先頭の【書き足す手順】（(2) の2つの文を含む）と【検査しないもの】（2章の分け方。`tools/checkRepo.mjs` には (4) の理由）を書く。`tools/check.mjs` の【書き足す手順】には「標準の決まりと同じ語の行を表に書かない（二重に出る）」を書く。
        *   今の `test/check.test.js` は `checkFiles` を `../tools/check.mjs` から import している。その import をやめ、同じ名前の補助関数 `checkFiles(files)`（`tools/check.mjs` と `tools/checkRepo.mjs` の `checkFiles` の結果をつないで並べ直す。JSDoc つき）をファイルの中に新しく書く。65のテストの入力と期待値は変えない。先頭の責務定義を「2つの検査を合わせて、今までの決まりがどれも当たることの自動テスト」に直す。
        *   `test/checkRepo.test.js`・`test/check.split.test.js` を足す（2章「要件4」）。
        *   `PROJECT_CONSTITUTION.md` 1章の検査コマンドを `node tools/check.mjs && node tools/checkRepo.mjs`（リポジトリのルートで実行する。どちらも合格なら終了コード 0）にする。ほかの章は変えない。
        *   `oz/FINGERPRINTS.txt` を作り直し、構文チェック・`node --test`・新しい検査コマンドを確かめる。
        *   写しての確かめ（REQ のテストプレイ2）: リポジトリの外に一時フォルダを作り（`mktemp -d`）、`index.html`・`oz/`・`js/`・`assets/`・`tools/check.mjs` だけを写して `node tools/check.mjs` が `check: OK` になることを確かめる。続けて、写した `js/main.js` に `oz/src/` を直接 import する行を1行足し、その行が `importの向き` の違反として出ること（終了コード 1）を確かめる。足した行を消してから、手順書 6-2 の手順2・3・5のコマンドを一時フォルダで実行して見本を消し、もう一度 `node tools/check.mjs` が合格することを確かめる（タスク8の 6-5 の根拠）。終わったら一時フォルダを消す。結果を4章に書く。
        *   JSDoc の漏れを確かめ、4章に記録する。開発資料に影響があれば2章へ追記する。

*   [x] タスク6: 入口 `oz/README.md` を作る
    *   **監査** : あり（7章の検査の設定が、タスク2〜5の表の形・標準の決まりと食い違わないかを見る）
    *   **対象ファイル** :
        *   `./oz/README.md` : 新規
        *   `./oz/FINGERPRINTS.txt` : 作り直し
    *   **作業内容** :
        *   2章「要件1」の見出しのとおりに作る。中身の出どころは2章「要件1」の箇条（`_doc/newgame/GAME_RULES.md`・`settings.example.json`・`NEW_GAME_GUIDE.md` の該当の章を読んで移す。手順書の側はこのタスクでは変えない）。
        *   5-2 は「5-2 の文面の直し方」のとおりに直した囲み（```` ````markdown ```` の4つのバッククォート）にする。5-1 に貼り方（囲みの中だけを3章の末尾に貼る、既存の規則と重なるときは既存の側を直す、3D の層を使わないゲームでも全部貼ってよい、一般的な規則は入れていない、文面が変わったら差し替える）と、憲法1章に書くこと（実行環境・検証コマンドの例・検査コマンドは 7-4）を書く。
        *   6-1 に開発資料に書くこと（手順書 8-2 の要点。1章のフォルダ構造に `oz/README.md`・`oz/tools/`・`tools/check.mjs` を足し、import の向きに「`tools/check.mjs` → `oz/tools/` だけ（と `node:*`）。ゲーム側（`js/` など）は `oz/tools/` を import しない」を足す。3章の参照してよい資料に `oz/README.md` を足す）。6-2 に `CLAUDE.md`・`README.md` に書くこと（`oz/` は外から届いたエンジンで編集しない、エンジンの資料の入口は `oz/README.md`）。
        *   7-1 に最小の `tools/check.mjs` のコード例（責務定義・`import { defineRules, checkGameFiles, runGameCheckIfDirect } from '../oz/tools/checkGame.mjs'`・`SOURCE_ROOTS`・`SOURCE_EXTENSIONS`・`GAME_SCOPE`・`HTML_FILES`・`IMPORT_MAP`・`HEAD`・`DOC_COMMENTS` 程度の表・`runGameCheckIfDirect(import.meta.url, RULES)`）を載せ、そのコード例を一時フォルダで実際に動かして合格することを確かめる。土台を写したゲームは土台の `tools/check.mjs` をそのまま使えることも書く。ルートは「このファイルのフォルダの1つ上」であること、Node.js（標準モジュールだけ。npm は要らない）で動くことを書く。
        *   7-2 に表の項目の一覧（2章「要件2」の表と `GAME_SCOPE`。ゲームのフォルダの範囲・層の import の向き・責務の持ち主・名前の値の置き場（`allowLiterals` の使い方を含む）・書き方の検査の範囲・開発資料の大きさ）を、`checkRunner.mjs` のドキュメントコメントと同じ意味で書く。
        *   7-3 に標準の決まりの一覧（外せないこと、`GAME_SCOPE` に当たること、ゲームの検査は `oz/` を集めないこと）と、5-2 の文面のどの項を検査するかの対応の表を書く。細かい対象外は `oz/tools/checkGame.mjs` の先頭のコメントを読む、と案内する。
        *   7-4 に憲法1章の検査コマンド `node tools/check.mjs`（ゲームのルートで実行）を書く。
        *   8章〜11章を2章「要件1」のとおりに書く。手順書から移す文の中の手順書の章・節への参照は、README の中の節への参照に書き換える（README から手順書の章を参照しない。2章「要件1」の「移すときの注意」）。特に 10-2 へ移す手順書 9-8 の「9-5 と同じ形」は README の中の節（CR を取り除いて比べる形は README 9-2）への参照に、10-1 へ移す手順書 9-6 の表の順3の「`GAME_RULES.md` の「この文面の使い方」」は README 5-1 への参照に書き換える。10-3（0.3.1）に REQ 要件1 の4点（貼った文面の差し替え、README を入口として読む（`CLAUDE.md`・`README.md`・開発資料の記述を6章のとおり直す）、ゲームの検査を `oz/tools/` を呼ぶ小さい `tools/check.mjs` にする（自前の検査のスクリプトを持つゲームは置き換える REQ をゲームの流れで作る）・憲法1章の検査コマンド、`.claude/settings.json` に足す規則は無い）と、指紋一覧に `oz/README.md`・`oz/tools/` が入ること、公開 API は変わらないこと、0.3.0 より前からなら 10-2（0.2.0 より前からなら 10-1 も）を先に行うことを書く。
        *   README に `oz/ENGINE_API.md` と分冊の中身を書き写していないことを確かめる。`oz/FINGERPRINTS.txt` を作り直し、`node --test`・検査コマンドを確かめる。4章に記録する。開発資料に影響があれば2章へ追記する。

*   [x] タスク7: エンジンの資料の入口の記述と版をそろえる（`ENGINE_API.md` の冒頭・憲法3章・ルートの README・`VERSION`）
    *   **監査** : あり（憲法の絶対禁止事項の文面を決めるため）
    *   **対象ファイル** :
        *   `./oz/ENGINE_API.md` : 更新（3行目だけ）
        *   `./PROJECT_CONSTITUTION.md` : 更新（3章の3つの項）
        *   `./README.md` : 更新（エンジンの資料の案内）
        *   `./oz/VERSION` : 更新（`0.3.1`）
        *   `./oz/FINGERPRINTS.txt` : 作り直し
    *   **作業内容** :
        *   2章「要件5・7」のとおりに直す。`oz/ENGINE_API.md` は3行目だけを直し、章の中身は変えない。憲法は3章の「ゲーム固有知識の混入禁止」「入口の一本化」「利用側の実装で `oz/src/` を読むことの禁止」だけを直す（「公開APIとドキュメントの同時更新」は変えない）。`CLAUDE.md` は変えない（エンジンの資料の入口の記述が無い）。
        *   `oz/VERSION` を `0.3.1` にする。`oz/FINGERPRINTS.txt` を作り直し、`node --test`・検査コマンドを確かめる。4章に記録する。開発資料に影響があれば2章へ追記する。

*   [x] タスク8: `_doc/newgame/` を土台を写すときの作業だけにする
    *   **監査** : あり（新しい節 6-5 で検査の振る舞い（見本を消した後の表の行と合否）について技術的な主張を書き、手順書に残す所・README に任せる所の判断を含むため）
    *   **対象ファイル** :
        *   `./_doc/newgame/NEW_GAME_GUIDE.md` : 更新
        *   `./_doc/newgame/GAME_RULES.md` : 削除（git rm）
        *   `./_doc/newgame/settings.example.json` : 削除（git rm）
    *   **作業内容** :
        *   2章「要件5・7」の `NEW_GAME_GUIDE.md` の直し方のとおりにする。章の番号は変えず、README へ移した章・節は見出しと README の節（タスク6の見出しの番号）への案内だけにする。手順書の中の `GAME_RULES.md`・`settings.example.json`・移した章（4章・5章・8-1・8-2・9-1〜9-4・9-6・9-8・10章）への参照を、README の節への参照に直す。
        *   6-5「検査の表の見直し」を足す（タスク5の写しての確かめの結果に合わせる）。
        *   README と同じ手順・文面を手順書に残していないことを確かめる。`_doc/newgame/` の外（`_doc/COWORK_STATUS*.md` と `_log/` を除く）に `GAME_RULES.md`・`settings.example.json`・手順書の章番号の参照が残っていないことを `grep` で確かめる（計画の時点では、`tools/`・`test/`・`PROJECT_ARCHITECTURE.md`・`PROJECT_CONSTITUTION.md` に参照は無い）。4章に記録する。開発資料に影響があれば2章へ追記する。

*   [x] タスク9: 開発資料（`PROJECT_ARCHITECTURE.md`）へ更新予定を反映する
    *   **監査** : あり（層の地図と import の向きの変更を資料に書くため）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新
    *   **作業内容** :
        *   2章「開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定」と、各タスクで追記された内容を反映する。資料冒頭の記載方針に従い、今の形だけを書く（Phase の番号・経緯・RES への参照は書かない）。1章の層の地図（`oz/README.md`・`oz/tools/`・`tools/` の2つの検査の役割。役割は1章にだけ書く。`_doc/newgame/` の注記を土台を写すときの手順書の形に直す）、1章の import の向き（要件4）、2章の `test/` の扱いの1文、3章のエンジンの資料と決まりの検査の行（決まりの検査の行は表の置き場と直す所だけにし、役割は1章を指す）。
        *   本文が 5,000 字を超えないこと（検査コマンドの土台の検査が `開発資料の大きさ` で見る）。`node --test` と検査コマンドが合格することを確かめる。4章に記録する。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止であるが、この最終タスクのみ明示的な例外とする。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 検査の処理の5ファイルを `oz/tools/` へ git mv し、import の向きを直す
*   **作業内容** :
    *   `checkScan`・`checkSource`・`checkDeps`・`checkTokens`・`checkDocs` の5ファイルを `git mv` で `oz/tools/` へ移した（中の import は同じフォルダなので変更なし）。
    *   `tools/check.mjs`: import を `../oz/tools/check*.mjs` に直した。`DEPENDENCIES` に `oz/tools/**`（allow は `oz/tools/**`・`node:*`）を `oz/index.js` の行の前に足し、`test/**` と `tools/**` の allow に `oz/tools/**` を足し、`HTML_FORBIDDEN_REFS` に `oz/tools/**` を足した。先頭のコメントの `tools/check*.mjs` を `oz/tools/check*.mjs` に直した。
    *   (5) `oz/tools/checkDeps.mjs` の責務定義を「ルートの HTML の入口の参照先の検査」に、`checkHtmlRefs` のコメントの「index.html のような HTML」を「ルートの HTML の入口」に直した。プロジェクト固有の名前の拾い直し: `checkDeps.mjs` の例 `test/a.js` を `dir/a.js` に、`checkScan.mjs` の例 `js/**`・`oz/src/Ui*.js` を `src/**`・`lib/Ui*.js` に直した（grep で `js/`・`index.html`・`test/`・`names.js` が他に残っていないことを確認）。
    *   `test/check.test.js` に `oz/tools/` の向きのテストを1件足した（`oz/tools/` 内と `node:` は合格、`../index.js`・`../src/Time.js`・`../../js/names.js`・`../../tools/check.mjs` は違反、`tools/`・`test/` から `oz/tools/` は合格、`js/a.js`・`oz/src/A.js`・`oz/index.js` から `oz/tools/` は違反、`index.html` の `./oz/tools/x.mjs` の参照は違反）。
    *   `oz/FINGERPRINTS.txt` を作り直した。構文チェック（移動・変更した .mjs・.js）は問題なし、`node --test` は 800 件 fail 0、`node tools/check.mjs` は OK（139 ファイル）。JSDoc の漏れは検査（`check.mjs`）で OK。
    *   開発資料の更新予定への追記は不要（2章に既に書いてある内容どおり）。

### タスク2: 表以外の処理を `oz/tools/checkRunner.mjs` へ移し、表を引数で受け取る形にする
*   **作業内容** :
    *   `oz/tools/checkRunner.mjs` を新規作成。`defineRules`・`checkFiles(files, rules)`・`collectFiles(root, rules)`・`formatViolation`・`runCheck(root, rules, label)`・`isDirectRun(moduleUrl)` を export（`matchesAny`・`isSource`・`walk`・`deepFreeze` は内部）。処理の順・並べ方・出力の文は変えていない。表の型 `Rules` を `@typedef` に書いた（項目名は今のまま）。`main` は `runCheck` に改名。
    *   `tools/check.mjs`: 表 `RULES`（`defineRules`）と `checkFiles(files)` と直接実行時の `runCheck(root, RULES, 'check')` だけにした。責務定義を直した。`formatViolation`・`collectFiles`・`main` は `tools/check.mjs` からの export をやめた。
    *   `test/check.test.js`: `formatViolation` の import を `../oz/tools/checkRunner.mjs` に直した。
    *   `oz/FINGERPRINTS.txt` を作り直した。構文チェック（3ファイル）問題なし、`node --test` 800 件 fail 0、`node tools/check.mjs` OK（140 ファイル）。JSDoc の漏れは検査で OK。
    *   開発資料の更新予定への追記は不要。
    *   監査の指摘を修正: `checkRunner.mjs` の BOM を除く正規表現を元の `\uFEFF` のエスケープ表記に戻した（BOM 文字の直書きを解消）。`test/check.test.js` の責務定義を checkFiles と formatViolation の置き場の違いが分かる文に直し、`oz/FINGERPRINTS.txt` を作り直した。

### タスク3: 表の形を直し、手入れの残り (1)・(3) を入れる
*   **作業内容** :
    *   `oz/tools/checkRunner.mjs`: 表の型 `Rules` を要件2の形に書き直した（必須は `SOURCE_ROOTS`・`SOURCE_EXTENSIONS`、ほかは任意）。`HEAD.scope`・`DOC_COMMENTS`・`SAMPLE_MARKERS`（scope と文字を1つに）・`DOC_FILES`（pattern と上限を1つに）・`DENIED_IMPORTS`・`NAMES.allowLiterals` を実装。項目名の検査 `validateRules`（内部）を `checkFiles`・`collectFiles`・`runCheck` の入口で呼ぶ（`defineRules` は凍結だけ）。任意の項目が無いときはその検査をしない。検査を呼ぶ順は変えていない。
    *   `oz/tools/checkDeps.mjs`: `checkImports(file, scan, allow, importMap, denied = [])`。`denied` に当たれば拒否の違反1件だけ（`allow` の照合はしない）。`allow` が `null` なら拒否に当たらないものは合格。違反の中身は「解決先 … は許されていません（行の message）」。
    *   `oz/tools/checkTokens.mjs`: `assignTo(target)` と定数 `ASSIGN_SOURCE`（代入の記号の式は1か所）を足した。
    *   `tools/check.mjs`: 表を新しい形に書き直し（値・範囲は今と同じ。`HEAD.scope`・`DOC_COMMENTS`・`NAMES.allowLiterals: []` は指示どおり）、`Sound` の音量・`window.名前`・`window[…]`・`globalThis.名前` の4つの式を `assignTo` で作った。【書き足す手順】を新しい項目名に直し、(2) の2つの文を残した。
    *   `test/checkRunner.test.js`（10件）・`test/checkTokens.test.js`（3件）を新規作成。表はテストの中で作り、`src/`・`lib/` を使った。`test/check.test.js` は変えていない。
    *   `oz/FINGERPRINTS.txt` を作り直した。構文チェック（変更・追加した .mjs・.js 6本）問題なし、`node --test` 813 件 fail 0、`node tools/check.mjs` OK（142 ファイル）。JSDoc の漏れは検査で OK。
    *   開発資料の更新予定への追記は不要。

### タスク4: エンジンの標準の決まり（`oz/tools/checkGame.mjs`）を作る
*   **作業内容** :
    *   `oz/tools/checkGame.mjs` を新規作成。`PATTERNS`（凍結）・`withStandardRules`・`checkGameFiles`・`runGameCheck`（合格の行の名前は `check`）・`runGameCheckIfDirect`・`defineRules`（再export）を export。`windowAdd` の式は `assignTo` で作った。`withStandardRules` は GAME_SCOPE・SOURCE_ROOTS を検査し（無い・空・`oz/` の中・`.`・空文字は Error）、標準の語5種・`DENIED_IMPORTS`・`HTML_FORBIDDEN_REFS`（`tools/**`・`oz/tools/**`）をゲームの表の項目より先に足し、GAME_SCOPE を除いた表を返す（ゲームの表は変えない）。項目名の検査は `checkRunner.mjs` の `checkFiles`・`runCheck` に渡ったときに行われる。先頭に標準の決まりの一覧・外せないこと・「検査しないもの」を書いた。固有の名前は書いていない。
    *   `test/checkGame.test.js`（12件）を新規作成（GAME_SCOPE を `src/**` にして語5種・import の拒否と例外・HTML の参照先・表の Error・外せないことを確認）。
    *   `oz/FINGERPRINTS.txt` を作り直した。構文チェック（2本）問題なし、`node --test` 825 件 fail 0、`node tools/check.mjs` OK（144 ファイル）。JSDoc の漏れは検査で OK。
    *   開発資料の更新予定への追記は不要。
    *   監査の指摘で `PATTERNS` のキーを `localStorage`・`currentTime`（文字列キー＋添字）から `storage`・`soundTime`（通常のプロパティ）に変更し、5章の判断も合わせた。FINGERPRINTS を作り直し、検証は再度 OK。

### タスク5: 土台の検査（`tools/check.mjs`）と ozengine-web だけの検査（`tools/checkRepo.mjs`）に分ける
*   **作業内容** :
    *   `tools/check.mjs` を土台の表 `RULES`（`GAME_SCOPE: ['js/**']`、`SOURCE_ROOTS: ['js']`、URL・Storage・音量の持ち主の行、`NAMES`、`HEAD`・`DOC_COMMENTS`・`SAMPLE_MARKERS`・`DOC_FILES`・`IMPORT_MAP`・`DEPENDENCIES` の `js/**` の行）だけにし、`checkGame.mjs` の `defineRules`・`checkGameFiles`・`runGameCheckIfDirect` と `assignTo` を呼ぶ形に書き直した。`checkFiles(files)` を export。先頭に【書き足す手順】（標準の決まりと同じ語の行を書かない・(2) の2つの文を含む）と【検査しないもの】（土台に関わるもの）を書いた。
    *   `tools/checkRepo.mjs` を新規作成（`REPO_RULES`・`checkFiles`。`PATTERNS` を使い回し、直接実行のときだけ `runCheck(root, REPO_RULES, 'checkRepo')`）。2章の置き場の表の行を1つずつ置いた（`js/` は `TEST_PLACEMENT` のためだけに集める、`HTML_FORBIDDEN_REFS: ['test/**']`、`HEAD` に HTML を入れない、URL の読み取りは `oz/**` にどこにも許さない）。【書き足す手順】と【検査しないもの】（ozengine-web だけのもの・`test/` を持ち主・時間・window の対象にしない理由）を書いた。
    *   申し送りの対応: 両ファイルの `DEPENDENCIES` のコメントを型の文言（どの行にも合わないファイルは、許す先の制限なし）にそろえた。
    *   `test/check.test.js`: import を `tools/check.mjs` と `tools/checkRepo.mjs` の `checkFiles`（別名）に変え、2つの結果をつないで並べ直す補助関数 `checkFiles(files)`（JSDoc つき）をファイルの中に書いた。責務定義を直した。66件の入力・期待値は変えていない（そのまま全件合格）。`test/checkRepo.test.js`（4件）・`test/check.split.test.js`（4件）を新規作成。
    *   `PROJECT_CONSTITUTION.md` 1章の検査コマンドを `node tools/check.mjs && node tools/checkRepo.mjs`（どちらも合格なら終了コード 0）にした。
    *   `oz/FINGERPRINTS.txt` を作り直した（`oz/` は変えていないので `git status` に出ない）。構文チェック（5本）問題なし、`node --test` 833 件 fail 0、`node tools/check.mjs` は `check: OK（35 ファイル）`、`node tools/checkRepo.mjs` は `checkRepo: OK（146 ファイル）`、`&&` でつなぐと終了コード 0。JSDoc の漏れは検査で OK。
    *   写しての確かめ（リポジトリの外の `mktemp -d` の一時フォルダに `index.html`・`oz/`・`js/`・`assets/`・`tools/check.mjs` だけを写した）:
        *   `node tools/check.mjs` → `check: OK（33 ファイル）`、終了コード 0。
        *   写した `js/main.js` の末尾に `import { Time } from '../oz/src/Time.js';` を足して実行 → `js/main.js:47 importの向き: import '../oz/src/Time.js' の解決先 oz/src/Time.js は許されていません（エンジンの入口（oz/index.js と oz/three/index.js）以外は import できません）`、終了コード 1（違反はこの1件だけ）。
        *   足した行を戻して実行 → `check: OK（33 ファイル）`、終了コード 0。
        *   手順書 6-2 の手順2・3・5のコマンドを実行（手順4の確認の `grep` は何も出ず終了コード 1。`ls *.html` は `index.html` だけ）→ `node tools/check.mjs` は `check: OK（9 ファイル）`、終了コード 0（見本を消して `js/scenes/soundSettings.js` が無くなっても合格する。タスク8の 6-5 の根拠）。
        *   一時フォルダは削除した（存在しないことを確認）。
    *   開発資料の更新予定への追記は不要（2章に既に書いてある内容どおり）。

### タスク6: 入口 `oz/README.md` を作る
*   **作業内容** :
    *   `oz/README.md` を新規作成（2章「要件1」の見出し 1〜11章のとおり。`GAME_RULES.md`・`settings.example.json`・`NEW_GAME_GUIDE.md` の該当章から移し、手順書は変えていない）。5-2 は「5-2 の文面の直し方」のとおりに直した囲み（4つのバッククォート）。10-3（0.3.1）に REQ 要件1 の4点と、指紋一覧・公開 API・先に行う版を書いた。README から手順書の章は参照せず、1章で手順書（`_doc/newgame/NEW_GAME_GUIDE.md`）を1か所だけ案内した。`oz/ENGINE_API.md` と分冊の中身は書き写していない（章・節の案内だけ）。9-8 の「9-5 と同じ形」は 9-2 への参照に、9-6 の「GAME_RULES の この文面の使い方」は 5-1 への参照に書き換えた。
    *   申し送りの反映: 7-2 の `NAMES` に `allowLiterals` が必須の中身で、使わないなら空の配列 `[]` を書くと明記した。7-1 に、土台の `tools/check.mjs` の先頭のコメントが ozengine-web と `tools/checkRepo.mjs`（ゲームには写さない）に触れ、写した先に無いファイルを指すがそのままでよい（ゲームの流れで直してよい）ことを1文で書いた。
    *   7-1 の最小のコード例を、リポジトリの外の `mktemp -d` の一時フォルダ（`oz/tools/`・例の `tools/check.mjs`・最小の `js/main.js`・`index.html`）で実際に動かした: `check: OK（2 ファイル）`、終了コード 0。`js/main.js` に `../oz/src/X.js` の import を足すと `importの向き` の違反（終了コード 1）。一時フォルダは削除済み。
    *   `oz/FINGERPRINTS.txt` を作り直した（`README.md` の行が入った）。`node --test` 833 件 fail 0、`node tools/check.mjs` は `check: OK（35 ファイル）`、`node tools/checkRepo.mjs` は `checkRepo: OK（146 ファイル）`。
    *   開発資料の更新予定への追記は不要（2章に既に書いてある内容どおり）。
    *   監査修正1: 10-3 の順4を「土台の `js/` を元にして検査のスクリプトを持たないゲームは土台の最新の `tools/check.mjs` を写す／土台をもとにしないゲームは7-1の最小の形」に直した。7-2 `SOURCE_ROOTS`・7-3「検査の対象」に `.`・空文字も入れられない（`Error`）ことを足し、7-2 `HEAD` を「ソースと HTML（ルートの HTML は `scope` に `*.html` などを入れたとき）」に直した。
    *   監査修正2: 10-3 の順4の表に `DOC_FILES`（ゲームの開発資料の大きさ）を足し（`js/` と開発資料に合わせる）、写すときに「（読む許可を求められたら、許可してよい）」を添え、期待する結果に「違反が出たら直す REQ をゲームの流れで作る（0.3.0 までの土台は検査のスクリプトを持たず、標準の決まりは表で外せない）／自前の検査のスクリプトを持つゲームは置き換える REQ ができる」を足した。指紋一覧を作り直し、`node --test` 833 件 fail 0、`check: OK（35 ファイル）`・`checkRepo: OK（146 ファイル）`。

### タスク7: エンジンの資料の入口の記述と版をそろえる（`ENGINE_API.md` の冒頭・憲法3章・ルートの README・`VERSION`）
*   **作業内容** :
    *   `oz/ENGINE_API.md` 3行目だけを要件5・7の形（入口は `oz/README.md`、README とこの3つで実装できる）に直した。
    *   `PROJECT_CONSTITUTION.md` 3章の「ゲーム固有知識の混入禁止」に `oz/tools/` も同じ（土台のファイル名・`test/` の置き場を書かない）、「入口の一本化」に `oz/tools/` は公開APIの入口ではなく `oz/index.js`・`oz/src/`・`oz/three/` から import しない旨、「利用側の実装で `oz/src/` を読むことの禁止」の参照してよい資料に `oz/README.md` を足した。「公開APIとドキュメントの同時更新」は変えていない。
    *   ルートの `README.md` の案内を「`oz/README.md`（エンジンの資料の入口）から読み、`oz/ENGINE_API.md` と分冊を見て」に直した。`CLAUDE.md` は変えていない。
    *   `oz/VERSION` を `0.3.1` にし、`oz/FINGERPRINTS.txt` を作り直した（`ENGINE_API.md`・`VERSION` の2行が変わった）。`node --test` 833 件 fail 0、`node tools/check.mjs` は `check: OK（35 ファイル）`、`node tools/checkRepo.mjs` は `checkRepo: OK（146 ファイル）`。改行コード（CRLF）は保った。
    *   開発資料の更新予定への追記は不要（2章に既に書いてある内容どおり）。

### タスク8: `_doc/newgame/` を土台を写すときの作業だけにする
*   **作業内容** :
    *   `_doc/newgame/GAME_RULES.md`・`settings.example.json` を `git rm` で消した。
    *   `NEW_GAME_GUIDE.md` を、章の番号を変えずに直した。1章（付属ファイルの表を手順書と `oz/README.md` の2行にし、用語の場所・`<GAMENAME>` を README 参照に）、2章（章の表の4・5・8・9・10章に README の節を案内。Step 0 の表に順4（担当は Claude Code、「`oz/README.md` を読む」）を足して順を9つにし、設定は README 4章・照合は README 8章・憲法と開発資料は README 5・6章を案内）、3章（コピーを5つにして `tools/check.mjs` を足し、`tools/checkRepo.mjs` は写さないと書いた。3-4 の形に `oz/README.md`・`oz/tools/`・`tools/check.mjs` を足した）。3-1 に「決まりの検査を行うなら Node.js」を足し、3-5 は参照を README 4章にして、期待する結果に README を読むことを足した。
    *   監査修正1: 9章の冒頭の2文を README 9章の冒頭への案内に置き換えた（二重記載の解消）。ほか、6-5 に `HTML_FILES` の `three.html` の項を足し、Step 0 の順4の「誰が」を Claude Code に、順9の章の欄と 3-3 の置き場の書きぶりを直した。
    *   監査修正2: Step 0 の順9を「`oz/README.md` 5章・6章と、この手順書の 8-3」に、9-5 の2か所の参照先を `oz/README.md` 9章の冒頭に直し、6-5 の見出しの前の空行と、6章・8章の末尾の空行の2連続を整え、この欄と5章の順4の記述を手順書の文に合わせた。
    *   4章・5章・8-1・8-2・9-1〜9-4・9-6・9-8・10章は、見出しを残して本文を README の節（4章→README 4章、5章→README 8章、8-1→README 5章と 6-2、8-2→README 6-1、9-1〜9-4→README の同じ番号、9-6→README 10-1、9-8→README 10-2、10章→README 11章）への案内にした。9章の冒頭は、README 9章・10章へ移したことと手順書に残る節（9-5・9-7）の案内、土台の `js/` が置き換えでは届かないことの `oz/README.md` 9章の冒頭への案内だけにした（監査修正1）。
    *   残した所: 6章（手順の順7に直した。9-7 への参照は README 9-5 に直した）、7章（7-2 の起動の確認に `node tools/check.mjs` が `check: OK` になることを足し、7-3 の参照を README 4章・8章に直した）、8-3（初回コミットに `tools/check.mjs` を含め、版の確かめ方を README 8章に直した）、9-5（参照を README 9-1・9-2・9-4 に直した）、9-7（土台の見本の部分だけ: `three.html` は写さない・残さない、自分のページは README 9-5 と27章から作る）。
    *   6章に 6-5「検査の表の見直し」を足した。内容はタスク5の写しての確かめの結果（見本を消した後も `check: OK（9 ファイル）`、終了コード 0）に合わせた。
    *   確認: 手順書に README と同じ手順・文面（設定の JSON、憲法に貼る文面、照合のコマンド、更新の手順、連絡票の雛形）が残っていないこと。`grep` で `GAME_RULES`・`settings.example` が `_doc/newgame/` の外（`_doc/COWORK_STATUS*.md` と `_log/` を除く）に無いことを確認した（`oz/README.md`・`tools/`・`test/`・`PROJECT_ARCHITECTURE.md`・`PROJECT_CONSTITUTION.md` にも無い）。`node tools/check.mjs` は `check: OK（35 ファイル）`、`node tools/checkRepo.mjs` は `checkRepo: OK（146 ファイル）`。`NEW_GAME_GUIDE.md` の改行コードは元のまま（LF）。
    *   開発資料の更新予定への追記は不要（2章に書いてある `_doc/newgame/` の注記の直しだけで足りる）。

### タスク9: 開発資料（`PROJECT_ARCHITECTURE.md`）へ更新予定を反映する
*   **作業内容** :
    *   1章の層の地図: `oz/` の下に `README.md`・`tools/` を足し、`tools/` の注記を「check.mjs は土台の検査（ゲームに写す）、checkRepo.mjs はこのリポジトリだけの検査」に、`_doc/newgame/` の注記を「土台を写して新しいゲームを作るときの手順書」に直した（役割は1章の注記にだけ書いた）。
    *   1章の import の向き: `test/` に `oz/tools/` を足し、`tools/` の行を `tools/`・`oz/tools/`・`node:*`（`oz/src/`・`js/` は import しない）に直し、`oz/tools/` の行を足した。`oz/tools/` の実行環境（標準モジュールだけ）はこの行に1か所だけ書き、3章の実行環境の行は変えていない（申し送りどおり重複させない）。
    *   2章に `test/` は対象外の1文を足した。3章はエンジンの使い方（`oz/README.md` が入口、参照してよい資料は README とこの3つ）、決まりの検査（表の置き場と直す所だけ。役割は1章）、例のコマンドの `git ls-files` に `'oz/tools/*.mjs'` を足した。
    *   本文は約 4,740 字（1章から、改行を除く）で 5,000 字以内（検査の `開発資料の大きさ` が合格）。`node --test` 833 件 fail 0、`node tools/check.mjs` は `check: OK（35 ファイル）`、`node tools/checkRepo.mjs` は `checkRepo: OK（146 ファイル）`。改行コード（CRLF）は保った。

### 通しの監査の修正
*   `tools/checkRepo.mjs` 先頭の【書き足す手順】に、URL の読み取り・Storage の呼び出し・Sound の音量への代入の語の式を変えたら `tools/check.mjs` の同じ行の式もそろえる、の1文を足した（`tools/check.mjs` と責務定義は変えていない）。

## 5. 懸念事項・要確認ポイント
* **【関係する範囲】の外で読んだもの**: `oz/ENGINE_API_THREE.md` の見出しと、`ICC`・`はみ出`・`地平線` の行だけを `grep` で見た（手順書 9-7 の「3D を使うときの注意」が27章に書いてあるか＝README に書き写さずに案内だけで済むかを確かめるため。3つとも27章にあった）。`PROJECT_CONSTITUTION.md`・`oz/ENGINE_API.md` の1章の前後、`test/FINGERPRINTS.test.js` は範囲の中。計画の前に `node --test`（799件・fail 0）と `node tools/check.mjs`（OK・139ファイル）を実行した（ファイルは変えていない）。移した後の5ファイルと今の `tools/check.mjs` を `oz/tools/` のパスにしたときに、今の表で違反が出ないことを、リポジトリの外の一時ファイルのスクリプトで確かめた。
* **手順書 9-7 の扱い**: REQ は手順書に「9-7 のうち土台の見本の部分」を残すとし、README の中身には 9-7 を挙げていない。見本以外の部分（前提の確かめ方と、REQ に書く4つ・注意の3つ）は、どれも27章の節への案内か27章に書いてあることなので、README 9-5 に前提の確かめ方と27章の節への案内だけを置き、注意の文は書き写さない形にした。
* **標準の決まりは外せない形にした**: ゲームの表で外す口は作らない（README 7-3 に書く）。そのため、例えばゲームが実の日付の表示のために `new Date()` を使いたいときも違反になる（今の `js/` と同じ扱い）。必要になったら、連絡票でエンジン側に口を足す扱いになる。
* **ゲームの `tools/check.mjs` 自身は、ゲームの検査の対象にしない**: `oz/tools/` を import するので、標準の決まり（ゲーム側は `oz/tools/` を import しない）の範囲 `GAME_SCOPE` に入れられない。ozengine-web の `tools/` は `tools/checkRepo.mjs` が書き方と向きを見る。
* **自動テストの置き場の検査は `tools/checkRepo.mjs` に置き、`js/` も集める**: 今は `js/x.test.js` なども違反にしているため、検査を弱めないように `tools/checkRepo.mjs` が `js/` を集める（`js/` に当てるのは `TEST_PLACEMENT` だけ）。ゲームには自動テストが無いので土台の表には入れない。
* **HTML が `test/` を参照しない決まりは `tools/checkRepo.mjs` に置く**: ゲームには `test/` が無いため。HTML の責務定義は土台の検査が見て、`tools/checkRepo.mjs` は参照先だけを見る（二重に出ないように `HEAD.scope` に HTML を入れない）。
* **検査コマンドの `&&`**: 憲法1章の他のコマンドと同じく Git Bash で実行する前提（PowerShell 5.1 では `&&` が使えない）。
* **停止条件**: 今の決まりのうち、どちらの検査にも置けないものは見つからなかった（2章の表）。
* **タスク1の確認点**: `DEPENDENCIES` の `oz/tools/**` の行は `oz/index.js` の行より前に置いた（`tools/check.mjs` の表）。移した5ファイルのコメントの例の文は、一般の言葉（`src/**`・`lib/Ui*.js`・`dir/a.js`）に直した。`checkSource.mjs`・`checkTokens.mjs`・`checkDocs.mjs` には固有名は見つからなかった。
* **タスク3の判断**: `DENIED_IMPORTS` の違反の中身は `message` を括弧で添える形にした（拒否の行の `message` は呼ぶ側の文）。`checkFiles` の JSDoc に「表の検査で Error を投げる」ことは型の説明（`Rules`）に書き、関数側の `@throws` は付けていない（目視確認の候補）。`oz/tools/checkRunner.mjs` の表の検査は `DEPENDENCIES` などの中身の型までは見ない（項目名だけ）。
* **タスク4の判断**: `oz/**` の語の検査が `checkGame.mjs` 自身に当たるため、`PATTERNS` のキーは語そのものを避け `storage`・`soundTime` とした（監査指摘で文字列キー＋添字の形から変更。すべて通常のプロパティで引け、添字で引く必要は無い）。`withStandardRules` の `HTML_FORBIDDEN_REFS`・`DENIED_IMPORTS`・`FORBIDDEN_TOKENS` はゲームの表の項目の前に足す。
* **タスク5の判断**: `test/check.test.js` の補助 `checkFiles` は、同じパス・行では土台の検査の違反を先に並べる（添字で安定に並べ直す）。今のテストの期待値はそのまま通った。`tools/check.mjs` は末尾の `runGameCheckIfDirect(import.meta.url, RULES)` を `if` なしで呼ぶ（直接実行のときだけ動く判定は `oz/tools/checkGame.mjs` 側）。`tools/checkRepo.mjs` の `REPO_RULES` の URL の読み取りの行は `oz/**`・`allowedIn: []`（今の表で `oz/` に許す先は無かったため）。
* **タスク6の判断**: README 8章・11章は、見出しの構成（2章「要件1」）に小見出しが無いので、手順書の5-1〜5-9・10-1〜10-5 を太字の見出しにして移した。7-3 の「文面の項との対応」の表は、設定・照合が守る項（編集禁止・内部を読む禁止）と、検査が無い項も行にした。9-5（3D の層）は手順表の順2 の4つの案内を、27章の節名だけにして残した。目視確認の候補: 5-2 の囲みの文面が 2章「5-2 の文面の直し方」の各項に合っているか、10-3 の順4（土台の最新の `tools/check.mjs` を元にする書き方）。
* **タスク8の判断**: Step 0 の表は順が1つ増え（順4。担当は Claude Code、「`oz/README.md` を読む」）、順の番号が1つずつ後ろにずれた（README は手順書の順の番号を参照していない）。手順書の 9-5・9-7 の中の「9-5」「9-7」は手順書の節のまま、README の節は `oz/README.md` を付けて書き分けた。9-5 の表の順2の伝え方（手順書の 9-5）は手順書の節。目視確認の候補: 手順書 1章の付属ファイルの表と、9章の冒頭の文、6-5 の言い回し。
* **テストプレイ（発注者、2026-12-11）**：REQ のテストプレイ 1〜4 を依頼した。1 は PowerShell 5.1 では `&&` が使えないため、`node tools/check.mjs`（OK・35 ファイル）と `node tools/checkRepo.mjs`（OK・146 ファイル）を分けて実行し、`node --test` は 833 件・fail 0。2（土台を写したときの確かめ）は実装統括が実行した（写したフォルダで `check: OK（33 ファイル）`・終了コード 0、`js/main.js` に `oz/src/Time.js` の import を足すと `importの向き` の違反で終了コード 1。一時フォルダは削除）。3 は VS Code の Go Live 経由で `index.html`・`three.html` とも起動。4 は `oz/README.md` と `_doc/newgame/` を確認。発注者の判定は OK。
