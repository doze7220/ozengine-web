/**
 * @fileoverview 責務: 3D の層の既定のカメラ（正投影・真上から・論理解像度の全体を写す）を作る。
 * カメラを動かす・作り直す操作は持たない。
 */
import { OrthographicCamera } from 'three';
import { mapToWorld } from './Layer3DCoords.js';

/**
 * カメラを地図の中心の真上に置く高さ（3D の Y）。正投影なので見た目の大きさには関係しない。
 * @type {number}
 */
export const CAMERA_HEIGHT = 1000;

/**
 * カメラの手前の限界（カメラからの距離）。
 * @type {number}
 */
export const CAMERA_NEAR = 1;

/**
 * カメラの奥の限界（カメラからの距離）。地面（カメラの真下 CAMERA_HEIGHT）がこの中に入る。
 * @type {number}
 */
export const CAMERA_FAR = 2000;

/**
 * 既定のカメラを作る。正投影で、地図の中心の真上から真下を向き、論理解像度の全体がちょうど写る。
 * 画面の右 = +X = 地図の x、画面の下 = +Z = 地図の y になるので、2D の (x, y) と地面の (x, y) は同じ位置に見える。
 * 位置は mapToWorld だけを通して求める。
 * `up` と高さ（Y）は Layer3DCoords.js の対応（地図の y = +Z、上 = +Y）を前提にしている。
 * @param {number} width 論理解像度の幅
 * @param {number} height 論理解像度の高さ
 * @returns {OrthographicCamera} 既定のカメラ
 */
export function createDefaultCamera(width, height) {
  const camera = new OrthographicCamera(
    -width / 2, width / 2, height / 2, -height / 2, CAMERA_NEAR, CAMERA_FAR,
  );
  const center = mapToWorld(width / 2, height / 2);
  camera.position.set(center.x, CAMERA_HEIGHT, center.z);
  // 画面の上 = 地図の y の小さい向き（-Z）。lookAt の前に決める。
  camera.up.set(0, 0, -1);
  camera.lookAt(center.x, center.y, center.z);
  return camera;
}
