/**
 * @fileoverview 責務: oz/src/Input.js のホイールの受け取りと配信の自動テスト。
 * 偽の window・偽の canvas と、本物の Screen・Keys・VirtualPads を使い、公開されたものと登録されたリスナーだけを通して確かめる。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Input } from '../oz/src/Input.js';
import { Screen } from '../oz/src/Screen.js';
import { Keys } from '../oz/src/Keys.js';
import { VirtualPads } from '../oz/src/VirtualPads.js';
import { Scene } from '../oz/src/Scene.js';

/** 偽の window を置き済みのテスト（1つのテストで複数回置くとき、元へ戻す登録を最初の1回だけにするため）。 */
const installed = new WeakSet();

/**
 * 偽の window を globalThis.window に置き、テストの終了時に元へ戻す。
 * @param {import('node:test').TestContext} t テストのコンテキスト
 * @returns {{listeners: Object<string, Function[]>}} 偽の window
 */
function installWindow(t) {
  const listeners = {};
  const fakeWindow = {
    innerWidth: 640,
    innerHeight: 360,
    listeners,
    addEventListener(type, listener) {
      (listeners[type] ??= []).push(listener);
    },
  };
  const first = !installed.has(t);
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { value: fakeWindow, configurable: true, writable: true });
  if (first) {
    installed.add(t);
    t.after(() => {
      if (original) Object.defineProperty(globalThis, 'window', original);
      else delete globalThis.window;
    });
  }
  return fakeWindow;
}

/**
 * 偽の canvas を作る。表示矩形は左上 (10, 20)・640x360（論理解像度 320x180 の倍率 0.5）。
 * @returns {object} 偽の canvas（listeners に種類ごとの {listener, options} を記録する）
 */
function createCanvas() {
  const listeners = {};
  return {
    style: {},
    width: 0,
    height: 0,
    listeners,
    getBoundingClientRect: () => ({ left: 10, top: 20, width: 640, height: 360 }),
    addEventListener(type, listener, options) {
      (listeners[type] ??= []).push({ listener, options });
    },
    setPointerCapture() {},
  };
}

/**
 * 偽のシーン（Scene を継承し、onPointer・onWheel・onKeyDown の呼び出しを log に記録する）を作る。
 * @param {Array} log 記録先
 * @returns {Scene} 偽のシーン
 */
function createScene(log) {
  const scene = new Scene();
  scene.onPointer = (p) => log.push(['pointer', p.type, p.x, p.y]);
  scene.onWheel = (w) => log.push(['wheel', w.x, w.y, w.deltaY]);
  scene.onKeyDown = (code) => log.push(['key', code]);
  return scene;
}

/**
 * Input を作る。
 * @param {import('node:test').TestContext} t テストのコンテキスト
 * @param {{scenes?: object, buttons?: object, pads?: VirtualPads | null, scene?: Scene}} [options] 差し替える依存
 * @returns {{input: Input, canvas: object, win: object, log: Array, scene: Scene, scenes: object, buttonCalls: number[]}} 作ったもの
 */
function setup(t, options = {}) {
  const win = installWindow(t);
  const canvas = createCanvas();
  const screen = new Screen(canvas, 320, 180);
  const log = [];
  const scene = options.scene ?? createScene(log);
  const scenes = options.scenes ?? { top: scene };
  const buttonCalls = [0];
  const buttons = options.buttons ?? {
    find: () => {
      buttonCalls[0] += 1;
      return null;
    },
  };
  const input = new Input({ canvas, screen, scenes, buttons, keys: new Keys(), pads: options.pads ?? null });
  return { input, canvas, win, log, scene, scenes, buttonCalls };
}

/**
 * ホイールのイベントを偽の canvas の wheel リスナーへ送る。
 * @param {object} canvas 偽の canvas
 * @param {object} props イベントの値
 * @returns {{prevented: number}} preventDefault の呼ばれた回数
 */
function wheel(canvas, props) {
  const state = { prevented: 0 };
  const e = { clientX: 10, clientY: 20, deltaX: 0, deltaY: 0, deltaMode: 0, ctrlKey: false, ...props, preventDefault: () => state.prevented++ };
  for (const { listener } of canvas.listeners.wheel) listener(e);
  return state;
}

/**
 * ポインタのイベントを偽の canvas のリスナーへ送る。
 * @param {object} canvas 偽の canvas
 * @param {string} type イベントの種類（pointerdown など）
 * @param {object} props イベントの値
 * @returns {void}
 */
function pointer(canvas, type, props) {
  const e = { type, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: 10, clientY: 20, ...props };
  for (const { listener } of canvas.listeners[type]) listener(e);
}

test('canvas に wheel が { passive: false } で1つ登録される', (t) => {
  const { canvas } = setup(t);
  assert.equal(canvas.listeners.wheel.length, 1);
  assert.deepEqual(canvas.listeners.wheel[0].options, { passive: false });
});

test('画素の単位のホイールは dispatch() で onWheel が1回届き、位置・量が論理座標になる', (t) => {
  const { input, canvas, log } = setup(t);
  const state = wheel(canvas, { clientX: 210, clientY: 120, deltaY: 100 });
  assert.equal(state.prevented, 1);
  assert.deepEqual(log, []);
  input.dispatch();
  assert.deepEqual(log, [['wheel', 100, 50, 50]]);
});

test('行・ページの単位も換算される', (t) => {
  const { input, canvas, log } = setup(t);
  wheel(canvas, { deltaY: 3, deltaMode: 1 });
  wheel(canvas, { deltaY: 1, deltaMode: 2 });
  input.dispatch();
  assert.deepEqual(log, [['wheel', 0, 0, (3 * 40 * 180) / 360], ['wheel', 0, 0, 180]]);
});

test('Ctrl キーのホイールは preventDefault を呼ばず、届かない', (t) => {
  const { input, canvas, log } = setup(t);
  const state = wheel(canvas, { deltaY: 100, ctrlKey: true });
  input.dispatch();
  assert.equal(state.prevented, 0);
  assert.deepEqual(log, []);
});

test('縦の量が 0 のホイールは preventDefault は呼ばれるが届かない', (t) => {
  const { input, canvas, log } = setup(t);
  const state = wheel(canvas, { deltaX: 50, deltaY: 0 });
  input.dispatch();
  assert.equal(state.prevented, 1);
  assert.deepEqual(log, []);
});

test('onWheel を上書きしないシーンでも preventDefault が呼ばれ、dispatch() でエラーにならない', (t) => {
  const { input, canvas } = setup(t, { scene: new Scene() });
  const state = wheel(canvas, { deltaY: 10 });
  assert.equal(state.prevented, 1);
  input.dispatch();
});

test('同じフレームに2つ届いたホイールはまとめず、届いた順に2回届く', (t) => {
  const { input, canvas, log } = setup(t);
  wheel(canvas, { deltaY: 10 });
  wheel(canvas, { deltaY: -4 });
  input.dispatch();
  assert.deepEqual(log, [['wheel', 0, 0, 5], ['wheel', 0, 0, -2]]);
});

test('ポインタ・ホイール・キーの順に届いたものがその順で届く', (t) => {
  const { input, canvas, win, log } = setup(t);
  pointer(canvas, 'pointerdown', {});
  wheel(canvas, { deltaY: 20 });
  win.listeners.keydown[0]({ code: 'KeyA', repeat: false });
  input.dispatch();
  assert.deepEqual(log, [['pointer', 'down', 0, 0], ['wheel', 0, 0, 10], ['key', 'KeyA']]);
});

test("'move'・ホイール・'move' は、'move' が1回（後の座標）、ホイールが1回届く", (t) => {
  const { input, canvas, log } = setup(t);
  pointer(canvas, 'pointermove', { buttons: 0, clientX: 30, clientY: 40 });
  wheel(canvas, { deltaY: 20 });
  pointer(canvas, 'pointermove', { buttons: 0, clientX: 50, clientY: 60 });
  input.dispatch();
  assert.deepEqual(log, [['wheel', 0, 0, 10], ['pointer', 'move', 20, 20]]);

  const second = setup(t);
  pointer(second.canvas, 'pointermove', { buttons: 0, clientX: 30, clientY: 40 });
  pointer(second.canvas, 'pointermove', { buttons: 0, clientX: 50, clientY: 60 });
  second.input.dispatch();
  assert.deepEqual(second.log.filter((e) => e[0] === 'pointer'), log.filter((e) => e[0] === 'pointer'));
});

test('ボタンの find はホイールでは呼ばれず、押している最中・ボタンが消費した押下の最中にも届く', (t) => {
  const first = setup(t);
  wheel(first.canvas, { deltaY: 10 });
  first.input.dispatch();
  assert.equal(first.buttonCalls[0], 0);
  assert.equal(first.log.length, 1);

  const pressed = [];
  const second = setup(t, { buttons: { find: () => ({ onPress: () => pressed.push(1) }) } });
  pointer(second.canvas, 'pointerdown', {});
  second.input.dispatch();
  assert.equal(pressed.length, 1);
  wheel(second.canvas, { deltaY: 10 });
  second.input.dispatch();
  assert.deepEqual(second.log, [['wheel', 0, 0, 5]]);

  const third = setup(t);
  pointer(third.canvas, 'pointerdown', {});
  third.input.dispatch();
  wheel(third.canvas, { deltaY: 10 });
  third.input.dispatch();
  assert.deepEqual(third.log.filter((e) => e[0] === 'wheel'), [['wheel', 0, 0, 5]]);
});

test('パッドがあるときもホイールは届く', (t) => {
  const { input, canvas, log } = setup(t, { pads: new VirtualPads() });
  wheel(canvas, { deltaY: 10 });
  input.dispatch();
  assert.deepEqual(log, [['wheel', 0, 0, 5]]);
});

test('最前面のシーンが無くてもエラーにならず、onWheel の中でシーンが変わると次のホイールは新しい最前面へ届く', (t) => {
  const none = setup(t, { scenes: { top: null } });
  wheel(none.canvas, { deltaY: 10 });
  none.input.dispatch();

  const log = [];
  const scenes = { top: null };
  const next = createScene(log);
  const first = createScene(log);
  first.onWheel = (w) => {
    log.push(['first', w.deltaY]);
    scenes.top = next;
  };
  scenes.top = first;
  const { input, canvas } = setup(t, { scenes });
  wheel(canvas, { deltaY: 10 });
  wheel(canvas, { deltaY: 20 });
  input.dispatch();
  assert.deepEqual(log, [['first', 5], ['wheel', 0, 0, 10]]);
});
