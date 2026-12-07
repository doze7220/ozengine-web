/**
 * @fileoverview 責務: oz/three/src/Layer3DFrame.js の自動テスト（足元の換算と、コマの四隅・読み取り位置）。
 * Three.js を import するモジュールは Node.js で読み込めないのでテストしない。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { footToTopLeft, billboardQuad } from '../oz/three/src/Layer3DFrame.js';

test('footToTopLeft: 幅 16（偶数）は left = x - 8、top = y - height', () => {
  assert.deepEqual(footToTopLeft(100, 50, 16, 24), { left: 92, top: 26 });
});

test('footToTopLeft: 幅 15（奇数）は left = x - 7', () => {
  assert.deepEqual(footToTopLeft(100, 50, 15, 24), { left: 93, top: 26 });
});

test('footToTopLeft: 整数でない x でも floor は幅だけに掛かる', () => {
  const r = footToTopLeft(10.5, 20.25, 15, 24);
  assert.equal(r.left, 3.5);
  assert.equal(r.top, -3.75);
});

test('billboardQuad: はみ出しなし・反転なし（画像 60 x 24、コマ x15 幅15 高24）', () => {
  const q = billboardQuad(60, 24, { x: 15, y: 0, width: 15, height: 24 }, false);
  assert.deepEqual(q.positions, [-7, 24, 8, 24, -7, 0, 8, 0]);
  assert.deepEqual(q.uvs, [0.25, 1, 0.5, 1, 0.25, 0, 0.5, 0]);
});

test('billboardQuad: はみ出しなし・反転ありは位置が同じで u が入れ替わる', () => {
  const q = billboardQuad(60, 24, { x: 15, y: 0, width: 15, height: 24 }, true);
  assert.deepEqual(q.positions, [-7, 24, 8, 24, -7, 0, 8, 0]);
  assert.deepEqual(q.uvs, [0.5, 1, 0.25, 1, 0.5, 0, 0.25, 0]);
});

test('billboardQuad: 1 x 1 の画像でははみ出しを切り詰める（反転なし）', () => {
  const q = billboardQuad(1, 1, { x: 0, y: 0, width: 15, height: 24 }, false);
  assert.deepEqual(q.positions, [-7, 24, -6, 24, -7, 23, -6, 23]);
  assert.deepEqual(q.uvs, [0, 1, 1, 1, 0, 0, 1, 0]);
});

test('billboardQuad: 1 x 1 の画像ではみ出しを切り詰める（反転あり、左が u = 1）', () => {
  const q = billboardQuad(1, 1, { x: 0, y: 0, width: 15, height: 24 }, true);
  assert.deepEqual(q.positions, [7, 24, 8, 24, 7, 23, 8, 23]);
  assert.deepEqual(q.uvs, [1, 1, 0, 1, 1, 0, 0, 0]);
});

test('billboardQuad: 描く部分が無いと null（コマが画像の外）', () => {
  assert.equal(billboardQuad(1, 1, { x: 16, y: 0, width: 15, height: 24 }, false), null);
  assert.equal(billboardQuad(1, 1, { x: 16, y: 0, width: 15, height: 24 }, true), null);
  assert.equal(billboardQuad(10, 10, { x: 0, y: 10, width: 5, height: 5 }, false), null);
});

test('billboardQuad: 画像の下・右にはみ出すコマは範囲を切り詰める', () => {
  const q = billboardQuad(20, 20, { x: 10, y: 10, width: 16, height: 16 }, false);
  // 描く範囲は画像の列 10..20、行 10..20。左端 = -8、上端 Y = 16。
  assert.deepEqual(q.positions, [-8, 16, 2, 16, -8, 6, 2, 6]);
  assert.deepEqual(q.uvs, [0.5, 0.5, 1, 0.5, 0.5, 0, 1, 0]);
});
