/**
 * @fileoverview 責務: oz/three/src/Layer3DTween.js の自動テスト（速さの変化の式と、数値の組の動き）。
 * Three.js を import しないモジュールだけを読み込む。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { easeOut, Layer3DTween, TWEEN_EPSILON } from '../oz/three/src/Layer3DTween.js';

/** 近さの比べの許容。 */
const NEAR = 1e-9;

/**
 * 2つの数値がほぼ等しいことを確かめる。
 * @param {number} a 値
 * @param {number} b 期待する値
 * @returns {void}
 */
function near(a, b) {
  assert.ok(Math.abs(a - b) < NEAR, `${a} と ${b} が違う`);
}

test('TWEEN_EPSILON は 1e-9', () => {
  assert.equal(TWEEN_EPSILON, 1e-9);
});

test('easeOut: 0 → 0、1 → 1、0.5 → 0.875', () => {
  assert.equal(easeOut(0), 0);
  assert.equal(easeOut(1), 1);
  assert.equal(easeOut(0.5), 0.875);
});

test('easeOut: 範囲の外は切り詰める', () => {
  assert.equal(easeOut(-1), 0);
  assert.equal(easeOut(2), 1);
});

test('easeOut: 増え続け、0 < p < 1 で p より大きい（早く始まる）', () => {
  let prev = 0;
  for (let i = 1; i <= 100; i++) {
    const p = i / 100;
    const v = easeOut(p);
    assert.ok(v > prev, `増えていない p=${p}`);
    if (p < 1) assert.ok(v > p, `p より大きくない p=${p}`);
    prev = v;
  }
});

test('止まっているとき advance は値を変えず false', () => {
  const t = new Layer3DTween([1, 2]);
  assert.equal(t.moving, false);
  assert.equal(t.advance(100), false);
  assert.equal(t.valueAt(0), 1);
  assert.equal(t.valueAt(1), 2);
});

test('start の途中の値は from + (to - from) × easeOut', () => {
  const t = new Layer3DTween([0]);
  t.start([100], 1000);
  assert.equal(t.moving, true);
  assert.equal(t.valueAt(0), 0);
  assert.equal(t.advance(500), true);
  near(t.valueAt(0), 100 * easeOut(0.5));
  assert.equal(t.moving, true);
});

test('終わりで目標ちょうど・moving が false', () => {
  const t = new Layer3DTween([0]);
  t.start([100], 1000);
  assert.equal(t.advance(1000), true);
  assert.equal(t.valueAt(0), 100);
  assert.equal(t.moving, false);
  assert.equal(t.advance(10), false);
});

test('1000 ミリ秒を 1000/60 ミリ秒ずつ 60 回でちょうど終わる', () => {
  const t = new Layer3DTween([0]);
  t.start([100], 1000);
  for (let i = 0; i < 59; i++) {
    t.advance(1000 / 60);
    assert.equal(t.moving, true, `${i + 1} 回目で終わってしまった`);
  }
  t.advance(1000 / 60);
  assert.equal(t.moving, false);
  assert.equal(t.valueAt(0), 100);
});

test('duration 0 ですぐ目標になり、止まっている', () => {
  const t = new Layer3DTween([0, 5]);
  t.start([10, 20], 0);
  assert.equal(t.moving, false);
  assert.equal(t.valueAt(0), 10);
  assert.equal(t.valueAt(1), 20);
});

test('途中で start し直すと、今の値から動き始め、値が跳ばない', () => {
  const t = new Layer3DTween([0]);
  t.start([100], 1000);
  t.advance(300);
  const mid = t.valueAt(0);
  t.start([0], 1000);
  assert.equal(t.valueAt(0), mid);
  t.advance(100);
  const v = t.valueAt(0);
  assert.ok(v < mid && v > 0, `今の値から目標へ向かっていない: ${v}`);
  t.advance(1000);
  assert.equal(t.valueAt(0), 0);
});

test('set で動きが止まり、その値になる', () => {
  const t = new Layer3DTween([0]);
  t.start([100], 1000);
  t.advance(100);
  t.set([7]);
  assert.equal(t.moving, false);
  assert.equal(t.valueAt(0), 7);
  assert.equal(t.advance(100), false);
  assert.equal(t.valueAt(0), 7);
});

test('複数の値を同じ割合で動かす', () => {
  const t = new Layer3DTween([0, 10, -5]);
  t.start([100, 20, 5], 1000);
  t.advance(250);
  const e = easeOut(0.25);
  near(t.valueAt(0), 100 * e);
  near(t.valueAt(1), 10 + 10 * e);
  near(t.valueAt(2), -5 + 10 * e);
});

test('constructor は渡した配列を写す（後で書き換えても影響しない）', () => {
  const src = [1, 2];
  const t = new Layer3DTween(src);
  src[0] = 99;
  assert.equal(t.valueAt(0), 1);
});
