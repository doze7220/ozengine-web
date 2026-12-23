/**
 * 責務: tools/checkRepo.mjs の表 REPO_RULES（ozengine-web だけの決まり）の自動テスト。
 * js/ に自動テストの置き場以外を当てないこと、oz/tools/・音源（oz/src/Chip*.js）・音だけの入口（oz/sound.js）の決まりを文字列の入力だけで確かめる。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkFiles } from '../tools/checkRepo.mjs';

/**
 * 正しい責務定義（3行）を先頭に付けた JS の文字列を作る。
 * @param {string[]} body 責務定義の次の行から並べる本文の行
 * @returns {string} JS のソースの文字列
 */
function makeJs(body) {
  return ['/**', ' * 責務: テスト用の入力。', ' */', ...body].join('\n') + '\n';
}

/**
 * 検査の結果を `パス:行 決まりの名前` の文字列の配列にする。
 * @param {{ path: string, text: string }[]} files 入力
 * @returns {string[]} 結果の並びのまま
 */
function run(files) {
  return checkFiles(files).map((v) => `${v.path}:${v.line} ${v.rule}`);
}

test('checkRepo: js/ には自動テストの置き場の検査だけを当てる', () => {
  const body = [
    "import { x } from '../oz/src/Time.js';",
    'localStorage.getItem("a");',
    'requestAnimationFrame(f);',
    'const d = Date.now();',
    'window.foo = 1;',
  ];
  assert.deepEqual(run([{ path: 'js/a.js', text: body.join('\n') + '\n' }]), []);
  const placed = run([{ path: 'js/a.test.js', text: makeJs([]) }]);
  assert.equal(placed.length, 1);
  assert.match(placed[0], /^js\/a\.test\.js:/);
});

test('checkRepo: oz/tools/ は oz/tools/ と node: だけを import してよい', () => {
  const ok = makeJs(["import { a } from './checkScan.mjs';", "import { b } from 'node:path';"]);
  assert.deepEqual(run([{ path: 'oz/tools/x.mjs', text: ok }]), []);
  const ng = makeJs(["import { a } from '../src/Time.js';", "import { b } from '../../tools/checkRepo.mjs';", "import { c } from '../index.js';"]);
  assert.deepEqual(run([{ path: 'oz/tools/x.mjs', text: ng }]), [
    'oz/tools/x.mjs:4 importの向き',
    'oz/tools/x.mjs:5 importの向き',
    'oz/tools/x.mjs:6 importの向き',
  ]);
});

test('checkRepo: tools/ と test/ は oz/tools/ を import してよい', () => {
  const text = makeJs(["import { a } from '../oz/tools/checkRunner.mjs';"]);
  assert.deepEqual(run([{ path: 'tools/x.mjs', text }, { path: 'test/x.test.js', text }]), []);
});

test('checkRepo: oz/ の本体は oz/tools/ を import できない', () => {
  const text = makeJs(["import { a } from '../tools/checkRunner.mjs';"]);
  assert.deepEqual(run([{ path: 'oz/src/Time.js', text }]), ['oz/src/Time.js:4 importの向き']);
});

test('checkRepo: 音源（Chip*.js）は音源どうしだけを import でき、Assets.js は音源と Sound.js を import できる', () => {
  const chip = makeJs(["import { a } from './ChipFormat.js';"]);
  assert.deepEqual(run([{ path: 'oz/src/Assets.js', text: chip }, { path: 'oz/src/ChipSynth.js', text: chip }]), []);
  const cases = [
    ['oz/src/ChipSynth.js', './Sound.js'],
    ['oz/src/Time.js', './ChipFormat.js'],
    ['oz/src/Assets.js', './Time.js'],
  ];
  for (const [path, from] of cases) {
    const text = makeJs([`import { a } from '${from}';`]);
    assert.deepEqual(run([{ path, text }]), [`${path}:4 importの向き`]);
  }
});

test('checkRepo: oz/sound.js は Assets.js と Sound.js の再export だけができる', () => {
  const ok = makeJs(["export { Assets } from './src/Assets.js';", "export { Sound } from './src/Sound.js';"]);
  assert.deepEqual(run([{ path: 'oz/sound.js', text: ok }]), []);
  const other = makeJs(["export { Time } from './src/Time.js';"]);
  assert.deepEqual(run([{ path: 'oz/sound.js', text: other }]), ['oz/sound.js:4 importの向き']);
  const extra = makeJs(["export { Sound } from './src/Sound.js';", 'const a = 1;']);
  assert.ok(run([{ path: 'oz/sound.js', text: extra }]).includes('oz/sound.js:5 入口の再export'));
});
