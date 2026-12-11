/**
 * 責務: oz/tools/checkRunner.mjs の checkFiles と defineRules を通して、表の項目 FORBIDDEN_LITERALS（文字列リテラルの中身の全体を見る検査）を確かめる自動テスト。
 * 表はテストの中で作り、入力は { path, text } の配列で渡す（ファイルは書かない）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkFiles, defineRules } from '../oz/tools/checkRunner.mjs';

/**
 * FORBIDDEN_LITERALS の1行を作る（範囲は `src/**`、許す場所は `src/keys.js`）。
 * @param {RegExp[]} patterns 当てる式
 * @param {Object} [extra] 上書きする項目
 * @returns {Object} 表の行
 */
function row(patterns, extra = {}) {
  return { rule: '責務の持ち主', scope: ['src/**'], allowedIn: ['src/keys.js'], patterns, message: 'キーの値は keys だけが持ちます', ...extra };
}

/**
 * 表を作る（`FORBIDDEN_LITERALS` と、足す項目）。
 * @param {Object[]} literals FORBIDDEN_LITERALS の行
 * @param {Object} [extra] 足す項目
 * @returns {Object} 凍結した表
 */
function table(literals, extra = {}) {
  return defineRules({ SOURCE_ROOTS: ['src', 'lib'], SOURCE_EXTENSIONS: ['.js'], FORBIDDEN_LITERALS: literals, ...extra });
}

/**
 * 1つのファイルの検査結果を、違反の行番号の配列にする。
 * @param {string} text ファイルの中身
 * @param {Object} rules 表
 * @param {string} [path] ファイルのパス
 * @returns {number[]} 違反の行番号
 */
function lines(text, rules, path = 'src/a.js') {
  return checkFiles([{ path, text }], rules).map((v) => v.line);
}

test('範囲: scope の中だけ見て、allowedIn と scope の外は見ない', () => {
  const rules = table([row([/Key[A-Z]/])]);
  assert.deepEqual(lines("const a = 'KeyA';\n", rules, 'src/a.js'), [1]);
  assert.deepEqual(lines("const a = 'KeyA';\n", rules, 'src/keys.js'), []);
  assert.deepEqual(lines("const a = 'KeyA';\n", rules, 'lib/b.js'), []);
});

test('全体の一致: 一部だけが合う文字列は違反にならず、^ $ の有無で結果が同じ', () => {
  const text = "const a = 'MyKeyAB';\nconst b = 'KeyAB';\nconst c = 'xKeyA';\nconst d = 'KeyA';\n";
  assert.deepEqual(lines(text, table([row([/Key[A-Z]/])])), [4]);
  assert.deepEqual(lines(text, table([row([/^Key[A-Z]$/])])), [4]);
  assert.deepEqual(lines("const a = 'SpaceX';\nconst b = 'Space';\nconst c = 'KeyA';\n", table([row([/Space|Key[A-Z]/])])), [2, 3]);
  assert.deepEqual(lines("const a = 'KeyA';\n", table([row([/keya/i])])), [1]);
});

test('見る文字列リテラル: 引用符・テンプレートは違反、それ以外は違反にならない', () => {
  const rules = table([row([/Key[A-Z]/])]);
  assert.deepEqual(lines("const a = 'KeyA';\nconst b = \"KeyA\";\nconst c = `KeyA`;\n", rules), [1, 2, 3]);
  const quiet = [
    'const a = `Key${x}`;',
    'const b = tag`KeyA`;',
    "// 'KeyA'",
    '/* "KeyA" */',
    'const c = /KeyA/;',
    "import x from 'KeyA';",
    "const d = import('KeyA');",
    "export * from 'KeyA';",
    "import d from './d.json' with { type: 'KeyA' };",
    "const e = '';",
    "const f = '\\x4beyA';",
    "const g = 'Key' + 'A';",
  ].join('\n') + '\n';
  assert.deepEqual(lines(quiet, rules), []);
});

test('g・y の旗の式でも、2回呼んで結果が同じで lastIndex が変わらない', () => {
  const g = /Key[A-Z]/g;
  const y = /Key[A-Z]/y;
  const rules = table([row([g]), row([y], { rule: '別の決まり' })]);
  const files = [{ path: 'src/a.js', text: "const a = 'KeyA';\nconst b = 'KeyB';\n" }];
  const first = checkFiles(files, rules);
  const second = checkFiles(files, rules);
  assert.deepEqual(second, first);
  assert.equal(first.length, 4);
  assert.equal(g.lastIndex, 0);
  assert.equal(y.lastIndex, 0);
});

test('違反の中身: rule・message の形、patterns の複数が合っても1件', () => {
  const rules = table([row([/Key[A-Z]/, /KeyA/, /^KeyA$/])]);
  const out = checkFiles([{ path: 'src/a.js', text: "const a = 'KeyA';\n" }], rules);
  assert.equal(out.length, 1);
  assert.equal(out[0].rule, '責務の持ち主');
  assert.equal(out[0].message, 'キーの値は keys だけが持ちます: "KeyA"');
  assert.equal(out[0].path, 'src/a.js');
});

test('NAMES との重なり: 同じ行に2件、NAMES に無い値は FORBIDDEN_LITERALS の1件だけ', () => {
  const rules = table([row([/Key[A-Z]/], { allowedIn: ['src/names.js'] })], {
    NAMES: { file: 'src/names.js', scope: ['src/**'], rule: '名前の値', allowLiterals: [] },
  });
  const files = [
    { path: 'src/names.js', text: "export const N = { a: 'KeyA' };\n" },
    { path: 'src/a.js', text: "const x = 'KeyA';\nconst y = 'KeyZ';\n" },
  ];
  const out = checkFiles(files, rules).map((v) => `${v.path}:${v.line} ${v.rule}`);
  assert.deepEqual(out, ['src/a.js:1 責務の持ち主', 'src/a.js:1 名前の値', 'src/a.js:2 責務の持ち主']);
});

test('表の検査: FORBIDDEN_LITERALS を書いた表で checkFiles が Error を投げない', () => {
  assert.doesNotThrow(() => checkFiles([], table([row([/Key[A-Z]/])])));
});

test('違反の並びはパス・行の順', () => {
  const rules = table([row([/Key[A-Z]/])]);
  const files = [
    { path: 'src/b.js', text: "const a = 1;\nconst b = 'KeyB';\n" },
    { path: 'src/a.js', text: "const a = 'KeyA';\nconst b = 1;\nconst c = 'KeyC';\n" },
  ];
  assert.deepEqual(checkFiles(files, rules).map((v) => `${v.path}:${v.line}`), ['src/a.js:1', 'src/a.js:3', 'src/b.js:2']);
});
