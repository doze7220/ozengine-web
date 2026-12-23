/**
 * 責務: tools/updateSound.mjs（音だけのプロジェクトの oz/ の調べ・照合・写し）の自動テスト。
 * 見本の元・プロジェクト・origin を OS の一時フォルダに作り、止まる条件、初めて写す、写し直し、途中の失敗、出力と終了コードを確かめる。
 */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOUND_FILES, TEMP_NAME, run } from '../tools/updateSound.mjs';

/** ふだんの実行で遅いテストを省く理由。 */
const SLOW_SKIP = '遅いテスト。node tools/testSlow.mjs で動かす';

/** 見本のファイルの中身に入れる目印（出力に出てはならない）。 */
const MARK = 'SECRET-MARK';

/** 見本のプロジェクトのフォルダ名（空白と日本語を含む）。 */
const PROJECT_NAME = 'sound 見本';

/** 写し先の指紋の一覧の名前。 */
const SOUND_LIST = 'SOUND_FINGERPRINTS.txt';

/** 元の指紋の一覧の名前。 */
const ENGINE_LIST = 'FINGERPRINTS.txt';

/** このリポジトリのルート（直接実行のテストで、スクリプトをデータとして読む）。 */
const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');

/** テストの一時フォルダのルート（before で作る）。 */
let root = '';

/** git とスクリプトに渡す、発注者の git の設定から切り離した環境変数（before で作る）。 */
let env = {};

/** 作った見本の数（フォルダ名に使う）。 */
let cases = 0;

/** 環境変数 OZ_SLOW_TESTS で指定された、この実行で動かす組（指定が無ければ null）。 */
const group = readGroup(process.env.OZ_SLOW_TESTS);

/** 登録したテストの数（組への振り分けに使う）。 */
let registered = 0;

/**
 * 環境変数 OZ_SLOW_TESTS の値を読む。
 * @param {string|undefined} value 値（無い・空か、`k/N`（1 ≦ k ≦ N））
 * @returns {{index: number, count: number}|null} 動かす組（k と N）。無い・空なら null
 * @throws {Error} ほかの形の値のとき（黙って全部省かない）
 */
function readGroup(value) {
  if (!value) return null;
  const match = /^([1-9]\d*)\/([1-9]\d*)$/.exec(value);
  if (!match || Number(match[1]) > Number(match[2])) {
    throw new Error(`OZ_SLOW_TESTS は k/N（1 ≦ k ≦ N）の形で指定する: ${value}`);
  }
  return { index: Number(match[1]), count: Number(match[2]) };
}

/**
 * テストを1件登録する。このファイルのテストは、`test` を直接呼ばず、`fastTest` か `slowTest` で登録する。
 * 組の指定が無ければ遅いテストを省き、指定があれば速い・遅いに関わらず登録した順に N 組へ振り分けて k 組目だけを動かす。
 * @param {boolean} slow 遅いテストか
 * @param {string} name テストの名前
 * @param {() => void} fn テストの中身
 */
function addTest(slow, name, fn) {
  const order = registered++;
  let skip = false;
  if (group) {
    if (order % group.count !== group.index - 1) skip = '別の組のテスト';
  } else if (slow) {
    skip = SLOW_SKIP;
  }
  test(name, { skip }, fn);
}

/**
 * ふだんの `node --test` でも動かすテストを登録する。
 * @param {string} name テストの名前
 * @param {() => void} fn テストの中身
 */
function fastTest(name, fn) {
  addTest(false, name, fn);
}

/**
 * git を何度も動かすので、ふだんは省き、`node tools/testSlow.mjs` で動かすテストを登録する。
 * @param {string} name テストの名前
 * @param {() => void} fn テストの中身
 */
function slowTest(name, fn) {
  addTest(true, name, fn);
}

/**
 * 見本のリポジトリで git を実行する。必ず `-C <一時フォルダ>` を付ける。
 * @param {string} dir 一時フォルダの中のフォルダ
 * @param {...string} args git の引数
 * @returns {string} 標準出力
 */
function git(dir, ...args) {
  assert.ok(dir.startsWith(root), '一時フォルダの外で git を実行しない');
  const result = spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8', env, windowsHide: true });
  assert.equal(result.status, 0, `git ${args.join(' ')}: ${result.stderr}`);
  return result.stdout;
}

/**
 * 親フォルダを作りながらファイルを書く。
 * @param {string} path パス
 * @param {string|Buffer} text 中身
 */
function write(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

/**
 * フォルダの中のすべてのファイル・フォルダを集める（`.git` を除く。リンクはたどらない）。
 * @param {string} dir フォルダ
 * @returns {Object<string, string>} 相対パスから、生のバイトの指紋（フォルダは `dir`、ほかは `other`）への表
 */
function snapshot(dir) {
  const found = {};
  const visit = (rel) => {
    for (const entry of readdirSync(join(dir, rel), { withFileTypes: true })) {
      if (entry.name === '.git') continue;
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (entry.isDirectory()) {
        found[path] = 'dir';
        visit(path);
      } else if (entry.isFile()) {
        found[path] = createHash('sha256').update(readFileSync(join(dir, path))).digest('hex');
      } else found[path] = 'other';
    }
  };
  visit('');
  return found;
}

/**
 * フォルダの中のファイルの相対パスを、並べて返す。
 * @param {string} dir フォルダ
 * @returns {string[]} 相対パス
 */
function filesOf(dir) {
  return Object.entries(snapshot(dir)).filter(([, kind]) => kind !== 'dir').map(([rel]) => rel)
    .sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
}

/**
 * oz/ の中身から、指紋の一覧を作り直す。
 * @param {string} ozDir oz フォルダ
 * @param {string} [listName=ENGINE_LIST] 一覧のファイル名
 */
function writeList(ozDir, listName = ENGINE_LIST) {
  const lines = filesOf(ozDir).filter((rel) => rel !== listName).map((rel) => {
    const bytes = readFileSync(join(ozDir, rel)).filter((b) => b !== 0x0d);
    return `${createHash('sha256').update(bytes).digest('hex')}  ${rel}\n`;
  });
  writeFileSync(join(ozDir, listName), lines.join(''));
}

/**
 * フォルダを `.git` ごと写す。
 * @param {string} from 写し元
 * @param {string} to 写し先
 */
function copyDir(from, to) {
  mkdirSync(to);
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    if (entry.isDirectory()) copyDir(join(from, entry.name), join(to, entry.name));
    else copyFileSync(join(from, entry.name), join(to, entry.name));
  }
}

/**
 * 見本のリポジトリの変更をすべてコミットする。
 * @param {string} dir リポジトリ
 */
function commit(dir) {
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'sample');
}

/**
 * 見本のリポジトリの変更をすべてコミットして、見本の origin へプッシュする。
 * @param {string} dir リポジトリ
 */
function publish(dir) {
  commit(dir);
  git(dir, 'push', '-q');
}

/**
 * ひな形の1つのリポジトリと、その origin（bare）を作る。
 * @param {string} base ひな形のフォルダ
 * @param {string} name リポジトリのフォルダ名
 * @param {string} origin origin のフォルダ名
 * @param {Object<string, string>} files oz/ の中のファイル
 * @param {string} listName oz/ の指紋の一覧の名前
 * @param {Object<string, string>} others oz/ の外のファイル
 */
function makeRepository(base, name, origin, files, listName, others) {
  const dir = join(base, name);
  git(base, 'init', '-q', '--bare', origin);
  for (const [rel, text] of Object.entries(files)) write(join(dir, 'oz', rel), text);
  writeList(join(dir, 'oz'), listName);
  for (const [rel, text] of Object.entries(others)) write(join(dir, rel), text);
  git(dir, 'init', '-q');
  commit(dir);
  git(dir, 'remote', 'add', 'origin', `../${origin}`);
  git(dir, 'push', '-q', '-u', 'origin', 'main');
}

/**
 * 写すファイルの見本の中身を作る。
 * @param {string} version 版
 * @param {string} label 中身に入れる新旧の別
 * @returns {Object<string, string>} oz/ の中のファイル
 */
function soundSamples(version, label) {
  return Object.fromEntries(SOUND_FILES.map((rel) => [rel, rel === 'VERSION' ? `${version}\n` : `// ${MARK} ${label} ${rel}\n`]));
}

before(() => {
  root = realpathSync.native(mkdtempSync(join(tmpdir(), 'oz-sound-test-')));
  const home = join(root, 'home');
  const config = join(root, 'gitconfig');
  mkdirSync(home);
  writeFileSync(config, '[user]\n\tname = sample\n\temail = sample@example.invalid\n[commit]\n\tgpgsign = false\n'
    + '[core]\n\tautocrlf = false\n[init]\n\tdefaultBranch = main\n');
  env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.toUpperCase().startsWith('GIT_')));
  Object.assign(env, {
    GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: config, GIT_CEILING_DIRECTORIES: root,
    HOME: home, USERPROFILE: home, XDG_CONFIG_HOME: home,
  });

  const template = join(root, 'template');
  mkdirSync(join(template, 'empty'), { recursive: true });
  makeRepository(template, 'engine', 'engine-origin.git', {
    ...soundSamples('0.4.1', 'new'),
    'index.js': `// ${MARK} index\n`,
    'src/Core.js': `// ${MARK} core\n`,
    'three/index.js': `// ${MARK} three\n`,
    'three/vendor/three.module.js': `// ${MARK} vendor\n`,
  }, ENGINE_LIST, { 'docs.txt': `${MARK} docs\n` });
  makeRepository(template, PROJECT_NAME, 'project-origin.git', {
    ...soundSamples('0.4.0', 'old'),
    'src/ChipOld.js': `// ${MARK} removed later\n`,
  }, SOUND_LIST, { 'js/a.js': `// ${MARK} project\n`, '.gitignore': '*.log\n' });
});

after(() => {
  if (root) rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

/**
 * ひな形を丸ごと写して、テスト1つ分の見本を作る。
 * @returns {{base: string, engine: string, project: string, oz: string, temp: string, empty: string}}
 *   見本の場所（project は写し直すプロジェクト、empty は git でない空のフォルダ）
 */
function makeCase() {
  const base = join(root, `case-${++cases}`);
  copyDir(join(root, 'template'), base);
  const project = join(base, PROJECT_NAME);
  return {
    base, engine: join(base, 'engine'), project, oz: join(project, 'oz'), temp: join(project, TEMP_NAME), empty: join(base, 'empty'),
  };
}

/**
 * `run` を呼び、出力と終了コードを返す。出力にファイルの中身が入っていないことと、「ゲーム」の語が無いことも確かめる。
 * @param {ReturnType<typeof makeCase>} c 見本
 * @param {string[]} argv 引数
 * @param {Object} [extra={}] ctx に足す項目
 * @param {boolean} [game=false] ゲームだと案内する場面で、「ゲーム」の語を許すなら true
 * @returns {{code: number, lines: string[], out: string}} 結果
 */
function call(c, argv, extra = {}, game = false) {
  const lines = [];
  const code = run(argv, {
    engineRoot: c.engine, cwd: c.base, env, retryDelayMs: 0, print: (line) => lines.push(line), ...extra,
  });
  const out = lines.join('\n');
  assert.ok(!out.includes(MARK), `出力にファイルの中身がある:\n${out}`);
  if (!game) assert.ok(!out.includes('ゲーム'), `出力に「ゲーム」の語がある:\n${out}`);
  return { code, lines, out };
}

/**
 * 写し直すプロジェクトを置き換える実行をする。
 * @param {ReturnType<typeof makeCase>} c 見本
 * @param {Object} [extra={}] ctx に足す項目
 * @returns {ReturnType<typeof call>} 結果
 */
function update(c, extra = {}) {
  return call(c, [c.project, '--update'], extra);
}

/**
 * 空のフォルダ（など）へ写す実行をする。
 * @param {ReturnType<typeof makeCase>} c 見本
 * @param {Object} [extra={}] ctx に足す項目
 * @param {string} [folder=c.empty] 写し先
 * @returns {ReturnType<typeof call>} 結果
 */
function install(c, extra = {}, folder = c.empty) {
  return call(c, [folder, '--update'], extra);
}

/**
 * 「何も変わっていない」を比べるための、フォルダの状態を返す。
 * @param {string} dir フォルダ
 * @returns {{files: Object<string, string>, head: string, status: string}} 状態（git の外なら head と status は空）
 */
function state(dir) {
  const inGit = existsSync(join(dir, '.git'));
  return {
    files: snapshot(dir),
    head: inGit ? git(dir, 'rev-parse', 'HEAD') : '',
    status: inGit ? git(dir, '--no-optional-locks', 'status', '--porcelain=v1', '--untracked-files=all', '--ignored') : '',
  };
}

/**
 * 出力に、その文字列を含む行があることを確かめる。
 * @param {ReturnType<typeof call>} result 実行の結果
 * @param {...string} parts 含むはずの文字列
 */
function assertOutput(result, ...parts) {
  for (const part of parts) assert.ok(result.out.includes(part), `「${part}」が出ていない:\n${result.out}`);
}

/**
 * 項目の行の状態を確かめる。止める状態は `）→ ` の形で直し方が続き、そうでなければ直し方が出ないことも確かめる。
 * @param {ReturnType<typeof call>} result 実行の結果
 * @param {string} name `[エンジン] 指紋` の形の項目の名前
 * @param {string} expected 状態
 */
function assertItem(result, name, expected) {
  const line = result.lines.find((text) => text.startsWith(`${name}: `));
  assert.ok(line, `「${name}」の行が無い:\n${result.out}`);
  assert.ok(line.startsWith(`${name}: ${expected}（`), line);
  if (expected === '問題なし' || expected === NOT_CHECKED) assert.ok(!line.includes('→'), line);
  else assert.match(line, /）→ \S/);
}

/**
 * 写し先の oz/ が、写すファイルと一覧だけで、元と同じ中身であることを確かめる。
 * @param {ReturnType<typeof makeCase>} c 見本
 * @param {string} oz 写し先の oz フォルダ
 */
function assertCopied(c, oz) {
  assert.deepEqual(filesOf(oz), [...SOUND_FILES, SOUND_LIST].sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b))));
  for (const rel of SOUND_FILES) assert.deepEqual(readFileSync(join(oz, rel)), readFileSync(join(c.engine, 'oz', rel)), rel);
  const picked = readFileSync(join(c.engine, 'oz', ENGINE_LIST), 'utf8').split('\n')
    .filter((line) => SOUND_FILES.includes(line.slice(66))).map((line) => `${line}\n`).join('');
  assert.equal(readFileSync(join(oz, SOUND_LIST), 'utf8'), picked);
}

/**
 * origin に、手元に無いコミットを1つ足す。
 * @param {ReturnType<typeof makeCase>} c 見本
 * @param {string} origin origin のフォルダ名
 */
function advanceOrigin(c, origin) {
  git(c.base, 'clone', '-q', origin, 'other');
  const other = join(c.base, 'other');
  write(join(other, 'ahead.txt'), 'ahead\n');
  publish(other);
}

/**
 * ファイルの末尾に1行を足す。
 * @param {string} path パス
 */
function touch(path) {
  writeFileSync(path, `${readFileSync(path, 'utf8')}// ${MARK} changed\n`);
}

const NOT_CHECKED = '初めて写すので調べない';
const ENGINE_CHANGES = '[エンジン] 未コミットの変更';
const PROJECT_CHANGES = '[プロジェクト] 未コミットの変更';
const PROJECT_BEHIND = '[プロジェクト] origin より古い';
const LEFTOVER = '[プロジェクト] 前回の一時フォルダ';

/** 見分けで止まる場面（名前、理由の一部、渡すフォルダを返す作り方、「ゲーム」の語を許すか、出ないはずの文字列）。 */
const BAD_FOLDERS = [
  ['フォルダが無い', 'フォルダが無い', (c) => join(c.base, 'nothing')],
  ['元と同じ場所', 'OZ Engine 自身', (c) => c.engine],
  ['tools/checkRepo.mjs のある写し', 'OZ Engine 自身', (c) => {
    write(join(c.project, 'tools', 'checkRepo.mjs'), `// ${MARK}\n`);
    return c.project;
  }],
  ['oz がジャンクション', '音だけを写した oz/ でない（oz が実体のフォルダでない）', (c) => {
    renameSync(c.oz, join(c.base, 'real-oz'));
    symlinkSync(join(c.base, 'real-oz'), c.oz, 'junction');
    return c.project;
  }],
  ['oz がファイル（一時フォルダがあれば戻し方も出る）', '前回の一時フォルダが残っている。戻し方: ', (c) => {
    write(join(c.empty, 'oz'), `${MARK}\n`);
    mkdirSync(join(c.empty, TEMP_NAME));
    return c.empty;
  }],
  ['FINGERPRINTS.txt がある', 'なので tools/updateGame.mjs を使う', (c) => {
    rmSync(join(c.oz, SOUND_LIST));
    write(join(c.oz, ENGINE_LIST), `${MARK}\n`);
    return c.project;
  }, true, '混ざっている'],
  ['index.js がある', 'なので tools/updateGame.mjs を使う', (c) => {
    rmSync(join(c.oz, SOUND_LIST));
    write(join(c.oz, 'index.js'), `// ${MARK}\n`);
    return c.project;
  }, true, '混ざっている'],
  ['両方の一覧がある', '2つの写し方が混ざっている', (c) => {
    write(join(c.oz, ENGINE_LIST), `${MARK}\n`);
    return c.project;
  }, true],
  ['空の oz', `oz/${SOUND_LIST} が無い`, (c) => {
    mkdirSync(join(c.empty, 'oz'));
    return c.empty;
  }],
  ['別の用途の oz', `oz/${SOUND_LIST} が無い`, (c) => {
    write(join(c.empty, 'oz', 'readme.txt'), `${MARK}\n`);
    return c.empty;
  }],
  ['一覧はあるが VERSION が無い', 'oz/VERSION が無い', (c) => {
    rmSync(join(c.oz, 'VERSION'));
    return c.project;
  }],
];

for (const [name, reason, arrange, game = false, absent] of BAD_FOLDERS) {
  fastTest(`フォルダの確かめで止まる: ${name}`, () => {
    const c = makeCase();
    const folder = arrange(c);
    const beforeFiles = snapshot(c.base);
    const result = call(c, [folder, '--update'], {}, game);
    assert.equal(result.code, 1);
    assertOutput(result, '止まった: ', reason, '何も変えていない。');
    assert.ok(!result.out.includes('[エンジン]'), result.out);
    if (absent) assert.ok(!result.out.includes(absent), result.out);
    assert.deepEqual(snapshot(c.base), beforeFiles);
  });
}

fastTest('引数の間違いは、使い方を出して何も変えない', () => {
  const c = makeCase();
  const beforeFiles = snapshot(c.base);
  const wrong = [[], [''], [c.project, c.engine], [c.project, '--force'], ['--update'], [c.project, '--update', '--update']];
  for (const argv of wrong) {
    const result = call(c, argv, { cwd: c.project });
    assert.equal(result.code, 1, JSON.stringify(argv));
    assert.equal(result.lines.length, 1);
    assertOutput(result, '使い方: node tools/updateSound.mjs');
  }
  assert.deepEqual(snapshot(c.base), beforeFiles);
});

fastTest('git を実行できないときは、初めてでも写し直しでも進まない', () => {
  const c = makeCase();
  const beforeFiles = snapshot(c.base);
  const first = install(c, { git: 'oz-no-such-git' });
  assert.equal(first.code, 1);
  assertItem(first, ENGINE_CHANGES, '確かめられなかった');
  assertItem(first, PROJECT_CHANGES, NOT_CHECKED);
  assertOutput(first, 'git を実行できない', '置き換え: 進めない');
  const again = update(c, { git: 'oz-no-such-git' });
  assert.equal(again.code, 1);
  assertItem(again, PROJECT_CHANGES, '確かめられなかった');
  assertOutput(again, 'git を実行できない', '置き換え: 進めない');
  assert.deepEqual(snapshot(c.base), beforeFiles);
});

slowTest('初めて、確かめるだけ: 何も変えず、まだ写していないと出る', () => {
  const c = makeCase();
  const beforeFiles = snapshot(c.base);
  const result = call(c, [c.empty]);
  assert.equal(result.code, 1, result.out);
  assert.equal(result.lines[0], 'updateSound: 確かめるだけ（何も変えない）');
  assertItem(result, PROJECT_CHANGES, NOT_CHECKED);
  assertItem(result, PROJECT_BEHIND, NOT_CHECKED);
  assertItem(result, LEFTOVER, '問題なし');
  assertOutput(result, `プロジェクト: ${c.empty}`, `[プロジェクト] プッシュしていないコミット: ${NOT_CHECKED}`,
    '版: プロジェクト まだ無い / 元 0.4.1', '更新: 要る', '照合: まだ写していない', '置き換え: 進める');
  assert.deepEqual(snapshot(c.base), beforeFiles);
});

slowTest('初めて写す: 写るのは一覧のファイルと SOUND_FINGERPRINTS.txt だけで、直後の照合は OK', () => {
  const c = makeCase();
  const result = install(c);
  assert.equal(result.code, 0, result.out);
  assert.equal(result.lines.at(-1), '結果: 初めて写した。版 0.4.1。照合: OK');
  assert.ok(!result.out.includes('前の oz/'), result.out);
  assert.deepEqual(readdirSync(c.empty), ['oz']);
  assertCopied(c, join(c.empty, 'oz'));
  const checked = call(c, [c.empty]);
  assert.equal(checked.code, 0, checked.out);
  assertOutput(checked, '照合: OK', '置き換え: 要らない');
});

slowTest('初めて写す: 未コミットの変更がある git のリポジトリでも、その下のフォルダでも写せる', () => {
  const c = makeCase();
  rmSync(c.oz, { recursive: true });
  write(join(c.project, 'note.txt'), `${MARK}\n`);
  mkdirSync(join(c.project, 'sub'));
  for (const folder of [join(c.project, 'sub'), c.project]) {
    const result = install(c, {}, folder);
    assert.equal(result.code, 0, result.out);
    assertItem(result, PROJECT_CHANGES, NOT_CHECKED);
    assertItem(result, PROJECT_BEHIND, NOT_CHECKED);
    assertCopied(c, join(folder, 'oz'));
  }
});

/** 初めて写すときにも止まる場面（名前、当てはまる項目、作り方、出力の一部）。 */
const FIRST_BLOCKING = [
  ['エンジンの未コミットの変更', ENGINE_CHANGES, (c) => touch(join(c.engine, 'oz', 'sound.js'))],
  ['エンジンが origin より古い', '[エンジン] origin より古い', (c) => advanceOrigin(c, 'engine-origin.git')],
  ['エンジンの指紋の不一致', '[エンジン] 指紋', (c) => {
    touch(join(c.engine, 'oz', 'sound.js'));
    commit(c.engine);
  }],
  ['前回の一時フォルダ', LEFTOVER, (c) => mkdirSync(join(c.empty, TEMP_NAME))],
  ['前の oz/ が残った一時フォルダ', LEFTOVER, (c) => mkdirSync(join(c.empty, TEMP_NAME, 'old'), { recursive: true }),
    'を oz という名前でプロジェクトのルートに戻してから'],
];

for (const [name, itemName, arrange, ...parts] of FIRST_BLOCKING) {
  slowTest(`初めてでも止まる: ${name}`, () => {
    const c = makeCase();
    arrange(c);
    const beforeFiles = snapshot(c.empty);
    const result = install(c);
    assert.equal(result.code, 1);
    assertItem(result, itemName, '当てはまる');
    assertOutput(result, '置き換え: 進めない', '結果: 失敗。置き換えには進めない', ...parts);
    assert.deepEqual(snapshot(c.empty), beforeFiles);
  });
}

slowTest('写すファイルが元の一覧に無いときは、写す前に止まる', () => {
  const c = makeCase();
  rmSync(join(c.engine, 'oz', 'src', 'ChipSynth.js'));
  writeList(join(c.engine, 'oz'));
  publish(c.engine);
  const beforeState = state(c.project);
  for (const result of [install(c), update(c)]) {
    assert.equal(result.code, 1);
    assertItem(result, '[エンジン] 指紋', '確かめられなかった');
    assertOutput(result, '写すファイルが元の一覧に無い: src/ChipSynth.js', '置き換え: 進めない');
  }
  assert.deepEqual(snapshot(c.empty), {});
  assert.deepEqual(state(c.project), beforeState);
});

/**
 * 決まった名前の変更だけを `EBUSY` にする `ops.rename` を作る。
 * @param {string[]} blocked `元の名前>新しい名前` の形の一覧
 * @returns {(from: string, to: string) => void} rename
 */
function busyRename(blocked) {
  return (from, to) => {
    if (blocked.includes(`${basename(from)}>${basename(to)}`)) throw Object.assign(new Error(MARK), { code: 'EBUSY' });
    renameSync(from, to);
  };
}

/**
 * コピーの後に、決まった名前のファイルだけ中身を変える `ops.copyFile` を作る。
 * @param {string} name ファイル名
 * @returns {(from: string, to: string) => void} copyFile
 */
function brokenCopy(name) {
  return (from, to) => {
    copyFileSync(from, to);
    if (basename(to) === name) writeFileSync(to, `${MARK} broken\n`);
  };
}

/**
 * `new` を `oz` にした直後に、置き換わった1ファイルを書き換える `ops.rename` を作る。
 * @param {(from: string, to: string) => void} [rename=renameSync] 実際の名前の変更
 * @returns {(from: string, to: string) => void} rename
 */
function breakingRename(rename = renameSync) {
  return (from, to) => {
    rename(from, to);
    if (basename(from) === 'new') writeFileSync(join(to, 'sound.js'), `${MARK} broken\n`);
  };
}

/** いつも失敗する `ops.copyFile`・`ops.removeTree`。 */
function failingOperation() {
  throw Object.assign(new Error(MARK), { code: 'EPERM' });
}

/** 初めて写す途中で失敗して、何も残らない場面（名前、差し替える操作を返す関数、出力の一部）。 */
const FIRST_FAILURES = [
  ['コピー', () => ({ copyFile: failingOperation }), ['コピーに失敗した（EPERM', 'oz/ は作っていない']],
  ['コピーした後の照合', () => ({ copyFile: brokenCopy('Sound.js') }),
    ['コピーしたものの照合: NG', '  変わった: oz/src/Sound.js', 'oz/ は作っていない']],
  ['new を oz にできない', () => ({ rename: busyRename(['new>oz']) }),
    ['新しい oz の名前を変えられない（EBUSY', '閉じてやり直す', 'oz/ は作っていない']],
  ['置き換わった後の照合', () => ({ rename: breakingRename() }),
    ['  変わった: oz/sound.js', '置き換わった oz/ の照合: NG。写した oz/ は取り除いた']],
];

for (const [name, makeOps, expected] of FIRST_FAILURES) {
  slowTest(`初めて写す途中の失敗で、oz も一時フォルダも残らない: ${name}`, () => {
    const c = makeCase();
    const result = install(c, { ops: makeOps() });
    assert.equal(result.code, 1);
    assertOutput(result, '結果: 失敗。', ...expected);
    assert.ok(!result.out.includes('前の oz/'), result.out);
    assert.deepEqual(snapshot(c.empty), {});
  });
}

slowTest('初めて写すとき、new を oz にできなかったときの oz は触らない', () => {
  const c = makeCase();
  const rename = (from, to) => {
    write(join(to, 'other.txt'), 'other\n');
    throw Object.assign(new Error(MARK), { code: 'ENOTEMPTY' });
  };
  const result = install(c, { ops: { rename } });
  assert.equal(result.code, 1);
  assertOutput(result, '新しい oz の名前を変えられない（ENOTEMPTY', 'oz/ は作っていない');
  assert.deepEqual(filesOf(c.empty), ['oz/other.txt']);
});

slowTest('初めて写した oz/ を取り除けないときは、一時フォルダを残して戻し方を出す', () => {
  const c = makeCase();
  const result = install(c, { ops: { rename: breakingRename(busyRename(['oz>bad'])) } });
  assert.equal(result.code, 1);
  assertOutput(result, `戻し方: ${join(c.empty, 'oz')} を消してから、${join(c.empty, TEMP_NAME)} を消す。`,
    '置き換わった oz/ の照合: NG。写した oz/ を取り除けなかった（EBUSY）');
  assert.ok(!result.out.includes('前の oz/'), result.out);
  assert.ok(existsSync(join(c.empty, 'oz')) && existsSync(join(c.empty, TEMP_NAME)));
});

slowTest('初めて写した後に一時フォルダを消せないときは、成功としてパスを出す', () => {
  const c = makeCase();
  const result = install(c, { ops: { removeTree: failingOperation } });
  assert.equal(result.code, 0, result.out);
  assertOutput(result, `一時フォルダが残った: ${join(c.empty, TEMP_NAME)}`, 'このフォルダは消してよい', '結果: 初めて写した');
  assert.ok(!result.out.includes('前の oz/'), result.out);
  assertCopied(c, join(c.empty, 'oz'));
});

slowTest('写し直し: 一覧から外れたファイルが消え、oz/ の外は変わらない。直後は「要らない」', () => {
  const c = makeCase();
  const beforeState = state(c.project);
  const result = update(c);
  assert.equal(result.code, 0, result.out);
  assert.equal(result.lines.at(-1), '結果: 置き換えた。版 0.4.0 → 0.4.1。照合: OK');
  assert.ok(!existsSync(join(c.oz, 'src', 'ChipOld.js')));
  assert.ok(!existsSync(c.temp));
  assertCopied(c, c.oz);
  const outside = (files) => Object.entries(files).filter(([path]) => path !== 'oz' && !path.startsWith('oz/'));
  assert.deepEqual(outside(snapshot(c.project)), outside(beforeState.files));
  assert.equal(git(c.project, 'rev-parse', 'HEAD'), beforeState.head);
  assert.equal(git(c.project, 'diff', '--cached', '--name-only'), '');

  const replaced = state(c.project);
  const checked = call(c, [c.project]);
  assert.equal(checked.code, 0);
  assertOutput(checked, '更新: 要らない（一覧が元と同じ）', '照合: OK', '置き換え: 要らない');
  const again = update(c);
  assert.equal(again.code, 0);
  assert.equal(again.lines.at(-1), '結果: 更新は要らない。何も変えていない。照合: OK');
  assert.deepEqual(state(c.project), replaced);
});

/** 写し直しに進まない場面（名前、当てはまる項目、作り方）。 */
const BLOCKING = [
  ['エンジンの未コミットの変更', ENGINE_CHANGES, (c) => touch(join(c.engine, 'oz', 'sound.js'))],
  ['エンジンが origin より古い', '[エンジン] origin より古い', (c) => advanceOrigin(c, 'engine-origin.git')],
  ['エンジンの指紋の不一致', '[エンジン] 指紋', (c) => {
    touch(join(c.engine, 'oz', 'sound.js'));
    commit(c.engine);
  }],
  ['プロジェクトの oz/ の中の未コミット', PROJECT_CHANGES, (c) => touch(join(c.oz, 'sound.js'))],
  ['プロジェクトの oz/ の外の未コミット', PROJECT_CHANGES, (c) => touch(join(c.project, 'js', 'a.js'))],
  ['プロジェクトの oz/ の中の無視されるファイル', PROJECT_CHANGES, (c) => write(join(c.oz, 'debug.log'), `${MARK}\n`)],
  ['プロジェクトが origin より古い', PROJECT_BEHIND, (c) => advanceOrigin(c, 'project-origin.git')],
  ['前回の一時フォルダ', LEFTOVER, (c) => mkdirSync(c.temp)],
];

for (const [name, itemName, arrange] of BLOCKING) {
  slowTest(`写し直しに進まない: ${name}`, () => {
    const c = makeCase();
    arrange(c);
    const beforeState = state(c.project);
    const result = update(c);
    assert.equal(result.code, 1);
    assertItem(result, itemName, '当てはまる');
    assertOutput(result, '置き換え: 進めない', '結果: 失敗。置き換えには進めない');
    assert.deepEqual(state(c.project), beforeState);
  });
}

slowTest('写し直し: 作業ツリーのルートでないと止まり、git の外でも確かめるだけは照合する', () => {
  const c = makeCase();
  const plain = join(c.base, 'plain');
  const sub = join(c.project, 'sub');
  for (const dir of [plain, sub]) {
    mkdirSync(dir);
    copyDir(c.oz, join(dir, 'oz'));
  }
  const beforeFiles = snapshot(c.base);
  for (const folder of [plain, sub]) {
    const result = call(c, [folder, '--update']);
    assert.equal(result.code, 1);
    assertOutput(result, '止まった: プロジェクトのフォルダがgit の作業ツリーのルートでない', '何も変えていない。');
  }
  const checked = call(c, [plain]);
  assert.equal(checked.code, 0, checked.out);
  assertItem(checked, PROJECT_CHANGES, '確かめられなかった');
  assertOutput(checked, '版: プロジェクト 0.4.0 / 元 0.4.1', '照合: OK', '置き換え: 進めない');
  assert.deepEqual(snapshot(c.base), beforeFiles);
});

slowTest('写し直し、確かめるだけ: 照合 NG のパスを分けて出し、終了コードは 1', () => {
  const c = makeCase();
  touch(join(c.oz, 'sound.js'));
  rmSync(join(c.oz, 'src', 'ChipOld.js'));
  write(join(c.oz, 'extra.js'), `${MARK}\n`);
  const beforeState = state(c.project);
  const result = call(c, [c.project]);
  assert.equal(result.code, 1);
  assertOutput(result, '照合: NG', '3 件', '  変わった: oz/sound.js', '  足りない: oz/src/ChipOld.js', '  余分: oz/extra.js');
  assert.deepEqual(state(c.project), beforeState);
});

/** 写し直す途中で失敗して、前の oz/ が残る場面（名前、差し替える操作を返す関数、出力の一部）。 */
const FAILURES = [
  ['コピーした後の照合', () => ({ copyFile: brokenCopy('Sound.js') }),
    ['コピーしたものの照合: NG', '  変わった: oz/src/Sound.js', 'プロジェクトの oz/ は変わっていない']],
  ['oz を old にできない', () => ({ rename: busyRename(['oz>old']) }),
    ['oz の名前を変えられない（EBUSY', 'プロジェクトの oz/ は変わっていない']],
  ['new を oz にできない', () => ({ rename: busyRename(['new>oz']) }),
    ['新しい oz の名前を変えられない（EBUSY', '前の oz/ に戻した（変わっていない）']],
  ['置き換わった後の照合', () => ({ rename: breakingRename() }),
    ['  変わった: oz/sound.js', '置き換わった oz/ の照合: NG。前の oz/ に戻した']],
];

for (const [name, makeOps, expected] of FAILURES) {
  slowTest(`写し直す途中の失敗で前の oz/ が残る: ${name}`, () => {
    const c = makeCase();
    const beforeState = state(c.project);
    const result = update(c, { ops: makeOps() });
    assert.equal(result.code, 1);
    assertOutput(result, '結果: 失敗。', ...expected);
    assert.deepEqual(state(c.project), beforeState);
  });
}

slowTest('直接実行: 終了コードと、自分のあるリポジトリを元にすること', () => {
  const c = makeCase();
  for (const name of ['updateSound.mjs', 'ozCopy.mjs']) write(join(c.engine, 'tools', name), readFileSync(join(REPO, 'tools', name)));
  for (const name of readdirSync(join(REPO, 'oz', 'tools'))) {
    if (name.endsWith('.mjs')) write(join(c.engine, 'oz', 'tools', name), readFileSync(join(REPO, 'oz', 'tools', name)));
  }
  writeList(join(c.engine, 'oz'));
  publish(c.engine);
  const direct = (...args) => spawnSync(process.execPath, [join(c.engine, 'tools', 'updateSound.mjs'), ...args], {
    cwd: c.base, env, encoding: 'utf8', windowsHide: true,
  });
  const usage = direct();
  assert.equal(usage.status, 1);
  assert.ok(usage.stdout.startsWith('使い方: '), usage.stdout);
  const checked = direct(PROJECT_NAME);
  assert.equal(checked.status, 0, checked.stdout + checked.stderr);
  assert.ok(checked.stdout.includes(`元: ${c.engine}`), checked.stdout);
  const replaced = direct(PROJECT_NAME, '--update');
  assert.equal(replaced.status, 0, replaced.stdout + replaced.stderr);
  assert.ok(replaced.stdout.includes('結果: 置き換えた'), replaced.stdout);
  assert.ok(![usage, checked, replaced].some((r) => r.stdout.includes(MARK)));
});
