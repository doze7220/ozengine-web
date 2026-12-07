/**
 * @fileoverview 責務: oz/three/src/Layer3DCameraPose.js の自動テスト（カメラの状態から位置・向き・写す範囲を求める計算）。
 * Three.js を import しない。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ORTHOGRAPHIC,
  PERSPECTIVE,
  PROJECTIONS,
  DEFAULT_FOV,
  TOP_DOWN_ANGLE,
  CAMERA_DEPTH_RANGE,
  PERSPECTIVE_NEAR_RATIO,
  homeState,
  cameraPose,
} from '../oz/three/src/Layer3DCameraPose.js';

/** 論理解像度の幅。 */
const W = 480;
/** 論理解像度の高さ。 */
const H = 270;
/** 正投影の写し方（カメラの姿勢の入力）。 */
const ORTHO = { projection: ORTHOGRAPHIC, fov: DEFAULT_FOV, width: W, height: H };
/** 透視投影の写し方（カメラの姿勢の入力）。 */
const PERSP = { projection: PERSPECTIVE, fov: DEFAULT_FOV, width: W, height: H };

/**
 * 2つの数値がほぼ等しいことを確かめる。
 * @param {number} a 値
 * @param {number} b 期待する値
 * @param {number} [eps] 許容する差
 * @returns {void}
 */
function close(a, b, eps = 1e-9) {
  assert.ok(Math.abs(a - b) <= eps, `${a} と ${b} が違う`);
}

/**
 * ベクトルの内積を求める。
 * @param {{x:number, y:number, z:number}} a ベクトル
 * @param {{x:number, y:number, z:number}} b ベクトル
 * @returns {number} 内積
 */
function dot(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

test('定数', () => {
  assert.equal(ORTHOGRAPHIC, 'orthographic');
  assert.equal(PERSPECTIVE, 'perspective');
  assert.deepEqual([...PROJECTIONS], ['orthographic', 'perspective']);
  assert.ok(Object.isFrozen(PROJECTIONS));
  assert.equal(DEFAULT_FOV, 45);
  assert.equal(TOP_DOWN_ANGLE, 90);
  assert.equal(CAMERA_DEPTH_RANGE, 100000);
  assert.equal(PERSPECTIVE_NEAR_RATIO, 0.01);
});

test('homeState は地図の中心・角度 90・倍率 1', () => {
  assert.deepEqual(homeState(W, H), { x: 240, y: 135, angle: 90, zoom: 1 });
});

test('正投影の見下ろしの姿勢', () => {
  const pose = cameraPose(ORTHO, homeState(W, H));
  assert.deepEqual(pose.position, { x: 240, y: 100000, z: 135 });
  assert.deepEqual(pose.forward, { x: 0, y: -1, z: 0 });
  assert.deepEqual(pose.up, { x: 0, y: 0, z: -1 });
  assert.deepEqual(pose.right, { x: 1, y: 0, z: 0 });
  assert.equal(pose.rotationX, -Math.PI / 2);
  assert.equal(pose.halfWidth, 240);
  assert.equal(pose.halfHeight, 135);
  assert.equal(pose.near, 0);
  assert.equal(pose.far, 200000);
  assert.equal(pose.fov, null);
  assert.equal(pose.aspect, null);
  assert.equal(pose.pixelScale, 1);
  assert.equal(pose.projection, ORTHOGRAPHIC);
});

test('正投影は倍率 2 で写す範囲が半分', () => {
  const pose = cameraPose(ORTHO, { x: 240, y: 135, angle: 90, zoom: 2 });
  assert.equal(pose.halfWidth, 120);
  assert.equal(pose.halfHeight, 67.5);
  assert.equal(pose.pixelScale, 0.5);
  assert.equal(pose.far, 200000);
});

test('角度 0 の向きは北を水平に見る', () => {
  const pose = cameraPose(ORTHO, { x: 10, y: 20, angle: 0, zoom: 1 });
  assert.deepEqual(pose.forward, { x: 0, y: 0, z: -1 });
  assert.deepEqual(pose.up, { x: 0, y: 1, z: 0 });
  assert.deepEqual(pose.position, { x: 10, y: 0, z: 100020 });
  assert.equal(pose.rotationX, 0);
});

test('任意の角度で forward・up は単位の長さで直交し、rotationX の X 軸まわりの回転と一致する', () => {
  for (const angle of [1, 12, 30, 45, 77, 89.5]) {
    const pose = cameraPose(ORTHO, { x: 5, y: 6, angle, zoom: 1 });
    close(dot(pose.forward, pose.forward), 1);
    close(dot(pose.up, pose.up), 1);
    close(dot(pose.forward, pose.up), 0);
    close(dot(pose.right, pose.forward), 0);
    const cos = Math.cos(pose.rotationX);
    const sin = Math.sin(pose.rotationX);
    // (0, 0, -1) と (0, 1, 0) を X 軸まわりに rotationX 回す。
    close(pose.forward.y, 0 * cos - -1 * sin);
    close(pose.forward.z, 0 * sin + -1 * cos);
    close(pose.up.y, 1 * cos - 0 * sin);
    close(pose.up.z, 1 * sin + 0 * cos);
    close(pose.rotationX, (-angle * Math.PI) / 180);
  }
});

test('位置 = 寄る先の点 − forward × 距離', () => {
  const pose = cameraPose(ORTHO, { x: 100, y: 50, angle: 30, zoom: 1.5 });
  const target = { x: 100, y: 0, z: 50 };
  close(pose.position.x, target.x - pose.forward.x * CAMERA_DEPTH_RANGE);
  close(pose.position.y, target.y - pose.forward.y * CAMERA_DEPTH_RANGE);
  close(pose.position.z, target.z - pose.forward.z * CAMERA_DEPTH_RANGE);
  close(pose.position.y, Math.sin((30 * Math.PI) / 180) * CAMERA_DEPTH_RANGE);
});

test('透視投影の距離 L・near・far・aspect・pixelScale', () => {
  const pose = cameraPose(PERSP, homeState(W, H));
  const tanHalf = Math.tan((DEFAULT_FOV * Math.PI) / 180 / 2);
  const L = H / (2 * tanHalf);
  close(pose.position.y, L);
  assert.equal(pose.position.x, 240);
  assert.equal(pose.position.z, 135);
  close(pose.near, L * 0.01);
  close(pose.far, L + 100000);
  close(pose.aspect, W / H);
  assert.equal(pose.fov, 45);
  assert.equal(pose.halfWidth, null);
  assert.equal(pose.halfHeight, null);
  close(pose.pixelScale, (2 * tanHalf) / H);
  // 距離 L のところで 1 論理画素 = 1 単位。
  close(L * pose.pixelScale, 1);
});

test('透視投影は倍率 2 で距離が半分、画角の指定が効く', () => {
  const one = cameraPose(PERSP, homeState(W, H));
  const two = cameraPose(PERSP, { x: 240, y: 135, angle: 90, zoom: 2 });
  close(two.position.y, one.position.y / 2);
  const wide = cameraPose({ ...PERSP, fov: 90 }, homeState(W, H));
  close(wide.position.y, H / 2);
  assert.equal(wide.fov, 90);
});
