/**
 * 責務: 決まりの表を引数で受け取り、作業ツリーのファイルを集めて各検査（check*.mjs）に当て、結果を並べて出力する。
 * プロジェクト固有の名前（フォルダ名・ファイル名・語）は持たない。表そのものはゲーム・リポジトリ側が持つ。
 */
import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { matchGlob, scanJs } from './checkScan.mjs';
import { checkDocComments, checkHead, checkReexportOnly, checkSampleMarkers, checkTestPlacement } from './checkSource.mjs';
import { checkHtmlRefs, checkImports } from './checkDeps.mjs';
import { checkForbiddenTokens, checkNameLiterals, collectNameValues } from './checkTokens.mjs';
import { checkArchitectureDoc } from './checkDocs.mjs';

/**
 * 決まりの表の型。範囲の指定（scope・allowedIn・from・allow など）は、ルートからのパスの glob
 * （`**` は `/` を含む任意の並び、`*` は `/` を含まない任意の並び）。
 * FORBIDDEN_TOKENS の patterns は、コメント・リテラルを空白にしたコードに `g` 付きで当てる。
 * @typedef {Object} Rules
 * @property {string[]} SOURCE_ROOTS 検査するソースのフォルダ（その下を再帰的にたどる）。
 * @property {string[]} SOURCE_EXTENSIONS ソースとして検査するファイルの拡張子。
 * @property {string[]} SKIP_PATHS 検査しないファイル（その下を集めず、渡されても検査しない。同梱した外部のファイルなど）。
 * @property {string[]} HTML_FILES ルートの HTML のうち検査するもの。
 * @property {RegExp} DOC_FILE_PATTERN ルートの開発資料（本体と分冊）のファイル名の形。
 * @property {{marker: string, maxLines: number}} HEAD 責務定義の印と行数の上限。
 * @property {{maxChars: number, maxItemChars: number, bodyStart: RegExp}} DOC_LIMITS 開発資料の大きさの目安と本文の始まりの見出しの形。
 * @property {Object<string, string>} IMPORT_MAP HTML の import map と同じ置き換え。
 * @property {{from: string, allow: string[]}[]} DEPENDENCIES import の向き。上から順に、import する側のパスに最初に合った行を使う（どの行にも合わないファイルは見ない）。
 * @property {string[]} HTML_FORBIDDEN_REFS ルートの HTML の入口（HTML_FILES）が参照してはいけない先。
 * @property {{rule: string, scope: string[], allowedIn: string[], patterns: RegExp[], message: string}[]} FORBIDDEN_TOKENS 決まった場所の外で使ってはいけない語（コードの中だけ）。1行が1つの決まり。
 * @property {{file: string, scope: string[], rule: string}} NAMES 名前の値（置き場のファイルと、直書きを見張る範囲、違反の決まりの名前）。
 * @property {string[]} DOC_COMMENT_CONSTS 0字下げの const・let にもドキュメントコメントを求める範囲。
 * @property {string[]} SAMPLE_MARKERS サンプルコードの目印を検査する範囲。
 * @property {{whole: string, begin: string, end: string}} SAMPLE_MARKER_TEXTS サンプルコードの目印の文字。
 * @property {string[]} REEXPORT_ONLY 再exportだけにするファイル。
 * @property {{testGlob: string, testName: RegExp, runnerName: RegExp}} TEST_PLACEMENT 自動テストの名前と置き場。
 */

/**
 * 値を深く凍結して返す（配列・オブジェクトの中まで。RegExp は lastIndex を使うので凍結しない）。表の項目名の検査はしない。
 * @template T
 * @param {T} table 決まりの表
 * @returns {T} 同じ値（凍結済み）
 */
export function defineRules(table) {
  return deepFreeze(table);
}

/**
 * 値を深く凍結する（配列・オブジェクトの中まで。RegExp は凍結しない）。
 * @param {*} value 凍結する値
 * @returns {*} 同じ値（凍結済み）
 */
function deepFreeze(value) {
  if (value === null || typeof value !== 'object' || value instanceof RegExp) return value;
  for (const key of Object.keys(value)) deepFreeze(value[key]);
  return Object.freeze(value);
}

/**
 * パスが glob のどれかに合うかを返す。
 * @param {string} path ルートからの相対パス
 * @param {readonly string[]} globs glob の一覧
 * @returns {boolean} どれかに合えば true
 */
function matchesAny(path, globs) {
  return globs.some((g) => matchGlob(path, g));
}

/**
 * パスが検査する JS のソース（`SOURCE_EXTENSIONS` の拡張子）かを返す。
 * @param {string} path ルートからの相対パス
 * @param {Rules} rules 決まりの表
 * @returns {boolean} JS のソースなら true
 */
function isSource(path, rules) {
  return rules.SOURCE_EXTENSIONS.some((ext) => path.endsWith(ext));
}

/**
 * ファイルの集まりに、表 `rules` の決まりをすべて当てて、違反をパス・行の順に並べて返す。
 * 入口で、各ファイルの先頭の BOM を除き、改行（CRLF・CR）を LF にそろえ、パスの区切りを `/` にそろえる。
 * JS は1回だけ `scanJs` する。名前の値の置き場（`NAMES.file`）が入力に無ければ名前の値の検査はせず、開発資料が入力に無ければその検査はしない。
 * 対象にしないもの: `rules` の範囲に合わないファイル（範囲の外は検査しない）、`SKIP_PATHS` に合うファイル（渡されても検査せず、テストの置き場の検査にも渡さない）、JS・ルートの HTML の入口（`HTML_FILES`）・開発資料以外のファイル。
 * @param {import('./checkScan.mjs').SourceFile[]} files 検査するファイル（`path` はルートからの相対パス）
 * @param {Rules} rules 決まりの表
 * @returns {import('./checkScan.mjs').Violation[]} 違反の一覧（パス・行の順）
 */
export function checkFiles(files, rules) {
  const normalized = files
    .map((f) => ({
      path: f.path.replace(/\\/g, '/'),
      text: f.text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'),
    }))
    .filter((f) => !matchesAny(f.path, rules.SKIP_PATHS));
  const scans = new Map();
  for (const f of normalized) {
    if (isSource(f.path, rules)) scans.set(f.path, scanJs(f.text));
  }
  const out = [];
  const sources = normalized.filter((f) => scans.has(f.path));
  for (const f of normalized) {
    const scan = scans.get(f.path);
    if (scan) {
      out.push(...checkHead(f, rules.HEAD));
      out.push(...checkDocComments(f, scan, { consts: matchesAny(f.path, rules.DOC_COMMENT_CONSTS) }));
      if (matchesAny(f.path, rules.SAMPLE_MARKERS)) out.push(...checkSampleMarkers(f, scan, rules.SAMPLE_MARKER_TEXTS));
      if (matchesAny(f.path, rules.REEXPORT_ONLY)) out.push(...checkReexportOnly(f, scan));
      const dep = rules.DEPENDENCIES.find((row) => matchGlob(f.path, row.from));
      if (dep) out.push(...checkImports(f, scan, dep.allow, rules.IMPORT_MAP));
      for (const row of rules.FORBIDDEN_TOKENS) {
        if (matchesAny(f.path, row.scope) && !matchesAny(f.path, row.allowedIn)) out.push(...checkForbiddenTokens(f, scan, row));
      }
    } else if (rules.HTML_FILES.includes(f.path)) {
      out.push(...checkHead(f, rules.HEAD));
      out.push(...checkHtmlRefs(f, rules.HTML_FORBIDDEN_REFS));
    } else if (rules.DOC_FILE_PATTERN.test(f.path)) {
      out.push(...checkArchitectureDoc(f, rules.DOC_LIMITS));
    }
  }
  const namesScan = scans.get(rules.NAMES.file);
  if (namesScan) {
    const values = collectNameValues(namesScan);
    for (const f of sources) {
      if (f.path !== rules.NAMES.file && matchesAny(f.path, rules.NAMES.scope)) {
        out.push(...checkNameLiterals(f, scans.get(f.path), values, rules.NAMES.rule));
      }
    }
  }
  out.push(...checkTestPlacement(sources.map((f) => f.path), rules.TEST_PLACEMENT));
  return out
    .map((v, i) => ({ v, i }))
    .sort((a, b) => (a.v.path < b.v.path ? -1 : a.v.path > b.v.path ? 1 : a.v.line - b.v.line || a.i - b.i))
    .map((x) => x.v);
}

/**
 * 違反を1行の文字列にする（`パス:行 決まりの名前: 中身`。中身の改行は空白1つにする）。
 * @param {import('./checkScan.mjs').Violation} v 違反
 * @returns {string} 1行の文字列
 */
export function formatViolation(v) {
  return `${v.path}:${v.line} ${v.rule}: ${v.message.replace(/\s*\n\s*/g, ' ')}`;
}

/**
 * フォルダの下の、検査するソース（`SOURCE_EXTENSIONS`）のパスを再帰的に集める（フォルダが無ければ空）。`SKIP_PATHS` に合うファイルは集めず、読まない。
 * @param {string} root ルートの絶対パス
 * @param {string} rel ルートからの相対パス（`/` 区切り）
 * @param {Rules} rules 決まりの表
 * @returns {string[]} ルートからの相対パス
 */
function walk(root, rel, rules) {
  let entries;
  try {
    entries = readdirSync(join(root, rel), { withFileTypes: true });
  } catch {
    return [];
  }
  const found = [];
  for (const e of entries) {
    const path = `${rel}/${e.name}`;
    if (e.isDirectory()) found.push(...walk(root, path, rules));
    else if (e.isFile() && isSource(path, rules) && !matchesAny(path, rules.SKIP_PATHS)) found.push(path);
  }
  return found;
}

/**
 * 作業ツリーから検査の対象のファイルを集める（`git ls-files` は使わない）。
 * `SOURCE_ROOTS` の下の JS のソース（`SKIP_PATHS` に合うものは除く）、ルートの `HTML_FILES`、ルートの開発資料（`DOC_FILE_PATTERN`）。表に無いフォルダはたどらない。
 * @param {string} root ルートの絶対パス
 * @param {Rules} rules 決まりの表
 * @returns {import('./checkScan.mjs').SourceFile[]} パス（`/` 区切り）の順に並べたファイル
 */
export function collectFiles(root, rules) {
  const paths = [];
  for (const dir of rules.SOURCE_ROOTS) paths.push(...walk(root, dir, rules));
  let rootNames = [];
  try {
    rootNames = readdirSync(root, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name);
  } catch {
    rootNames = [];
  }
  for (const name of rootNames) {
    if (rules.HTML_FILES.includes(name) || rules.DOC_FILE_PATTERN.test(name)) paths.push(name);
  }
  paths.sort();
  return paths.map((path) => ({ path, text: readFileSync(join(root, path), 'utf8') }));
}

/**
 * 作業ツリーを検査して結果を出力する。合格なら `${label}: OK（N ファイル）` の1行を出し、違反があれば1件1行で出して `process.exitCode` を 1 にする。
 * @param {string} root ルートの絶対パス
 * @param {Rules} rules 決まりの表
 * @param {string} label 合格の行の先頭に付ける名前
 * @returns {void}
 */
export function runCheck(root, rules, label) {
  const files = collectFiles(root, rules);
  const violations = checkFiles(files, rules);
  if (violations.length === 0) {
    console.log(`${label}: OK（${files.length} ファイル）`);
    return;
  }
  for (const v of violations) console.log(formatViolation(v));
  process.exitCode = 1;
}

/**
 * 呼ぶ側のファイルが `node <ファイル>` で直接実行されたかを返す（テストなどから import されたときは false）。
 * `process.argv[1]` と呼ぶ側の実パスを比べる（win32 では大文字・小文字を区別しない）。
 * @param {string} moduleUrl 呼ぶ側の `import.meta.url`
 * @returns {boolean} 直接実行されたとき true
 */
export function isDirectRun(moduleUrl) {
  if (!process.argv[1]) return false;
  try {
    const self = realpathSync.native(fileURLToPath(moduleUrl));
    const entry = realpathSync.native(resolve(process.argv[1]));
    return process.platform === 'win32' ? self.toLowerCase() === entry.toLowerCase() : self === entry;
  } catch {
    return false;
  }
}
