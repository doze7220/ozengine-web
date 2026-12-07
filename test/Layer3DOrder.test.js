/**
 * @fileoverview 責務: oz/three/src/Layer3DOrder.js の自動テスト（カメラからの近さと、立て看板の描く順の比べ方）。
 * Three.js を import するモジュールは Node.js で読み込めないのでテストしない。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEPTH_KEY_SCALE, viewDepth, depthKey, compareBillboards } from '../oz/three/src/Layer3DOrder.js';

test('DEPTH_KEY_SCALE は 1000', () => {
  assert.equal(DEPTH_KEY_SCALE, 1000);
});

test('viewDepth: (点 − カメラの位置) と向きの内積', () => {
  const camera = { x: 0, y: 1000, z: 0 };
  const down = { x: 0, y: -1, z: 0 };
  assert.equal(viewDepth({ x: 5, y: 0, z: 7 }, camera, down), 1000);
  assert.equal(viewDepth({ x: 5, y: 10, z: 7 }, camera, down), 990);
  assert.equal(viewDepth({ x: 1, y: 2, z: 3 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 2, z: 3 }), 14);
});

test('depthKey: 1000 と 1000 + 1e-9 は同じ値になる', () => {
  assert.equal(depthKey(1000), depthKey(1000 + 1e-9));
  assert.equal(depthKey(1000), 1000000);
});

test('depthKey: 1/1000 以上離れていれば違う値になる', () => {
  assert.notEqual(depthKey(1000), depthKey(1000.002));
});

test('compareBillboards: 遠い方（depthKey が大きい方）が先', () => {
  const far = { depthKey: 2000, y: 50, seq: 5 };
  const near = { depthKey: 1000, y: 10, seq: 1 };
  assert.ok(compareBillboards(far, near) < 0);
  assert.ok(compareBillboards(near, far) > 0);
});

test('compareBillboards: 近さが同じなら y の小さい方が先', () => {
  const a = { depthKey: 1000, y: 10, seq: 9 };
  const b = { depthKey: 1000, y: 20, seq: 1 };
  assert.ok(compareBillboards(a, b) < 0);
  assert.ok(compareBillboards(b, a) > 0);
});

test('compareBillboards: 近さも y も同じなら番号の小さい方が先、同一なら 0', () => {
  const a = { depthKey: 1000, y: 10, seq: 1 };
  const b = { depthKey: 1000, y: 10, seq: 2 };
  assert.ok(compareBillboards(a, b) < 0);
  assert.ok(compareBillboards(b, a) > 0);
  assert.equal(compareBillboards(a, { ...a }), 0);
});

test('compareBillboards: 入力の順を入れ替えても並べ替えの結果は同じ', () => {
  const items = [
    { depthKey: 1000, y: 20, seq: 3 },
    { depthKey: 1000, y: 10, seq: 2 },
    { depthKey: 1500, y: 99, seq: 5 },
    { depthKey: 1000, y: 10, seq: 1 },
    { depthKey: 500, y: 0, seq: 4 },
  ];
  const expected = [
    { depthKey: 1500, y: 99, seq: 5 },
    { depthKey: 1000, y: 10, seq: 1 },
    { depthKey: 1000, y: 10, seq: 2 },
    { depthKey: 1000, y: 20, seq: 3 },
    { depthKey: 500, y: 0, seq: 4 },
  ];
  assert.deepEqual([...items].sort(compareBillboards), expected);
  assert.deepEqual([...items].reverse().sort(compareBillboards), expected);
  assert.deepEqual([items[2], items[4], items[0], items[3], items[1]].sort(compareBillboards), expected);
});
