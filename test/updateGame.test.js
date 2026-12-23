/**
 * 責務: tools/updateGame.mjs（ゲームの oz/ の調べ・照合・置き換え）の自動テスト。
 * 見本の元のリポジトリ・ゲーム・origin を OS の一時フォルダに作り、止まる条件、置き換え、途中の失敗、出力と終了コードを確かめる。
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
import { TEMP_NAME, removeTree, run } from '../tools/updateGame.mjs';

/** ふだんの実行で遅いテストを省く理由。 */
const SLOW_SKIP = '遅いテスト。node tools/testSlow.mjs で動かす';

/** 見本のファイルの中身に入れる目印（出力に出てはならない）。 */
const MARK = 'SECRET-MARK';

/** 見本のゲームのフォルダ名（空白と日本語を含む）。 */
const GAME_NAME = 'game 見本';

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
 * oz/ の中身から、指紋の一覧 FINGERPRINTS.txt を作り直す。
 * @param {string} ozDir oz フォルダ
 */
function writeList(ozDir) {
  const lines = Object.entries(snapshot(ozDir))
    .filter(([rel, kind]) => kind !== 'dir' && rel !== 'FINGERPRINTS.txt')
    .map(([rel]) => rel)
    .sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)))
    .map((rel) => {
      const bytes = readFileSync(join(ozDir, rel)).filter((b) => b !== 0x0d);
      return `${createHash('sha256').update(bytes).digest('hex')}  ${rel}\n`;
    });
  writeFileSync(join(ozDir, 'FINGERPRINTS.txt'), lines.join(''));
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
 * @param {Object<string, string>} others oz/ の外のファイル
 */
function makeRepository(base, name, origin, files, others) {
  const dir = join(base, name);
  git(base, 'init', '-q', '--bare', origin);
  for (const [rel, text] of Object.entries(files)) write(join(dir, 'oz', rel), text);
  writeList(join(dir, 'oz'));
  for (const [rel, text] of Object.entries(others)) write(join(dir, rel), text);
  git(dir, 'init', '-q');
  commit(dir);
  git(dir, 'remote', 'add', 'origin', `../${origin}`);
  git(dir, 'push', '-q', '-u', 'origin', 'main');
}

before(() => {
  root = realpathSync.native(mkdtempSync(join(tmpdir(), 'oz-update-test-')));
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
  mkdirSync(template);
  makeRepository(template, 'engine', 'engine-origin.git', {
    VERSION: '0.4.1\n',
    'index.js': `// ${MARK} new index\n`,
    'src/Core.js': `// ${MARK} new core\n`,
    'src/deep/Added.js': `// ${MARK} added\n`,
  }, { 'docs.txt': `${MARK} docs\n` });
  makeRepository(template, GAME_NAME, 'game-origin.git', {
    VERSION: '0.4.0\n',
    'index.js': `// ${MARK} old index\n`,
    'src/Core.js': `// ${MARK} old core\n`,
    'src/Old.js': `// ${MARK} removed later\n`,
  }, { 'js/a.js': `// ${MARK} game\n`, '.gitignore': '*.log\n' });
});

after(() => {
  if (root) rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

/**
 * ひな形を丸ごと写して、テスト1つ分の見本を作る。
 * @returns {{base: string, engine: string, game: string, oz: string, temp: string}} 見本の場所
 */
function makeCase() {
  const base = join(root, `case-${++cases}`);
  copyDir(join(root, 'template'), base);
  const game = join(base, GAME_NAME);
  return { base, engine: join(base, 'engine'), game, oz: join(game, 'oz'), temp: join(game, TEMP_NAME) };
}

/**
 * `run` を呼び、出力と終了コードを返す。出力にファイルの中身が入っていないことも確かめる。
 * @param {ReturnType<typeof makeCase>} c 見本
 * @param {string[]} argv 引数
 * @param {Object} [extra={}] ctx に足す項目
 * @returns {{code: number, lines: string[], out: string}} 結果
 */
function call(c, argv, extra = {}) {
  const lines = [];
  const code = run(argv, {
    engineRoot: c.engine, cwd: c.base, env, retryDelayMs: 0, print: (line) => lines.push(line), ...extra,
  });
  const out = lines.join('\n');
  assert.ok(!out.includes(MARK), `出力にファイルの中身がある:\n${out}`);
  return { code, lines, out };
}

/**
 * ゲームを置き換える実行をする。
 * @param {ReturnType<typeof makeCase>} c 見本
 * @param {Object} [extra={}] ctx に足す項目
 * @returns {ReturnType<typeof call>} 結果
 */
function update(c, extra = {}) {
  return call(c, [c.game, '--update'], extra);
}

/**
 * 「何も変わっていない」を比べるための、ゲームの状態を返す。
 * @param {string} dir ゲームのフォルダ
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
 * 項目の行の状態を確かめる。問題なし以外は、`）→ ` の形で直し方が続くことも確かめる。
 * @param {ReturnType<typeof call>} result 実行の結果
 * @param {string} name `[エンジン] 指紋` の形の項目の名前
 * @param {string} expected 状態
 */
function assertItem(result, name, expected) {
  const line = result.lines.find((text) => text.startsWith(`${name}: `));
  assert.ok(line, `「${name}」の行が無い:\n${result.out}`);
  assert.ok(line.startsWith(`${name}: ${expected}（`), line);
  if (expected !== '問題なし') assert.match(line, /）→ \S/);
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

const ENGINE_CHANGES = '[エンジン] 未コミットの変更';
const GAME_CHANGES = '[ゲーム] 未コミットの変更';

/** 置き換えの動きが止まる場面（名前、当てはまる項目、作り方）。 */
const BLOCKING = [
  ['エンジンの oz/ の変更', ENGINE_CHANGES, (c) => touch(join(c.engine, 'oz', 'index.js'))],
  ['エンジンの oz/ の追加', ENGINE_CHANGES, (c) => {
    write(join(c.engine, 'oz', 'staged.js'), `${MARK}\n`);
    git(c.engine, 'add', 'oz/staged.js');
  }],
  ['エンジンの oz/ の削除', ENGINE_CHANGES, (c) => rmSync(join(c.engine, 'oz', 'src', 'Core.js'))],
  ['エンジンの oz/ のステージ済み', ENGINE_CHANGES, (c) => {
    touch(join(c.engine, 'oz', 'index.js'));
    git(c.engine, 'add', 'oz/index.js');
  }],
  ['エンジンの oz/ の未追跡', ENGINE_CHANGES, (c) => write(join(c.engine, 'oz', 'untracked.js'), `${MARK}\n`)],
  ['エンジンが origin より古い', '[エンジン] origin より古い', (c) => advanceOrigin(c, 'engine-origin.git')],
  ['エンジンの指紋の不一致（コミット済み）', '[エンジン] 指紋', (c) => {
    touch(join(c.engine, 'oz', 'index.js'));
    commit(c.engine);
  }],
  ['ゲームの oz/ の中の未コミット', GAME_CHANGES, (c) => touch(join(c.oz, 'index.js'))],
  ['ゲームの oz/ の外の未コミット', GAME_CHANGES, (c) => touch(join(c.game, 'js', 'a.js'))],
  ['ゲームの未追跡', GAME_CHANGES, (c) => write(join(c.game, 'note.txt'), `${MARK}\n`)],
  ['ゲームのステージ済み', GAME_CHANGES, (c) => {
    touch(join(c.game, 'js', 'a.js'));
    git(c.game, 'add', 'js/a.js');
  }],
  ['ゲームの oz/ の中の無視されるファイル', GAME_CHANGES, (c) => write(join(c.oz, 'debug.log'), `${MARK}\n`)],
  ['ゲームが origin より古い', '[ゲーム] origin より古い', (c) => advanceOrigin(c, 'game-origin.git')],
  ['前回の一時フォルダ', '[ゲーム] 前回の一時フォルダ', (c) => mkdirSync(c.temp)],
];

for (const [name, itemName, arrange] of BLOCKING) {
  slowTest(`置き換えに進まない: ${name}`, () => {
    const c = makeCase();
    arrange(c);
    const beforeState = state(c.game);
    const result = update(c);
    assert.equal(result.code, 1);
    assertItem(result, itemName, '当てはまる');
    assertOutput(result, '置き換え: 進めない', '結果: 失敗。置き換えには進めない');
    assert.deepEqual(state(c.game), beforeState);
  });
}

slowTest('当てはまるものが2つ以上あるとき、全部が一覧に出る', () => {
  const c = makeCase();
  touch(join(c.engine, 'oz', 'index.js'));
  write(join(c.game, 'note.txt'), `${MARK}\n`);
  mkdirSync(c.temp);
  const result = update(c);
  assert.equal(result.code, 1);
  assertItem(result, ENGINE_CHANGES, '当てはまる');
  assertItem(result, '[エンジン] 指紋', '当てはまる');
  assertItem(result, GAME_CHANGES, '当てはまる');
  assertItem(result, '[ゲーム] 前回の一時フォルダ', '当てはまる');
  assertItem(result, '[エンジン] origin より古い', '問題なし');
  assertItem(result, '[ゲーム] origin より古い', '問題なし');
});

/** 渡されたフォルダの確かめで止まる場面（名前、理由の一部、渡すフォルダを返す作り方）。 */
const BAD_FOLDERS = [
  ['フォルダが無い', 'フォルダが無い', (c) => join(c.base, 'nothing')],
  ['VERSION が無い', 'oz/VERSION が無い', (c) => {
    rmSync(join(c.oz, 'VERSION'));
    return c.game;
  }],
  ['一覧が無い', 'oz/FINGERPRINTS.txt が無い', (c) => {
    rmSync(join(c.oz, 'FINGERPRINTS.txt'));
    return c.game;
  }],
  ['oz がジャンクション', 'oz が実体のフォルダでない', (c) => {
    renameSync(c.oz, join(c.base, 'real-oz'));
    symlinkSync(join(c.base, 'real-oz'), c.oz, 'junction');
    return c.game;
  }],
  ['git の外', '作業ツリーのルートでない', (c) => {
    mkdirSync(join(c.base, 'plain'));
    copyDir(c.oz, join(c.base, 'plain', 'oz'));
    return join(c.base, 'plain');
  }],
  ['リポジトリの下のフォルダ', '作業ツリーのルートでない', (c) => {
    mkdirSync(join(c.game, 'sub'));
    copyDir(c.oz, join(c.game, 'sub', 'oz'));
    return join(c.game, 'sub');
  }],
  ['元と同じ場所', 'OZ Engine 自身', (c) => c.engine],
  ['tools/checkRepo.mjs のある写し', 'OZ Engine 自身', (c) => {
    write(join(c.game, 'tools', 'checkRepo.mjs'), `// ${MARK}\n`);
    return c.game;
  }],
  ['一時フォルダだけが残り oz が無い', 'を oz という名前でゲームのルートに戻してから', (c) => {
    mkdirSync(c.temp);
    renameSync(c.oz, join(c.temp, 'old'));
    return c.game;
  }],
];

for (const [name, reason, arrange] of BAD_FOLDERS) {
  fastTest(`フォルダの確かめで止まる: ${name}`, () => {
    const c = makeCase();
    const folder = arrange(c);
    const beforeFiles = snapshot(c.base);
    const result = call(c, [folder, '--update']);
    assert.equal(result.code, 1);
    assertOutput(result, '止まった: ', reason, '何も変えていない。');
    assert.ok(!result.out.includes('[エンジン]'), result.out);
    assert.deepEqual(snapshot(c.base), beforeFiles);
  });
}

/** 確かめられなかったとして止まる場面（名前、項目、理由の一部、作り方、テストの登録。作り方は ctx に足す項目を返せる。登録が無ければ遅いテスト）。 */
const UNVERIFIABLE = [
  ['エンジンの origin が無い', '[エンジン] origin より古い', 'fetch に失敗した', (c) => {
    renameSync(join(c.base, 'engine-origin.git'), join(c.base, 'gone.git'));
  }],
  ['ゲームの origin が無い', '[ゲーム] origin より古い', 'fetch に失敗した', (c) => {
    renameSync(join(c.base, 'game-origin.git'), join(c.base, 'gone.git'));
  }],
  ['時間切れ', '[ゲーム] origin より古い', 'git が時間内に終わらなかった', () => ({ gitTimeoutMs: 1 })],
  ['追跡先が無い', '[ゲーム] origin より古い', '追跡先（upstream）が無い', (c) => {
    git(c.game, 'branch', '--unset-upstream');
  }],
  ['detached HEAD', '[エンジン] origin より古い', 'detached HEAD', (c) => {
    git(c.engine, 'update-ref', '--no-deref', 'HEAD', git(c.engine, 'rev-parse', 'HEAD').trim());
  }],
  ['git を実行できない', GAME_CHANGES, 'git を実行できない', () => ({ git: 'oz-no-such-git' }), fastTest],
];

for (const [name, itemName, reason, arrange, register = slowTest] of UNVERIFIABLE) {
  register(`確かめられないときは止まる: ${name}`, () => {
    const c = makeCase();
    const extra = arrange(c) ?? {};
    const beforeState = state(c.game);
    const result = update(c, extra);
    assert.equal(result.code, 1);
    assertItem(result, itemName, '確かめられなかった');
    assertOutput(result, reason, '置き換え: 進めない');
    assert.deepEqual(state(c.game), beforeState);
  });
}

slowTest('プッシュしていないコミットだけなら止まらず、件数が出る', () => {
  const c = makeCase();
  for (const dir of [c.engine, c.game]) {
    write(join(dir, 'local.txt'), 'local\n');
    commit(dir);
  }
  const result = update(c);
  assert.equal(result.code, 0, result.out);
  assertOutput(result, '[エンジン] プッシュしていないコミット: 1 件', '[ゲーム] プッシュしていないコミット: 1 件', '結果: 置き換えた');
});

slowTest('エンジンの oz/ の外の変更と、ゲームの oz/ の外の無視されるファイルでは止まらない', () => {
  const c = makeCase();
  touch(join(c.engine, 'docs.txt'));
  write(join(c.engine, 'untracked.md'), `${MARK}\n`);
  write(join(c.game, 'js', 'debug.log'), `${MARK}\n`);
  const result = update(c);
  assert.equal(result.code, 0, result.out);
  assert.ok(existsSync(join(c.game, 'js', 'debug.log')));
});

slowTest('置き換え: 元と同じ中身になり、ほかは変わらない。直後は「要らない」', () => {
  const c = makeCase();
  const beforeState = state(c.game);
  const result = update(c);
  assert.equal(result.code, 0, result.out);
  assert.equal(result.lines.at(-1), '結果: 置き換えた。版 0.4.0 → 0.4.1。照合: OK');
  assert.ok(!result.out.includes('前の oz/ は一覧と合っていなかった'), result.out);
  assert.deepEqual(snapshot(c.oz), snapshot(join(c.engine, 'oz')));
  assert.ok(!existsSync(join(c.oz, 'src', 'Old.js')));
  assert.ok(!existsSync(c.temp));
  const outside = (files) => Object.entries(files).filter(([path]) => path !== 'oz' && !path.startsWith('oz/'));
  assert.deepEqual(outside(snapshot(c.game)), outside(beforeState.files));
  assert.equal(git(c.game, 'rev-parse', 'HEAD'), beforeState.head);
  assert.equal(git(c.game, 'diff', '--cached', '--name-only'), '');

  const replaced = state(c.game);
  const checked = call(c, [c.game]);
  assert.equal(checked.code, 0);
  assertOutput(checked, '更新: 要らない（一覧が元と同じ）', '照合: OK', '置き換え: 要らない');
  const again = update(c);
  assert.equal(again.code, 0);
  assert.equal(again.lines.at(-1), '結果: 更新は要らない。何も変えていない。照合: OK');
  assert.deepEqual(state(c.game), replaced);
});

slowTest('版が同じで中身だけが違うときは、そのことが出る', () => {
  const c = makeCase();
  write(join(c.oz, 'VERSION'), '0.4.1\n');
  writeList(c.oz);
  publish(c.game);
  const result = update(c);
  assert.equal(result.code, 0, result.out);
  assert.equal(result.lines.at(-1), '結果: 置き換えた。版 0.4.1 のまま（中身だけが変わった）。照合: OK');
});

slowTest('コミット済みの改変があるときは、置き換えて、合わなかったパスを知らせる', () => {
  const c = makeCase();
  touch(join(c.oz, 'index.js'));
  publish(c.game);
  const result = update(c);
  assert.equal(result.code, 0, result.out);
  assertOutput(result, '前の oz/ は一覧と合っていなかった（前の中身は git の履歴に残っている）', '  変わった: oz/index.js');
  assert.deepEqual(snapshot(c.oz), snapshot(join(c.engine, 'oz')));
});

slowTest('一覧が元と同じでも照合が NG なら「進める」', () => {
  const c = makeCase();
  assert.equal(update(c).code, 0);
  touch(join(c.oz, 'index.js'));
  publish(c.game);
  const result = call(c, [c.game]);
  assert.equal(result.code, 1);
  assertOutput(result, '更新: 要らない（一覧が元と同じ）', '照合: NG', '置き換え: 進める');
});

/**
 * 決まった名前の変更だけを `EBUSY` にする `ops.rename` を作る。
 * @param {string[]} blocked `元の名前>新しい名前` の形の一覧
 * @param {string[]} [tried=[]] 失敗させた回数を記録する配列
 * @returns {(from: string, to: string) => void} rename
 */
function busyRename(blocked, tried = []) {
  return (from, to) => {
    const key = `${basename(from)}>${basename(to)}`;
    if (blocked.includes(key)) {
      tried.push(key);
      throw Object.assign(new Error(MARK), { code: 'EBUSY' });
    }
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
    if (basename(from) === 'new') writeFileSync(join(to, 'index.js'), `${MARK} broken\n`);
  };
}

/** いつも失敗する `ops.removeTree`。 */
function failingRemove() {
  throw Object.assign(new Error(MARK), { code: 'EPERM' });
}

/** 途中で失敗して前の oz/ が残る場面（名前、差し替える操作を返す関数、出力の一部）。 */
const FAILURES = [
  ['コピーした後の照合（ふつうのファイル）', () => ({ copyFile: brokenCopy('index.js') }),
    ['コピーしたものの照合: NG', '  変わった: oz/index.js', 'ゲームの oz/ は変わっていない']],
  ['コピーした後の照合（一覧の写しだけ）', () => ({ copyFile: brokenCopy('FINGERPRINTS.txt') }),
    ['照合: NG', '  変わった: oz/FINGERPRINTS.txt', 'ゲームの oz/ は変わっていない']],
  ['oz を old にできない', () => ({ rename: busyRename(['oz>old']) }),
    ['oz の名前を変えられない（EBUSY', '閉じてやり直す', 'ゲームの oz/ は変わっていない']],
  ['new を oz にできない', () => ({ rename: busyRename(['new>oz']) }),
    ['新しい oz の名前を変えられない（EBUSY', '前の oz/ に戻した（変わっていない）']],
  ['置き換わった後の照合', () => ({ rename: breakingRename() }),
    ['  変わった: oz/index.js', '置き換わった oz/ の照合: NG。前の oz/ に戻した']],
];

for (const [name, makeOps, expected] of FAILURES) {
  slowTest(`途中の失敗で前の oz/ が残る: ${name}`, () => {
    const c = makeCase();
    const beforeState = state(c.game);
    const result = update(c, { ops: makeOps() });
    assert.equal(result.code, 1);
    assertOutput(result, '結果: 失敗。', ...expected);
    assert.deepEqual(state(c.game), beforeState);
  });
}

slowTest('名前の変更は、決まった code のとき10回まで試す', () => {
  const c = makeCase();
  const tried = [];
  update(c, { ops: { rename: busyRename(['oz>old'], tried) } });
  assert.equal(tried.length, 10);
});

/** 前の oz/ に戻せない場面（名前、差し替える rename を返す関数、出力の一部）。 */
const STRANDED = [
  ['new を oz にできず、戻せもしない', () => busyRename(['new>oz', 'old>oz']), '新しい oz の名前を変えられない'],
  ['置き換わった後の照合が NG で、戻せない', () => breakingRename(busyRename(['old>oz'])), '置き換わった oz/ の照合: NG'],
];

for (const [name, makeRename, reason] of STRANDED) {
  slowTest(`戻せないときは old を残して戻し方を出す: ${name}`, () => {
    const c = makeCase();
    const previous = snapshot(c.oz);
    const result = update(c, { ops: { rename: makeRename() } });
    assert.equal(result.code, 1);
    assertOutput(result, reason, '戻し方: ', join(c.temp, 'old'), '前の oz/ に戻せなかった（EBUSY）');
    assert.deepEqual(snapshot(join(c.temp, 'old')), previous);
  });
}

slowTest('置き換えた後に一時フォルダを消せないときは、成功としてパスを出す', () => {
  const c = makeCase();
  const result = update(c, { ops: { removeTree: failingRemove } });
  assert.equal(result.code, 0, result.out);
  assertOutput(result, c.temp, '置き換えは成功していて、このフォルダは消してよい', '結果: 置き換えた');
  assert.ok(existsSync(c.temp));
  assert.deepEqual(snapshot(c.oz), snapshot(join(c.engine, 'oz')));
});

slowTest('コピーした後の照合の失敗の後に一時フォルダも消せないときも、元の理由が出る', () => {
  const c = makeCase();
  const previous = snapshot(c.oz);
  const result = update(c, { ops: { copyFile: brokenCopy('index.js'), removeTree: failingRemove } });
  assert.equal(result.code, 1);
  assertOutput(result, '照合: NG', 'ゲームの oz/ は変わっていない', `一時フォルダが残った: ${c.temp}`, '消してよい');
  assert.deepEqual(snapshot(c.oz), previous);
});

slowTest('確かめるだけ: 何も変えず、要る・進める・OK を出す', () => {
  const c = makeCase();
  const beforeGame = state(c.game);
  const beforeEngine = state(c.engine);
  const result = call(c, [c.game]);
  assert.equal(result.code, 0, result.out);
  assert.equal(result.lines[0], 'updateGame: 確かめるだけ（何も変えない）');
  assertOutput(result, '版: ゲーム 0.4.0 / 元 0.4.1', '更新: 要る', '照合: OK', '置き換え: 進める');
  assert.deepEqual(state(c.game), beforeGame);
  assert.deepEqual(state(c.engine), beforeEngine);
});

slowTest('確かめるだけ: 未コミットの変更があっても照合し、NG のパスを分けて出す', () => {
  const c = makeCase();
  touch(join(c.oz, 'index.js'));
  rmSync(join(c.oz, 'src', 'Old.js'));
  write(join(c.oz, 'extra.js'), `${MARK}\n`);
  const beforeState = state(c.game);
  const result = call(c, [c.game]);
  assert.equal(result.code, 1);
  assertOutput(result, '照合: NG', '3 件', '  変わった: oz/index.js', '  足りない: oz/src/Old.js', '  余分: oz/extra.js', '置き換え: 進めない');
  assert.deepEqual(state(c.game), beforeState);
});

slowTest('確かめるだけ: エンジン側に問題があると「判定できない」', () => {
  const c = makeCase();
  touch(join(c.engine, 'oz', 'index.js'));
  const result = call(c, [c.game]);
  assert.equal(result.code, 0, result.out);
  assertOutput(result, '更新: 判定できない（エンジン側に問題がある）', '照合: OK', '置き換え: 進めない');
});

slowTest('確かめるだけ: git の外のフォルダでも照合する', () => {
  const c = makeCase();
  const plain = join(c.base, 'plain');
  mkdirSync(plain);
  copyDir(c.oz, join(plain, 'oz'));
  const result = call(c, [plain]);
  assert.equal(result.code, 0, result.out);
  assertItem(result, GAME_CHANGES, '確かめられなかった');
  assertOutput(result, '照合: OK', '置き換え: 進めない');
});

slowTest('改行が LF と CRLF で違うだけなら、同じとみなす', () => {
  const c = makeCase();
  const source = join(c.engine, 'oz');
  rmSync(c.oz, { recursive: true });
  copyDir(source, c.oz);
  for (const [rel, kind] of Object.entries(snapshot(c.oz))) {
    if (kind !== 'dir') write(join(c.oz, rel), readFileSync(join(c.oz, rel), 'utf8').replace(/\n/g, '\r\n'));
  }
  publish(c.game);
  const result = update(c);
  assert.equal(result.code, 0, result.out);
  assertOutput(result, '更新: 要らない', '照合: OK', '結果: 更新は要らない');
});

slowTest('VERSION や一覧が変な中身でも、出力に出さない', () => {
  const c = makeCase();
  write(join(c.oz, 'VERSION'), `${MARK} version\n`);
  write(join(c.oz, 'FINGERPRINTS.txt'), `${MARK} list\n`);
  const result = call(c, [c.game]);
  assert.equal(result.code, 1);
  assertOutput(result, '版: ゲーム 読めない形 / 元 0.4.1', '照合: NG');
});

fastTest('removeTree はジャンクションの先を消さない', () => {
  const c = makeCase();
  const target = join(c.base, 'target');
  const tree = join(c.base, 'tree');
  write(join(target, 'keep.txt'), 'keep\n');
  write(join(tree, 'inner', 'file.txt'), 'file\n');
  symlinkSync(target, join(tree, 'inner', 'link'), 'junction');
  removeTree(tree);
  assert.ok(!existsSync(tree));
  assert.equal(readFileSync(join(target, 'keep.txt'), 'utf8'), 'keep\n');
  removeTree(tree);
});

fastTest('引数の間違いは、使い方を出して何も変えない', () => {
  const c = makeCase();
  const beforeFiles = snapshot(c.base);
  const wrong = [[], [''], [c.game, c.engine], [c.game, '--force'], ['--update'], [c.game, '--update', '--update']];
  for (const argv of wrong) {
    const result = call(c, argv, { cwd: c.game });
    assert.equal(result.code, 1, JSON.stringify(argv));
    assert.equal(result.lines.length, 1);
    assertOutput(result, '使い方: ');
  }
  assert.deepEqual(snapshot(c.base), beforeFiles);
});

slowTest('フォルダは相対パスでもよく、--update は前に置いてもよい', () => {
  const c = makeCase();
  const checked = call(c, ['.'], { cwd: c.game });
  assert.equal(checked.code, 0, checked.out);
  assertOutput(checked, `ゲーム: ${c.game}`);
  const result = call(c, ['--update', '.'], { cwd: c.game });
  assert.equal(result.code, 0, result.out);
  assertOutput(result, 'updateGame: 置き換えと照合', '結果: 置き換えた');
});

slowTest('直接実行: 終了コードと、自分のあるリポジトリを元にすること', () => {
  const c = makeCase();
  write(join(c.engine, 'tools', 'updateGame.mjs'), readFileSync(join(REPO, 'tools', 'updateGame.mjs')));
  write(join(c.engine, 'tools', 'ozCopy.mjs'), readFileSync(join(REPO, 'tools', 'ozCopy.mjs')));
  for (const name of readdirSync(join(REPO, 'oz', 'tools'))) {
    if (name.endsWith('.mjs')) write(join(c.engine, 'oz', 'tools', name), readFileSync(join(REPO, 'oz', 'tools', name)));
  }
  writeList(join(c.engine, 'oz'));
  publish(c.engine);
  const direct = (...args) => spawnSync(process.execPath, [join(c.engine, 'tools', 'updateGame.mjs'), ...args], {
    cwd: c.base, env, encoding: 'utf8', windowsHide: true,
  });
  const usage = direct();
  assert.equal(usage.status, 1);
  assert.ok(usage.stdout.startsWith('使い方: '), usage.stdout);
  const checked = direct(GAME_NAME);
  assert.equal(checked.status, 0, checked.stdout + checked.stderr);
  assert.ok(checked.stdout.includes(`元: ${c.engine}`), checked.stdout);
  const replaced = direct(GAME_NAME, '--update');
  assert.equal(replaced.status, 0, replaced.stdout + replaced.stderr);
  assert.ok(replaced.stdout.includes('結果: 置き換えた'), replaced.stdout);
  assert.ok(![usage, checked, replaced].some((r) => r.stdout.includes(MARK)));
});

/** 音だけを写したプロジェクトとして止まる場面（名前、ゲームの見本からの作り方）。 */
const SOUND_PROJECTS = [
  ['oz/SOUND_FINGERPRINTS.txt だけを足したゲーム', () => {}],
  ['音だけの oz/（FINGERPRINTS.txt も index.js も無い）', (c) => {
    rmSync(join(c.oz, 'FINGERPRINTS.txt'));
    rmSync(join(c.oz, 'index.js'));
  }],
  ['tools/checkRepo.mjs もあるフォルダ', (c) => write(join(c.game, 'tools', 'checkRepo.mjs'), '\n')],
];

for (const [name, arrange] of SOUND_PROJECTS) {
  fastTest(`音だけを写したプロジェクトでは、調べずに止まる: ${name}`, () => {
    const c = makeCase();
    write(join(c.oz, 'SOUND_FINGERPRINTS.txt'), '');
    arrange(c);
    const beforeFiles = snapshot(c.base);
    for (const argv of [[c.game], [c.game, '--update']]) {
      const result = call(c, argv);
      assert.equal(result.code, 1, result.out);
      assertOutput(result, 'tools/updateSound.mjs');
      assert.ok(!result.lines.some((line) => /^\[(エンジン|ゲーム)\]/.test(line)), result.out);
    }
    assert.deepEqual(snapshot(c.base), beforeFiles);
  });
}
