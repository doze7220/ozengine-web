/**
 * @fileoverview 責務: 単色の地面（地図の座標の矩形と色）から Three.js の平らな面の物体を作る。
 * 画像を貼る・動かす・取り除く操作は持たない。
 */
import { Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { mapToWorld } from './Layer3DCoords.js';

/**
 * 単色の地面の設定。
 * @typedef {object} GroundSpec
 * @property {number} x 左上の地図の x
 * @property {number} y 左上の地図の y
 * @property {number} width 幅（正の有限数）
 * @property {number} height 高さ（正の有限数）
 * @property {string} color '#rgb' か '#rrggbb' の色
 */

/**
 * 単色の地面を作る。X 軸まわりに -π/2 回して上（+Y）へ向け、中心を mapToWorld で求めた位置に置く。
 * 回転は Layer3DCoords.js の対応（地面は XZ 平面、上 = +Y）を前提にしている。
 * 光の当たらない単色（MeshBasicMaterial）。引数の検証は呼び出し側（Layer3D）が済ませている前提。
 * @param {GroundSpec} ground 地面の設定
 * @returns {Mesh} 地面の物体
 */
export function createGround({ x, y, width, height, color }) {
  const mesh = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ color }));
  mesh.rotation.x = -Math.PI / 2;
  const center = mapToWorld(x + width / 2, y + height / 2);
  mesh.position.set(center.x, center.y, center.z);
  return mesh;
}
