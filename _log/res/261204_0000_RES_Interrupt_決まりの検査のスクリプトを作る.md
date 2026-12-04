# RES: 作業計画・作業レポート (Interrupt) : 決まりの検査のスクリプトを作る
* 参照元REQ: `./_log/req/261204_0000_Interrupt_決まりの検査のスクリプトを作る.md`

## 1. 作業目的
本リポジトリの決まり（憲法3章・開発資料の層の地図と責務の持ち主・自動テストの規則）のうち、機械的に誤りなく判定できるものを確かめる検査のスクリプト `tools/check.mjs` を作る。リポジトリのルートで `node tools/check.mjs`（引数なし）と打てば、作業ツリーのファイルを検査し、合格なら終了コード 0 で1行だけを出し、違反があれば終了コード 0 以外で `ファイル:行 決まりの名前: 中身` を1件1行で出す。今のソースはそのまま合格させ（ソースは直さない）、判定に迷う書き方は検査の対象から外して、外したものと理由を `tools/check.mjs` の先頭のコメントに書く。検査ごとに違反を見つけることと合格させることを `test/check.test.js` で確かめ、憲法1章の **検査コマンド** を `node tools/check.mjs` にし、開発資料の層の地図に `tools/` を足す。これで、判断の要らないタスクを「監査: なし」にできるようにする。コードの動き（`oz/`・`js/`）は変えない。

## 2. アーキテクチャ設計

### 要件1: スクリプトの置き場と動かし方
*   **ファイルの分け方**（REQ の「1つのファイルを肥大化させない」に従い、`tools/` の中で検査の種類ごとに分ける。入口は `tools/check.mjs` だけ。プロジェクト固有の決まりの表は `tools/check.mjs` の1か所だけに置き、ほかのファイルはプロジェクトの知識（ファイル名・フォルダ名・語の一覧）を持たず、表の中身を引数で受け取る）:
    *   `tools/checkScan.mjs` … 共通の下ごしらえ。JS のソースのコード・コメント・リテラル（文字列・テンプレートリテラル・正規表現リテラル）への切り分け、位置から行番号への変換、パスと置き場のパターン（glob）の照合。
    *   `tools/checkSource.mjs` … ファイルの書き方と置き場の検査。先頭の責務定義、ドキュメントコメント、サンプルコードの目印、入口の再exportだけ、自動テストの名前と置き場。
    *   `tools/checkDeps.mjs` … import の向きの検査。import の指定の取り出し、指定からリポジトリ内のパスへの解決、許された向きとの照合、`index.html` の参照先の検査。
    *   `tools/checkTokens.mjs` … 語の検査。決まった場所の外で使ってはいけない語（コードの中だけ）と、`js/names.js` の値の直書き。
    *   `tools/checkDocs.mjs` … 開発資料の大きさと項目の長さの検査。
    *   `tools/check.mjs` … 入口。先頭のコメント（責務定義・書き足す手順・検査しないもの）、決まりの表 `RULES`、表に従って各検査を呼び結果をまとめる `checkFiles`、出力の形 `formatViolation`、作業ツリーからのファイルの集め方、直接実行されたときだけ動く `main`。
*   **使うもの**: Node.js の標準モジュール（`node:fs`・`node:path`・`node:url`）だけ。`package.json` は作らない。`tools/` のファイルは `oz/`・`js/` のモジュールを import しない（ファイルを文字として読むだけ）。
*   **検査の対象のファイル**（作業ツリーを直接たどる。`git ls-files` は使わない）:
    *   `oz/`・`js/`・`test/`・`tools/` の下を再帰的にたどった `.js`・`.mjs`。
    *   ルートの `index.html`。
    *   ルートの `PROJECT_ARCHITECTURE.md` と分冊 `PROJECT_ARCHITECTURE_<領域>.md`（ファイル名が `/^PROJECT_ARCHITECTURE(_[^/]+)?\.md$/` に合うもの）。
    *   `assets/`・`_doc/`・`_log/`・`.claude/` はたどらない。リポジトリのルートは `tools/check.mjs` の位置（`import.meta.url` の1つ上）から求める。
*   **改行と区切りの違いをなくす**: `checkFiles` の入口で、各ファイルの文字列の先頭の BOM（U+FEFF）を除き、`\r\n` と `\r` を `\n` にそろえてから検査する（テストから CRLF の文字列を渡しても結果が同じになるように、集める側ではなく `checkFiles` でそろえる）。パスは区切りを `/` にそろえたリポジトリのルートからの相対パス（例 `js/scenes/PlayScene.js`）で扱う。
*   **出力**: 違反が無ければ `check: OK（<検査したファイル数> ファイル）` の1行を出し、終了コード 0。違反があれば、パス・行の順に並べた違反を1件1行 `パス:行 決まりの名前: 中身` で出し（ほかの行は出さない）、`process.exitCode = 1`。
*   **直接実行の判定**: `process.argv[1]` があり、`realpathSync.native(resolve(process.argv[1]))` と `realpathSync.native(fileURLToPath(import.meta.url))` が等しい（win32 では大文字・小文字を区別せずに比べる）ときだけ `main()` を呼ぶ。テストから import されたときは何も実行しない。

### 要件2: 検査する決まり（決まりの名前・範囲・判定のしかた）
決まりの名前は出力の「決まりの名前」にそのまま使う（空白・コロンを含めない）。「コード」とは、`scanJs` でコメントとリテラルの中身を空白にした文字列（`JsScan.code`）のことで、コメント・文字列・テンプレートリテラル・正規表現リテラルの中の語は使っていることにしない。

*   **(1) `責務定義`**（対象: `.js`・`.mjs` すべてと `index.html`）
    *   JS: 1行目（BOM を除く）が `/**` だけ（行末の空白は無視）、または1行で閉じる `/** … */`。閉じる `*/` までの中身の行（`/**` の行と `*/` だけの行を除く）が `RULES.HEAD.maxLines`（3）行以内で、その中に `RULES.HEAD.marker`（`責務:`）を含む（`@fileoverview` はあってもなくてもよい）。
    *   HTML: 1行目が `<!--` で始まり、`-->` が `RULES.HEAD.maxLines` 行目までにあり、コメントの中に `RULES.HEAD.marker` を含む。
    *   責務定義の印と行数は `checkHead(file, head)` の引数 `head`（`RULES.HEAD`）で受け取り、`tools/checkSource.mjs` には書かない。
    *   今のソース: すべての `.js` と `index.html` が合う（全ファイルの先頭を確認済み）。
*   **(2) `ドキュメントコメント`**（今のソースの書き方を見て、誤りなく判定できる範囲に絞る）
    *   対象の宣言（コードの行で見る。文字列・コメントの中の `function` などは対象にしない）:
        *   すべての `.js`・`.mjs`: 0字下げの関数・クラスの宣言（`^(export\s+(default\s+)?)?(async\s+)?(function\s*\*?\s*[\w$]+|class\s+[\w$]+)`）。
        *   すべての `.js`・`.mjs`: ちょうど2字下げで、1行に収まったメソッドの書き出し（`^ {2}(?! )(static\s+)?(async\s+)?(get\s+|set\s+)?(\*\s*)?#?([\w$]+)\s*\([^)]*\)\s*\{`。名前（最後の組 `([\w$]+)`）が `if`・`for`・`while`・`switch`・`catch`・`with`・`function`・`return` のものは除く）。3文字目が空白の行は `(?! )` で外し、ジェネレータの `*` の後ろの空白は `(\*\s*)?` の中だけで吸収する（`*` が無いときに `\s*` が字下げの残りを吸収して、4字下げ以上の行に当たらないようにするため）。クラスの本体と0字下げのオブジェクトリテラルのメソッド・`constructor`・getter・setter がこれに当たる。
        *   `oz/`・`js/`・`tools/` だけ（表 `RULES.DOC_COMMENT_CONSTS`）: 0字下げの `const`・`let`（`export` 付きを含む）のうち、初期値が `{`・`[`・`Object.freeze(`・`function`・アロー関数（`(…) =>`・`x =>`・`async` 付き）で始まるもの（データ構造と関数の式）。
    *   合格の条件: その宣言の直前（間は空白・改行だけ）にあるコメントが `/**` で始まるブロックコメントである。`/* … */`（サンプルの目印など）や `//` は JSDoc とみなさない。
    *   対象にしないもの: 入れ子の関数、2字下げでない（4字下げ以上の、関数の中や入れ子のオブジェクトリテラルのメソッド。例 `oz/src/Ui.js` の関数が返すオブジェクトの `    addButton(spec) {`、`test/Scenes.test.js` などの偽のオブジェクトのメソッド）・引数が複数行のメソッド、private フィールド・クラスのフィールド、オブジェクトのプロパティ、`test/` の定数（`test/UiWindow.pointer.test.js` の `const A_IN = [150, 220];` のように `//` で説明している書き方があるため）、文字列の定数（`js/scenes/devPanel.js` などの `LABEL_*` は複数の定数に1つのコメントを付ける書き方のため）。
    *   今のソース: 上の3つの式どおりに（コメント・リテラルを除いたコードの行に当て、名前の除外も当てて）`oz/`・`js/`・`test/` の 84 ファイルを行単位で確かめ、関数・クラス 301 件・メソッド 246 件・定数（`oz/`・`js/`）38 件がすべて直前に `/**` のコメントを持つ（外したものは上のとおり）。直す前の式（`\*?\s*`）では、JSDoc の無い4字下げのメソッド 36 行（`oz/src/Ui.js` 23 行、`test/` 13 行）に当たっていた。
*   **(3) `importの向き`**（開発資料1章の依存の向き＋憲法3章「依存は利用側 → エンジンだけ」「利用側から `oz/src/` を直接 import しない」＋要件5で足す `tools/` の向き）
    *   取り出す指定（コードの上で見つけ、指定の文字は元の文字列から読む）: `import … from '…'`（複数行を含む）、`import '…'`、`export … from '…'`、`import('…')`（動的 import。テンプレートリテラルなら `${` の前までを指定とし、前が空なら判定しない）。指定の `?` と `#` より後は除く。JSDoc の型注釈の `import('./Scene.js')` はコメントの中なので取り出さない。
    *   解決: `./`・`../` はファイルの場所から、`/` 始まりはルートから正規化する。`node:` 始まりはそのまま（`node:*` で照合）。それ以外は表 `RULES.IMPORT_MAP`（`index.html` の import map と同じ `{ 'oz': 'oz/index.js', 'assets/': 'assets/' }`。完全一致のキー、または `/` で終わるキーの前方一致）で置き換える。どれにも当たらなければ解決できない指定として違反にする。
    *   照合: 表 `RULES.DEPENDENCIES`（上から順に、import する側のパスに最初に合った行を使う）の `allow` のどれかに解決先が合えば合格。どの行にも合わないファイルは判定しない。表の中身:

        | import する側（from） | import してよい先（allow） |
        |---|---|
        | `js/**` | `oz/index.js`・`js/**`・`assets/**` |
        | `oz/index.js` | `oz/src/**` |
        | `oz/src/Engine.js` | `oz/src/**` |
        | `oz/src/Assets.js` | `oz/src/Sound.js` |
        | `oz/src/Ui*.js` | `oz/src/Ui*.js` |
        | `oz/src/**` | （なし） |
        | `test/**` | `oz/src/**`・`tools/**`・`node:*` |
        | `tools/**` | `tools/**`・`node:*` |
    *   `index.html`: `src="…"`・`href="…"` の値と、`<script type="importmap">` の JSON の `imports` の値を、先頭の `./`・`/` を除いてルートからのパスとし、表 `RULES.HTML_FORBIDDEN_REFS`（`test/**`・`tools/**`）に合えば違反。
    *   今のソース: すべての import が上の表に合う（全 import 文を確認済み。`js/scenes/FlightScene.js` の `assets/sprites/ship.js`、`test/Storage*.test.js` のクエリ付きの動的 import、`Ui.js` → `UiWindow`・`UiRenderer`、`Engine.js` → `Ui.js`・`CanvasCache.js` を含む）。
*   **(4) `責務の持ち主`**（開発資料2章の5行。対象は `oz/` と `js/` のコード。`test/` は対象にしない。持ち主のテストが偽の `localStorage` を変数名に使うため）
    *   `localStorage`: 語 `localStorage` を `oz/**`・`js/**` で使わない（`oz/src/Storage.js` を除く）。
    *   `AudioContext` の作成: 語 `AudioContext`・`webkitAudioContext` を `oz/**`・`js/**` で使わない（`oz/src/Sound.js` を除く）。`resume()` は検査しない（メソッド名が一般的で、呼ぶ相手が `AudioContext` かをコードから判定できない。先頭のコメントに書く）。
    *   URL の読み取り: `URLSearchParams`、`location.search`・`.href`・`.hash`・`.pathname`・`.host`・`.hostname`・`.origin`・`.port`・`.protocol`（前に `.` の無い `location`）、`window`・`document`・`globalThis`・`self` の `.location`、`document.URL`・`document.documentURI` を `oz/**`・`js/**` で使わない（`js/main.js` を除く）。ゲームの変数名 `location` の `.x` などに当たらないよう、プロパティ名を限る。
    *   `Storage` の呼び出し: 語 `Storage`（前に `.` が無く、`localStorage` の一部でないもの）を `oz/**`・`js/**` で使わない（`allowedIn`: 自分を定義する `oz/src/Storage.js`、再export に語が出る `oz/index.js`、持ち主の `js/scenes/soundSettings.js`）。表 `DEPENDENCIES` の `oz/src/Engine.js` → `oz/src/**` では Engine.js が Storage.js を import しても合格になるため、エンジンの側もこの語の検査で見る。
    *   `Sound` の音量・ミュートへの代入: `Sound.masterVolume`・`Sound.bgmVolume`・`Sound.seVolume` への代入（`=`・`+=` など。`==`・`===`・`=>` は除く）を `oz/**`・`js/**` で書かない（`allowedIn`: `oz/src/Sound.js`・`js/scenes/soundSettings.js`）。プロパティ名の一覧は表に置く。
    *   名前の値の直書き: 表 `RULES.NAMES.file`（`js/names.js`）のコードで、直前（空白を除く）が `:` の文字列リテラルの中身を「名前の値」として集める。`RULES.NAMES.scope`（`js/**`）の `js/names.js` 以外のファイルで、文字列リテラル（引用符のもの、または `${` を含まないテンプレートリテラル）の中身の全体が名前の値と一致したら違反（import・export の指定のリテラルは除く）。組み立てた文字列、`oz/`・`test/` は見ない。別の意味でたまたま同じ文字列を書いた場合も違反になる（5章の懸念事項）。
    *   今のソース: 合格する（`js/scenes/soundSettings.js` の `localStorage` はコメント、`js/scenes/devPanel.js` の `layer: 'ui'` はコメントの中、`devPanel.js`・`playDevPanel.js` の `Storage` はコメントの中、`oz/` の語 `Storage` は `oz/src/Storage.js`・`oz/index.js` のほかでは `oz/src/Engine.js` の先頭のコメントの中だけ、`Sound.bgmVolume` の読み取りは代入でない、`oz/src/Sound.js` の `'Sound.masterVolume'` などは文字列の中）。上の (4) の各行を、コメント・リテラルを除いたコードに当てて、`oz/`・`js/` の全ファイルで当たらないことを確認済み。
*   **(5) 憲法3章のうち機械的に判定できるもの**
    *   `利用側の基礎処理`: 語 `requestAnimationFrame`・`addEventListener`・`getContext` を `js/**` で使わない。今の `js/` には無い。
    *   `時間の取得`（ループと時間管理を担うモジュール ＝ `oz/src/GameLoop.js`・`oz/src/Time.js`）:
        *   `performance.now`・`Date.now`・引数の無い `new Date()`・`.timeStamp`（イベントの時刻）を `oz/**`・`js/**` で使わない（`GameLoop.js`・`Time.js` を除く）。`new Date(0)` のように引数のあるものは時刻の取得でないので対象外（`test/Storage.test.js` に例がある。`test/` はそもそも対象外）。
        *   `.currentTime` を `oz/**`・`js/**` で使わない（憲法の例外どおり `oz/src/Sound.js` を除く。`Sound` の中で予定時刻だけに使うか・公開しないかは判定しない）。
        *   `requestAnimationFrame`（コールバックの引数で時刻を受け取る）を `oz/**` で使わない（`GameLoop.js`・`Time.js` を除く）。`js/` は `利用側の基礎処理` で見るので、ここでは対象にしない（同じ行を2重に出さないため）。
    *   `windowへの追加`（`oz/**`・`js/**`）: `window.名前` への代入（前に `.`・識別子の文字が無い `window`。`=`・`+=`・`??=` など。`==`・`===`・`=>` は除く）、`window[…]` への代入、`Object.defineProperty(window,`・`Object.defineProperties(window,`・`Object.assign(window,`。`this.window.x = …`（`js/scenes/WindowScene.js` の窓）や `a.window.x = …` は前が `.` なので当たらない。`test/` は偽の window に値を置くことがあるので対象外。
    *   `入口の再export`（`RULES.REEXPORT_ONLY` ＝ `oz/index.js`）: コードから `export { … } from '…'`・`export * from '…'`・`export * as 名前 from '…'`（後ろの `;` を含む）をすべて除くと、空白しか残らないこと。
    *   足したもの（誤りなく判定できるため）:
        *   `サンプルの目印`（範囲は `RULES.SAMPLE_MARKERS` ＝ `js/**`、目印の文字は `RULES.SAMPLE_MARKER_TEXTS`）: 中身の全体が `SAMPLE_MARKER_TEXTS` の `whole`（`/* ozengine sample */`）・`begin`（`/* ozengine sample: begin */`）・`end`（`/* ozengine sample: end */`）と一致するコメントだけを目印として数える。目印の文字は `checkSampleMarkers(file, scan, markers)` の引数 `markers` で受け取り、`tools/checkSource.mjs` には書かない。ファイル全体の目印は責務定義の閉じる行の次の行にあること。範囲の目印は begin と end が交互に現れ（入れ子にしない）、最後に閉じていること。今の `js/` はすべて合う。
        *   `エンジンのDOM操作`（`oz/**`）: 語 `appendChild`・`insertBefore`・`replaceChild`・`insertAdjacentElement`・`insertAdjacentHTML`・`innerHTML`・`outerHTML` と、`document.body`・`document.write`・`document.writeln` を使わない（ページに要素を追加しない）。`document.createElement('canvas')`（ページに追加しない Canvas）は許す。今の `oz/` には無い。
        *   `テストのグローバル`（`test/**`。開発資料3章「`window` 以外のグローバルには代入しない」）: `globalThis.名前 = …`（名前が `window` のものを除く）を書かない。`Object.defineProperty(globalThis, '…')` の名前の判定はしない。今の `test/` には無い。
        *   `テストの置き場`（開発資料3章の名前と置き場）: `test/` の下の `.js`・`.mjs` は `test/<名前>.test.js`（`/^test\/[^/]+\.test\.js$/`）であること。`test/` の外（`oz/`・`js/`・`tools/`）のファイル名が `node --test` の既定のパターン（`*.test.{js,mjs,cjs}`・`*-test.*`・`*_test.*`・`test-*.*`・`test.{js,mjs,cjs}`）に合わないこと。
    *   足さなかったもの（先頭のコメントの「検査しないもの」に理由とともに書く）: フレームワーク・ビルドツールの導入（npm の import は `importの向き` で解決できない指定として出るが、導入の判断そのものは見ない）、ゲーム固有知識の混入（値の意味を判定できない）、公開APIと `oz/ENGINE_API.md` の同時更新、利用側の実装で `oz/src/` を読むこと、生成物の手編集（`assets/` を検査しない）、ロジックと描画の分離、Canvas 状態の保護（`save`・`restore` の対は関数・分岐をまたぐので数では判定できない）、先回り実装、外部ライブラリの承諾、責務定義を逸脱しないこと、決まりと手順をソースに書くこと、エンジンに入れないもの（開発資料1章）、各ファイルの責務定義に書いた個別の import の制限（例: `UiButton` は `UiSpec`・`UiMetrics`・`UiRect` だけ。開発資料の層の地図に無い細かい制限は表に入れない）、目印の部分を消しても起動できること、`package.json` を作らないこと（ルートのファイルは検査の対象に集めない）。
*   **(6) `開発資料の大きさ`・`開発資料の項目の長さ`**（ルートの `PROJECT_ARCHITECTURE.md` と分冊のそれぞれ）
    *   本文: 最初の `RULES.DOC_LIMITS.bodyStart`（`/^#{1,6}\s*1\.\s/`）に合う見出しの行から最後まで（見つからなければ全体）。冒頭の記載方針と注記はこれより前なので数えない。本文の始まりの見出しの形は `checkArchitectureDoc(file, limits)` の引数 `limits` で受け取り、`tools/checkDocs.mjs` には書かない。
    *   字数: 本文から改行（`\n`）を除いた文字列のコードポイント数（`Array.from(…).length`）。改行を数えないので CRLF・LF で変わらない。`RULES.DOC_LIMITS.maxChars`（5000）を超えたら、1章の見出しの行に違反を出す（中身に字数と上限を書く）。
    *   項目: ``` で囲んだ部分の外で、`/^\s*([*+-]|\d+\.)\s+/` に合う行（箇条）と `/^\s*\|/` に合う行（表の1行）が1つの項目の始まり。箇条の後に続く、空でなく・新しい項目・見出し（`#`）・``` ・`---` でない行は同じ箇条に含める（表の行は1行ずつ）。各行の前後の空白を除いてつないだ文字列のコードポイント数が `RULES.DOC_LIMITS.maxItemChars`（300）を超えたら、項目の始まりの行に違反を出す。
    *   今の資料: 本文 3,194 字（改行を除く）、最長の項目は 3章「自動テスト（`test/`）の名前と置き場」の 291 字（5章の懸念事項）。

### 要件3: 決まりの表と書き足す手順
*   `tools/check.mjs` に、凍結したオブジェクト `RULES` を1つだけ置き、プロジェクト固有の決まりはすべてここに書く。検査の処理（`checkFiles` と `tools/check*.mjs`）にファイル名・フォルダ名・語を散らして書かない。
*   `RULES` の項目（名前と形。値は要件1・2のとおり）:
    *   `SOURCE_ROOTS`: `['oz', 'js', 'test', 'tools']`、`SOURCE_EXTENSIONS`: `['.js', '.mjs']`、`HTML_FILES`: `['index.html']`、`DOC_FILE_PATTERN`: `/^PROJECT_ARCHITECTURE(_[^/]+)?\.md$/`
    *   `HEAD`: `{ marker: '責務:', maxLines: 3 }`（責務定義の印と行数の上限）
    *   `DOC_LIMITS`: `{ maxChars: 5000, maxItemChars: 300, bodyStart: /^#{1,6}\s*1\.\s/ }`（`bodyStart` は本文の始まりの見出しの形）
    *   `IMPORT_MAP`: `{ 'oz': 'oz/index.js', 'assets/': 'assets/' }`
    *   `DEPENDENCIES`: `[{ from: 'js/**', allow: ['oz/index.js', 'js/**', 'assets/**'] }, …]`（要件2 (3) の表の順）
    *   `HTML_FORBIDDEN_REFS`: `['test/**', 'tools/**']`
    *   `FORBIDDEN_TOKENS`: 行の配列。1行は `{ rule: string, scope: string[], allowedIn: string[], patterns: RegExp[], message: string }`。要件2の (4)（名前の値を除く）・(5) の `利用側の基礎処理`・`時間の取得`（3行）・`windowへの追加`・`エンジンのDOM操作`・`テストのグローバル` をそれぞれ1行にする。`patterns` は `JsScan.code` に `g` 付きで当てる正規表現で、語の境界は `(?<![\w$])`・`(?![\w$])` で書く（`\b` は `$` を語の文字として扱わないため）。
    *   `NAMES`: `{ file: 'js/names.js', scope: ['js/**'] }`
    *   `DOC_COMMENT_CONSTS`: `['oz/**', 'js/**', 'tools/**']`
    *   `SAMPLE_MARKERS`: `['js/**']`（目印を検査する範囲）、`SAMPLE_MARKER_TEXTS`: `{ whole: '/* ozengine sample */', begin: '/* ozengine sample: begin */', end: '/* ozengine sample: end */' }`（目印の文字）、`REEXPORT_ONLY`: `['oz/index.js']`
    *   `TEST_PLACEMENT`: `{ testGlob: 'test/**', testName: /^test\/[^/]+\.test\.js$/, runnerName: /(^|\/)([^/]+\.test\.[cm]?js|[^/]+[-_]test\.[^/]+|test-[^/]+|test\.[cm]?js)$/ }`
*   `tools/check.mjs` の先頭は、(a) 憲法3章の形の責務定義（3行以内の JSDoc）、(b) その直後に置く2つ目のブロックコメントの2つで構成する。(b) に書くもの:
    *   書き足す手順: 開発資料1章の依存の向き・フォルダを変えたら `DEPENDENCIES`・`HTML_FORBIDDEN_REFS`（検査の対象のフォルダを足すなら `SOURCE_ROOTS`）、2章の責務の持ち主を足す・移したら `FORBIDDEN_TOKENS` の `責務の持ち主` の行（名前の値の置き場なら `NAMES`）、憲法3章を変えたら `FORBIDDEN_TOKENS` の該当の行・`REEXPORT_ONLY` と「検査しないもの」（サンプルコードの目印の範囲を変えたら `SAMPLE_MARKERS`、目印の文字を変えたら `SAMPLE_MARKER_TEXTS`、責務定義の印・行数を変えたら `HEAD`）、ループと時間管理を担うモジュールを変えたら `時間の取得` の行の `allowedIn`、`index.html` の import map を変えたら `IMPORT_MAP`、大きさの目安・本文の始まりの見出しの形を変えたら `DOC_LIMITS`、自動テストの名前の規則を変えたら `TEST_PLACEMENT`。決まりを足した・変えたときは `test/check.test.js` に違反あり・なしのテストを足す。
    *   検査しないものとその理由（要件2の「足さなかったもの」と各検査の「対象にしないもの」、`resume()`、`test/` を責務の持ち主の対象にしない理由、テンプレートリテラルの `${}` の中と式だけの動的 import を見ないこと）。

### 要件4: 検査のスクリプトの自動テスト
*   `test/check.test.js` を作る。`tools/check.mjs` が export する `checkFiles` と `formatViolation` だけを通して確かめる（`tools/check*.mjs` の内部の関数を直接 import しない）。入力は `{ path, text }` の配列で、ファイルを書いたり作ったりしない（一時ファイルも使わない）。
*   補助関数（テストファイルの中に書く）: 正しい責務定義を付けた JS の文字列を行の配列から作る関数、特定の決まりの名前の違反だけを取り出す関数など。ソースの例は、テストファイル自身の検査（ドキュメントコメントの宣言の見つけ方など）を乱さないよう、行の配列を `'\n'` でつないで作る。
*   検査ごとに「違反を含む入力を違反とすること（決まりの名前・パス・行）」と「違反の無い入力を合格とすること」を確かめる。加えて、CRLF・BOM の入力で結果と行番号が変わらないこと、コメント・文字列の中の語を使っていることにしないこと、出力の形 `パス:行 決まりの名前: 中身` を確かめる。
*   `node --test`（引数なし）の結果が `fail 0` であること。import しただけでは検査が走らないこと（何も出力しない）も、`node --test` が普通に終わることで確かめられる。

### 要件5: 憲法と開発資料に書く
*   `PROJECT_CONSTITUTION.md` 1章の **検査コマンド** の行だけを `*   **検査コマンド:** \`node tools/check.mjs\`（リポジトリのルートで実行する）` に書き換える（今の括弧書きを消す）。
*   開発資料は最後の固定タスクで書く（下の「開発資料の更新予定」）。最後に `node tools/check.mjs` をリポジトリ全体で実行して合格を確かめる。

### 要件6: 今のソースで合格すること
*   計画の時点で、今の `oz/`・`js/`・`test/`・`index.html` と開発資料を、上の範囲で確かめた。違反になるものは見つかっていない（範囲を絞った箇所と理由は要件2の各項に書いた）。実装の途中で今のソースが違反になると分かったら、ソースは直さず、その決まりの判定を絞り、先頭のコメントの「検査しないもの」と本RESの5章に書く。

### 共通の型と関数の口（タスク1〜6が合わせる約束）
*   型（`tools/checkScan.mjs` に JSDoc の `@typedef` で書き、ほかのファイルは `import('./checkScan.mjs').名前` で参照する）:
    *   `SourceFile`: `{ path: string, text: string }`。`path` は `/` 区切りのルートからの相対パス、`text` は BOM を除き改行を `\n` にそろえたもの。
    *   `Violation`: `{ path: string, line: number, rule: string, message: string }`。`line` は1始まり。
    *   `CommentToken`: `{ start: number, end: number, line: number, text: string }`（`end` は含まない位置、`text` は区切りを含むコメント全体）。
    *   `LiteralToken`: `{ start: number, end: number, line: number, kind: 'quote' | 'template' | 'regex', value: string, hasExpr: boolean }`（`start` は開きの区切りの位置、`value` は区切りを除いた中身でエスケープは解かない、`hasExpr` はテンプレートリテラルに `${` があるか）。
    *   `JsScan`: `{ code: string, comments: CommentToken[], literals: LiteralToken[] }`（`code` は元と同じ長さで、コメントの全体とリテラルの中身を空白にしたもの。リテラルの区切りの文字と改行は残す）。
*   `tools/checkScan.mjs`: `scanJs(text) → JsScan`、`lineOf(text, index) → number`、`matchGlob(path, glob) → boolean`（`**` は `/` を含む任意の並び、`*` は `/` を含まない任意の並び、ほかは文字そのもの。全体が一致したら真）。
*   `tools/checkSource.mjs`: `checkHead(file, head)`（`head` は `RULES.HEAD`）、`checkDocComments(file, scan, { consts })`、`checkSampleMarkers(file, scan, markers)`（`markers` は `RULES.SAMPLE_MARKER_TEXTS`）、`checkReexportOnly(file, scan)`、`checkTestPlacement(paths, placement)`。いずれも `Violation[]` を返す。
*   `tools/checkDeps.mjs`: `extractImports(file, scan) → { specifier: string, line: number }[]`、`resolveSpecifier(fromPath, specifier, importMap) → string | null`、`checkImports(file, scan, allow, importMap) → Violation[]`、`checkHtmlRefs(file, forbidden) → Violation[]`。
*   `tools/checkTokens.mjs`: `checkForbiddenTokens(file, scan, row) → Violation[]`（`row` は `FORBIDDEN_TOKENS` の1行）、`collectNameValues(scan) → Set<string>`、`checkNameLiterals(file, scan, values, rule) → Violation[]`。
*   `tools/checkDocs.mjs`: `checkArchitectureDoc(file, limits) → Violation[]`（`limits` は `RULES.DOC_LIMITS`。`maxChars`・`maxItemChars`・`bodyStart` を使う）。
*   `tools/check.mjs`: `checkFiles(files: {path, text}[]) → Violation[]`（入口で BOM・改行をそろえ、`RULES` に従って各検査を当てはめ、パス・行の順に並べて返す。`js/names.js`・開発資料が入力に無ければ、その検査はしない）、`formatViolation(v) → string`。`RULES` を export するかは任意（テストは使わない）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./tools/` - 決まりの検査のスクリプト（新規。リポジトリの開発用で、`oz/`・`js/` の外に置き、ゲームの動きに関わらない）。`./test/` - 自動テスト（`test/check.test.js` を足す）。
*   **関連する論理クラス（モジュール）**:
    *   `tools/check.mjs` - 入口、決まりの表 `RULES`、`checkFiles`・`formatViolation`、ファイルの集め方、`main`
    *   `tools/checkScan.mjs` - `scanJs`・`lineOf`・`matchGlob` と共通の型
    *   `tools/checkSource.mjs` - 責務定義・ドキュメントコメント・サンプルの目印・入口の再export・テストの置き場
    *   `tools/checkDeps.mjs` - import の取り出し・解決・向きの照合、`index.html` の参照先
    *   `tools/checkTokens.mjs` - 決まった場所の外で使ってはいけない語、名前の値の直書き
    *   `tools/checkDocs.mjs` - 開発資料の大きさと項目の長さ
    *   `test/check.test.js` - `tools/check.mjs` の自動テスト

### 参照する責務
*   憲法1章: 検証コマンドは、変更した .js の `node --input-type=module --check < <ファイル>`（`.mjs` も同じ形で確かめる）と、ルートでの `node --test`（`fail 0` で合格）。検査コマンドは今「なし」（本作業で `node tools/check.mjs` にする）。
*   憲法3章（検査の根拠になる項目）: 依存は利用側 → エンジンだけ・エンジンから `js/`・`assets/` を import しない／公開APIは `oz/index.js` からのみ export し、`oz/index.js` には再export以外の処理を書かない・利用側から `oz/src/` を直接 import しない／`js/` に `requestAnimationFrame`・`addEventListener`・`getContext` を書かない／サンプルコードの目印（ファイル全体なら責務定義の直後に `/* ozengine sample */`、一部なら `/* ozengine sample: begin */`〜`/* ozengine sample: end */`）／生成物の手編集禁止（`assets/sprites/` の書き出しファイルは責務定義の対象外）／経過時間は最上位のループから引数で渡し、ループと時間管理を担うモジュール以外が `performance.now()` などで時間を取得しない（例外: `Sound` は音の予定時刻にだけ `AudioContext.currentTime` を使ってよく、その値を更新・描画に使ったり公開したりしない）／`window` にプロパティを追加しない／エンジンは渡された canvas の操作と入力・リサイズのイベント登録を除きページのDOMを操作せず、ページに要素を追加しない／すべてのソースファイルの最先頭行に責務定義を JSDoc で3行以内／クラス・関数・メソッド・データ構造に JSDoc／ファイルをまたぐ決まりと書き足す手順はソースに書く（手順は、その種類の一覧・表を持つファイルの先頭のコメント）／責務の持ち主の概念を持ち主のファイルの外で書かない。
*   開発資料1章（層の地図）: `oz/` はエンジン本体、`js/` はアプリのコード、`assets/` は素材、`test/` は自動テスト（`oz/` の外）。依存の向き: 利用側の `js/` → `oz/index.js`。`oz/src/` のうち `Engine`・UI 部品（`Ui*.js`）・`Assets` のほかは他のエンジンモジュールを import しない。UI 部品は UI 部品のファイルどうしだけ。例外: `Assets` → `Sound`。`test/` → `oz/src/`（相対パスで直接 import し、`oz/index.js` は import しない）。`oz/`・`js/`・`assets/`・`index.html` は `test/` を参照しない。
*   開発資料2章（責務の持ち主）: `localStorage` の読み書き → `oz/src/Storage.js` だけ／`AudioContext` の作成と再開 → `oz/src/Sound.js` だけ（ほかで作らず `resume()` を呼ばない）／名前（レイヤー・画像・音・キー）の値 → `js/names.js` だけ（ほかで直書きしない）／開発モードの判定（URL の `?debug`） → `js/main.js` だけ（ほかで URL を読まない）／保存（`Storage` の呼び出し）と、音量・ミュートの `Sound` への書き込み → `js/scenes/soundSettings.js` だけ（ほかで `Storage` を呼ばず、`Sound` の音量に代入しない）。
*   開発資料3章（自動テスト）: `package.json` を作らず標準モジュールだけ。名前は `test/<対象モジュール名>[.<観点>].test.js`。`test/` にテスト以外の `.js` を置かず、補助関数は各テストファイルの中。`node --test` の既定のパターンに合う名前を `test/` の外に付けない。対象のモジュールが export しているものだけを通して確かめ、テストのためにソースを変えない。`window` 以外のグローバルには代入しない。
*   開発資料冒頭: 大きさの目安は 5,000 字まで（分冊はそれぞれ。冒頭の記載方針と注記を除き、1章からの本文で数える）。
*   持ち主・時間のファイルの先頭の責務定義（抜粋）: `oz/src/Storage.js`「単一JSONの保存と読み込み…localStorage が使えないときのメモリ上での継続」、`oz/src/Sound.js`「音声バッファの保持、SE と BGM の再生、音量の管理、AudioContext の再開」、`oz/src/Time.js`「realDelta・gameTime・timeScale の管理と、固定ティックの蓄積」、`oz/src/GameLoop.js`「requestAnimationFrame による1フレームの処理順序の制御」、`oz/index.js`「エンジンの公開APIの再export（これ以外の処理は書かない）」、`js/names.js`「複数の場所で使う名前（レイヤー、画像、音、キー）の値だけを持つ置き場所」、`js/main.js`「Engine.start の呼び出しと、開発モードの指定（URL の ?debug）…」、`js/scenes/soundSettings.js`「土台の音の設定の保存と、Sound への反映。土台で Storage を扱うのはこのファイルだけ」。
*   REQ の制約: `tools/` のファイルも責務定義とドキュメントコメントの義務に従い、`oz/`・`js/` のモジュールを import しない。`oz/`・`js/`・`assets/`・`index.html`・既存の `test/` のファイルは変えない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章「層の地図」のツリーの `test/` の行の次に `├── tools/                  # 決まりの検査のスクリプト（入口は tools/check.mjs）` を足す（フォルダの追加）。
*   1章「依存の向き」: `test/` の箇条を「`test/` → `oz/src/`（相対パスで直接 import し、`oz/index.js` は import しない）と `tools/`。」にし、`oz/`・`js/`・`assets/`・`index.html` が参照しないものに `tools/` を加える。箇条を1つ足し「`tools/` は Node.js の標準モジュールと `tools/` の中だけを import する（`oz/`・`js/` は文字として読むだけ）。」と書く（import の向きの追加）。
*   3章「ソースの引き方」: 責務定義を並べるコマンドの `git ls-files` に `'tools/*.mjs'` を足す。「自動テスト（`test/`）の実行環境」の箇条を、`tools/` も同じ（`package.json` を作らず標準モジュールだけ）と分かる形にする。箇条を1つ足し「**決まりの検査**：`node tools/check.mjs`。検査する決まりの表と、層の地図・責務の持ち主・憲法3章を変えたときに直す所は `tools/check.mjs` の先頭にある。」と書く。
*   3章「自動テスト（`test/`）の名前と置き場」の箇条（今 291 字。上限 300 字まで 9 字）には1字も書き足さない。`tools/` に関わること（`tools/` のファイル名が `node --test` の既定のパターンに合わないこと、`tools/` も標準モジュールだけを使うことなど）を書く必要があれば、この箇条の外に書く：実行環境のことは「自動テスト（`test/`）の実行環境」の箇条（今 84 字）に、それ以外は新しい箇条（例「**決まりの検査**：…」の箇条、または「**`tools/` の名前**：…」のような別の箇条）に分ける。今の規則のままで `tools/` にも当てはまる（「`test/` の外のファイルに付けない」は `tools/` を含む）ので、この箇条を書き換える必要は無い。
*   各箇条は 300 字以下、本文は 5,000 字以下に収める（反映後に `node tools/check.mjs` で確かめる。今の最長は上の 291 字、次が「ファイルの一覧と責務」の 205 字で、`'tools/*.mjs'` を足しても 300 字に収まる）。

## 3. タスクリスト
*   [x] タスク1: JS のソースの切り分けと共通の口（`tools/checkScan.mjs`）
    *   **監査** : あり（新しい仕組み。字句の切り分けの誤りが全検査の誤検出につながる）
    *   **対象ファイル** :
        *   `./tools/checkScan.mjs` :（新規）
    *   **作業内容** :
        *   先頭に責務定義（3行以内の JSDoc）を書き、2章「共通の型と関数の口」の型（`SourceFile`・`Violation`・`CommentToken`・`LiteralToken`・`JsScan`）を `@typedef` で書く。
        *   `scanJs(text)` を作る。1文字ずつ進め、`//` の行コメント、`/* */` のブロックコメント、`'`・`"` の文字列（`\` のエスケープ）、`` ` `` のテンプレートリテラル（`${` から対応する `}` までは中括弧の深さと入れ子の文字列・テンプレートを数えて飛ばし、全体をテンプレートの中身として扱う。`hasExpr` を立てる）、正規表現リテラル（直前のコードの空白でない文字が無い、または `( , = : [ ! & | ? { } ; + - * % < > ~ ^` のどれか、または直前の語が `return`・`typeof`・`instanceof`・`in`・`of`・`new`・`delete`・`void`・`throw`・`case`・`do`・`else`・`yield`・`await` のときに `/` を正規表現の始まりとする。`[…]` の中の `/` と `\` のエスケープを扱い、閉じた後のフラグも含める）を見分ける。`code` は元と同じ長さで、コメントの全体とリテラルの中身を空白にし（区切りの文字と改行は残す）、`comments`・`literals` に位置・行・中身を記録する。
        *   `lineOf(text, index)`（1始まりの行番号）と `matchGlob(path, glob)` を作る。
        *   すべての関数に JSDoc（引数・戻り値・責務）を書き、正規表現リテラルの判定の決め方（判定できない書き方があること）をドキュメントコメントに書く。
        *   `node --input-type=module --check < tools/checkScan.mjs` と `node --test`（`fail 0`）で確かめる。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、本RESの「4. 詳細作業内容」のタスク1を記載する。開発資料に影響が出る場合は、資料本体は直さず『開発資料の更新予定』欄に追記する。
*   [x] タスク2: ファイルの書き方と置き場の検査（`tools/checkSource.mjs`）
    *   **監査** : あり（新しい仕組み。今のソースを違反と誤判定しない範囲の決め方を含む）
    *   **対象ファイル** :
        *   `./tools/checkSource.mjs` :（新規）
    *   **作業内容** :
        *   先頭に責務定義を書く。`./checkScan.mjs` だけを import する（`lineOf`・`matchGlob` と型）。
        *   `checkHead(file, head)`（決まりの名前 `責務定義`。`head` は `{ marker, maxLines }`）、`checkDocComments(file, scan, { consts })`（`ドキュメントコメント`。メソッドの式は 2章 要件2 (2) の `^ {2}(?! )…(\*\s*)?…` の形どおりに書き、4字下げ以上の行に当たらないようにする）、`checkSampleMarkers(file, scan, markers)`（`サンプルの目印`。`markers` は `{ whole, begin, end }`）、`checkReexportOnly(file, scan)`（`入口の再export`）、`checkTestPlacement(paths, placement)`（`テストの置き場`）を、2章 要件2の (1)・(2)・(5) の判定のしかたどおりに作る。対象の宣言は `scan.code` の行で見つけ、直前のコメントは `scan.comments` から探す。サンプルの目印は `scan.comments` の中身で見る。ファイル名・フォルダ名・責務定義の印（`責務:`）と行数・目印の文字などのプロジェクトの知識は持たず、範囲と値は呼ぶ側（`check.mjs` の `RULES`）から引数で受け取る。
        *   各関数のドキュメントコメントに、判定の範囲と対象にしない書き方（2章 要件2の「対象にしないもの」）を書く。
        *   `node --input-type=module --check < tools/checkSource.mjs` と `node --test`（`fail 0`）で確かめる。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、本RESの「4. 詳細作業内容」のタスク2を記載する。開発資料に影響が出る場合は、資料本体は直さず『開発資料の更新予定』欄に追記する。
*   [x] タスク3: import の向きの検査（`tools/checkDeps.mjs`）
    *   **監査** : あり（新しい仕組み。指定の取り出しと解決の規則）
    *   **対象ファイル** :
        *   `./tools/checkDeps.mjs` :（新規）
    *   **作業内容** :
        *   先頭に責務定義を書く。`./checkScan.mjs` と `node:path`（`posix` の正規化）だけを import する。
        *   `extractImports(file, scan)`、`resolveSpecifier(fromPath, specifier, importMap)`、`checkImports(file, scan, allow, importMap)`（決まりの名前 `importの向き`。中身に解決先と許される先を書く。解決できない指定も違反）、`checkHtmlRefs(file, forbidden)`（`importの向き`）を、2章 要件2の (3) どおりに作る。キーワードはコード（`scan.code`）の上で見つけ、指定の文字は開きの区切りの位置に始まる `scan.literals` から読む（文字列の中の `import` を取り出さないため）。
        *   各関数に JSDoc を書き、判定しない指定（式だけの動的 import、テンプレートの `${}` の後ろ）をドキュメントコメントに書く。
        *   `node --input-type=module --check < tools/checkDeps.mjs` と `node --test`（`fail 0`）で確かめる。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、本RESの「4. 詳細作業内容」のタスク3を記載する。開発資料に影響が出る場合は、資料本体は直さず『開発資料の更新予定』欄に追記する。
*   [x] タスク4: 語の検査（`tools/checkTokens.mjs`）
    *   **監査** : あり（新しい仕組み。責務の持ち主の判定）
    *   **対象ファイル** :
        *   `./tools/checkTokens.mjs` :（新規）
    *   **作業内容** :
        *   先頭に責務定義を書く。`./checkScan.mjs` だけを import する。
        *   `checkForbiddenTokens(file, scan, row)`（`row.patterns` を `scan.code` に当て、当たった位置の行に `row.rule`・`row.message` の違反を出す。当てる正規表現は `g` 付きの写しを作って使い、表の正規表現の状態を変えない）、`collectNameValues(scan)`、`checkNameLiterals(file, scan, values, rule)`（中身に一致した値を書く）を、2章 要件2の (4) どおりに作る。語の一覧・ファイル名は持たない（表から受け取る）。
        *   各関数に JSDoc を書く。名前の値の判定の範囲（文字列リテラルの全体の一致だけ、import の指定は除く）をドキュメントコメントに書く。
        *   `node --input-type=module --check < tools/checkTokens.mjs` と `node --test`（`fail 0`）で確かめる。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、本RESの「4. 詳細作業内容」のタスク4を記載する。開発資料に影響が出る場合は、資料本体は直さず『開発資料の更新予定』欄に追記する。
*   [x] タスク5: 開発資料の大きさの検査（`tools/checkDocs.mjs`）
    *   **監査** : あり（新しい仕組み。本文と項目の数え方）
    *   **対象ファイル** :
        *   `./tools/checkDocs.mjs` :（新規）
    *   **作業内容** :
        *   先頭に責務定義を書く。`./checkScan.mjs` の型だけを参照する（import が要らなければ import しない）。
        *   `checkArchitectureDoc(file, limits)`（決まりの名前 `開発資料の大きさ`・`開発資料の項目の長さ`。`limits` は `{ maxChars, maxItemChars, bodyStart }`）を、2章 要件2の (6) どおりに作る。本文の始まりの見出しの形（`bodyStart`）・上限の字数はモジュールに書かず、引数から受け取る。中身に字数と上限を書く。
        *   JSDoc に本文の始まり・字数の数え方（改行を除いたコードポイント数）・項目の決め方を書く。
        *   `node --input-type=module --check < tools/checkDocs.mjs` と `node --test`（`fail 0`）で確かめる。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、本RESの「4. 詳細作業内容」のタスク5を記載する。開発資料に影響が出る場合は、資料本体は直さず『開発資料の更新予定』欄に追記する。
*   [x] タスク6: 入口・決まりの表・ファイルの集め方（`tools/check.mjs`）
    *   **監査** : あり（新しい仕組み。プロジェクト固有の決まりの表と、各検査の当てはめ方）
    *   **対象ファイル** :
        *   `./tools/check.mjs` :（新規）
        *   `./tools/checkScan.mjs`・`./tools/checkSource.mjs`・`./tools/checkDeps.mjs`・`./tools/checkTokens.mjs`・`./tools/checkDocs.mjs` :（条件付きの更新。リポジトリ全体に `node tools/check.mjs` を初めて走らせたときに、`tools/check*.mjs` 自身の違反（責務定義・ドキュメントコメントの漏れなど）か、検査のモジュールの判定の誤り（今のソースを違反と誤って判定する・本RESの判定のしかたと違う）が見つかり、それを直す場合に限る。口（2章「共通の型と関数の口」）は変えない）
    *   **作業内容** :
        *   先頭に責務定義（3行以内）を書き、その直後のブロックコメントに、2章 要件3の「書き足す手順」と「検査しないものとその理由」を書く。
        *   凍結した `RULES` を2章 要件2・3の値で1か所に書く（`FORBIDDEN_TOKENS` は要件2 (4)・(5) の各行。各行の `message` は持ち主・許される場所が分かる文にする。`HEAD`・`SAMPLE_MARKER_TEXTS`・`DOC_LIMITS.bodyStart` も含める）。
        *   `checkFiles(files)` を作る: 入口で BOM と改行をそろえ、`.js`・`.mjs` は1回だけ `scanJs` し、`checkHead`（全ファイル。`HEAD` を渡す）、`checkDocComments`（全 JS。`consts` は `DOC_COMMENT_CONSTS` に合うとき真）、`checkSampleMarkers`（`SAMPLE_MARKERS` に合うファイル。`SAMPLE_MARKER_TEXTS` を渡す）、`checkReexportOnly`（`REEXPORT_ONLY`）、`checkImports`（`DEPENDENCIES` の最初に合った行の `allow`）、`checkHtmlRefs`（`HTML_FILES`）、`checkForbiddenTokens`（`scope` に合い `allowedIn` に合わないファイル）、`checkNameLiterals`（入力に `NAMES.file` があるとき、`NAMES.scope` の `NAMES.file` 以外）、`checkTestPlacement`（全パス）、`checkArchitectureDoc`（`DOC_FILE_PATTERN` に合うルートのファイル。`DOC_LIMITS` を渡す）を当て、パス・行の順に並べて返す。`formatViolation(v)` は `パス:行 決まりの名前: 中身` を返す。
        *   作業ツリーからファイルを集める関数（2章 要件1の対象。`node:fs` の `readdirSync`・`readFileSync`）と `main`（出力・終了コード）を作り、2章 要件1の「直接実行の判定」のときだけ `main` を呼ぶ。
        *   すべての関数・`RULES` に JSDoc を書く。
        *   `node --input-type=module --check < tools/check.mjs`、ルートで `node tools/check.mjs`（`check: OK（… ファイル）` が出て終了コード 0）、Git Bash と PowerShell の両方で同じ結果になること、数秒で終わること、`node --test`（`fail 0`）を確かめる。
        *   `node tools/check.mjs` で違反が出たときの扱い（今の `oz/`・`js/`・`test/`・`index.html`・開発資料は直さない）:
            *   違反の場所が `tools/check*.mjs` 自身で、そのファイルの書き漏れ（責務定義・JSDoc など）なら、そのファイルを直す（対象ファイルの条件付きの更新）。
            *   検査のモジュールの判定が本RES 2章の判定のしかたと違って誤った違反を出しているなら、本RESのとおりに直す（条件付きの更新）。
            *   本RES 2章の判定のしかたどおりでも今のソースが違反になるなら、`RULES` の範囲（`scope`・`allowedIn` など）で判定を絞るか、その決まりを検査しないものにし、先頭のコメントの「検査しないもの」と本RESの5章に書く。表で絞れず、検査のモジュールの判定そのものを変える必要があるときは、実装を止めて本RESの5章に記録し、最終報告で質問する。
            *   どの場合も、直したファイル・理由を「4. 詳細作業内容」のタスク6に書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、本RESの「4. 詳細作業内容」のタスク6を記載する。開発資料に影響が出る場合は、資料本体は直さず『開発資料の更新予定』欄に追記する。
*   [x] タスク7: 自動テストの前半（`test/check.test.js` を作る。書き方と置き場・開発資料）
    *   **監査** : あり（新しいテスト。検査が働いていることの確かめ方）
    *   **対象ファイル** :
        *   `./test/check.test.js` :（新規）
        *   `./tools/check.mjs`・`./tools/checkScan.mjs`・`./tools/checkSource.mjs`・`./tools/checkDeps.mjs`・`./tools/checkTokens.mjs`・`./tools/checkDocs.mjs` :（条件付きの更新。このタスクで `node --test` が `fail 0` にならない、または `node tools/check.mjs` が合格しないときに、作業内容の「扱い」のとおりに直す次の場合に限る：検査のモジュールの判定が本RES 2章の判定のしかたと違う（誤った違反を出す・違反を見逃す）と分かり、それを本RESのとおりに直す場合と、2章のとおりでも違反になるものを `tools/check.mjs` の `RULES` の範囲で絞り、先頭のコメントの「検査しないもの」に書く場合。口（2章「共通の型と関数の口」）は変えない）
    *   **作業内容** :
        *   先頭に責務定義を書き、`node:test`・`node:assert/strict`・`../tools/check.mjs`（`checkFiles`・`formatViolation`）だけを import する。補助関数（正しい責務定義を付けた JS の文字列を行の配列から作る関数、決まりの名前で違反を取り出す関数）をこのファイルの中に JSDoc 付きで書く。
        *   次の検査それぞれに、違反を含む入力を違反とすること（決まりの名前・パス・行）と、違反の無い入力を合格とすることのテストを書く: `責務定義`（JS: `@fileoverview` あり・なしで合格／1行目が `/**` でない・中身が4行・`責務:` が無いと違反。HTML: 1行目のコメントで合格／`<!DOCTYPE html>` が先だと違反）、`ドキュメントコメント`（関数・クラス・メソッド・データ構造の定数が `/**` 付きで合格／無い・`/* */` だけだと違反／2字下げのジェネレータのメソッド（`  *gen() {`・`  * gen() {`）も JSDoc が無いと違反／4字下げのメソッド（関数の中で返すオブジェクトや入れ子のオブジェクトリテラルの `    addButton(spec) {` など）は JSDoc が無くても対象にしない（違反にならない）／文字列の中の `function` 宣言らしい行は対象にしない／`test/` の定数は対象にしない）、`サンプルの目印`（正しい形で合格／end が無い・begin が無い・ファイル全体の目印が責務定義の直後でないと違反）、`入口の再export`（再exportだけで合格／`const` があると違反）、`テストの置き場`（`test/x.test.js` で合格／`test/helper.js`・`js/x.test.js`・`tools/test.mjs` は違反）、`開発資料の大きさ`・`開発資料の項目の長さ`（ちょうど上限で合格／1字超えると違反／冒頭の記載方針は数えない／表の1行も項目として数える／分冊も検査する）。
        *   共通の確かめ: CRLF・BOM の入力で結果と行番号が LF と同じこと、`formatViolation` の形、結果がパス・行の順に並ぶこと。
        *   `node --input-type=module --check < test/check.test.js`、`node --test`（`fail 0`）、`node tools/check.mjs`（合格）を確かめる。
        *   `node --test` が `fail 0` にならない、または `node tools/check.mjs` が合格しないときの扱い:
            *   テストの期待値は本RES 2章の判定のしかたに合わせて書き、検査のモジュールの誤った動きに合わせて変えない（期待値を直してよいのは、テスト自身が本RES 2章と違う期待値を書いていた場合だけ）。
            *   `node tools/check.mjs` の違反が `test/check.test.js` 自身の書き漏れ（責務定義・JSDoc）なら、テストファイルを直す。
            *   検査のモジュールが本RES 2章の判定のしかたと違う判定をしているなら（`node --test` の失敗でも、`node tools/check.mjs` が `test/check.test.js` などに出す誤った違反でも。例: 字句の切り分けの誤りで、テストファイルの文字列・テンプレートリテラルの中を語やコードとみなす）、本RESのとおりにモジュールを直す（対象ファイルの条件付きの更新。口は変えない）。直したファイルは `node --input-type=module --check < <ファイル>` で確かめ、`node tools/check.mjs` が今のソースで合格することも確かめる。
            *   本RES 2章の判定のしかたどおりでも `node tools/check.mjs` が違反を出す（テストファイルの書き漏れでない）なら、タスク6と同じく、`RULES` の範囲（`scope`・`allowedIn` など）で判定を絞るか、その決まりを検査しないものにし、`tools/check.mjs` の先頭のコメントの「検査しないもの」と本RESの5章に書く。表で絞れず、検査のモジュールの判定そのものを変える必要があるときは、実装を止めて本RESの5章に記録し、最終報告で質問する。
            *   本RES 2章の判定のしかたそのものを変える必要があるとき（2章のとおりに直すと今のソースが違反になる、2章の書き方では判定が決まらないなど）は、実装を止めて本RESの5章に記録し、最終報告で質問する。
            *   どの場合も、直したファイル・理由を「4. 詳細作業内容」のタスク7に書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、本RESの「4. 詳細作業内容」のタスク7を記載する。開発資料に影響が出る場合は、資料本体は直さず『開発資料の更新予定』欄に追記する。
*   [x] タスク8: 自動テストの後半（`test/check.test.js` に足す。import の向き・語の検査）
    *   **監査** : あり（新しいテスト。責務の持ち主と import の向きの確かめ方）
    *   **対象ファイル** :
        *   `./test/check.test.js` :（更新。タスク7のテストと補助関数は変えずに足す）
        *   `./tools/check.mjs`・`./tools/checkScan.mjs`・`./tools/checkSource.mjs`・`./tools/checkDeps.mjs`・`./tools/checkTokens.mjs`・`./tools/checkDocs.mjs` :（条件付きの更新。このタスクで `node --test` が `fail 0` にならない、または `node tools/check.mjs` が合格しないときに、作業内容の「扱い」のとおりに直す次の場合に限る：検査のモジュールの判定が本RES 2章の判定のしかたと違う（誤った違反を出す・違反を見逃す）と分かり、それを本RESのとおりに直す場合と、2章のとおりでも違反になるものを `tools/check.mjs` の `RULES` の範囲で絞り、先頭のコメントの「検査しないもの」に書く場合。口（2章「共通の型と関数の口」）は変えない）
    *   **作業内容** :
        *   `importの向き`: `js/` → `'oz'`・`'./names.js'`・`'assets/sprites/x.js'` で合格／`js/` → `'../../oz/src/Engine.js'`・`'node:fs'`・知らない裸の指定は違反／`oz/src/Time.js` → `'./Scene.js'` は違反／`oz/src/UiButton.js` → `'./UiRect.js'` で合格、`'./Engine.js'` は違反／`oz/src/Assets.js` → `'./Sound.js'` で合格、`'./Time.js'` は違反／`oz/src/Engine.js` → `'./Ui.js'` で合格／`test/` → `'../oz/src/Time.js'`・`'../tools/check.mjs'`・`'node:test'` で合格、`'../oz/index.js'` は違反／`tools/` → `'../oz/index.js'` は違反／`oz/` → `test/` は違反／複数行の import、クエリ付きのテンプレートの動的 import、JSDoc の `import('./Scene.js')` と文字列の中の `import … from` は取り出さないこと／`index.html` の `src` が `test/` を指すと違反。
        *   `責務の持ち主`: `localStorage`（`js/` で違反、`oz/src/Storage.js` で合格、コメント・文字列の中と `test/` は合格）、`AudioContext`（`js/`・`oz/src/Assets.js` で違反、`oz/src/Sound.js` で合格）、URL（`js/scenes/x.js` の `location.search`・`URLSearchParams` は違反、`js/main.js` で合格、変数 `location.x` は合格）、`Storage`（`js/scenes/x.js`・`oz/src/Engine.js` の `Storage.open(…)` で違反、`js/scenes/soundSettings.js`・`oz/src/Storage.js` と `oz/index.js` の `export { Storage } from './src/Storage.js';` で合格、`localStorage` は `Storage` の違反にしない）、`Sound` の音量（`js/scenes/x.js`・`oz/src/Engine.js` の `Sound.bgmVolume = 1` は違反、`oz/src/Sound.js`・`js/scenes/soundSettings.js` で合格、読み取りと `===` は合格）、名前の値（`js/names.js` にある `'ArrowLeft'` を `js/scenes/x.js` に書くと違反、`KEY.left` は合格、`js/names.js` が入力に無ければ判定しない）。
        *   `利用側の基礎処理`（`js/` の `addEventListener` は違反、`oz/src/Input.js` は合格）、`時間の取得`（`js/`・`oz/src/Engine.js` の `performance.now()`・`Date.now()`・`new Date()` は違反、`oz/src/GameLoop.js` で合格、`new Date(0)` は合格、`.currentTime` は `oz/src/Sound.js` で合格・ほかで違反、`oz/src/Engine.js` の `requestAnimationFrame` は違反）、`windowへの追加`（`window.foo = 1`・`Object.assign(window, …)` は違反、`window.foo === 1`・`this.window.x = 1` は合格）、`エンジンのDOM操作`（`oz/` の `appendChild` は違反、`js/` は対象外）、`テストのグローバル`（`test/` の `globalThis.foo = 1` は違反、`globalThis.window = …` は合格）。
        *   `node --input-type=module --check < test/check.test.js`、`node --test`（`fail 0`）、`node tools/check.mjs`（合格）を確かめる。
        *   `node --test` が `fail 0` にならない、または `node tools/check.mjs` が合格しないときの扱い:
            *   テストの期待値は本RES 2章の判定のしかたに合わせて書き、検査のモジュールの誤った動きに合わせて変えない（期待値を直してよいのは、テスト自身が本RES 2章と違う期待値を書いていた場合だけ）。
            *   `node tools/check.mjs` の違反が `test/check.test.js` 自身の書き漏れ（責務定義・JSDoc）なら、テストファイルを直す。
            *   検査のモジュールが本RES 2章の判定のしかたと違う判定をしているなら（`node --test` の失敗でも、`node tools/check.mjs` が `test/check.test.js` などに出す誤った違反でも。例: 字句の切り分けの誤りで、テストファイルの文字列・テンプレートリテラルの中を語やコードとみなす）、本RESのとおりにモジュールを直す（対象ファイルの条件付きの更新。口は変えない）。直したファイルは `node --input-type=module --check < <ファイル>` で確かめ、`node tools/check.mjs` が今のソースで合格することも確かめる。
            *   本RES 2章の判定のしかたどおりでも `node tools/check.mjs` が違反を出す（テストファイルの書き漏れでない）なら、タスク6と同じく、`RULES` の範囲（`scope`・`allowedIn` など）で判定を絞るか、その決まりを検査しないものにし、`tools/check.mjs` の先頭のコメントの「検査しないもの」と本RESの5章に書く。表で絞れず、検査のモジュールの判定そのものを変える必要があるときは、実装を止めて本RESの5章に記録し、最終報告で質問する。
            *   本RES 2章の判定のしかたそのものを変える必要があるとき（2章のとおりに直すと今のソースが違反になる、2章の書き方では判定が決まらないなど）は、実装を止めて本RESの5章に記録し、最終報告で質問する。
            *   どの場合も、直したファイル・理由を「4. 詳細作業内容」のタスク8に書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、本RESの「4. 詳細作業内容」のタスク8を記載する。開発資料に影響が出る場合は、資料本体は直さず『開発資料の更新予定』欄に追記する。
*   [x] タスク9: 憲法の検査コマンドを書き換える
    *   **監査** : なし（決まった文字の書き換え1行だけ）
    *   **対象ファイル** :
        *   `./PROJECT_CONSTITUTION.md` :（更新。1章の **検査コマンド** の行だけ）
    *   **作業内容** :
        *   1章の **検査コマンド** の行を `*   **検査コマンド:** \`node tools/check.mjs\`（リポジトリのルートで実行する）` に書き換える。今の括弧書き（「まだ `tools/` に無い」「なし」の間の扱い）を消し、ほかの行は変えない。
        *   `node tools/check.mjs`（合格）を確かめる。
        *   コードの変更は無いので JSDoc の確認は不要であることを記録する。
        *   タスク完了後、本RESの「4. 詳細作業内容」のタスク9を記載する。開発資料に影響が出る場合は、資料本体は直さず『開発資料の更新予定』欄に追記する。
*   [x] タスク10: 開発資料への反映と全体の検査（最終固定タスク）
    *   **監査** : なし（資料の反映と確かめ）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確認し、開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する。反映は資料冒頭の記載方針に従い、層の地図・責務の持ち主・ソースの引き方が変わるところだけ、今の形を書く（ファイルの責務・決まり・手順はソースのコメントに書き、Phaseの番号・経緯は書かない）。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止であるが、この最終タスクのみ明示的な例外とする。
        *   3章「自動テスト（`test/`）の名前と置き場」の箇条（今 291 字）には書き足さない。書き足すことが出たら、2章「開発資料の更新予定」のとおり、実行環境の箇条か新しい箇条に分けて書く（1つの箇条を 300 字以下に保つ）。
        *   反映後、ルートで `node tools/check.mjs` を実行し、資料を書き直した後のリポジトリ全体で合格すること（本文 5,000 字以下・各項目 300 字以下を含む）と、`node --test`（`fail 0`）を確かめる。
        *   タスク完了後、本RESの「4. 詳細作業内容」のタスク10を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: JS のソースの切り分けと共通の口（`tools/checkScan.mjs`）
*   **作業内容** :
    *   `tools/checkScan.mjs` を新規作成。責務定義（2行）と、型 `SourceFile`・`Violation`・`CommentToken`・`LiteralToken`・`JsScan` の `@typedef`、`scanJs`・`lineOf`・`matchGlob` を export。内部の補助関数（`isWordChar`・`findQuoteClose`・`findExprClose`・`findTemplateClose`・`findRegexClose`）にも JSDoc を付けた。
    *   `scanJs`: 1文字ずつ進め、行コメント・ブロックコメント・引用符の文字列（閉じる前に改行で止める）・テンプレートリテラル（`${}` は深さと入れ子の引用符・テンプレート・コメントを数えて飛ばす）・正規表現リテラルを見分ける。`code` は元と同じ長さで、コメント全体とリテラルの中身を空白にし、区切りと改行は残す。正規表現の `LiteralToken.end` はフラグを含み、`value` は区切りとフラグを除く中身（フラグも `code` では空白にした）。正規表現の判定の決め方と判定できない書き方（`)` の直後、`++`/`--` の直後、`${}` の中の正規表現）は `scanJs` の JSDoc に書いた。
    *   確認: `node --input-type=module --check < tools/checkScan.mjs` 成功、`node --test` は `fail 0`（514 件）。`oz/`・`js/`・`test/` の全 `.js` に `scanJs` を当て、`code` の長さが元と同じことを確かめた。ネストしたテンプレート・`[/]` を含む正規表現・`a / b / c` の割り算も手で確かめた。
    *   監査の修正: (1) 引用符の文字列の中の行継続（`\` の直後の改行）で行番号がずれる不具合を、引用符の分岐に `countLines(i, end)` を足して直した（入力 `const s = 'a\<LF>b';<LF>// c<LF>/* d */<LF>` で comments の行が `[3, 4]`）。(2) `scanJs` の JSDoc の「判定できず誤る書き方」に ASI（前の行が識別子で終わり次の行の先頭が正規表現）を足した。`oz/`・`js/`・`test/`・`tools/` の全 85 ファイルで `code` の長さが元と同じ、`--check` 成功、`node --test` は fail 0（514 件）。

### タスク2: ファイルの書き方と置き場の検査（`tools/checkSource.mjs`）
*   **作業内容** :
    *   `tools/checkSource.mjs` を新規作成。`./checkScan.mjs`（`lineOf`・`matchGlob`）だけを import。`checkHead`・`checkDocComments`・`checkSampleMarkers`・`checkReexportOnly`・`checkTestPlacement` を export し、各 JSDoc に判定の範囲と対象にしないものを書いた。ファイル名・印・目印の文字は引数で受け取る（決まりの名前の文字列だけはこのファイルの定数）。
    *   `checkDocComments` の第3引数 `{ consts }` は真偽値（0字下げの const・let を対象にするか。範囲の判定は呼ぶ側が `RULES.DOC_COMMENT_CONSTS` で行う）。メソッドの式は 2章どおりの `^ {2}(?! )…(\*\s*)?…`。const の式は、初期値が `{`・`[`・`Object.freeze(`・`function`・`async function`・アロー関数（`async` 付き含む）。
    *   `checkSampleMarkers` は、目印が1つも無いファイルは違反にしない。whole は責務定義（先頭のコメントが位置0から始まる `/**`）の閉じる行の次の行になければ違反。`checkTestPlacement` の行番号は 1。
    *   確認: `node --input-type=module --check < tools/checkSource.mjs` 成功。仮のスクリプトで、`oz/`・`js/`・`test/`・`tools/` の `.js`・`.mjs` と `index.html` の 87 ファイルに 5つの検査を2章の範囲どおりに当て、違反 0 件（`tools/checkSource.mjs` 自身を含む）。違反を含む小さな入力で、責務定義・ドキュメントコメント（関数・クラス・メソッド・const。4字下げのメソッドは当たらない）・サンプルの目印（閉じていない begin）・入口の再export が違反になることも確かめた。`node --test` は fail 0（514 件）。
    *   監査の修正: (1) `RE_TOP_CONST` のアロー関数の枝の括弧の中身を `.*` から `[^()]*` に変えた（`const a = (b + c) || d.map((x) => x);` が違反にならない）。(2) `checkTestPlacement` の違反の中身から `<名前>.test.js` の直書きを除き、「テストの名前の規則（testName）に合いません」にした。(3) 実装統括AIの指示により、メソッドの式 `RE_METHOD` の引数の部分を `\([^)]*\)` から `\([^()]*\)` に絞った（2章の式から安全側に絞った。2章は書き換えない）。`setTimeout(function () {`・`it('x', function () {` のような2字下げの呼び出しに当たらない。漏れるのは引数の括弧の中に括弧を含むメソッド・アロー関数（既定値に括弧を含む書き方）で、`checkDocComments` の JSDoc の「対象にしないもの」に足した。確認: 上の3入力は違反0、JSDoc の無い2字下げの普通のメソッドと `const f = (a) => a;` は違反1、`oz/`・`js/`・`test/`・`tools/` の `.js`・`.mjs` と `index.html`（87 ファイル、検査用の仮ファイルを除く）で違反0、`--check` 成功、`node --test` は fail 0（514 件）。
    *   監査の修正（2回目）: (1) `RE_TOP_CONST` の `function` の枝を `function(?![\w$])`、`async\s*function` の枝を `async\s+function(?![\w$])` にした（`const a = functionTable[0];`・`const a = asyncfunctionX;` が違反にならない）。(2) `RE_TOP_DECL` の `function\s*\*?\s*[\w$]+` を `function(?![\w$])\s*\*?\s*[\w$]+` に絞った（2章 (2) の式から `RE_METHOD` と同じ理由で安全側に絞った。2章は書き換えない）。0字下げの呼び出し `functionsInit();` が関数の宣言として違反にならない。`class` の枝は `class\s+` で空白を求めるので語の区切りがあり、変えていない（`classify();` は当たらない）。ほかの式の語（`export`・`default`・`async`・`const`・`let`・`static`・`get`・`set`・`as`・`from`）も見直し、いずれも後ろに `\s+`・`\s*` と記号（`(`・`{`・`*`・引用符）を求めるので同じ穴は無かった。確認: 2章の範囲と値（`HEAD`・`DOC_COMMENT_CONSTS`・`SAMPLE_MARKERS`・`SAMPLE_MARKER_TEXTS`・`REEXPORT_ONLY`・`TEST_PLACEMENT`）で5つの検査を当て、`oz/`・`js/`・`test/`・`tools/` の `.js`・`.mjs`（86 本）と `index.html` の 87 ファイルで違反0。`const a = functionTable[0];`・`const a = asyncfunctionX;`・0字下げの `functionsInit();`・`classify();` は違反0、JSDoc の無い `function f() {}`・`async function g() {}`・`class A {}`・`const h = function () {};`・`const k = async function () {};` は各違反1。`--check` 成功、`node --test` は fail 0（514 件）。仮スクリプトは OS の一時フォルダに置き、確認後に消した。

### タスク3: import の向きの検査（`tools/checkDeps.mjs`）
*   **作業内容** :
    *   `tools/checkDeps.mjs` を新規作成。責務定義（2行）。`./checkScan.mjs`（`lineOf`・`matchGlob`）と `node:path`（`posix`）だけを import。`extractImports`・`resolveSpecifier`・`checkImports`・`checkHtmlRefs` を export し、各 JSDoc に取り出す指定と対象にしないものを書いた。決まりの名前 `importの向き` だけがこのファイルの定数。
    *   `extractImports`: コード（`scan.code`）の上で `(?<![\w$.])import(?![\w$])`・`(?<![\w$.])export(?![\w$])` を探し、指定の文字は開きの区切りの位置に始まる `scan.literals` から読む。`import (` は直後（空白・コメントを飛ばして）が引用符またはテンプレートのリテラルで、その次が `)` か `,` のときだけ取り出す（`import('a' + b)` は取らない）。テンプレートは、`${` を含まないものは普通の文字列と同じに取る。`${` を含むものは、`${` より前に `?` か `#` があるときだけ取り（その前までが指定）、無ければ取らない。`import '…'` と、`import`・`export` から `from` までを `[\w$\s,{}*]*?` に絞った `… from '…'`（複数行可）を取る。`?`・`#` より後は除く。
    *   `resolveSpecifier`: `node:` はそのまま、`./`・`../` は `posix.join(dirname, 指定)` を正規化、`/` 始まりはルートから、`//` 始まりは null。それ以外は importMap（完全一致、または `/` で終わるキーの前方一致。長いキー優先）。ルートの外に出るものも null。
    *   `checkImports`: 解決できなければ違反、解決先が `allow` のどの glob にも合わなければ違反。`node:assert/strict` のようなサブパスは `node:*` の `*` が `/` を含まないため、最初の `/` より前（`node:assert`）で照合する（RES 2章の表の `node:*` をそのまま使うための扱い。JSDoc に書いた）。
    *   `checkHtmlRefs`: HTML コメントを空白にしてから、開始タグ（`<[a-zA-Z][^<>]*>`）の中の `(?<=\s)(src|href)=…`（`data-src` に当たらない）と、`<script type="importmap">` の JSON の `imports` の値を見る。スキーム付き URL・`//` 始まりは見ない。JSON として読めない import map は黙って見ない（JSDoc に書いた）。
    *   拾わない側に倒したもの（JSDoc の「対象にしないもの」）: コメント・文字列の中の `import`、`import.meta`、`obj.import(…)`、式だけの動的 import、`${` より前に `?`・`#` の無いテンプレートリテラルの動的 import、`>` を含む属性値のタグ、`scopes`、`<script>` の中の JS。HTML の属性値の中に書いた `src=`・`href=` の文字は参照として読む（違反の側に倒す）。
    *   確認（仮スクリプトは OS の一時フォルダに置き、確認後に消した）: 2章の範囲と表の値（`DEPENDENCIES` 8行・`IMPORT_MAP`・`HTML_FORBIDDEN_REFS`）で、`oz/`・`js/`・`test/`・`tools/` の `.js`・`.mjs`（87 本）と `index.html` に当て、違反 0 件。初回は `node:assert/strict` が `node:*` に合わず 25 件の違反が出たため、上のサブパスの扱いを足して 0 件にした。違反になる入力: `js/` から `../oz/src/Engine.js`、`'lodash'`、`../test/x.js`（`export * from`）、複数行の `import { a }
 from './b.js?x'`、`'oz/src/X.js'`（解決不能）、``import(`../oz/src/${n}.js`)``（修正前の結果。今は取り出さず違反にならない）、`tools/` から `../oz/index.js`、HTML の `src="./test/a.js"`・`href='/tools/x.css'`・import map の `./test/z.js`（行番号も確認）。違反にならない入力: コメントと文字列の中の `import x from '../oz/src/E.js'`、JSDoc の `import('../oz/src/Scene.js')`、`import.meta.url`、`o.import('…')`、`import(name)`、``import(`${a}/x.js`)``、`important(…)`・`reimport(…)`・`exportable(…)`、`export const from = 'x'`・`export function from2() {}`、プロパティ名 `{ import: 'a', export: 'b' }`、`import('./e.js?v=' + 1)`、`node:test`、`'../oz/src/U.js?x=1'`、HTML コメントの中の `src="test/a.js"`・`data-src`・`https://…/test/a.js`・`./testing/a.html`・`<script>` の中の文字列。`--check` 成功、`node --test` は fail 0（514 件）。
    *   監査の指摘による修正: (1) 動的 import のテンプレートリテラルは `${` を含むもの（`hasExpr`）を取り出さない。RES 2章の「`${` の前までを指定とし」から判定を狭めた（途中の文字列を照合して正しいコードが違反になるため。2章は書き換えていない）。`${` を含まないものは普通の文字列と同じ。JSDoc の「対象にしないもの」に書いた。(2) `found` を開始位置 `at` で重複を除いて返す（セミコロンの無い `export { a }` の次の行の import が二重に出ていた）。(3) `from` という名前を取り込む `import { from } from '…'`・`export { from } from '…'` を取り出す（`from` の後ろに引用符が続くことを先読みで求め、次の `from` まで広げる）。(4) `checkHtmlRefs` が、引用符の無い属性値と大文字の属性名（`i` フラグ）を見る。JSDoc を直した。
    *   修正後の確認（仮スクリプトはリポジトリの外に置き、確認後に消した）: 2章の範囲と表の値で `.js`・`.mjs` 87 本と `index.html` に当て、違反 0 件。違反にならない: ``import(`./Ui${n}.js`)``（`oz/src/Ui.js`）、``import(`../${dir}/x.js`)``・``import(`../oz/src/${n}.js`)``（`js/main.js`）、`import { from } from '../../oz/index.js'` ＋ `export { from } from './x.js'`。違反になる: `js/scenes/A.js` の `export { a }`（セミコロン無し）＋次の行 `import b from '../../oz/src/C.js'` は2行目の1件だけ、`import { from } from '../../oz/src/C.js'` は1件、HTML の `<script src=./test/a.js>`・`SRC="./test/a.js"` は各1件（`data-src=…` は出ない）。`--check` 成功、`node --test` は pass 514・fail 0。
    *   2回目の監査の指摘による修正: (1) `${` を含むテンプレートリテラルの動的 import でも、`${` より前に `?` か `#` があればパスは書き終わっているので取り出し、その前までを指定として照合する（`test/Storage*.test.js` のクエリ付きの動的 import を検査の対象に戻すため。RES 2章の「今のソースで確認した」範囲に合わせた）。`?`・`#` が無く `${` を含むものは前回どおり取り出さない。(2) `checkHtmlRefs` の JSDoc の「対象にしないもの」の後に、属性値の中に書いた `src=`・`href=` の文字も参照として読むこと（例 `<a title="see src=test/a.js">` は違反）を書いた（判定は変えていない）。(3) `RE_IMPORTMAP` に `i` フラグを付け、`<SCRIPT TYPE="importmap">` も見る（HTML のタグ名・属性名と `importmap` の値は大文字小文字を区別しないため、新しい誤検出は作らない）。定数と `checkHtmlRefs` の JSDoc に書いた。関数の口は変えていない。
    *   2回目の修正後の確認（仮スクリプトはリポジトリの外に置き、確認後に消した）: 2章の範囲と表の値で `.js`・`.mjs` 87 本と `index.html` に当て、違反 0 件。`test/Storage.test.js`（61 行）・`test/Storage.load.test.js`（62 行）のクエリ付きの動的 import は `../oz/src/Storage.js` として取り出され、違反 0 件。`js/scenes/A.js` で、``import(`../../oz/src/Engine.js?v=${x}`)`` は違反1件（解決先 `oz/src/Engine.js`）、``import(`../../oz/src/E.js#h${x}`)`` も1件、``import(`./Ui${n}.js`)``・``import(`../${dir}/x.js`)``・``import(`../../oz/index.js?v=${x}`)``・``import(`?${x}`)`` は 0 件。HTML の `<SCRIPT TYPE="importmap">` の `./test/z.js` は1件（小文字も1件）、`<a title="see src=test/a.js">` は1件（JSDoc に書いたとおり）、`<script type="module">` の中の `import "./test/a.js"` は 0 件。`--check` 成功、`node --test` は pass 514・fail 0。
    *   3回目の監査の指摘による修正: `RE_IMPORTMAP` の `type` の値の部分を `\btype\s*=\s*(?:"importmap"|'importmap'|importmap(?=[\s/>]))` にし、引用符の無い `<script type=importmap>` も import map として見る（中身は組1のまま、判定は前回と同じ）。`importmap-x` のような値は、引用符付き・引用符無しのどちらも import map として扱わない。定数の JSDoc と `checkHtmlRefs` の JSDoc の「見る値」に、引用符の無い `type=importmap` も見ること・`importmap-x` は扱わないことを書いた。関数の口は変えていない。
    *   3回目の修正後の確認（仮スクリプトはリポジトリの外に置き、確認後に消した）: 2章の範囲と表の値（`DEPENDENCIES` 8行・`IMPORT_MAP`・`HTML_FORBIDDEN_REFS`）で `oz/`・`js/`・`test/`・`tools/` の `.js`・`.mjs` 87 本と `index.html` に当て、違反 0 件。`<script type=importmap>\n{"imports":{"t":"./test/z.js"}}\n</script>` は違反1件（2行目）、`type="importmap"`・`TYPE="importmap"`・`<Script Type='ImportMap'>` も各1件、`type=importmap-x`・`type="importmap-x"` は 0 件（import map として扱わない）。`--check` 成功、`node --test` は pass 514・fail 0。
    *   開発資料への影響: なし（`tools/` の追加は最終タスクの更新予定のとおり）。

### タスク4: 語の検査（`tools/checkTokens.mjs`）
*   **作業内容** :
    *   `tools/checkTokens.mjs` を新規作成。責務定義（2行）。`./checkScan.mjs`（`lineOf`）だけを import。`checkForbiddenTokens`・`collectNameValues`・`checkNameLiterals` を export し、内部の補助関数（`shown`・`prevNonSpace`・`wordEndingAt`・`isModuleSpecifier`・`isPlainString`）と定数にも JSDoc を付けた。語の一覧・ファイル名・範囲は持たない（式・決まりの名前・説明・名前の値・規則名は引数）。
    *   `checkForbiddenTokens`: `row.patterns` を `g` 付きの写し（`new RegExp(source, flags)`）にして `scan.code` に `matchAll` で当て、当たった位置の行に `rule`＝`row.rule`、中身＝`row.message: 当たった文字列`（空白は1つにし 60 字で切る）の違反を出す。位置の順に返す。語の前後の区切り・前に `.` を許すかは行ごとに式を書く側（タスク6の `FORBIDDEN_TOKENS`）が決め、このモジュールは区切りを足さない（特定の式の形を前提にしない）。当たるたびにその位置の行に1件出す。コメント・文字列・テンプレート・正規表現の中は `code` で空白なので使っていることにしない。
    *   `collectNameValues`: 直前（空白・コメントを除く）が `:` の、`${` を含まない引用符・テンプレートの文字列（空でないもの）の中身を集める。`:` から前へ `{`・`,`・`;`・`(`・`[`・`}` までの間に `?` があれば三項演算子の `:` とみなして集めない（RES 2章の「直前が `:`」から拾わない側に絞った。2章は書き換えない）。タグ付きテンプレート（開きの直前、空白・改行・コメントを除いた文字が識別子・`)`・`]`）も集めない。
    *   `checkNameLiterals`: 引用符の文字列と `${` を含まないテンプレート（タグ付きを除く）の中身の全体が `values` にあれば違反（中身は `名前の値 "…" を直書きしています`）。import・export の指定（直前の語が `from`・`import`、または `import(`。前が `.` の `Array.from(` は指定でない）と、import 属性の値 `with { type: 'json' }`（`assert` も）は除く。`values` が空なら何も出さない。
    *   JSDoc の「対象にしないもの」に書いたもの: コメント・文字列・テンプレート（`${}` の中）・正規表現の中の語、組み立てた語、式が拾わない書き方（別名経由の参照・`window['local' + 'Storage']` など）、配列の要素・`=` で代入した文字列・キー・組み立てた文字列・三項演算子の値・正規表現（名前の値の収集）、一部だけ一致する文字列・組み立てた文字列・`${}` を含むテンプレート・タグ付きテンプレート・import の指定・import 属性（直書きの判定）。エスケープは解かず元の文字のまま比べること、別の意味で同じ文字列・引用符で書いたキーも違反になることも書いた。
    *   確認（仮スクリプトは OS の一時フォルダに置き、確認後に消した）: RES 2章の範囲と表の値（`FORBIDDEN_TOKENS` の (4)・(5) の 12 行に相当する式と `scope`・`allowedIn`、`NAMES`）を引数にして、`oz/`・`js/`・`test/`・`tools/` の `.js`・`.mjs` 88 本（`tools/checkTokens.mjs` 自身を含む）に当て、違反 0 件（`js/names.js` から集めた名前の値は 13 個）。違反になる小さな入力: `window.localStorage`・`canvas.getContext`・`window.addEventListener`・`el.appendChild`・`el.innerHTML`（前に `.` を許す語の式）、`localStorage` の使用・同じ式が2行に出る入力（2件）、`location.search`、`Sound.bgmVolume = 1`・`Sound.seVolume += 2`、`window.foo = 1`・`window["a"] ||= 2`・`Object.assign(window, {})`、`globalThis.foo = 1`、`new Date()`・`Date.now()`、直書きの `'ArrowLeft'`・`` `ui` ``、`from('ui')`（関数呼び出しは指定でない）、`Array.from('ui')`。違反にならない似た入力: `x.localStorage`（前の `.` を許さない形の式でのテスト結果）・`localStorageFake`・`$localStorage`、コメント・文字列・テンプレート・正規表現の中の `localStorage`、`location.x`・`foo.location.search`、`Sound.bgmVolume === 1`・アロー関数の引数・読み取り、`this.window.x = 1`・`a.window.x = 1`・`mywindow.x = 1`・`window.foo === 1`、`globalThis.window = {}`、`new Date(0)`・`myDate.now()`、`'ArrowLeft2'`・`'u' + 'i'`・`` `ui${1}` ``・`'x ui'`、`import a from 'ui'`・`import 'main'`・`export * from 'ui'`・`import('main')`・`with { type: 'json' }`、コメント・正規表現の中、タグ付きテンプレート（`String.raw` のもの・タグと開きの間に改行・コメントがあるもの）、値の集合が空。収集は `{ a: 'x', b: { c: `y` }, 'd': "z" }` が x・y・z、三項演算子・配列・`=`・コメント・空文字・`${}` 付き・タグ付きは集めない。表の正規表現（`g` なしの式）の `lastIndex` が動かないことも確認。全 26 項目が期待どおり。`--check` 成功、`node --test` は pass 514・fail 0。
    *   監査後の修正: (1) 語の式の前の `.` の扱いは、2章で「前に `.` が無い」と書いた行（`Storage`・`location`・`window` など）だけ `(?<![\w$.])`、ほかの語（`localStorage`・`AudioContext`・`URLSearchParams`・`requestAnimationFrame`・`addEventListener`・`getContext`・DOM操作の語）は `(?<![\w$])` とし、行ごとに表が決める形にした（JSDoc の書き方も中立にした）。(2) `isPlainString` はタグの判定に `prevNonSpace` の文字を使い、`String.raw` 付き・タグと開きの間に改行やコメントがあるものもタグ付きとして扱う。(3) `checkForbiddenTokens` の JSDoc を「当たるたびに1件」に直した。確認（仮スクリプトはリポジトリの外、確認後に消した）: 2章 (4)・(5) の各行を2章の文面どおりの式（前に `.` を許すかは行ごと）にして `oz/`・`js/`・`test/`・`tools/` の 88 本に当て違反 0 件。`js/` で `window.localStorage`・`canvas.getContext`・`window.addEventListener` は各1件、`oz/` の `el.appendChild`・`el.innerHTML` は各1件、`String.raw` 付き・タグ直後の改行・`x /* c */` の後のテンプレートは 0 件（素のテンプレートと引用符の文字列は各1件）、`js/names.js` の名前の値は 13 個。`--check` 成功、`node --test` は pass 514・fail 0。
    *   開発資料への影響: なし。

### タスク5: 開発資料の大きさの検査（`tools/checkDocs.mjs`）
*   **作業内容** :
    *   `tools/checkDocs.mjs` を新規作成。責務定義（2行）。import なし（型は JSDoc の `import('./checkScan.mjs').…` だけ）。`checkArchitectureDoc(file, limits)` を export。内部の `countChars` と定数にも JSDoc を付けた。決まりの名前 `開発資料の大きさ`・`開発資料の項目の長さ` だけがこのファイルの定数。上限・本文の始まりの見出しの形は `limits` から受け取る。
    *   本文: `limits.bodyStart` に合う最初の見出しの行（``` の囲みの外のもの）から最後まで。見つからなければ全体（この場合は項目も全体を見る）。字数は本文から `\n`・`\r` を除いたコードポイント数（`Array.from`。サロゲートペアは1字、結合文字・ZWJ は各1字。先頭の BOM は数えない）。超えたら本文の始まりの見出しの行（無ければ1行目）に、`本文が N 字（改行を除く）で、上限 M 字を超えています` を出す。
    *   項目: 本文の中の、``` の囲みの外で、箇条（`RE_BULLET`）と表の1行（`RE_TABLE_ROW`）が始まり。箇条は、空でなく・新しい項目・`#` 始まり・``` ・`>` の引用・横線（`---`・`***`・`___`）のどれでもない行が続く間を同じ項目にする（空行で終わる）。表の行は1行で閉じ、次の文章行は続きに数えない。各行の前後の空白を除いてつないだ字数が上限を超えたら、始まりの行に `項目が N 字で、上限 M 字を超えています: 先頭20字…` を出す。冒頭の記載方針・注記（本文より前）の項目は見ない。
    *   JSDoc の「対象にしないもの」（違反にしない側に倒した書き方）: 本文より前の項目、``` の囲みの中（項目にも続きにも数えず、本文の字数には含める）、`~~~`・4個以上のバッククォートの囲み・インデントによるコードブロックの区別、空行をはさんだ箇条の続き、表の行の次の行の文章、`>` の引用の行（続きに数えず、そこで項目を終える）。`bodyStart` に `g`・`y` フラグが付いていても結果が変わらないよう、フラグを外した写しで当てる。
    *   確認（仮スクリプトは OS の一時フォルダに置き、確認後に消した）: 2章の値（`maxChars` 5000・`maxItemChars` 300・`bodyStart` `/^#{1,6}\s*1\.\s/`）で今の `PROJECT_ARCHITECTURE.md`（分冊は無い。ルートにこの1ファイルだけ）に当て、違反 0 件。本文は 3,194 字（改行を除く）、最長の項目は 3章「自動テスト（`test/`）の名前と置き場」の 291 字（上限を 1 字ずつ下げて違反が出始める値で確かめた）。CRLF に変換しても結果が同じ。上限を下げた入力（3000・200）では本文 1 件（16 行目）と項目 2 件（205 字が 71 行目、291 字が 76 行目）が出た。
    *   違反になる入力: 本文 5001 字（見出し行から。1 行目に出る）、サロゲートペア（`😀`）で 5001 字、CRLF で 5001 字、箇条 301 字（2 行目）、複数行の箇条の合計 301 字（始まりの 2 行目）、表の1行 301 字（3 行目）、番号付き 301 字、本文の始まりが無い資料の全体の長い箇条。違反にならない似た入力: 本文ちょうど 5000 字（LF・CRLF・BOM 付き・サロゲートペア）、本文より前の記載方針・注記だけが長い入力（6000 字超・箇条 400 字）、箇条 300 字ちょうど（1行・複数行・番号付き）、200 字の箇条2つ、空行で分かれた箇条の続き、200 字の箇条の次の表の行・見出し・``` の囲み・`---`（つながない）、``` の囲みの中の長い行、囲みの中にある偽の `### 1.` の見出し（本文の始まりにしない）、`g` 付きの `bodyStart`。`--check` 成功、`node --test` は pass 514・fail 0。
    *   監査後の修正: (1) 本文の字数の説明の `\n`・`\r` が本物の改行・復帰文字になっていたのを、バックスラッシュの文字に戻した（RES に CR は 0 行）。(2) 項目の続きの判定を、Markdown で段落・箇条の終わりになる行に合わせて狭めた（誤検出を出さない側）。横線は `/^([-*_])(\s*\1){2,}$/`（`---`・`***`・`___`・記号の間に空白を入れた形）で区切り、`>` の引用の行は続きに数えずそこで項目を終える。RES 2章の「箇条の続き」の書き方からは判定が狭まっている（2章は書き換えない）。JSDoc も同じ書き方に直した。(3) BOM を除く式を `/^\uFEFF/` と書き、目に見えない文字を直接書かない形にした。確認（仮スクリプトはリポジトリの外、確認後に消した）: 2章の値の引数で今の `PROJECT_ARCHITECTURE.md` は違反 0 件・本文 3,194 字・最長の項目 291 字のまま。上限 10 で `* abcdefg` の次の行が `***`・`___`・`* * *`・`---`・`- - -`・`> 引用引用引用` のとき違反 0 件（続きの文章行なら 1 件で、従来どおり数える）。BOM 付きで本文ちょうど 5000 字は 0 件、5001 字は 1 件。`--check` 成功、`node --test` は pass 514・fail 0。
    *   監査後の修正（2回目）: 上の (3) の記述の式に目に見えない文字 U+FEFF がそのまま入っていたのを、バックスラッシュを含む6文字 `\uFEFF` に置き換えた（RES の U+FEFF は 0 個、CR は 0 行）。
    *   開発資料への影響: なし。

### タスク6: 入口・決まりの表・ファイルの集め方（`tools/check.mjs`）
*   **作業内容** :
    *   `tools/check.mjs` を新規作成（`tools/check*.mjs` の5ファイルは変えていない）。先頭は責務定義（3行以内）と、その直後のブロックコメント（使い方・書き足す手順・検査しないもの）。import は `node:fs`・`node:path`・`node:url` と `./check*.mjs` だけ。export は `RULES`・`checkFiles`・`formatViolation`・`collectFiles`・`main`（2章の口の `checkFiles`・`formatViolation` は変えていない。`collectFiles`・`main`・`RULES` は追加の export で、2章は `RULES` の export を任意としている）。
    *   `RULES`: 2章 要件3の項目を `deepFreeze`（RegExp 以外を深く凍結）で凍結して1か所に書いた。`FORBIDDEN_TOKENS` は 12 行（責務の持ち主 5 行、利用側の基礎処理 1 行、時間の取得 3 行、windowへの追加 1 行、エンジンのDOM操作 1 行、テストのグローバル 1 行）。語の式は `(?<![\w$])語(?![\w$])` を基本にし、前に `.` を許さない `(?<![\w$.])` は、2章で「前に `.` が無い」と書いた行の語だけ（`location`（URL の行）・`Storage`・`window`（windowへの追加の行））。`localStorage`・`AudioContext`・`URLSearchParams`・`requestAnimationFrame`・`addEventListener`・`getContext`・DOM操作の語・`performance.now`・`Date.now`・`new Date()`・`Sound` の音量・`Object.assign` などは `(?<![\w$])`。`.timeStamp`・`.currentTime` は前が `.` であることを式で求める。代入は `(?:[-+*/%&|^]|\*\*|<<|>>>?|&&|\|\||\?\?)?=(?![=>])`（`==`・`===`・`=>`・`<=`・`>=`・`!=` に当たらない）。`\s*` は語と `.` の間と代入記号の前だけで、`.*` は使っていない。`NAMES` には違反の決まりの名前 `rule: '責務の持ち主'` の項目を1つ足した（2章の `{ file, scope }` に加えた。`checkNameLiterals` の第4引数に渡すため）。
    *   `checkFiles`: 入口で BOM を除き、`\r\n` と `\r` を `\n` にそろえ、パスの `\` を `/` にそろえる。拡張子 `.js`・`.mjs` を1回だけ `scanJs` し、`checkHead`・`checkDocComments`・`checkSampleMarkers`・`checkReexportOnly`・`checkImports`（`DEPENDENCIES` の最初に合った行）・`checkForbiddenTokens`（`scope` に合い `allowedIn` に合わない）・`checkNameLiterals`・`checkTestPlacement`（JS のパスだけ）、`index.html` に `checkHead`・`checkHtmlRefs`、開発資料に `checkArchitectureDoc` を当て、パス・行の順（同じなら出た順）に並べる。`formatViolation` は `パス:行 決まりの名前: 中身`（中身の改行は空白1つ）。
    *   `collectFiles`（`readdirSync`・`readFileSync`）は `SOURCE_ROOTS` の下の `.js`・`.mjs`、ルートの `index.html`、ルートの開発資料を集めてパスの順に並べる。`main` は合格なら `check: OK（N ファイル）` の1行、違反があれば1件1行を出して `process.exitCode = 1`。`isDirectRun` は `realpathSync.native` で比べ（win32 は大文字・小文字を区別しない）、直接実行のときだけ `main` を呼ぶ。ルートは `tools/check.mjs` の1つ上。
    *   確認: `node --input-type=module --check < tools/check.mjs` 成功。ルートで `node tools/check.mjs` は `check: OK（92 ファイル）` の1行・終了コード 0（内訳: `oz/` 34・`js/` 25・`test/` 25・`tools/` 6・`index.html` 1・`PROJECT_ARCHITECTURE.md` 1。ファイル数は集めた数で、今のソースは1件も直していないのに合格した）。Git Bash と PowerShell（`pwsh -NoProfile -Command "node tools/check.mjs; exit $LASTEXITCODE"`）で同じ出力・終了コード 0（`| Out-Host` に通したときだけ pwsh 側の出力のコードページで日本語が化けたが、直接の出力は同じ）。所要時間は約 0.15〜0.16 秒（Git Bash の time と pwsh の Measure-Command）。`node --test` は pass 514・fail 0。
    *   違反の確認（リポジトリは書き換えず、OS の一時フォルダに `oz/`・`js/`・`test/`・`tools/`・`index.html`・開発資料の写しを作って違反を入れ、確認後にフォルダごと消した）: `js/scenes/bad.js` に `window.localStorage`・`window.foo = 1`・JSDoc の無い関数・`performance.now()`、`oz/src/bad2.js`（CRLF の行を含む）に `oz/src/Engine.js` の import と `appendChild`、`test/helper.js`（責務定義なし）を入れて実行し、8 件が `ファイル:行 決まりの名前: 中身` の形・パスの区切り `/`・パス・行の順で出て、終了コードは 1（Git Bash と PowerShell の両方で同じ）。写しから `import` しても何も出力されず、export は `RULES,checkFiles,collectFiles,formatViolation,main`。
    *   監査の指摘による修正（`tools/check.mjs` のみ）: (1) BOM を除く正規表現を、U+FEFF の文字そのままから `/^\uFEFF/`（バックスラッシュと u の文字）に直した。(2) 先頭のコメントの動的 import の項を、「`${` を含み、その前に `?`・`#` の無いテンプレートリテラルの動的 import（指定の全体を見ない）」と動きどおりに書き直した。(3) 名前の値の項に三項演算子の値・タグ付きテンプレートを足し、「各検査の細かい対象外は JSDoc『対象にしないもの』に書いた」と開発資料の検査の区切り（``` の囲み・`>` の引用・横線）の1項を足した。(4) 時間の取得の項に「括弧の無い new Date も拾わない」を足した。RULES・関数の口・判定は変えていない。
    *   修正後の確認: `tools/check.mjs` と本RESに U+FEFF 0個・CR 0個。`tools/check.mjs` 247行目に `/^\uFEFF/` が文字のまま入っていることを od -c で確認。`node tools/check.mjs` は `check: OK（92 ファイル）` の1行・終了コード 0。`node --input-type=module --check < tools/check.mjs` 成功。`node --test` は fail 0。
    *   2回目の監査の指摘による修正: (1) 上の2項目がタスク3の欄の末尾に入っていたのを、この欄へ移した（タスク3の欄は HEAD と同じに戻したことを diff で確認）。(2) `tools/check.mjs` の先頭のコメントの「名前の値の直書き」の項で、三項演算子の値を「名前の値の置き場（js/names.js）の三項演算子の値（名前の値として集めない）」と集める側に限った書き方にした（js/ で三項演算子の値として直書きすれば違反になる）。表 `RULES` と関数の処理は変えていない。
    *   2回目の修正後の確認: `tools/check.mjs` と本RESに U+FEFF 0個・CR 0個。`node tools/check.mjs` は `check: OK（92 ファイル）` の1行・終了コード 0。`node --input-type=module --check < tools/check.mjs` 成功。`node --test` は fail 0。
    *   開発資料への影響: なし（`tools/` の追加は最終タスクの更新予定のとおり）。

### タスク7: 自動テストの前半（`test/check.test.js` を作る。書き方と置き場・開発資料）
*   **作業内容** :
    *   `test/check.test.js` を新規作成（`tools/` は変えていない）。責務定義（2行）、import は `node:test`・`node:assert/strict`・`../tools/check.mjs`（`checkFiles`・`formatViolation`）だけ。補助関数（`makeJs`・`lineAt`・`hits`・`linesOf`・`headLines`・`docLines`・`sampleLines`・`makeDoc`・`fillerFor`・`docHits`）は JSDoc 付きでファイルの中に書いた。入力は `{ path, text }` の配列で、ファイルは書かず一時ファイルも使わない。ソースの例は行の配列を `'\n'` でつないで作る。
    *   テストは 36 件（`node --test` 全体は 514 件から 550 件になり、pass 550・fail 0）。期待値は本RES 2章と、4章・5章に記録した狭め・扱いに合わせた。
        *   `責務定義`（4件）: JS の `@fileoverview` あり・なし・1行で閉じる・`/**` の行末の空白・中身3行で合格／1行目が `/**` でない・中身4行・`責務:` が無い・閉じていないと違反（1行目）。HTML は1行目のコメントで合格、`<!DOCTYPE html>` が先・コメントが4行目以降で閉じると違反。
        *   `ドキュメントコメント`（10件）: 関数・クラス・メソッド・getter・static・データ構造・アロー関数の定数が `/**` 付きで合格／無い・`/* */` だけ・`//` だけは違反（宣言の行）／2字下げのジェネレータ（`  *gen() {`・`  * gen2() {`・`  static *gen3() {`）は JSDoc が無いと違反。違反にしない狭めの確認: 4字下げのメソッド（`    addButton(spec) {`・`    async *gen() {`）、2字下げの `setTimeout(function () {`・`it('x', function () {`・`if`・`for`・`switch`、引数が複数行・引数の括弧の中に括弧を含むメソッド、文字列・複数行のテンプレート・コメントの中の宣言らしい行、`functionTable[0]` などで始まる初期値・`asyncfunctionX`・0字下げの `functionsInit();`・`classify();`、`test/` の定数（`oz/`・`tools/` では違反）、文字列の定数。責務定義の直後の宣言は責務定義が直前のコメントになって合格するので、各テストの本文の先頭に `const A = 1;` を置いた。
        *   `サンプルの目印`（4件）: 正しい形（全体・範囲・目印なし・似た文字のコメント）で合格／end が無い・begin が無い・入れ子・全体の目印が責務定義の直後でない（空行・コード・1行目）は違反（目印の行）。`js/` 以外（`oz/`・`test/`）は検査しない。
        *   `入口の再export`（3件）: 再exportだけ（コメント・空行・`export * as` の `;` なしを含む）で合格／`const`・`from` の無い `export { a };`・`import` があると違反（その行）。`oz/index.js` 以外は対象にしない。
        *   `テストの置き場`（1件）: `test/x.test.js`・`test/Foo.bar.test.js` などで合格／`test/helper.js`・`js/x.test.js`・`tools/test.mjs`・`test/x.test.mjs`・`test/sub/x.test.js` と、`node --test` の既定のパターン（`a-test.js`・`a_test.js`・`test-a.js`・`oz/test.js`）の `test/` の外は違反（行は 1、パス順）。
        *   `開発資料の大きさ`・`開発資料の項目の長さ`（10件）: 本文ちょうど 5000 字で合格・5001 字で違反（本文の始まりの見出しの行、中身に 5001・5000）／冒頭の記載方針・注記（6000 字・400 字の箇条）は数えない／コードポイントで数える（絵文字）／分冊も検査し、`README.md`・`docs/PROJECT_ARCHITECTURE.md` は検査しない／箇条 300 字で合格・301 字で違反（始まりの行）・番号付き・複数行はつないで数える・空行と新しい項目で分かれる／表の1行も項目（次の行へ続かない）／`***`・`---`・`>` の引用・見出しで項目が終わる（違反にしない）／``` の囲みの中は項目にしない／BOM・CRLF・CR の入力でも結果と行番号が変わらない。
        *   共通（4件）: JS の CRLF・CR・BOM（U+FEFF）・BOM 付き CRLF の入力で結果が LF と同じ、パスの `\` を `/` にそろえる・空の入力・対象外のファイル（`README.md`・`a.txt`）は何も出さない、結果がパス・行の順、`formatViolation` の形（`パス:行 決まりの名前: 中身`、中身の改行・復帰は空白1つ）。
    *   確認: `node --input-type=module --check < test/check.test.js` 成功。`node --test`（引数なし）は tests 550・pass 550・fail 0。`node tools/check.mjs` は `check: OK（93 ファイル）`（`test/check.test.js` 自身を含み、タスク6の 92 から 1 増）。`test/check.test.js` に U+FEFF 0個・CR 0個、本RESも U+FEFF 0個・CR 0個をバイトで確かめた。
    *   `tools/` の更新: なし（`node --test` の失敗は最初の実行で1件だけで、テスト自身の期待値の誤りだった。`checkFiles` は `assets/` のような範囲外のパスの `.js` でも責務定義を検査する（`assets/` を除くのは `collectFiles` の役目）のに、「対象外のファイル」の例に `assets/a.js` を入れていたので、`a.txt` に直した）。
    *   書き方で踏んだこと: ツールで書いた文字列の U+FEFF のエスケープが、ファイルに実際の U+FEFF として入った（5か所）。`String.fromCharCode` を使うスクリプトで、バックスラッシュと `uFEFF` の6文字に直し、0個を確かめた。
    *   監査修正: 行の配列を `'\n'` でつなぐ書き方と、パスの `\` を `/` にそろえる書き方の2か所が、編集時にバックスラッシュを失っていたので直した（node スクリプトで、バックスラッシュは文字コードから作った）。
    *   開発資料への影響: なし（`tools/` の追加は最終タスクの更新予定のとおり）。


### タスク8: 自動テストの後半（`test/check.test.js` に足す。import の向き・語の検査）
*   **作業内容** :
    *   `test/check.test.js` に足した（タスク7のテストと補助関数は変えていない。`tools/` は変えていない）。補助関数 `flagged`・`importHits`・`ownerHits`（JSDoc 付き。違反が出た本文の行の中身を取り出す）を足した。import は変えていない。
    *   テストは 22 件増え、`test/check.test.js` は 58 件（`node --test` 全体は 550 件から 572 件になり、pass 572・fail 0）。期待値は本RES 2章と、4章・5章に記録した狭め・扱いに合わせた。
        *   `importの向き`（8件）: `js/` → `oz`・`./names.js`・`assets/sprites/ship.js`・`/js/…`・`export … from` で合格／`../../oz/src/Engine.js`・`node:fs`・`lodash`・`oz/src/Time.js`（解決できない）・`test/` は違反（行も確認）。`oz/src/` の層（Time → Scene 違反、UiButton → UiRect 合格・Engine 違反、Assets → Sound 合格・Time 違反、Engine → Ui・CanvasCache 合格）。`test/` → `oz/src/`・`tools/`・`node:test`・`node:assert/strict` で合格、`oz/index.js`・`js/` は違反。`tools/` → `oz/index.js` と `oz/` → `test/` は違反。複数行の import・`import { from } from`・セミコロン無しの `export { a }` の次の行。動的 import: クエリ付きのテンプレート（`?v=${x}`・`#h${x}`）は前までで照合して違反、`./Ui${n}.js`・`../${dir}/x.js`・`${a}/x.js`・`?${x}`・式だけ・`+` のつなぎは取り出さず合格。コメント・JSDoc の `import(…)`・文字列・テンプレート・正規表現の中、`import.meta`・`x.import(…)`・`important(…)`・`export const from` は取り出さない。`index.html` は `src`・`href`・引用符の無い値・大文字の `SRC`・`type=importmap`（引用符の有無）が `test/`・`tools/` を指すと違反（行も確認）、HTML コメント・`data-src`・`importmap-x`・スキーム付き URL・`./testing/` は合格。
        *   `責務の持ち主`（6件）: `localStorage`（`js/`・`oz/src/Engine.js` で違反、`window.localStorage`・`x.localStorage` も違反、`oz/src/Storage.js`・`test/` で合格、コメント・文字列・テンプレート・正規表現・`localStorageFake` で合格）、`AudioContext`（`new window.AudioContext()`・`webkitAudioContext` を含む。`js/`・`oz/src/Assets.js` で違反、`oz/src/Sound.js` で合格）、URL（`URLSearchParams`・`location.search` など8通り。`js/main.js` と `test/` で合格、`location.x`・`foo.location.search` は合格）、`Storage`（`js/`・`oz/src/Engine.js` で違反、`soundSettings.js`・`oz/src/Storage.js`・`oz/index.js` の再export で合格、`x.Storage`・`myStorage`・`Storage2`・文字列・コメントは合格、`localStorage` は `localStorage` の1件だけ）、`Sound` の音量（`=`・`+=`・`??=`・空白入りで違反、`oz/src/Sound.js`・`soundSettings.js` で合格、`===`・`==`・`>=`・`<=`・`!=`・読み取り・`MySound` は合格）、名前の値の直書き（`'ArrowLeft'`・`"ui"`・`` `main` ``・`Array.from('ui')`・`from('ui')` と、`js/` の三項演算子の値が違反。`KEY.left`・`'ArrowLeft2'`・`` String.raw `ui` ``・`${` 付き・組み立て・import の指定・コメント・正規表現の中は合格。`oz/`・`test/`・`js/names.js` が入力に無いときは判定しない。名前の置き場の三項演算子の値は集めない）。
        *   語の検査（6件）: `利用側の基礎処理`（`js/` の `requestAnimationFrame`・`window.addEventListener`・`canvas.getContext` は違反、`oz/src/` は対象外、`js/` の `requestAnimationFrame` は `時間の取得` に出ない）、`時間の取得`（`performance.now`・`Date.now`・`new Date()`・`new Date( )`・`.timeStamp` は `js/`・`oz/src/Engine.js` で違反、`GameLoop.js`・`Time.js`・`test/` で合格、`new Date(0)`・`myDate.now()` は合格／`.currentTime` は `Sound.js` で合格・ほかで違反／`oz/` の `requestAnimationFrame`）、`windowへの追加`（7通りの違反、比較・`this.window.x = 1`・`a.window.x = 1`・`mywindow.x` は合格、`test/` は対象外）、`エンジンのDOM操作`（9通りの違反、`document.createElement('canvas')`・`innerHTMLFake` は合格、`js/`・`test/` は対象外）、`テストのグローバル`（`globalThis.foo = 1`・`windowX` は違反、`globalThis.window = {}` は合格、`js/` は対象外）。
        *   共通（2件）: 前に `.` を許す語（`window.localStorage`・`canvas.getContext`）は違反にし、コメント・文字列・テンプレート・正規表現・`String.raw` 付きの語は `js/`・`oz/src/` のどちらでも使っていることにしない。CRLF・CR・BOM・BOM 付き CRLF の入力で、import・語の検査の結果と行番号が LF と同じ。
    *   確認: `node --input-type=module --check < test/check.test.js` 成功。`node --test`（引数なし）は tests 572・pass 572・fail 0。`node tools/check.mjs` は `check: OK（93 ファイル）`（`test/check.test.js` 自身を含む）。`test/check.test.js` と本RESに U+FEFF 0個・CR 0個をバイトで確かめた。`'\n'`（`join('\n')`）・`'js\\a.js'`・正規表現の文字列の `\\/` は意図どおりのバックスラッシュで入っている（od -c で確認）。
    *   `tools/` の更新: なし。最初の実行で22件すべてが期待どおり通り、2章と違う判定は見つからなかった（検査のモジュールの誤りも、テストの書き漏れの違反も無し）。
    *   書き方で踏んだこと: ヒアドキュメントで書いたテストの `'\uFEFF'` のエスケープ2か所が、実際の U+FEFF に変わっていた（1行に2文字）。OS の一時フォルダの node スクリプトで、バックスラッシュを `String.fromCharCode(92)` で作って `\uFEFF` の6文字に直し、0個を確かめた。バックスラッシュを含む行は、ヒアドキュメント（引用符付きの区切り）で書くと崩れなかった。
    *   開発資料への影響: なし（`tools/` の追加は最終タスクの更新予定のとおり）。
    *   監査指摘の修正: `test/check.test.js` 2行目の責務定義に import の向き・語を加え、上の「語の検査（7件）」を6件に直した。

### タスク9: 憲法の検査コマンドを書き換える
*   **作業内容** :
    *   `PROJECT_CONSTITUTION.md` 1章の **検査コマンド** の行だけを `*   **検査コマンド:** `node tools/check.mjs`（リポジトリのルートで実行する）` に書き換えた（今の括弧書きは消した。ほかの行は変えていない）。
    *   確認: `node tools/check.mjs` は `check: OK（93 ファイル）`。`git diff` は憲法の1行の差し替えだけ。憲法と本RESに U+FEFF・CR が新しく入っていないことを確かめた。
    *   コードの変更は無いので JSDoc の確認は不要。
    *   開発資料への影響: なし（`tools/` の追加は最終タスクの更新予定のとおり）。

### タスク10: 開発資料への反映と全体の検査（最終固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` を、2章「開発資料の更新予定」どおりに今の形だけで更新した（Phase の番号・経緯は書いていない）。1章: ツリーの `test/` の次に `tools/` の行を足した。「依存の向き」の `test/` の箇条を `oz/src/` と `tools/` を import してよい形にし、`oz/`・`js/`・`assets/`・`index.html` が `test/`・`tools/` を参照しないと書き、`tools/` の箇条（標準モジュールと `tools/` の中だけを import する）を足した。3章: 責務定義を並べるコマンドの `git ls-files` に `'tools/*.mjs'` を足し、実行環境の箇条の見出しを「自動テスト（`test/`）と `tools/` の実行環境」にし、「**決まりの検査**」の箇条を足した。
    *   3章「自動テスト（`test/`）の名前と置き場」の箇条は1字も変えていない（291 字のまま）。`tools/` に関わることは実行環境の箇条と新しい箇条に分けた。
    *   確認: `node tools/check.mjs` は `check: OK（93 ファイル）`・終了コード 0（本文 3,483 字（改行を除く）、最長の項目は 291 字で、5,000 字・300 字の上限内）。`node --test` は tests 572・pass 572・fail 0。`git diff` は `PROJECT_ARCHITECTURE.md` の該当箇所（6 行追加・3 行削除）と本RESの記録だけ。U+FEFF は両ファイルとも 0 個。CR は、git の保存内容（HEAD）では両ファイルとも 0 個だが、作業ツリーの改行は、`git ls-files --eol` では両ファイルとも `w/lf`（LF のまま）。作業ツリーに CRLF があるのは `oz/src/Engine.js`・`tools/checkSource.mjs` など一部のファイルだけ（差分には出ない）。
    *   コードの変更は無いので JSDoc の確認は不要。
    *   監査の指摘（軽微2件・重複）を受けた修正: (1) 1章の `tools/` の箇条から「Node.js の標準モジュール」の部分を消し、「`tools/` は `tools/` の中だけを import し、`oz/`・`js/` は import しない（文字として読むだけ）。」にした（標準モジュールの事実は3章の実行環境の箇条だけに残した）。(2) 3章の「決まりの検査」の箇条から実行コマンドを消し、「検査する決まりの表 `RULES` と、層の地図・責務の持ち主・憲法3章を変えたときに直す所（先頭のコメント）は `tools/check.mjs` にある。」にした。
    *   修正後の確認: `node tools/check.mjs` は `check: OK（93 ファイル）`・終了コード 0。`node --test` は tests 572・pass 572・fail 0。本文は修正前の 3,483 字から 15 字減って 3,468 字（改行を除く。1章の箇条 -7、3章の箇条 -8）、最長の項目は変わらず 291 字（上限 300 字内）。U+FEFF は両ファイルとも 0 個。`git diff` は `PROJECT_ARCHITECTURE.md` の該当箇所と本RESの記録だけ。
    *   通しの監査の指摘による修正: (1) `tools/check.mjs` の先頭のコメント【書き足す手順】に、抜けていた `DOC_COMMENT_CONSTS`・`DOC_FILE_PATTERN`・`HTML_FILES` を1行ずつ足した（表 `RULES` と処理は変えていない）。(2) 上の「確認」の改行の記述を、`git ls-files --eol` の実際の結果（両ファイルとも `w/lf`、CRLF は一部のファイルだけ）に正した。

## 5. 懸念事項・要確認ポイント
* **(タスク4) 語の式の区切りはタスク6の表で守る**: `checkForbiddenTokens` は区切りを足さず、表の式をそのまま `code` に当てる。タスク6の `FORBIDDEN_TOKENS` の式は、前に `.` を許すかを行ごとに書くこと。2章 (4)・(5) で「前に `.` が無い」と書いた行の語（`Storage`・`location`・`window` など）だけ `(?<![\w$.])…(?![\w$])`、ほかの語（`localStorage`・`AudioContext`・`webkitAudioContext`・`URLSearchParams`・`requestAnimationFrame`・`addEventListener`・`getContext`・DOM操作の語など。持ち主自身が `window.localStorage` や `new window.AudioContext()` と書く）は `(?<![\w$])…(?![\w$])`（`window.localStorage`・`canvas.getContext` にも当たる）で書くこと。`.timeStamp`・`.currentTime` のように前が `.` であることを求める語は式の側で書く。目視推奨: 収集の三項演算子の除外は粗い（`?` が `:` の前の区切りまでにあれば除く）。
* **`resume()` は検査しない**: 開発資料2章の「`resume()` を呼ばない」は、メソッド名が一般的（ゲームの一時停止の再開などにも使える名前）で、呼ぶ相手が `AudioContext` かをコードから判定できないため、検査しない（`AudioContext` の作成は語 `AudioContext` で見る）。先頭のコメントの「検査しないもの」に書く。
* **名前の値の直書きは、別の意味で同じ文字列を書いても違反になる**: `js/names.js` の値（今は `'main'`・`'ui'`・`'se'`・`'ArrowLeft'` など）と文字列リテラルの全体が一致すると、意味が違っても違反になる。今の `js/` には無いが、`'main'`・`'ui'` のような短い値は将来ぶつかりうる。範囲は `js/` の文字列リテラルの全体の一致（import の指定を除く）に絞った。ぶつかって作業が止まるようなら、この行を「検査しないもの」に移す判断が要る。
* **`test/` を責務の持ち主の対象にしない**: `test/Storage*.test.js` は偽の `localStorage` を変数名・プロパティ名に使う（`const localStorage = createFakeLocalStorage()` など）。開発資料2章の「ほかで使わない」を、持ち主のテストを除くと読んで、責務の持ち主・時間の取得・`window` への追加の検査を `oz/`・`js/` だけに当てる。開発資料の文面にはテストの扱いが書かれていない（決まりの側に書き足すかは発注者の判断）。
* **開発資料の項目の長さの余裕**: 今の3章「自動テスト（`test/`）の名前と置き場」の箇条は 291 字で、300 字の上限に近い。最終タスクでこの箇条に書き足すと超えるので、この箇条には書き足さず、`tools/` に関わることは「実行環境」の箇条（今 84 字）か新しい箇条に分けて書く（2章「開発資料の更新予定」とタスク10に書いた）。今の文面「`test/` の外のファイルに付けない」は `tools/` にもそのまま当てはまるので、この箇条を書き換える必要は無い。
* **字数の数え方**: 「5,000 字」「300 字」は、改行を除いたコードポイント数で数える（CRLF・LF で結果が変わらないように）。今の本文は改行を除いて 3,194 字（改行を含めると 3,256 字）。空白・記号・Markdown の記法も1字に数える。
* **時間の取得の範囲を足した**: 憲法の「`performance.now()` など」を、`performance.now`・`Date.now`・引数の無い `new Date()`・`.timeStamp`・`.currentTime`（`Sound.js` を除く）・`oz/` の `requestAnimationFrame`（`GameLoop.js`・`Time.js` を除く）とした。`Sound` が `currentTime` を予定時刻だけに使い公開しないことは判定しない。
* **ファイルの責務定義にある細かい import の制限は表に入れない**: `UiButton` などの「UiSpec・UiMetrics・UiRect だけを import する」や、`Engine` の「Assets・Sound・Storage を import しない」は、開発資料の層の地図に無いファイル単位の決まりなので、表 `DEPENDENCIES` には入れない（層の地図の範囲だけを検査する）。必要なら後で表に行を足せる。ただし、開発資料2章の「ほかで `Storage` を呼ばず、`Sound` の音量に代入しない」は、`責務の持ち主` の語の検査で `oz/` も見る（2章 要件2 (4)）ので、Engine.js などが `Storage` を使えばそちらで違反になる。
* **字句の切り分けの限界**: 正規表現リテラルと割り算の `/` は直前の文字・語で見分けるため、`if (x) /re/.test(s)` のような書き方は誤って割り算とみなす。今のソースと検査のスクリプト・テストにはその書き方が無い。テンプレートリテラルの `${}` の中はテンプレートの中身として扱い、検査しない。
* **関係する範囲の外で読んだもの**: 表を持つファイルの先頭のコメントの書き方を見るため `oz/src/UiPartKinds.js` の1〜40行、サンプルの目印と宣言の並びを確かめるため `js/scenes/BootScene.js` の20〜32行・70〜92行を読んだ。また、今のソースが各検査に合格するかを確かめるため、`oz/`・`js/`・`test/` の全体に対して語（`localStorage`・`AudioContext`・`location`・`performance`・`window.`・`appendChild` など）と import 文と宣言の行を grep し、当たった行だけを見た（中身の動きは読んでいない）。
* **(タスク6) 表の式の目視推奨**: `URL の読み取り` の `window|document|globalThis|self` の `.location` は前に `.` を許す（`this.self.location` や `a.document.location` にも当たる。2章でこの行に「前に `.` が無い」と書いていないため）。`window[…]` への代入は括弧の中に `]` を含む書き方（`window[a[0]] = 1`）を拾わない。`NAMES` に `rule` を足したので、`NAMES` の形を変えるときは `checkFiles` と合わせる。`tools/check.mjs` 先頭のコメントの「検査しないもの」にこれらを書いた。
* **`tools/` と指紋の一覧**: `tools/` は `oz/` の外なので、`oz/FINGERPRINTS.txt` とそのテストには影響しない。
* **(タスク7) テストが決めた扱い（目視推奨）**: `checkFiles` は範囲外のパスの `.js` でも責務定義などを検査する（`assets/` を除くのは `collectFiles`）ので、テストでは範囲外の例に `.txt`・`.md` を使った。ドキュメントコメントのテストは、責務定義の直後の宣言が責務定義を「直前の JSDoc」とみなして合格する性質があるため、本文の先頭に宣言でない行を置いている（この性質を変えるときはテストの本文も見直す）。テストファイルに BOM を書くときは、ツールの書き込みで U+FEFF のエスケープが実際の文字に変わることがあるので、書いた後にバイトで 0 個を確かめる。
