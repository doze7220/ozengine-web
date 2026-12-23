# RES: 作業計画・作業レポート (Interrupt) : 音だけの入口 `oz/sound.js` と、音だけを写すスクリプトを足す
* 参照元REQ: `./_log/req/261223_2058_Interrupt_音だけの入口と音だけを写すスクリプト.md`（以下「REQ」。文面をそのまま使う所は、取り出すコマンドか見出しを示すので、そこだけを読む。コマンドの `<REQ>` は、このパスに置き換える）

## 1. 作業目的
ゲームではないプロジェクト（最初は OZ Vector Editor）が、エンジンの音の部分（`Assets` と `Sound`）だけを写して使えるようにする。画面・入力・UI 部品・3D の層のファイルは、写さず、読み込みもしない。そのために、音だけの入口 `oz/sound.js`、写す・照合するスクリプト `tools/updateSound.mjs`、導入と更新の資料をそろえる。ゲームと、ゲームを更新する `tools/updateGame.mjs` の動きは変えない（音だけのプロジェクトで止まることを除く）。

音だけを写して使うプロジェクトを「音だけのプロジェクト」と呼ぶ。

## 2. アーキテクチャ設計
### 要件1・5: 音だけの入口と、その使い方の資料、検査の表（タスク2）
* `oz/sound.js` は `oz/index.js` と同じ形で、先頭の責務定義と、`Assets`・`Sound` の再export の2行だけにする。

  ```js
  /**
   * @fileoverview 責務: 音だけを使うプロジェクトのための、エンジンの公開API（Assets と Sound）の再export（これ以外の処理は書かない）。
   */
  export { Assets } from './src/Assets.js';
  export { Sound } from './src/Sound.js';
  ```
* 公開APIの入口を足すので、憲法3章「公開APIとドキュメントの同時更新」に従い、`oz/ENGINE_API.md` の1章・21章も同じタスクで直す（書くことは下の「要件6: 資料」）。
* `tools/checkRepo.mjs` の表 `REPO_RULES`: `DEPENDENCIES` の `oz/index.js` の行の次に `{ from: 'oz/sound.js', allow: ['oz/src/Assets.js', 'oz/src/Sound.js'] }` を足し、`REEXPORT_ONLY` に `'oz/sound.js'` を足す。
* `oz/tools/checkGame.mjs` の標準の決まり（`except` は `oz/index.js`・`oz/three/index.js`）は変えない。`oz/sound.js` は今のままで拒否される。コードと違反の文は変えず、先頭のコメントだけを直す。
* 憲法3章「入口の一本化」は今「入口は2つ」と決めているので、`oz/sound.js` を作るタスクで一緒に直す（別にすると、どちらかのコミットが、憲法違反か、まだ無いファイルの案内になる）。

### 要件2・3: スクリプトの分け方（タスク1・3・5）
| ファイル | 持つもの |
| --- | --- |
| `tools/ozCopy.mjs`（新規） | 共通の処理の全部: git の実行、項目の調べ、指紋の求め方と比べ方、コピー、入れ替えと戻し、引数の読み取り、出力、本体 `runCopy(kind, argv, ctx)` |
| `tools/updateGame.mjs` | ゲームの `kind`（見分け・写すもの・呼び方）と、`run`、直接実行 |
| `tools/updateSound.mjs`（新規） | 音だけの `kind`、写すファイルの一覧 `SOUND_FILES`、`run`、直接実行 |

* import の向き: `tools/ozCopy.mjs` は `node:*` だけ。2つのスクリプトは `./ozCopy.mjs` と `../oz/tools/checkRunner.mjs`（`isDirectRun`）だけ。
* `ozCopy.mjs` の export: `TEMP_NAME`・`removeTree`・`runCopy`・`lstatOrNull`・`clean`・`resolveRoot`・`findEngine`・`leftoverHint`・`ENGINE_LIST`（値 `'FINGERPRINTS.txt'`）。ほかは export しない。
* 2つのスクリプトは `export { TEMP_NAME, removeTree } from './ozCopy.mjs';` と `export function run(argv, ctx = {}) { return runCopy(<KIND>, argv, ctx); }` を持つ。

**`kind`（写す種類の違い。凍結したオブジェクト。型は `ozCopy.mjs` に `@typedef CopyKind` で書く）**

| 項目 | 意味 | ゲーム | 音だけ |
| --- | --- | --- | --- |
| `command` | 1行目の名前 | `updateGame` | `updateSound` |
| `usage` | 使い方の1行 | 今の `USAGE` のまま | `使い方: node tools/updateSound.mjs <プロジェクトのフォルダ> [--update]（--update が無ければ確かめるだけ）` |
| `side` | 出力での呼び方 | `ゲーム` | `プロジェクト` |
| `listName` | 写し先の指紋の一覧の名前 | `FINGERPRINTS.txt` | `SOUND_FINGERPRINTS.txt` |
| `identify(ctx, folder)` | 渡されたフォルダの見分け。`{ root, engine }`（タスク3から `first` も）か `{ stop: 理由 }` | 今の `checkFolder` | タスク3の表 |
| `includes(rel)` | `oz/` からの相対パスのフォルダ・ファイルを写すか | 常に `true` | 一覧のファイルと、その途中のフォルダだけ `true` |
| `expectedList(engineList)` | 元の一覧の全文（CR 無し）から、写し先の一覧の全文を作る | そのまま返す | 一覧のファイルの行を、元の順のまま抜き出す |
| `lostOzAdvice` | 一時フォルダが残り、`oz` も `old` も無いときの直し方（一時フォルダのパスの後に続く文） | ` を消し、oz/ は git の履歴から戻す` | ` を消す（前に oz/ を写してあったなら、oz/ は git の履歴から戻す）` |

* 元の `oz/` の照合（エンジンの「指紋」の項目）は、どちらの種類でも `ENGINE_LIST` で `oz/` の全体を調べる。写し先の照合は `kind.listName` と `kind.expectedList` の結果で行う。
* `copyTree` は1つを両方で使い、`kind.includes` が `false` のフォルダには入らず、作りもしない（ゲームは常に `true` なので、今と同じく空のフォルダも写る）。`kind.listName` が `ENGINE_LIST` と違うときだけ、コピーの後に期待する一覧を `new` の中へ書く（ゲームの一覧は、今と同じく `copyFile` で写る）。

### 要件2: 音だけのプロジェクトの見分けと、初めて写すとき（タスク3）
**見分け（`updateSound.mjs` の `identify`。上から順に見る）**

| 順 | 条件 | 結果 |
| --- | --- | --- |
| 1 | フォルダが無い・フォルダでない（`resolveRoot`） | 止まる |
| 2 | OZ Engine 自身か、`tools/checkRepo.mjs` のある写し（`findEngine`） | 止まる |
| 3 | `oz` が無い（`lstat` で無い） | `first: true` で進む |
| 4 | `oz` がリンク・ジャンクション・ファイル | 止まる（先はたどらない） |
| 5 | `oz/FINGERPRINTS.txt` か `oz/index.js` がある（種類は問わない） | 止まる。ゲームなので `tools/updateGame.mjs` を使うよう案内する。`oz/SOUND_FINGERPRINTS.txt` もあるときは、混ざっていることと、どちらのプロジェクトかを確かめて `oz/` を git の履歴から戻すことを続けて出す（`updateGame.mjs` も止まり、案内が行き来するため） |
| 6 | `oz/SOUND_FINGERPRINTS.txt` と `oz/VERSION` が、どちらも通常のファイル | `first: false` で進む |
| 7 | そのほか（別の用途のフォルダ、空のフォルダ） | 止まる。`音だけを写した oz/ でない（<無いファイル> が無い）` |

* 順4・7 の理由の末尾には、今のゲームと同じく `leftoverHint`（一時フォルダが残っているときの戻し方）を付ける。

**`first`（初めて写す）のときの違い。ゲームの `identify` は `first` を返さない（`undefined`）ので、ゲームは今の経路だけを通る**

| 所 | `first` のとき |
| --- | --- |
| プロジェクトの git | 1回も呼ばない（`treeState`・`fetchUpstream`・`inspectChanges`・`inspectBehind`）。作業ツリーのルートかも調べない |
| `[プロジェクト] 未コミットの変更`・`origin より古い` | 新しい状態 `NOT_CHECKED = '初めて写すので調べない'`、理由 `消える・書き換わるファイルが無い`。止まる理由にしない。`→` の直し方は出さない |
| `[プロジェクト] 前回の一時フォルダ`、エンジンの3項目 | 同じに調べ、`問題なし` でなければ進まない |
| `[プロジェクト] プッシュしていないコミット` | `初めて写すので調べない` |
| `版:` | `版: プロジェクト まだ無い / 元 <版>` |
| `更新:` | エンジンの3項目が問題なしなら `要る`、そうでなければ今と同じ `判定できない（…）` |
| `照合:` | `照合: まだ写していない`（読まない） |
| `置き換え:` | `進める` か `進めない`（`要らない` にはならない） |
| 確かめるだけの終了コード | 1 |
| 入れ替え | `oz`→`old` の名前の変更を飛ばす。コピー→照合→`new`→`oz`→照合→一時フォルダを消す |
| 失敗したとき | `oz` を残さない。`new`→`oz` に失敗: 一時フォルダを消す。置いた後の照合が NG: `oz`→`bad` にして一時フォルダを消す。文は `<side>の oz/ は変わっていない` の代わりに `oz/ は作っていない`、`前の oz/ に戻した` の代わりに `写した oz/ は取り除いた` |
| `oz`→`bad` もできないとき | 一時フォルダを消さず、`<oz のパス> を消してから、<一時フォルダのパス> を消す` を「戻し方:」で出す（`前の oz/` とは書かない） |
| 成功 | `結果: 初めて写した。版 <版>。照合: OK`。「前の oz/ は一覧と合っていなかった」は出さない |

* 写し直し（`first: false`）の出力は、ゲームの文の「ゲーム」を「プロジェクト」にしたものになる（`結果: 置き換えた。…` も同じ）。
* `SOUND_FILES` のどれかが元の一覧に無いときは、`expectedList` が `reason` を持つ例外（`写すファイルが元の一覧に無い: <パス>`）を投げる。既存の `guarded` がエンジンの「指紋」を「確かめられなかった」にするので、写す前に止まる。

**写すファイルに第三者のコードを含めない（発注者の条件）**
* 写し先のプロジェクトに、MIT などのライセンス表記の義務を持ち込まないためである。同梱の Three.js がある `oz/three/` の下のファイルは、1つも `SOUND_FILES` に入れない（同梱のファイルに限らず、`oz/three/` の全部）。
* 決まりと理由は `SOUND_FILES` のコメントに書き（タスク3）、`test/updateSound.files.test.js` で見張り（タスク3）、`oz/SETUP.md` 9-1 に書く（タスク6）。スクリプトの実行中に調べる処理は足さない。

### 要件3: ゲームとの取り違え（タスク5）
* `updateGame.mjs` の `identify` で、`resolveRoot` の直後（`findEngine` より前。「ほかに何があっても」のため）に `lstatOrNull(join(root, 'oz', 'SOUND_FINGERPRINTS.txt'))` を見て、あれば `{ stop: '音だけを写したプロジェクトなので tools/updateSound.mjs を使う: <root>' }` を返す。

### 要件4: 自動テスト（タスク1〜5）
* `test/updateSound.files.test.js`（ふだんの `node --test` で全部動く。git を使わない）: 一覧の漏れ、資料・`VERSION` があること、第三者のコード（`oz/three/` の下）が入らないこと。
* `test/updateSound.test.js`: スクリプトの動き。`test/updateGame.test.js` と同じ作りで、`fastTest`・`slowTest` で登録し、`tools/testSlow.mjs` の `TEST_FILES` に足す。`test/` に共有の補助は置けないので、補助の関数はファイルの中に書く。

### ゲームを壊さないための比べ方（タスク1・3・5 で行う）
今の自動テストに加えて、`test/updateGame.test.js` の全場面の出力と終了コードを、変える前（コミット `5478885`）と変えた後で1文字ずつ比べる。計画のときに、変える前どうしで2回動かして出力が同じになること（934 行）を確かめてある。1回約 95 秒で、2つを同時に動かせる。`<TMP>` はリポジトリの外の一時フォルダ（`C:/…` の形で書く）。Git Bash で、リポジトリのルートで実行する。

```bash
S=<TMP>; mkdir -p $S/a $S/b
git archive 5478885 tools oz/tools test/updateGame.test.js | tar -x -C $S/a
mkdir -p $S/b/oz $S/b/test; cp -r tools $S/b/; cp -r oz/tools $S/b/oz/; cp test/updateGame.test.js $S/b/test/
for d in a b; do sed -i "s|^  const out = lines.join('\\\\n');|&\n  appendFileSync(process.env.OZ_DUMP, \`\${JSON.stringify(argv.length)} \${code}\\\\n\${out.replaceAll(root, '<ROOT>')}\\\\n----\\\\n\`);|; s|^  copyFileSync, existsSync|  appendFileSync, copyFileSync, existsSync|" $S/$d/test/updateGame.test.js; done
grep -c appendFileSync $S/a/test/updateGame.test.js $S/b/test/updateGame.test.js   # どちらも 2
rm -f $S/a.txt $S/b.txt
for d in a b; do (cd $S/$d && OZ_DUMP=$S/$d.txt OZ_SLOW_TESTS=1/1 node --test test/updateGame.test.js | grep -E '^. (tests|pass|fail) ') & done; wait
diff $S/a.txt $S/b.txt && echo SAMEDUMP
```

* 期待する結果: タスク1・3 は `SAMEDUMP`。タスク5 は、末尾に足したテストの分だけが `>` で出る（`<` の行が無い）。終わったら `<TMP>` を消す。

### 要件6: 資料（タスク2・6〜8）
* `oz/ENGINE_API.md` は2回に分けて直す。入口 `oz/sound.js` の使い方（1章・21章）は、入口を作るタスク2 で書く。写し方の案内（21章の「写し方は `oz/SETUP.md` 9章」の一言）と 20章の `blob:` の約束は、タスク7 で書く。
* 案内する先が先にあるように、`oz/sound.js` とその使い方（タスク2）→ `oz/SETUP.md` 9章（タスク6）→ `oz/ENGINE_API.md` の写し方の案内と `oz/README.md`（タスク7）→ 新規プロジェクトの手順書（タスク8）の順に書く。タスク2 の時点では `oz/SETUP.md` 9章も `tools/updateSound.mjs` もまだ無いので、`oz/ENGINE_API.md` でどちらにも触れない。
* `oz/ENGINE_API.md` 21章「`Engine.start` を呼ばないページ」には、今「取り込むには、`oz/` を丸ごとコピーし、`oz/index.js` から…」とある。足すだけでは食い違うので、この文を「`oz/` を丸ごと持つプロジェクト」と「音だけのプロジェクト」に書き分ける（タスク2）。

### 要件7・8・9（タスク2・4・9）
* 憲法は、案内するファイルがそろうタスクで直す。3章「入口の一本化」はタスク2、1章の2か所はタスク4。
* 版は最後の実装タスク（タスク9）で上げる（途中の中身に 0.4.2 の版が付かないように）。`oz/FINGERPRINTS.txt` は、`oz/` を変えたタスク（2・6・7・9）の最後に毎回作り直す。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./oz/`（エンジン本体。入口・資料・検査のスクリプトのコメント）、`./tools/`（このリポジトリだけで使うスクリプト）、`./test/`（自動テスト）、`./_doc/newgame/`（手順書）、ルートの憲法と開発資料
*   **関連する論理クラス**: `oz/sound.js`（新規）、`tools/ozCopy.mjs`（新規）、`tools/updateSound.mjs`（新規）、`tools/updateGame.mjs`、`tools/checkRepo.mjs`、`tools/testSlow.mjs`、`oz/tools/checkGame.mjs`

### 参照する責務
*   `oz/index.js`: エンジンの公開APIの再export（これ以外の処理は書かない）。変えない。
*   `oz/src/Assets.js`・`oz/src/Sound.js`・`oz/src/Chip*.js`: 音声と画像のロード、再生、ピコピコ音の検証と波形の計算。`oz/sound.js` から届くのは `Assets.js`・`Sound.js`・`ChipCheck.js`・`ChipFormat.js`・`ChipSongFormat.js`・`ChipSongSynth.js`・`ChipSynth.js` の7つだけ。変えない。
*   `tools/ozCopy.mjs`（新規）: 元の `oz/` を写し先へ写してよいかを調べ、照合し、入れ替える共通の処理。対象の見分けと写すものの違いは、呼ぶ側の `kind` で受け取る。
*   `tools/updateGame.mjs`: ゲームの `oz/` を、このリポジトリの `oz/` で丸ごと置き換えてよいかを調べ、照合し、許されたときだけ置き換える入口。このリポジトリだけに置く。
*   `tools/updateSound.mjs`（新規）: 音だけのプロジェクトの `oz/` に、音の部分だけを写す・照合する入口。写すファイルの一覧を持つ。このリポジトリだけに置く。
*   `tools/checkRepo.mjs`: このリポジトリだけの決まりの表 `REPO_RULES` を持ち、`oz/tools/` の検査に渡す入口。
*   `oz/tools/checkGame.mjs`: どのゲームにも当てはまる標準の決まり。プロジェクト固有の名前は持たない。
*   `oz/tools/checkDeps.mjs`（`extractImports`・`resolveSpecifier`）・`oz/tools/checkScan.mjs`（`scanJs`）・`oz/tools/checkRunner.mjs`（`isDirectRun`）: 使うだけで変えない。
*   `tools/testSlow.mjs`: 遅いテストを組に分けて動かし、漏れなく通ったかを出す。
*   `test/FINGERPRINTS.test.js`: `oz/FINGERPRINTS.txt` と `oz/` の一致のテスト。作り直しのコマンドを `HINT` のコメントに持つ。変えない。
*   責務の持ち主（開発資料2章）: `AudioContext` の作成と再開は `oz/src/Sound.js` だけ。この作業では触れない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章のフォルダの図: `index.js` の次に `sound.js`（音だけを使うプロジェクトの入口）を足す。
*   1章の依存の向き: `oz/sound.js` → `oz/src/Assets.js`・`oz/src/Sound.js` だけ、を足す。
*   1章の「エンジン本体（`oz/index.js`・`oz/src/`）は `oz/three/` を import しない」と、「`oz/index.js`・`oz/src/`・`oz/three/`・… は `oz/tools/` を参照しない」に `oz/sound.js` を足す。
*   反映はタスク10 で行う。今の本文は 4,486 字（改行を除く。`oz/tools/checkDocs.mjs` と同じ数え方）。

## 3. タスクリスト
**どのタスクでも行うこと**
* 変えた `.js`・`.mjs` ごとに `node --input-type=module --check < <ファイル>`、続けて `node --test`（`fail 0`）と `node tools/check.mjs && node tools/checkRepo.mjs`。`tools/updateGame.mjs`・`tools/updateSound.mjs`・`tools/ozCopy.mjs`・`test/updateGame.test.js`・`test/updateSound.test.js` を変えたタスクでは `node tools/testSlow.mjs` も。
* 作成・変更した関数・定数・型の JSDoc の記載漏れが無いことを確かめる（`.md` だけのタスクでは不要）。
* `oz/` の中を変えたら、最後に `oz/FINGERPRINTS.txt` を作り直す（コマンドは `test/FINGERPRINTS.test.js` の `HINT` のコメント）。手で編集しない。
* RES の「4. 詳細作業内容」に、変更・理由・確かめた結果を書き、タスクを `[x]` にする。開発資料に影響が出たら、資料本体は変えず「開発資料の更新予定」に追記する。
* 「対象ファイル」のほかは変えない。`D:\ozlab\` の下のほかのフォルダを読まず、スクリプトにも渡さない（試すのは OS の一時フォルダの見本だけ）。未追跡の `_doc/BRIDGE_FROM_VECTOREDITOR.md` は、読まない・変えない・消さない。

*   [x] タスク1: 共通の処理を `tools/ozCopy.mjs` へ移す（動きは変えない）
    *   **監査** : あり（実際のゲームの `oz/` を置き換える道具の作り替え）
    *   **対象ファイル** :
        *   `./tools/ozCopy.mjs` : 新規
        *   `./tools/updateGame.mjs` : 更新
        *   `./test/updateGame.test.js` : 更新（「直接実行」のテストの準備だけ）
    *   **作業内容** :
        *   2章「スクリプトの分け方」と `kind` の表のとおりに分ける。このタスクでは `first`・音だけの分岐・要件3 を書かない。
        *   **そのまま移すもの**（コードは1文字も変えない。ドキュメントコメントの「ゲーム」は、共通のファイルの実態に合わせて「写し先」などに直してよい。例: `TEMP_NAME` のコメント、`inspectChanges` の `@param engineSide`。直したものは RES に書く）: 定数 `TEMP_NAME`・`VERSION_PATTERN`・`LINE_PATTERN`・`FINE`・`HIT`・`UNKNOWN`・`RENAME_TRIES`・`RETRY_CODES`・`DROPPED_ENV`・`FIXED_ENV`、関数 `clean`・`errorText`・`lstatOrNull`・`samePath`・`readNoCr`・`readVersion`・`gitEnv`・`runGit`・`gitProblem`・`gitOutput`・`treeState`・`item`・`guarded`・`fetchUpstream`・`inspectBehind`・`inspectChanges`・`diffLines`・`removeTree`・`renameRetry`・`parseArgs`。
        *   **移して、`kind` を受け取る形に変えるもの**: `walk`・`compareOz`・`verify`（一覧の名前を引数で受け取る）、`tempAdvice`・`investigate`・`printReport`・`replaceOz`・`execute`（「ゲーム」の文字を `kind.side` にする。`investigate` の元の一覧は `kind.expectedList` を通す）、`copyTree`（`kind.includes`）、`run` → `runCopy(kind, argv, ctx)`。出る文字は今と同じにする。
        *   **`checkFolder` を分ける**: フォルダの確かめを `resolveRoot(ctx, folder)`（`{ root }` か `{ stop }`）、自分自身・写しの確かめを `findEngine(ctx, root)`（`{ engine }` か `{ stop }`）、一時フォルダの戻し方を付ける文を `leftoverHint(root, kind)` として `ozCopy.mjs` へ。ゲームのルートかの確かめ（`notGame` の文）は `updateGame.mjs` の `identify` に残す。
        *   `runCopy` の `engineRoot` の既定値は、今と同じく「このスクリプトがあるフォルダの1つ上」（`ozCopy.mjs` も `tools/` にあるので同じ場所になる）。
        *   先頭のコメント: 【入れ替えの順】【使ってよい git のコマンド】【出してよいもの】【終了コード】は `ozCopy.mjs` へ移し、`updateGame.mjs` には使い方・ゲームの止まる条件と、残りは `ozCopy.mjs` にあることを書く。どちらも先頭に3行以内の責務定義を付ける。
        *   `test/updateGame.test.js`: 「直接実行」のテストで、`tools/updateGame.mjs` に続けて `tools/ozCopy.mjs` も見本へ写す。ほかの行は変えない。
        *   確かめ: 2章「ゲームを壊さないための比べ方」で `SAMEDUMP`。`tools/updateGame.mjs` の export が `TEMP_NAME`・`removeTree`・`run` の3つのまま。
        *   RES の詳細作業内容に、差分を「そのまま移した」「コードはそのままで、コメントだけ直した（どれを）」「移して変えた（何を）」「残した」に分けて書く。

*   [x] タスク2: 音だけの入口 `oz/sound.js` と、その使い方の資料、検査の表、憲法3章
    *   **監査** : あり（憲法の文面と、エンジンの公開APIの入口・その資料）
    *   **対象ファイル** :
        *   `./oz/sound.js` : 新規
        *   `./tools/checkRepo.mjs`・`./oz/tools/checkGame.mjs`（先頭のコメントだけ）・`./oz/CHECK.md` : 更新
        *   `./oz/ENGINE_API.md` : 更新（1章と、21章「`Engine.start` を呼ばないページ」だけ）
        *   `./test/checkRepo.test.js`・`./test/checkGame.test.js` : 更新（テストを足す）
        *   `./PROJECT_CONSTITUTION.md` : 更新（3章「入口の一本化」の1項だけ）
        *   `./oz/FINGERPRINTS.txt` : 作り直し
    *   **作業内容** :
        *   2章「要件1・5」のとおりに `oz/sound.js` を作り、`REPO_RULES` の2か所を直す。
        *   `oz/ENGINE_API.md` 1章: 音だけのプロジェクト（ゲームではなく、`oz/sound.js` から `Assets` と `Sound` だけを使う）は 20章・21章・28章だけを読めばよいことを、1〜2文で足す。
        *   `oz/ENGINE_API.md` 21章「`Engine.start` を呼ばないページ」: 2章「要件6」に書いたとおり、今の「取り込むには…」の文を書き分ける。`oz/` を丸ごと持つプロジェクト（ゲームのページ・試聴ページなど）は、これまでどおり `oz` から import する。音だけのプロジェクトは `import { Assets, Sound } from './oz/sound.js';`（相対パスはモジュールの場所から書く。import map は要らない）で使う。今の例は残す。写し方はここでは書かない（タスク7 で足す）。
        *   `checkGame.mjs` の先頭のコメント【標準の決まり】の「import の向き」の項に、`oz/sound.js` は音だけを使うプロジェクトの入口で、ゲームから import すると違反になる（ゲームは `oz/index.js` から使う）ことを足す。
        *   `oz/CHECK.md` 3章の「**import の向き:**」の項に、同じことを足す。まだ無い `oz/SETUP.md` 9章には触れない。
        *   `checkRepo.test.js`: `oz/sound.js` が `./src/Assets.js`・`./src/Sound.js` を再export するのは合格、`./src/Time.js` の再export は `importの向き` の違反、再export以外の行があると `入口の再export` の違反。
        *   `checkGame.test.js`: `GAME_SCOPE` を `['js/**']`、`SOURCE_ROOTS` を `['js']` にした表で、`js/a.js` が `../oz/sound.js` を import すると `importの向き` の違反、`../oz/index.js` は合格。
        *   憲法3章の「入口の一本化」の項を、REQ 要件7 の引用（先頭の `> ` を除く）に差し替える。確かめ: `diff <(grep '^> \*   \*\*入口の一本化' <REQ> | sed 's/^> //') <(grep '^\*   \*\*入口の一本化' PROJECT_CONSTITUTION.md) && echo SAME`

*   [x] タスク3: 音だけを写すスクリプト `tools/updateSound.mjs`
    *   **監査** : あり（プロジェクトのフォルダに書き込む新しいスクリプト）
    *   **対象ファイル** :
        *   `./tools/updateSound.mjs` : 新規
        *   `./tools/ozCopy.mjs` : 更新（`first` の経路を足す）
        *   `./test/updateSound.files.test.js` : 新規
    *   **作業内容** :
        *   `SOUND_FILES`（export する凍結した配列。`oz/` からの相対パス）: `sound.js`、`src/Assets.js`・`src/ChipCheck.js`・`src/ChipFormat.js`・`src/ChipSongFormat.js`・`src/ChipSongSynth.js`・`src/ChipSynth.js`・`src/Sound.js`、`VERSION`、`ENGINE_API.md`、`SETUP.md` の 11 個。ドキュメントコメントに、一覧はここだけに持つことと、`oz/sound.js` から届くファイルが増えたらここに足すこと、第三者のコードを含めない決まり（`oz/three/` の下のファイルは1つも入れない）とその理由（写し先のプロジェクトに、MIT などのライセンス表記の義務を持ち込まないため）を書く。
        *   2章「見分け」の表のとおりに `identify` を、`kind` の表のとおりに残りの項目を書く。先頭のコメントに、使い方と、止まる条件・初めて写すときの違いを書き、共通の決まりは `ozCopy.mjs` を指す。
        *   `ozCopy.mjs` に、2章の「`first` のときの違い」の表の経路を足す。消す・名前を変えるのは、その実行が作った `oz`（初めてのとき）と一時フォルダ、確かめを通った `oz` だけ。`new`→`oz` に失敗したときの `oz` は、自分が作ったものではないので消さない。
        *   `test/updateSound.files.test.js`: ① `oz/sound.js` から import を最後までたどった集まりと、`SOUND_FILES` の `.js` の集まりが一致する。ソースは文字として読み（BOM を除き、改行を LF にそろえる）、`scanJs`・`extractImports`・`resolveSpecifier`（import map は空）を使う。解決できない指定も失敗にする。合わないときのメッセージに、足りない・余分なファイル名と、直す場所（`tools/updateSound.mjs` の `SOUND_FILES`）を出す。② 一覧の `.js` でないファイルが `oz/` に実在する。③ `SOUND_FILES` の全部（`.js` でないものも）と、①でたどった集まりのどちらにも、`oz/three/` の下のファイルが1つも無い。合わないときのメッセージに、そのファイル名と、第三者のコードを写さない決まりであることを出す。①が先に失敗しても③の結果が出るように、①〜③は別々のテストにする。
        *   確かめ1: 「比べ方」で `SAMEDUMP`。`node tools/testSlow.mjs` の合格。
        *   確かめ2: 空のフォルダへ初めて写す最小の実行（`first` の経路を、このタスクの中で1回は動かす。止まる条件や途中の失敗などの細かい動きは、タスク4のテストで確かめる）。
            *   このリポジトリのスクリプトは直に動かさない。エンジンの「未コミットの変更」は `oz/` だけを見るので、`tools/`・`test/` の変更では止まらないが、結果がこのリポジトリと origin のそのときの状態で変わり、本物の origin へ `fetch` もするためである。コピー元はスクリプトがあるリポジトリの `oz/` に決まっているので、OS の一時フォルダに、今の `oz/` と `tools/` を写してコミットし、一時の origin へプッシュした見本のリポジトリを作り、その中のスクリプトを動かす。
            *   次を、Git Bash で、このリポジトリのルートで、そのまま実行する（コミットとプッシュは一時フォルダの見本にだけ行い、このリポジトリの状態は変えない。発注者の git の設定は読まず、変えない。最後に一時フォルダを消す）。計画のときに、この作り方の見本から今の `tools/updateGame.mjs` を動かし、エンジンの3項目がすべて「問題なし」になって `--update` が進むことを確かめてある。

            ```bash
            (
              S=$(cygpath -m "$(mktemp -d)") && [ -n "$S" ] || exit 1
              export GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL="$S/gitconfig" GIT_CEILING_DIRECTORIES="$S"
              git config --global user.name sample; git config --global user.email sample@example.invalid
              git config --global core.autocrlf false; git config --global init.defaultBranch main
              mkdir "$S/engine" "$S/project"; cp -r oz tools "$S/engine/"
              git init -q --bare "$S/origin.git"; git init -q "$S/engine"
              git -C "$S/engine" add -A; git -C "$S/engine" commit -q -m sample
              git -C "$S/engine" remote add origin ../origin.git; git -C "$S/engine" push -q -u origin main
              for flag in "" --update ""; do node "$S/engine/tools/updateSound.mjs" "$S/project" $flag; echo "終了コード $?"; done
              rm -rf "$S"; ls -d "$S" 2>/dev/null || echo "片付け済み"
            )
            ```
            *   期待する結果: 1回目（確かめるだけ）は `照合: まだ写していない` と `終了コード 1`、2回目（`--update`）は `結果: 初めて写した。` で始まる行と `終了コード 0`、3回目（確かめるだけ）は `照合: OK` で始まる行と `終了コード 0`、最後に `片付け済み`。結果を RES に書く。

*   [x] タスク4: `tools/updateSound.mjs` の自動テストと、憲法1章
    *   **監査** : あり（自動テストと憲法の文面）
    *   **対象ファイル** :
        *   `./test/updateSound.test.js` : 新規
        *   `./tools/testSlow.mjs` : 更新（`TEST_FILES` に `'test/updateSound.test.js'` を足す）
        *   `./tools/updateSound.mjs`・`./tools/ozCopy.mjs` : テストで誤りが見つかったときだけ更新
        *   `./PROJECT_CONSTITUTION.md` : 更新（1章「遅いテストのコマンド」の2か所だけ）
    *   **作業内容** :
        *   `test/updateGame.test.js` の作り（一時フォルダ、git の設定からの切り離し、ひな形を写す `makeCase`、目印 `MARK` が出力に出ないことを確かめる `call`、`fastTest`・`slowTest`、`OZ_SLOW_TESTS`）にならう。見本の元には、`SOUND_FILES` の 11 個のほかに、写らないはずのファイル（`index.js`・`src/Core.js`・`three/index.js`・`three/vendor/three.module.js` など）も置く。見本は、写し直すプロジェクト（古い版。一覧から外れた `src/ChipOld.js` を含む。git と origin あり）と、git でない空のフォルダの2つ。
        *   **速いテスト:** 見分けの表の止まる行の全部（フォルダが無い、元と同じ場所、`checkRepo.mjs` のある写し、`oz` がジャンクション、`oz` がファイル、`FINGERPRINTS.txt` がある、`index.js` がある、両方の一覧がある、空の `oz`、別の用途の `oz`、`SOUND_FINGERPRINTS.txt` はあるが `VERSION` が無い）を `--update` で確かめ、何も変わらないこと。引数の間違い。git を実行できないとき。
        *   **遅いテスト（初めて）:** 空のフォルダの「確かめるだけ」（`照合: まだ写していない`、終了コード 1、何も変わらない）。`--update` で写るのが 11 個と `SOUND_FINGERPRINTS.txt` だけ、`FINGERPRINTS.txt` が無い、一覧の中身が元の一覧の行の抜き出しと同じ、直後の「確かめるだけ」が `照合: OK` で終了コード 0。git のリポジトリの中の未コミットの変更があるフォルダ（`oz` 無し）でも写り、`初めて写すので調べない` が出る。エンジンの3項目のそれぞれと、前回の一時フォルダでは、初めてでも止まる。`SOUND_FILES` のファイルが元の一覧に無いときに止まる。途中の失敗（コピーの後の照合、`new`→`oz` の失敗、置いた後の照合）で `oz` も一時フォルダも残らない。置いた後の照合が NG で `oz`→`bad` もできないときに戻し方が出る。
        *   **遅いテスト（写し直し）:** 置き換えて `src/ChipOld.js` が消え、`oz/` の外が変わらない。直後は「要らない」。止まる条件（エンジンの未コミット・古い・指紋、プロジェクトの未コミット（`oz/` の中・外・無視されるファイル）・古い・一時フォルダ、作業ツリーのルートでない）で何も変わらない。照合 `NG` の「変わった・足りない・余分」と終了コード 1。git の外でも照合できる。途中の失敗（コピーの後の照合、`oz`→`old`、`new`→`oz`、置いた後の照合）で前の `oz/` が残る。出力に「ゲーム」の語が出ない。
        *   **直接実行:** `tools/updateSound.mjs`・`tools/ozCopy.mjs`・`oz/tools/*.mjs` を見本へ写して、使い方・確かめるだけ・`--update` の終了コード。
        *   憲法1章: 「ゲームの `oz/` を更新するスクリプトのテスト」を「`oz/` を写す・更新するスクリプトのテスト」に直す。スクリプトを変えたときの行を REQ 要件7 の2つめの引用に差し替える。確かめ: `diff <(grep '^> \*  .tools/updateGame.mjs' <REQ> | sed 's/^> /    /') <(grep '^    \*  .tools/updateGame.mjs' PROJECT_CONSTITUTION.md) && echo SAME`
        *   テストで `updateSound.mjs`・`ozCopy.mjs` が2章のとおりに動かないと分かったら、その誤りだけを直し、何を直したかを RES に書く。`ozCopy.mjs` を直したときは「比べ方」の `SAMEDUMP` も確かめ直す。

*   [x] タスク5: `tools/updateGame.mjs` が、音だけのプロジェクトで止まる
    *   **監査** : あり（ゲームを更新する道具の動きを変える）
    *   **対象ファイル** :
        *   `./tools/updateGame.mjs`・`./test/updateGame.test.js` : 更新
    *   **作業内容** :
        *   2章「要件3」のとおりに `identify` に1つの確かめを足し、先頭のコメントの止まる条件にも書く。
        *   テストは、比べやすいようにファイルの**末尾**に `fastTest` で足す: `oz/SOUND_FINGERPRINTS.txt` だけを足したゲーム、音だけの `oz/`（`FINGERPRINTS.txt` も `index.js` も無い）、`tools/checkRepo.mjs` もあるフォルダのそれぞれで、確かめるだけ・`--update` のどちらも終了コード 1、理由に `tools/updateSound.mjs`、項目の行が出ない、何も変わらない。
        *   確かめ: 「比べ方」で、増えた行が足したテストの分だけであること。

*   [x] タスク6: `oz/SETUP.md` の9章「音だけを使うプロジェクト」
    *   **監査** : あり（プロジェクトに貼る文面と、導入・更新の手順）
    *   **対象ファイル** :
        *   `./oz/SETUP.md` : 更新
        *   `./oz/FINGERPRINTS.txt` : 作り直し
    *   **作業内容** :
        *   1章: 前書きに、音だけを使うプロジェクトは9章だけを読む（9章から案内された所を除く）ことを足し、表に「音だけを使うプロジェクト（ゲームでない）に導入するとき・更新するとき | 9章」の行を足す。
        *   4-1「フォルダ構造」に書くものへ、`index.js` の次に `sound.js`（音だけのプロジェクトの入口。ゲームでは使わない）を足す。
        *   末尾に9章を足す。節は REQ 要件6 の 1〜8（「**`oz/SETUP.md`**」の下）と同じ順で、9-1「対象と写るもの」、9-2「導入」、9-3「使い方の入口」、9-4「更新」、9-5「版と指紋の確かめ方」、9-6「`.claude/settings.json`」、9-7「憲法に貼る文面」、9-8「`CLAUDE.md` に書くこと」。写すファイルの名前は並べない（スクリプトの一覧を指す）。
        *   9-1 には、写すファイルは OZ Engine の自前のコードと資料だけで、第三者のコード（同梱の Three.js など）を含まないこと、そのため写し先に第三者のライセンス表記を足す必要は無いことも書く。
        *   コマンドは次の2行（プロジェクトのフォルダのルートで実行する）。

            ```bash
            node "D:/ozlab/ozengine-web/tools/updateSound.mjs" .
            node "D:/ozlab/ozengine-web/tools/updateSound.mjs" . --update
            ```
        *   9-2: 初めてのときはプロジェクトに資料が無いので、`D:/ozlab/ozengine-web/oz/SETUP.md` の9章を読んで始める。「確かめるだけ」では `照合: まだ写していない`・終了コード 1 が正しい。発注者に伝えるときは「プロジェクト:」の行のフォルダが合っているかも伝える（`oz` の無いフォルダなら、どこでも写し先になるため）。`--update` の成功の行は `結果: 初めて写した。` で始まり `照合: OK` で終わる。git のリポジトリでなくても写せる。
        *   9-4: 6-1 の「許可の決まり」「スクリプトが止まったとき」、進行中の作業の調べ方（6-1 の順3の①）を指し、スクリプトを `tools/updateSound.mjs` に読み替える。更新には、導入と違って、プロジェクトが git の作業ツリーのルートで、追跡先のブランチがあり、未コミットの変更が無いことが要る。更新の後に行う 6-5 の注意は、音に関わるもの（9章・20章・21章・28章・貼った文面・設定）だけ。
        *   9-5: 5章の Git Bash のコマンドと 6-2 のコマンドは、このプロジェクトには使えない（一覧の名前と中身が違う）ことを書く。
        *   9-6: `deny` は `Read(/oz/src/**)` と `Edit(/oz/**)` の2つ。JSON の例を載せ、置き方は2章「配置の手順」（「4つの規則」は「2つの規則」に読み替える）。
        *   9-7: 貼る場所と差し替え方は 3-1 と同じ。囲みは REQ 要件6 の「````markdown」で始まる囲みの中をそのまま写す（打ち直さず、コマンドで取り出して入れる）。確かめ: `diff <(awk '/^````markdown$/{f=1;next} f&&/^````$/{exit} f' <REQ>) <(awk '/^## 9\. /{s=1} s&&/^````markdown$/{f=1;next} f&&/^````$/{exit} f' oz/SETUP.md) && echo SAME`
        *   3-2（ゲームに貼る文面）は変えない。6-5 に 0.4.2 の見出しは作らない。

*   [x] タスク7: `oz/ENGINE_API.md` の `blob:` の約束と写し方の案内、`oz/README.md`
    *   **監査** : あり（公開API `Assets.load` の約束を足す）
    *   **対象ファイル** :
        *   `./oz/ENGINE_API.md`（20章「`sounds` の値」と、21章の案内の一言だけ）・`./oz/README.md` : 更新
        *   `./oz/FINGERPRINTS.txt` : 作り直し
    *   **作業内容** :
        *   20章「`sounds` の値」: 表の「そのほかの文字列」の行に、手元の音声ファイルの `blob:` の URL も書けることを足し、節の末尾に小見出し「手元の音声ファイルを渡す（`blob:` の URL）」を作って、REQ 要件6 の 20章の約束5つ（「**20章「`sounds` の値」:**」の下）と例を書く。例は、`js/` で禁じている `addEventListener` を使わず、`File` を受け取る関数にする。

            ```js
            // file は、手元から選んだ mp3・wav などの File（Blob でもよい）
            async function loadPicked(file) {
              const url = URL.createObjectURL(file);
              await Assets.load({ sounds: { picked: url } });
              URL.revokeObjectURL(url); // ロードが終わった後なら解放してよい
            }
            ```
        *   21章「`Engine.start` を呼ばないページ」: タスク2 で書いた音だけのプロジェクトの使い方の後に、「写し方は `oz/SETUP.md` 9章」の一言を足す。ほかは変えない（1章と21章の書き分けはタスク2 で済んでいる）。
        *   `oz/README.md` 1章に1項: ゲームでないプロジェクトが音（`Assets` と `Sound`）だけを使うときは、`oz/SETUP.md` の9章を読む。

*   [x] タスク8: 新規プロジェクトの手順書
    *   **監査** : なし（一覧と図に名前を足すだけ）
    *   **対象ファイル** :
        *   `./_doc/newgame/NEW_GAME_GUIDE.md` : 更新（3-3・3-4 だけ。ほかの章は変えない）
    *   **作業内容** :
        *   3-3「コピーしない」の `tools/updateGame.mjs` の次に、`tools/updateSound.mjs`（ゲームでないプロジェクトに音だけを写すスクリプト）と `tools/ozCopy.mjs`（2つのスクリプトの共通の処理）を足す。どちらもゲームには写さない。
        *   3-4 の図の `oz/` に、`index.js` の次の行として `sound.js` を足す。
        *   3-4 の「（`checkRepo.mjs` と `updateGame.mjs` は無い）」に `updateSound.mjs`・`ozCopy.mjs` を足す。

*   [x] タスク9: 版を 0.4.2 に上げ、仕上がりを確かめる
    *   **監査** : なし（版と指紋だけ）
    *   **対象ファイル** :
        *   `./oz/VERSION`（`0.4.2` と改行だけ）・`./oz/FINGERPRINTS.txt`（作り直し） : 更新
    *   **作業内容** :
        *   `node --test`（`fail 0`）、`node tools/testSlow.mjs`、`node tools/check.mjs && node tools/checkRepo.mjs` を動かし、件数と結果を RES に書く。
        *   `git diff --stat 5478885 -- oz/src oz/index.js oz/three js assets index.html three.html sound.html` が空（変えない約束のファイルが変わっていない）ことを確かめる。

*   [x] タスク10（固定タスク）: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（更新予定の反映だけ。通しの監査で見る）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新（1章だけの見込み）
    *   **作業内容** :
        *   「開発資料の更新予定」（各タスクで追記した分を含む）を反映する。資料冒頭の記載方針に従い、今の形だけを書く（経緯は書かない）。本文は 5,000 字まで、1項目は 300 字までに収める（`node tools/check.mjs` が検査する）。
        *   `node tools/check.mjs && node tools/checkRepo.mjs` の合格を確かめる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 共通の処理を `tools/ozCopy.mjs` へ移す（動きは変えない）
*   **作業内容** :
    *   `tools/updateGame.mjs` の共通の処理を `tools/ozCopy.mjs`（新規）へ移し、ゲームの `KIND`・`identify`・`run` だけを残した。理由は、タスク3の音だけのスクリプトと同じ処理を使うため。
    *   **そのまま移した（コードは同じ）**: 「そのまま移すもの」の定数と関数の全部。`5478885` の本文と機械で比べて、30 個とも差分なし（`clean`・`lstatOrNull` は `export` を足しただけ）。
    *   **コードはそのままで、コメントだけ直した**: `TEMP_NAME` の説明（「ゲームのルート」→「写し先のルート」）、`inspectChanges` の `@param engineSide`（「ゲーム側」→「写し先の側」）。
    *   **移して変えた**:
        *   `LIST_NAME` → `ENGINE_LIST`（export）。`walk`・`compareOz`・`verify` は一覧の名前を引数で受け取る。
        *   `tempAdvice`・`investigate`・`printReport`・`replaceOz`・`execute`: `kind` を受け取り、「ゲーム」の文字を `kind.side` にした。`investigate` の元の一覧は `kind.expectedList` を通す。`tempAdvice` の oz も old も無いときの文は `kind.lostOzAdvice`。
        *   `copyTree`: `kind` と相対パスを受け取り、`kind.includes` が `false` のものは写さない。
        *   `replaceOz`: `kind.listName` が `ENGINE_LIST` と違うときだけ、コピーの後に期待する一覧を `new` へ書く（2章の分け方のとおり。ゲームでは通らない）。
        *   `run` → `runCopy(kind, argv, ctx)`。`CopyKind` の `@typedef` を足した。
        *   `checkFolder` を `resolveRoot`・`findEngine`・`leftoverHint`（`ozCopy.mjs`）と `identify`（`updateGame.mjs`。`notGame` の文）に分けた。
    *   **残した**（`updateGame.mjs`）: `USAGE`、直接実行の行、責務定義。先頭のコメントから【入れ替えの順】【使ってよい git のコマンド】【出してよいもの】【終了コード】を `ozCopy.mjs` へ移し、移した先を書いた。
    *   `test/updateGame.test.js`: 「直接実行」のテストで `tools/ozCopy.mjs` も見本へ写す1行を足した。
*   **確かめた結果** :
    *   構文チェック3ファイルは合格。`node --test` は `fail 0`（996 件中 44 件省略）。`node tools/testSlow.mjs` は合格（56 件）。検査コマンドは合格。
    *   「ゲームを壊さないための比べ方」は `SAMEDUMP`（どちらも 934 行）。このとき件数の行は、`grep` の `.` が行頭の記号に合わず出なかった（件数と失敗の有無は上の `testSlow` で確かめた）。
    *   `tools/updateGame.mjs` の export は `TEMP_NAME`・`removeTree`・`run` の3つのまま。`ozCopy.mjs` の export は2章の9個。

### タスク2: 音だけの入口 `oz/sound.js` と、その使い方の資料、検査の表、憲法3章
*   **作業内容** :
    *   `oz/sound.js`（新規）: 責務定義と `Assets`・`Sound` の再export だけ。音だけのプロジェクトが、画面・入力・UI・3D を読み込まずに使うため。
    *   `tools/checkRepo.mjs`: `DEPENDENCIES` に `oz/sound.js` の行を足し、`REEXPORT_ONLY` に `oz/sound.js` を足した。
    *   `oz/tools/checkGame.mjs`（先頭のコメントだけ）・`oz/CHECK.md` 3章: ゲームから `oz/sound.js` を import すると違反になることを足した。
    *   `oz/ENGINE_API.md`: 1章に、音だけのプロジェクトは20・21・28章だけを読めばよいことを足した。21章「`Engine.start` を呼ばないページ」は、`oz` からの import と「取り込むには…」の2文を「`oz/` を丸ごと持つプロジェクト」の側に入れ、「音だけのプロジェクト」（`./oz/sound.js` から import、import map は要らない）と書き分けた。今の例は丸ごと持つプロジェクトのものと明記した。写し方・`oz/SETUP.md` 9章・`tools/updateSound.mjs` には触れていない。
    *   `test/checkRepo.test.js`・`test/checkGame.test.js`: テストを1件ずつ足した。`checkRepo.test.js` は責務定義の2行目に `oz/sound.js` を足した。
    *   `PROJECT_CONSTITUTION.md` 3章「入口の一本化」: REQ 要件7 の引用に差し替えた（`diff` で `SAME`）。
    *   `oz/FINGERPRINTS.txt`: 作り直した。
*   **確かめた結果** :
    *   構文チェック5ファイルは合格。`node --test` は `fail 0`（998 件中 44 件省略）。検査コマンドは合格。`node tools/testSlow.mjs` は対象のファイルを変えていないので実行していない。
    *   `oz/sound.js` を Node で import すると、export は `Assets`・`Sound` の2つ（`Sound.js` が読み込み時に `window` を使うので、`window.addEventListener` だけの代わりを置いて確かめた。ブラウザでの確認はしていない）。

### タスク3: 音だけを写すスクリプト `tools/updateSound.mjs`
*   **作業内容** :
    *   `tools/updateSound.mjs`（新規）に、`SOUND_FILES`（11 個）、見分け（`identify`）、`expectedList`、`KIND`、`run`、直接実行を書いた。理由は、REQ の要件2・3 のとおりに、音の部分だけを写す・照合する入口にするため。
    *   `tools/ozCopy.mjs` に、`first`（初めて写す）の経路を足した。写し先の git を呼ばない、状態 `NOT_CHECKED`、`oz`→`old` を飛ばす、失敗したときに `oz` を残さない。ゲームの `identify` は `first` を返さないので、ゲームは今の経路のまま。`first` のときの決まりは先頭のコメントに書いた。
    *   タスク1の監査で指摘された `investigate` の `@returns` を直した（置き換えで使うのは、元の一覧から `kind.expectedList` で作った写し先の一覧の全文）。
    *   `test/updateSound.files.test.js`（新規）に、①〜③の3件のテストを書いた。
    *   結果: 構文チェックは合格。`node --test` は `fail 0`（1001 件中 44 件は遅いテストとして省略）。検査コマンドは合格。`node tools/testSlow.mjs` は合格（56 件）。
    *   確かめ1: `SAMEDUMP`（どちらも 934 行）。ログに出る `node --test ... | grep` の終了コード 1 は、要約の行を拾う `grep` が何も拾わなかったためで、テストの合否は `testSlow` で確かめた。
    *   確かめ2: 1回目は `照合: まだ写していない` と終了コード 1、2回目（`--update`）は `結果: 初めて写した。版 0.4.1。照合: OK` と終了コード 0、3回目は `照合: OK（プロジェクトの oz/ は一覧と合っている）` と終了コード 0、最後に `片付け済み`。3回目は、見本のプロジェクトが git でないので、プロジェクトの git の2項目が「確かめられなかった」になる（確かめるだけの終了コードは照合で決まる）。

### タスク4: `tools/updateSound.mjs` の自動テストと、憲法1章
*   **作業内容** :
    *   `test/updateSound.test.js`（新規。45 件。うち速いテスト 13 件）: `test/updateGame.test.js` の作りにならい、作業内容に挙げた止まる条件・初めて写す・写し直し・途中の失敗・直接実行を確かめる。理由は、タスク3で一度も動かしていない経路を確かめるため。挙げた場面のほかに、`new`→`oz` の失敗でできていた `oz` を触らないこと、初めて写した後に一時フォルダを消せないときの文も入れた。
    *   `tools/testSlow.mjs`: `TEST_FILES` に `test/updateSound.test.js` を足した。
    *   `PROJECT_CONSTITUTION.md` 1章「遅いテストのコマンド」: 2か所を直した（`diff` で `SAME`）。
    *   `tools/ozCopy.mjs`: タスク3の監査の指摘で、`item` のドキュメントコメントの2行だけを直した（`@param {string} state` に `NOT_CHECKED` を足した。`advice` を「問題なし・初めて写すので調べない、では出さない」にした）。コードは変えていない。
    *   テストで `updateSound.mjs`・`ozCopy.mjs` の動きの誤りは見つからなかった。
*   **確かめた結果** :
    *   構文チェック3ファイルは合格。`node --test` は `fail 0`（1046 件中 76 件は遅いテストとして省略）。`node tools/testSlow.mjs` は合格（101 件、fail 0）。検査コマンドは合格。
    *   「ゲームを壊さないための比べ方」は `SAMEDUMP`（どちらも 934 行、56 件とも合格）。

### タスク5: `tools/updateGame.mjs` が、音だけのプロジェクトで止まる
*   **作業内容** :
    *   `tools/updateGame.mjs`: `identify` の `resolveRoot` の直後（`findEngine` より前）で `oz/SOUND_FINGERPRINTS.txt` を `lstat` し、あれば `tools/updateSound.mjs` を案内して止める。理由は、音だけのプロジェクトの `oz/` を丸ごと置き換えてしまわないため。先頭のコメントの止まる条件にも書いた。
    *   `test/updateGame.test.js`: 末尾に `fastTest` を3件足した（一覧を足したゲーム、音だけの `oz/`、`tools/checkRepo.mjs` もあるフォルダ）。どれも確かめるだけ・`--update` で終了コード 1、理由に `tools/updateSound.mjs`、項目の行が出ない、何も変わらないことを確かめる。
*   **確かめた結果** :
    *   構文チェック2ファイルは合格。`node --test` は `fail 0`（1049 件中 76 件は遅いテストとして省略）。`node tools/testSlow.mjs` は合格（104 件、fail 0）。検査コマンドは合格。
    *   「ゲームを壊さないための比べ方」は、`<` の行が無く、足したテストの分の 24 行だけが `>` で出た（前 934 行・後 958 行。56 件と 59 件がすべて合格）。

### タスク6: `oz/SETUP.md` の9章「音だけを使うプロジェクト」
*   **作業内容** :
    *   `oz/SETUP.md`: 1章の前書きと表、4-1 のフォルダ構造（`sound.js`）を直し、末尾に 9章（9-1〜9-8）を足した。音だけのプロジェクトが、この章と案内先だけで導入から更新までできるようにするため。9-7 の囲みは REQ から `awk` で取り出して入れた。3-2 と 6-5 は変えていない。
    *   作業内容に無い追記: 9-1 に写し先と「`oz/` の中に自分のファイルを置かない」、9-2 に導入の頼み方と要るもの（Node.js・git・ネットワーク）、9-5 に写した直後の「未コミットの変更」が当てはまるのは正しいことと `照合: NG` のときの直し方を書いた。
    *   `oz/FINGERPRINTS.txt`: 作り直した。
    *   5章「タスク5の注意」に、一時フォルダが知らされない場合の条件を足した（タスク5の監査の指摘。コードは変えていない）。
*   **確かめた結果** :
    *   9-7 の囲みと REQ の囲みの `diff` は `SAME`。`node --test` は `fail 0`、検査コマンドは合格。スクリプトは変えていないので `node tools/testSlow.mjs` は実行していない。

### タスク7: `oz/ENGINE_API.md` の `blob:` の約束と写し方の案内、`oz/README.md`
*   **作業内容** :
    *   `oz/ENGINE_API.md`: 20章の表の行に `blob:` の URL を足し、小見出し「手元の音声ファイルを渡す（`blob:` の URL）」（約束5つと例）を作った。21章に「写し方は `oz/SETUP.md` 9章」を足した。小見出しは、「`sounds` の値」の節の中に収まるように `####` にした。
    *   `oz/README.md`: 1章に、音だけを使うプロジェクトは `oz/SETUP.md` の9章を読む、の1項を足した。
    *   タスク6の監査の直し1: `oz/SETUP.md` 9-5 の「未コミットの変更」が「当てはまる」になる文に、git のリポジトリ（作業ツリーのルート）のときという条件と、そうでないときは「確かめられなかった」になることを足した。`oz/SETUP.md` のほかの所は変えていない。
    *   タスク6の監査の直し2: 5章「タスク6の注意」の、9章が指している節の一覧に、漏れていた節を足した。
    *   `oz/FINGERPRINTS.txt`: `oz/` を直し終えた後に作り直した。
*   **確かめた結果** :
    *   `node --test` は `fail 0`（1049 件中 76 件は遅いテストとして省略）、検査コマンドは合格。スクリプトは変えていないので `node tools/testSlow.mjs` は実行していない。

### タスク8: 新規プロジェクトの手順書
*   **作業内容** :
    *   `_doc/newgame/NEW_GAME_GUIDE.md`: 3-3「コピーしない」に `tools/updateSound.mjs` と `tools/ozCopy.mjs` を足し、3-4 の図の `oz/` に `sound.js` を足し、3-4 の「無い」ファイルにも2つを足した。新規のゲームに写すものと写さないものを、今のリポジトリの形に合わせるため。ほかの章は変えていない。
    *   タスク7の監査の指摘: 5章「タスク6の注意」の一覧に、`oz/README.md` の「連絡票の書き方」（9-7）を足した。`oz/` のファイルは変えていない。
*   **確かめた結果** :
    *   手順書の文だけの変更で、コードと `oz/` は変えていないので、テストと検査は実行していない。

### タスク9: 版を 0.4.2 に上げ、仕上がりを確かめる
*   **作業内容** :
    *   `oz/VERSION` を `0.4.2`（と改行）にし、`oz/FINGERPRINTS.txt` を `test/FINGERPRINTS.test.js` の `HINT` のコマンドで作り直した（変わったのは `VERSION` の1行）。
    *   理由: 音だけの入口と資料を足した `oz/` に、新しい版を付けるため（2章「要件7・8・9」）。
*   **確かめた結果** :
    *   `node --test`: 1049 件中、合格 973、省略 76（遅いテスト）、`fail 0`。
    *   `node tools/testSlow.mjs`: 合格（動かした 104 件、`fail 0`、終了コード 0）。
    *   `node tools/check.mjs && node tools/checkRepo.mjs`: 合格（`check: OK（41 ファイル）`、`checkRepo: OK（178 ファイル）`）。
    *   `git diff --stat 5478885 -- oz/src oz/index.js oz/three js assets index.html three.html sound.html`: 出力なし（変えない約束のファイルは変わっていない）。
    *   `.js`・`.mjs` は変えていないので、構文チェックと JSDoc の確認の対象は無い。

### タスク10（固定タスク）: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` の1章に「開発資料の更新予定」を反映した。フォルダの図に `sound.js` を足し、依存の向きに `oz/sound.js` → `oz/src/Assets.js`・`oz/src/Sound.js` の1行を足し、「`oz/three/` を import しない」と「`oz/tools/` を参照しない」の列挙に `oz/sound.js` を足した。理由は、音だけの入口を足した今の形に、入口の地図を合わせるため。2章・3章は変えていない。
*   **確かめた結果** :
    *   `node tools/check.mjs && node tools/checkRepo.mjs`: 合格（`check: OK（41 ファイル）`、`checkRepo: OK（178 ファイル）`）。本文は 4,619 字（改行を除く）で、5,000 字以内。
    *   `.md` だけの変更なので、`node --test` は実行していない。

## 5. 懸念事項・要確認ポイント
* **初めて写すときの写し先の広さ:** REQ の表では「`oz` が無い」フォルダなら進むので、実行する場所を間違えると、ゲームや OZ Engine のリポジトリの下のフォルダ（例 `js/`、ゲームの `oz/` の中）にも写せてしまう。REQ のとおりに作り、条件は足さない。代わりに、`プロジェクト:` の行のフォルダを発注者に伝えることを `oz/SETUP.md` 9-2 に書く。止める条件を足すなら、REQ の変更が要る。
* **2つの一覧が混ざった `oz/`:** `SOUND_FINGERPRINTS.txt` と、`FINGERPRINTS.txt` か `index.js` の両方があると、REQ の決まりでは2つのスクリプトが互いを案内する。`updateSound.mjs` の理由に、混ざっていることと戻し方を足して、行き止まりにならないようにした。
* **git の無いプロジェクトの更新:** 初めて写すときは git が無くてもよいが、写し直すときはゲームと同じ決まりなので、git の作業ツリーのルートと追跡先が無いと止まる。`oz/SETUP.md` 9-4 に書く。
* **途中のコミットの版:** 版はタスク9 で上げるので、タスク2〜8 のコミットの `oz/` は、中身が変わっても 0.4.1 のままである。全タスクが終わるまで、ゲームや音だけのプロジェクトを更新しない。
* **【関係する範囲】の外で読んだもの:** `oz/tools/checkSource.mjs` の `checkReexportOnly`（再exportの検査が `oz/sound.js` の形を通すかを確かめるため）と、`tools/check.mjs` の表の一部（開発資料の大きさの上限と、`js/` の import の許す先を確かめるため）。どちらも変えない。
* **着手前の結果（計画のときに実行）:** `node --test` は `fail 0`（996 件中 44 件は遅いテストとして省略）、`node tools/testSlow.mjs` は合格（56 件）、検査コマンドは合格。
* **タスク1の注意（今後の修正）:** `ozCopy.mjs` の中の変数名（`gameRoot`・`gameTree`・`gameOz`・`gameVersion` など）は、差分を小さくするために変えていない。中身は写し先のもの。`kind.listName` が `ENGINE_LIST` と違うときの経路（期待する一覧を書く）は、ゲームでは通らず、まだ一度も動かしていない（タスク3の確かめ2と、タスク4のテストで動く）。
* **タスク2の目視確認:** `oz/sound.js` はブラウザで読み込んで鳴らすことを確かめていない。`oz/ENGINE_API.md` 21章の書き分けは、文章を読んで確かめることを推奨する。`oz/sound.js` から届くファイルを増やすときは、タスク3の `SOUND_FILES` にも足す。
* **タスク3の判断（作業内容に書かれていない所）:** 初めて写して成功した後に一時フォルダを消せないときの文は、前の `oz/` が無いので「前の oz/ を含む」を外し、`一時フォルダが残った: …置き換えは成功していて、このフォルダは消してよい。` にした。初めて写すときの `new`→`oz` の失敗の文は `…。oz/ は作っていない。`。順5（ゲーム）の理由には、順4・7 と違い、`leftoverHint` を付けていない（2章の指定のとおり）。
* **タスク3の未確認（タスク4のテストで確かめる）:** 見分けの止まる条件、`first` の失敗の経路（コピー・名前の変更・置いた後の照合）、写し直し（`first: false` の置き換え）は、まだ一度も動かしていない。
* **タスク4の目視確認と注意:** 作業ツリーのルートでないときの文は `プロジェクトのフォルダがgit の作業ツリーのルートでない…` と、「が」と「git」の間が空かない。ゲームの文と同じ組み立て（`ozCopy.mjs` の `execute`）で、「出る文字は今と同じ」の決まりがあるので直していない（テストもこの形を期待する）。
* **タスク4で確かめていないこと:** 初めて写すときに写し先で git を1回も呼ばないことは、呼び出しを直接は数えていない（項目が「初めて写すので調べない」になること、git でないフォルダや未コミットの変更があるリポジトリでも写せることで確かめた）。テストの見本の作り方は `updateGame.test.js` と同じものをファイル内に持つので、片方の作りを直すときはもう片方も見る。
* **タスク5の注意:** 音だけのプロジェクトで止まるときの理由は、2章の指定どおりの文だけで、`leftoverHint`（一時フォルダの戻し方）は付けていない。一時フォルダが残っていれば、案内先の `tools/updateSound.mjs` が `前回の一時フォルダ` の項目で知らせる。ただし、これは2つの一覧が混ざった `oz/`（`SOUND_FINGERPRINTS.txt` と、`FINGERPRINTS.txt` か `index.js` の両方がある）では成り立たない（どちらのスクリプトも項目を調べる前に止まり、一時フォルダを知らせない）。写し先の一覧の名前 `SOUND_FINGERPRINTS.txt` は、`updateGame.mjs` と `updateSound.mjs` の両方に書いてあるので、名前を変えるときは両方を直す。
* **タスク6の目視確認:** `oz/SETUP.md` 9章の導入・更新の手順は、実際のプロジェクトで通して試していない。9-2 の導入の頼み方の文と、9-4 の順の分け方を読んで確かめることを推奨する。
* **タスク6の注意（今後の修正）:** 9章は、6-1 の「許可の決まり」「スクリプトが止まったとき」、順3の①、順4、2章「配置の手順」、3-1、6-5（9-4）、5章と 6-2（9-5）、3-2（9-7）、`oz/README.md` の「連絡票の書き方」（9-7）、`oz/ENGINE_API.md` の 20章・21章・28章（9-3・9-4・9-7）を指している。これらの見出しや、章・節・順の番号を変えるときは、9章も直す。
* **タスク7の目視確認と注意:** `oz/ENGINE_API.md` 20章の `blob:` の約束は、REQ に書かれた確認結果（PC の Chrome）を写したもので、このタスクではブラウザで動かしていない（発注者のテストプレイで確かめる）。`Assets.load` の読み込み方を変えるときは、この約束が保たれるかを確かめる。
* **タスク9の注意:** `oz/SETUP.md` 6-5 の版ごとの注意に 0.4.2 の見出しは無い（前の版が 0.4.1 なら、行うことは無いという扱いになる。このタスクでは変えていない）。
* **タスク10の目視確認:** 開発資料1章のフォルダの図の `oz/` の「ゲームへ丸ごとコピーされる単位」は、更新予定に無いので変えていない（ゲームについては今も正しい。音だけのプロジェクトには一部だけを写す）。
* **テストプレイの結果（2026-12-23、発注者が OK）:** リポジトリの外の空のフォルダに `tools/updateSound.mjs` の `--update` で版 0.4.2 を写し（照合 OK）、REQ【テストプレイで確かめること】の1〜3を発注者が確かめた。上の「タスク2の目視確認」のブラウザでの読み込みと再生、「タスク7の目視確認と注意」の `blob:` の動作は、これで確かめた。静的サーバを止め、確かめ用のフォルダを消した。
