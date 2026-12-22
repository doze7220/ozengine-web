/**
 * 責務: tools/check.mjs（土台）と tools/checkRepo.mjs（ozengine-web だけ）の2つの検査を合わせて、今までの決まりがどれも当たることの自動テスト。
 * 書き方と置き場・import の向き・語・開発資料の検査を、文字列の入力だけで確かめる。ファイルは書かず、入力は { path, text } の配列で渡す。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkFiles as gameCheckFiles } from '../tools/check.mjs';
import { checkFiles as repoCheckFiles } from '../tools/checkRepo.mjs';
import { formatViolation } from '../oz/tools/checkRunner.mjs';

/**
 * 土台の検査（tools/check.mjs）と ozengine-web だけの検査（tools/checkRepo.mjs）の結果をつないで、パス・行・出た順に並べ直す。
 * @param {{ path: string, text: string }[]} files 検査する入力
 * @returns {import('../oz/tools/checkScan.mjs').Violation[]} 違反の一覧（パス・行の順。同じパス・行では土台の検査の違反が先）
 */
function checkFiles(files) {
  const tagged = [...gameCheckFiles(files), ...repoCheckFiles(files)].map((v, i) => ({ v, i }));
  tagged.sort((a, b) => (a.v.path < b.v.path ? -1 : a.v.path > b.v.path ? 1 : a.v.line - b.v.line || a.i - b.i));
  return tagged.map((t) => t.v);
}

/** 責務定義の行数（makeJs が先頭に付ける行数。本文はこの次の行から始まる）。 */
const HEAD_LINES = 3;

/**
 * 正しい責務定義（3行）を先頭に付けた JS の文字列を、行の配列から作る。
 * @param {string[]} body 責務定義の次の行から並べる本文の行
 * @returns {string} JS のソースの文字列（LF 区切り）
 */
function makeJs(body) {
  return ['/**', ' * 責務: テスト用の入力。', ' */', ...body].join('\n') + '\n';
}

/**
 * 本文の中で、ある行（完全一致）が全文の何行目かを返す。
 * @param {string[]} body makeJs に渡した本文の行
 * @param {string} line 探す行
 * @returns {number} 1始まりの行番号
 */
function lineAt(body, line) {
  const i = body.indexOf(line);
  assert.ok(i >= 0, `本文に行がありません: ${line}`);
  return HEAD_LINES + i + 1;
}

/**
 * 検査の結果から、ある決まりの名前の違反だけを `パス:行` の文字列で取り出す。
 * @param {{ path: string, text: string }[]} files 検査する入力
 * @param {string} rule 決まりの名前
 * @returns {string[]} `パス:行` の配列（結果の並びのまま）
 */
function hits(files, rule) {
  return checkFiles(files).filter((v) => v.rule === rule).map((v) => `${v.path}:${v.line}`);
}

/**
 * 1つの JS のファイルを検査し、ある決まりの名前の違反の行番号だけを取り出す。
 * @param {string} path ファイルのパス
 * @param {string} text ファイルの中身
 * @param {string} rule 決まりの名前
 * @returns {number[]} 違反の行番号
 */
function linesOf(path, text, rule) {
  return checkFiles([{ path, text }]).filter((v) => v.rule === rule).map((v) => v.line);
}

/**
 * 責務定義の検査の結果の行番号を返す（`js/a.js` として検査する）。
 * @param {string} text ファイルの中身
 * @returns {number[]} 違反の行番号
 */
function headLines(text) {
  return linesOf('js/a.js', text, '責務定義');
}

/**
 * ドキュメントコメントの検査の結果の行番号を返す。
 * @param {string[]} body 本文の行（先頭に宣言でない行を置くこと。責務定義の直後の宣言は、責務定義が直前のコメントになる）
 * @param {string} [path] ファイルのパス
 * @returns {number[]} 違反の行番号
 */
function docLines(body, path = 'js/a.js') {
  return linesOf(path, makeJs(body), 'ドキュメントコメント');
}

/**
 * サンプルの目印の検査の結果の行番号を返す（`js/a.js` として検査する）。
 * @param {string[]} body 本文の行
 * @returns {number[]} 違反の行番号
 */
function sampleLines(body) {
  return linesOf('js/a.js', makeJs(body), 'サンプルの目印');
}

/** 宣言でない最初の行（責務定義の直後に宣言を置かないため）。 */
const PRELUDE = 'const A = 1;';

/** サンプルの目印（ファイル全体）。 */
const MARK_WHOLE = '/* ozengine sample */';

/** サンプルの目印（範囲の始まり）。 */
const MARK_BEGIN = '/* ozengine sample: begin */';

/** サンプルの目印（範囲の終わり）。 */
const MARK_END = '/* ozengine sample: end */';

/** 開発資料のパス。 */
const DOC_PATH = 'PROJECT_ARCHITECTURE.md';

/**
 * 開発資料の入力を作る。冒頭の2行（見出しと空行）の次の3行目が、本文の始まりの見出し `## 1. 概要` になる。
 * @param {string[]} body 見出しの次から並べる行
 * @param {string[]} [preface] 見出しより前の行（記載方針・注記）
 * @returns {string} 資料の文字列（LF 区切り）
 */
function makeDoc(body, preface = ['# 資料', '']) {
  return [...preface, DOC_HEADING, ...body].join('\n') + '\n';
}

/** 開発資料の本文の始まりの見出し。 */
const DOC_HEADING = '## 1. 概要';

/**
 * 見出しと合わせて、本文が改行を除いてちょうど指定の字数になる文章の行を作る。
 * @param {number} total 本文の字数（見出しを含む）
 * @returns {string} 箇条でも表でもない1行
 */
function fillerFor(total) {
  return 'あ'.repeat(total - DOC_HEADING.length);
}

/**
 * 開発資料の検査の結果から、ある決まりの名前の違反を `行` と中身で取り出す。
 * @param {string} text 資料の中身
 * @param {string} rule 決まりの名前
 * @param {string} [path] 資料のパス
 * @returns {{ line: number, message: string }[]} 違反の行と中身
 */
function docHits(text, rule, path = DOC_PATH) {
  return checkFiles([{ path, text }]).filter((v) => v.rule === rule).map((v) => ({ line: v.line, message: v.message }));
}

test('責務定義: JS は @fileoverview があってもなくても、1行で閉じていても合格する', () => {
  assert.deepEqual(headLines('/**\n * 責務: a\n */\nconst A = 1;\n'), []);
  assert.deepEqual(headLines('/**\n * @fileoverview x\n * 責務: a\n */\nconst A = 1;\n'), []);
  assert.deepEqual(headLines('/** 責務: a */\nconst A = 1;\n'), []);
  assert.deepEqual(headLines('/**   \n * 責務: a\n */\nconst A = 1;\n'), []);
  assert.deepEqual(headLines('/**\n * 責務: a\n * b\n * c\n */\nconst A = 1;\n'), []);
});

test('責務定義: 1行目が /** でない・中身が4行・印が無いと違反（1行目）', () => {
  assert.deepEqual(headLines('const A = 1;\n'), [1]);
  assert.deepEqual(headLines('\n/**\n * 責務: a\n */\n'), [1]);
  assert.deepEqual(headLines('/* 責務: a */\n'), [1]);
  assert.deepEqual(headLines('// 責務: a\n'), [1]);
  assert.deepEqual(headLines('/**\n * 責務: a\n * b\n * c\n * d\n */\n'), [1]);
  assert.deepEqual(headLines('/**\n * ただの説明\n */\n'), [1]);
  assert.deepEqual(headLines('/**\n * 責務: a\n'), [1]);
  assert.deepEqual(headLines('/** ただの説明 */\n'), [1]);
});

test('責務定義: 違反のパス・決まりの名前・行が結果に入る', () => {
  const vs = checkFiles([{ path: 'js/a.js', text: 'const A = 1;\n' }]).filter((v) => v.rule === '責務定義');
  assert.equal(vs.length, 1);
  assert.equal(vs[0].path, 'js/a.js');
  assert.equal(vs[0].line, 1);
  assert.equal(typeof vs[0].message, 'string');
});

test('責務定義: HTML は1行目のコメントで合格し、DOCTYPE が先だと違反', () => {
  const ok = (text) => hits([{ path: 'index.html', text }], '責務定義');
  assert.deepEqual(ok('<!-- 責務: a -->\n<!DOCTYPE html>\n<html></html>\n'), []);
  assert.deepEqual(ok('<!--\n責務: a\n-->\n<!DOCTYPE html>\n'), []);
  assert.deepEqual(ok('<!DOCTYPE html>\n<!-- 責務: a -->\n'), ['index.html:1']);
  assert.deepEqual(ok('<!-- ただの説明 -->\n<!DOCTYPE html>\n'), ['index.html:1']);
  assert.deepEqual(ok('<!--\na\nb\nc\n責務: x\n-->\n<!DOCTYPE html>\n'), ['index.html:1']);
});

test('ドキュメントコメント: 関数・クラス・メソッド・データ構造に /** があれば合格する', () => {
  const body = [
    PRELUDE,
    '/** f */',
    'function f() {}',
    '/** g */',
    'export async function g() {}',
    '/**',
    ' * C',
    ' */',
    'class C {',
    '  /** コンストラクタ */',
    '  constructor() {',
    '  }',
    '  /** メソッド */',
    '  static async m(a) {',
    '  }',
    '  /** 取得 */',
    '  get v() {',
    '  }',
    '}',
    '/** T */',
    'export const T = {',
    '};',
    '/** L */',
    'const L = [',
    '];',
    '/** F */',
    'const F = Object.freeze({});',
    '/** H */',
    'const H = (a) => a;',
    '/** K */',
    'const K = async x => x;',
  ];
  assert.deepEqual(docLines(body), []);
});

test('ドキュメントコメント: 宣言の直前に /** が無いと違反（宣言の行）', () => {
  const body = [
    PRELUDE,
    'function f() {}',
    'class C {',
    '  m() {',
    '  }',
    '}',
    'const T = {',
    '};',
    'const H = (a) => a;',
    'const F = function () {};',
  ];
  assert.deepEqual(docLines(body), [
    lineAt(body, 'function f() {}'),
    lineAt(body, 'class C {'),
    lineAt(body, '  m() {'),
    lineAt(body, 'const T = {'),
    lineAt(body, 'const H = (a) => a;'),
    lineAt(body, 'const F = function () {};'),
  ]);
});

test('ドキュメントコメント: /* */ だけ・// だけは JSDoc とみなさず違反', () => {
  const body = [
    PRELUDE,
    '/* ふつうのコメント */',
    'function f() {}',
    '// 行コメント',
    'function g() {}',
    '/** C */',
    'class C {',
    '  /* ふつうのコメント */',
    '  m() {',
    '  }',
    '}',
  ];
  assert.deepEqual(docLines(body), [
    lineAt(body, 'function f() {}'),
    lineAt(body, 'function g() {}'),
    lineAt(body, '  m() {'),
  ]);
});

test('ドキュメントコメント: 2字下げのジェネレータのメソッドも JSDoc が無いと違反', () => {
  const body = [
    PRELUDE,
    '/** C */',
    'class C {',
    '  *gen() {',
    '  }',
    '  * gen2() {',
    '  }',
    '  static *gen3() {',
    '  }',
    '  /** 付き */',
    '  *gen4() {',
    '  }',
    '}',
  ];
  assert.deepEqual(docLines(body), [
    lineAt(body, '  *gen() {'),
    lineAt(body, '  * gen2() {'),
    lineAt(body, '  static *gen3() {'),
  ]);
});

test('ドキュメントコメント: 4字下げのメソッド・2字下げの呼び出しは対象にしない（違反にならない）', () => {
  const body = [
    PRELUDE,
    '/** f */',
    'function f() {',
    '  return {',
    '    addButton(spec) {',
    '    },',
    '    async *gen() {',
    '    },',
    '  };',
    '}',
    '/** g */',
    'function g() {',
    '  setTimeout(function () {',
    '  }, 0);',
    "  it('x', function () {",
    '  });',
    '  if (a) {',
    '  }',
    '  for (const b of c) {',
    '  }',
    '  switch (d) {',
    '  }',
    '}',
  ];
  assert.deepEqual(docLines(body), []);
});

test('ドキュメントコメント: 引数が複数行のメソッド・引数の括弧の中に括弧を含むメソッドは対象にしない', () => {
  const body = [
    PRELUDE,
    '/** C */',
    'class C {',
    '  m(',
    '    a,',
    '  ) {',
    '  }',
    '  n(a = f()) {',
    '  }',
    '}',
  ];
  assert.deepEqual(docLines(body), []);
});

test('ドキュメントコメント: 文字列・テンプレート・コメントの中の宣言らしい行は対象にしない', () => {
  const body = [
    PRELUDE,
    "const S = 'function f() {}';",
    'const T = `',
    'function g() {}',
    'class C {',
    '  m() {',
    '  }',
    '}',
    '`;',
    '/*',
    'function h() {}',
    '*/',
    '// function i() {}',
    '/**',
    ' * function j() {}',
    ' */',
    'const U = 2;',
  ];
  assert.deepEqual(docLines(body), []);
});

test('ドキュメントコメント: functionTable で始まる初期値や 0字下げの呼び出しは対象にしない', () => {
  const body = [
    PRELUDE,
    'const a = functionTable[0];',
    'const b = asyncfunctionX;',
    'functionsInit();',
    'classify();',
    'export const c = functionTable;',
    'let d = [].concat(1);',
  ];
  assert.deepEqual(docLines(body), [lineAt(body, 'let d = [].concat(1);')]);
});

test('ドキュメントコメント: 定数は oz/・js/・tools/ だけが対象で、test/ の定数は対象にしない', () => {
  const body = [PRELUDE, 'const T = {', '};', 'const L = [1];'];
  assert.deepEqual(docLines(body, 'oz/src/A.js'), [lineAt(body, 'const T = {'), lineAt(body, 'const L = [1];')]);
  assert.deepEqual(docLines(body, 'tools/a.mjs'), [lineAt(body, 'const T = {'), lineAt(body, 'const L = [1];')]);
  assert.deepEqual(docLines(body, 'test/a.test.js'), []);
  const withFunction = [PRELUDE, 'function f() {}', 'const T = {', '};'];
  assert.deepEqual(docLines(withFunction, 'test/a.test.js'), [lineAt(withFunction, 'function f() {}')]);
});

test('ドキュメントコメント: 文字列の定数は対象にしない', () => {
  const body = [PRELUDE, "const LABEL_A = 'a';", 'const LABEL_B = "b";', 'const N = 3;'];
  assert.deepEqual(docLines(body), []);
});

test('サンプルの目印: 正しい形（全体・範囲・目印なし）で合格する', () => {
  assert.deepEqual(sampleLines([MARK_WHOLE, PRELUDE]), []);
  assert.deepEqual(sampleLines([PRELUDE, MARK_BEGIN, 'const B = 2;', MARK_END, MARK_BEGIN, MARK_END]), []);
  assert.deepEqual(sampleLines([PRELUDE, 'const B = 2;']), []);
  assert.deepEqual(sampleLines([PRELUDE, '/* ozengine sample (別の文字) */']), []);
});

test('サンプルの目印: end が無い・begin が無い・入れ子は違反（目印の行）', () => {
  const noEnd = [PRELUDE, MARK_BEGIN, 'const B = 2;'];
  assert.deepEqual(sampleLines(noEnd), [lineAt(noEnd, MARK_BEGIN)]);
  const noBegin = [PRELUDE, MARK_END];
  assert.deepEqual(sampleLines(noBegin), [lineAt(noBegin, MARK_END)]);
  const nested = [PRELUDE, MARK_BEGIN, MARK_BEGIN, MARK_END];
  assert.deepEqual(sampleLines(nested), [HEAD_LINES + 3]);
});

test('サンプルの目印: ファイル全体の目印が責務定義の直後でないと違反', () => {
  const blank = ['', MARK_WHOLE, PRELUDE];
  assert.deepEqual(sampleLines(blank), [lineAt(blank, MARK_WHOLE)]);
  const later = [PRELUDE, MARK_WHOLE];
  assert.deepEqual(sampleLines(later), [lineAt(later, MARK_WHOLE)]);
  assert.deepEqual(linesOf('js/a.js', MARK_WHOLE + '\nconst A = 1;\n', 'サンプルの目印'), [1]);
});

test('サンプルの目印: 範囲は js/ だけで、oz/ と test/ の目印は検査しない', () => {
  const body = [PRELUDE, MARK_BEGIN];
  assert.deepEqual(linesOf('oz/src/A.js', makeJs(body), 'サンプルの目印'), []);
  assert.deepEqual(linesOf('test/a.test.js', makeJs(body), 'サンプルの目印'), []);
  assert.deepEqual(linesOf('js/a.js', makeJs(body), 'サンプルの目印'), [lineAt(body, MARK_BEGIN)]);
});

test('入口の再export: 再exportだけ（コメント・空行を含む）なら合格する', () => {
  const body = [
    '// 公開API',
    "export { A } from './src/A.js';",
    '',
    "export { B, C } from './src/B.js';",
    "export * from './src/D.js';",
    "export * as E from './src/E.js'",
    '/** 説明 */',
  ];
  assert.deepEqual(linesOf('oz/index.js', makeJs(body), '入口の再export'), []);
  assert.deepEqual(linesOf('oz/index.js', makeJs([]), '入口の再export'), []);
});

test('入口の再export: const・from の無い export・import があると違反（その行）', () => {
  const withConst = ["export { A } from './src/A.js';", 'const x = 1;'];
  assert.deepEqual(linesOf('oz/index.js', makeJs(withConst), '入口の再export'), [lineAt(withConst, 'const x = 1;')]);
  const noFrom = ["export { A } from './src/A.js';", 'export { a };'];
  assert.deepEqual(linesOf('oz/index.js', makeJs(noFrom), '入口の再export'), [lineAt(noFrom, 'export { a };')]);
  const withImport = ["import { A } from './src/A.js';", 'export { A };'];
  assert.deepEqual(linesOf('oz/index.js', makeJs(withImport), '入口の再export'), [lineAt(withImport, "import { A } from './src/A.js';")]);
});

test('入口の再export: oz/index.js 以外のファイルは対象にしない', () => {
  const body = ['const x = 1;'];
  assert.deepEqual(linesOf('oz/src/A.js', makeJs(body), '入口の再export'), []);
  assert.deepEqual(linesOf('js/a.js', makeJs(body), '入口の再export'), []);
});

test('テストの置き場: test/<名前>.test.js は合格し、それ以外の置き方は違反', () => {
  const place = (paths) => hits(paths.map((path) => ({ path, text: makeJs([PRELUDE]) })), 'テストの置き場');
  assert.deepEqual(place(['test/x.test.js', 'test/Foo.bar.test.js', 'js/x.js', 'oz/src/A.js', 'tools/check.mjs']), []);
  assert.deepEqual(place(['test/helper.js']), ['test/helper.js:1']);
  assert.deepEqual(place(['js/x.test.js']), ['js/x.test.js:1']);
  assert.deepEqual(place(['tools/test.mjs']), ['tools/test.mjs:1']);
  assert.deepEqual(place(['test/x.test.mjs']), ['test/x.test.mjs:1']);
  assert.deepEqual(place(['test/sub/x.test.js']), ['test/sub/x.test.js:1']);
  assert.deepEqual(place(['oz/src/a-test.js', 'js/a_test.js', 'js/test-a.js', 'oz/test.js']), [
    'js/a_test.js:1',
    'js/test-a.js:1',
    'oz/src/a-test.js:1',
    'oz/test.js:1',
  ]);
});

test('開発資料の大きさ: ちょうど上限で合格し、1字超えると違反（本文の始まりの見出しの行）', () => {
  assert.deepEqual(docHits(makeDoc([fillerFor(5000)]), '開発資料の大きさ'), []);
  const over = docHits(makeDoc([fillerFor(5001)]), '開発資料の大きさ');
  assert.equal(over.length, 1);
  assert.equal(over[0].line, 3);
  assert.match(over[0].message, /5001/);
  assert.match(over[0].message, /5000/);
});

test('開発資料の大きさ: 冒頭の記載方針・注記は数えない', () => {
  const preface = ['# 資料', '', 'あ'.repeat(6000), '- ' + 'あ'.repeat(400), ''];
  const text = makeDoc([fillerFor(5000)], preface);
  assert.deepEqual(docHits(text, '開発資料の大きさ'), []);
  assert.deepEqual(docHits(text, '開発資料の項目の長さ'), []);
  const over = docHits(makeDoc([fillerFor(5001)], preface), '開発資料の大きさ');
  assert.deepEqual(over.map((h) => h.line), [preface.length + 1]);
});

test('開発資料の大きさ: コードポイントで数える（サロゲートペアは1字）', () => {
  const emoji = '\u{1F600}';
  const line = (total) => emoji.repeat(total - DOC_HEADING.length);
  assert.deepEqual(docHits(makeDoc([line(5000)]), '開発資料の大きさ'), []);
  assert.equal(docHits(makeDoc([line(5001)]), '開発資料の大きさ').length, 1);
});

test('開発資料の大きさ: 分冊も検査し、ほかの md・ルートの外の資料は検査しない', () => {
  const long = makeDoc([fillerFor(5001)]);
  assert.equal(docHits(long, '開発資料の大きさ', 'PROJECT_ARCHITECTURE_game.md').length, 1);
  assert.deepEqual(docHits(long, '開発資料の大きさ', 'README.md'), []);
  assert.deepEqual(docHits(long, '開発資料の大きさ', 'docs/PROJECT_ARCHITECTURE.md'), []);
  const both = checkFiles([
    { path: 'PROJECT_ARCHITECTURE_b.md', text: long },
    { path: 'PROJECT_ARCHITECTURE.md', text: long },
  ]);
  assert.deepEqual(both.map((v) => v.path), ['PROJECT_ARCHITECTURE.md', 'PROJECT_ARCHITECTURE_b.md']);
});

test('開発資料の項目の長さ: 箇条はちょうど300字で合格し、301字で違反（項目の始まりの行）', () => {
  const bullet = (total) => '- ' + 'あ'.repeat(total - 2);
  assert.deepEqual(docHits(makeDoc([bullet(300)]), '開発資料の項目の長さ'), []);
  const over = docHits(makeDoc(['説明', bullet(301)]), '開発資料の項目の長さ');
  assert.equal(over.length, 1);
  assert.equal(over[0].line, 5);
  assert.match(over[0].message, /301/);
  assert.match(over[0].message, /300/);
  assert.deepEqual(docHits(makeDoc(['1. ' + 'あ'.repeat(297)]), '開発資料の項目の長さ'), []);
  assert.equal(docHits(makeDoc(['1. ' + 'あ'.repeat(298)]), '開発資料の項目の長さ').length, 1);
});

test('開発資料の項目の長さ: 複数行の箇条は行をつなげて数え、新しい項目・空行で分かれる', () => {
  const two = ['- ' + 'あ'.repeat(100), '  ' + 'あ'.repeat(200)];
  assert.deepEqual(docHits(makeDoc(two), '開発資料の項目の長さ').map((h) => h.line), [4]);
  const fit = ['- ' + 'あ'.repeat(100), '  ' + 'あ'.repeat(198)];
  assert.deepEqual(docHits(makeDoc(fit), '開発資料の項目の長さ'), []);
  const separate = ['- ' + 'あ'.repeat(200), '- ' + 'あ'.repeat(200)];
  assert.deepEqual(docHits(makeDoc(separate), '開発資料の項目の長さ'), []);
  const blank = ['- ' + 'あ'.repeat(200), '', 'あ'.repeat(200)];
  assert.deepEqual(docHits(makeDoc(blank), '開発資料の項目の長さ'), []);
});

test('開発資料の項目の長さ: 表の1行も項目として数える（次の行へ続かない）', () => {
  const row = (total) => '|' + 'あ'.repeat(total - 2) + '|';
  assert.deepEqual(docHits(makeDoc([row(300)]), '開発資料の項目の長さ'), []);
  assert.deepEqual(docHits(makeDoc(['| a | b |', '|---|---|', row(301)]), '開発資料の項目の長さ').map((h) => h.line), [6]);
  const after = ['| a |', 'あ'.repeat(400)];
  assert.deepEqual(docHits(makeDoc(after), '開発資料の項目の長さ'), []);
});

test('開発資料の項目の長さ: *** と > の引用で項目が終わる（続きに数えない）', () => {
  const sep = ['- ' + 'あ'.repeat(200), '***', 'あ'.repeat(200)];
  assert.deepEqual(docHits(makeDoc(sep), '開発資料の項目の長さ'), []);
  const dash = ['- ' + 'あ'.repeat(200), '---', 'あ'.repeat(200)];
  assert.deepEqual(docHits(makeDoc(dash), '開発資料の項目の長さ'), []);
  const quote = ['- ' + 'あ'.repeat(200), '> ' + 'あ'.repeat(200)];
  assert.deepEqual(docHits(makeDoc(quote), '開発資料の項目の長さ'), []);
  const heading = ['- ' + 'あ'.repeat(200), '#### 見出し', 'あ'.repeat(200)];
  assert.deepEqual(docHits(makeDoc(heading), '開発資料の項目の長さ'), []);
  const joined = ['- ' + 'あ'.repeat(200), 'あ'.repeat(200)];
  assert.equal(docHits(makeDoc(joined), '開発資料の項目の長さ').length, 1);
});

test('開発資料の項目の長さ: ``` で囲んだ中の行は項目にしない', () => {
  const fenced = ['```', '- ' + 'あ'.repeat(400), '```'];
  assert.deepEqual(docHits(makeDoc(fenced), '開発資料の項目の長さ'), []);
  const fenceEnds = ['- ' + 'あ'.repeat(200), '```', 'x', '```', 'あ'.repeat(200)];
  assert.deepEqual(docHits(makeDoc(fenceEnds), '開発資料の項目の長さ'), []);
});

test('開発資料: BOM・CRLF・CR の入力でも結果と行番号が変わらない', () => {
  const bom = '\uFEFF';
  const edge = makeDoc([fillerFor(5000)]);
  assert.deepEqual(docHits(bom + edge.replace(/\n/g, '\r\n'), '開発資料の大きさ'), []);
  const over = makeDoc([fillerFor(5001)]);
  assert.deepEqual(docHits(bom + over.replace(/\n/g, '\r\n'), '開発資料の大きさ'), docHits(over, '開発資料の大きさ'));
  assert.deepEqual(docHits(over.replace(/\n/g, '\r'), '開発資料の大きさ'), docHits(over, '開発資料の大きさ'));
  const item = makeDoc(['説明', '- ' + 'あ'.repeat(299)]);
  const expected = docHits(item, '開発資料の項目の長さ');
  assert.deepEqual(expected.map((h) => h.line), [5]);
  assert.deepEqual(docHits(bom + item.replace(/\n/g, '\r\n'), '開発資料の項目の長さ'), expected);
});

test('共通: CRLF・CR・BOM の入力で、結果と行番号が LF と同じになる', () => {
  const body = [PRELUDE, 'function f() {}', 'class C {', '}', MARK_BEGIN];
  const lf = makeJs(body);
  const expected = checkFiles([{ path: 'js/a.js', text: lf }]);
  assert.deepEqual(expected.map((v) => v.line), [
    lineAt(body, 'function f() {}'),
    lineAt(body, 'class C {'),
    lineAt(body, MARK_BEGIN),
  ]);
  assert.deepEqual(checkFiles([{ path: 'js/a.js', text: lf.replace(/\n/g, '\r\n') }]), expected);
  assert.deepEqual(checkFiles([{ path: 'js/a.js', text: lf.replace(/\n/g, '\r') }]), expected);
  assert.deepEqual(checkFiles([{ path: 'js/a.js', text: '\uFEFF' + lf }]), expected);
  assert.deepEqual(checkFiles([{ path: 'js/a.js', text: '\uFEFF' + lf.replace(/\n/g, '\r\n') }]), expected);
  assert.deepEqual(headLines('\uFEFF/**\r\n * 責務: a\r\n */\r\nconst A = 1;\r\n'), []);
  assert.deepEqual(headLines('\uFEFFconst A = 1;\r\n'), [1]);
});

test('共通: パスの区切りが \\ でも / にそろえて検査し、対象外のファイルは検査しない', () => {
  const vs = checkFiles([{ path: 'js\\a.js', text: makeJs([PRELUDE, 'function f() {}']) }]);
  assert.deepEqual(vs.map((v) => `${v.path}:${v.line}`), ['js/a.js:5']);
  assert.deepEqual(checkFiles([]), []);
  assert.deepEqual(checkFiles([{ path: 'README.md', text: 'x' }, { path: 'a.txt', text: 'x' }]), []);
});

test('共通: 結果はパス・行の順に並ぶ', () => {
  const body = [PRELUDE, 'function f() {}', 'function g() {}'];
  const files = [
    { path: 'js/b.js', text: makeJs(body) },
    { path: 'js/a.js', text: makeJs(body) },
    { path: 'js/c.js', text: 'const A = 1;\n' },
  ];
  assert.deepEqual(checkFiles(files).map((v) => `${v.path}:${v.line}`), [
    'js/a.js:5',
    'js/a.js:6',
    'js/b.js:5',
    'js/b.js:6',
    'js/c.js:1',
  ]);
});

test('formatViolation: パス:行 決まりの名前: 中身 の1行になる', () => {
  const v = { path: 'js/a.js', line: 3, rule: 'ドキュメントコメント', message: '説明' };
  assert.equal(formatViolation(v), 'js/a.js:3 ドキュメントコメント: 説明');
  assert.equal(formatViolation({ ...v, message: 'a\n  b\r\nc' }), 'js/a.js:3 ドキュメントコメント: a b c');
  const real = checkFiles([{ path: 'js/a.js', text: makeJs([PRELUDE, 'function f() {}']) }]);
  assert.equal(real.length, 1);
  assert.match(formatViolation(real[0]), /^js\/a\.js:5 ドキュメントコメント: [^\n]+$/);
});

/**
 * 1つの JS のファイルを検査し、ある決まりの名前の違反が出た本文の行（文字列）を、結果の順に取り出す。
 * @param {string} path ファイルのパス
 * @param {string} rule 決まりの名前
 * @param {string[]} body 責務定義の次から並べる本文の行
 * @returns {string[]} 違反の行の中身（同じ行に2件あれば2回入る）
 */
function flagged(path, rule, body) {
  return linesOf(path, makeJs(body), rule).map((n) => body[n - HEAD_LINES - 1]);
}

/**
 * import の向きの検査で、違反が出た本文の行を取り出す。
 * @param {string} path ファイルのパス
 * @param {string[]} body 本文の行
 * @returns {string[]} 違反の行の中身
 */
function importHits(path, body) {
  return flagged(path, 'importの向き', body);
}

/**
 * 責務の持ち主の検査で、違反が出た本文の行を取り出す。
 * @param {string} path ファイルのパス
 * @param {string[]} body 本文の行
 * @returns {string[]} 違反の行の中身
 */
function ownerHits(path, body) {
  return flagged(path, '責務の持ち主', body);
}

test('importの向き: js/ は oz・js/・assets/ だけを import してよい', () => {
  const body = [
    "import { Engine } from 'oz';",
    "import { LAYER } from './names.js';",
    "import ship from 'assets/sprites/ship.js';",
    "import { a } from '../a.js';",
    "import b from '/js/b.js';",
    "import '../../oz/index.js';",
    "export { c } from './c.js';",
    "export * from './d.js';",
  ];
  assert.deepEqual(importHits('js/scenes/A.js', body), []);
});

test('importの向き: js/ から oz/src/・node:・知らない裸の指定・test/ は違反（その行）', () => {
  const body = [
    "import { E } from '../../oz/src/Engine.js';",
    "import fs from 'node:fs';",
    "import _ from 'lodash';",
    "import t from '../../test/x.test.js';",
    "import u from 'oz/src/Time.js';",
    "export * from '../../oz/src/Time.js';",
    "import ok from './ok.js';",
  ];
  assert.deepEqual(importHits('js/scenes/A.js', body), body.slice(0, 6));
  assert.deepEqual(linesOf('js/scenes/A.js', makeJs(body), 'importの向き'), [4, 5, 6, 7, 8, 9]);
  const vs = checkFiles([{ path: 'js/scenes/A.js', text: makeJs(body.slice(0, 1)) }]).filter((v) => v.rule === 'importの向き');
  assert.equal(vs.length, 1);
  assert.equal(vs[0].path, 'js/scenes/A.js');
  assert.equal(vs[0].line, 4);
  assert.equal(typeof vs[0].message, 'string');
});

test('importの向き: oz/src/ の層（Time・Ui*・Assets・Engine・index.js）の向き', () => {
  assert.deepEqual(importHits('oz/src/Time.js', ["import { S } from './Scene.js';"]), ["import { S } from './Scene.js';"]);
  assert.deepEqual(importHits('oz/src/UiButton.js', ["import { R } from './UiRect.js';"]), []);
  assert.deepEqual(importHits('oz/src/UiButton.js', ["import { E } from './Engine.js';"]), ["import { E } from './Engine.js';"]);
  assert.deepEqual(importHits('oz/src/Assets.js', ["import { S } from './Sound.js';"]), []);
  assert.deepEqual(importHits('oz/src/Assets.js', ["import { T } from './Time.js';"]), ["import { T } from './Time.js';"]);
  assert.deepEqual(importHits('oz/src/Engine.js', ["import { Ui } from './Ui.js';", "import { C } from './CanvasCache.js';"]), []);
  assert.deepEqual(importHits('oz/index.js', ["export { Engine } from './src/Engine.js';"]), []);
  assert.deepEqual(importHits('oz/src/Time.js', ["import { x } from '../index.js';"]), ["import { x } from '../index.js';"]);
});

test('importの向き: test/ は oz/src/・tools/・node: に向けてよく、oz/index.js は違反。tools/・oz/ は向きが限られる', () => {
  const ok = [
    "import { T } from '../oz/src/Time.js';",
    "import { c } from '../tools/check.mjs';",
    "import { test } from 'node:test';",
    "import assert from 'node:assert/strict';",
  ];
  assert.deepEqual(importHits('test/a.test.js', ok), []);
  assert.deepEqual(importHits('test/a.test.js', ["import { Engine } from '../oz/index.js';", "import { N } from '../js/names.js';"]), [
    "import { Engine } from '../oz/index.js';",
    "import { N } from '../js/names.js';",
  ]);
  assert.deepEqual(importHits('tools/x.mjs', ["import { a } from './checkScan.mjs';", "import fs from 'node:fs';"]), []);
  assert.deepEqual(importHits('tools/x.mjs', ["import { Engine } from '../oz/index.js';"]), ["import { Engine } from '../oz/index.js';"]);
  assert.deepEqual(importHits('oz/src/Time.js', ["import { a } from '../../test/a.test.js';"]), ["import { a } from '../../test/a.test.js';"]);
  assert.deepEqual(importHits('oz/index.js', ["export * from '../test/a.test.js';"]), ["export * from '../test/a.test.js';"]);
});

test('importの向き: oz/tools/ は oz/tools/ と node: だけを import してよい。tools/・test/ は oz/tools/ に向けてよく、js/・oz/ の本体・HTML は向けられない', () => {
  assert.deepEqual(importHits('oz/tools/x.mjs', ["import { a } from './checkScan.mjs';", "import fs from 'node:fs';"]), []);
  const bad = [
    "import { Engine } from '../index.js';",
    "import { T } from '../src/Time.js';",
    "import { N } from '../../js/names.js';",
    "import { c } from '../../tools/check.mjs';",
  ];
  assert.deepEqual(importHits('oz/tools/x.mjs', bad), bad);
  const toTools = ["import { a } from '../oz/tools/checkScan.mjs';"];
  assert.deepEqual(importHits('tools/x.mjs', toTools), []);
  assert.deepEqual(importHits('test/a.test.js', toTools), []);
  assert.deepEqual(importHits('js/a.js', ["import { a } from '../oz/tools/checkScan.mjs';"]), ["import { a } from '../oz/tools/checkScan.mjs';"]);
  assert.deepEqual(importHits('oz/src/A.js', ["import { a } from '../tools/checkScan.mjs';"]), ["import { a } from '../tools/checkScan.mjs';"]);
  assert.deepEqual(importHits('oz/index.js', ["export * from './tools/checkScan.mjs';"]), ["export * from './tools/checkScan.mjs';"]);
  const html = hits([{ path: 'index.html', text: '<!-- 責務: x -->\n<script src="./oz/tools/x.mjs"></script>\n' }], 'importの向き');
  assert.deepEqual(html, ['index.html:2']);
});

test('importの向き: 複数行の import も取り出し、from という名前の取り込みも見る', () => {
  const multi = ['import {', '  a,', '  b,', "} from '../../oz/src/Engine.js?x=1';", 'const z = 1;'];
  assert.equal(linesOf('js/scenes/A.js', makeJs(multi), 'importの向き').length, 1);
  assert.deepEqual(importHits('js/scenes/A.js', ['import {', '  a,', "} from '../../oz/index.js';"]), []);
  assert.deepEqual(importHits('js/scenes/A.js', ["import { from } from '../../oz/index.js';", "export { from } from './x.js';"]), []);
  assert.deepEqual(importHits('js/scenes/A.js', ["import { from } from '../../oz/src/C.js';"]), ["import { from } from '../../oz/src/C.js';"]);
  const noSemi = ['export { a }', "import b from '../../oz/src/C.js'"];
  assert.deepEqual(importHits('js/scenes/A.js', noSemi), ["import b from '../../oz/src/C.js'"]);
});

test('importの向き: 動的 import はクエリ付きのテンプレートだけ前までで照合し、${ を含む指定はそれ以外では取り出さない', () => {
  const bad = [
    'const a = await import(`../../oz/src/Engine.js?v=${x}`);',
    'const b = await import(`../../oz/src/Engine.js#h${x}`);',
    "const c = await import('../../oz/src/Engine.js');",
    'const d = await import(`../../oz/src/Engine.js`);',
  ];
  assert.deepEqual(importHits('js/scenes/A.js', bad), bad);
  const ok = [
    'const a = await import(`../../oz/index.js?v=${x}`);',
    'const b = await import(`./B${n}.js`);',
    'const c = await import(`?${x}`);',
    'const d = await import(name);',
    "const e = await import('../../oz/src/E.js' + x);",
    'const f = await import(`${a}/x.js`);',
  ];
  assert.deepEqual(importHits('js/scenes/A.js', ok), []);
  assert.deepEqual(importHits('oz/src/Time.js', ['const n = await import(`./Ui${n}.js`);']), []);
  assert.deepEqual(importHits('js/main.js', ['const m = await import(`../${dir}/x.js`);', 'const o = await import(`../../oz/src/${n}.js`);']), []);
  assert.deepEqual(importHits('test/a.test.js', ['const m = await import(`../oz/src/Storage.js?v=${n}`);']), []);
  assert.deepEqual(importHits('test/a.test.js', ['const m = await import(`../oz/index.js?v=${n}`);']), ['const m = await import(`../oz/index.js?v=${n}`);']);
});

test('importの向き: コメント・JSDoc の型・文字列・正規表現・別の語の中の import は取り出さない', () => {
  const body = [
    "// import x from '../../oz/src/E.js';",
    "/* import y from '../../oz/src/E.js'; */",
    "/** @type {import('../../oz/src/Scene.js').Scene} */",
    "const s = \"import x from '../../oz/src/E.js'\";",
    "const t = 'import(\"../../oz/src/E.js\")';",
    'const u = `import z from "../../oz/src/E.js"`;',
    "const r = /import q from '..\\/..\\/oz\\/src\\/E.js'/;",
    'const m = import.meta.url;',
    "const o = x.import('../../oz/src/E.js');",
    "important('../../oz/src/E.js');",
    "reimport('../../oz/src/E.js');",
    "exportable('../../oz/src/E.js');",
    "export const from = 'x';",
    'export function from2() {}',
    "const obj = { import: 'a', export: 'b' };",
  ];
  assert.deepEqual(importHits('js/scenes/A.js', body), []);
});

test('importの向き: index.html の src・href・import map が test/・tools/ を指すと違反', () => {
  const html = (lines) => hits([{ path: 'index.html', text: ['<!-- 責務: x -->', ...lines].join('\n') + '\n' }], 'importの向き');
  assert.deepEqual(html(['<script src="./test/a.js"></script>']), ['index.html:2']);
  assert.deepEqual(html(['<p>', "<link href='/tools/x.css'>"]), ['index.html:3']);
  assert.deepEqual(html(['<script src=./test/a.js></script>']), ['index.html:2']);
  assert.deepEqual(html(['<script SRC="./test/a.js"></script>']), ['index.html:2']);
  assert.deepEqual(html(['<script type="importmap">', '{"imports":{"t":"./test/z.js"}}', '</script>']), ['index.html:3']);
  assert.deepEqual(html(['<script type=importmap>', '{"imports":{"t":"./tools/z.js"}}', '</script>']), ['index.html:3']);
  assert.deepEqual(html(['<script type="importmap">', '{"imports":{"oz":"./oz/index.js","assets/":"./assets/"}}', '</script>']), []);
  assert.deepEqual(html(['<script type="module" src="./js/main.js"></script>', '<img src="assets/a.png">']), []);
  assert.deepEqual(html(['<!-- <script src="test/a.js"></script> -->', '<div data-src="test/a.js"></div>']), []);
  assert.deepEqual(html(['<script type="importmap-x">', '{"imports":{"t":"./test/z.js"}}', '</script>']), []);
  assert.deepEqual(html(['<script src="https://example.com/test/a.js"></script>', '<a href="./testing/a.html">a</a>']), []);
  assert.deepEqual(hits([{ path: 'README.md', text: '<script src="test/a.js"></script>\n' }], 'importの向き'), []);
});

test('責務の持ち主: localStorage は oz/src/Storage.js だけ。前に . があっても、コメント・文字列の中でも見分ける', () => {
  const bad = ["const a = localStorage.getItem('k');", 'const b = window.localStorage;', 'const c = x.localStorage;'];
  assert.deepEqual(ownerHits('js/scenes/x.js', bad), bad);
  assert.deepEqual(ownerHits('oz/src/Engine.js', bad), bad);
  assert.deepEqual(ownerHits('oz/src/Storage.js', bad), []);
  assert.deepEqual(ownerHits('test/Storage.test.js', bad), []);
  const ok = [
    '// localStorage',
    '/* localStorage */',
    "const a = 'localStorage';",
    'const b = "window.localStorage";',
    'const c = `localStorage`;',
    'const d = /localStorage/;',
    'const localStorageFake = 1;',
    'const $localStorage = 1;',
  ];
  assert.deepEqual(ownerHits('js/scenes/x.js', ok), []);
});

test('責務の持ち主: AudioContext の作成は oz/src/Sound.js だけ', () => {
  const bad = ['const a = new AudioContext();', 'const b = new window.AudioContext();', 'const c = new webkitAudioContext();'];
  assert.deepEqual(ownerHits('js/scenes/x.js', bad), bad);
  assert.deepEqual(ownerHits('oz/src/Assets.js', bad), bad);
  assert.deepEqual(ownerHits('oz/src/Sound.js', bad), []);
  assert.deepEqual(ownerHits('js/scenes/x.js', ['// AudioContext', "const a = 'AudioContext';", 'const MyAudioContextX = 1;']), []);
});

test('責務の持ち主: URL の読み取りは js/main.js だけ。変数の location.x は対象にしない', () => {
  const bad = [
    'const a = new URLSearchParams(x);',
    'const b = location.search;',
    'const c = location.hash;',
    'const d = location.pathname;',
    'const e = window.location.href;',
    'const f = document.URL;',
    'const g = document.documentURI;',
    'const h = self.location;',
  ];
  assert.deepEqual(ownerHits('js/scenes/x.js', bad), bad);
  assert.deepEqual(ownerHits('oz/src/Engine.js', bad), bad);
  assert.deepEqual(ownerHits('js/main.js', bad), []);
  assert.deepEqual(ownerHits('test/a.test.js', bad), []);
  const ok = ['const a = location.x;', 'const b = foo.location.search;', "const c = 'location.search';", '// location.search', 'const d = mylocation.search;'];
  assert.deepEqual(ownerHits('js/scenes/x.js', ok), []);
});

test('責務の持ち主: Storage の呼び出しは js/scenes/soundSettings.js だけ。localStorage・x.Storage・myStorage は別', () => {
  const bad = ['const a = Storage.open(x);'];
  assert.deepEqual(ownerHits('js/scenes/x.js', bad), bad);
  assert.deepEqual(ownerHits('oz/src/Engine.js', bad), bad);
  assert.deepEqual(ownerHits('js/scenes/soundSettings.js', bad), []);
  assert.deepEqual(ownerHits('js/scenes/soundTestWindow.js', bad), bad);
  assert.deepEqual(ownerHits('oz/src/Storage.js', bad), []);
  assert.deepEqual(ownerHits('oz/index.js', ["export { Storage } from './src/Storage.js';"]), []);
  const ok = ['const a = x.Storage;', 'const b = myStorage;', "const c = 'Storage';", '// Storage.open()', 'const d = Storage2;'];
  assert.deepEqual(ownerHits('js/scenes/x.js', ok), []);
  const vs = checkFiles([{ path: 'js/scenes/x.js', text: makeJs(['const a = localStorage;']) }]).filter((v) => v.rule === '責務の持ち主');
  assert.equal(vs.length, 1);
  assert.match(vs[0].message, /localStorage/);
});

test('責務の持ち主: Sound の音量への代入は soundSettings.js・soundTestWindow.js・Sound.js だけ。読み取り・比較は合格', () => {
  const bad = ['Sound.bgmVolume = 1;', 'Sound.seVolume += 2;', 'Sound.masterVolume ??= 1;', 'Sound . bgmVolume = 0;'];
  assert.deepEqual(ownerHits('js/scenes/x.js', bad), bad);
  assert.deepEqual(ownerHits('oz/src/Engine.js', ['Sound.bgmVolume = 1;']), ['Sound.bgmVolume = 1;']);
  assert.deepEqual(ownerHits('oz/src/Sound.js', bad), []);
  assert.deepEqual(ownerHits('js/scenes/soundSettings.js', bad), []);
  assert.deepEqual(ownerHits('js/scenes/soundTestWindow.js', bad), []);
  const ok = [
    'const v = Sound.bgmVolume;',
    'if (Sound.bgmVolume === 1) {}',
    'if (Sound.bgmVolume == 1) {}',
    'if (Sound.seVolume >= 1) {}',
    'if (Sound.seVolume <= 1) {}',
    'if (Sound.seVolume != 1) {}',
    'const f = () => Sound.masterVolume;',
    "const s = 'Sound.masterVolume = 1';",
    'MySound.bgmVolume = 1;',
    '// Sound.bgmVolume = 1;',
  ];
  assert.deepEqual(ownerHits('js/scenes/x.js', ok), []);
});

test('責務の持ち主: 名前の値の直書きは js/ の文字列の全体が js/names.js の値と一致したとき違反', () => {
  const names = { path: 'js/names.js', text: makeJs(["export const LAYER = { ui: 'ui', main: 'main' };", "export const KEY = { left: 'ArrowLeft' };"]) };
  const at = (body) => hits([names, { path: 'js/scenes/x.js', text: makeJs(body) }], '責務の持ち主').map((s) => s.replace('js/scenes/x.js:', ''));
  const bad = ["const a = 'ArrowLeft';", 'const b = "ui";', 'const c = `main`;', "const d = Array.from('ui');", "const e = from('ui');"];
  assert.deepEqual(at(bad), ['4', '5', '6', '7', '8']);
  assert.deepEqual(at(["const a = flag ? 'ui' : 'main';"]), ['4', '4']);
  const ok = [
    'const a = KEY.left;',
    "const b = 'ArrowLeft2';",
    "const c = 'x ui';",
    "const d = 'u' + 'i';",
    'const e = `ui${1}`;',
    'const f = String.raw`ui`;',
    "import g from 'ui';",
    "import 'main';",
    "export * from 'ui';",
    "const h = import('main');",
    "// 'ArrowLeft'",
    "const r = /'ui'/;",
  ];
  assert.deepEqual(at(ok), []);
  const other = hits([names, { path: 'oz/src/E.js', text: makeJs(["const a = 'ui';"]) }, { path: 'test/a.test.js', text: makeJs(["const a = 'ui';"]) }], '責務の持ち主');
  assert.deepEqual(other, []);
  assert.deepEqual(hits([{ path: 'js/scenes/x.js', text: makeJs(["const a = 'ui';"]) }], '責務の持ち主'), []);
  const tern = { path: 'js/names.js', text: makeJs(["export const K = flag ? 'zz' : 'yy';", "export const L = { a: 'ww' };"]) };
  const t = hits([tern, { path: 'js/scenes/x.js', text: makeJs(["const a = 'yy';", "const b = 'zz';", "const c = 'ww';"]) }], '責務の持ち主');
  assert.deepEqual(t, ['js/scenes/x.js:6']);
});

test('利用側の基礎処理: js/ の requestAnimationFrame・addEventListener・getContext は違反、oz/src/ は対象外', () => {
  const bad = [
    'requestAnimationFrame(loop);',
    "window.addEventListener('x', f);",
    "const c = canvas.getContext('2d');",
    "el.addEventListener('y', f);",
  ];
  assert.deepEqual(flagged('js/scenes/x.js', '利用側の基礎処理', bad), bad);
  assert.deepEqual(flagged('js/scenes/x.js', '時間の取得', bad), []);
  assert.deepEqual(flagged('oz/src/Input.js', '利用側の基礎処理', ["window.addEventListener('x', f);"]), []);
  assert.deepEqual(flagged('oz/src/Engine.js', '利用側の基礎処理', ["const c = canvas.getContext('2d');"]), []);
  const ok = ['// addEventListener', "const a = 'getContext';", 'const b = addEventListenerX;', 'const c = myrequestAnimationFrame;'];
  assert.deepEqual(flagged('js/scenes/x.js', '利用側の基礎処理', ok), []);
});

test('時間の取得: performance.now・Date.now・new Date()・timeStamp は GameLoop・Time だけ', () => {
  const bad = ['const a = performance.now();', 'const b = Date.now();', 'const c = new Date();', 'const d = new Date( );', 'const e = ev.timeStamp;'];
  assert.deepEqual(flagged('js/scenes/x.js', '時間の取得', bad), bad);
  assert.deepEqual(flagged('oz/src/Engine.js', '時間の取得', bad), bad);
  assert.deepEqual(flagged('oz/src/GameLoop.js', '時間の取得', bad), []);
  assert.deepEqual(flagged('oz/src/Time.js', '時間の取得', bad), []);
  assert.deepEqual(flagged('test/a.test.js', '時間の取得', bad), []);
  const ok = ['const a = new Date(0);', 'const b = myDate.now();', 'const c = Date.nowX;', "const d = 'performance.now()';", '// Date.now()', 'const e = timeStamp;'];
  assert.deepEqual(flagged('js/scenes/x.js', '時間の取得', ok), []);
});

test('時間の取得: oz/src/Today.js は new Date() だけ使える', () => {
  const dates = ['const a = new Date();', 'const b = new Date( );'];
  assert.deepEqual(flagged('oz/src/Today.js', '時間の取得', dates), []);
  const others = ['const a = performance.now();', 'const b = Date.now();', 'const c = ev.timeStamp;', 'const d = ctx.currentTime;', 'requestAnimationFrame(f);'];
  assert.deepEqual(flagged('oz/src/Today.js', '時間の取得', others), others);
  for (const path of ['oz/src/Engine.js', 'oz/src/TodayX.js', 'oz/src/sub/Today.js', 'oz/three/src/X.js', 'oz/tools/x.mjs', 'oz/index.js']) {
    assert.deepEqual(flagged(path, '時間の取得', dates), dates, path);
  }
  assert.deepEqual(flagged('oz/src/GameLoop.js', '時間の取得', dates), []);
  assert.deepEqual(flagged('oz/src/Time.js', '時間の取得', dates), []);
});

test('時間の取得: currentTime は oz/src/Sound.js だけ、requestAnimationFrame は oz/ の GameLoop・Time の外で違反', () => {
  const ct = ['const a = ctx.currentTime;', 'const b = this.ctx . currentTime;'];
  assert.deepEqual(flagged('oz/src/Sound.js', '時間の取得', ct), []);
  assert.deepEqual(flagged('oz/src/Engine.js', '時間の取得', ct), ct);
  assert.deepEqual(flagged('js/scenes/x.js', '時間の取得', ct), ct);
  assert.deepEqual(flagged('js/scenes/x.js', '時間の取得', ['const a = currentTime;', 'const b = x.currentTimeX;']), []);
  const raf = ['requestAnimationFrame(loop);'];
  assert.deepEqual(flagged('oz/src/Engine.js', '時間の取得', raf), raf);
  assert.deepEqual(flagged('oz/src/GameLoop.js', '時間の取得', raf), []);
  assert.deepEqual(flagged('oz/src/Time.js', '時間の取得', raf), []);
  assert.deepEqual(flagged('js/scenes/x.js', '時間の取得', raf), []);
});

test('windowへの追加: window.名前 や window[…] への代入・Object.assign(window, …) は違反、比較・this.window は合格', () => {
  const bad = [
    'window.foo = 1;',
    'window.foo += 1;',
    'window.foo ??= 1;',
    "window['a'] = 1;",
    'Object.assign(window, {});',
    "Object.defineProperty(window, 'x', {});",
    'Object.defineProperties(window, {});',
  ];
  assert.deepEqual(flagged('js/scenes/x.js', 'windowへの追加', bad), bad);
  assert.deepEqual(flagged('oz/src/Engine.js', 'windowへの追加', bad), bad);
  assert.deepEqual(flagged('test/a.test.js', 'windowへの追加', bad), []);
  const ok = [
    'const a = window.foo === 1;',
    'const b = window.foo == 1;',
    'this.window.x = 1;',
    'a.window.x = 1;',
    'mywindow.x = 1;',
    'if (window.foo >= 1) {}',
    "const c = 'window.foo = 1';",
    '// window.foo = 1;',
    'const d = window.innerWidth;',
  ];
  assert.deepEqual(flagged('js/scenes/x.js', 'windowへの追加', ok), []);
});

test('エンジンのDOM操作: oz/ の appendChild・innerHTML・document.body などは違反、js/ と canvas の作成は対象外', () => {
  const bad = [
    'el.appendChild(a);',
    'el.insertBefore(a, b);',
    'el.replaceChild(a, b);',
    "el.insertAdjacentHTML('x', y);",
    'el.innerHTML = 1;',
    'el.outerHTML = 1;',
    'document.body.x = 1;',
    "document.write('x');",
    "document.writeln('x');",
  ];
  assert.deepEqual(flagged('oz/src/Engine.js', 'エンジンのDOM操作', bad), bad);
  assert.deepEqual(flagged('js/scenes/x.js', 'エンジンのDOM操作', bad), []);
  assert.deepEqual(flagged('test/a.test.js', 'エンジンのDOM操作', bad), []);
  const ok = ["const c = document.createElement('canvas');", 'const a = el.innerHTMLFake;', '// el.appendChild(a);', "const s = 'el.innerHTML';"];
  assert.deepEqual(flagged('oz/src/Engine.js', 'エンジンのDOM操作', ok), []);
});

test('テストのグローバル: test/ の globalThis.名前 への代入は違反、globalThis.window・比較は合格', () => {
  const bad = ['globalThis.foo = 1;', 'globalThis.bar ||= 1;', 'globalThis.windowX = 1;'];
  assert.deepEqual(flagged('test/a.test.js', 'テストのグローバル', bad), bad);
  assert.deepEqual(flagged('js/scenes/x.js', 'テストのグローバル', bad), []);
  const ok = ['globalThis.window = {};', 'const a = globalThis.foo === 1;', '// globalThis.foo = 1;', "const s = 'globalThis.foo = 1';", 'const b = globalThis.foo;'];
  assert.deepEqual(flagged('test/a.test.js', 'テストのグローバル', ok), []);
});

test('語の検査: 前に . がある window.localStorage・canvas.getContext も違反、コメント・文字列・正規表現・タグ付きテンプレートの語は使っていることにしない', () => {
  assert.deepEqual(ownerHits('js/a.js', ['const s = window.localStorage;']), ['const s = window.localStorage;']);
  assert.deepEqual(flagged('js/a.js', '利用側の基礎処理', ["const c = canvas.getContext('2d');"]), ["const c = canvas.getContext('2d');"]);
  const quiet = [
    '// localStorage addEventListener Date.now() window.foo = 1;',
    '/* location.search Storage.open() */',
    'const a = "localStorage getContext performance.now()";',
    'const b = `AudioContext window.foo = 1`;',
    'const c = /localStorage|getContext/;',
    'const d = String.raw`localStorage`;',
    'const e = flag ? "localStorage" : "getContext";',
  ];
  const all = checkFiles([{ path: 'js/a.js', text: makeJs(quiet) }]).filter((v) => v.rule !== 'ドキュメントコメント');
  assert.deepEqual(all, []);
  const quietOz = checkFiles([{ path: 'oz/src/Engine.js', text: makeJs(quiet) }]).filter((v) => v.rule !== 'ドキュメントコメント');
  assert.deepEqual(quietOz, []);
});

test('import の向き・語の検査: CRLF・CR・BOM の入力でも結果と行番号が変わらない', () => {
  const body = [
    "import { E } from '../../oz/src/Engine.js';",
    'const a = window.localStorage;',
    'window.foo = 1;',
    "const n = 'ok';",
    'const t = performance.now();',
  ];
  const lf = makeJs(body);
  const expected = checkFiles([{ path: 'js/scenes/x.js', text: lf }]).filter((v) => v.rule !== 'ドキュメントコメント');
  assert.deepEqual(expected.map((v) => `${v.rule}:${v.line}`), ['importの向き:4', '責務の持ち主:5', 'windowへの追加:6', '時間の取得:8']);
  for (const text of [lf.replace(/\n/g, '\r\n'), lf.replace(/\n/g, '\r'), '\uFEFF' + lf, '\uFEFF' + lf.replace(/\n/g, '\r\n')]) {
    const actual = checkFiles([{ path: 'js/scenes/x.js', text }]).filter((v) => v.rule !== 'ドキュメントコメント');
    assert.deepEqual(actual, expected);
  }
  const form = formatViolation(expected[1]);
  assert.match(form, /^js\/scenes\/x\.js:5 責務の持ち主: [^\n]+$/);
});

test('importの向き: エンジン本体（oz/index.js・oz/src/）は Three.js と oz/three/ を import できない', () => {
  const bad = [
    "import * as T from 'three';",
    "import { Layer3D } from 'oz/three';",
    "import { Layer3D } from '../three/index.js';",
    "import { Layer3D } from '../three/src/Layer3D.js';",
    "import * as T from '../three/vendor/three.module.js';",
    "const t = await import('three');",
  ];
  assert.deepEqual(importHits('oz/src/Engine.js', bad), bad);
  assert.deepEqual(importHits('oz/src/Time.js', bad), bad);
  assert.deepEqual(importHits('oz/index.js', ["export { Layer3D } from './three/index.js';"]), ["export { Layer3D } from './three/index.js';"]);
  assert.deepEqual(importHits('oz/src/Engine.js', ["import { lockLayer3D } from './Layer3DSlot.js';"]), []);
});

test('importの向き・入口の再export: 3D の入口 oz/three/index.js は oz/three/src/ だけに向け、再exportだけを書く', () => {
  assert.deepEqual(importHits('oz/three/index.js', ["export { Layer3D } from './src/Layer3D.js';"]), []);
  const bad = ["export { Engine } from '../src/Engine.js';", "export * from 'three';"];
  assert.deepEqual(importHits('oz/three/index.js', bad), bad);
  const withConst = ["export { Layer3D } from './src/Layer3D.js';", 'const x = 1;'];
  assert.deepEqual(linesOf('oz/three/index.js', makeJs(withConst), '入口の再export'), [lineAt(withConst, 'const x = 1;')]);
  assert.deepEqual(linesOf('oz/three/src/A.js', makeJs(['const x = 1;']), '入口の再export'), []);
});

test('importの向き: 3D の部分（oz/three/src/）は three・同じフォルダ・同梱の three.module.js・登録の置き場だけを import してよい', () => {
  const ok = [
    "import * as T from 'three';",
    "import { x } from '../vendor/three.module.js';",
    "import { B } from './B.js';",
    "import { registerLayer3D } from '../../src/Layer3DSlot.js';",
  ];
  assert.deepEqual(importHits('oz/three/src/A.js', ok), []);
  const bad = [
    "import { Engine } from '../../src/Engine.js';",
    "import { Engine } from 'oz';",
    "import * as C from '../vendor/three.core.js';",
    "import { Layer3D } from '../index.js';",
  ];
  assert.deepEqual(importHits('oz/three/src/A.js', bad), bad);
});

test('importの向き: 利用側（js/）は oz/three だけを import してよく、three・oz/three/src/・同梱のファイルは違反', () => {
  assert.deepEqual(importHits('js/A.js', ["import { Layer3D } from 'oz/three';"]), []);
  const bad = [
    "import * as T from 'three';",
    "import { Layer3D } from '../oz/three/src/Layer3D.js';",
    "import * as T from '../oz/three/vendor/three.module.js';",
  ];
  assert.deepEqual(importHits('js/A.js', bad), bad);
});

test('importの向き: test/ は oz/three/src/ を相対パスで import してよい', () => {
  assert.deepEqual(importHits('test/a.test.js', ["import { mapToWorld } from '../oz/three/src/Layer3DCoords.js';"]), []);
  assert.deepEqual(importHits('test/a.test.js', ["import { Layer3D } from '../oz/three/index.js';"]), ["import { Layer3D } from '../oz/three/index.js';"]);
});

test('検査の対象から外す: oz/three/vendor/ は渡されても検査せず、同じ中身を oz/three/src/ に置くと違反が出る', () => {
  const text = [
    'export function f() { return performance.now(); }',
    'requestAnimationFrame(f);',
    '',
  ].join('\n');
  assert.deepEqual(checkFiles([{ path: 'oz/three/vendor/three.module.js', text }]), []);
  assert.deepEqual(checkFiles([{ path: 'oz\\three\\vendor\\three.core.js', text }]), []);
  const rules = new Set(checkFiles([{ path: 'oz/three/src/A.js', text }]).map((v) => v.rule));
  assert.ok(rules.has('責務定義'));
  assert.ok(rules.has('ドキュメントコメント'));
  assert.ok(rules.has('時間の取得'));
});

test('three.html: 1行目の責務定義で合格し、DOCTYPE が先だと違反。参照先の向きも index.html と同じに検査する', () => {
  const html = (text) => hits([{ path: 'three.html', text }], '責務定義');
  assert.deepEqual(html('<!-- 責務: a -->\n<!DOCTYPE html>\n'), []);
  assert.deepEqual(html('<!DOCTYPE html>\n<!-- 責務: a -->\n'), ['three.html:1']);
  const refs = hits([{ path: 'three.html', text: '<!-- 責務: x -->\n<script src="./test/a.js"></script>\n' }], 'importの向き');
  assert.deepEqual(refs, ['three.html:2']);
});

test('sound.html: 1行目の責務定義で合格し、DOCTYPE が先だと違反。test/ への参照は違反', () => {
  const html = (text) => hits([{ path: 'sound.html', text }], '責務定義');
  assert.deepEqual(html('<!-- 責務: a -->\n<!DOCTYPE html>\n'), []);
  assert.deepEqual(html('<!DOCTYPE html>\n<!-- 責務: a -->\n'), ['sound.html:1']);
  const refs = hits([{ path: 'sound.html', text: '<!-- 責務: x -->\n<script src="./test/a.js"></script>\n' }], 'importの向き');
  assert.deepEqual(refs, ['sound.html:2']);
});
