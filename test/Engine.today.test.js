/**
 * @fileoverview 責務: oz/src/Engine.js の Engine.today() の自動テスト（Today.js の結果を返すこと、起動前でも呼べること、戻り値の形）。
 * Engine.start は呼ばない（Node.js に canvas が無いため）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../oz/src/Engine.js';
import { readToday } from '../oz/src/Today.js';

test('Engine.today: 起動前に呼んでも投げない', () => {
  assert.doesNotThrow(() => Engine.today());
});

test('Engine.today: Today.js の readToday の結果を返す（委譲）', () => {
  const before = readToday();
  const got = Engine.today();
  const after = readToday();
  assert.ok(
    isDeepEqual(got, before) || isDeepEqual(got, after),
    `Engine.today() の結果 ${JSON.stringify(got)} が readToday() の前後の値のどちらとも違う`,
  );
});

test('Engine.today: 戻り値は凍結した3キーのオブジェクトで、呼ぶたびに別のオブジェクト', () => {
  const a = Engine.today();
  const b = Engine.today();
  assert.deepEqual(Object.keys(a), ['year', 'month', 'day']);
  assert.ok(Object.isFrozen(a));
  assert.notEqual(a, b);
});

/**
 * 2つの値が deepEqual かを真偽で返す。
 * @param {object} x 比べる値
 * @param {object} y 比べる値
 * @returns {boolean}
 */
function isDeepEqual(x, y) {
  try {
    assert.deepEqual(x, y);
    return true;
  } catch {
    return false;
  }
}
