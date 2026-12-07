/**
 * @fileoverview 責務: oz/three/src/Layer3DHandles.js の自動テスト（地面・立て看板の操作の物の形、検証してから渡すこと）。
 * Three.js を import しない。偽の見え方・立て看板はこのファイルの中で作る。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBillboardHandle, createGroundHandle } from '../oz/three/src/Layer3DHandles.js';

/**
 * 偽の見え方（呼ばれた操作を記録し、opacity・visible は今の値を持つ）を作る。
 * @returns {{ calls: Array<Array<unknown>>, opacity: number, visible: boolean, setOpacity: Function, fadeTo: Function, setVisible: Function }} 偽の見え方
 */
function fakeLook() {
  const look = {
    calls: [],
    opacity: 1,
    visible: true,
    setOpacity(opacity) {
      look.calls.push(['setOpacity', opacity]);
      look.opacity = opacity;
    },
    fadeTo(opacity, duration) {
      look.calls.push(['fadeTo', opacity, duration]);
    },
    setVisible(visible) {
      look.calls.push(['setVisible', visible]);
      look.visible = visible;
    },
  };
  return look;
}

/**
 * 偽の立て看板（呼ばれた操作を記録し、偽の見え方を持つ）を作る。
 * @returns {{ calls: Array<Array<unknown>>, look: ReturnType<typeof fakeLook>, setFrame: Function, setFlipped: Function, setPosition: Function }} 偽の立て看板
 */
function fakeBillboard() {
  const billboard = {
    calls: [],
    look: fakeLook(),
    setFrame(frame) {
      billboard.calls.push(['setFrame', frame]);
    },
    setFlipped(flipped) {
      billboard.calls.push(['setFlipped', flipped]);
    },
    setPosition(x, y) {
      billboard.calls.push(['setPosition', x, y]);
    },
  };
  return billboard;
}

/**
 * 関数を呼び、投げられたエラーの文を返す（投げなければ null）。
 * @param {() => void} fn 呼ぶ関数
 * @returns {string|null} エラーの文
 */
function messageOf(fn) {
  try {
    fn();
  } catch (e) {
    return e.message;
  }
  return null;
}

test('地面の操作の物は凍結していて、5つの口だけを持つ', () => {
  const handle = createGroundHandle(fakeLook());
  assert.equal(Object.isFrozen(handle), true);
  assert.deepEqual(Object.keys(handle).sort(), ['fadeTo', 'opacity', 'setOpacity', 'setVisible', 'visible']);
});

test('立て看板の操作の物は凍結していて、8つの口を持つ', () => {
  const handle = createBillboardHandle(fakeBillboard());
  assert.equal(Object.isFrozen(handle), true);
  assert.deepEqual(Object.keys(handle).sort(), [
    'fadeTo',
    'opacity',
    'setFlipped',
    'setFrame',
    'setOpacity',
    'setPosition',
    'setVisible',
    'visible',
  ]);
});

test('opacity・visible は今の値を返し、見え方の値が変わると追従する', () => {
  const look = fakeLook();
  const handle = createGroundHandle(look);
  assert.equal(handle.opacity, 1);
  assert.equal(handle.visible, true);
  look.opacity = 0.25;
  look.visible = false;
  assert.equal(handle.opacity, 0.25);
  assert.equal(handle.visible, false);
});

test('opacity・visible は代入できない（TypeError）。値も変わらない', () => {
  const look = fakeLook();
  const handle = createGroundHandle(look);
  assert.throws(() => {
    handle.opacity = 0.5;
  }, TypeError);
  assert.throws(() => {
    handle.visible = false;
  }, TypeError);
  assert.equal(look.opacity, 1);
  assert.equal(look.visible, true);
  assert.equal(handle.opacity, 1);
  assert.equal(handle.visible, true);
});

test('口は後から足せず、置き換えられない（凍結）', () => {
  const handle = createGroundHandle(fakeLook());
  assert.throws(() => {
    handle.extra = 1;
  }, TypeError);
  assert.throws(() => {
    handle.setOpacity = () => {};
  }, TypeError);
});

test('地面の setOpacity・fadeTo・setVisible は、検証が通れば見え方へ渡す', () => {
  const look = fakeLook();
  const handle = createGroundHandle(look);
  handle.setOpacity(0.5);
  handle.fadeTo(0, 300);
  handle.setVisible(false);
  assert.deepEqual(look.calls, [
    ['setOpacity', 0.5],
    ['fadeTo', 0, 300],
    ['setVisible', false],
  ]);
  assert.equal(handle.opacity, 0.5);
  assert.equal(handle.visible, false);
});

test('地面の操作は、検証に失敗すると文の全文どおりに投げ、見え方へ渡さない', () => {
  const look = fakeLook();
  const handle = createGroundHandle(look);
  assert.equal(
    messageOf(() => handle.setOpacity(1.5)),
    '[oz] Layer3D.ground.setOpacity: opacity は 0 以上 1 以下の数値で指定してください',
  );
  assert.equal(
    messageOf(() => handle.fadeTo(-0.1, 100)),
    '[oz] Layer3D.ground.fadeTo: opacity は 0 以上 1 以下の数値で指定してください',
  );
  assert.equal(
    messageOf(() => handle.fadeTo(0.5, -1)),
    '[oz] Layer3D.ground.fadeTo: duration は 0 以上の有限の数値（ミリ秒）で指定してください',
  );
  assert.equal(
    messageOf(() => handle.setVisible(1)),
    '[oz] Layer3D.ground.setVisible: visible は true か false で指定してください',
  );
  assert.deepEqual(look.calls, []);
});

test('fadeTo は opacity → duration の順に確かめる（両方悪いと opacity の文）', () => {
  const handle = createGroundHandle(fakeLook());
  assert.equal(
    messageOf(() => handle.fadeTo('0.5', Infinity)),
    '[oz] Layer3D.ground.fadeTo: opacity は 0 以上 1 以下の数値で指定してください',
  );
});

test('立て看板の見え方の操作は、文の頭が billboard で、見え方（billboard.look）へ渡す', () => {
  const billboard = fakeBillboard();
  const handle = createBillboardHandle(billboard);
  handle.setOpacity(0.5);
  handle.fadeTo(1, 200);
  handle.setVisible(false);
  assert.deepEqual(billboard.look.calls, [
    ['setOpacity', 0.5],
    ['fadeTo', 1, 200],
    ['setVisible', false],
  ]);
  assert.equal(handle.opacity, 0.5);
  assert.equal(handle.visible, false);
  assert.equal(
    messageOf(() => handle.setOpacity(NaN)),
    '[oz] Layer3D.billboard.setOpacity: opacity は 0 以上 1 以下の数値で指定してください',
  );
  assert.equal(
    messageOf(() => handle.fadeTo(0.5, NaN)),
    '[oz] Layer3D.billboard.fadeTo: duration は 0 以上の有限の数値（ミリ秒）で指定してください',
  );
  assert.equal(
    messageOf(() => handle.setVisible(undefined)),
    '[oz] Layer3D.billboard.setVisible: visible は true か false で指定してください',
  );
  assert.equal(billboard.look.calls.length, 3);
});

test('立て看板の setFrame はコマを写して渡し、元のコマを書き換えても影響しない', () => {
  const billboard = fakeBillboard();
  const handle = createBillboardHandle(billboard);
  const frame = { x: 8, y: 16, width: 32, height: 48 };
  handle.setFrame(frame);
  frame.x = 999;
  assert.equal(billboard.calls.length, 1);
  assert.notEqual(billboard.calls[0][1], frame);
  assert.deepEqual(billboard.calls[0][1], { x: 8, y: 16, width: 32, height: 48 });
});

test('立て看板の setFrame に余計な項目があっても、4つの項目だけを渡す', () => {
  const billboard = fakeBillboard();
  const handle = createBillboardHandle(billboard);
  handle.setFrame({ x: 0, y: 0, width: 1, height: 1, extra: 'x' });
  assert.deepEqual(Object.keys(billboard.calls[0][1]).sort(), ['height', 'width', 'x', 'y']);
});

test('立て看板の setFlipped・setPosition は検証してから渡す', () => {
  const billboard = fakeBillboard();
  const handle = createBillboardHandle(billboard);
  handle.setFlipped(true);
  handle.setPosition(12.5, -3);
  assert.deepEqual(billboard.calls, [
    ['setFlipped', true],
    ['setPosition', 12.5, -3],
  ]);
});

test('立て看板の setFrame・setFlipped・setPosition は、検証に失敗すると文の全文どおりに投げ、渡さない', () => {
  const billboard = fakeBillboard();
  const handle = createBillboardHandle(billboard);
  assert.equal(
    messageOf(() => handle.setFrame({ x: 0, y: 0, width: 0, height: 1 })),
    '[oz] Layer3D.billboard.setFrame: frame は { x, y, width, height }（x・y は 0 以上の整数、width・height は 1 以上の整数）で指定してください',
  );
  assert.equal(
    messageOf(() => handle.setFlipped('true')),
    '[oz] Layer3D.billboard.setFlipped: flipped は true か false で指定してください',
  );
  assert.equal(
    messageOf(() => handle.setPosition(1, NaN)),
    '[oz] Layer3D.billboard.setPosition: x / y は有限の数値で指定してください',
  );
  assert.deepEqual(billboard.calls, []);
});

test('立て看板の opacity・visible は代入できない（TypeError）', () => {
  const handle = createBillboardHandle(fakeBillboard());
  assert.throws(() => {
    handle.opacity = 0;
  }, TypeError);
  assert.throws(() => {
    handle.visible = false;
  }, TypeError);
});
