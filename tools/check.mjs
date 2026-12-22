/**
 * 責務: 土台（ゲームに写す js/ と index.html）の決まりの表 RULES を持ち、oz/tools/ の検査（checkGame.mjs）に渡す入口。
 * 検査の処理とエンジンの標準の決まりは oz/tools/ に任せ、ここには土台に固有の決まり（ファイル名・フォルダ名・語）だけを書く。
 */
/*
 * 使い方: リポジトリ（ゲーム）のルートで `node tools/check.mjs`（引数なし）。合格なら `check: OK（N ファイル）` の1行を出して終了コード 0、
 * 違反があれば `パス:行 決まりの名前: 中身` を1件1行で出して終了コード 1。
 * このファイルは新しいゲームに写す（ozengine-web だけの検査は tools/checkRepo.mjs。写さない）。
 *
 * 【書き足す手順】決まりを変えるときは、下の表 RULES のこの項目を直す。
 *  - 標準の決まり（oz/tools/checkGame.mjs。localStorage・AudioContext・基礎処理・時間の取得・window への追加の語、エンジンの入口以外の import、HTML の tools/ への参照）と同じ語の行を表に書かない（二重に出る）。標準の決まりは表で外せない。
 *  - import の向き・フォルダを変えたら DEPENDENCIES（検査の対象のフォルダを足すなら SOURCE_ROOTS と GAME_SCOPE）。
 *  - 保存・音量・URL の読み取り・名前の値の持ち主を足す・移したら FORBIDDEN_TOKENS の「責務の持ち主」の行（名前の値の置き場なら NAMES）。
 *    サンプルコードの目印の範囲と文字は SAMPLE_MARKERS、責務定義の印・行数・範囲は HEAD。
 *  - 文字列の値（キーの値など）の持ち主を足す・移したら FORBIDDEN_LITERALS の行（名前の値なら NAMES。同じ値を両方で見張らない）。
 *  - index.html の import map を変えたら IMPORT_MAP（ほかのルートの HTML の入口の import map も同じ行にそろえる）。
 *  - 開発資料の大きさの目安・本文の始まりの見出しの形を変えたら DOC_FILES。
 *  - 開発資料の分冊の名前（PROJECT_ARCHITECTURE_<領域>.md）を変えたら DOC_FILES の pattern。
 *  - ドキュメントコメントの範囲（定数まで求める場所）を変えたら DOC_COMMENTS。
 *  - ルートの HTML の入口（index.html のような起動ページ）を足したら HTML_FILES。
 *  - ルートの HTML の入口が参照してよい先を決めるなら HTML_ALLOWED_REFS（参照先のフォルダを足したら一覧も直す）。
 *  - 検査するフォルダ（SOURCE_ROOTS）を足したら、HEAD（責務定義を見るか）・DOC_COMMENTS（定数にもドキュメントコメントを求めるか）・SAMPLE_MARKERS（サンプルの目印を見るか）の範囲にそのフォルダを入れるかを見直す。
 *  - .js・.mjs 以外の拡張子のソースを置くことにしたら SOURCE_EXTENSIONS。
 *  - 語の式を書くときは、語の前後に区切り (?<![\w$]) と (?![\w$]) を付ける（\b は $ を語の文字として扱わない）。
 *    前に `.` を許さないのは、`Storage`・`location` のように、`.` の後ろの同名のプロパティを使っていても違反にしない語だけ。
 *  - 決まりを足した・変えたときは、test/ に違反あり・なしのテストを足す（ozengine-web のリポジトリの場合。ゲームの検査には自動テストの置き場の検査が無い）。
 *
 * 【検査しないもの（判定できない・迷うものは拾わない側に倒している）】
 *  - 標準の決まりに関わるもの（AudioContext の resume()、new Date(0)、window の別名など）は oz/tools/checkGame.mjs の「検査しないもの」に書いてある。
 *  - 目印の部分を消しても起動できること（目印は SAMPLE_MARKERS で対の形だけを見る）。
 *  - URL の読み取り: `location?.search` のような ?. の書き方、window 以外の別名を経由した location。
 *  - Sound の音量: Sound の別名・分割代入を経由した代入、Object.assign(Sound, …)。
 *  - 名前の値の直書き: 組み立てた文字列、タグ付きテンプレート（集めず、違反にもしない）、名前の値の置き場（js/names.js）の三項演算子の値（名前の値として集めない）。別の意味でたまたま同じ文字列を書いた場合は違反になる。
 *  - 各検査の細かい対象外は、oz/tools/check*.mjs の各関数の JSDoc「対象にしないもの」に書いた。開発資料の検査は ``` の囲み・`>` の引用・横線で項目を区切る。
 *  - ドキュメントコメント: 4字下げ以上のメソッド、引数が複数行・引数の括弧の中に括弧を含むメソッド、文字列の定数（各検査のドキュメントコメントに詳細）。
 */
import { defineRules, checkGameFiles, runGameCheckIfDirect } from '../oz/tools/checkGame.mjs';
import { assignTo } from '../oz/tools/checkTokens.mjs';

/**
 * 土台の決まりの表（凍結）。プロジェクト固有の決まりはすべてここに書き、検査の処理にはファイル名・フォルダ名・語を書かない。
 * 項目は oz/tools/checkRunner.mjs の表の型に、標準の決まりを当てる範囲 GAME_SCOPE を足したもの。
 * 範囲の指定（scope・allowedIn・from・allow など）は、ルートからのパスの glob（`**` は `/` を含む任意の並び、`*` は `/` を含まない任意の並び）。
 * FORBIDDEN_TOKENS の patterns は、コメント・リテラルを空白にしたコードに `g` 付きで当てる。
 * @type {Readonly<Object>}
 */
export const RULES = defineRules({
  /** 検査するソースのフォルダ（その下を再帰的にたどる。oz/ は集めない）。 */
  SOURCE_ROOTS: ['js'],
  /** ソースとして検査するファイルの拡張子。 */
  SOURCE_EXTENSIONS: ['.js', '.mjs'],
  /** 標準の決まり（oz/tools/checkGame.mjs）を当てるゲーム側の範囲。 */
  GAME_SCOPE: ['js/**'],
  /** ルートの HTML のうち検査するもの。 */
  HTML_FILES: ['index.html', 'three.html', 'sound.html'],
  /** 責務定義の印と行数の上限と、見る範囲（ソースとルートの HTML）。 */
  HEAD: { scope: ['js/**', '*.html'], marker: '責務:', maxLines: 3 },
  /** ルートの開発資料（本体と分冊）のファイル名の形と、大きさの目安・本文の始まりの見出しの形。 */
  DOC_FILES: { pattern: /^PROJECT_ARCHITECTURE(_[^/]+)?\.md$/, maxChars: 5000, maxItemChars: 300, bodyStart: /^#{1,6}\s*1\.\s/ },
  /** index.html の import map と同じ置き換え。 */
  IMPORT_MAP: { 'oz': 'oz/index.js', 'oz/three': 'oz/three/index.js', 'three': 'oz/three/vendor/three.module.js', 'assets/': 'assets/' },
  /** import の向き。上から順に、import する側のパスに最初に合った行を使う（どの行にも合わないファイルは、許す先の制限なし）。 */
  DEPENDENCIES: [
    { from: 'js/**', allow: ['oz/index.js', 'oz/three/index.js', 'js/**', 'assets/**'] },
  ],
  /** 決まった場所の外で使ってはいけない語（コードの中だけ）。1行が1つの決まり（標準の決まりは別に足される）。 */
  FORBIDDEN_TOKENS: [
    {
      rule: '責務の持ち主',
      scope: ['js/**'],
      allowedIn: ['js/main.js'],
      patterns: [
        /(?<![\w$])URLSearchParams(?![\w$])/g,
        /(?<![\w$.])location\s*\.\s*(?:search|href|hash|pathname|hostname|host|origin|port|protocol)(?![\w$])/g,
        /(?<![\w$])(?:window|document|globalThis|self)\s*\.\s*location(?![\w$])/g,
        /(?<![\w$])document\s*\.\s*(?:documentURI|URL)(?![\w$])/g,
      ],
      message: 'URL の読み取り（開発モードの判定）は js/main.js だけが持ちます',
    },
    {
      rule: '責務の持ち主',
      scope: ['js/**'],
      allowedIn: ['js/scenes/soundSettings.js'],
      patterns: [/(?<![\w$.])Storage(?![\w$])/g],
      message: 'Storage の呼び出しは js/scenes/soundSettings.js だけが持ちます',
    },
    {
      rule: '責務の持ち主',
      scope: ['js/**'],
      allowedIn: ['js/scenes/soundSettings.js', 'js/scenes/soundTestWindow.js'],
      patterns: [assignTo(/(?<![\w$])Sound\s*\.\s*(?:masterVolume|bgmVolume|seVolume)/)],
      message: 'Sound の音量・ミュートへの代入は js/scenes/soundSettings.js と js/scenes/soundTestWindow.js（試聴ページの音量）だけが持ちます',
    },
  ],
  /** 名前の値（置き場のファイルと、直書きを見張る範囲、違反の決まりの名前）。 */
  NAMES: { file: 'js/names.js', scope: ['js/**'], rule: '責務の持ち主', allowLiterals: [] },
  /** ドキュメントコメントを求める範囲と、そのうち 0字下げの const・let にも求める範囲。 */
  DOC_COMMENTS: { scope: ['js/**'], consts: ['js/**'] },
  /** サンプルコードの目印を検査する範囲と、目印の文字。 */
  SAMPLE_MARKERS: { scope: ['js/**'], whole: '/* ozengine sample */', begin: '/* ozengine sample: begin */', end: '/* ozengine sample: end */' },
});

/**
 * 土台の決まりの表 RULES に標準の決まりを足して、ファイルの集まりに当てる（自動テスト用）。
 * @param {import('../oz/tools/checkScan.mjs').SourceFile[]} files 検査するファイル（`path` はルートからの相対パス）
 * @returns {import('../oz/tools/checkScan.mjs').Violation[]} 違反の一覧（パス・行の順）
 */
export function checkFiles(files) {
  return checkGameFiles(files, RULES);
}

runGameCheckIfDirect(import.meta.url, RULES);
