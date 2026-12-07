/**
 * @fileoverview 責務: Three.js の描画器とシーンの作成・保持、背景色、地面（単色・画像）・カメラの組み立て（地面の置いた順の番号）、描画先を通した描画。
 * canvas の大きさ・style は書かない（表示の大きさと画素数は Screen だけが求める）。
 */
import { Scene, WebGLRenderer } from 'three';
import { createDefaultCamera } from './Layer3DCamera.js';
import { applyRendererColorSettings, toColor } from './Layer3DColor.js';
import { createGround, createImageGround } from './Layer3DGround.js';
import { Layer3DMaterials } from './Layer3DMaterials.js';
import { Layer3DPixelTarget } from './Layer3DPixelTarget.js';

/**
 * 背景色の既定（Layer3D.setBackground を呼ばないときの色）。
 * @type {string}
 */
export const DEFAULT_BACKGROUND = '#000000';

/**
 * 3D の層の描画器。Three.js の描画器・シーン・既定のカメラ・論理解像度の描画先を持ち、毎フレーム描画先に描いて canvas の今の画素数へ写す。
 * canvas の大きさ・style は Screen が当てたものを読むだけで、setSize・setPixelRatio を呼ばない
 * （setSize は canvas の width・height と style を書き換え、Screen の値とぶつかるため）。画素の倍率は既定の 1 のまま使う。
 * 時間を自分で取得せず、ループも持たない（呼ぶのは GameLoop だけ）。
 */
export class Layer3DView {
  /**
   * 描画器・シーン・既定のカメラを作る。
   * WebGL（WebGL 2）のコンテキストを作れないときは、Three.js の例外を cause に入れて Error を投げる（黙って 2D だけにしない）。
   * @param {HTMLCanvasElement} canvas 3D の canvas（大きさは Screen が当てる）
   * @param {number} width 論理解像度の幅
   * @param {number} height 論理解像度の高さ
   * @throws {Error} WebGL が使えないとき
   */
  constructor(canvas, width, height) {
    try {
      this._renderer = new WebGLRenderer({ canvas, antialias: false });
    } catch (cause) {
      throw new Error(
        '[oz] Engine.start: WebGL が使えないため 3D の層を作れません（ブラウザか端末が WebGL 2 に対応していないか、無効になっています）',
        { cause },
      );
    }
    applyRendererColorSettings(this._renderer);
    this._canvas = canvas;
    this._scene = new Scene();
    this._scene.background = toColor(DEFAULT_BACKGROUND);
    this._camera = createDefaultCamera(width, height);
    this._materials = new Layer3DMaterials();
    this._target = new Layer3DPixelTarget(width, height);
    /** 置いた地面の数。次の地面の renderOrder（置いた順の番号）になる。 */
    this._groundCount = 0;
  }

  /**
   * 背景色（地面の外に見える色）を変える。色の形の検証は呼び出し側（Layer3D）が済ませている前提。
   * @param {string} color '#rgb' か '#rrggbb' の色
   * @returns {void}
   */
  setBackground(color) {
    this._scene.background = toColor(color);
  }

  /**
   * 単色の地面を1枚足す。引数の検証は呼び出し側（Layer3D）が済ませている前提。
   * 置いた順の番号を renderOrder に振るので、後から置いた地面が上に重なる（深さは使わない）。
   * @param {import('./Layer3DGround.js').GroundSpec} ground 地面の設定
   * @returns {void}
   */
  addGround(ground) {
    const mesh = createGround(ground, this._materials.colorMaterial(ground.color));
    mesh.renderOrder = this._groundCount++;
    this._scene.add(mesh);
  }

  /**
   * 画像の地面を1枚足す。引数の検証は呼び出し側（Layer3D）が済ませている前提。
   * 単色の地面と同じ番号（_groundCount）を renderOrder に振るので、単色と画像が混ざっても置いた順で重なる。
   * 同じ画像は同じ材質（テクスチャ）を共有する。
   * @param {import('./Layer3DGround.js').ImageGroundSpec} ground 画像の地面の設定
   * @returns {void}
   */
  addImageGround(ground) {
    const mesh = createImageGround(ground, this._materials.imageMaterial(ground.image));
    mesh.renderOrder = this._groundCount++;
    this._scene.add(mesh);
  }

  /**
   * この端末で使えるテクスチャの大きさの上限（画素）。Three.js は上限を超える画像を黙って縮めるので、呼び出し側が先に確かめる。
   * @returns {number} 上限（幅・高さそれぞれ）
   */
  get maxTextureSize() {
    return this._renderer.capabilities.maxTextureSize;
  }

  /**
   * 描く。シーンを論理解像度の描画先に描き、描画先を canvas の今の画素数いっぱいに最も近い画素で写す。
   * カメラの写す範囲は論理解像度で固定なので、画素数が変わっても 2D と同じ割合で伸び縮みする。
   * canvas の width・height は読むだけで書かない。
   * @returns {void}
   */
  render() {
    this._target.render(this._renderer, this._scene, this._camera, this._canvas.width, this._canvas.height);
  }
}
