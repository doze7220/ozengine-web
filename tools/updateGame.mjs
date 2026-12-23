/**
 * 責務: ゲームの oz/ を、このリポジトリの oz/ で丸ごと置き換えてよいかを調べ、指紋を照合し、許されたときだけ置き換える入口。
 * このリポジトリだけに置き、ゲームには写さない。
 */
/*
 * 調べ・照合・入れ替えの本体は ozCopy.mjs にあり、ここはゲームの見分け・写すもの・呼び方（KIND）を持つ。
 * 入れ替えの順、使ってよい git のコマンド、出してよいもの、終了コードは、ozCopy.mjs の先頭に書く。
 *
 * 使い方: `node "<このリポジトリ>/tools/updateGame.mjs" <ゲームのフォルダ> [--update]`
 *  - --update が無ければ確かめるだけ（何も変えない）。--update があれば置き換えと照合。
 *  - フォルダは、絶対パスか、今いる場所からの相対パス。コピー元はこのスクリプトがあるリポジトリの oz/ で、引数や環境変数では変えられない。
 *
 * 【止まる条件】
 *  - ほかに何があっても止まる: 音だけを写したプロジェクト（oz/SOUND_FINGERPRINTS.txt がある）。tools/updateSound.mjs を案内する。
 *  - ほかを調べずに止まる: フォルダが無い、OZ Engine を使うゲームのルートでない（oz/VERSION・oz/FINGERPRINTS.txt が無い、oz が実体のフォルダでない）、
 *    OZ Engine 自身か、その写し（tools/checkRepo.mjs がある）。--update では、git の作業ツリーのルートでないときも。
 *  - 一覧を全部出してから、置き換えに進まない: エンジンの「未コミットの変更（oz/ だけ）・origin より古い・指紋」、
 *    ゲームの「未コミットの変更（oz/ の中の無視されるファイルを含む）・origin より古い・前回の一時フォルダ」のどれかが「問題なし」でない。
 *    ゲームの照合の NG だけでは止まらない。エンジン側がすべて問題なしで、一覧が元と同じで照合も OK なら「要らない」。
 *    プッシュしていないコミットは、件数を知らせるだけ。
 */
import { join } from 'node:path';
import { isDirectRun } from '../oz/tools/checkRunner.mjs';
import { ENGINE_LIST, clean, findEngine, leftoverHint, lstatOrNull, resolveRoot, runCopy } from './ozCopy.mjs';

export { TEMP_NAME, removeTree } from './ozCopy.mjs';

/** 使い方の表示。 */
const USAGE = '使い方: node tools/updateGame.mjs <ゲームのフォルダ> [--update]（--update が無ければ確かめるだけ）';

/**
 * 渡されたフォルダが、置き換えや照合をしてよいゲームのルートかを確かめる。
 * @param {Object} ctx 実行の設定
 * @param {string} folder 引数のフォルダ
 * @returns {{root: string, engine: string}|{stop: string}} 実際のパス、または止まる理由
 */
function identify(ctx, folder) {
  const found = resolveRoot(ctx, folder);
  if (found.stop) return found;
  const { root } = found;
  if (lstatOrNull(join(root, 'oz', 'SOUND_FINGERPRINTS.txt'))) {
    return { stop: `音だけを写したプロジェクトなので tools/updateSound.mjs を使う: ${clean(root)}` };
  }
  const source = findEngine(ctx, root);
  if (source.stop) return source;
  const notGame = (why) => ({ stop: `OZ Engine を使うゲームのルートでない（${why}）: ${clean(root)}${leftoverHint(root, KIND)}` });
  const oz = lstatOrNull(join(root, 'oz'));
  if (!oz) return notGame('oz が無い');
  if (oz.isSymbolicLink() || !oz.isDirectory()) return notGame('oz が実体のフォルダでない');
  for (const name of ['VERSION', ENGINE_LIST]) {
    if (!lstatOrNull(join(root, 'oz', name))?.isFile()) return notGame(`oz/${name} が無い`);
  }
  return { root, engine: source.engine };
}

/** ゲームの oz/ を丸ごと置き換えるときの、写す種類。 */
const KIND = Object.freeze({
  command: 'updateGame',
  usage: USAGE,
  side: 'ゲーム',
  listName: ENGINE_LIST,
  identify,
  includes: () => true,
  expectedList: (engineList) => engineList,
  lostOzAdvice: ' を消し、oz/ は git の履歴から戻す',
});

/**
 * ゲームの oz/ の確かめ、または置き換えを行う。
 * @param {string[]} argv `process.argv.slice(2)` の形の引数
 * @param {Object} [ctx={}] 差し替える設定（中身は ozCopy.mjs の runCopy）
 * @returns {number} 終了コード（0 か 1）
 */
export function run(argv, ctx = {}) {
  return runCopy(KIND, argv, ctx);
}

if (isDirectRun(import.meta.url)) process.exitCode = run(process.argv.slice(2), {});
