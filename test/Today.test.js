/**
 * @fileoverview 責務: oz/src/Today.js の自動テスト（任意の日時から年・月・日への変換、凍結、readToday の形）。
 * グローバルの Date は差し替えず、日時は地方時で作る。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dateParts, readToday } from '../oz/src/Today.js';

/**
 * 戻り値が year・month・day の3つのキーだけを持つ整数の凍結オブジェクトであることを確かめる。
 * @param {object} d 確かめる値
 * @returns {void}
 */
function assertShape(d) {
  assert.deepEqual(Object.keys(d), ['year', 'month', 'day']);
  assert.ok(Number.isInteger(d.year));
  assert.ok(Number.isInteger(d.month));
  assert.ok(Number.isInteger(d.day));
  assert.ok(Object.isFrozen(d));
}

test('dateParts: 年末の 23:59 と翌年の元日の 0:00', () => {
  assert.deepEqual(dateParts(new Date(2026, 11, 31, 23, 59)), { year: 2026, month: 12, day: 31 });
  assert.deepEqual(dateParts(new Date(2027, 0, 1, 0, 0)), { year: 2027, month: 1, day: 1 });
});

test('dateParts: 月末から翌月', () => {
  assert.deepEqual(dateParts(new Date(2026, 3, 30, 23, 59, 59)), { year: 2026, month: 4, day: 30 });
  assert.deepEqual(dateParts(new Date(2026, 4, 1, 0, 0, 0)), { year: 2026, month: 5, day: 1 });
});

test('dateParts: うるう日とその翌日', () => {
  assert.deepEqual(dateParts(new Date(2028, 1, 29, 12, 0)), { year: 2028, month: 2, day: 29 });
  assert.deepEqual(dateParts(new Date(2028, 2, 1)), { year: 2028, month: 3, day: 1 });
});

test('dateParts: month は 1〜12', () => {
  for (let m = 0; m < 12; m++) {
    assert.equal(dateParts(new Date(2026, m, 1)).month, m + 1);
  }
});

test('dateParts: キー・整数・凍結・毎回新しいオブジェクト', () => {
  const date = new Date(2026, 5, 15, 8, 30);
  const a = dateParts(date);
  const b = dateParts(date);
  assertShape(a);
  assert.notEqual(a, b);
  assert.deepEqual(a, b);
});

test('readToday: 呼ぶ前後の dateParts のどちらかと等しく、形が正しい', () => {
  const before = dateParts(new Date());
  const today = readToday();
  const after = dateParts(new Date());
  assert.ok(
    JSON.stringify(today) === JSON.stringify(before) || JSON.stringify(today) === JSON.stringify(after),
  );
  assertShape(today);
});
