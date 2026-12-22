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

/** 試聴ページの画面。音を調べてロードし、終わったら窓を出す */
export class SoundTestScene extends Scene {
  /**
   * @param {Object} options オプション
   * @param {Screen} options.screen 解像度
   * @param {string} options.layer 描くレイヤー名
   * @param {ReadonlyArray<{ name: string, path: string }>} options.files 音の一覧
   */
  constructor({ screen, layer, files }) {
    super();
    /** @type {Screen} 解像度 */
    this.screen = screen;
    /** @type {string} 描くレイヤー名 */
    this.layer = layer;
    /** @type {ReadonlyArray<{ name: string, path: string }>} 音の一覧 */
    this.files = files;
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
   * 全部のファイルを調べ、誤りのないものだけを（パスを音の名前にして）ロードしてから、窓を作る。
   * @returns {Promise<void>}
   */
  async load() {
    const items = await Promise.all(
      this.files.map(async ({ name, path }) => ({ name, path, ...(await Assets.chipInfo(path)) })),
    );
    const sounds = Object.fromEntries(items.filter((item) => item.error === null).map(({ path }) => [path, path]));
    await Assets.load({ sounds });
    this.window = createSoundTestWindow(items);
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
