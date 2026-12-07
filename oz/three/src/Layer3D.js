/**
 * @fileoverview 責務: 3D の層の公開API Layer3D（attach・setBackground・addGround・addImageGround・addBillboard）と立て看板の操作の物の、
 * 使える時期の確認と検証の呼び出し（中身は Layer3DArgs.js）、読み込み時の登録、Layer3DView への委譲。Three.js を import しない。
 */
import { registerLayer3D } from '../../src/Layer3DSlot.js';
import { Layer3DView } from './Layer3DView.js';
import {
  assertBillboardSpec,
  assertColor,
  assertFlipped,
  assertFrame,
  assertGroundSpec,
  assertImageGroundSpec,
  assertPosition,
  assertTextureSize,
} from './Layer3DArgs.js';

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
 * 立て看板の操作のための物（Layer3D.addBillboard の戻り値）。凍結されている。
 * どの操作も結果は次の描画から反映される。取り除く・隠す・薄くする操作は無い。
 * @typedef {object} Layer3DBillboardHandle
 * @property {(frame: {x: number, y: number, width: number, height: number}) => void} setFrame
 *   コマを切り替える（同じ画像の別の範囲）。x・y は 0 以上の整数、width・height は 1 以上の整数
 * @property {(flipped: boolean) => void} setFlipped 左右を反転する（true）・元に戻す（false）
 * @property {(x: number, y: number) => void} setPosition 足元の位置を変える（地図の座標、有限の数値）
 */

/**
 * 立て看板の操作のための物を作る。各操作は引数を検証（文の頭は `[oz] Layer3D.billboard.<操作名>: `）してから
 * 立て看板（Layer3DBillboard）へ渡す。コマは写して渡す（呼び出し側がコマのオブジェクトを後から書き換えても影響しない）。
 * @param {import('./Layer3DBillboard.js').Layer3DBillboard} billboard Layer3DView.addBillboard が返した立て看板
 * @returns {Layer3DBillboardHandle} 凍結した操作の物
 */
function createBillboardHandle(billboard) {
  return Object.freeze({
    setFrame(frame) {
      assertFrame('billboard.setFrame', frame);
      billboard.setFrame({ x: frame.x, y: frame.y, width: frame.width, height: frame.height });
    },
    setFlipped(flipped) {
      assertFlipped('billboard.setFlipped', flipped);
      billboard.setFlipped(flipped);
    },
    setPosition(x, y) {
      assertPosition('billboard.setPosition', x, y);
      billboard.setPosition(x, y);
    },
  });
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
    assertGroundSpec(ground);
    v.addGround({ x: ground.x, y: ground.y, width: ground.width, height: ground.height, color: ground.color });
  },

  /**
   * 画像の地面を1枚足す。Engine.start の後（最初のシーンの init の中でもよい）に使える。取り除く・動かす操作は無い。
   * 画像の 1 画素 = 地図の 1 単位で、(x, y) から幅 image.width・高さ image.height の範囲を覆う。
   * 確かめる順は、使える時期（Engine.start の後か）→ 引数の形 → テクスチャの大きさ（Layer3DArgs.js の先頭のコメントの決まり）。
   * @param {{x: number, y: number, image: HTMLImageElement|HTMLCanvasElement}} ground
   *   地面の設定。x・y は左上（地図の座標、有限の数値）、image は Assets.image(名前) が返す画像
   * @returns {void}
   * @throws {Error} Engine.start の前のとき、引数が正しくないとき、画像の大きさがテクスチャの上限を超えるとき
   */
  addImageGround(ground) {
    const v = requireView('addImageGround');
    assertImageGroundSpec(ground);
    assertTextureSize('addImageGround', ground.image, v.maxTextureSize);
    v.addImageGround({ x: ground.x, y: ground.y, image: ground.image });
  },

  /**
   * 立て看板（常にカメラのほうを向く、画像のコマ1枚）を1枚足し、操作のための物を返す。
   * Engine.start の後（最初のシーンの init の中でもよい）に使える。画像の 1 画素 = 地図の 1 単位で立てる。
   * 足元の換算は Layer3DFrame.js の footToTopLeft（左上 = (x - floor(width / 2), y - height)）。
   * 確かめる順は、使える時期（Engine.start の後か）→ 引数の形 → テクスチャの大きさ（Layer3DArgs.js の先頭のコメントの決まり）。
   * コマは写して渡す。
   * @param {{image: HTMLImageElement|HTMLCanvasElement, frame: {x: number, y: number, width: number, height: number}, x: number, y: number, flipped?: boolean}} billboard
   *   立て看板の設定。image は Assets.image(名前) が返す画像、frame は画像の中のコマ（x・y は 0 以上の整数、width・height は 1 以上の整数）、
   *   x・y は足元（地図の座標、有限の数値）、flipped は左右の反転（省略可、既定 false）
   * @returns {Layer3DBillboardHandle} 立て看板の操作のための物（setFrame・setFlipped・setPosition）
   * @throws {Error} Engine.start の前のとき、引数が正しくないとき、画像の大きさがテクスチャの上限を超えるとき
   */
  addBillboard(billboard) {
    const v = requireView('addBillboard');
    assertBillboardSpec(billboard);
    assertTextureSize('addBillboard', billboard.image, v.maxTextureSize);
    const frame = billboard.frame;
    return createBillboardHandle(
      v.addBillboard({
        image: billboard.image,
        frame: { x: frame.x, y: frame.y, width: frame.width, height: frame.height },
        x: billboard.x,
        y: billboard.y,
        flipped: billboard.flipped === true,
      }),
    );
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
   * 3D の層の動き（カメラ・不透明度）を進める（GameLoop が固定ティックごとに、Scenes.update の前に呼ぶ）。
   * @param {number} dt 1ティックの長さ（ミリ秒。timeScale の影響を受けない）
   * @returns {void}
   */
  tick(dt) {
    view.tick(dt);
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
