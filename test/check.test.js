/**
 * 責務: tools/check.mjs（checkFiles・formatViolation）の自動テスト。書き方と置き場・開発資料の検査を、文字列の入力だけで確かめる。
 * ファイルは書かず、入力は { path, text } の配列で渡す。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkFiles, formatViolation } from '../tools/check.mjs';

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
