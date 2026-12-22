/**
 * 責務: tools/check.mjs（土台の検査）の checkFiles だけで、js/ の決まり（標準の決まりと土台の決まり）が当たり、oz/ には何も当てないことの自動テスト。
 * 文字列の入力だけで確かめる。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkFiles } from '../tools/check.mjs';

/**
 * 正しい責務定義（3行）を先頭に付けた JS の文字列を作る（本文の最初の行は4行目）。
 * @param {string[]} body 責務定義の次の行から並べる本文の行
 * @returns {string} JS のソースの文字列
 */
function makeJs(body) {
  return ['/**', ' * 責務: テスト用の入力。', ' */', ...body].join('\n') + '\n';
}

/**
 * js/ の1つのファイルを検査し、違反の決まりの名前を並べる。
 * @param {string} path ファイルのパス
 * @param {string[]} body 本文の行
 * @returns {string[]} 決まりの名前の並び
 */
function rulesOf(path, body) {
  return checkFiles([{ path, text: makeJs(body) }]).map((v) => v.rule);
}

test('土台の検査: js/ の標準の決まり（語・oz/src/ の import）が出る', () => {
  assert.deepEqual(rulesOf('js/a.js', ['localStorage.getItem("a");']), ['責務の持ち主']);
  assert.deepEqual(rulesOf('js/a.js', ['requestAnimationFrame(f);']), ['利用側の基礎処理']);
  assert.deepEqual(rulesOf('js/a.js', ['const d = Date.now();']), ['時間の取得']);
  assert.deepEqual(rulesOf('js/a.js', ['window.foo = 1;']), ['windowへの追加']);
  assert.deepEqual(rulesOf('js/a.js', ["import { a } from '../oz/src/Time.js';"]), ['importの向き']);
  assert.deepEqual(rulesOf('js/a.js', ["import { a } from 'oz';"]), []);
});

test('土台の検査: URL・Storage・音量は持ち主のファイルだけ', () => {
  assert.deepEqual(rulesOf('js/a.js', ['const q = new URLSearchParams(s);']), ['責務の持ち主']);
  assert.deepEqual(rulesOf('js/main.js', ['const q = new URLSearchParams(s);']), []);
  assert.deepEqual(rulesOf('js/a.js', ['Storage.load();']), ['責務の持ち主']);
  assert.deepEqual(rulesOf('js/scenes/soundSettings.js', ['Storage.load();']), []);
  assert.deepEqual(rulesOf('js/a.js', ['Sound.masterVolume = 1;']), ['責務の持ち主']);
  assert.deepEqual(rulesOf('js/scenes/soundSettings.js', ['Sound.masterVolume = 1;']), []);
  assert.deepEqual(rulesOf('js/scenes/soundTestWindow.js', ['Sound.masterVolume = 1;']), []);
  assert.deepEqual(rulesOf('js/scenes/soundTestWindow.js', ['Storage.load();']), ['責務の持ち主']);
});

test('土台の検査: 名前の値の直書きとサンプルの目印', () => {
  const names = { path: 'js/names.js', text: makeJs(["export const SCENE = Object.freeze({ title: 'title' });"]) };
  const user = { path: 'js/a.js', text: makeJs(["const s = 'title';"]) };
  assert.deepEqual(checkFiles([names, user]).map((v) => `${v.path}:${v.rule}`), ['js/a.js:責務の持ち主']);
  const marker = { path: 'js/b.js', text: makeJs(['/* ozengine sample: begin */', 'const a = 1;']) };
  assert.deepEqual(checkFiles([marker]).map((v) => v.rule), ['サンプルの目印']);
});

test('土台の検査: oz/・test/・tools/ のファイルには何も当てない', () => {
  const bad = makeJs(['localStorage.getItem("a");', 'window.foo = 1;', "import { a } from '../src/Time.js';"]);
  const files = ['oz/src/A.js', 'oz/tools/a.mjs', 'test/a.test.js', 'tools/a.mjs'].map((path) => ({ path, text: bad }));
  assert.deepEqual(checkFiles(files), []);
});
