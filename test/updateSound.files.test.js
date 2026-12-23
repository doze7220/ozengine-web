/**
 * 責務: tools/updateSound.mjs の写すファイルの一覧（SOUND_FILES）が、oz/ の中身と合っていることの自動テスト。
 * oz/ のファイルはデータとして読むだけで、import しない。git は使わない。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractImports, resolveSpecifier } from '../oz/tools/checkDeps.mjs';
import { scanJs } from '../oz/tools/checkScan.mjs';
import { SOUND_FILES } from '../tools/updateSound.mjs';

/** このリポジトリのルート。 */
const REPO = fileURLToPath(new URL('../', import.meta.url));

/** 一覧を直す場所（失敗のメッセージに添える）。 */
const FIX = 'tools/updateSound.mjs の SOUND_FILES を直す';

/**
 * ファイルが実在するかを返す。
 * @param {string} path リポジトリのルートからの相対パス
 * @returns {boolean} 通常のファイルなら true
 */
function isFile(path) {
  const full = join(REPO, path);
  return existsSync(full) && statSync(full).isFile();
}

/**
 * oz/sound.js から import を最後までたどる。
 * @returns {{files: string[], problems: string[]}} 届くファイル（oz/ からの相対パス）と、解決できない指定
 */
function reachable() {
  const seen = new Set(['oz/sound.js']);
  const problems = [];
  for (const path of seen) {
    const text = readFileSync(join(REPO, path), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    for (const { specifier, line } of extractImports({ path, text }, scanJs(text))) {
      const target = resolveSpecifier(path, specifier, {});
      if (target?.startsWith('oz/') && isFile(target)) seen.add(target);
      else problems.push(`${path}:${line} ${specifier}`);
    }
  }
  return { files: [...seen].map((path) => path.slice('oz/'.length)), problems };
}

test('oz/sound.js から届くファイルと、SOUND_FILES の .js が一致する', () => {
  const { files, problems } = reachable();
  assert.deepEqual(problems, [], `解決できない import がある: ${problems.join(', ')}`);
  const listed = SOUND_FILES.filter((file) => file.endsWith('.js'));
  const lacking = files.filter((file) => !listed.includes(file));
  const surplus = listed.filter((file) => !files.includes(file));
  assert.ok(
    lacking.length + surplus.length === 0,
    `SOUND_FILES が合わない。足りない: ${lacking.join(', ') || 'なし'} / 余分: ${surplus.join(', ') || 'なし'}。${FIX}`,
  );
});

test('SOUND_FILES の .js でないファイルが oz/ にある', () => {
  const absent = SOUND_FILES.filter((file) => !file.endsWith('.js') && !isFile(`oz/${file}`));
  assert.deepEqual(absent, [], `oz/ に無い: ${absent.join(', ')}。${FIX}`);
});

test('写すファイルに oz/three/ の下のファイル（第三者のコード）が無い', () => {
  const all = [...new Set([...SOUND_FILES, ...reachable().files])];
  const found = all.filter((file) => file.startsWith('three/'));
  assert.deepEqual(found, [], `第三者のコードを写さない決まりに反する（oz/three/ の下は写さない）: ${found.join(', ')}`);
});
