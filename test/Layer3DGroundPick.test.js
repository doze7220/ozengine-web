/**
 * @fileoverview 責務: oz/three/src/Layer3DGroundPick.js の自動テスト（論理座標から映っている地面の地図の座標を求める計算）。
 * Three.js を import しない。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groundAt } from '../oz/three/src/Layer3DGroundPick.js';
import {
  ORTHOGRAPHIC,
  PERSPECTIVE,
  DEFAULT_FOV,
  cameraPose,
  homeState,
} from '../oz/three/src/Layer3DCameraPose.js';

/** 論理解像度の幅。 */
const W = 480;
/** 論理解像度の高さ。 */
const H = 270;
/** 正投影の写し方。 */
const ORTHO = { projection: ORTHOGRAPHIC, fov: DEFAULT_FOV, width: W, height: H };
/** 透視投影の写し方。 */
const PERSP = { projection: PERSPECTIVE, fov: DEFAULT_FOV, width: W, height: H };

/**
 * 2つの数値がほぼ等しいことを確かめる。
 * @param {number} a 値
 * @param {number} b 期待する値
 * @param {number} [eps] 許容する差
 * @returns {void}
 */
function close(a, b, eps = 1e-6) {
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

/**
 * 地図の座標の地面の点を、姿勢から画面（論理座標）へ投影し直す（groundAt の逆向き）。
 * @param {import('../oz/three/src/Layer3DCameraPose.js').CameraPose} pose カメラの姿勢
 * @param {{x:number, y:number}} p 地図の座標
 * @returns {{x:number, y:number}} 論理座標
 */
function project(pose, p) {
  const rel = {
    x: p.x - pose.position.x,
    y: 0 - pose.position.y,
    z: p.y - pose.position.z,
  };
  const scale = pose.projection === PERSPECTIVE ? dot(rel, pose.forward) * pose.pixelScale : pose.pixelScale;
  return {
    x: pose.width / 2 + dot(rel, pose.right) / scale,
    y: pose.height / 2 - dot(rel, pose.up) / scale,
  };
}

test('正投影の見下ろしは論理座標と同じ値（四隅・中心・任意の整数の点）', () => {
  const pose = cameraPose(ORTHO, homeState(W, H));
  const points = [[0, 0], [W, 0], [0, H], [W, H], [240, 135], [37, 201], [400, 5]];
  for (const [x, y] of points) {
    assert.deepEqual(groundAt(pose, x, y), { x, y });
  }
});

test('戻り値は呼ぶたびに新しいオブジェクト', () => {
  const pose = cameraPose(ORTHO, homeState(W, H));
  assert.notEqual(groundAt(pose, 10, 20), groundAt(pose, 10, 20));
});

test('倍率 2・寄る先の点 (348, 92) で、中心は寄る先の点・ずれは半分', () => {
  const pose = cameraPose(ORTHO, { x: 348, y: 92, angle: 90, zoom: 2 });
  const c = groundAt(pose, 240, 135);
  close(c.x, 348);
  close(c.y, 92);
  const r = groundAt(pose, 340, 135 + 40);
  close(r.x, 348 + 50);
  close(r.y, 92 + 20);
});

test('角度 12 の正投影・透視投影とも、中心は寄る先の点', () => {
  for (const lens of [ORTHO, PERSP]) {
    const pose = cameraPose(lens, { x: 348, y: 92, angle: 12, zoom: 1 });
    const c = groundAt(pose, 240, 135);
    close(c.x, 348);
    close(c.y, 92);
  }
});

test('求めた地面の点を姿勢から画面へ投影し直すと元の論理座標に戻る', () => {
  const states = [
    { x: 240, y: 135, angle: 90, zoom: 1 },
    { x: 348, y: 92, angle: 12, zoom: 1.5 },
    { x: 100, y: 200, angle: 45, zoom: 2 },
  ];
  for (const lens of [ORTHO, PERSP]) {
    for (const state of states) {
      const pose = cameraPose(lens, state);
      for (const [x, y] of [[240, 135], [10, 260], [470, 200], [300, 180]]) {
        const g = groundAt(pose, x, y);
        assert.notEqual(g, null);
        const back = project(pose, g);
        close(back.x, x, 1e-5);
        close(back.y, y, 1e-5);
      }
    }
  }
});

test('画面の外の論理座標も延ばして求める', () => {
  const pose = cameraPose(ORTHO, homeState(W, H));
  assert.deepEqual(groundAt(pose, -50, 300), { x: -50, y: 300 });
});

test('透視投影で、地平線より上は null・下は値', () => {
  const pose = cameraPose(PERSP, { x: 240, y: 135, angle: 12, zoom: 1 });
  assert.equal(groundAt(pose, 240, 0), null);
  assert.notEqual(groundAt(pose, 240, 270), null);
});

test('正投影の角度 0 は null', () => {
  const pose = cameraPose(ORTHO, { x: 240, y: 135, angle: 0, zoom: 1 });
  assert.equal(groundAt(pose, 240, 135), null);
});

test('far より遠い交わりは null', () => {
  const pose = cameraPose(PERSP, { x: 240, y: 135, angle: 1, zoom: 1 });
  const k = pose.pixelScale;
  const horizonSy = pose.forward.y * -1 / (pose.up.y * k);
  // 地平線のすぐ下（d.y がわずかに負）。交わりは far よりずっと遠い。
  assert.equal(groundAt(pose, 240, H / 2 - horizonSy + 1e-4), null);
  const ortho = cameraPose(ORTHO, homeState(W, H));
  assert.equal(groundAt({ ...ortho, far: 10 }, 240, 135), null);
});

test('near より手前の交わりは null', () => {
  const pose = cameraPose(PERSP, { x: 240, y: 135, angle: 90, zoom: 1 });
  assert.notEqual(groundAt(pose, 240, 135), null);
  assert.equal(groundAt({ ...pose, near: pose.position.y + 1 }, 240, 135), null);
});
