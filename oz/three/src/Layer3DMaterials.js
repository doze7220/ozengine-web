/**
 * @fileoverview 責務: 地面と立て看板の材質の作成。描く順だけで重ねるための材質の共通の設定を持つ。
 * 画像ごとのテクスチャ・材質の共有は後のタスクで足す。
 */
import { MeshBasicMaterial } from 'three';
import { PREMULTIPLIED_BLENDING, toColor } from './Layer3DColor.js';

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
   * 単色の材質を作る（共有しない）。光の当たらない単色（MeshBasicMaterial）。
   * @param {string} color '#rgb' か '#rrggbb' の色（検証は呼び出し側が済ませている前提）
   * @returns {MeshBasicMaterial} 描く順だけで重ねる単色の材質
   */
  colorMaterial(color) {
    return new MeshBasicMaterial({ color: toColor(color), ...PAINTER_SETTINGS });
  }
}
