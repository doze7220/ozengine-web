/**
 * 責務: 音だけのプロジェクトの oz/ に、このリポジトリの oz/ の音の部分だけを写してよいかを調べ、指紋を照合し、許されたときだけ写す入口。
 * 写すファイルの一覧を持つ。このリポジトリだけに置き、プロジェクトには写さない。
 */
/*
 * 調べ・照合・入れ替えの本体は ozCopy.mjs にあり、ここは音だけのプロジェクトの見分け・写すもの・呼び方（KIND）を持つ。
 * 入れ替えの順、使ってよい git のコマンド、出してよいもの、終了コードは、ozCopy.mjs の先頭に書く。
 *
 * 使い方: `node "<このリポジトリ>/tools/updateSound.mjs" <プロジェクトのフォルダ> [--update]`
 *  - --update が無ければ確かめるだけ（何も変えない）。--update があれば、写す（置き換える）と照合。
 *  - フォルダは、絶対パスか、今いる場所からの相対パス。コピー元はこのスクリプトがあるリポジトリの oz/ で、引数や環境変数では変えられない。
 *  - 写し先の指紋の一覧は oz/SOUND_FINGERPRINTS.txt（元の一覧から、写すファイルの行だけを抜き出したもの）。
 *
 * 【止まる条件】
 *  - ほかを調べずに止まる: フォルダが無い、OZ Engine 自身か、その写し（tools/checkRepo.mjs がある）、oz が実体のフォルダでない、
 *    oz/FINGERPRINTS.txt か oz/index.js がある（ゲームなので updateGame.mjs を使う）、oz があるのに oz/SOUND_FINGERPRINTS.txt と oz/VERSION が
 *    そろっていない。写し直しの --update では、git の作業ツリーのルートでないときも。
 *  - 一覧を全部出してから、置き換えに進まない: ozCopy.mjs が調べる項目のどれかが「問題なし」でない（写すファイルが元の一覧に無いときは、
 *    エンジンの「指紋」が「確かめられなかった」になる）。
 *
 * 【初めて写すとき】oz が無いフォルダ。プロジェクトは git でなくてもよく、git は調べない（違いは ozCopy.mjs の先頭に書く）。
 */
import { join } from 'node:path';
import { isDirectRun } from '../oz/tools/checkRunner.mjs';
import { ENGINE_LIST, clean, findEngine, leftoverHint, lstatOrNull, resolveRoot, runCopy } from './ozCopy.mjs';

export { TEMP_NAME, removeTree } from './ozCopy.mjs';

/** 使い方の表示。 */
const USAGE = '使い方: node tools/updateSound.mjs <プロジェクトのフォルダ> [--update]（--update が無ければ確かめるだけ）';

/** 写し先の指紋の一覧のファイル名（oz/ の最上位）。 */
const SOUND_LIST = 'SOUND_FINGERPRINTS.txt';

/**
 * 写すファイルの一覧（oz/ からの相対パス）。一覧はここだけに持つ。
 * oz/sound.js から import で届くファイルが増えたら、ここに足す（test/updateSound.files.test.js が見張る）。
 * 第三者のコードは含めない（oz/three/ の下のファイルは1つも入れない）。写し先のプロジェクトに、MIT などのライセンス表記の義務を持ち込まないため。
 */
export const SOUND_FILES = Object.freeze([
  'sound.js',
  'src/Assets.js',
  'src/ChipCheck.js',
  'src/ChipFormat.js',
  'src/ChipSongFormat.js',
  'src/ChipSongSynth.js',
  'src/ChipSynth.js',
  'src/Sound.js',
  'VERSION',
  'ENGINE_API.md',
  'SETUP.md',
]);

/** 写すファイルと、その途中のフォルダ（oz/ からの相対パス）。 */
const INCLUDED = new Set(SOUND_FILES.flatMap((file) => file.split('/').map((_, i, parts) => parts.slice(0, i + 1).join('/'))));

/**
 * 元の指紋の一覧から、写すファイルの行だけを、元の順のまま抜き出す。
 * @param {string} engineList 元の一覧の全文（CR 無し）
 * @returns {string} 写し先の一覧の全文
 * @throws {Error} 写すファイルが元の一覧に無いとき（reason に理由を持つ）
 */
function expectedList(engineList) {
  const wanted = new Set(SOUND_FILES);
  const picked = new Map();
  for (const line of engineList.split('\n')) {
    const match = /^[0-9a-f]{64} {2}(.+)$/.exec(line);
    if (match && wanted.has(match[1])) picked.set(match[1], line);
  }
  const absent = SOUND_FILES.find((file) => !picked.has(file));
  if (absent) throw Object.assign(new Error('list'), { reason: `写すファイルが元の一覧に無い: ${absent}` });
  return [...picked.values()].map((line) => `${line}\n`).join('');
}

/**
 * 渡されたフォルダが、写したり照合したりしてよい音だけのプロジェクトかを確かめる（上から順に見る）。
 * @param {Object} ctx 実行の設定
 * @param {string} folder 引数のフォルダ
 * @returns {{root: string, engine: string, first: boolean}|{stop: string}} 実際のパス（first は oz がまだ無いとき）、または止まる理由
 */
function identify(ctx, folder) {
  const found = resolveRoot(ctx, folder);
  if (found.stop) return found;
  const { root } = found;
  const source = findEngine(ctx, root);
  if (source.stop) return source;
  const { engine } = source;
  const oz = lstatOrNull(join(root, 'oz'));
  if (!oz) return { root, engine, first: true };
  const notSound = (why) => ({ stop: `音だけを写した oz/ でない（${why}）: ${clean(root)}${leftoverHint(root, KIND)}` });
  if (oz.isSymbolicLink() || !oz.isDirectory()) return notSound('oz が実体のフォルダでない');
  if ([ENGINE_LIST, 'index.js'].some((name) => lstatOrNull(join(root, 'oz', name)))) {
    const mixed = lstatOrNull(join(root, 'oz', SOUND_LIST))
      ? `。oz/${SOUND_LIST} もあり、2つの写し方が混ざっている。ゲームと音だけのプロジェクトのどちらかを確かめて、oz/ を git の履歴から戻す`
      : '';
    return { stop: `ゲーム（oz/ を丸ごと持つプロジェクト）なので tools/updateGame.mjs を使う: ${clean(root)}${mixed}` };
  }
  for (const name of [SOUND_LIST, 'VERSION']) {
    if (!lstatOrNull(join(root, 'oz', name))?.isFile()) return notSound(`oz/${name} が無い`);
  }
  return { root, engine, first: false };
}

/** 音の部分だけを写すときの、写す種類。 */
const KIND = Object.freeze({
  command: 'updateSound',
  usage: USAGE,
  side: 'プロジェクト',
  listName: SOUND_LIST,
  identify,
  includes: (rel) => INCLUDED.has(rel),
  expectedList,
  lostOzAdvice: ' を消す（前に oz/ を写してあったなら、oz/ は git の履歴から戻す）',
});

/**
 * 音だけのプロジェクトの oz/ の確かめ、または写す（置き換える）ことを行う。
 * @param {string[]} argv `process.argv.slice(2)` の形の引数
 * @param {Object} [ctx={}] 差し替える設定（中身は ozCopy.mjs の runCopy）
 * @returns {number} 終了コード（0 か 1）
 */
export function run(argv, ctx = {}) {
  return runCopy(KIND, argv, ctx);
}

if (isDirectRun(import.meta.url)) process.exitCode = run(process.argv.slice(2), {});
