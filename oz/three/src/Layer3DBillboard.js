/**
 * @fileoverview 責務: 立て看板1枚の Three.js の物体と状態（画像・コマ・反転・足元・置いた順の番号）を持ち、描く前に形・位置・向きを合わせる。
 * 引数の検証はしない。
 */
import { Mesh, PlaneGeometry } from 'three';
import { mapToWorld } from './Layer3DCoords.js';
import { billboardQuad } from './Layer3DFrame.js';

/**
 * 立て看板の設定（検証済みのもの）。
 * @typedef {object} BillboardSpec
 * @property {{width: number, height: number}} image Assets.image(名前) が返す画像（width・height は 1 以上の整数）
 * @property {import('./Layer3DFrame.js').FrameRect} frame コマ（画像の中の左上と幅・高さ）
 * @property {number} x 足元の地図の x
 * @property {number} y 足元の地図の y
 * @property {boolean} flipped 左右を反転するか
 */

/**
 * 立て看板1枚。画像の 1 画素 = 地図の 1 単位の大きさで、常にカメラの面に平行に立つ（カメラのほうを向く）。
 * 立て看板の中の座標は、原点が足元、X はカメラの右、Y はカメラの上。
 * 形（四隅の位置と読み取り位置）は、コマ・反転が変わったときだけ `sync` で書き直す。位置と向きは毎回合わせる。
 * 引数の検証は呼び出し側（Layer3D）が済ませている前提。
 */
export class Layer3DBillboard {
  /**
   * @param {BillboardSpec} spec 立て看板の設定
   * @param {import('three').Material} material 材質（画像ごとに共有される。Layer3DMaterials.imageMaterial が返す）
   * @param {number} seq 置いた順の番号（描く順の最後の決め手。小さいほど先に置いた）
   */
  constructor({ image, frame, x, y, flipped }, material, seq) {
    /** @private @type {number} 画像の幅 */
    this._imageWidth = image.width;
    /** @private @type {number} 画像の高さ */
    this._imageHeight = image.height;
    /** @private @type {import('./Layer3DFrame.js').FrameRect} */
    this._frame = { x: frame.x, y: frame.y, width: frame.width, height: frame.height };
    /** @private @type {boolean} */
    this._flipped = flipped;
    /** @private @type {number} */
    this._mapX = x;
    /** @private @type {number} */
    this._mapY = y;
    /** @private @type {number} */
    this._seq = seq;
    /** @private @type {boolean} 形の更新が要る印 */
    this._shapeDirty = true;
    /** @private @type {{x: number, y: number, z: number}} */
    this._worldPosition = mapToWorld(x, y);
    /** @private @type {Mesh} ジオメトリは立て看板ごと、材質は共有 */
    this._mesh = new Mesh(new PlaneGeometry(1, 1), material);
  }

  /**
   * コマを切り替える。コマが今と違うときだけ形の更新の印を立てる。
   * @param {import('./Layer3DFrame.js').FrameRect} frame 新しいコマ
   * @returns {void}
   */
  setFrame(frame) {
    const f = this._frame;
    if (f.x === frame.x && f.y === frame.y && f.width === frame.width && f.height === frame.height) return;
    this._frame = { x: frame.x, y: frame.y, width: frame.width, height: frame.height };
    this._shapeDirty = true;
  }

  /**
   * 左右の反転を切り替える。今と違うときだけ形の更新の印を立てる。
   * @param {boolean} flipped true なら反転
   * @returns {void}
   */
  setFlipped(flipped) {
    if (this._flipped === flipped) return;
    this._flipped = flipped;
    this._shapeDirty = true;
  }

  /**
   * 足元の位置を変える。
   * @param {number} x 足元の地図の x
   * @param {number} y 足元の地図の y
   * @returns {void}
   */
  setPosition(x, y) {
    this._mapX = x;
    this._mapY = y;
    this._worldPosition = mapToWorld(x, y);
  }

  /**
   * 描く前に、形・位置・向きを合わせる。
   * 形の更新の印があれば、`billboardQuad` の結果を位置とUVの属性に書き直す（描く部分が無ければ隠す）。
   * 位置は足元の 3D の位置、向きはカメラの向き（quaternion）と同じにして、カメラの面に平行に立たせる。
   * カメラは親を持たず、`camera.quaternion` がそのままワールドの向きであることを前提にする。
   * @param {import('three').Camera} camera 描くカメラ
   * @returns {void}
   */
  sync(camera) {
    const mesh = this._mesh;
    if (this._shapeDirty) {
      this._shapeDirty = false;
      const quad = billboardQuad(this._imageWidth, this._imageHeight, this._frame, this._flipped);
      if (quad === null) {
        mesh.visible = false;
      } else {
        const geometry = mesh.geometry;
        const position = geometry.attributes.position;
        const uv = geometry.attributes.uv;
        for (let i = 0; i < 4; i++) {
          position.setXYZ(i, quad.positions[i * 2], quad.positions[i * 2 + 1], 0);
          uv.setXY(i, quad.uvs[i * 2], quad.uvs[i * 2 + 1]);
        }
        position.needsUpdate = true;
        uv.needsUpdate = true;
        // 視錐台の外を省く判定が古い範囲を使わないように、形を変えたら作り直す。
        geometry.computeBoundingSphere();
        mesh.visible = true;
      }
    }
    const p = this._worldPosition;
    mesh.position.set(p.x, p.y, p.z);
    mesh.quaternion.copy(camera.quaternion);
  }

  /**
   * @returns {number} 足元の地図の y（描く順の比べに使う）
   */
  get mapY() {
    return this._mapY;
  }

  /**
   * @returns {number} 置いた順の番号
   */
  get seq() {
    return this._seq;
  }

  /**
   * @returns {{x: number, y: number, z: number}} 足元の 3D の位置（描く順の近さの計算に使う。書き換えない）
   */
  get worldPosition() {
    return this._worldPosition;
  }

  /**
   * @returns {Mesh} シーンに足す物体
   */
  get mesh() {
    return this._mesh;
  }
}
