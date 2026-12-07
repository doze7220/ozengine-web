/**
 * @fileoverview 責務: oz/src/Layer3DSlot.js の自動テスト（登録、締め切りと受け取り、エラー）。
 * モジュールが状態を持つので、ケースごとにクエリ付きの動的 import で新しい状態を読み込む。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

/**
 * ケースごとに新しい状態の Layer3DSlot を読み込む。
 * @param {string} name ケースの名前（クエリに使う）
 * @returns {Promise<{registerLayer3D: Function, lockLayer3D: Function}>} 読み込んだモジュール
 */
function load(name) {
  return import(`../oz/src/Layer3DSlot.js?case=${name}`);
}

/**
 * 正しい形の口を作る。
 * @returns {{getCanvas: Function, start: Function, tick: Function, render: Function}} 口
 */
function makeHook() {
  return { getCanvas: () => null, start: () => {}, tick: () => {}, render: () => {} };
}

test('登録なしで lockLayer3D() は null を返す', async () => {
  const slot = await load('none');
  assert.equal(slot.lockLayer3D(), null);
});

test('口の関数が足りないと例外で、その後も登録されていない', async () => {
  const slot = await load('invalid');
  assert.throws(() => slot.registerLayer3D(undefined), /hook/);
  assert.throws(() => slot.registerLayer3D({ getCanvas() {}, start() {} }), /hook/);
  assert.throws(() => slot.registerLayer3D({ getCanvas() {}, start() {}, render: 1 }), /hook/);
  assert.throws(() => slot.registerLayer3D({ getCanvas() {}, start() {}, render() {} }), /hook/);
  assert.throws(() => slot.registerLayer3D({ getCanvas() {}, start() {}, tick: 1, render() {} }), /hook/);
  assert.equal(slot.lockLayer3D(), null);
});

test('登録した口を lockLayer3D() が返し、2回呼んでも同じである', async () => {
  const slot = await load('lock');
  const hook = makeHook();
  slot.registerLayer3D(hook);
  assert.equal(slot.lockLayer3D(), hook);
  assert.equal(slot.lockLayer3D(), hook);
});

test('2回目の登録は例外で、最初の口が残る', async () => {
  const slot = await load('twice');
  const first = makeHook();
  slot.registerLayer3D(first);
  assert.throws(() => slot.registerLayer3D(makeHook()), /すでに登録されています/);
  assert.equal(slot.lockLayer3D(), first);
});

test('締め切った後の登録は例外で、状態を変えない', async () => {
  const slot = await load('late');
  assert.equal(slot.lockLayer3D(), null);
  assert.throws(() => slot.registerLayer3D(makeHook()), /Engine\.start の後/);
  assert.equal(slot.lockLayer3D(), null);
});
