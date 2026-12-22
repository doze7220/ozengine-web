/**
 * 責務: 試聴ページの画面。音のファイルを調べてロードする進行、読み込み中の表示、窓への入力と描画の受け渡し。
 */
import { Assets, Scene } from 'oz';
import { createSoundTestWindow } from './soundTestWindow.js';

/**
 * @typedef {{ width: number, height: number }} Screen 解像度
 */

/** 「読み込み中」の表示文字 */
const LOADING_TEXT = '読み込み中';
/** 「読み込み中」のフォント */
const LOADING_FONT = '32px sans-serif';
/** 「読み込み中」の文字の色 */
const LOADING_COLOR = '#ffffff';

/** 知らせの理由: 効果音の一覧に曲が書かれている */
const SONG_IN_SE_REASON = '種類が違います。これは曲です。js/soundFiles.js の SONG_FILES（曲の一覧）に書いてください';
/** 知らせの理由: 曲の一覧に効果音が書かれている */
const SE_IN_SONG_REASON = '種類が違います。これは効果音です。js/soundFiles.js の SE_FILES（効果音の一覧）に書いてください';

/**
 * 一覧のファイルを調べて、窓に渡す形にする。
 * @param {ReadonlyArray<{ name: string, path: string }>} files 一覧
 * @param {boolean} wantsSong 曲の一覧なら true、効果音の一覧なら false
 * @param {string} wrongKindReason データに誤りが無く、種類が一覧に合わないときの理由
 * @returns {Promise<Array<{ name: string, path: string, error: string | null }>>} error はデータの誤りか種類の違いの理由（正しければ null）
 */
function checkFiles(files, wantsSong, wrongKindReason) {
  return Promise.all(
    files.map(async ({ name, path }) => {
      const { kind, error } = await Assets.chipInfo(path);
      const wrongKind = (kind === 'song') === wantsSong ? null : wrongKindReason;
      return { name, path, error: error ?? wrongKind };
    }),
  );
}

/** 試聴ページの画面。音を調べてロードし、終わったら窓を出す */
export class SoundTestScene extends Scene {
  /**
   * @param {Object} options オプション
   * @param {Screen} options.screen 解像度
   * @param {string} options.layer 描くレイヤー名
   * @param {ReadonlyArray<{ name: string, path: string }>} options.effects 効果音の一覧
   * @param {ReadonlyArray<{ name: string, path: string }>} options.songs 曲の一覧
   */
  constructor({ screen, layer, effects, songs }) {
    super();
    /** @type {Screen} 解像度 */
    this.screen = screen;
    /** @type {string} 描くレイヤー名 */
    this.layer = layer;
    /** @type {ReadonlyArray<{ name: string, path: string }>} 効果音の一覧 */
    this.effects = effects;
    /** @type {ReadonlyArray<{ name: string, path: string }>} 曲の一覧 */
    this.songs = songs;
    /** @type {ReturnType<typeof createSoundTestWindow> | null} 窓（読み込みが終わるまで null） */
    this.window = null;
  }

  /**
   * 音を調べてロードし、終わったら窓を作る。
   * @returns {void}
   */
  init() {
    this.load();
  }

  /**
   * 2つの一覧の全部のファイルを調べ、誤りがなく種類が一覧に合うものだけを（パスを音の名前にして）ロードしてから、窓を作る。
   * @returns {Promise<void>}
   */
  async load() {
    const [effects, songs] = await Promise.all([
      checkFiles(this.effects, false, SONG_IN_SE_REASON),
      checkFiles(this.songs, true, SE_IN_SONG_REASON),
    ]);
    const playable = [...effects, ...songs].filter((item) => item.error === null);
    const sounds = Object.fromEntries(playable.map(({ path }) => [path, path]));
    await Assets.load({ sounds });
    this.window = createSoundTestWindow({ effects, songs });
  }

  /**
   * 窓を描く。窓ができるまでは、画面の中央に「読み込み中」を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @param {string} layer レイヤー名
   * @returns {void}
   */
  draw(ctx, layer) {
    if (layer !== this.layer) return;
    if (this.window) {
      this.window.draw(ctx);
      return;
    }
    ctx.save();
    ctx.fillStyle = LOADING_COLOR;
    ctx.font = LOADING_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(LOADING_TEXT, this.screen.width / 2, this.screen.height / 2);
    ctx.restore();
  }

  /**
   * ポインタ入力を窓へ渡す（窓ができるまでは何もしない）。
   * @param {{ type: string, x: number, y: number }} pointer ポインタ入力
   * @returns {void}
   */
  onPointer(pointer) {
    this.window?.onPointer(pointer);
  }

  /**
   * ホイールを窓へ渡す（窓ができるまでは何もしない）。
   * @param {{ x: number, y: number, deltaY: number }} wheel ホイール入力
   * @returns {void}
   */
  onWheel(wheel) {
    this.window?.onWheel(wheel);
  }
}
