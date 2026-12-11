# RES: 作業計画・作業レポート (Interrupt) : 決まりの検査の表に文字列リテラルの中身を見る項目を足す
* 参照元REQ: `./_log/req/261211_2230_Interrupt_決まりの検査の表に文字列リテラルの中身を見る項目を足す.md`

## 1. 作業目的
ゲームが「ある種類の文字列（例: キーの値 `'KeyA'`・`'ArrowLeft'`・`'Space'`）は、持ち主のファイルの外に書いたら違反」という責務の持ち主の決まりを、ゲームの決まりの表（`oz/README.md` 7章）に書けるようにする。あわせて、ルートの HTML の入口が「参照してよい先」を表に glob の一覧で書けるようにする。
そのために次を行う。
* 表に任意の項目 `FORBIDDEN_LITERALS`（`{ rule, scope, allowedIn, patterns, message }[]`。文字列リテラルの中身の全体に `patterns` を当てる）を足す。見る文字列リテラルの選び方は `NAMES` の検査と1か所の処理を使い回す。
* 表に任意の項目 `HTML_ALLOWED_REFS`（glob の一覧）を足す。参照を拾う処理とパスへのそろえ方は `HTML_FORBIDDEN_REFS` の検査と1か所の処理を使い回し、参照してはいけない先を優先する。
* `NAMES` の `allowLiterals` を省いた表を、TypeError ではなく分かる文の `Error` で止める。`oz/tools/checkGame.mjs` のコメント・`@throws` に `SOURCE_ROOTS` の `.`・空文字のエラーを書く。
* 自動テスト、`oz/README.md`（7-2・10章 10-5）、`tools/check.mjs` の先頭のコメントを直し、版を 0.3.3 に上げて指紋一覧を作り直す。
* 公開 API・`oz/src/`・`oz/three/`・標準の決まり・`FORBIDDEN_TOKENS`・`NAMES`（要件2を除く）・`HTML_FORBIDDEN_REFS` の今の当て方・ozengine-web の2つの表は変えない。

## 2. アーキテクチャ設計
### 全体の形（ファイルの置き場と import の向き）
* 新しいソースのファイルは作らない。新しい検査の関数は、各ファイルの先頭の責務定義に合う今のファイルに足す。
  * 文字列リテラルの検査 `checkForbiddenLiterals` → `oz/tools/checkTokens.mjs`（責務「語の検査。決まった場所の外で使ってはいけない語と、名前の値の直書きを見つける」。文字列リテラルの選び方 `isPlainString`・`isModuleSpecifier` がすでにここにあり、`NAMES` の検査と1か所の処理を使い回せる）。先頭の責務定義を「語と文字列」を含む形に直す。
  * 参照してよい先の照合 → `oz/tools/checkDeps.mjs` の `checkHtmlRefs`（責務にすでに「ルートの HTML の入口の参照先の検査」がある。参照を拾う処理・`normalizeHtmlRef` はこの関数の中の1か所だけ）。
  * 表の型・任意の項目名の一覧・当て方・表の検査 → `oz/tools/checkRunner.mjs`。
* import の向きは変わらない（`oz/tools/` → `oz/tools/` と `node:*` だけ。`checkRunner.mjs` が `checkTokens.mjs` から import する名前が1つ増えるだけ）。
* 新しい自動テストのファイルは、開発資料3章の名前の規則（`test/<対象モジュール名>[.<観点>].test.js`）に従い、表を通して確かめるので対象モジュールは `checkRunner` にする（`test/checkRunner.forbiddenLiterals.test.js`・`test/checkRunner.htmlAllowedRefs.test.js`）。どちらも `checkRunner.mjs` の export（`checkFiles`・`defineRules`）だけを通して確かめる。

### 要件1: 表に任意の項目 `FORBIDDEN_LITERALS` を足す
**`oz/tools/checkTokens.mjs`**
* 先頭の責務定義（3行以内のまま）を次の形にする。
  ```
  /**
   * 責務: 語と文字列の検査。決まった場所の外で使ってはいけない語（コードの中だけ）と文字列（文字列リテラルの中身の全体）、名前の値の直書きを見つける。
   * 語・文字列の一覧・ファイル名・範囲は持たず、検査の行（式・決まりの名前・説明）と名前の値は呼ぶ側から引数で受け取る。
   */
  ```
* **見る文字列リテラルの選び方を1か所にする**（`NAMES` の検査と使い回す。REQ「同じ判定を2か所に書かない」）。
  * 今 `checkNameLiterals` の中に直に書いてある import 属性の値の判定（`code.slice(Math.max(0, lit.start - 80), lit.start)` に `/(?<![\w$.])(?:with|assert)\s*\{\s*type\s*:\s*$/` を当てる）を、内部の関数 `isImportAttributeValue(code, lit)`（JSDoc 付き）に移す。正規表現と 80 は、それぞれドキュメントコメント付きの定数（例 `RE_IMPORT_ATTR_HEAD`・`ATTR_LOOKBEHIND`）にしてよい（中身は今と同じ）。
  * 内部の関数 `isCheckedString(code, lit)`（JSDoc 付き。名前は実装で決めてよい）を足す。中身は `isPlainString(code, lit) && !isModuleSpecifier(code, lit) && !isImportAttributeValue(code, lit)`。JSDoc に「値の検査（名前の値の直書き・決まった場所の外で書いてはいけない文字列）で見る文字列リテラル。空でない引用符の文字列と、`${` を含まずタグ付きでないテンプレートリテラル。import・export の指定と import 属性の値は除く。中身のエスケープは解かない」と、この判定を使う検査が2つあること（ここだけで決める）を書く。
  * `checkNameLiterals` のループを `if (!values.has(lit.value) || !isCheckedString(code, lit)) continue;` の形にする。3つの判定はどれも副作用の無い判定なので、順を変えても結果は今と同じ（REQ の停止条件に当たらない）。`collectNameValues` は `isPlainString` のままにする（置き場のファイルから値を集める処理で、選び方が違う。変えない）。
* **新しい export `checkForbiddenLiterals(file, scan, row)`**（JSDoc 付き。引数・戻り値の型は `checkForbiddenTokens` にそろえる。`row` は `{ rule: string, patterns: RegExp[], message: string }`、`scope`・`allowedIn` は呼ぶ側で見る）。
  * `row.patterns` の各式から、全体の一致を見る写しを作る: `new RegExp(`^(?:${p.source})$`, p.flags.replace(/[gym]/g, ''))`。内部の関数（例 `wholeMatch(pattern)`。JSDoc 付き）にする。
    * `^(?:…)$` で囲むので、表の式に `^`・`$` を書いても書かなくても同じ結果になる（`/Key[A-Z]/` は `'KeyA'` に合い、`'MyKeyAB'`・`'KeyAB'` には合わない）。囲みは捕捉しない括弧なので、式の中の後方参照の番号は変わらない。
    * 旗: `g`・`y` を外す（`test` の結果が `lastIndex` に左右されないように）。`m` も外す（`^`・`$` が行の区切りに合うと、改行を含むテンプレートリテラルで一部の行だけの一致が違反になり、全体の一致にならないため）。`i`・`s`・`u`・`v`・`d` は活かす。
    * 写しを作るので、表の正規表現の状態（`lastIndex`）は変えない。
  * `scan.literals` を出てきた順にたどり、`isCheckedString(scan.code, lit)` が真で、写しのどれかが `lit.value` に合えば違反を1件出す。**1つのリテラルにつき、1つの行（決まり）の違反は1件**（`patterns` の複数が合っても1件）。`FORBIDDEN_TOKENS` は「当たった所ごとに1件」で、文字列リテラルの「当たった所」はリテラルそのものなので、リテラルごとに1件にするとその対応が分かる。別の行（別の決まり）にも当たれば、行ごとに1件ずつ出る。
  * 違反: `{ path: file.path, line: lineOf(file.text, lit.start), rule: row.rule, message: `${row.message}: ${shown(JSON.stringify(lit.value))}` }`（`NAMES` の違反と同じく、短くして引用符で囲んだ形。`FORBIDDEN_TOKENS` と同じく「行の message: 当たったもの」の形）。
  * JSDoc の「対象にしないもの」: `${` を含むテンプレートリテラル、タグ付きテンプレート、正規表現リテラル、コメントの中、import・export の指定と import 属性の値、組み立てた文字列（`'Key' + 'A'`）、一部だけが合う文字列。中身のエスケープは解かず元の文字のまま当てる（`'\x4beyA'` は `KeyA` として扱わない）。`NAMES` の検査とは別々に動き、同じリテラルが両方に当たれば違反は2件になること。語の一覧・ファイル名・範囲は持たないこと。
* 表の各行の形（`patterns` が正規表現の配列か など）の検査はしない（今の `FORBIDDEN_TOKENS` にそろえる。`FORBIDDEN_TOKENS` の行の形も検査していない）。

**`oz/tools/checkRunner.mjs`**
* 表の型のドキュメントコメント `Rules`:
  * 前置きの「FORBIDDEN_TOKENS の patterns は、コメント・リテラルを空白にしたコードに `g` 付きで当てる。」の次の行に「FORBIDDEN_LITERALS の patterns は、文字列リテラルの中身の全体に当てる（`^`・`$` は要らない。`g`・`y`・`m` の旗は外して当てる）。」を足す。
  * `FORBIDDEN_TOKENS` の `@property` の次に `@property {{rule: string, scope: string[], allowedIn: string[], patterns: RegExp[], message: string}[]} [FORBIDDEN_LITERALS] 決まった場所の外で書いてはいけない文字列（文字列リテラルの中身の全体に当てる。見るリテラルは NAMES の直書きの検査と同じ）。1行が1つの決まり。` を足す。
* `OPTIONAL_KEYS` の `'FORBIDDEN_TOKENS'` の次に `'FORBIDDEN_LITERALS'` を足す。
* `checkFiles` の JS のファイルごとのループで、`FORBIDDEN_TOKENS` のループの直後に同じ形のループを足す: `scope` に合い `allowedIn` に合わない行ごとに `checkForbiddenLiterals(f, scan, row)` の結果を足す。`SKIP_PATHS` に合うファイル・`SOURCE_EXTENSIONS` でないファイルは、今の `normalized`・`scans` の絞り込みで見ない（追加の処理は要らない）。並びは今の最後の並べ替え（パス・行・足した順）のまま。同じ行に `FORBIDDEN_LITERALS` と `NAMES` の違反が出るときは、足した順で `FORBIDDEN_LITERALS` が先になる。
* `import` の行に `checkForbiddenLiterals` を足す。

**`oz/tools/checkGame.mjs`**: 処理は変えない（`withStandardRules` は `...rest` でゲームの表の項目をそのまま渡し、標準の決まりは `FORBIDDEN_LITERALS` に何も足さない）。このことを `withStandardRules` の JSDoc に1文で書く（要件1b・要件2と一緒に直す）。

### 要件1b: 表に任意の項目 `HTML_ALLOWED_REFS` を足す
**`oz/tools/checkDeps.mjs`**
* `checkHtmlRefs(file, forbidden, allowed = null)` に3つ目の引数を足す（`allowed`: `string[] | null`。`null` は参照してよい先の照合をしない）。参照を拾う処理（タグ・属性・import map の読み取り）と `normalizeHtmlRef` は今の1か所のまま、内部の `judge` の中だけを次の形にする。
  1. `ref = normalizeHtmlRef(value)`。`null`（空・スキーム付き・`//` 始まり）なら何もしない（今までどおり。`#` だけの値は `?`・`#` より後を除くと空になり、見ない）。
  2. `forbidden` のどれかに合えば、今までどおりの違反を1件出して終わる（参照してよい先の照合はしない。参照してはいけない先を優先）。
  3. `allowed` が `null` でなく、`allowed` のどれにも合わなければ、違反を1件出す: 決まりの名前は `RULE_DEPS`（`importの向き`）、中身は `参照先 '${value}'（${ref}）は参照してよい先（${list}）のどれにも合いません`（`list` は `allowed.join('・')`、空の一覧なら `なし`。`checkImports` の「許される先」の文と同じ並べ方）。
* `../` でルートの外へ出る参照先は、`normalizeHtmlRef` が `../x` の形で返すので、一覧に合わなければ違反になる（そろえ方は変えない）。import map の `/` で終わる値（`./assets/`）は `assets/` にそろい、`matchGlob('assets/', 'assets/**')` は合う（`**` は空の並びにも合う）ので、`assets/**` の一覧で許せる。
* `checkHtmlRefs` の JSDoc: 「参照してはいけない範囲に当たらないか」に、参照してよい先（`allowed`）を渡したときの照合・優先の順・1つの参照先に違反は1件だけ・`allowed` が `null` なら照合しないことを足し、`@param {string[] | null} [allowed]` を書く。対象にしないもの（HTML コメントの中・URL・空の値など）は今の文のまま、両方の照合に当てはまると分かる形にする。
* 先頭の責務定義は今の文（「ルートの HTML の入口の参照先の検査」）のままで足りる（変えない。2行目の「禁止の範囲は呼ぶ側から引数で受け取る」を「許す・禁止の範囲」にする程度の直しはしてよい。3行以内のまま）。

**`oz/tools/checkRunner.mjs`**
* `Rules` の `HTML_FORBIDDEN_REFS` の `@property` の次に `@property {string[]} [HTML_ALLOWED_REFS] ルートの HTML の入口（HTML_FILES）が参照してよい先。書くと、どれにも合わない参照先が違反になる（HTML_FORBIDDEN_REFS に合う参照先は、そちらの違反だけを出す）。外部の URL は見ない。` を足す。
* `OPTIONAL_KEYS` の `'HTML_FORBIDDEN_REFS'` の次に `'HTML_ALLOWED_REFS'` を足す。
* `checkFiles` の HTML の枝を `if (rules.HTML_FORBIDDEN_REFS || rules.HTML_ALLOWED_REFS) out.push(...checkHtmlRefs(f, rules.HTML_FORBIDDEN_REFS ?? [], rules.HTML_ALLOWED_REFS ?? null));` にする。`HTML_FORBIDDEN_REFS` だけの表は `allowed` が `null` で今と同じ結果、どちらも無い表は今までどおり呼ばない。
* 一覧の形の検査はしない（今の `HTML_FORBIDDEN_REFS` にそろえる）。

**`oz/tools/checkGame.mjs`**: 処理は変えない（標準の決まりは `HTML_FORBIDDEN_REFS` の先頭に `tools/**`・`oz/tools/**` を足すだけで、`HTML_ALLOWED_REFS` はそのまま渡る）。ゲームの表で一覧に `tools/**` を入れても、参照してはいけない先が優先されるので違反のまま（1件）。

### 要件2: `oz/tools/` の残り2つを直す
* `oz/tools/checkRunner.mjs` の `validateRules` に、必須の項目の検査の後で次を足す: `rules.NAMES` があり（`undefined` でなく）、`rules.NAMES?.allowLiterals` が配列でなければ `Error` を投げる。文は例 `決まりの表の NAMES に必須の中身がありません: allowLiterals（{ value, scope }[]。使わないなら空の配列 [] を書きます）`。`checkFiles`・`collectFiles`・`runCheck` の入口で、項目名の検査と同じ時期に止まる（名前の値の置き場が入力に無いときも止まる）。省いたときに空の一覧とみなす形にはしない。`validateRules` の JSDoc と `Rules` の `NAMES` の `@property` に「`allowLiterals` は必須の中身（省くと `Error`）」を書く。
  * ozengine-web の表への影響: `tools/check.mjs` の `NAMES` は `allowLiterals: []` を持つ。`tools/checkRepo.mjs` の表に `NAMES` は無い。今の自動テストの `NAMES` もすべて `allowLiterals` を持つ。結果は変わらない。
* `oz/tools/checkGame.mjs`（`validateGameTable` の動きは変えない）:
  * 先頭のコメントの「検査の対象」の行を「ゲームの検査は oz/ の中を集めない（SOURCE_ROOTS に oz・oz/ で始まるフォルダ・`.`・空文字（ルート全体）を入れるとエラー。…）」の形にする。
  * `withStandardRules`・`checkGameFiles`・`runGameCheck` の `@throws` の SOURCE_ROOTS の部分を「SOURCE_ROOTS に oz/ を含むフォルダ・`.`・空文字があるとき」にする。`checkGameFiles`・`runGameCheck` は今「表の GAME_SCOPE・SOURCE_ROOTS・項目名が正しくないとき」なので、SOURCE_ROOTS の `.`・空文字と、`NAMES` の `allowLiterals` が無いとき（checkRunner の表の検査）が分かる形にする。`runGameCheckIfDirect` は `@throws` を持たないので、同じ `@throws` を足す（直接実行のときだけ投げる、と書く）。
  * `withStandardRules` の JSDoc に「ゲームの表の FORBIDDEN_LITERALS・HTML_ALLOWED_REFS などの項目はそのまま渡す（標準の決まりは足さない）」を1文足す。

### 要件3: 自動テスト
今の自動テストの期待値は変えない（足すだけ）。各テストファイルの先頭の責務定義は3行以内、補助関数には JSDoc を付ける。

**`test/checkRunner.forbiddenLiterals.test.js`（新規）** — `checkFiles`・`defineRules` だけを import する。表は `{ SOURCE_ROOTS: ['src', 'lib'], SOURCE_EXTENSIONS: ['.js'], FORBIDDEN_LITERALS: [行] }` のようにテストの中で作る（`HEAD` などは書かず、責務定義を持たない1行のソースで確かめられるようにする）。少なくとも次を確かめる。
* 範囲: `scope: ['src/**'], allowedIn: ['src/keys.js']` で、`src/a.js` の `'KeyA'` は違反、`src/keys.js` の `'KeyA'` は違反にならない、`lib/b.js`（`scope` の外）は違反にならない。
* 全体の一致: `/Key[A-Z]/` で `'MyKeyAB'`・`'KeyAB'`・`'xKeyA'` は違反にならず `'KeyA'` は違反。同じ入力を `/^Key[A-Z]$/` で検査しても同じ結果。`|` を含む式（`/Space|Key[A-Z]/`）で `'SpaceX'` が違反にならない（囲みの括弧の確かめ）。`i` の旗（`/keya/i`）が `'KeyA'` に合う。
* 見る文字列リテラル: `'KeyA'`・`"KeyA"`・`` `KeyA` `` は違反。`` `Key${x}` ``、`` tag`KeyA` ``、`// 'KeyA'`、`/* "KeyA" */`、`/KeyA/`、`import x from 'KeyA';`・`import('KeyA')`・`export * from 'KeyA';`（指定）、`import d from './d.json' with { type: 'KeyA' };`（import 属性の値）、`''`（空）は違反にならない（式は `/Key[A-Z]/` などで、各書き方が別の行なら違反の行で確かめる）。エスケープは解かない（`'\x4beyA'` は違反にならない）。
* `g` の旗: `g` 付きの式（同じ RegExp の値）を表に入れ、同じ表で `checkFiles` を2回呼んで結果が同じで、2回目の後も `lastIndex` が `0` のまま（`y` の旗の式も1つ確かめてよい）。
* 違反の中身: `rule` が行の `rule`、`message` が `` `${行の message}: "KeyA"` `` の形。`patterns` の2つが同じリテラルに合っても違反は1件。
* `NAMES` との重なり: `NAMES`（置き場 `src/names.js` に `{ a: 'KeyA' }`、`allowLiterals: []`）と `FORBIDDEN_LITERALS`（`allowedIn: ['src/names.js']`）を両方書き、`src/a.js` の `'KeyA'` で同じ行に2件（決まりの名前と中身で、それぞれの検査のものと分かる）。`NAMES` に無い `'KeyZ'` は `FORBIDDEN_LITERALS` の1件だけ。
* 表の検査: `FORBIDDEN_LITERALS` を書いた表で `checkFiles` が `Error` を投げない（上のテストが兼ねてよいが、名前の分かるテストを1つ置く）。
* 違反の並びがパス・行の順になること（2つのファイル・複数の行で確かめる）。

**`test/checkRunner.htmlAllowedRefs.test.js`（新規）** — `checkFiles`・`defineRules` だけを import する。表は `{ SOURCE_ROOTS: ['src'], SOURCE_EXTENSIONS: ['.js'], HTML_FILES: ['page.html'], HTML_ALLOWED_REFS: ['js/**', 'assets/**', 'oz/index.js', 'oz/three/index.js', 'oz/three/vendor/**'] }` を基本にする（入力は `page.html` だけ）。少なくとも次を確かめる。
* 合格: `<script type="module" src="./js/main.js">`、`<link rel="icon" href="./assets/icon/a.png">`、import map `{"imports":{"oz":"./oz/index.js","oz/three":"./oz/three/index.js","three":"./oz/three/vendor/three.module.js","assets/":"./assets/"}}`（`/` で終わる値を含む）。ozengine-web の `index.html` と同じ形の参照先の並びが、この一覧で合格すること（中身は文字列でテストに書く。ファイルは読まない）。
* 違反（それぞれ1件、決まりの名前 `importの向き`、行が合う）: `<script src="./other/x.js">`（地図に無いフォルダ）、`<link href="./style.css">`（ルートのファイル）、`<script src="../outside/x.js">`（`../` で外へ出る）、import map の値 `"x": "./other/x.js"`、`/` で終わる値 `"lib/": "./lib/"`。中身に参照先の値・そろえたパス・一覧（`js/**` など）が出る。
* 見ない: `https://example.com/a.css`・`//cdn.example.com/a.js`・`data:image/png;base64,AA`・`<!-- <script src="./other/x.js"></script> -->`・`href="#top"`・`href="#"`・`src=""` は、一覧に無くても違反にならない。
* 空の一覧 `HTML_ALLOWED_REFS: []` では、見る参照先（`./js/main.js`）が違反になり、中身の一覧が `なし`。
* 両方を書いたとき: `HTML_FORBIDDEN_REFS: ['js/secret/**']` と一覧 `['js/**']` で `./js/secret/a.js` は違反1件だけで、中身が参照してはいけない先の文（`参照してはいけない範囲`）。`./other/x.js` は参照してよい先の違反1件。
* 項目を書かない表: `HTML_FORBIDDEN_REFS` だけの表、どちらも無い表では、`./other/x.js` は違反にならない。
* 表の検査: `HTML_ALLOWED_REFS` を書いた表で `checkFiles` が `Error` を投げない。

**`test/checkRunner.test.js`（更新）** — テストを1つ足す: `NAMES` で `allowLiterals` を省いた表は、`checkFiles` が `Error`（`TypeError` でない。`assert.throws` の検証関数で `e instanceof Error && !(e instanceof TypeError)` と文に `allowLiterals` を含むことを確かめる）を投げる。名前の値の置き場が入力に無いとき（`checkFiles([], …)`）も投げる。先頭の責務定義はすでに「allowLiterals」を含むので変えない。

**`test/checkGame.test.js`（更新）** — テストを足す。
* ゲームの表に `FORBIDDEN_LITERALS` を書くと、`checkGameFiles` でそのまま当たる（範囲の中の違反・`allowedIn` の合格）。`withStandardRules` の結果の `FORBIDDEN_LITERALS` がゲームの表のものと同じ（標準の決まりは足さない）。
* ゲームの表に `HTML_ALLOWED_REFS` を書くと当たる（一覧の外の参照先が違反）。一覧に `tools/**`・`oz/tools/**` を入れても、`./tools/check.mjs`・`./oz/tools/checkGame.mjs` は違反1件だけで、中身が参照してはいけない先の文。
* 今の `withStandardRules` のテスト（`FORBIDDEN_TOKENS.length` が 5 など）の期待値は変えない。
* 先頭の責務定義に「ゲームの表の項目がそのまま渡ること」を入れる場合は3行以内のまま直す。

### 要件4: 資料
**`oz/README.md` 7-2**
* 表の `HTML_FORBIDDEN_REFS` の行の後ろに `HTML_ALLOWED_REFS` の行を足す。書くこと: 任意。ルートの HTML の入口が参照してよい先（glob の一覧）。書くと、一覧のどれにも合わない参照先がすべて違反（空の一覧なら、見る参照先はすべて違反）。見る参照先は `HTML_FORBIDDEN_REFS` と同じ（開始タグの `src`・`href` と import map の `imports` の値。`/` で終わる値も見る。HTML コメントの中・空の値は見ない）。外部の URL（スキーム付き・`//` 始まり）は見ない。参照してはいけない先（`HTML_FORBIDDEN_REFS` と標準の決まりの `tools/**`・`oz/tools/**`）に合う参照先は、一覧に合っていてもそちらの違反（1件）。例 `['js/**', 'assets/**', 'oz/index.js', 'oz/three/index.js', 'oz/three/vendor/**']`。
* 表の `FORBIDDEN_TOKENS` の行の後ろに `FORBIDDEN_LITERALS` の行を足す。書くこと: 任意。決まった場所の外で書いてはいけない文字列（責務の持ち主を守る）。`{ rule, scope, allowedIn, patterns, message }[]`。`scope` のファイルのうち `allowedIn` に合わないもので、文字列リテラルの中身の全体が `patterns` のどれかに合ったら違反（1つのリテラルに1つの行で1件）。`^`・`$` は要らない（全体の一致はエンジンが見る）。`g`・`y`・`m` の旗は外して当てる。例: キーの値（`'ArrowLeft'`・`'KeyA'` など）を `js/keymap.js` の外に書かせない。
* 表の下の箇条書きに1つ足す（行が長くなりすぎるため）: `FORBIDDEN_LITERALS` が見る文字列リテラルは `NAMES` の直書きの検査と同じ（引用符の文字列と、`${` を含まずタグ付きでないテンプレートリテラル。どちらも空でないもの。import・export の指定と import 属性の値、`${` を含むテンプレート、タグ付きテンプレート、正規表現リテラル、コメントの中は見ない。中身のエスケープは解かず、元の文字のまま当てる）。`NAMES` の名前の値と同じ値を `FORBIDDEN_LITERALS` でも見張ると、同じ所に違反が2件出るので、同じ値を両方で見張らない。
* `NAMES` の行の「`allowLiterals` は必須の中身」に「省くと検査が `Error` で止まる」を足す。
* 表の前の段落・ほかの行は変えない。

**`oz/README.md` 10章**
* 冒頭の文を 10-5 を含む形にする: 「…古い順に（10-1、10-2、10-3、10-4、10-5 の順に）すべて行う。0.2.0 より前の版からなら 10-1 から 10-5 までを、0.2.0 から 0.3.0 より前の版からなら 10-2 から 10-5 までを、0.3.0 からなら 10-3 と 10-4 と 10-5 を、0.3.1 からなら 10-4 と 10-5 を、0.3.2 からなら 10-5 だけを行う。…」（置き換えと 9-4 は1回でよい、の文は残す）。
* 10-4 の後（11章の見出しの前）に `### 10-5. 0.3.3 に置き換えるとき` を足す。冒頭の文は 10-4 と同じ形（「0.3.3 より前の `oz/` を使っているゲームで…。0.3.2 より前の `oz/` から置き換えるときは、10-4 も先に行う（0.3.1 より前からなら 10-3 も、0.3.0 より前からなら 10-2 も、0.2.0 より前からなら 10-1 も）」）。箇条書き:
  * 公開 API は変わらない（`oz/ENGINE_API.md` と分冊の使い方は変わらない）。5-2 の貼る文面も変わらない（差し替えは要らない）。
  * 決まりの表に任意の項目 `FORBIDDEN_LITERALS`（文字列の値の持ち主。キーの値など）と `HTML_ALLOWED_REFS`（ルートの HTML の入口が参照してよい先）が足された（7-2）。使うゲームだけが表に書けばよい。使わないゲームは何もしなくてよい。
  * 表で `NAMES` の `allowLiterals` を省いていると、検査が `Error` で止まる（今までは名前の値の置き場があると TypeError で止まっていた）。7-2 のとおり `allowLiterals`（使わないなら `[]`）を書く。
  * `.claude/settings.json` に足す規則は無い（4つの規則のまま）。
  * 置き換えた後、`node tools/check.mjs` が合格する（7-4）。
* 10-5 の表「置き換えの手順と、その後に行うこと」（10-4 と同じ列）:
  | 順 | 誰が | 何をする | 期待する結果 |
  | 1 | 発注者 | 9-1 の順1〜5で `oz/` を置き換える（9-1 の順7のコミットは、この表の最後の順まで終えてから行う） | 8章の照合で `OK` と出る |
  | 2 | Claude Code | `node tools/check.mjs` を実行する。`NAMES` の `allowLiterals` が無いという `Error` で止まったら、表の `NAMES` に `allowLiterals: []` を足す | 合格する（7-4） |
  | 3 | Claude Code | 文字列の値の持ち主（キーの値など）や、ルートの HTML の入口が参照してよい先を検査したいゲームは、表に `FORBIDDEN_LITERALS`・`HTML_ALLOWED_REFS` を書く REQ をゲームの流れで作る（使わないなら不要） | REQ ができる（不要なら何もしない） |
  | 4 | 発注者と Claude Code | 9-4（9-1 の順6）を行う | `js/` を直す REQ ができる（直すものが無ければ不要） |
* 10-1〜10-4 の中身は変えない。

**`tools/check.mjs`** — 先頭のコメント「書き足す手順」だけに2行足す（表 `RULES` とほかの行は変えない）。
* 「保存・音量・URL の読み取り・名前の値の持ち主を…」の行の後ろ（サンプルコードの目印の続きの行の後）に: ` *  - 文字列の値（キーの値など）の持ち主を足す・移したら FORBIDDEN_LITERALS の行（名前の値なら NAMES。同じ値を両方で見張らない）。`
* 「ルートの HTML の入口（index.html のような起動ページ）を足したら HTML_FILES。」の行の後ろに: ` *  - ルートの HTML の入口が参照してよい先を決めるなら HTML_ALLOWED_REFS（参照先のフォルダを足したら一覧も直す）。`

**ソースのコメント**: `checkRunner.mjs` の `Rules`（要件1・1b・2）、`checkTokens.mjs` の先頭の責務定義（要件1）、`checkDeps.mjs` の `checkHtmlRefs` の JSDoc（要件1b）、`checkGame.mjs` の先頭のコメント・`@throws`（要件2）。

### 要件5: 版と指紋
* `oz/VERSION` を `0.3.3` にする（改行の有無は今のファイルに合わせる）。
* `oz/` を変えるタスク（タスク1〜4）の途中では指紋一覧を作り直さず、タスク5で `oz/VERSION` を上げてから1回だけ作り直す（`test/FINGERPRINTS.test.js` の `HINT` のドキュメントコメントのコマンド。手で編集しない）。タスク1〜4の確かめでは `test/FINGERPRINTS.test.js` の指紋の不一致の失敗だけが残ってよい（ほかは失敗しないこと）。タスク5の後は `node --test` が `fail 0`。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./oz/tools/` - 決まりの検査の共通の部分（`checkTokens.mjs`・`checkDeps.mjs`・`checkRunner.mjs` を更新、`checkGame.mjs` はコメントだけ更新。`checkScan.mjs` は変えない）
    *   `./oz/` - 入口の資料 `README.md`、`VERSION`、`FINGERPRINTS.txt`
    *   `./tools/` - 土台の検査 `check.mjs`（先頭のコメントだけ）
    *   `./test/` - 自動テスト（`checkRunner.forbiddenLiterals.test.js`・`checkRunner.htmlAllowedRefs.test.js` を新規、`checkRunner.test.js`・`checkGame.test.js` を更新）
*   **関連する論理クラス**: 表の型 `Rules` と `OPTIONAL_KEYS`・`validateRules`・`checkFiles`（`checkRunner.mjs`）、`checkForbiddenLiterals`（新規）・`isCheckedString`（新規の内部の関数）・`isImportAttributeValue`（新規の内部の関数）・`checkNameLiterals`（`checkTokens.mjs`）、`checkHtmlRefs`（`checkDeps.mjs`）、`withStandardRules`・`checkGameFiles`・`runGameCheck`・`runGameCheckIfDirect`（`checkGame.mjs`。コメントだけ）

### 参照する責務
*   開発資料1章: `oz/` はエンジン本体（ゲームへ丸ごとコピーされる単位）。`oz/tools/` は決まりの検査の共通の部分とエンジンの標準の決まり（Node.js で実行し、ブラウザでは読まない）。`tools/` の `check.mjs` は土台の検査（ゲームに写す）、`checkRepo.mjs` はこのリポジトリだけの検査。`test/` は自動テスト（`oz/` の外に置く）。
*   開発資料1章の依存の向き: `oz/tools/` → `oz/tools/` と `node:*` だけ。`oz/index.js`・`oz/src/`・`oz/three/`・`js/`・ルートの HTML は `oz/tools/` を参照しない。`tools/` → `tools/`・`oz/tools/`・`node:*`。`test/` → `oz/src/`・`oz/three/src/`・`oz/tools/`・`tools/`。
*   開発資料3章: 自動テストの名前は `test/<対象モジュール名>[.<観点>].test.js`。`test/` にテスト以外の `.js` を置かず、補助関数は各テストファイルの中に書く。確かめ方は、対象のモジュールが export しているものだけを通し、テストのためにソースを変えない。`package.json` は作らず Node.js の標準モジュールだけを使う。決まりの検査の表は `tools/check.mjs` と `tools/checkRepo.mjs` にあり、直す所は各表のファイルの先頭のコメントにある。
*   憲法3章: エンジンの検査のスクリプト（`oz/tools/`）に土台のファイル名や `test/` の置き場を書かない（ゲーム固有知識の混入禁止）。`oz/tools/` は公開APIの入口ではない。先頭の責務定義は3行以内で、責務を逸脱するロジックを足さない。JSDoc の義務。決まりと手順はソースに書く（守る側のドキュメントコメント・表のファイルの先頭のコメント）。
*   REQ の制約: `oz/tools/` の処理にフォルダ名・ファイル名・語（`KeyA`・`js/keymap.js` など）を書かない（例は資料とテストにだけ書く）。見る文字列リテラルの選び方と、HTML の参照先を拾う処理・そろえ方は、それぞれ1か所の処理を使い回す。
*   今の先頭の責務定義:
    *   `oz/tools/checkRunner.mjs` = 決まりの表を引数で受け取り、作業ツリーのファイルを集めて各検査（check*.mjs）に当て、結果を並べて出力する。プロジェクト固有の名前（フォルダ名・ファイル名・語）は持たない。表そのものはゲーム・リポジトリ側が持つ。（変えない）
    *   `oz/tools/checkTokens.mjs` = 語の検査。決まった場所の外で使ってはいけない語（コードの中だけ）と、名前の値の直書きを見つける。語の一覧・ファイル名・範囲は持たず、検査の行（式・決まりの名前・説明）と名前の値は呼ぶ側から引数で受け取る。（要件1で「語と文字列」の形に直す）
    *   `oz/tools/checkDeps.mjs` = import の向きの検査。import の指定の取り出し、指定からリポジトリ内のパスへの解決、許された向きとの照合、ルートの HTML の入口の参照先の検査を行う。フォルダ名・ファイル名・許される向きの表は持たず、許される先・import map・禁止の範囲は呼ぶ側から引数で受け取る。
    *   `oz/tools/checkScan.mjs` = 検査のスクリプトの共通の下ごしらえ（JS の切り分け、行番号、glob）。型 `SourceFile`・`Violation`・`LiteralToken`・`JsScan` を定義する。（変えない）
    *   `oz/tools/checkGame.mjs` = エンジンの標準の決まりを持ち、ゲームの表に足して検査する（ゲームの検査の入口）。標準の決まりを当てる範囲は表の GAME_SCOPE で受け取り、プロジェクト固有の名前は持たない。（変えない）
    *   `tools/check.mjs` = 土台の決まりの表 RULES を持ち、oz/tools/ の検査（checkGame.mjs）に渡す入口。（変えない）

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし。
    *   1章: 新しいフォルダ・ファイルは無く（自動テストのファイルは `test/` の中）、import の向きも変わらない。
    *   2章: 責務の持ち主の行は足さない（今回はゲームが表に書くための項目を足すだけで、ozengine-web の持ち主は変わらない。土台のキーの値は今までどおり `js/names.js` の名前の値）。
    *   3章: ソースの引き方は変わらない（表の項目の意味は `checkRunner.mjs` の `Rules` と `oz/README.md` 7-2 にある）。
*   各タスクの実行時に影響が分かったときは、この欄へ追記する（反映はタスク6）。

## 3. タスクリスト
*   [x] タスク1: 表に `FORBIDDEN_LITERALS` を足す（文字列リテラルの選び方を1か所にし、新しい検査を足して表に通す）
    *   **監査** : あり（新しい検査の処理、`NAMES` の検査と処理を使い回す変更、表の項目名の追加）
    *   **対象ファイル** :
        *   `./oz/tools/checkTokens.mjs` : 更新（先頭の責務定義、`isImportAttributeValue`・`isCheckedString` を足し `checkNameLiterals` から使う、`checkForbiddenLiterals` を足す）
        *   `./oz/tools/checkRunner.mjs` : 更新（`Rules` の前置きと `FORBIDDEN_LITERALS` の `@property`、`OPTIONAL_KEYS`、`checkFiles` のループ、import）
        *   `./test/checkRunner.forbiddenLiterals.test.js` : 新規
    *   **作業内容** :
        *   2章「要件1」の `checkTokens.mjs` と `checkRunner.mjs` の変更を入れる。`checkNameLiterals` の結果を変えない（今の `test/check.test.js`・`test/checkRunner.test.js` の名前の値のテストが通ること）。`oz/tools/` に語・ファイル名を書かない。
        *   2章「要件3」の `test/checkRunner.forbiddenLiterals.test.js` を作る。
        *   新しい関数・定数に JSDoc を付ける（`tools/checkRepo.mjs` の `DOC_COMMENTS` は `oz/**` の 0字下げの const にも求める）。
        *   確かめ: 変更・作成した `.mjs`・`.js` の構文チェック（`node --input-type=module --check < <ファイル>`）、`node --test`（`test/FINGERPRINTS.test.js` の指紋の不一致の失敗だけが残り、ほかは失敗しない）、`node tools/check.mjs && node tools/checkRepo.mjs`（合格）。
        *   JSDoc の記載漏れが無いことを確かめ、4章の「タスク1」に記録する。開発資料に影響があれば2章の更新予定へ追記する（資料本体は直さない）。

*   [x] タスク2: 表に `HTML_ALLOWED_REFS` を足す（参照してよい先の照合）
    *   **監査** : あり（新しい検査の処理、`HTML_FORBIDDEN_REFS` の検査と処理を使い回す変更、表の項目名の追加）
    *   **対象ファイル** :
        *   `./oz/tools/checkDeps.mjs` : 更新（`checkHtmlRefs` の引数 `allowed` と照合、JSDoc。必要なら先頭の責務定義の2行目）
        *   `./oz/tools/checkRunner.mjs` : 更新（`Rules` の `HTML_ALLOWED_REFS` の `@property`、`OPTIONAL_KEYS`、`checkFiles` の HTML の枝）
        *   `./test/checkRunner.htmlAllowedRefs.test.js` : 新規
    *   **作業内容** :
        *   2章「要件1b」の `checkDeps.mjs` と `checkRunner.mjs` の変更を入れる。参照を拾う処理と `normalizeHtmlRef` は変えず、`judge` の中だけで照合する。`HTML_FORBIDDEN_REFS` だけの表・どちらも無い表の結果を変えない（`test/check.test.js` の HTML の参照先のテストが通ること）。
        *   2章「要件3」の `test/checkRunner.htmlAllowedRefs.test.js` を作る。
        *   確かめ: 構文チェック、`node --test`（`test/FINGERPRINTS.test.js` の指紋の不一致の失敗だけが残る）、`node tools/check.mjs && node tools/checkRepo.mjs`（合格）。
        *   JSDoc の記載漏れが無いことを確かめ、4章の「タスク2」に記録する。開発資料に影響があれば2章の更新予定へ追記する。

*   [x] タスク3: `NAMES` の `allowLiterals` の表の検査、`checkGame.mjs` のコメントと、ゲームの表のテスト
    *   **監査** : あり（表の形の検査の変更、ファイルをまたぐ確かめ（ゲームの表の項目が `checkRunner.mjs` にそのまま渡ること））
    *   **対象ファイル** :
        *   `./oz/tools/checkRunner.mjs` : 更新（`validateRules` と JSDoc、`Rules` の `NAMES` の `@property`）
        *   `./oz/tools/checkGame.mjs` : 更新（先頭のコメントの「検査の対象」の行、`withStandardRules`・`checkGameFiles`・`runGameCheck`・`runGameCheckIfDirect` の JSDoc。処理は変えない）
        *   `./test/checkRunner.test.js` : 更新（テストを1つ足す）
        *   `./test/checkGame.test.js` : 更新（テストを足す。必要なら先頭の責務定義）
    *   **作業内容** :
        *   2章「要件2」の変更を入れる（`validateGameTable` と標準の決まりは変えない）。
        *   2章「要件3」の `test/checkRunner.test.js`・`test/checkGame.test.js` のテストを足す。今のテストの期待値は変えない。
        *   確かめ: 構文チェック、`node --test`（`test/FINGERPRINTS.test.js` の指紋の不一致の失敗だけが残る）、`node tools/check.mjs && node tools/checkRepo.mjs`（合格）。
        *   JSDoc の記載漏れが無いことを確かめ、4章の「タスク3」に記録する。開発資料に影響があれば2章の更新予定へ追記する。

*   [x] タスク4: 資料（`oz/README.md` 7-2・10章 10-5、`tools/check.mjs` の先頭のコメント）
    *   **監査** : なし（2章に決めた文と表を足すだけの資料の文面とコメント）
    *   **対象ファイル** :
        *   `./oz/README.md` : 更新（7-2 の表の2行・`NAMES` の行の1文・箇条書き1つ、10章の冒頭の文、10-5 の新しい節）
        *   `./tools/check.mjs` : 更新（先頭のコメント「書き足す手順」に2行。表 `RULES` は変えない）
    *   **作業内容** :
        *   2章「要件4」の `oz/README.md` と `tools/check.mjs` の変更を入れる。7-2・10章のほかの行・節、10-1〜10-4 の中身は変えない。
        *   確かめ: `tools/check.mjs` の構文チェック、`node --test`（`test/FINGERPRINTS.test.js` の指紋の不一致の失敗だけが残る）、`node tools/check.mjs && node tools/checkRepo.mjs`（合格）。
        *   4章の「タスク4」に記録する。開発資料に影響があれば2章の更新予定へ追記する。

*   [x] タスク5: 版を 0.3.3 に上げ、指紋一覧を作り直し、全体とゲームの表での動きを確かめる
    *   **監査** : なし（版の更新と指紋一覧の作り直し、リポジトリの外での確かめ。判断の要らない変更）
    *   **対象ファイル** :
        *   `./oz/VERSION` : 更新（`0.3.3`）
        *   `./oz/FINGERPRINTS.txt` : 作り直し
    *   **作業内容** :
        *   `oz/VERSION` を `0.3.3` にしてから、`test/FINGERPRINTS.test.js` の `HINT` のドキュメントコメントのコマンド（Git Bash、リポジトリのルート）で `oz/FINGERPRINTS.txt` を作り直す（手で編集しない）。
        *   確かめ: `node --test` が `fail 0`（件数を4章に書く。今の 845 件にタスク1〜3で足した件数を足した数）、`node tools/check.mjs && node tools/checkRepo.mjs` が合格。
        *   ゲームの表での確かめ（REQ のテストプレイ2。リポジトリの中は変えない）: リポジトリの外の一時フォルダ（例 `mktemp -d`）に `index.html`・`oz/`・`js/`・`assets/`・`tools/check.mjs` だけを写す。写した `tools/check.mjs` の表に、例 `FORBIDDEN_LITERALS: [{ rule: '責務の持ち主', scope: ['js/**'], allowedIn: ['js/names.js'], patterns: [/Arrow(?:Left|Right|Up|Down)|Space|Key[A-Z]/], message: 'キーの値は js/names.js だけが持ちます' }]` を足し、`node tools/check.mjs` を実行して、足しただけの状態で写した `js/` に違反が出るか（出たらどのファイル・値か）を4章に書く（直さない。土台の `js/scenes/` に `'KeyM'` などの定数がある）。続いて、写した `js/` の `js/names.js` 以外のファイルの関数の中（0字下げの const にするとドキュメントコメントの違反が混ざるので避ける）に `'ArrowLeft'` を1行書いて、同じ行に `NAMES` と `FORBIDDEN_LITERALS` の違反が2件出ること、`'KeyZ'` を書いて `FORBIDDEN_LITERALS` の違反だけが1件出て文に表の `message` と `"KeyZ"` が出ること、`'MyKeyZ'` と `` `Key${x}` `` を書いても違反が増えないことを確かめる。書き足した行（表の行とソースの行）を消すと合格に戻ることを確かめる。
        *   HTML の確かめ（REQ のテストプレイ3。同じ一時フォルダ）: 写した `tools/check.mjs` の表に `HTML_ALLOWED_REFS: ['js/**', 'assets/**', 'oz/index.js', 'oz/three/index.js', 'oz/three/vendor/**']` を足すと合格する。写した `index.html` に `<script src="./other/x.js"></script>` を足すと違反が1件出る。それを消し、一覧に `'tools/**'` を足して `<script src="./tools/check.mjs"></script>` を書くと、参照してはいけない先の違反が1件だけ出る。それを消し、`<link rel="stylesheet" href="https://example.com/a.css">` を書いても違反にならない。確かめたら一時フォルダを消す。各段の出力を4章に書く。
        *   4章の「タスク5」に記録する。開発資料に影響があれば2章の更新予定へ追記する。

*   [x] タスク6: 開発資料の更新予定を確認し、必要なら開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する
    *   **監査** : あり（更新予定に追記があり、`PROJECT_ARCHITECTURE.md` を変えるとき。冗長さの判断が要るため。更新予定が「特になし」のままで資料を変えないときは監査なし）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新予定に項目が追記されていたときだけ更新
    *   **作業内容** :
        *   2章「開発資料の更新予定」を確認する。「特になし」のままなら資料を変えず、そのことを4章に書いてこのタスクを完了にする。
        *   タスク1〜5で追記があったときだけ、資料冒頭の記載方針に従って反映する（層の地図・責務の持ち主・ソースの引き方が変わるときだけ今の形を書く。ファイルの責務・決まり・手順・Phase の番号・経緯は書かない）。本文は 5,000 字を超えないこと。反映したら `node tools/check.mjs && node tools/checkRepo.mjs`（開発資料の大きさの検査を含む）が合格することを確かめる。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止で、このタスクだけが例外である。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 表に `FORBIDDEN_LITERALS` を足す（文字列リテラルの選び方を1か所にし、新しい検査を足して表に通す）
*   **作業内容** :
    *   `oz/tools/checkTokens.mjs`: 先頭の責務定義を「語と文字列」の形に直した。定数 `RE_IMPORT_ATTR_HEAD`・`ATTR_LOOKBEHIND` と内部関数 `isImportAttributeValue`・`isCheckedString` を足し、`checkNameLiterals` はこれを使う形にした（判定の中身は同じ）。内部関数 `wholeMatch` と export `checkForbiddenLiterals(file, scan, row)` を足した（リテラルごと・行ごとに違反1件、`g`・`y`・`m` を外した `^(?:…)$` の写しで当てる）。`collectNameValues` は変えていない。
    *   `oz/tools/checkRunner.mjs`: `Rules` の前置き1行と `FORBIDDEN_LITERALS` の `@property`、`OPTIONAL_KEYS`、`checkFiles` のループ（`FORBIDDEN_TOKENS` の直後）、import を足した。
    *   `test/checkRunner.forbiddenLiterals.test.js` を新規作成（8テスト: 範囲・全体の一致・見るリテラル・g/y の旗・違反の中身・NAMES との重なり・表の検査・並び）。
    *   確かめ: 3ファイルの構文チェック OK。`node --test` は pass 851・fail 2（指紋の不一致の2件だけ）。`node tools/check.mjs && node tools/checkRepo.mjs` 合格。
    *   JSDoc: 新しい定数・関数（`RE_IMPORT_ATTR_HEAD`・`ATTR_LOOKBEHIND`・`isImportAttributeValue`・`isCheckedString`・`wholeMatch`・`checkForbiddenLiterals`、テストの補助関数 `row`・`table`・`lines`）すべてに付けた。記載漏れなし。
    *   開発資料への影響: なし。

### タスク2: 表に `HTML_ALLOWED_REFS` を足す（参照してよい先の照合）
*   **作業内容** :
    *   `oz/tools/checkDeps.mjs`: `checkHtmlRefs(file, forbidden, allowed = null)` にして、`judge` の中だけで照合した（参照してはいけない先を優先して1件で終わり、次に `allowed` が `null` でなく合わなければ `参照してよい先（…）のどれにも合いません` の違反を1件。空の一覧は `なし`）。参照を拾う処理と `normalizeHtmlRef` は変えていない。JSDoc に `@param allowed`・優先の順・1件だけ・`null` なら照合しないことを足し、先頭の責務定義の2行目を「許す・禁止の範囲」にした（3行以内）。
    *   `oz/tools/checkRunner.mjs`: `Rules` に `HTML_ALLOWED_REFS` の `@property`、`OPTIONAL_KEYS` に項目名、`checkFiles` の HTML の枝を `HTML_FORBIDDEN_REFS || HTML_ALLOWED_REFS` のとき `checkHtmlRefs(f, forbidden ?? [], allowed ?? null)` を呼ぶ形にした。あわせて注意事項の指示どおり、import 行の `checkForbiddenTokens,` の後の空白を足した。
    *   `test/checkRunner.htmlAllowedRefs.test.js` を新規作成（7テスト: 合格・違反5種・見ない7種・空の一覧・両方を書いた優先・項目なしの表・表の検査）。補助関数 `table`・`run`、定数 `ALLOWED` に JSDoc を付けた。
    *   確かめ: 3ファイルの構文チェック OK。`node --test` は指紋の不一致の2件だけが失敗（ほかは失敗なし）。`node tools/check.mjs && node tools/checkRepo.mjs` 合格。
    *   JSDoc: 記載漏れなし。開発資料への影響: なし。

### タスク3: `NAMES` の `allowLiterals` の表の検査、`checkGame.mjs` のコメントと、ゲームの表のテスト
*   **作業内容** :
    *   `oz/tools/checkRunner.mjs`: `validateRules` に、`NAMES` があり `allowLiterals` が配列でなければ分かる文の `Error`（`allowLiterals` を含む）を投げる検査を足し、JSDoc（`@throws` 付き）と `Rules` の `NAMES` の `@property`（必須の中身・省くと Error）を直した。
    *   `oz/tools/checkGame.mjs`: コメントだけ変更（先頭の「検査の対象」の行、`withStandardRules` の `@throws` と「FORBIDDEN_LITERALS・HTML_ALLOWED_REFS などはそのまま渡す」の1文、`checkGameFiles`・`runGameCheck` の `@throws`、`runGameCheckIfDirect` に `@throws` を足した）。処理は変えていない（`validateGameTable` は元から `.`・空文字を止めていた）。
    *   `test/checkRunner.test.js`: `allowLiterals` を省いた表のテスト1つ（TypeError でない・文に `allowLiterals`・`checkFiles([], …)` でも止まる）。
    *   `test/checkGame.test.js`: テスト2つ（`FORBIDDEN_LITERALS` がそのまま当たり・`withStandardRules` が足さない／`HTML_ALLOWED_REFS` が当たり、`tools/**`・`oz/tools/**` を一覧に入れても参照してはいけない先の違反1件だけ）。先頭の責務定義に「ゲームの表の項目がそのまま渡ること」を足した（3行以内）。
    *   確かめ: 4ファイルの構文チェック OK。`node --test` は pass 861・fail 2（指紋の不一致の2件だけ）。`node tools/check.mjs && node tools/checkRepo.mjs` 合格。
    *   JSDoc: 記載漏れなし。開発資料への影響: なし。

### タスク4: 資料（`oz/README.md` 7-2・10章 10-5、`tools/check.mjs` の先頭のコメント）
*   **作業内容** :
    *   `oz/README.md` 7-2: 表に `HTML_ALLOWED_REFS`（`HTML_FORBIDDEN_REFS` の行の後）・`FORBIDDEN_LITERALS`（`FORBIDDEN_TOKENS` の行の後。`g`・`y`・`m` の旗を外して当てると実装どおりに記載）の行を足し、`NAMES` の行に「省くと検査が `Error` で止まる」を足し、表の下の箇条書きに見る文字列リテラルの説明を足した。
    *   `oz/README.md` 10章: 冒頭の文を 10-5 を含む形にし、10-4 の後に `### 10-5. 0.3.3 に置き換えるとき`（箇条書き・手順の表）を足した。10-1〜10-4 は変えていない。
    *   `tools/check.mjs`: 先頭のコメント「書き足す手順」に2行（FORBIDDEN_LITERALS・HTML_ALLOWED_REFS）を足した。表 `RULES` は変えていない。
    *   確かめ: `tools/check.mjs` の構文チェック OK。`node --test` は pass 861・fail 2（指紋の不一致の2件だけ）。`node tools/check.mjs && node tools/checkRepo.mjs` 合格。
    *   開発資料への影響: なし。

### タスク5: 版を 0.3.3 に上げ、指紋一覧を作り直し、全体とゲームの表での動きを確かめる
*   **作業内容** :
    *   `oz/VERSION` を `0.3.3`（末尾に改行1つ、今のファイルと同じ）にし、`HINT` のコマンドで `oz/FINGERPRINTS.txt` を作り直した（手で編集していない）。
    *   確かめ: `node --test` は tests 863・pass 863・fail 0。`node tools/check.mjs && node tools/checkRepo.mjs` は `check: OK（35 ファイル）`・`checkRepo: OK（151 ファイル）`で合格。
    *   ゲームの表での確かめ（リポジトリの外の一時フォルダに `index.html`・`three.html`・`oz/`・`js/`・`assets/`・`tools/check.mjs` を写して実施。確かめ後に一時フォルダを削除済み）:
        *   写しただけ: `check: OK（34 ファイル）`。
        *   表に `FORBIDDEN_LITERALS`（REQ の例どおり）を足しただけの状態: 違反3件、終了コード 1。`js/scenes/FlightScene.js:26 … "KeyM"`、`js/scenes/PlayScene.js:25 … "KeyS"`、`js/scenes/PlayScene.js:27 … "KeyF"`（いずれも `責務の持ち主: キーの値は js/names.js だけが持ちます: "<値>"`）。`BootScene.js` の `'Escape'` は当たらない。
        *   `js/scenes/fps.js` の関数の中に `'ArrowLeft'` を1行: 同じ行（45行目）に2件。`キーの値は js/names.js だけが持ちます: "ArrowLeft"`（FORBIDDEN_LITERALS）と `名前の値 "ArrowLeft" を直書きしています`（NAMES）。
        *   続けて `'KeyZ'` を書く: 53行目に FORBIDDEN_LITERALS の違反だけが1件（`キーの値は js/names.js だけが持ちます: "KeyZ"`）。
        *   続けて `'MyKeyZ'` と `` `Key${x}` `` を書く: 違反は増えない（上の3件のまま）。
        *   書き足したソースの行を戻すと、元の3件（足しただけの状態）に戻り、表の行を消すと `check: OK（34 ファイル）` で合格に戻った。
    *   HTML の確かめ（同じ一時フォルダ）:
        *   表に `HTML_ALLOWED_REFS: ['js/**', 'assets/**', 'oz/index.js', 'oz/three/index.js', 'oz/three/vendor/**']` を足す: `check: OK（34 ファイル）`（合格）。
        *   `index.html` に `<script src="./other/x.js"></script>`: 1件。`index.html:28 importの向き: 参照先 './other/x.js'（other/x.js）は参照してよい先（js/**・assets/**・oz/index.js・oz/three/index.js・oz/three/vendor/**）のどれにも合いません`。
        *   消して、一覧に `'tools/**'` を足し `<script src="./tools/check.mjs"></script>`: 参照してはいけない先の違反1件だけ。`index.html:28 importの向き: 参照先 './tools/check.mjs'（tools/check.mjs）は参照してはいけない範囲 tools/** にあります`。
        *   消して `<link rel="stylesheet" href="https://example.com/a.css">`: `check: OK（34 ファイル）`（違反にならない）。
    *   リポジトリの中で変えたのは `oz/VERSION`・`oz/FINGERPRINTS.txt`・この RES だけ。開発資料への影響: なし。

### タスク6: 開発資料の更新予定を確認し、必要なら開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する
*   **作業内容** :
    *   2章「開発資料の更新予定」を確認した。「特になし」のままで、タスク1〜5の4章にも開発資料への影響の追記はなかった。そのため `PROJECT_ARCHITECTURE.md` は変えていない（監査なし）。

## 5. 懸念事項・要確認ポイント
* **読んだ範囲（【関係する範囲】の外）**: `test/FINGERPRINTS.test.js` の `HINT`（作り直しのコマンドの確かめ）、`test/check.test.js` の HTML の参照先のテスト（770 行目付近。今の `HTML_FORBIDDEN_REFS` の結果を変えないことの確かめ）と冒頭、`test/check.split.test.js` の冒頭、`tools/checkRepo.mjs` の表の冒頭（`NAMES` が無く、`HTML_FORBIDDEN_REFS: ['test/**']` だけであることの確かめ）、`index.html`・`three.html` の `src`・`href`・import map の行（REQ の参照してよい先の例の一覧で合格することの確かめ）、`js/` の中のキーの値の文字列（テストプレイ2で足しただけの状態の違反の見込みのため。`js/scenes/FlightScene.js` の `'KeyM'`、`js/scenes/PlayScene.js` の `'KeyS'`・`'KeyF'`、`js/scenes/BootScene.js` の `'Escape'` がある）、前回の RES（`_log/res/261211_2133_RES_…`）の書式。どれも変えない。
* **`m` の旗を外すこと**: REQ は `g`・`y` を外し `i`・`u` などを活かすと決めている。`m` は REQ に書かれていないが、`m` を活かすと `^`・`$` が行の区切りに合い、改行を含むテンプレートリテラルで一部の行だけの一致が違反になって「全体の一致」が守れないため、外す計画にした。資料（`Rules`・README 7-2）に「`g`・`y`・`m` の旗は外して当てる」と書く。`m` を活かしたい場合は発注者の判断が要る。
* **1つのリテラルに1つの行で違反1件**: REQ が計画に任せた点。`FORBIDDEN_TOKENS` は当たった所ごとに1件で、文字列リテラルでは当たった所がリテラルそのものなので、リテラルごと・行ごとに1件にした。`patterns` のどれが合ったかは文に出さない（当たった文字列だけを出す）。
* **行の形の検査をしない**: `FORBIDDEN_LITERALS` の行の形（`patterns` が正規表現の配列か など）と `HTML_ALLOWED_REFS` の形は、今の `FORBIDDEN_TOKENS`・`HTML_FORBIDDEN_REFS` にそろえて検査しない。書き誤ると TypeError で止まることがある（要件2で直すのは `NAMES` の `allowLiterals` だけ）。
* **`allowLiterals` の Error の時期**: 今の TypeError は名前の値の置き場が入力にあるときだけ起きていたが、新しい `Error` は表の検査の時期（`checkFiles`・`collectFiles`・`runCheck` の入口）に、置き場の有無にかかわらず出る（REQ「表の項目名の検査と同じ時期に」）。
* **ルートそのものを指す参照**: `href="./"`・`href="."` は今のそろえ方（変えない）で `./`・`.` になり、`HTML_ALLOWED_REFS` を書いたゲームでは一覧に合わず違反になる（`HTML_FORBIDDEN_REFS` の結果は変わらない）。今の土台の HTML には無い。必要になれば、そろえ方を変える別の作業になる。
* **FANQ の自前の検査との違い**: FANQ の検査の中身は読んでいない（REQ の指示）。旗・1件の数え方・見るリテラルの範囲が FANQ の今の結果と違う可能性がある。FANQ が表に書き移したときの差は、FANQ 側の作業で確かめる。
* **指紋一覧の作り直しを最後の1回にすること**: タスク1〜4の確かめでは `test/FINGERPRINTS.test.js` の指紋の不一致の失敗が残る（REQ「指紋一覧は最後に作り直す」）。タスクごとの監査では、この失敗だけは想定どおりとして扱う。
* **テストプレイで確かめること（発注者）**: `index.html`・`three.html` が今までどおり起動し、コンソールにエラーが出ないこと（`oz/src/` は変えない）。テストプレイ2・3は実装セッションがタスク5で行い、結果を4章に書く。
