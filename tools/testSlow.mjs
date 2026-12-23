/**
 * 責務: 自動テストのうち遅いもの（ふだんの `node --test` では省くもの）を、組に分けて別々のプロセスで同時に動かし、漏れなく全部通ったかを出す。
 * 使い方はリポジトリのルートで `node tools/testSlow.mjs`（引数なし。合格なら終了コード 0）。ゲームには写さない。
 */
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** 動かすテストファイル（リポジトリのルートからのパス）。各ファイルは環境変数 OZ_SLOW_TESTS=k/N で k 組目だけを動かす。 */
const TEST_FILES = ['test/updateGame.test.js', 'test/updateSound.test.js'];

/** 組の数（同時に動かすプロセスの数）。 */
const GROUP_COUNT = 6;

/** このリポジトリのルート。 */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * 1つの組を `node --test` で動かし、終わるまで待つ。
 * @param {string} file テストファイル
 * @param {number} index 組の番号（1 始まり）
 * @returns {Promise<{code: number|null, output: string}>} 終了コードと、標準出力・標準エラーを合わせた出力
 */
function runGroup(file, index) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ['--test', '--test-reporter=tap', file], {
      cwd: ROOT, env: { ...process.env, OZ_SLOW_TESTS: `${index}/${GROUP_COUNT}` }, windowsHide: true,
    });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) {
      stream.setEncoding('utf8');
      stream.on('data', (text) => { output += text; });
    }
    child.on('error', (error) => { output += `${error.message}\n`; });
    child.on('close', (code) => resolve({ code, output }));
  });
}

/**
 * TAP の出力の末尾にある件数を読み取る。
 * @param {string} output `node --test` の出力
 * @returns {{tests: number, pass: number, fail: number}|null} 全件数・合格・失敗の件数（1つでも読めなければ null）
 */
function readCounts(output) {
  const counts = {};
  for (const key of ['tests', 'pass', 'fail']) {
    const found = [...output.matchAll(new RegExp(`^# ${key} (\\d+)\\r?$`, 'gm'))].at(-1);
    if (!found) return null;
    counts[key] = Number(found[1]);
  }
  return counts;
}

/**
 * 1つのテストファイルを全部の組で動かし、組ごとの結果と漏れを出す。
 * @param {string} file テストファイル
 * @returns {Promise<{ran: number, fail: number, ok: boolean}>} 動かした件数、失敗の件数、合格か
 */
async function runFile(file) {
  const indexes = Array.from({ length: GROUP_COUNT }, (_, i) => i + 1);
  const results = await Promise.all(indexes.map((index) => runGroup(file, index)));
  const totals = new Set();
  let ran = 0;
  let fail = 0;
  let ok = true;
  results.forEach(({ code, output }, i) => {
    const counts = readCounts(output);
    const label = `${file} ${i + 1}/${GROUP_COUNT}`;
    console.log(counts ? `${label}: 合格 ${counts.pass} 件、失敗 ${counts.fail} 件` : `${label}: 件数を読み取れない`);
    if (counts) {
      totals.add(counts.tests);
      ran += counts.pass + counts.fail;
      fail += counts.fail;
    }
    if (code !== 0 || !counts || counts.fail > 0) {
      ok = false;
      console.log(output.trimEnd());
    }
  });
  if (totals.size !== 1 || !totals.has(ran)) {
    ok = false;
    console.log(`${file}: テストの漏れがある（全件数 ${[...totals].join('・') || '不明'}、動かした件数 ${ran}）`);
  }
  return { ran, fail, ok };
}

let ran = 0;
let fail = 0;
let ok = true;
for (const file of TEST_FILES) {
  const result = await runFile(file);
  ran += result.ran;
  fail += result.fail;
  ok &&= result.ok;
}
console.log(`結果: ${ok ? '合格' : '失敗'}（動かした ${ran} 件、fail ${fail}）`);
process.exitCode = ok ? 0 : 1;
