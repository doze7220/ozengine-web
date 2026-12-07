/**
 * @fileoverview 責務: oz/three/src/Layer3DCameraMotion.js の自動テスト（カメラの状態の動きと、姿勢の保持）。
 * Three.js を import しない。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Layer3DCameraMotion } from '../oz/three/src/Layer3DCameraMotion.js';
import {
  ORTHOGRAPHIC,
  PERSPECTIVE,
  DEFAULT_FOV,
  homeState,
  cameraPose,
} from '../oz/three/src/Layer3DCameraPose.js';

/** 論理解像度の幅。 */
const W = 480;
/** 論理解像度の高さ。 */
const H = 270;
/** 1ティックのミリ秒（60fps）。 */
const TICK = 1000 / 60;
/** 倒す動きの目標のカメラの姿勢。 */
const TARGET = { x: 348, y: 92, angle: 12, zoom: 2 };

/**
 * 見下ろしの正投影の姿勢を求める。
 * @returns {import('../oz/three/src/Layer3DCameraPose.js').CameraPose} 姿勢
 */
function homePose() {
  return cameraPose({ projection: ORTHOGRAPHIC, fov: DEFAULT_FOV, width: W, height: H }, homeState(W, H));
}

/**
 * 止まるまで 1 ティックずつ進める（上限つき）。
 * @param {Layer3DCameraMotion} motion 動かす対象
 * @returns {number} 進めたティック数
 */
function runToEnd(motion) {
  let n = 0;
  while (motion.moving && n < 1000) {
    motion.advance(TICK);
    n++;
  }
  return n;
}

test('初めは見下ろしの正投影で止まっている', () => {
  const m = new Layer3DCameraMotion(W, H);
  assert.equal(m.moving, false);
  assert.deepEqual(m.state, { x: 240, y: 135, angle: 90, zoom: 1 });
  assert.deepEqual(m.pose, homePose());
  assert.equal(m.pose.projection, ORTHOGRAPHIC);
});

test('state は呼ぶたびに新しいオブジェクトを返す', () => {
  const m = new Layer3DCameraMotion(W, H);
  assert.notEqual(m.state, m.state);
});

test('止まっているとき advance は false で姿勢を変えない', () => {
  const m = new Layer3DCameraMotion(W, H);
  const before = m.pose;
  assert.equal(m.advance(TICK), false);
  assert.equal(m.pose, before);
});

test('moveTo で動き、終わりで目標の姿勢と同じになる', () => {
  const m = new Layer3DCameraMotion(W, H);
  m.moveTo(TARGET, 500);
  assert.equal(m.moving, true);
  const n = runToEnd(m);
  assert.ok(n > 0 && n < 100);
  assert.equal(m.moving, false);
  assert.deepEqual(m.state, TARGET);
  const expected = cameraPose({ projection: ORTHOGRAPHIC, fov: DEFAULT_FOV, width: W, height: H }, TARGET);
  assert.deepEqual(m.pose, expected);
});

test('duration 0 はその場で目標の姿勢になり、止まっている', () => {
  const m = new Layer3DCameraMotion(W, H);
  m.moveTo(TARGET, 0);
  assert.equal(m.moving, false);
  assert.deepEqual(m.state, TARGET);
  const expected = cameraPose({ projection: ORTHOGRAPHIC, fov: DEFAULT_FOV, width: W, height: H }, TARGET);
  assert.deepEqual(m.pose, expected);
});

test('途中で moveTo し直しても状態が跳ばない', () => {
  const m = new Layer3DCameraMotion(W, H);
  m.moveTo(TARGET, 1000);
  for (let i = 0; i < 10; i++) m.advance(TICK);
  const mid = m.state;
  assert.ok(mid.x > 240 && mid.x < 348);
  m.moveTo({ x: 100, y: 50, angle: 45, zoom: 1.5 }, 1000);
  assert.deepEqual(m.state, mid);
  assert.equal(m.moving, true);
  runToEnd(m);
  assert.deepEqual(m.state, { x: 100, y: 50, angle: 45, zoom: 1.5 });
});

test('途中で reset すると止まって見下ろしになる（透視投影、fov の省略で 45）', () => {
  const m = new Layer3DCameraMotion(W, H);
  m.moveTo(TARGET, 1000);
  m.advance(TICK);
  m.reset(PERSPECTIVE);
  assert.equal(m.moving, false);
  assert.deepEqual(m.state, homeState(W, H));
  assert.equal(m.pose.projection, PERSPECTIVE);
  assert.equal(m.pose.fov, 45);
  assert.equal(m.advance(TICK), false);
});

test('reset の fov の指定が姿勢に出る。引数なしの reset は正投影へ戻る', () => {
  const m = new Layer3DCameraMotion(W, H);
  m.reset(PERSPECTIVE, 60);
  assert.equal(m.pose.fov, 60);
  m.reset();
  assert.equal(m.pose.projection, ORTHOGRAPHIC);
  assert.deepEqual(m.pose, homePose());
});

test('透視投影でも動き、終わりで目標の姿勢と同じになる', () => {
  const m = new Layer3DCameraMotion(W, H);
  m.reset(PERSPECTIVE, 30);
  m.moveTo(TARGET, 300);
  runToEnd(m);
  const expected = cameraPose({ projection: PERSPECTIVE, fov: 30, width: W, height: H }, TARGET);
  assert.deepEqual(m.pose, expected);
});

test('動きの途中の角度が始まりと目標の間に収まる（行き過ぎない）', () => {
  const m = new Layer3DCameraMotion(W, H);
  m.moveTo({ x: 240, y: 135, angle: 10, zoom: 1 }, 1000);
  while (m.moving) {
    m.advance(TICK);
    const a = m.state.angle;
    assert.ok(a >= 10 && a <= 90, `角度 ${a} が範囲の外`);
  }
  assert.equal(m.state.angle, 10);
});

test('advance は状態が変わったときだけ true を返す', () => {
  const m = new Layer3DCameraMotion(W, H);
  m.moveTo(TARGET, 100);
  let trues = 0;
  let guard = 0;
  while (guard++ < 100) {
    const r = m.advance(TICK);
    if (r) trues++;
    else break;
  }
  assert.equal(trues, 6);
  assert.equal(m.advance(TICK), false);
});
