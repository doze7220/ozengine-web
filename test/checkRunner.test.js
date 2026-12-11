/**
 * 責務: oz/tools/checkRunner.mjs の checkFiles と defineRules の自動テスト。表の検査・任意の項目・範囲・DENIED_IMPORTS・allowLiterals を、表をテストの中で作って文字列の入力だけで確かめる。
 * ファイルは書かず、入力は { path, text } の配列で渡す（runCheck の出力の形は対象にしない）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkFiles, defineRules } from '../oz/tools/checkRunner.mjs';

/**
 * 正しい責務定義（3行）を先頭に付けた JS の文字列を、行の配列から作る。
 * @param {string[]} body 責務定義の次の行から並べる本文の行
 * @returns {string} JS のソースの文字列（LF 区切り）
 */
function makeJs(body) {
  return ['/**', ' * 責務: テスト用の入力。', ' */', ...body].join('\n') + '\n';
}

/**
 * 必須の項目だけの表を作る（`extra` の項目を足す）。
 * @param {Object} extra 足す項目
 * @returns {Object} 凍結した表
 */
function table(extra = {}) {
  return defineRules({ SOURCE_ROOTS: ['src', 'lib'], SOURCE_EXTENSIONS: ['.js'], ...extra });
}

/**
 * 検査の結果を `パス:行 決まりの名前` の文字列の配列にする。
 * @param {{ path: string, text: string }[]} files 入力
 * @param {Object} rules 表
 * @returns {string[]} 結果の並びのまま
 */
function run(files, rules) {
  return checkFiles(files, rules).map((v) => `${v.path}:${v.line} ${v.rule}`);
}

test('表の検査: 知らない項目名は checkFiles が Error を投げ、defineRules は投げない', () => {
  const bad = defineRules({ SOURCE_ROOTS: ['src'], SOURCE_EXTENSIONS: ['.js'], HEADS: {} });
  assert.throws(() => checkFiles([], bad), /HEADS/);
});

test('表の検査: 必須の項目が無いと checkFiles が Error を投げる', () => {
  assert.throws(() => checkFiles([], defineRules({ SOURCE_EXTENSIONS: ['.js'] })), /SOURCE_ROOTS/);
  assert.throws(() => checkFiles([], defineRules({ SOURCE_ROOTS: ['src'] })), /SOURCE_EXTENSIONS/);
});

test('表の検査: NAMES の allowLiterals を省くと TypeError でなく allowLiterals を含む Error で止まる', () => {
  const isClearError = (e) => e instanceof Error && !(e instanceof TypeError) && e.message.includes('allowLiterals');
  const rules = table({ NAMES: { file: 'src/names.js', scope: ['src/**'], rule: '名前' } });
  const names = { path: 'src/names.js', text: makeJs(["export const N = { a: 'title' };"]) };
  assert.throws(() => checkFiles([names, { path: 'src/a.js', text: makeJs(["const t = 'title';"]) }], rules), isClearError);
  assert.throws(() => checkFiles([], rules), isClearError);
});

test('任意の項目が無ければ、その検査をしない', () => {
  const files = [{ path: 'src/a.js', text: 'const x = localStorage;\nimport "../oz/src/A.js";\n' }];
  assert.deepEqual(run(files, table()), []);
});

test('HEAD.scope: 範囲に合うソースと HTML だけ責務定義を見る', () => {
  const rules = table({ HTML_FILES: ['page.html'], HEAD: { scope: ['src/**', '*.html'], marker: '責務:', maxLines: 3 } });
  const files = [
    { path: 'src/a.js', text: 'const a = 1;\n' },
    { path: 'lib/b.js', text: 'const b = 1;\n' },
    { path: 'page.html', text: '<html></html>\n' },
  ];
  assert.deepEqual(run(files, rules), ['page.html:1 責務定義', 'src/a.js:1 責務定義']);
  const onlyJs = table({ HTML_FILES: ['page.html'], HEAD: { scope: ['src/**'], marker: '責務:', maxLines: 3 } });
  assert.deepEqual(run(files, onlyJs), ['src/a.js:1 責務定義']);
});

test('DOC_COMMENTS: scope のソースだけに検査を当て、consts に合うものは 0字下げの const も見る', () => {
  const body = ['// c', 'function f() {}', '// c', 'const K = {};'];
  const files = [
    { path: 'src/a.js', text: makeJs(body) },
    { path: 'lib/b.js', text: makeJs(body) },
  ];
  const rules = table({ DOC_COMMENTS: { scope: ['src/**', 'lib/**'], consts: ['lib/**'] } });
  assert.deepEqual(run(files, rules), ['lib/b.js:5 ドキュメントコメント', 'lib/b.js:7 ドキュメントコメント', 'src/a.js:5 ドキュメントコメント']);
  const narrow = table({ DOC_COMMENTS: { scope: ['src/**'], consts: [] } });
  assert.deepEqual(run(files, narrow), ['src/a.js:5 ドキュメントコメント']);
});

test('SAMPLE_MARKERS: scope のソースだけに目印を検査する', () => {
  const marks = { whole: '/* w */', begin: '/* b */', end: '/* e */' };
  const text = makeJs(['/* b */']);
  const files = [{ path: 'src/a.js', text }, { path: 'lib/b.js', text }];
  assert.deepEqual(run(files, table({ SAMPLE_MARKERS: { scope: ['lib/**'], ...marks } })), ['lib/b.js:4 サンプルの目印']);
});

test('DOC_FILES: pattern に合う資料に大きさの検査を当てる', () => {
  const rules = table({ DOC_FILES: { pattern: /^DOC\.md$/, maxChars: 10, maxItemChars: 300, bodyStart: /^#\s*1\./ } });
  const files = [
    { path: 'DOC.md', text: '# 1. 概要\nこの資料の本文はとても長い文章です。\n' },
    { path: 'OTHER.md', text: '# 1. 概要\nこの資料の本文はとても長い文章です。\n' },
  ];
  assert.deepEqual(run(files, rules), ['DOC.md:1 開発資料の大きさ']);
});

test('DENIED_IMPORTS: 拒否と例外、DEPENDENCIES の行が無いファイルにも当たる', () => {
  const rules = table({
    IMPORT_MAP: {},
    DENIED_IMPORTS: [{ scope: ['src/**'], targets: ['core/**'], except: ['core/index.js'], message: '入口だけ' }],
  });
  const files = [
    { path: 'src/a.js', text: makeJs(["import { x } from '../core/inner/x.js';", "import { y } from '../core/index.js';", "import { z } from './z.js';"]) },
    { path: 'lib/b.js', text: makeJs(["import { x } from '../core/inner/x.js';"]) },
  ];
  const result = checkFiles(files, rules);
  assert.deepEqual(result.map((v) => `${v.path}:${v.line}`), ['src/a.js:4']);
  assert.match(result[0].message, /core\/inner\/x\.js/);
  assert.match(result[0].message, /入口だけ/);
});

test('DENIED_IMPORTS: 1つの import の違反は1件だけで、DEPENDENCIES の照合はしない', () => {
  const rules = table({
    IMPORT_MAP: {},
    DEPENDENCIES: [{ from: 'src/**', allow: ['src/**'] }],
    DENIED_IMPORTS: [{ scope: ['src/**'], targets: ['core/**'], message: '禁止' }],
  });
  const files = [{ path: 'src/a.js', text: makeJs(["import { x } from '../core/x.js';", "import { y } from '../other/y.js';"]) }];
  const result = checkFiles(files, rules);
  assert.equal(result.length, 2);
  assert.match(result[0].message, /禁止/);
  assert.match(result[1].message, /許される先/);
});

test('NAMES.allowLiterals: 範囲の中だけ外れ、範囲の外とほかの値は違反のまま', () => {
  const rules = table({
    NAMES: { file: 'src/names.js', scope: ['src/**', 'lib/**'], rule: '名前', allowLiterals: [{ value: 'title', scope: ['lib/**'] }] },
  });
  const names = { path: 'src/names.js', text: makeJs(['export const N = { a: \'title\', b: \'menu\' };']) };
  const use = makeJs(["const t = 'title';", "const m = 'menu';"]);
  const result = run([names, { path: 'src/a.js', text: use }, { path: 'lib/b.js', text: use }], rules);
  assert.deepEqual(result, ['lib/b.js:5 名前', 'src/a.js:4 名前', 'src/a.js:5 名前']);
});
