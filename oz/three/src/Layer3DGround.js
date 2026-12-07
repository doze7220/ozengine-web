/**
 * @fileoverview 責務: 地面（単色の矩形）の Three.js の平らな面の物体を、地図の座標の左上と大きさから作る。
 * 材質は呼び出し側から受け取り、動かす・取り除く操作は持たない。
 */
import { Mesh, PlaneGeometry } from 'three';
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
 * 材質（色を含む）は引数で受け取る（Layer3DMaterials.colorMaterial が作る）。引数の検証は呼び出し側（Layer3D）が済ませている前提。
 * @param {GroundSpec} ground 地面の設定（color は使わない。色は material が持つ）
 * @param {import('three').Material} material 地面の材質
 * @returns {Mesh} 地面の物体
 */
export function createGround({ x, y, width, height }, material) {
  const mesh = new Mesh(new PlaneGeometry(width, height), material);
  mesh.rotation.x = -Math.PI / 2;
  const center = mapToWorld(x + width / 2, y + height / 2);
  mesh.position.set(center.x, center.y, center.z);
  return mesh;
}
