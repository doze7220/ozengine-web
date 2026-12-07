/**
 * @fileoverview 責務: oz/three/src/Layer3DCoords.js の自動テスト（地図の座標と 3D の座標の対応）。
 * Three.js を import するモジュール（Layer3DCamera など）は Node.js で読み込めないのでテストしない。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GROUND_Y, mapToWorld, worldToMap } from '../oz/three/src/Layer3DCoords.js';

test('GROUND_Y は 0', () => {
  assert.equal(GROUND_Y, 0);
});

test('mapToWorld(10, 20) は { x: 10, y: 0, z: 20 }', () => {
  assert.deepEqual(mapToWorld(10, 20), { x: 10, y: 0, z: 20 });
});

test('worldToMap(10, 0, 20) は { x: 10, y: 20 }（高さは使わない）', () => {
  assert.deepEqual(worldToMap(10, 0, 20), { x: 10, y: 20 });
  assert.deepEqual(worldToMap(10, 99, 20), { x: 10, y: 20 });
});

test('mapToWorld と worldToMap は往復で元に戻る', () => {
  const w = mapToWorld(33, 44);
  assert.deepEqual(worldToMap(w.x, w.y, w.z), { x: 33, y: 44 });
});
