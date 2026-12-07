/**
 * @fileoverview 責務: oz/three/src/Layer3DLook.js の自動テスト（不透明度・隠す・描く部分の有無の、材質と物体への書き込み）。
 * Three.js を import しない。偽の物体はこのファイルの中で作る。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Layer3DLook } from '../oz/three/src/Layer3DLook.js';

/** 1ティックのミリ秒（60fps）。 */
const TICK = 1000 / 60;

/**
 * 偽の物体（Three.js の Mesh の、Layer3DLook が触る部分だけを持つ）を作る。
 * @param {number} r 元の色の赤
 * @param {number} g 元の色の緑
 * @param {number} b 元の色の青
 * @returns {{ visible: boolean, material: { opacity: number, color: { r: number, g: number, b: number, setRGB: Function } } }} 偽の物体
 */
function fakeMesh(r, g, b) {
  const color = {
    r,
    g,
    b,
    setRGB(nr, ng, nb) {
      color.r = nr;
      color.g = ng;
      color.b = nb;
      return color;
    },
  };
  return { visible: true, material: { opacity: 1, color } };
}

/**
 * 止まるまで 1 ティックずつ進める（上限つき）。
 * @param {Layer3DLook} look 進める対象
 * @returns {number} 進めたティック数
 */
function runToEnd(look) {
  let n = 0;
  while (n < 1000) {
    const before = look.opacity;
    look.advance(TICK);
    n++;
    if (look.opacity === before && n > 1) break;
  }
  return n;
}

test('初めは不透明度 1・見せている・元の色のまま', () => {
  const mesh = fakeMesh(0.2, 0.4, 0.6);
  const look = new Layer3DLook(mesh);
  assert.equal(look.opacity, 1);
  assert.equal(look.visible, true);
  assert.equal(mesh.visible, true);
  assert.equal(mesh.material.opacity, 1);
  assert.deepEqual([mesh.material.color.r, mesh.material.color.g, mesh.material.color.b], [0.2, 0.4, 0.6]);
});

test('setOpacity は不透明度と色（元の色 × o）を書き込む', () => {
  const mesh = fakeMesh(1, 1, 1);
  const look = new Layer3DLook(mesh);
  look.setOpacity(0.5);
  assert.equal(look.opacity, 0.5);
  assert.equal(mesh.material.opacity, 0.5);
  assert.deepEqual([mesh.material.color.r, mesh.material.color.g, mesh.material.color.b], [0.5, 0.5, 0.5]);
});

test('単色の元の色は 1 に戻すと元の値ちょうどに戻る', () => {
  const mesh = fakeMesh(0.25, 0.5, 0.75);
  const look = new Layer3DLook(mesh);
  look.setOpacity(0.5);
  assert.deepEqual([mesh.material.color.r, mesh.material.color.g, mesh.material.color.b], [0.125, 0.25, 0.375]);
  look.setOpacity(1);
  assert.deepEqual([mesh.material.color.r, mesh.material.color.g, mesh.material.color.b], [0.25, 0.5, 0.75]);
  assert.equal(mesh.material.opacity, 1);
});

test('不透明度 0 では色も不透明度も 0', () => {
  const mesh = fakeMesh(0.25, 0.5, 0.75);
  const look = new Layer3DLook(mesh);
  look.setOpacity(0);
  assert.equal(mesh.material.opacity, 0);
  assert.deepEqual([mesh.material.color.r, mesh.material.color.g, mesh.material.color.b], [0, 0, 0]);
});

test('fadeTo は途中の値を経て、終わりで目標ちょうどになる', () => {
  const mesh = fakeMesh(1, 1, 1);
  const look = new Layer3DLook(mesh);
  look.fadeTo(0, 1000);
  assert.equal(look.opacity, 1);
  look.advance(500);
  assert.ok(Math.abs(look.opacity - 0.125) < 1e-12);
  assert.equal(mesh.material.opacity, look.opacity);
  assert.equal(mesh.material.color.r, look.opacity);
  look.advance(500);
  assert.equal(look.opacity, 0);
  assert.equal(mesh.material.opacity, 0);
  assert.equal(mesh.material.color.g, 0);
});

test('1000 ミリ秒を 1/60 秒ずつ 60 回でちょうど終わる', () => {
  const mesh = fakeMesh(1, 1, 1);
  const look = new Layer3DLook(mesh);
  look.fadeTo(0.25, 1000);
  for (let i = 0; i < 60; i++) look.advance(TICK);
  assert.equal(look.opacity, 0.25);
  assert.ok(runToEnd(look) <= 2);
});

test('fadeTo の duration 0 はすぐ変わる', () => {
  const mesh = fakeMesh(1, 1, 1);
  const look = new Layer3DLook(mesh);
  look.fadeTo(0.3, 0);
  assert.equal(look.opacity, 0.3);
  assert.equal(mesh.material.opacity, 0.3);
  look.advance(100);
  assert.equal(look.opacity, 0.3);
});

test('setOpacity はだんだん変える動きを取りやめる', () => {
  const mesh = fakeMesh(1, 1, 1);
  const look = new Layer3DLook(mesh);
  look.fadeTo(0, 1000);
  look.advance(100);
  look.setOpacity(0.8);
  look.advance(500);
  assert.equal(look.opacity, 0.8);
  assert.equal(mesh.material.opacity, 0.8);
});

test('途中の fadeTo は今の値から動き始める（跳ばない）', () => {
  const mesh = fakeMesh(1, 1, 1);
  const look = new Layer3DLook(mesh);
  look.fadeTo(0, 1000);
  look.advance(300);
  const mid = look.opacity;
  look.fadeTo(1, 1000);
  assert.equal(look.opacity, mid);
  look.advance(TICK);
  assert.ok(look.opacity > mid && look.opacity < 1);
  look.advance(2000);
  assert.equal(look.opacity, 1);
});

test('止まっているときの advance は何も書き換えない', () => {
  const mesh = fakeMesh(1, 1, 1);
  const look = new Layer3DLook(mesh);
  look.setOpacity(0.5);
  mesh.material.opacity = 0.9;
  look.advance(TICK);
  assert.equal(mesh.material.opacity, 0.9);
});

test('setVisible は mesh.visible を変え、不透明度は変えない', () => {
  const mesh = fakeMesh(1, 1, 1);
  const look = new Layer3DLook(mesh);
  look.setOpacity(0.4);
  look.setVisible(false);
  assert.equal(look.visible, false);
  assert.equal(mesh.visible, false);
  assert.equal(look.opacity, 0.4);
  assert.equal(mesh.material.opacity, 0.4);
  look.setVisible(true);
  assert.equal(look.visible, true);
  assert.equal(mesh.visible, true);
  assert.equal(look.opacity, 0.4);
});

test('隠していてもだんだん変える動きは進み、見せるとその時点の値で見える', () => {
  const mesh = fakeMesh(1, 1, 1);
  const look = new Layer3DLook(mesh);
  look.setVisible(false);
  look.fadeTo(0, 1000);
  look.advance(1000);
  assert.equal(look.opacity, 0);
  assert.equal(mesh.visible, false);
  look.setVisible(true);
  assert.equal(mesh.visible, true);
  assert.equal(mesh.material.opacity, 0);
});

test('setDrawable は「見せている && 描く部分がある」を mesh.visible に書く', () => {
  const mesh = fakeMesh(1, 1, 1);
  const look = new Layer3DLook(mesh);
  look.setDrawable(false);
  assert.equal(mesh.visible, false);
  assert.equal(look.visible, true);
  look.setDrawable(true);
  assert.equal(mesh.visible, true);
  look.setVisible(false);
  look.setDrawable(true);
  assert.equal(mesh.visible, false);
  look.setVisible(true);
  look.setDrawable(false);
  assert.equal(mesh.visible, false);
  look.setDrawable(true);
  assert.equal(mesh.visible, true);
});

test('setDrawable は不透明度を変えない', () => {
  const mesh = fakeMesh(1, 1, 1);
  const look = new Layer3DLook(mesh);
  look.setOpacity(0.6);
  look.setDrawable(false);
  assert.equal(look.opacity, 0.6);
  assert.equal(mesh.material.opacity, 0.6);
});
