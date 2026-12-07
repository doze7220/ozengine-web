/**
 * @fileoverview 責務: 地面と立て看板の材質の作成と、画像ごとのテクスチャ・材質の共有（同じ画像を GPU に1回だけ送る）。
 * 描く順だけで重ねるための材質の設定を持つ。
 */
import { MeshBasicMaterial, NearestFilter, Texture } from 'three';
import { PREMULTIPLIED_BLENDING, applyTextureColorSettings, toColor } from './Layer3DColor.js';

/**
 * すべての材質に当てる共通の設定。
 * transparent: true はすべてを同じ半透明の一覧に入れ、renderOrder だけで描く順を決めるため。
 * depthTest・depthWrite を false にするのは、深さで重ねず（地面どうし・立て看板が同じ高さでもちらつかない）、描く順だけで決めるため。
 * 混ぜ方は Canvas 2D と同じ premultiplied の source-over（Layer3DColor.js の PREMULTIPLIED_BLENDING）。
 * @type {object}
 */
const PAINTER_SETTINGS = Object.freeze({
  transparent: true,
  depthTest: false,
  depthWrite: false,
  ...PREMULTIPLIED_BLENDING,
});

/**
 * 材質を作る。呼び出し側（Layer3DView）が1つ持つ。
 */
export class Layer3DMaterials {
  /**
   * 画像ごとの材質の入れ物を空で作る。
   */
  constructor() {
    /**
     * 画像ごとの材質（同じ画像のオブジェクトには同じ材質・テクスチャを返す）。
     * @type {Map<object, MeshBasicMaterial>}
     */
    this._imageMaterials = new Map();
  }

  /**
   * 単色の材質を作る（共有しない）。光の当たらない単色（MeshBasicMaterial）。
   * @param {string} color '#rgb' か '#rrggbb' の色（検証は呼び出し側が済ませている前提）
   * @returns {MeshBasicMaterial} 描く順だけで重ねる単色の材質
   */
  colorMaterial(color) {
    return new MeshBasicMaterial({ color: toColor(color), ...PAINTER_SETTINGS });
  }

  /**
   * 画像の材質を返す。同じ画像（同じオブジェクト）には同じ材質（同じテクスチャ）を返し、画像の写しを作らない
   * （同じ Texture を使う物体は GPU のテクスチャを共有する）。
   * テクスチャの設定：minFilter・magFilter は NearestFilter（最も近い画素。補間しない）、generateMipmaps は false（縮小で混ざらない）、
   * 色の設定は applyTextureColorSettings（値を変換しない・premultiplied で送る）、flipY は既定の true（PlaneGeometry の UV の向きと合う）。
   * 画像の 1 画素 = 地図の 1 単位。読み込みに失敗した画像（透明な 1 × 1）もそのまま渡せる。
   * 画像の大きさがテクスチャの上限を超えないことは呼び出し側が確かめている前提（超えると Three.js は黙って縮める）。
   * @param {HTMLImageElement|HTMLCanvasElement} image Assets.image(名前) が返す画像
   * @returns {MeshBasicMaterial} 描く順だけで重ねる画像の材質（共有される。dispose しない）
   */
  imageMaterial(image) {
    let material = this._imageMaterials.get(image);
    if (material === undefined) {
      const texture = new Texture(image);
      texture.magFilter = NearestFilter;
      texture.minFilter = NearestFilter;
      texture.generateMipmaps = false;
      applyTextureColorSettings(texture);
      texture.needsUpdate = true;
      material = new MeshBasicMaterial({ map: texture, ...PAINTER_SETTINGS });
      this._imageMaterials.set(image, material);
    }
    return material;
  }
}
