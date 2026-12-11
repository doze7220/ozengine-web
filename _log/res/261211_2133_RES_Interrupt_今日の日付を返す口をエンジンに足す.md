# RES: 作業計画・作業レポート (Interrupt) : 今日の日付を返す口をエンジンに足す
* 参照元REQ: `./_log/req/261211_2128_Interrupt_今日の日付を返す口をエンジンに足す.md`

## 1. 作業目的
ゲームが実の日付（デイリーの種、日替わりの表示など）を使いたいとき、エンジンの標準の決まり（`oz/README.md` 7-3 の「時間の取得」。ゲーム側で `new Date()`（引数なし）などを使えない）を破らずに取れるようにする。標準の決まりはゲームの表で外せないので、エンジンに今日の日付を返す公開 API `Engine.today()` を足す。
そのために次を行う。
* 端末の日付を読む小さなモジュール `oz/src/Today.js` を新しく作り、`Engine.today()` はそれを呼ぶだけにする（`oz` から使えるものは7つのまま）。
* エンジンの標準の決まりの違反の文で、実の日付は `Engine.today()` で取ることが分かるようにする。ozengine-web だけの検査で、`oz/**` の中で `new Date()` を使ってよいのを `GameLoop`・`Time` と `Today.js` だけにする（`performance.now`・`Date.now` などは今までどおり `GameLoop`・`Time` だけ）。
* 憲法 3章・`oz/README.md`（5-2・7-3・10-4）・`oz/ENGINE_API.md`（1章・11章）をそろえ、版を 0.3.2 に上げて指紋一覧を作り直す。
* 経過時間の扱い（`dt`・`time`・`timeScale`・`gameTime`）と `Time`・`GameLoop` の処理は変えない。

## 2. アーキテクチャ設計

### 全体の形（ファイルの置き場と import の向き）

```
oz/src/
├── Today.js     # 新規。端末の地方時の今日の日付の読み取りと、日時から年・月・日の組への変換。何も import しない
└── Engine.js    # 更新。Engine.today() を足す（Today.js の readToday を呼ぶだけ）。先頭の責務定義を直す
test/
├── Today.test.js         # 新規。Today.js の dateParts（任意の日時）と readToday（形）のテスト
└── Engine.today.test.js  # 新規。Engine.today() が Today.js の結果を返すこと（委譲）と、起動前でも呼べること
```

* import の向き: `oz/src/Engine.js` → `oz/src/Today.js`（今の表の `{ from: 'oz/src/Engine.js', allow: ['oz/src/**'] }` で許されている）。`oz/src/Today.js` は何も import しない（今の表の `{ from: 'oz/src/**', allow: [] }` に当たる）。`test/` → `oz/src/Today.js`・`oz/src/Engine.js`（今の表の `test/**` の allow で許されている）。開発資料1章の import の向きは変わらない。
* `oz/index.js` の export は変えない（`Today.js` は入口から再exportしない）。
* `Engine.js` は Node.js で import できる（計画のときに `node --input-type=module -e "await import('./oz/src/Engine.js')"` で確かめた。モジュールの読み込みだけでは `window` を使わない）。なので `Engine.today()` の委譲は自動テストで確かめる。

### 要件1: `Engine.today()` と `oz/src/Today.js`

**`oz/src/Today.js`（新規）**
* 先頭の責務定義（この3行で書く）:
  ```js
  /**
   * @fileoverview 責務: 端末の地域の時刻（地方時）での今日の日付（年・月・日）の読み取りと、日時から年・月・日の組への変換。
   * 経過時間・日付の計算（何日後・曜日など）・日付の差し替えは持たず、他のエンジンモジュールを import しない。
   */
  ```
* 型（`@typedef`）: `LocalDate` = `{ year: number, month: number, day: number }`（`year` は西暦の年（`getFullYear()`）、`month` は 1〜12、`day` は 1〜31。どれも整数）。
* `export function dateParts(date)`: 渡された `Date` の地方時の年・月・日を、新しい凍結したオブジェクト `Object.freeze({ year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() })` で返す。引数の検証はしない（呼ぶのは `readToday` と自動テストだけ。公開の入口から export しない）。JSDoc に「`date` は有効な日時の `Date`。地方時で読む（`getUTC*` は使わない）」と書く。
* `export function readToday()`: `return dateParts(new Date());`。JSDoc に、呼んだ時点の端末の日付を読むこと（ためておかない）、エンジンの中でゲーム用に端末の日付を読むのはこの関数だけであること（ほかのエンジンモジュールは読まない）、値を動き・待ち時間・経過時間の計算に使わないこと、を書く。ozengine-web の憲法と `tools/checkRepo.mjs` の名前は出さない（`oz/` はゲームへ丸ごとコピーされる単位で、`tools/checkRepo.mjs` はこのリポジトリだけの検査のため。今の `oz/src/`・`oz/tools/` にもそれらの名前を出す箇所は無い）。
* 状態（モジュールの変数）を持たない。

**戻り値は凍結する（計画で決めた）**: 毎回新しいオブジェクトを作り、`Object.freeze` で読み取り専用にする。理由: (1) 呼ぶたびに新しいので、ゲームが前の値を持っていても書き換わらない、(2) ゲームが日付を書き換えて計算する（`d.day += 1` など）と月末で壊れるので、代入をエラー（モジュールの中では `TypeError`）にして気づけるようにする、(3) `draw` の `time`（11章）と同じ「読み取り専用のオブジェクト」の扱いにそろう。

**`oz/src/Engine.js`（更新）**
* `import { readToday } from './Today.js';` を足す。
* `Engine` に次のメソッドを足す（置き場は `Engine` の最後のメソッド `virtualPadState` の後）。中身は `return readToday();` の1行だけ（日付の処理を書かない）。起動の確かめ（`requireStarted` など）は呼ばない。
  ```js
  /**
   * 端末の地域の時刻（地方時）での今日の日付を返す（呼んだ時点の日付。ためておかない）。日付の読み取りは Today.js に任せる。
   * Engine.start の前でも後でも、update・draw・init などの中でも呼べ、エラーを投げない。
   * 実の日付を知るための口で、動き・待ち時間・経過時間の計算には使わない（経過時間は update の dt と draw の time）。timeScale・gameTime とは関係しない。
   * @returns {import('./Today.js').LocalDate} 毎回新しい凍結したオブジェクト（month は 1〜12）
   */
  today() {
    return readToday();
  },
  ```
* 先頭の責務定義（3行のまま）: 2行目の公開操作の並びの「FPS の表示の有無・位置の読み書きと値の読み取り」の後に「、今日の日付の読み取り」を足す。3行目の「持たず」の並びに「日付の読み取りの中身」を足す（例: 「ゲームループの中身、描画処理、焼き付け、FPS の計算、UI 部品の処理、日付の読み取りの中身は持たず、…」）。3行を超えないこと。

### 要件2: 自動テスト
* `test/Today.test.js`（新規。責務定義「oz/src/Today.js の自動テスト（任意の日時から年・月・日への変換、凍結、readToday の形）。グローバルの Date は差し替えず、日時は地方時で作る。」）:
  * 年末の 23:59 → `new Date(2026, 11, 31, 23, 59)` が `{ year: 2026, month: 12, day: 31 }`、翌年の元日の 0:00 → `new Date(2027, 0, 1, 0, 0)` が `{ year: 2027, month: 1, day: 1 }`。
  * 月末から翌月: `new Date(2026, 3, 30, 23, 59, 59)` → `{ 2026, 4, 30 }`、`new Date(2026, 4, 1, 0, 0, 0)` → `{ 2026, 5, 1 }`。
  * うるう日: `new Date(2028, 1, 29, 12, 0)` → `{ 2028, 2, 29 }`、その翌日 `new Date(2028, 2, 1)` → `{ 2028, 3, 1 }`。
  * `month` が 1〜12: 2026年の各月の1日（`new Date(2026, m, 1)`、m = 0〜11）で `month` が m + 1 になる。
  * 戻り値: キーが `year`・`month`・`day` の3つだけ（`Object.keys` の並びを比べる）、どれも整数（`Number.isInteger`）、`Object.isFrozen` が真、同じ日時で2回呼ぶと別のオブジェクト（`!==`）で中身は等しい。
  * `readToday()`: 呼ぶ前後に `dateParts(new Date())` を求め、`readToday()` の結果がそのどちらかと等しい（日付の変わり目をまたいでも落ちない）。キーが3つ・整数・凍結。
  * テストの中の `new Date(...)` は引数のある形（`dateParts(new Date())` の比較のための引数なしの `new Date()` は、`test/` が「時間の取得」の対象外なので使ってよい。`tools/checkRepo.mjs` の先頭のコメント「検査しないもの」の test/ の箇条）。グローバルに代入しない。
* `test/Engine.today.test.js`（新規。責務定義「oz/src/Engine.js の Engine.today() の自動テスト（Today.js の結果を返すこと、起動前でも呼べること、戻り値の形）。Engine.start は呼ばない（Node.js に canvas が無いため）。」）:
  * `Engine.today()` が起動前（`Engine.start` を呼んでいない）に投げない。
  * 委譲: 呼ぶ前後に `readToday()`（`../oz/src/Today.js`）を呼び、`Engine.today()` の結果がそのどちらかと `deepEqual`。
  * 戻り値が凍結、キーが3つ、呼ぶたびに別のオブジェクト。
  * 起動した後の動きはテストプレイ（ブラウザのコンソール）で確かめる（4章に書く）。

### 要件3: 経過時間の扱いは変えない
* `oz/src/Time.js`・`oz/src/GameLoop.js` は変えない。`Today.js` は `Time`・`GameLoop` を import せず、`Time` の値を使わない。
* `oz/ENGINE_API.md` 11章の新しい節に、`Engine.today()` は実の日付を知るための口で、動き・待ち時間・経過時間の計算に使わないこと、`timeScale`・`gameTime` とは関係しない（止めても速めても日付は変わらない）ことを書く（要件5）。

### 要件4: 決まりと検査
**`oz/tools/checkGame.mjs`（エンジンの標準の決まり）**
* `PATTERNS.time` から `new Date()` の式 `/(?<![\w$])new\s+Date\s*\(\s*\)/g` を外し、新しいキー `deviceDate`（`Object.freeze([ その式 ])`）に移す。`PATTERNS.time` は `performance.now`・`Date.now`・`.timeStamp` の3つになる。式の中身は変えない（`new Date(0)`・括弧の無い `new Date` は今までどおり拾わない）。キー名 `deviceDate` は、語の検査の式（`new\s+Date\s*\(`）に当たらない名前にしている（`PATTERNS` のドキュメントコメントの「語そのものを避けた名前」の並びに `deviceDate` を足し、`@type` の並びにも足す）。
* 標準の決まりの「時間の取得」の行は1行のまま（行は分けない。計画で決めた）。`patterns` を `[...PATTERNS.time, ...PATTERNS.deviceDate, ...PATTERNS.soundTime]` にし（拾う語の集まりは今と同じ）、`message` を `'時間を自分で取得できません（経過時間は引数で受け取り、実の日付は Engine.today() で取ります）'` にする。
  * 1行のままにする理由: `Date.now()` も日付を作るのに使われる（`new Date(Date.now())` など）ので、`new Date()` だけでなく時間の取得のどの違反にも `Engine.today()` の案内が出るほうが迷わない。標準の語の行の数（5）も変わらない。
* 先頭のコメントの【標準の決まり】の「時間の取得」の行は、語の並びは変えず、「（実の日付は Engine.today() で取る）」を添える。
* `PATTERNS` の形を変えるが、`PATTERNS` は `oz/README.md` に書いていない（ゲームの表には出ない。`tools/checkRepo.mjs` が使い回すだけ）ので、README の版の注意には書かない（5章の懸念事項）。

**`tools/checkRepo.mjs`（ozengine-web だけの検査）**
* 今の「時間の取得」の行（`allowedIn: ['oz/src/GameLoop.js', 'oz/src/Time.js']`・`patterns: [...PATTERNS.time]`）は、そのまま残す（`PATTERNS.time` から `new Date()` が外れるので、この行は `performance.now`・`Date.now`・`.timeStamp` を見る）。`message` も今のまま。
* その直後に行を1つ足す:
  ```js
  {
    rule: '時間の取得',
    scope: ['oz/**'],
    allowedIn: ['oz/src/GameLoop.js', 'oz/src/Time.js', 'oz/src/Today.js'],
    patterns: [...PATTERNS.deviceDate],
    message: '端末の日付の読み取り（new Date()）は oz/src/GameLoop.js・oz/src/Time.js・oz/src/Today.js だけが持ちます（経過時間は引数で受け取ります）',
  },
  ```
  * これで `Today.js` に許すのは `new Date()` だけになる（`performance.now`・`Date.now`・`.timeStamp` は上の行、`.currentTime` は `Sound` の行、`requestAnimationFrame` は rAF の行で、`Today.js` は違反のまま）。`oz/**` のほかのファイルは、`new Date()` も今までどおり違反。`allowedIn` は1ファイルずつのパスで書くので、ほかのファイルには広がらない（REQ の停止条件に当たらない）。
* 先頭のコメントの【書き足す手順】の「ループと時間管理を担うモジュールを変えたら「時間の取得」の行の allowedIn。」を「ループと時間管理を担うモジュール・端末の日付を読むモジュールを変えたら「時間の取得」の行の allowedIn（端末の日付の行（PATTERNS.deviceDate）だけが日付を読むモジュールを許す）。」に直す。【検査しないもの】の「時間の取得: Sound が currentTime を予定時刻だけに使い公開しないか。」に「、Today.js が読んだ日付を Engine.today() で返すほかに使わないか」を足す。

**憲法 `PROJECT_CONSTITUTION.md` 3章「時間の受け渡し」**: 今の文の後に次の2文を足す（ほかの文は変えない）。
「また、`oz/src/Today.js` は端末の今日の日付（年・月・日）を読むためにだけ `new Date()` を使ってよい。その値は `Engine.today()` で日付として返すだけにし、ゲームの動き・待ち時間・経過時間の計算に使ってはならない。」

**`oz/README.md` 5-2「時間の受け渡し」**: 今の文の後に次の1文を足す（今の文は変えない）。
「実の日付（年・月・日。デイリーの種、日替わりの表示など）は、エンジンの `Engine.today()` で取る（`new Date()` などで取らない。`oz/ENGINE_API.md` 11章）。」

**`oz/README.md` 7-3**: 「時間の取得: `performance.now`・`Date.now`・`new Date()`（引数なし）・`.timeStamp`・`.currentTime`。」を「時間の取得: `performance.now`・`Date.now`・`new Date()`（引数なし）・`.timeStamp`・`.currentTime`（実の日付はエンジンの `Engine.today()` を使う。`oz/ENGINE_API.md` 11章）。」にする。表は変えない。

**テスト**
* `test/checkGame.test.js`:
  * 新しいテスト「時間の取得: 違反の文に Engine.today() が出る」: `src/a.js` の `const d = new Date();` と `const t = Date.now();` の違反の `message` に `Engine.today()` が含まれる（`checkGameFiles` の結果の `message` を見る）。`performance.now` などの違反の決まりの名前が `時間の取得` のままであることは、今の「標準の語」のテストが確かめる（変えない）。
  * 新しいテスト「PATTERNS: new Date() は deviceDate にあり、time には無い」: `PATTERNS.deviceDate` の式が `new Date()`・`new Date( )` に当たり、`new Date(0)` に当たらない。`PATTERNS.time` の式のどれも `new Date()` に当たらない（`g` 付きの式は `lastIndex` が残るので、`new RegExp(re.source, re.flags)` で作り直すか `String.prototype.match` で当てる）。
  * 今のテスト（`FORBIDDEN_TOKENS.length` が 5、`PATTERNS` が凍結で `g` 付き、標準の語の各語が `時間の取得` になること）は期待値を変えずに通ること。
* `test/check.test.js`（今の「時間の取得: performance.now・Date.now・new Date()・timeStamp は GameLoop・Time だけ」のテストは期待値を変えずに通ること）に、新しいテストを1つ足す「時間の取得: oz/src/Today.js は new Date() だけ使える」:
  * `flagged('oz/src/Today.js', '時間の取得', ['const a = new Date();', 'const b = new Date( );'])` が `[]`。
  * `flagged('oz/src/Today.js', '時間の取得', ['const a = performance.now();', 'const b = Date.now();', 'const c = ev.timeStamp;', 'const d = ctx.currentTime;', 'requestAnimationFrame(f);'])` が全部の行。
  * `new Date()` が、`oz/src/Engine.js`・`oz/src/TodayX.js`・`oz/src/sub/Today.js`・`oz/three/src/X.js`・`oz/tools/x.mjs`・`oz/index.js` で違反（ほかのファイルに広がっていないこと）。
  * `oz/src/GameLoop.js`・`oz/src/Time.js` の `new Date()` は今までどおり合格（今のテストが確かめているが、新しいテストでも1行で確かめてよい）。

### 要件5: 資料
**`oz/ENGINE_API.md`**
* 1章の `Engine` の箇条: 「…FPS の値の読み取り（14章）、ボタンの登録、キーの状態の取得、バーチャルパッドの登録と状態の取得」の後に「、今日の日付の読み取り（11章）」を足す。「7つ」は変えない。
* 11章「時間」の末尾（今の上限の箇条の後、12章の見出しの前）に節 `### 今日の日付（\`Engine.today()\`）` を足す。章の番号は変えない。書く内容:
  * `Engine.today()`（引数なし）は、端末の地域の時刻（地方時）での今日の日付を `{ year, month, day }` で返す（表で: `year` 西暦の年、`month` 1〜12、`day` 1〜31。どれも整数）。曜日・時・分は返さない。
  * 戻り値は毎回新しいオブジェクトで、読み取り専用（代入するとエラー（`TypeError`））。
  * 呼んだ時点の日付を返す（ためておかない）。ゲームを開いたまま日付が変わったら、呼び直すと新しい日付が返る（日付の変わりを知りたいゲームは、ときどき呼んで前の値と比べる）。
  * 呼べる時期: `Engine.start` の前でも後でも、`update`・`draw`・`init` などの中でも呼べ、エラーにならない（7章の「操作」には当たらない）。
  * 地方時: 端末の時計と時間帯の設定に従う。端末の時計を変えれば日付も変わる。
  * 動きに使わない: 動き・待ち時間・経過時間の計算には使わない（経過時間は `update(dt)` の `dt` と `draw` の `time` だけ）。`timeScale`・`gameTime` とは関係しない（`timeScale` を `0` にしても速めても、日付は変わらない）。
  * 日付を差し替える口は無い。デイリーを別の日で試したいゲームは、ゲーム側で開発用の日付（例: `Engine.debug` のときだけ使う `{ year, month, day }`）を持ち、`Engine.today()` の代わりに使う。
  * 日付の計算（何日後・曜日など）はゲーム側で行う（例: 引数のある `new Date(year, month - 1, day)` で作って計算する。引数のある `new Date(…)` は時間の取得に当たらない）。
  * 使い方の例（1つ）: 今日の日付から種の整数を作る。
    ```js
    const { year, month, day } = Engine.today();
    const seed = year * 10000 + month * 100 + day; // 2026年12月11日 → 20261211
    ```

**`oz/README.md` 10章**
* 冒頭の文の「古い順に（10-1、10-2、10-3 の順に）すべて行う。0.2.0 より前の版からなら 10-1 と 10-2 と 10-3 を、0.2.0 から 0.3.0 より前の版からなら 10-2 と 10-3 を、0.3.0 からなら 10-3 だけを行う。」を「古い順に（10-1、10-2、10-3、10-4 の順に）すべて行う。0.2.0 より前の版からなら 10-1 と 10-2 と 10-3 と 10-4 を、0.2.0 から 0.3.0 より前の版からなら 10-2 と 10-3 と 10-4 を、0.3.0 からなら 10-3 と 10-4 を、0.3.1 からなら 10-4 だけを行う。」にする。ほかの文は変えない。
* 10-3 の後（11章の見出しの前）に `### 10-4. 0.3.2 に置き換えるとき` を足す:
  * 冒頭: 「0.3.2 より前の `oz/` を使っているゲームで、`oz/` を 0.3.2 に置き換えるときの注意である。0.3.1 より前の `oz/` から置き換えるときは、10-3 も先に行う（0.3.0 より前からなら 10-2 も、0.2.0 より前からなら 10-1 も）。」
  * 箇条:
    * `Engine.today()`（今日の日付の読み取り）が足された（`oz/ENGINE_API.md` 11章）。使わないゲームは、`js/` に何もしなくてよい。
    * 5-2 の貼る文面の「時間の受け渡し」が変わった（実の日付は `Engine.today()` で取る）。ゲームの憲法に貼った部分を差し替える（5-1）。7-3 の標準の決まりの「時間の取得」の違反の文に、実の日付は `Engine.today()` で取ることが出るようになった（検査する語は変わらない）。
    * `js/` で `new Date()`（引数なし）など、実の日付を取るために時間の取得を使っているゲームは、`Engine.today()` に置き換える REQ をゲームの流れで作る。置き換えた後、`node tools/check.mjs` が合格する（7-4）。
    * `.claude/settings.json` に足す規則は無い（4つの規則のまま）。
  * 「**置き換えの手順と、その後に行うこと**」の表（10-3 と同じ列「順・誰が・何をする・期待する結果」）:
    | 順 | 誰が | 何をする | 期待する結果 |
    | --- | --- | --- | --- |
    | 1 | 発注者 | 9-1 の順1〜5で `oz/` を置き換える（9-1 の順7のコミットは、この表の最後の順まで終えてから行う） | 8章の照合で `OK` と出る |
    | 2 | Claude Code | ゲームの憲法に貼った文面を、新しい文面（5-2）に差し替える（5-1） | 貼った部分が、5-2 の囲みの中と同じになる |
    | 3 | Claude Code | `node tools/check.mjs` を実行する。`js/` で実の日付を取るために `new Date()`（引数なし）などを使っていれば、`Engine.today()` に置き換える REQ をゲームの流れで作る | 置き換えるものが無ければ合格する。あれば REQ ができ、置き換えた後に `node tools/check.mjs` が合格する |
    | 4 | 発注者と Claude Code | 9-4（9-1 の順6）を行う | `js/` を直す REQ ができる（直すものが無ければ不要） |
* README には `Engine.today()` の使い方（戻り値の形・呼べる時期など）を書き写さない（`oz/ENGINE_API.md` 11章を指すだけ）。

### 要件6: 版と指紋
* `oz/VERSION` を `0.3.2` にする（改行の有無は今のファイルに合わせる）。
* `oz/` を変えるタスク（タスク1〜6）の途中では指紋一覧を作り直さず、最後のタスク（タスク6）で `oz/VERSION` を上げてから1回だけ作り直す（REQ「指紋一覧は最後に作り直す」）。そのため、タスク1〜5の確かめでは `test/FINGERPRINTS.test.js` の指紋の不一致の失敗だけが残ってよい（ほかのテストは失敗しないこと）。タスク6の後は `node --test` が `fail 0`。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./oz/src/` - エンジン本体（`Today.js` を新規、`Engine.js` を更新）
    *   `./oz/tools/` - エンジンの標準の決まり（`checkGame.mjs` の `PATTERNS` と「時間の取得」の行の文）
    *   `./oz/` - 資料（`ENGINE_API.md`・`README.md`）、`VERSION`、`FINGERPRINTS.txt`
    *   `./tools/` - ozengine-web だけの検査（`checkRepo.mjs` の「時間の取得」の行）
    *   `./test/` - 自動テスト（`Today.test.js`・`Engine.today.test.js` を新規、`checkGame.test.js`・`check.test.js` を更新）
    *   `./PROJECT_CONSTITUTION.md` - 憲法 3章「時間の受け渡し」
*   **関連する論理クラス**: `Today`（`readToday`・`dateParts`・型 `LocalDate`。新規）、`Engine`（`today()` を足す）、`PATTERNS`（`time` と `deviceDate` に分ける）、表 `REPO_RULES`（「時間の取得」の行を1つ足す）

### 参照する責務
*   開発資料1章: `oz/` はエンジン本体（ゲームへ丸ごとコピーされる単位）。`oz/tools/` は決まりの検査の共通の部分とエンジンの標準の決まり（Node.js で実行し、ブラウザでは読まない）。`tools/` の `check.mjs` は土台の検査（ゲームに写す）、`checkRepo.mjs` はこのリポジトリだけの検査。`test/` は自動テスト（`oz/` の外に置く）。
*   開発資料1章の依存の向き: `oz/src/` のうち `Engine`・UI 部品（`Ui*.js`）・`Assets` のほかは、他のエンジンモジュールを import しない（`Today.js` もこれに従い、何も import しない）。エンジン本体（`oz/index.js`・`oz/src/`）は `oz/three/` を import しない。`test/` → `oz/src/`・`oz/three/src/`（相対パスで直接 import し、入口は import しない）と `oz/tools/`・`tools/`。`tools/` → `tools/`・`oz/tools/`・`node:*`。`oz/tools/` → `oz/tools/` と `node:*` だけ。
*   開発資料2章（責務の持ち主）: 時間の取得の行は無い（端末の日付の読み取りの行も足さない。2章の「開発資料の更新予定」）。
*   開発資料3章: 自動テストの名前は `test/<対象モジュール名>[.<観点>].test.js`、`test/` にテスト以外の `.js` を置かない、補助関数は各テストファイルの中に書く。確かめ方は、対象のモジュールが export しているものだけを通して確かめ、テストのためにソースを変えない。`window` 以外のグローバルには代入しない。`package.json` は作らず Node.js の標準モジュールだけを使う。
*   憲法3章: 入口の一本化（`oz/index.js` は再exportだけ、利用側から `oz/src/` を import しない）。公開APIとドキュメントの同時更新（公開APIを足すタスクで `oz/ENGINE_API.md` を更新）。時間の受け渡し（ループと時間管理を担うモジュール以外が独自に時間を取得しない。例外は `Sound` の `currentTime`）。先頭の責務定義は3行以内で、責務を逸脱するロジックを足さない（合わないものは別ファイルに分ける）。JSDoc の義務。決まりと手順はソースに書く（守る側のドキュメントコメント・表のファイルの先頭のコメント）。
*   今の先頭の責務定義:
    *   `oz/src/Engine.js` = 起動設定の受け取りと各モジュールの初期化、開発モードの保持と読み取り、公開操作（シーン操作、timeScale、ボタン・キー・バーチャルパッド、FPS の表示の有無・位置の読み書きと値の読み取り）の各モジュールへの委譲、キャンバスキャッシュへの画素の倍率の求め方と UI 部品への論理解像度の受け渡し、3D の層の確かめと開始の呼び出し。ゲームループの中身、描画処理、焼き付け、FPS の計算、UI 部品の処理は持たず、Assets・Sound・Storage・Three.js・oz/three/ を import しない。
    *   `oz/src/Time.js` = realDelta・gameTime・timeScale の管理と、固定ティックの蓄積（変えない）。`oz/src/GameLoop.js` = requestAnimationFrame による1フレームの処理順序の制御。時間の計算は持たない（変えない）。
    *   `oz/tools/checkGame.mjs` = エンジンの標準の決まり（どのゲームにも当てはまる決まり）を持ち、ゲームの表に足して検査する（ゲームの検査の入口）。標準の決まりを当てる範囲は表の GAME_SCOPE で受け取り、プロジェクト固有の名前（フォルダ名・ファイル名）は持たない。
    *   `tools/checkRepo.mjs` = ozengine-web だけの決まり（`oz/`・`test/`・`tools/` の決まり）の表 REPO_RULES を持ち、oz/tools/ の検査（checkRunner.mjs）に渡す入口。ここにはこのリポジトリに固有の決まり（ファイル名・フォルダ名・語）だけを書く。
    *   `test/checkGame.test.js` = oz/tools/checkGame.mjs の標準の決まりと表の検査の自動テスト（表をテストの中で作り、GAME_SCOPE を土台と違う範囲で渡す）。`test/check.test.js` = tools/check.mjs と tools/checkRepo.mjs の2つの検査を合わせて、今までの決まりがどれも当たることの自動テスト（文字列の入力だけ）。`test/FINGERPRINTS.test.js` = 指紋一覧が `oz/` と一致することのテスト（作り直しのコマンドは `HINT` のドキュメントコメント）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし。
    *   1章: 新しいフォルダは無い。`oz/src/Today.js` は何も import せず、`Engine.js` → `Today.js` は今の「`Engine` は他のエンジンモジュールを import してよい」に入るので、import の向きの文は変わらない。
    *   2章: 端末の日付の読み取りの行は足さない（判断）。2章の方針は「迷ったら挙げず、散らばりが実際に起きたら挙げる」で、今は時間の取得の行も無い。端末の日付の読み取りは1か所（`Today.js`）にしか無く、散らばりは起きていない。持ち主の決まりは憲法3章「時間の受け渡し」と `tools/checkRepo.mjs` の「時間の取得」の行が持ち、`Today.js` の `readToday` のドキュメントコメントにも書くので、2章に書くと同じ事実が重なる。
    *   3章: ソースの引き方は変わらない。
*   各タスクの実行時に影響が分かったときは、この欄へ追記する（反映はタスク7）。

## 3. タスクリスト
*   [x] タスク1: 検査をそろえる（標準の決まりの文と `PATTERNS`、ozengine-web だけの検査の「時間の取得」の行）
    *   **監査** : あり（検査の表の変更。検査を弱めないこと・`Today.js` だけに `new Date()` を許すこと）
    *   **対象ファイル** :
        *   `./oz/tools/checkGame.mjs` : 更新（`PATTERNS` の `deviceDate`、「時間の取得」の行の `patterns` と `message`、先頭のコメント、`PATTERNS` のドキュメントコメント）
        *   `./tools/checkRepo.mjs` : 更新（「時間の取得」の行を1つ足す、先頭のコメントの【書き足す手順】と【検査しないもの】）
        *   `./test/checkGame.test.js` : 更新（テストを2つ足す）
        *   `./test/check.test.js` : 更新（テストを1つ足す）
    *   **作業内容** :
        *   2章「要件4」の `oz/tools/checkGame.mjs` と `tools/checkRepo.mjs` の変更を入れる（式の中身は変えず、`new Date()` の式を `PATTERNS.time` から `PATTERNS.deviceDate` へ移すだけ。標準の決まりの語は1つも外さない）。
        *   2章「要件4」の「テスト」のとおり、`test/checkGame.test.js` に2つ、`test/check.test.js` に1つテストを足す（各テストの補助関数は今のものを使い、足すなら JSDoc を付ける）。今のテストの期待値は変えない。
        *   この時点では `oz/src/Today.js` はまだ無い（`allowedIn` のパスは glob なので、ファイルが無くても検査はできる）。
        *   確かめ: 変更した `.mjs`・`.js` の構文チェック（`node --input-type=module --check < <ファイル>`）、`node --test`（`test/FINGERPRINTS.test.js` の指紋の不一致の失敗だけが残り、ほかは失敗しない。`oz/tools/checkGame.mjs` を変えたため。作り直しはタスク6）、`node tools/check.mjs && node tools/checkRepo.mjs`（合格）。
        *   JSDoc の記載漏れが無いことを確かめ、4章の「タスク1」に記録する。開発資料に影響があれば2章の更新予定へ追記する（資料本体は直さない）。

*   [x] タスク2: 端末の日付を読むモジュール `oz/src/Today.js` と、その自動テストを作る
    *   **監査** : あり（新しいモジュール）
    *   **対象ファイル** :
        *   `./oz/src/Today.js` : 新規
        *   `./test/Today.test.js` : 新規
    *   **作業内容** :
        *   2章「要件1」の `oz/src/Today.js` を作る（先頭の責務定義は2章の3行、型 `LocalDate` の `@typedef`、`dateParts(date)` と `readToday()` の JSDoc。何も import しない。モジュールの変数を持たない。`new Date()`（引数なし）は `readToday` の中の1か所だけ）。
        *   2章「要件2」の `test/Today.test.js` を作る（先頭の責務定義は3行以内、補助関数を書くなら JSDoc を付ける。グローバルの `Date` を差し替えず、日時は地方時で作る）。
        *   `oz/index.js` と `Engine.js` はこのタスクでは変えない。
        *   確かめ: 構文チェック、`node --test`（`test/FINGERPRINTS.test.js` の指紋の不一致の失敗だけが残り、`test/Today.test.js` を含むほかは失敗しない）、`node tools/check.mjs && node tools/checkRepo.mjs`（合格。`Today.js` の `new Date()` がタスク1の行で合格になること）。
        *   JSDoc の記載漏れが無いことを確かめ、4章の「タスク2」に記録する。開発資料に影響があれば2章の更新予定へ追記する。

*   [x] タスク3: `Engine.today()` を足し、`oz/ENGINE_API.md` の1章・11章を書く
    *   **監査** : あり（`Engine` の操作の追加・公開APIと資料の同時更新）
    *   **対象ファイル** :
        *   `./oz/src/Engine.js` : 更新（import、`today()`、先頭の責務定義）
        *   `./test/Engine.today.test.js` : 新規
        *   `./oz/ENGINE_API.md` : 更新（1章の `Engine` の箇条、11章の新しい節）
    *   **作業内容** :
        *   2章「要件1」の `Engine.js` の変更を入れる（`today()` は `return readToday();` だけ。起動の確かめを呼ばない。先頭の責務定義は3行のまま）。
        *   2章「要件2」の `test/Engine.today.test.js` を作る（`Engine.start` は呼ばない。先頭の責務定義は3行以内）。
        *   2章「要件5」の `oz/ENGINE_API.md` の1章と11章を書く（11章の末尾に `### 今日の日付（\`Engine.today()\`）` の節。章の番号は変えない。例は1つ）。公開API（`oz/index.js` の export・「7つ」）は変えない。
        *   確かめ: 構文チェック、`node --test`（`test/FINGERPRINTS.test.js` の指紋の不一致の失敗だけが残る）、`node tools/check.mjs && node tools/checkRepo.mjs`（合格）。
        *   JSDoc の記載漏れが無いことを確かめ、4章の「タスク3」に記録する。開発資料に影響があれば2章の更新予定へ追記する。

*   [x] タスク4: 憲法 3章と `oz/README.md` の 5-2・7-3 の決まりの文をそろえる
    *   **監査** : あり（変更先が憲法 3章と、ゲームの憲法に貼る `oz/README.md` 5-2・7-3 にまたがり、決まりそのものを変えるため）
    *   **対象ファイル** :
        *   `./PROJECT_CONSTITUTION.md` : 更新（3章「時間の受け渡し」に2文を足す）
        *   `./oz/README.md` : 更新（5-2 の「時間の受け渡し」に1文を足す、7-3 の「時間の取得」の箇条）
    *   **作業内容** :
        *   2章「要件4」の憲法 3章・README 5-2・README 7-3 の文を入れる。今の文は変えずに足す（5-2 の今の文の意味、経過時間は `dt` と `time` だけ・時間を取って動きに使わない、を残す）。`Engine.today()` の使い方（戻り値の形・呼べる時期など）は README に書き写さない。
        *   ほかの節・表は変えない。
        *   確かめ: `node --test`（`test/FINGERPRINTS.test.js` の指紋の不一致の失敗だけが残る）、`node tools/check.mjs && node tools/checkRepo.mjs`（合格）。
        *   4章の「タスク4」に記録する。開発資料に影響があれば2章の更新予定へ追記する。

*   [x] タスク5: `oz/README.md` 10章に 10-4「0.3.2 に置き換えるとき」を足す
    *   **監査** : なし（2章に決めた文と表を足すだけの資料の文面）
    *   **対象ファイル** :
        *   `./oz/README.md` : 更新（10章の冒頭の文、10-4 の新しい節）
    *   **作業内容** :
        *   2章「要件5」の `oz/README.md` 10章の冒頭の文を直し、10-3 の後（11章の見出しの前）に 10-4 の節（冒頭の文・箇条・表）を足す。10-1〜10-3 の中身は変えない。`Engine.today()` の使い方を書き写さない。
        *   確かめ: `node --test`（`test/FINGERPRINTS.test.js` の指紋の不一致の失敗だけが残る）、`node tools/check.mjs && node tools/checkRepo.mjs`（合格）。
        *   4章の「タスク5」に記録する。開発資料に影響があれば2章の更新予定へ追記する。

*   [x] タスク6: 版を 0.3.2 に上げ、指紋一覧を作り直し、全体を確かめる
    *   **監査** : なし（版の更新と指紋一覧の作り直し。判断の要らない変更）
    *   **対象ファイル** :
        *   `./oz/VERSION` : 更新（`0.3.2`）
        *   `./oz/FINGERPRINTS.txt` : 作り直し
    *   **作業内容** :
        *   `oz/VERSION` を `0.3.2` にする。その後、`test/FINGERPRINTS.test.js` の `HINT` のドキュメントコメントのコマンド（Git Bash、リポジトリのルート）で `oz/FINGERPRINTS.txt` を作り直す（手で編集しない）。一覧に `src/Today.js` が入っていることを確かめる。
        *   確かめ: `node --test` が `fail 0`（件数を4章に書く。今の 833 件にタスク1〜3で足した件数を足した数になる）、`node tools/check.mjs && node tools/checkRepo.mjs` が合格。
        *   土台をゲームとして写したときの確かめ（REQ のテストプレイ3。リポジトリの中は変えない）: リポジトリの外の一時フォルダ（例: `mktemp -d` で作る）に `index.html`・`oz/`・`js/`・`assets/`・`tools/check.mjs` だけを写し、その一時フォルダで `node tools/check.mjs` が合格することを確かめる。写した `js/` のファイル（例 `js/main.js`）に `const d = new Date();` を1行足して `node tools/check.mjs` を実行し、「時間の取得」の違反として出て、文に `Engine.today()` が出ることを確かめる。確かめたら一時フォルダを消す。出力を4章に書く。
        *   テストプレイ2の呼び方を4章に書く: ブラウザで `index.html` を開き、開発者ツールのコンソールで `(await import('./oz/index.js')).Engine.today()` を実行する（ページが import map の `oz` で読んだのと同じモジュールが返る）。
        *   4章の「タスク6」に記録する。開発資料に影響があれば2章の更新予定へ追記する。

*   [x] タスク7: 開発資料の更新予定を確認し、必要なら開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する
    *   **監査** : あり（更新予定に追記があり、`PROJECT_ARCHITECTURE.md` を変えるとき。冗長さの判断が要るため。更新予定が「特になし」のままで資料を変えないときは監査なし）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新予定に項目が追記されていたときだけ更新
    *   **作業内容** :
        *   2章「開発資料の更新予定」を確認する。「特になし」のままなら資料を変えず、そのことを4章に書いてこのタスクを完了にする（2章の責務の持ち主に端末の日付の読み取りの行を足さない判断は、2章の更新予定に書いたとおり）。
        *   タスク1〜6で追記があったときだけ、資料冒頭の記載方針に従って反映する（層の地図・責務の持ち主・ソースの引き方が変わるときだけ今の形を書く。ファイルの責務・決まり・手順・Phase の番号・経緯は書かない）。本文は 5,000 字を超えないこと。反映したら `node tools/check.mjs && node tools/checkRepo.mjs`（開発資料の大きさの検査を含む）が合格することを確かめる。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止で、このタスクだけが例外である。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 検査をそろえる（標準の決まりの文と `PATTERNS`、ozengine-web だけの検査の「時間の取得」の行）
*   **作業内容** :
    *   `oz/tools/checkGame.mjs`: `new Date()` の式を `PATTERNS.time` から新キー `deviceDate` へ移した（式の中身は不変）。標準の「時間の取得」の行の `patterns` を `[...time, ...deviceDate, ...soundTime]`、`message` を Engine.today() の案内付きにした。先頭コメントの標準の決まりの行と `PATTERNS` の JSDoc（名前の並び・`@type`）を更新。
    *   `tools/checkRepo.mjs`: 「時間の取得」の行（GameLoop・Time）はそのまま残し、直後に `PATTERNS.deviceDate` を見て `Today.js` も許す行を追加。先頭コメントの【書き足す手順】と【検査しないもの】を更新。
    *   `test/checkGame.test.js` に2テスト、`test/check.test.js` に1テストを追加（既存の期待値は不変）。
    *   確かめ: 変更した4ファイルの構文チェック OK。`node --test` は pass 834 / fail 2（失敗は `test/FINGERPRINTS.test.js` の指紋の不一致2件のみ。タスク6で作り直す）。`node tools/check.mjs && node tools/checkRepo.mjs` 合格。
    *   JSDoc: 追加・変更した関数・定数の JSDoc の記載漏れなし（テスト内の小さなアロー関数 `hit` は検査に問題なく合格）。開発資料への影響なし。

### タスク2: 端末の日付を読むモジュール `oz/src/Today.js` と、その自動テストを作る
*   **作業内容** :
    *   `oz/src/Today.js` を新規作成（責務定義は2章の3行、`LocalDate` の typedef、`dateParts`（凍結オブジェクトを返す）、`readToday`（`new Date()` は1か所のみ）。何も import せず、モジュールの変数なし）。
    *   `test/Today.test.js` を新規作成（要件2の項目: 年末年始・月末・うるう日・month 1〜12・形と凍結と別オブジェクト・readToday の前後比較）。補助関数 `assertShape` に JSDoc を付けた。グローバルの `Date` は差し替えていない。
    *   `oz/index.js`・`Engine.js` は変えていない。
    *   確かめ: 2ファイルの構文チェック OK。`node --test` は tests 842 / pass 839 / fail 3（失敗は `test/FINGERPRINTS.test.js` の指紋の不一致3件のみ。`Today.js` の追加で指紋のパス集合も変わったため。タスク6で作り直す）。`node tools/check.mjs && node tools/checkRepo.mjs` 合格（`Today.js` の `new Date()` はタスク1の行で合格）。
    *   JSDoc の記載漏れなし。開発資料への影響なし。

### タスク3: `Engine.today()` を足し、`oz/ENGINE_API.md` の1章・11章を書く
*   **作業内容** :
    *   `oz/src/Engine.js`: `import { readToday } from './Today.js';` を足し、`virtualPadState` の後に `today()`（`return readToday();` だけ。起動の確かめなし）を JSDoc 付きで足した。先頭の責務定義は3行のまま、「今日の日付の読み取り」と「日付の読み取りの中身は持たず」を足した。
    *   `test/Engine.today.test.js` を新規作成（起動前に投げない、readToday の前後との deepEqual（委譲）、凍結・3キー・呼ぶたびに別オブジェクト）。補助関数 `isDeepEqual` に JSDoc を付けた。`Engine.start` は呼んでいない。
    *   `oz/ENGINE_API.md`: 1章の `Engine` の箇条に「今日の日付の読み取り（11章）」を足し、11章の末尾に `### 今日の日付（\`Engine.today()\`）` の節（戻り値の表・読み取り専用・呼べる時期・地方時・動きに使わない・差し替え口なし・日付計算はゲーム側・例1つ）を足した。章番号と「7つ」、`oz/index.js` は変えていない。
    *   確かめ: 変更した `.js` の構文チェック OK。`node --test` は tests 845 / pass 842 / fail 3（失敗は `test/FINGERPRINTS.test.js` の指紋の不一致3件のみ。タスク6で作り直す）。`node tools/check.mjs && node tools/checkRepo.mjs` 合格。
    *   JSDoc の記載漏れなし。開発資料への影響なし。

### タスク4: 憲法 3章と `oz/README.md` の 5-2・7-3 の決まりの文をそろえる
*   **作業内容** :
    *   `PROJECT_CONSTITUTION.md` 3章「時間の受け渡し」: 今の文の後に、2章「要件4」の2文（`Today.js` は日付を読むためにだけ `new Date()` を使ってよい、値は `Engine.today()` で返すだけで動き・待ち時間・経過時間に使わない）を足した。
    *   `oz/README.md` 5-2「時間の受け渡し」: 今の文（経過時間は `dt` と `time` だけ・時間を取って動きに使わない）はそのまま、末尾に実の日付は `Engine.today()` で取る旨の1文（`oz/ENGINE_API.md` 11章への参照付き）を足した。7-3 の「時間の取得」の箇条の末尾に「（実の日付はエンジンの `Engine.today()` を使う。`oz/ENGINE_API.md` 11章）」を足した。使い方は書き写していない。ほかの節・表は変えていない。
    *   確かめ: `node --test` の失敗は `test/FINGERPRINTS.test.js` の指紋の不一致のみ（README.md の指紋が加わった。タスク6で作り直す）。`node tools/check.mjs && node tools/checkRepo.mjs` 合格（check: OK 35 ファイル、checkRepo: OK 149 ファイル）。
    *   開発資料への影響なし。

### タスク5: `oz/README.md` 10章に 10-4「0.3.2 に置き換えるとき」を足す
*   **作業内容** :
    *   `oz/README.md` 10章の冒頭の文を 10-4 を含む形に直し、10-3 の後（11章の前）に `### 10-4. 0.3.2 に置き換えるとき`（冒頭の文・4つの箇条・手順の表4行）を2章の文面どおり足した。10-1〜10-3 は変えていない。`Engine.today()` の使い方は書き写していない。
    *   確かめ: `node --test` は pass 842 / fail 3（失敗は `test/FINGERPRINTS.test.js` の指紋の不一致3件のみ。タスク6で作り直す）。`node tools/check.mjs && node tools/checkRepo.mjs` 合格（check: OK 35 ファイル、checkRepo: OK 149 ファイル）。
    *   開発資料への影響なし。

### タスク6: 版を 0.3.2 に上げ、指紋一覧を作り直し、全体を確かめる
*   **作業内容** :
    *   `oz/VERSION` を `0.3.2`（末尾に改行1つ、元と同じ形）にし、`test/FINGERPRINTS.test.js` の `HINT` のコマンドで `oz/FINGERPRINTS.txt` を作り直した。一覧に `src/Today.js` と `VERSION` の行が入っている。
    *   確かめ: `node --test` は tests 845 / pass 845 / fail 0。`node tools/check.mjs && node tools/checkRepo.mjs` 合格（check: OK 35 ファイル、checkRepo: OK 149 ファイル）。
    *   土台の写しでの確かめ（一時フォルダに `index.html`・`oz/`・`js/`・`assets/`・`tools/check.mjs` だけを写した。確かめた後に消した）: `node tools/check.mjs` は `check: OK（33 ファイル）`（終了コード 0）。`js/main.js` に `const d = new Date();` を足すと、`js/main.js:47 時間の取得: 時間を自分で取得できません（経過時間は引数で受け取り、実の日付は Engine.today() で取ります）: new Date()`（終了コード 1）と出た。
    *   テストプレイ2の呼び方: ブラウザで `index.html` を開き、開発者ツールのコンソールで `(await import('./oz/index.js')).Engine.today()` を実行する（ページが import map の `oz` で読んだのと同じモジュールが返る）。
    *   開発資料への影響なし。

### タスク7: 開発資料の更新予定を確認し、必要なら開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する
*   **作業内容** :
    *   2章「開発資料の更新予定」を確認した。「特になし」のままで、タスク1〜6の記録にも開発資料への影響の記載は無かった。よって `PROJECT_ARCHITECTURE.md` は変えていない（端末の日付の読み取りの行を2章の責務の持ち主に足さない判断は、2章の更新予定に書いたとおり）。

## 5. 懸念事項・要確認ポイント
* **読んだ範囲（【関係する範囲】の外）**: `oz/src/Engine.js` を Node.js で import できるか（委譲を自動テストで確かめられるか）を見るため、`node --input-type=module -e "await import('./oz/src/Engine.js')"` を実行した（読み込めた。ファイルは変えていない）。`test/check.split.test.js` を「時間の取得」の既存のテストの有無を見るために読んだ（`Date.now()` の決まりの名前だけを見ており、今回の変更で期待値は変わらない）。`oz/tools/checkTokens.mjs` の `checkForbiddenTokens` を、違反の `message` の形（`行の message: 当たった語`）を確かめるために読んだ。`tools/check.mjs` の先頭のコメントを、標準の決まりの「時間の取得」と同じ語の行を表に書いていないことを確かめるために読んだ（変えない）。
* **`PATTERNS` の形の変更**: `oz/tools/checkGame.mjs` の export `PATTERNS.time` から `new Date()` が外れ、`PATTERNS.deviceDate` に移る。`PATTERNS` は `oz/README.md` に書いておらず、土台の `tools/check.mjs` も使っていないので、README 10-4 には書かない。ただし、ゲームが自前の表で `PATTERNS.time` を使い回していた場合は、そのゲームの行から `new Date()` が外れる（標準の決まりの行は `deviceDate` を含むので、ゲームの `js/` の `new Date()` は今までどおり違反になる）。
* **標準の決まりの「時間の取得」は1行のまま**: 行を分けず、文を「時間を自分で取得できません（経過時間は引数で受け取り、実の日付は Engine.today() で取ります）」に変えるので、`performance.now`・`Date.now`・`.timeStamp`・`.currentTime` の違反の文にも `Engine.today()` が出る（REQ は「今のままでよい」で、変えることは禁じていない）。`new Date()` だけに出したい場合は行を分ける形になる（そのときは `test/checkGame.test.js` の `FORBIDDEN_TOKENS.length` の 5 が 6 になる）。
* **`GameLoop`・`Time` の `new Date()`**: 今の決まりのまま、`tools/checkRepo.mjs` の新しい行でも `GameLoop`・`Time` に `new Date()` を許している（REQ「端末の日付を読んでよいのを、GameLoop・Time と新しいモジュールだけにする」）。今は2つとも `new Date()` を使っていない。
* **指紋一覧の作り直しを最後の1回にすること**: タスク1〜5の確かめでは `test/FINGERPRINTS.test.js` の指紋の不一致の失敗が残る（REQ「指紋一覧は最後に作り直す」に従った）。タスクごとの監査では、この失敗だけは想定どおりとして扱う。
* **テストプレイで確かめること**: 起動した後の `Engine.today()`（ブラウザのコンソールでの呼び出し。呼び方はタスク6で4章に書く）、`index.html`・`three.html` が今までどおり起動し、コンソールにエラーが出ないこと。
