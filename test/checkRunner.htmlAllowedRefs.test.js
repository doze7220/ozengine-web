/**
 * 責務: oz/tools/checkRunner.mjs の checkFiles と defineRules を通して、表の項目 HTML_ALLOWED_REFS（ルートの HTML の入口が参照してよい先の照合）を確かめる自動テスト。
 * 表はテストの中で作り、入力は { path, text } の配列で渡す（ファイルは書かない）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkFiles, defineRules } from '../oz/tools/checkRunner.mjs';

/** 基本の参照してよい先の一覧。 */
const ALLOWED = ['js/**', 'assets/**', 'oz/index.js', 'oz/three/index.js', 'oz/three/vendor/**'];

/**
 * 表を作る（入力の HTML は `page.html`）。
 * @param {Object} [extra] 足す・上書きする項目
 * @returns {Object} 凍結した表
 */
function table(extra = {}) {
  return defineRules({ SOURCE_ROOTS: ['src'], SOURCE_EXTENSIONS: ['.js'], HTML_FILES: ['page.html'], HTML_ALLOWED_REFS: ALLOWED, ...extra });
}

/**
 * `page.html` の検査結果（違反の一覧）を返す。
 * @param {string} text HTML の中身
 * @param {Object} rules 表
 * @returns {import('../oz/tools/checkScan.mjs').Violation[]} 違反
 */
function run(text, rules = table()) {
  return checkFiles([{ path: 'page.html', text }], rules);
}

test('合格: 一覧に合う参照先と import map（/ で終わる値を含む）は違反にならない', () => {
  assert.deepEqual(run('<script type="module" src="./js/main.js"></script>\n'), []);
  assert.deepEqual(run('<link rel="icon" href="./assets/icon/a.png">\n'), []);
  const map = '{"imports":{"oz":"./oz/index.js","oz/three":"./oz/three/index.js","three":"./oz/three/vendor/three.module.js","assets/":"./assets/"}}';
  assert.deepEqual(run(`<script type="importmap">${map}</script>\n`), []);
  const page = [
    '<!doctype html>',
    '<link rel="icon" href="./assets/icon/a.png">',
    `<script type="importmap">${map}</script>`,
    '<script type="module" src="./js/main.js"></script>',
  ].join('\n');
  assert.deepEqual(run(page), []);
});

test('違反: 一覧のどれにも合わない参照先は1件ずつ違反になり、中身に値・そろえたパス・一覧が出る', () => {
  const cases = [
    ['<script src="./other/x.js"></script>\n', './other/x.js', 'other/x.js'],
    ['<link href="./style.css">\n', './style.css', 'style.css'],
    ['<script src="../outside/x.js"></script>\n', '../outside/x.js', '../outside/x.js'],
    ['<script type="importmap">{"imports":{"x":"./other/x.js"}}</script>\n', './other/x.js', 'other/x.js'],
    ['<script type="importmap">{"imports":{"lib/":"./lib/"}}</script>\n', './lib/', 'lib/'],
  ];
  for (const [text, value, ref] of cases) {
    const v = run(text);
    assert.equal(v.length, 1, text);
    assert.equal(v[0].rule, 'importの向き');
    assert.equal(v[0].line, 1);
    assert.ok(v[0].message.includes(`'${value}'`), v[0].message);
    assert.ok(v[0].message.includes(`（${ref}）`), v[0].message);
    assert.ok(v[0].message.includes(ALLOWED.join('・')), v[0].message);
  }
});

test('見ない: URL・コメントの中・# だけ・空の値は、一覧に無くても違反にならない', () => {
  const texts = [
    '<link rel="stylesheet" href="https://example.com/a.css">\n',
    '<script src="//cdn.example.com/a.js"></script>\n',
    '<link href="data:image/png;base64,AA">\n',
    '<!-- <script src="./other/x.js"></script> -->\n',
    '<a href="#top">a</a>\n',
    '<a href="#">a</a>\n',
    '<script src=""></script>\n',
  ];
  for (const text of texts) assert.deepEqual(run(text), [], text);
});

test('空の一覧: 見る参照先は違反になり、中身の一覧が なし', () => {
  const v = run('<script src="./js/main.js"></script>\n', table({ HTML_ALLOWED_REFS: [] }));
  assert.equal(v.length, 1);
  assert.ok(v[0].message.includes('（なし）'), v[0].message);
});

test('両方を書いたとき: 参照してはいけない先が優先され、違反は1件だけ', () => {
  const rules = table({ HTML_FORBIDDEN_REFS: ['js/secret/**'], HTML_ALLOWED_REFS: ['js/**'] });
  const a = run('<script src="./js/secret/a.js"></script>\n', rules);
  assert.equal(a.length, 1);
  assert.ok(a[0].message.includes('参照してはいけない範囲'), a[0].message);
  const b = run('<script src="./other/x.js"></script>\n', rules);
  assert.equal(b.length, 1);
  assert.ok(b[0].message.includes('参照してよい先'), b[0].message);
});

test('項目を書かない表: HTML_FORBIDDEN_REFS だけの表・どちらも無い表では、一覧の外の参照先は違反にならない', () => {
  const text = '<script src="./other/x.js"></script>\n';
  const only = defineRules({ SOURCE_ROOTS: ['src'], SOURCE_EXTENSIONS: ['.js'], HTML_FILES: ['page.html'], HTML_FORBIDDEN_REFS: ['js/secret/**'] });
  const none = defineRules({ SOURCE_ROOTS: ['src'], SOURCE_EXTENSIONS: ['.js'], HTML_FILES: ['page.html'] });
  assert.deepEqual(run(text, only), []);
  assert.deepEqual(run(text, none), []);
});

test('表の検査: HTML_ALLOWED_REFS を書いた表で checkFiles が Error を投げない', () => {
  assert.doesNotThrow(() => run('<p>x</p>\n'));
});
