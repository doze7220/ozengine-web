/**
 * 責務: ozengine-web だけの決まり（エンジン本体 oz/・自動テスト test/・tools/ の決まり）の表 REPO_RULES を持ち、oz/tools/ の検査（checkRunner.mjs）に渡す入口。
 * 検査の処理は oz/tools/ に任せ、ここにはこのリポジトリに固有の決まり（ファイル名・フォルダ名・語）だけを書く。ゲームには写さない。
 */
/*
 * 使い方: ozengine-web のルートで `node tools/checkRepo.mjs`（引数なし）。合格なら `checkRepo: OK（N ファイル）` の1行を出して終了コード 0、
 * 違反があれば `パス:行 決まりの名前: 中身` を1件1行で出して終了コード 1。土台の検査（js/・HTML）は tools/check.mjs。
 * 憲法1章の検査コマンドは `node tools/check.mjs && node tools/checkRepo.mjs`。
 *
 * 【書き足す手順】決まりを変えるときは、下の表 REPO_RULES のこの項目を直す。
 *  - 開発資料1章の依存の向き・フォルダを変えたら DEPENDENCIES・HTML_FORBIDDEN_REFS（検査の対象のフォルダを足すなら SOURCE_ROOTS）。
 *  - 開発資料2章の責務の持ち主を足す・移したら FORBIDDEN_TOKENS の「責務の持ち主」の行。土台の js/ の持ち主は tools/check.mjs（ここでは oz/ の持ち主だけ）。
 *  - 憲法3章を変えたら FORBIDDEN_TOKENS の該当の行・REEXPORT_ONLY とこのコメントの「検査しないもの」。責務定義の印・行数・範囲は HEAD。
 *  - ループと時間管理を担うモジュール・端末の日付を読むモジュールを変えたら「時間の取得」の行の allowedIn（端末の日付の行（PATTERNS.deviceDate）だけが日付を読むモジュールを許す）。
 *  - index.html の import map を変えたら IMPORT_MAP（tools/check.mjs の IMPORT_MAP も同じ行にそろえる）。
 *  - 自動テストの名前の規則を変えたら TEST_PLACEMENT。
 *  - 憲法3章のドキュメントコメントの範囲（定数まで求める場所）を変えたら DOC_COMMENTS。
 *  - ルートの HTML の入口を足したら HTML_FILES（tools/check.mjs の HTML_FILES もそろえる）。
 *  - URL の読み取り・Storage の呼び出し・Sound の音量への代入の語の式を変えたら、tools/check.mjs の同じ行の式もそろえる。
 *  - 検査するフォルダ（SOURCE_ROOTS）を足したら、HEAD（責務定義を見るか）・DOC_COMMENTS（定数にもドキュメントコメントを求めるか）の範囲にそのフォルダを入れるかを見直す。
 *  - .js・.mjs 以外の拡張子のソースを置くことにしたら SOURCE_EXTENSIONS。
 *  - 検査から外すフォルダ（同梱した外部のファイルなど）を足すときは SKIP_PATHS に `<フォルダ>/**` を足し、下の「検査しないもの」に書く。
 *  - 語の式（標準の決まりと同じもの）は oz/tools/checkGame.mjs の PATTERNS を使い回す。新しい語の式を書くときは、語の前後に区切り (?<![\w$]) と (?![\w$]) を付ける（\b は $ を語の文字として扱わない）。
 *    前に `.` を許さないのは、`Storage`・`window` のように、`.` の後ろの同名のプロパティを使っていても違反にしない語だけ。
 *  - 決まりを足した・変えたときは、test/ に違反あり・なしのテストを足す。
 *
 * 【検査しないもの（判定できない・迷うものは拾わない側に倒している）】
 *  - 憲法3章: フレームワーク・ビルドツールの導入の判断（npm の import は importの向き で解決できない指定として出るだけ）、
 *    ゲーム固有知識の混入、公開APIとドキュメントの同時更新（oz/ENGINE_API.md と分冊 oz/ENGINE_API_UI.md・oz/ENGINE_API_THREE.md）、利用側の実装で oz/src/・oz/three/src/ を読むこと、
 *    同梱した外部のファイル（oz/three/vendor/。SKIP_PATHS で集めない）の手編集・中身（同梱のファイルが自ら行う window への追加を含む。憲法3章で対象外）、
 *    生成物の手編集（assets/ はたどらない）、ロジックと描画の分離、Canvas 状態の保護（save と restore の対は関数・分岐をまたぐ）、
 *    先回り実装、外部ライブラリの承諾、責務定義を逸脱しないこと、決まりと手順をソースに書くこと、エンジンに入れないもの、
 *    package.json を作らないこと（ルートのファイルは集めない）。
 *  - 各ファイルの責務定義に書いた個別の import の制限（例: UiButton は UiSpec・UiMetrics・UiRect だけ）。開発資料の層の地図の範囲だけを表にしている。
 *  - test/ は責務の持ち主・時間の取得・windowへの追加の対象にしない（持ち主のテストが偽の localStorage などを変数名に使うため）。
 *  - 時間の取得: Sound が currentTime を予定時刻だけに使い公開しないか、Today.js が読んだ日付を Engine.today() で返すほかに使わないか。
 *  - テストのグローバル: Object.defineProperty(globalThis, '…') の名前の判定。
 *  - Sound の音量: Sound の別名・分割代入を経由した代入、Object.assign(Sound, …)。
 *  - 標準の決まりに関わるもの（AudioContext の resume()、new Date(0)、window の別名、コメント・リテラルの中の語、動的 import の扱い）は oz/tools/checkGame.mjs の「検査しないもの」に書いてある。
 *  - 各検査の細かい対象外は、oz/tools/check*.mjs の各関数の JSDoc「対象にしないもの」に書いた。
 *  - ドキュメントコメント: 4字下げ以上のメソッド、引数が複数行・引数の括弧の中に括弧を含むメソッド、test/ の定数、文字列の定数（各検査のドキュメントコメントに詳細）。
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkFiles as runnerCheckFiles, defineRules, isDirectRun, runCheck } from '../oz/tools/checkRunner.mjs';
import { PATTERNS } from '../oz/tools/checkGame.mjs';
import { assignTo } from '../oz/tools/checkTokens.mjs';

/**
 * ozengine-web だけの決まりの表（凍結）。このリポジトリに固有の決まりはすべてここに書き、検査の処理にはファイル名・フォルダ名・語を書かない。
 * 範囲の指定（scope・allowedIn・from・allow など）は、ルートからのパスの glob（`**` は `/` を含む任意の並び、`*` は `/` を含まない任意の並び）。
 * FORBIDDEN_TOKENS の patterns は、コメント・リテラルを空白にしたコードに `g` 付きで当てる。
 * @type {Readonly<Object>}
 */
export const REPO_RULES = defineRules({
  /** 検査するソースのフォルダ（js/ は自動テストの置き場の検査のためだけに集める）。 */
  SOURCE_ROOTS: ['oz', 'js', 'test', 'tools'],
  /** ソースとして検査するファイルの拡張子。 */
  SOURCE_EXTENSIONS: ['.js', '.mjs'],
  /** 検査しないファイル（その下を集めず、渡されても検査しない。同梱した外部のファイルなど）。 */
  SKIP_PATHS: ['oz/three/vendor/**'],
  /** ルートの HTML のうち検査するもの（責務定義は土台の検査が見る）。 */
  HTML_FILES: ['index.html', 'three.html', 'sound.html'],
  /** 責務定義の印と行数の上限と、見る範囲。 */
  HEAD: { scope: ['oz/**', 'test/**', 'tools/**'], marker: '責務:', maxLines: 3 },
  /** index.html の import map と同じ置き換え。 */
  IMPORT_MAP: { 'oz': 'oz/index.js', 'oz/three': 'oz/three/index.js', 'three': 'oz/three/vendor/three.module.js', 'assets/': 'assets/' },
  /** import の向き。上から順に、import する側のパスに最初に合った行を使う（どの行にも合わないファイルは、許す先の制限なし）。 */
  DEPENDENCIES: [
    { from: 'oz/tools/**', allow: ['oz/tools/**', 'node:*'] },
    { from: 'oz/index.js', allow: ['oz/src/**'] },
    { from: 'oz/sound.js', allow: ['oz/src/Assets.js', 'oz/src/Sound.js'] },
    { from: 'oz/three/index.js', allow: ['oz/three/src/**'] },
    { from: 'oz/three/src/**', allow: ['oz/three/src/**', 'oz/three/vendor/three.module.js', 'oz/src/Layer3DSlot.js'] },
    { from: 'oz/src/Engine.js', allow: ['oz/src/**'] },
    { from: 'oz/src/Assets.js', allow: ['oz/src/Sound.js', 'oz/src/Chip*.js'] },
    { from: 'oz/src/Ui*.js', allow: ['oz/src/Ui*.js'] },
    { from: 'oz/src/Chip*.js', allow: ['oz/src/Chip*.js'] },
    { from: 'oz/src/**', allow: [] },
    { from: 'test/**', allow: ['oz/src/**', 'oz/three/src/**', 'oz/tools/**', 'tools/**', 'node:*'] },
    { from: 'tools/**', allow: ['tools/**', 'oz/tools/**', 'node:*'] },
  ],
  /** ルートの HTML の入口（HTML_FILES）が参照してはいけない先。 */
  HTML_FORBIDDEN_REFS: ['test/**'],
  /** 決まった場所の外で使ってはいけない語（コードの中だけ）。1行が1つの決まり。 */
  FORBIDDEN_TOKENS: [
    {
      rule: '責務の持ち主',
      scope: ['oz/**'],
      allowedIn: ['oz/src/Storage.js'],
      patterns: [...PATTERNS.storage],
      message: 'localStorage の読み書きは oz/src/Storage.js だけが持ちます',
    },
    {
      rule: '責務の持ち主',
      scope: ['oz/**'],
      allowedIn: ['oz/src/Sound.js'],
      patterns: [...PATTERNS.audioContext],
      message: 'AudioContext の作成は oz/src/Sound.js だけが持ちます',
    },
    {
      rule: '責務の持ち主',
      scope: ['oz/**'],
      allowedIn: [],
      patterns: [
        /(?<![\w$])URLSearchParams(?![\w$])/g,
        /(?<![\w$.])location\s*\.\s*(?:search|href|hash|pathname|hostname|host|origin|port|protocol)(?![\w$])/g,
        /(?<![\w$])(?:window|document|globalThis|self)\s*\.\s*location(?![\w$])/g,
        /(?<![\w$])document\s*\.\s*(?:documentURI|URL)(?![\w$])/g,
      ],
      message: 'URL の読み取り（開発モードの判定）はエンジンでは持ちません',
    },
    {
      rule: '責務の持ち主',
      scope: ['oz/**'],
      allowedIn: ['oz/src/Storage.js', 'oz/index.js'],
      patterns: [/(?<![\w$.])Storage(?![\w$])/g],
      message: 'Storage の呼び出しは oz/src/Storage.js だけが持ちます',
    },
    {
      rule: '責務の持ち主',
      scope: ['oz/**'],
      allowedIn: ['oz/src/Sound.js'],
      patterns: [assignTo(/(?<![\w$])Sound\s*\.\s*(?:masterVolume|bgmVolume|seVolume)/)],
      message: 'Sound の音量・ミュートへの代入は oz/src/Sound.js だけが持ちます',
    },
    {
      rule: '時間の取得',
      scope: ['oz/**'],
      allowedIn: ['oz/src/GameLoop.js', 'oz/src/Time.js'],
      patterns: [...PATTERNS.time],
      message: '時間の取得は oz/src/GameLoop.js・oz/src/Time.js だけが持ちます（経過時間は引数で受け取ります）',
    },
    {
      rule: '時間の取得',
      scope: ['oz/**'],
      allowedIn: ['oz/src/GameLoop.js', 'oz/src/Time.js', 'oz/src/Today.js'],
      patterns: [...PATTERNS.deviceDate],
      message: '端末の日付の読み取り（new Date()）は oz/src/GameLoop.js・oz/src/Time.js・oz/src/Today.js だけが持ちます（経過時間は引数で受け取ります）',
    },
    {
      rule: '時間の取得',
      scope: ['oz/**'],
      allowedIn: ['oz/src/Sound.js'],
      patterns: [...PATTERNS.soundTime],
      message: 'currentTime は oz/src/Sound.js の音の予定時刻にだけ使えます',
    },
    {
      rule: '時間の取得',
      scope: ['oz/**'],
      allowedIn: ['oz/src/GameLoop.js', 'oz/src/Time.js'],
      patterns: [/(?<![\w$])requestAnimationFrame(?![\w$])/g],
      message: 'requestAnimationFrame のコールバックの時刻は oz/src/GameLoop.js・oz/src/Time.js だけが受け取ります',
    },
    {
      rule: 'windowへの追加',
      scope: ['oz/**'],
      allowedIn: [],
      patterns: [...PATTERNS.windowAdd],
      message: 'window にプロパティを追加できません',
    },
    {
      rule: 'エンジンのDOM操作',
      scope: ['oz/**'],
      allowedIn: [],
      patterns: [
        /(?<![\w$])(?:appendChild|insertBefore|replaceChild|insertAdjacentElement|insertAdjacentHTML|innerHTML|outerHTML)(?![\w$])/g,
        /(?<![\w$])document\s*\.\s*(?:body|writeln|write)(?![\w$])/g,
      ],
      message: 'エンジンはページに要素を追加できません（渡された canvas の操作だけ）',
    },
    {
      rule: 'テストのグローバル',
      scope: ['test/**'],
      allowedIn: [],
      patterns: [assignTo(/(?<![\w$])globalThis\s*\.\s*(?!window(?![\w$]))[\w$]+/)],
      message: 'window 以外のグローバルには代入できません',
    },
  ],
  /** ドキュメントコメントを求める範囲と、そのうち 0字下げの const・let にも求める範囲。 */
  DOC_COMMENTS: { scope: ['oz/**', 'test/**', 'tools/**'], consts: ['oz/**', 'tools/**'] },
  /** 再exportだけにするファイル。 */
  REEXPORT_ONLY: ['oz/index.js', 'oz/sound.js', 'oz/three/index.js'],
  /**
   * 自動テストの名前と置き場。
   *  - 名前は `test/<対象モジュール名>[.<観点>].test.js`（対象がモジュールでなければ、対象のファイルの名前。例 `test/FINGERPRINTS.test.js`）。
   *  - `test/` にはテスト以外の `.js`（共有の補助モジュールを含む）を置かず、補助関数は各テストファイルの中に書く。
   *  - `node --test` の既定のパターンに合う名前（`*.test.js`・`*-test.js`・`*_test.js`・`test-*.js`・`test.js`）を `test/` の外のファイルに付けない。
   *  - 確かめ方（この検査で見ないものを含む）: 対象のモジュールが export しているものだけを通して確かめ、テストのためにソースを変えない。`window` 以外のグローバルには代入しない。
   */
  TEST_PLACEMENT: {
    testGlob: 'test/**',
    testName: /^test\/[^/]+\.test\.js$/,
    runnerName: /(^|\/)([^/]+\.test\.[cm]?js|[^/]+[-_]test\.[^/]+|test-[^/]+|test\.[cm]?js)$/,
  },
});

/**
 * ozengine-web だけの決まりの表 REPO_RULES を、検査の処理（oz/tools/checkRunner.mjs）に渡して検査する（自動テスト用）。
 * @param {import('../oz/tools/checkScan.mjs').SourceFile[]} files 検査するファイル（`path` はルートからの相対パス）
 * @returns {import('../oz/tools/checkScan.mjs').Violation[]} 違反の一覧（パス・行の順）
 */
export function checkFiles(files) {
  return runnerCheckFiles(files, REPO_RULES);
}

if (isDirectRun(import.meta.url)) {
  runCheck(resolve(dirname(fileURLToPath(import.meta.url)), '..'), REPO_RULES, 'checkRepo');
}
