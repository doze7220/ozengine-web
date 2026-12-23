/**
 * 責務: 元の oz/ を写し先へ写してよいかを調べ、指紋を照合し、入れ替える共通の処理。
 * 対象の見分けと写すものの違いは、呼ぶ側の kind で受け取る。このリポジトリだけに置く。
 */
/*
 * 呼ぶのは tools/ の写すスクリプト（updateGame.mjs など）。使い方と、対象ごとの止まる条件は、それぞれのスクリプトの先頭に書く。
 * 以下の「写し先」は、引数のフォルダのこと（出力での呼び方は kind.side）。
 *
 * 【入れ替えの順】写し先のルートの一時フォルダ（TEMP_NAME）の中の new・old・bad を使う。
 *  1. 元の oz/ を new へコピー → 2. new を照合 → 3. oz を old に、new を oz に名前を変える → 4. oz を照合（NG なら oz を bad にして old を戻す）
 *  → 5. 一時フォルダを消す。途中で失敗したら前の oz/ を戻す。戻すことに失敗したときは、一時フォルダを消さない。
 *  消す・名前を変えるのは、確かめを通った写し先の oz、初めて写すときにその実行が作った oz、その実行が作った一時フォルダだけ。リンクの先はたどらない。
 *
 * 【初めて写すとき】kind.identify が first を返したとき（写し先に oz が無い）。
 *  - 写し先では git を1回も呼ばず、作業ツリーのルートかも調べない。写し先の「未コミットの変更」「origin より古い」は
 *    「初めて写すので調べない」とし、止まる理由にしない。ほかの項目が「問題なし」でなければ進まない。
 *  - 入れ替えの順の 3 で oz を old にする名前の変更を飛ばす。失敗したときは oz を残さない（置いた後の照合が NG なら oz を bad にする。
 *    それもできなければ、一時フォルダを消さず、戻し方を出す）。new を oz にできなかったときの oz は、自分が作ったものではないので触らない。
 *
 * 【使ってよい git のコマンド】rev-parse・symbolic-ref・for-each-ref・status・ls-files・rev-list・fetch だけ（runGit を通す）。
 * 【出してよいもの】版、ファイルのパス、変わった・足りない・余分の別、件数、結果。ファイルの中身・差分・git の標準エラー・例外の message は出さない。
 * 【終了コード】確かめるだけ: 写し先の照合が OK なら 0、NG・まだ写していない・止まったときは 1。--update: 置き換え（初めて写すことを含む）が OK か「要らない」なら 0、止まった・失敗したときは 1。
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmdirSync, statSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * 写す種類の違い（呼ぶ側のスクリプトが、凍結したオブジェクトで渡す）。
 * @typedef {Object} CopyKind
 * @property {string} command 出力の1行目の名前
 * @property {string} usage 使い方の1行
 * @property {string} side 出力での写し先の呼び方
 * @property {string} listName 写し先の指紋の一覧のファイル名（oz/ の最上位）
 * @property {(ctx: Object, folder: string) => ({root: string, engine: string, first?: boolean}|{stop: string})} identify 渡されたフォルダの見分け（実際のパス、または止まる理由。first は初めて写すとき）
 * @property {(rel: string) => boolean} includes oz/ からの相対パスのフォルダ・ファイルを写すか
 * @property {(engineList: string) => string} expectedList 元の一覧の全文（CR 無し）から、写し先の一覧の全文を作る
 * @property {string} lostOzAdvice 一時フォルダが残り、oz も old も無いときの直し方（一時フォルダのパスの後に続く文）
 */

/** 写し先のルートに作る、作業用の一時フォルダの名前（この仕組みのものと分かる決まった名前）。 */
export const TEMP_NAME = '.oz-update-tmp';

/** 元の oz/ の指紋の一覧のファイル名（oz/ の最上位）。 */
export const ENGINE_LIST = 'FINGERPRINTS.txt';

/** 版として出してよい形（外れるものはファイルの中身を出さないために伏せる）。 */
const VERSION_PATTERN = /^[0-9A-Za-z.+-]{1,32}$/;

/** 一覧の1行の形（指紋、空白2つ、パス）。 */
const LINE_PATTERN = /^([0-9a-f]{64}) {2}(.+)$/;

/** 項目の状態: 問題なし。 */
const FINE = '問題なし';

/** 項目の状態: 当てはまる。 */
const HIT = '当てはまる';

/** 項目の状態: 確かめられなかった。 */
const UNKNOWN = '確かめられなかった';

/** 項目の状態: 初めて写すので調べない（写し先の git の項目。止まる理由にしない）。 */
const NOT_CHECKED = '初めて写すので調べない';

/** 名前の変更を試す回数の上限。 */
const RENAME_TRIES = 10;

/** 名前の変更をやり直すエラーの code。 */
const RETRY_CODES = ['EPERM', 'EBUSY', 'EACCES'];

/** git に渡す前に消す環境変数（認証の画面を出すもの、別のリポジトリを指してしまうもの）。 */
const DROPPED_ENV = [
  'SSH_ASKPASS', 'GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR', 'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_NAMESPACE', 'GIT_PREFIX',
];

/** git に必ず渡す環境変数（認証の入力を求めさせない）。 */
const FIXED_ENV = { GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never', GIT_ASKPASS: '', SSH_ASKPASS_REQUIRE: 'never' };

/**
 * 出力に使う文字列から制御文字を取り除く（パスに改行などがあっても1行を保つ）。
 * @param {string} text 文字列
 * @returns {string} 制御文字を ? にした文字列
 */
export function clean(text) {
  return String(text).replace(/[\u0000-\u001f\u007f]/g, '?');
}

/**
 * 例外を、code とパスだけの文にする（message はファイルの中身を含むことがあるので使わない）。
 * @param {any} err 例外
 * @returns {string} code とパス
 */
function errorText(err) {
  const code = typeof err?.code === 'string' ? err.code : '原因不明';
  return err?.path ? `${code} ${clean(err.path)}` : code;
}

/**
 * lstat する。存在しないときは null。
 * @param {string} path パス
 * @returns {import('node:fs').Stats|null} 状態
 */
export function lstatOrNull(path) {
  try {
    return lstatSync(path);
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'ENOTDIR') return null;
    throw err;
  }
}

/**
 * 2つの実際のパスが同じ場所かを返す（win32 では大文字・小文字を区別しない）。
 * @param {string} a パス
 * @param {string} b パス
 * @returns {boolean} 同じなら true
 */
function samePath(a, b) {
  return process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b;
}

/**
 * ファイルを読み、CR を取り除いた文字列を返す。
 * @param {string} path パス
 * @returns {string} 全文
 */
function readNoCr(path) {
  return readFileSync(path, 'utf8').replace(/\r/g, '');
}

/**
 * oz/VERSION の1行目を版として返す。決まった形でなければ「読めない形」。
 * @param {string} ozDir oz フォルダ
 * @returns {string} 版
 */
function readVersion(ozDir) {
  try {
    const first = readNoCr(join(ozDir, 'VERSION')).split('\n')[0];
    return VERSION_PATTERN.test(first) ? first : '読めない形';
  } catch {
    return '読めない形';
  }
}

/**
 * git に渡す環境変数を作る（win32 の名前は大文字・小文字を区別しないので、大文字にして比べる）。
 * @param {NodeJS.ProcessEnv} base 元の環境変数
 * @returns {NodeJS.ProcessEnv} 写しを直したもの
 */
function gitEnv(base) {
  const dropped = new Set([...DROPPED_ENV, ...Object.keys(FIXED_ENV)]);
  const env = {};
  for (const [key, value] of Object.entries(base)) {
    if (!dropped.has(key.toUpperCase())) env[key] = value;
  }
  return Object.assign(env, FIXED_ENV);
}

/**
 * git を1回実行する。このファイルで git を呼ぶのはここだけで、args の先頭は先頭コメントの使ってよいコマンドに限る。
 * 標準エラーは返さない（URL に入った認証情報が出ることがあるため）。
 * @param {Object} ctx 実行の設定（git・gitTimeoutMs・env）
 * @param {string} root 対象のリポジトリのフォルダ
 * @param {string[]} args git の引数
 * @returns {{kind: 'ok', out: string}|{kind: 'missing'}|{kind: 'timeout'}|{kind: 'failed', status: number|null}} 結果
 */
function runGit(ctx, root, args) {
  const result = spawnSync(ctx.git, ['--no-optional-locks', '-c', 'core.askPass=', '-C', root, ...args], {
    encoding: 'utf8',
    timeout: ctx.gitTimeoutMs,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
    env: gitEnv(ctx.env),
  });
  if (result.error) {
    if (result.error.code === 'ETIMEDOUT') return { kind: 'timeout' };
    if (result.error.code === 'ENOBUFS') return { kind: 'failed', status: null };
    return { kind: 'missing' };
  }
  if (result.status !== 0) return { kind: 'failed', status: result.status };
  return { kind: 'ok', out: result.stdout };
}

/**
 * 成功でない git の結果を、理由の文にする。
 * @param {{kind: string, status?: number|null}} result runGit の結果
 * @returns {string} 理由
 */
function gitProblem(result) {
  if (result.kind === 'missing') return 'git を実行できない';
  if (result.kind === 'timeout') return 'git が時間内に終わらなかった';
  return `git のコマンドが失敗した（終了コード ${result.status ?? 'なし'}）`;
}

/**
 * git を実行し、成功でなければ理由を持つ例外にする。
 * @param {Object} ctx 実行の設定
 * @param {string} root 対象のフォルダ
 * @param {string[]} args git の引数
 * @returns {string} 標準出力
 */
function gitOutput(ctx, root, args) {
  const result = runGit(ctx, root, args);
  if (result.kind !== 'ok') throw Object.assign(new Error('git'), { reason: gitProblem(result) });
  return result.out;
}

/**
 * フォルダが git の作業ツリーのルートかを調べる（パスの文字列は比べない）。
 * @param {Object} ctx 実行の設定
 * @param {string} root フォルダ
 * @returns {{state: 'root'|'notRoot'|'unknown', reason: string}} notRoot は git が動いてルートでないと分かったとき
 */
function treeState(ctx, root) {
  const result = runGit(ctx, root, ['rev-parse', '--is-inside-work-tree', '--show-prefix']);
  if (result.kind === 'missing' || result.kind === 'timeout') return { state: 'unknown', reason: gitProblem(result) };
  const lines = result.kind === 'ok' ? result.out.replace(/\r/g, '').split('\n') : [];
  if (lines[0] === 'true' && lines[1] === '') return { state: 'root', reason: '' };
  return { state: 'notRoot', reason: 'git の作業ツリーのルートでない（git が調べられない場合を含む）' };
}

/**
 * 調べる1項目を作る。
 * @param {string} state FINE・HIT・UNKNOWN・NOT_CHECKED
 * @param {string} reason 理由
 * @param {string} [advice=''] どうすればよいか（問題なし・初めて写すので調べない、では出さない）
 * @returns {{state: string, reason: string, advice: string}} 項目
 */
function item(state, reason, advice = '') {
  return { state, reason, advice };
}

/**
 * 項目が、置き換えを止めないものかを返す。
 * @param {{state: string}} check 項目
 * @returns {boolean} 「問題なし」か「初めて写すので調べない」なら true
 */
function passes(check) {
  return check.state === FINE || check.state === NOT_CHECKED;
}

/**
 * 項目の調べを実行し、例外が出たら「確かめられなかった」にする。
 * @param {() => {state: string, reason: string, advice: string}} inspect 調べ
 * @returns {{state: string, reason: string, advice: string}} 項目
 */
function guarded(inspect) {
  try {
    return inspect();
  } catch (err) {
    return item(UNKNOWN, err?.reason ?? `読めない（${errorText(err)}）`, '原因を取り除いてやり直す');
  }
}

/**
 * 追跡先のブランチだけを fetch する。
 * @param {Object} ctx 実行の設定
 * @param {string} root フォルダ
 * @param {{state: string, reason: string}} tree treeState の結果
 * @returns {{upstream: string}|{problem: {state: string, reason: string, advice: string}}} 追跡先、または確かめられなかった項目
 */
function fetchUpstream(ctx, root, tree) {
  const unknown = (reason, advice) => ({ problem: item(UNKNOWN, `最新かを確かめられなかった: ${reason}`, advice) });
  if (tree.state !== 'root') return unknown(tree.reason, 'git の状態を直してやり直す');
  try {
    const head = runGit(ctx, root, ['symbolic-ref', '-q', '--short', 'HEAD']);
    if (head.kind === 'failed') return unknown('ブランチの上にいない（detached HEAD）', 'ブランチに戻してやり直す');
    if (head.kind !== 'ok') return unknown(gitProblem(head), 'git の状態を直してやり直す');
    const branch = head.out.replace(/\r?\n$/, '');
    const format = '--format=%(upstream)%00%(upstream:remotename)%00%(upstream:remoteref)';
    const line = gitOutput(ctx, root, ['for-each-ref', format, `refs/heads/${branch}`]).split('\n')[0].replace(/\r$/, '');
    const [upstream, remote, remoteRef] = line.split('\0');
    if (!upstream || !remote || !remoteRef) return unknown('追跡先（upstream）が無い', '追跡先を設定してやり直す');
    if (remote === '.') return unknown('追跡先が手元のブランチ', '追跡先を origin のブランチにしてやり直す');
    const fetched = runGit(ctx, root, [
      'fetch', '--quiet', '--no-tags', '--no-recurse-submodules', '--no-auto-maintenance', '--no-write-fetch-head',
      remote, `+${remoteRef}:${upstream}`,
    ]);
    if (fetched.kind !== 'ok') {
      return unknown(`fetch に失敗した（${gitProblem(fetched)}）`, '発注者が `git fetch` を実行すると原因が分かる');
    }
    return { upstream };
  } catch (err) {
    return unknown(err?.reason ?? errorText(err), 'git の状態を直してやり直す');
  }
}

/**
 * 「origin より古い」の項目と、プッシュしていないコミットの件数を求める。
 * @param {Object} ctx 実行の設定
 * @param {string} root フォルダ
 * @param {ReturnType<typeof fetchUpstream>} fetched fetch の結果
 * @param {string} advice 古いときの直し方
 * @returns {{check: {state: string, reason: string, advice: string}, ahead: number|null}} ahead は数えられなければ null
 */
function inspectBehind(ctx, root, fetched, advice) {
  if (fetched.problem) return { check: fetched.problem, ahead: null };
  let ahead = null;
  const check = guarded(() => {
    const out = gitOutput(ctx, root, ['rev-list', '--left-right', '--count', `HEAD...${fetched.upstream}`]);
    const [left, right] = out.trim().split(/\s+/).map(Number);
    if (!Number.isInteger(left) || !Number.isInteger(right)) return item(UNKNOWN, '件数を読めなかった', 'git の状態を直してやり直す');
    ahead = left;
    if (right >= 1) return item(HIT, `追跡先に、手元に無いコミットが ${right} 件ある`, advice);
    return item(FINE, '追跡先のコミットはすべて手元にある');
  });
  return { check, ahead };
}

/**
 * 「未コミットの変更」の項目を求める。
 * @param {Object} ctx 実行の設定
 * @param {string} root フォルダ
 * @param {{state: string, reason: string}} tree treeState の結果
 * @param {boolean} engineSide エンジン側なら true（oz/ だけを見る。写し先の側は全体と、oz/ の中の無視されるファイルを見る）
 * @returns {{state: string, reason: string, advice: string}} 項目
 */
function inspectChanges(ctx, root, tree, engineSide) {
  if (tree.state !== 'root') return item(UNKNOWN, `状態を調べられなかった: ${tree.reason}`, 'git の状態を直してやり直す');
  return guarded(() => {
    const status = ['status', '--porcelain=v1', '-z', '--untracked-files=all', '--no-renames', '--ignore-submodules=none'];
    if (engineSide) status.push('--', 'oz');
    const paths = gitOutput(ctx, root, status).split('\0').filter(Boolean).map((entry) => clean(entry.slice(3)));
    if (!engineSide) {
      const ignored = gitOutput(ctx, root, ['ls-files', '-o', '-i', '--exclude-standard', '-z', '--', 'oz']);
      for (const path of ignored.split('\0').filter(Boolean)) paths.push(`${clean(path)}（無視されるファイル）`);
    }
    if (paths.length === 0) return item(FINE, engineSide ? 'oz/ に変更は無い' : '変更は無い');
    const rest = paths.length > 5 ? ` ほか ${paths.length - 5} 件` : '';
    const advice = engineSide
      ? 'OZ Engine のリポジトリの変更がコミットされるのを待つ'
      : '変更をコミットする（無視されるファイルは oz/ の外へ移す）';
    return item(HIT, `${paths.length} 件: ${paths.slice(0, 5).join(', ')}${rest}`, advice);
  });
}

/**
 * oz/ の中の通常のファイルと、ファイルでもフォルダでもないもの（リンクなど。たどらない）を集める。
 * @param {string} ozDir oz フォルダ
 * @param {string} rel ozDir からの相対パス（区切りは /、空なら最上位）
 * @param {{files: string[], others: string[]}} found 集めた先
 * @param {string} listName 集めない一覧のファイル名（最上位のものだけ）
 */
function walk(ozDir, rel, found, listName) {
  for (const entry of readdirSync(join(ozDir, rel), { withFileTypes: true })) {
    const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
    if (entry.isDirectory()) walk(ozDir, path, found, listName);
    else if (entry.isFile()) {
      if (path !== listName) found.files.push(path);
    } else found.others.push(path);
  }
}

/**
 * oz/ の指紋（CR を除いた SHA-256）の一覧を作り直し、期待する一覧の全文と比べる。
 * @param {string} ozDir oz フォルダ
 * @param {string} listName ozDir の中の一覧のファイル名
 * @param {string} [expectedText] 期待する一覧の全文（CR を除く）。省くと ozDir の中の一覧。渡したときは ozDir の一覧が同じことも確かめる
 * @returns {{ok: boolean, changed: string[], missing: string[], extra: string[]}} パスは `oz/…`
 */
function compareOz(ozDir, listName, expectedText) {
  const listPath = join(ozDir, listName);
  const listStat = lstatOrNull(listPath);
  const listText = listStat?.isFile() ? readNoCr(listPath) : null;
  const text = expectedText ?? listText ?? '';

  const found = { files: [], others: [] };
  walk(ozDir, '', found, listName);
  found.files.sort((a, b) => Buffer.compare(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8')));
  const actual = new Map(found.files.map((rel) => {
    const bytes = readFileSync(join(ozDir, rel)).filter((b) => b !== 0x0d);
    return [rel, createHash('sha256').update(bytes).digest('hex')];
  }));
  const actualText = [...actual].map(([rel, hash]) => `${hash}  ${rel}\n`).join('');

  const expected = new Map();
  for (const line of text.split('\n')) {
    const match = LINE_PATTERN.exec(line);
    if (match) expected.set(match[2], match[1]);
  }
  const changed = [...expected].filter(([rel, hash]) => actual.has(rel) && actual.get(rel) !== hash).map(([rel]) => rel);
  const missing = [...expected.keys()].filter((rel) => !actual.has(rel));
  const extra = [...actual.keys()].filter((rel) => !expected.has(rel)).concat(found.others);
  if (listText === null) missing.push(listName);
  else if ((expectedText !== undefined && listText !== expectedText) || (changed.length + missing.length + extra.length === 0 && actualText !== text)) {
    changed.push(listName);
  }
  const full = (paths) => paths.map((rel) => `oz/${clean(rel)}`);
  return {
    ok: changed.length + missing.length + extra.length === 0,
    changed: full(changed),
    missing: full(missing),
    extra: full(extra),
  };
}

/**
 * 照合の合わないパスを、1件1行にする。
 * @param {ReturnType<typeof compareOz>} result 照合の結果
 * @returns {string[]} 行
 */
function diffLines(result) {
  return [
    ...result.changed.map((path) => `  変わった: ${path}`),
    ...result.missing.map((path) => `  足りない: ${path}`),
    ...result.extra.map((path) => `  余分: ${path}`),
  ];
}

/**
 * 前回の一時フォルダが残っているときの戻し方を、今の状態に合わせて返す。
 * @param {string} gameRoot 写し先のルート
 * @param {CopyKind} kind 写す種類
 * @returns {string} 戻し方
 */
function tempAdvice(gameRoot, kind) {
  const temp = clean(join(gameRoot, TEMP_NAME));
  const hasOz = lstatOrNull(join(gameRoot, 'oz')) !== null;
  const hasOld = lstatOrNull(join(gameRoot, TEMP_NAME, 'old')) !== null;
  if (hasOld && !hasOz) return `${join(temp, 'old')} を oz という名前で${kind.side}のルートに戻してから、${temp} を消す`;
  if (hasOld) return `oz/ の照合（確かめるだけの「照合:」の行）が OK なら ${temp} を消す。NG なら oz を消して ${join(temp, 'old')} を oz として戻し、${temp} を消す`;
  if (!hasOz) return `${temp}${kind.lostOzAdvice}`;
  return `${temp} を消す`;
}

/**
 * 引数のフォルダを、実際のパスにする。
 * @param {Object} ctx 実行の設定
 * @param {string} folder 引数のフォルダ
 * @returns {{root: string}|{stop: string}} 実際のパス、または止まる理由
 */
export function resolveRoot(ctx, folder) {
  let root;
  try {
    root = realpathSync.native(resolve(ctx.cwd, folder));
    if (!statSync(root).isDirectory()) return { stop: `フォルダでない: ${clean(root)}` };
  } catch (err) {
    return { stop: `フォルダが無い（${errorText(err)}）` };
  }
  return { root };
}

/**
 * 元のリポジトリを求め、写し先が OZ Engine 自身かその写しでないことを確かめる。
 * @param {Object} ctx 実行の設定
 * @param {string} root 写し先の実際のパス
 * @returns {{engine: string}|{stop: string}} 元のリポジトリの実際のパス、または止まる理由
 */
export function findEngine(ctx, root) {
  const engine = realpathSync.native(ctx.engineRoot);
  if (samePath(root, engine) || lstatOrNull(join(root, 'tools', 'checkRepo.mjs'))) {
    return { stop: `OZ Engine 自身のリポジトリ（または写し）である: ${clean(root)}` };
  }
  return { engine };
}

/**
 * 写し先でないと分かって止まる理由に、前回の一時フォルダの戻し方を付ける文を返す。
 * @param {string} root 写し先の実際のパス
 * @param {CopyKind} kind 写す種類
 * @returns {string} 一時フォルダが無ければ空
 */
export function leftoverHint(root, kind) {
  return lstatOrNull(join(root, TEMP_NAME)) ? `。前回の一時フォルダが残っている。戻し方: ${tempAdvice(root, kind)}` : '';
}

/**
 * 全項目を調べ、判定する。fetch を先に2つとも行う（調べてから置き換えるまでの間を短くするため）。
 * @param {Object} ctx 実行の設定
 * @param {CopyKind} kind 写す種類
 * @param {string} root 写し先のルート
 * @param {string} engine 元のリポジトリのルート
 * @param {{state: string, reason: string}|null} gameTree 写し先の treeState の結果（初めて写すときは null。写し先の git は呼ばず、照合もしない）
 * @returns {Object} 項目・件数・版・判定・照合の結果（初めて写すときは null）と、置き換えで使う写し先の一覧の全文（engineList。元の一覧から kind.expectedList で作る。作れなければ null）
 */
function investigate(ctx, kind, root, engine, gameTree) {
  const first = gameTree === null;
  /** 初めて写すときの、写し先の git の項目。 */
  const skipped = () => item(NOT_CHECKED, '消える・書き換わるファイルが無い');
  const engineTree = treeState(ctx, engine);
  const engineFetch = fetchUpstream(ctx, engine, engineTree);
  const gameFetch = first ? null : fetchUpstream(ctx, root, gameTree);

  const engineChanges = inspectChanges(ctx, engine, engineTree, true);
  const gameChanges = first ? skipped() : inspectChanges(ctx, root, gameTree, false);
  const engineBehind = inspectBehind(ctx, engine, engineFetch, 'OZ Engine のリポジトリを pull してから、やり直す');
  const gameBehind = first
    ? { check: skipped(), ahead: null }
    : inspectBehind(ctx, root, gameFetch, `${kind.side}のリポジトリを pull してから、やり直す`);
  const engineOz = join(engine, 'oz');
  let engineList = null;
  const enginePrint = guarded(() => {
    engineList = kind.expectedList(readNoCr(join(engineOz, ENGINE_LIST)));
    const result = compareOz(engineOz, ENGINE_LIST);
    if (result.ok) return item(FINE, '元の oz/ は一覧と合っている');
    const paths = [...result.changed, ...result.missing, ...result.extra];
    const rest = paths.length > 5 ? ` ほか ${paths.length - 5} 件` : '';
    return item(HIT, `元の oz/ が一覧と合わない: ${paths.slice(0, 5).join(', ')}${rest}`, 'OZ Engine のリポジトリで oz/ と一覧がそろうのを待つ');
  });
  const leftover = guarded(() => {
    if (!lstatOrNull(join(root, TEMP_NAME))) return item(FINE, '残っていない');
    return item(HIT, clean(join(root, TEMP_NAME)), tempAdvice(root, kind));
  });

  const items = [
    ['エンジン', '未コミットの変更', engineChanges],
    ['エンジン', 'origin より古い', engineBehind.check],
    ['エンジン', '指紋', enginePrint],
    [kind.side, '未コミットの変更', gameChanges],
    [kind.side, 'origin より古い', gameBehind.check],
    [kind.side, '前回の一時フォルダ', leftover],
  ];
  const engineFine = items.slice(0, 3).every(([, , check]) => check.state === FINE);

  const gameOz = join(root, 'oz');
  let match = null;
  let matchError = '';
  let update = '判定できない（エンジン側に問題がある）';
  if (first) {
    if (engineFine) update = '要る';
  } else {
    try {
      match = compareOz(gameOz, kind.listName);
      if (engineFine) update = readNoCr(join(gameOz, kind.listName)) === engineList ? '要らない（一覧が元と同じ）' : '要る';
    } catch (err) {
      matchError = errorText(err);
    }
  }

  let replace = '進める';
  if (engineFine && update.startsWith('要らない') && match?.ok) replace = '要らない';
  else if ((!first && !match) || items.some(([, , check]) => !passes(check))) replace = '進めない';

  return {
    first,
    items,
    engineAhead: engineBehind.ahead,
    gameAhead: gameBehind.ahead,
    gameVersion: first ? 'まだ無い' : readVersion(gameOz),
    engineVersion: readVersion(engineOz),
    update,
    match,
    matchError,
    replace,
    engineList,
  };
}

/**
 * 調べた結果を出す。
 * @param {Object} ctx 実行の設定
 * @param {CopyKind} kind 写す種類
 * @param {ReturnType<typeof investigate>} report 調べた結果
 */
function printReport(ctx, kind, report) {
  for (const [side, name, check] of report.items) {
    const advice = passes(check) ? '' : `→ ${check.advice}`;
    ctx.print(`[${side}] ${name}: ${check.state}（${check.reason}）${advice}`);
  }
  for (const [side, ahead] of [['エンジン', report.engineAhead], [kind.side, report.gameAhead]]) {
    if (report.first && side === kind.side) {
      ctx.print(`[${side}] プッシュしていないコミット: ${NOT_CHECKED}`);
      continue;
    }
    const count = ahead === null ? '数えられなかった' : `${ahead} 件`;
    ctx.print(`[${side}] プッシュしていないコミット: ${count}（知らせるだけ。止まる理由にはならない）`);
  }
  ctx.print(`版: ${kind.side} ${report.gameVersion} / 元 ${report.engineVersion}`);
  ctx.print(`更新: ${report.update}`);
  const match = report.match;
  if (report.first) ctx.print('照合: まだ写していない');
  else if (!match) ctx.print(`照合: NG（${kind.side}の oz/ を読めなかった: ${report.matchError}）`);
  else if (match.ok) ctx.print(`照合: OK（${kind.side}の oz/ は一覧と合っている）`);
  else {
    ctx.print(`照合: NG（${kind.side}の oz/ が一覧と合わない。${match.changed.length + match.missing.length + match.extra.length} 件）`);
    diffLines(match).forEach((line) => ctx.print(line));
  }
  ctx.print(`置き換え: ${report.replace}`);
}

/**
 * フォルダを中身ごと消す。リンク・ジャンクションはそれ自体だけを消し、先をたどらない。無いときは何もしない。
 * @param {string} path 消すもの
 */
export function removeTree(path) {
  const stat = lstatOrNull(path);
  if (!stat) return;
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    unlinkSync(path);
    return;
  }
  for (const name of readdirSync(path)) removeTree(join(path, name));
  rmdirSync(path);
}

/**
 * フォルダを作りながら、kind.includes が選ぶ通常のファイルを1つずつコピーする（リンクなどは写さない。後の照合で足りないと分かる）。
 * @param {string} from コピー元
 * @param {string} to コピー先（まだ無いこと）
 * @param {(from: string, to: string) => void} copyFile ファイル1つのコピー
 * @param {CopyKind} kind 写す種類
 * @param {string} [rel=''] from の、元の oz/ からの相対パス（区切りは /、空なら最上位）
 */
function copyTree(from, to, copyFile, kind, rel = '') {
  mkdirSync(to);
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
    if (!kind.includes(path)) continue;
    if (entry.isDirectory()) copyTree(join(from, entry.name), join(to, entry.name), copyFile, kind, path);
    else if (entry.isFile()) copyFile(join(from, entry.name), join(to, entry.name));
  }
}

/**
 * 名前を変える。ほかのプログラムが一時的に開いている場合に備え、決まった code のときは間隔を空けてやり直す。
 * @param {Object} ctx 実行の設定（ops.rename・retryDelayMs）
 * @param {string} from 今の名前
 * @param {string} to 新しい名前
 */
function renameRetry(ctx, from, to) {
  for (let tries = 1; ; tries++) {
    try {
      ctx.ops.rename(from, to);
      return;
    } catch (err) {
      if (!RETRY_CODES.includes(err.code) || tries >= RENAME_TRIES) throw err;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ctx.retryDelayMs);
    }
  }
}

/**
 * コピーしたものを照合し、合わないときの行を返す（読めないときも失敗とする）。
 * @param {string} ozDir 照合するフォルダ
 * @param {string} listName ozDir の中の一覧のファイル名
 * @param {string} expected 期待する一覧の全文
 * @returns {string[]|null} 合えば null
 */
function verify(ozDir, listName, expected) {
  try {
    const result = compareOz(ozDir, listName, expected);
    return result.ok ? null : diffLines(result);
  } catch (err) {
    return [`  読めない: ${errorText(err)}`];
  }
}

/**
 * 写し先の oz/ を元の oz/ に入れ替える（順は先頭コメントの【入れ替えの順】。初めて写すときは【初めて写すとき】）。例外は中で受け、失敗の理由を必ず出す。
 * @param {Object} ctx 実行の設定
 * @param {CopyKind} kind 写す種類
 * @param {string} engineOz 元の oz フォルダ
 * @param {string} root 写し先のルート
 * @param {string} expected 調べたときに読んだ元の一覧から作った、写し先の一覧の全文
 * @param {boolean} first 初めて写す（写し先に oz が無い）なら true
 * @returns {boolean} 置き換えて照合が OK なら true（一時フォルダが残っても true）
 */
function replaceOz(ctx, kind, engineOz, root, expected, first) {
  const oz = join(root, 'oz');
  const temp = join(root, TEMP_NAME);
  const fresh = join(temp, 'new');
  const old = join(temp, 'old');
  const busy = 'ほかのプログラム（エディタ・静的サーバなど）が使っているときは、閉じてやり直す';
  const unchanged = first ? 'oz/ は作っていない' : `${kind.side}の oz/ は変わっていない`;

  try {
    mkdirSync(temp);
  } catch (err) {
    ctx.print(`結果: 失敗。一時フォルダを作れない（${errorText(err)}）。${unchanged}。`);
    return false;
  }

  /** 一時フォルダを消す。消せなければ、残ったことを出す。 */
  const discard = () => {
    try {
      ctx.ops.removeTree(temp);
    } catch (err) {
      ctx.print(`一時フォルダが残った: ${clean(temp)}（${errorText(err)}）。消してよい。`);
    }
  };
  /**
   * 失敗を出し、一時フォルダを消す。
   * @param {string} message 理由
   * @param {string[]} [lines=[]] 合わないパスなど
   * @returns {false} 常に false
   */
  const fail = (message, lines = []) => {
    lines.forEach((line) => ctx.print(line));
    discard();
    ctx.print(`結果: 失敗。${message}`);
    return false;
  };
  /**
   * 戻すことに失敗したときの表示。前の oz/ が中にあるので、一時フォルダは消さない。
   * @param {string} message 理由
   * @param {any} err 例外
   * @returns {false} 常に false
   */
  const stranded = (message, err) => {
    ctx.print(`前の oz/ は ${clean(old)} にある。一時フォルダは消していない。`);
    ctx.print(`戻し方: ${clean(oz)} があれば消し、${clean(old)} を oz という名前で${kind.side}のルートに戻してから、${clean(temp)} を消す。`);
    ctx.print(`結果: 失敗。${message}。前の oz/ に戻せなかった（${errorText(err)}）。${busy}。`);
    return false;
  };

  try {
    copyTree(engineOz, fresh, ctx.ops.copyFile, kind);
    // 一覧の名前が元と違うときは、元の一覧を写さず、期待する一覧を書く。
    if (kind.listName !== ENGINE_LIST) writeFileSync(join(fresh, kind.listName), expected);
  } catch (err) {
    return fail(`コピーに失敗した（${errorText(err)}）。${unchanged}。`);
  }
  const copied = verify(fresh, kind.listName, expected);
  if (copied) return fail(`コピーしたものの照合: NG。${unchanged}。`, copied);

  if (!first) {
    try {
      renameRetry(ctx, oz, old);
    } catch (err) {
      return fail(`oz の名前を変えられない（${errorText(err)}）。${busy}。${unchanged}。`);
    }
  }
  try {
    renameRetry(ctx, fresh, oz);
  } catch (err) {
    const message = `新しい oz の名前を変えられない（${errorText(err)}）`;
    if (first) return fail(`${message}。${busy}。${unchanged}。`);
    try {
      renameRetry(ctx, old, oz);
    } catch (restoreError) {
      return stranded(message, restoreError);
    }
    return fail(`${message}。${busy}。前の oz/ に戻した（変わっていない）。`);
  }

  const placed = verify(oz, kind.listName, expected);
  if (placed) {
    placed.forEach((line) => ctx.print(line));
    try {
      renameRetry(ctx, oz, join(temp, 'bad'));
      if (!first) renameRetry(ctx, old, oz);
    } catch (err) {
      if (!first) return stranded('置き換わった oz/ の照合: NG', err);
      ctx.print('一時フォルダは消していない。');
      ctx.print(`戻し方: ${clean(oz)} を消してから、${clean(temp)} を消す。`);
      ctx.print(`結果: 失敗。置き換わった oz/ の照合: NG。写した oz/ を取り除けなかった（${errorText(err)}）。${busy}。`);
      return false;
    }
    return fail(`置き換わった oz/ の照合: NG。${first ? '写した oz/ は取り除いた' : '前の oz/ に戻した'}。`);
  }

  try {
    ctx.ops.removeTree(temp);
  } catch (err) {
    const left = first ? '一時フォルダが残った' : '前の oz/ を含む一時フォルダが残った';
    ctx.print(`${left}: ${clean(temp)}（${errorText(err)}）。置き換えは成功していて、このフォルダは消してよい。`);
  }
  return true;
}

/**
 * 引数を読む。
 * @param {string[]} argv 引数
 * @returns {{folder: string, update: boolean}|null} 使い方の誤りなら null
 */
function parseArgs(argv) {
  const flags = argv.filter((arg) => arg.startsWith('-'));
  const folders = argv.filter((arg) => arg !== '' && !arg.startsWith('-'));
  if (flags.length > 1 || flags.some((flag) => flag !== '--update') || folders.length !== 1) return null;
  return { folder: folders[0], update: flags.length === 1 };
}

/**
 * 確かめるだけ、または置き換えと照合を行う。
 * @param {Object} ctx 既定値を入れた実行の設定
 * @param {CopyKind} kind 写す種類
 * @param {{folder: string, update: boolean}} args 引数
 * @returns {number} 終了コード
 */
function execute(ctx, kind, { folder, update }) {
  ctx.print(`${kind.command}: ${update ? '置き換えと照合' : '確かめるだけ（何も変えない）'}`);
  const target = kind.identify(ctx, folder);
  if (target.stop) {
    ctx.print(`止まった: ${target.stop}。何も変えていない。`);
    return 1;
  }
  const { root, engine } = target;
  const first = target.first === true;
  const gameTree = first ? null : treeState(ctx, root);
  if (update && gameTree?.state === 'notRoot') {
    ctx.print(`止まった: ${kind.side}のフォルダが${gameTree.reason}: ${clean(root)}。何も変えていない。`);
    return 1;
  }
  ctx.print(`元: ${clean(engine)}`);
  ctx.print(`${kind.side}: ${clean(root)}`);
  const report = investigate(ctx, kind, root, engine, gameTree);
  printReport(ctx, kind, report);
  if (!update) return report.match?.ok ? 0 : 1;

  if (report.replace === '要らない') {
    ctx.print('結果: 更新は要らない。何も変えていない。照合: OK');
    return 0;
  }
  if (report.replace !== '進める') {
    ctx.print('結果: 失敗。置き換えには進めない（上の「当てはまる」「確かめられなかった」を片づけてから、やり直す）。何も変えていない。');
    return 1;
  }
  if (!replaceOz(ctx, kind, join(engine, 'oz'), root, report.engineList, first)) return 1;
  if (first) {
    ctx.print(`結果: 初めて写した。版 ${report.engineVersion}。照合: OK`);
    return 0;
  }
  if (!report.match.ok) {
    ctx.print('前の oz/ は一覧と合っていなかった（前の中身は git の履歴に残っている）');
    diffLines(report.match).forEach((line) => ctx.print(line));
  }
  const { gameVersion: before, engineVersion: after } = report;
  const version = before === after ? `版 ${after} のまま（中身だけが変わった）` : `版 ${before} → ${after}`;
  ctx.print(`結果: 置き換えた。${version}。照合: OK`);
  return 0;
}

/**
 * 処理の本体。例外は外へ出さず、code とパスだけの1行にする。
 * @param {CopyKind} kind 写す種類
 * @param {string[]} argv `process.argv.slice(2)` の形の引数
 * @param {Object} [ctx={}] 差し替える設定（すべて任意）
 * @param {string} [ctx.engineRoot] 元のリポジトリ（コマンドの引数・環境変数では変えられない）
 * @param {string} [ctx.cwd] 相対パスの基準
 * @param {NodeJS.ProcessEnv} [ctx.env] git に渡す環境変数の元
 * @param {string} [ctx.git] git のコマンド名
 * @param {number} [ctx.gitTimeoutMs] git のコマンド1つの時間の上限
 * @param {number} [ctx.retryDelayMs] 名前の変更をやり直す間隔
 * @param {(line: string) => void} [ctx.print] 1行の出力先
 * @param {{copyFile?: Function, rename?: Function, removeTree?: Function}} [ctx.ops] ファイルの操作
 * @returns {number} 終了コード（0 か 1）
 */
export function runCopy(kind, argv, ctx = {}) {
  const full = {
    engineRoot: resolve(dirname(fileURLToPath(import.meta.url)), '..'),
    cwd: process.cwd(),
    env: process.env,
    git: 'git',
    // 2回の fetch を合わせて 60 秒までにする（呼ぶ側のコマンドの時間の上限を超えないため）。
    gitTimeoutMs: 30000,
    retryDelayMs: 200,
    print: console.log,
    ...ctx,
    ops: { copyFile: copyFileSync, rename: renameSync, removeTree, ...ctx.ops },
  };
  try {
    const args = parseArgs(argv);
    if (!args) {
      full.print(kind.usage);
      return 1;
    }
    return execute(full, kind, args);
  } catch (err) {
    full.print(`結果: 失敗。予期しないエラー（${errorText(err)}）`);
    return 1;
  }
}
