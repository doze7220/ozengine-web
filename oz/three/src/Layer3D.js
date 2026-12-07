/**
 * @fileoverview 責務: 3D の層の公開API Layer3D（attach・setBackground・addGround）の引数の検証と使える時期の確認、読み込み時の登録、Layer3DView への委譲。
 * Three.js を import しない。
 */
import { registerLayer3D } from '../../src/Layer3DSlot.js';
import { Layer3DView } from './Layer3DView.js';

/**
 * 色の形（'#rgb' か '#rrggbb'）。
 * @type {RegExp}
 */
const COLOR_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/**
 * attach で渡された 3D の canvas（まだ渡されていなければ null）。
 * @type {HTMLCanvasElement|null}
 */
let attachedCanvas = null;

/**
 * Engine.start が hook.start で作った描画器（hook.start の前は null。null でなければ Engine.start は始まっている）。
 * @type {Layer3DView|null}
 */
let view = null;

/**
 * 色の形を確かめる。
 * @param {string} operation エラーの文に入れる操作名（'setBackground' など）
 * @param {*} color 確かめる値
 * @returns {void}
 * @throws {Error} '#rgb' か '#rrggbb' の形の文字列でないとき
 */
function assertColor(operation, color) {
  if (typeof color !== 'string' || !COLOR_PATTERN.test(color)) {
    throw new Error(`[oz] Layer3D.${operation}: color は '#rgb' か '#rrggbb' の形の文字列で指定してください`);
  }
}

/**
 * Engine.start の後（hook.start の後）であることを確かめ、描画器を返す。
 * @param {string} operation エラーの文に入れる操作名
 * @returns {Layer3DView} 描画器
 * @throws {Error} Engine.start の前のとき
 */
function requireView(operation) {
  if (view === null) {
    throw new Error(`[oz] Layer3D.${operation}: Engine.start の前には使えません`);
  }
  return view;
}

/**
 * 3D の層の公開API。import { Layer3D } from 'oz/three' で使う。
 */
export const Layer3D = {
  /**
   * 3D の canvas を渡す。Engine.start の前に1回だけ呼ぶ。
   * @param {HTMLCanvasElement} canvas 3D を描く canvas 要素（大きさ・画素数は Engine が当てる）
   * @returns {void}
   * @throws {Error} canvas でないとき、すでに渡したとき、Engine.start の後のとき
   */
  attach(canvas) {
    if (canvas === null || typeof canvas !== 'object' || typeof canvas.getContext !== 'function') {
      throw new Error('[oz] Layer3D.attach: canvas (canvas 要素) が渡されていません');
    }
    if (view !== null) {
      throw new Error('[oz] Layer3D.attach: Engine.start の後には使えません');
    }
    if (attachedCanvas !== null) {
      throw new Error('[oz] Layer3D.attach: すでに canvas を渡しています');
    }
    attachedCanvas = canvas;
  },

  /**
   * 背景色（地面の外に見える色）を決める。呼ばないときは '#000000'。Engine.start の後（最初のシーンの init の中でもよい）に使える。
   * @param {string} color '#rgb' か '#rrggbb' の色
   * @returns {void}
   * @throws {Error} Engine.start の前のとき、色の形が違うとき
   */
  setBackground(color) {
    const v = requireView('setBackground');
    assertColor('setBackground', color);
    v.setBackground(color);
  },

  /**
   * 単色の地面を1枚足す。Engine.start の後（最初のシーンの init の中でもよい）に使える。取り除く・動かす操作は無い。
   * @param {{x: number, y: number, width: number, height: number, color: string}} ground
   *   地面の設定。x・y は左上（地図の座標）、width・height は大きさ（正の有限数）、color は '#rgb' か '#rrggbb'
   * @returns {void}
   * @throws {Error} Engine.start の前のとき、引数が正しくないとき
   */
  addGround(ground) {
    const v = requireView('addGround');
    if (ground === null || typeof ground !== 'object') {
      throw new Error('[oz] Layer3D.addGround: ground (地面の設定オブジェクト) が渡されていません');
    }
    if (!Number.isFinite(ground.x) || !Number.isFinite(ground.y)) {
      throw new Error('[oz] Layer3D.addGround: x / y は有限の数値で指定してください');
    }
    if (!(Number.isFinite(ground.width) && ground.width > 0) || !(Number.isFinite(ground.height) && ground.height > 0)) {
      throw new Error('[oz] Layer3D.addGround: width / height は正の有限数で指定してください');
    }
    assertColor('addGround', ground.color);
    v.addGround({ x: ground.x, y: ground.y, width: ground.width, height: ground.height, color: ground.color });
  },
};

// 読み込み時の登録。Engine.start が lockLayer3D で受け取る口（Layer3DHook。型は oz/src/Layer3DSlot.js）。
registerLayer3D({
  /**
   * 渡された 3D の canvas を返す（Engine.start が1回読む）。
   * @returns {HTMLCanvasElement|null} attach で渡された canvas（未指定なら null）
   */
  getCanvas() {
    return attachedCanvas;
  },

  /**
   * 描画器を作る（Engine.start が、検証の後・Screen を作る前に1回呼ぶ）。WebGL が使えなければ例外を投げる。
   * @param {number} width 論理解像度の幅
   * @param {number} height 論理解像度の高さ
   * @returns {void}
   */
  start(width, height) {
    view = new Layer3DView(attachedCanvas, width, height);
  },

  /**
   * 3D の層を描く（GameLoop が毎フレーム、更新の後・2D の描画の前に呼ぶ）。
   * time は今は使わない（後の動きのために 2D の draw と同じ値を受け取る）。
   * @param {object} time 2D の draw に渡すのと同じ時間の値
   * @returns {void}
   */
  render(time) {
    view.render();
  },
});
