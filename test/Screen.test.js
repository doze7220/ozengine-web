/**
 * @fileoverview 責務: oz/src/Screen.js の自動テスト（表示サイズの調整、画素数（devicePixelRatio と上限）、リサイズ、toLogical、ホイールの量の換算）。
 * 偽の window と偽の canvas を使い、公開されたものだけを通して確かめる。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Screen } from '../oz/src/Screen.js';

/**
 * 偽の window を作る。addEventListener に登録されたリスナーを listeners に記録する。
 * @param {number} innerWidth ウィンドウの幅
 * @param {number} innerHeight ウィンドウの高さ
 * @param {number} [devicePixelRatio] 画素密度。省略時は持たない（倍率 1 として扱われる）
 * @returns {{innerWidth: number, innerHeight: number, devicePixelRatio?: number, listeners: Object<string, Function[]>, addEventListener: (type: string, listener: Function) => void}} 偽の window
 */
function createFakeWindow(innerWidth, innerHeight, devicePixelRatio) {
  const listeners = {};
  const fakeWindow = {
    innerWidth,
    innerHeight,
    listeners,
    addEventListener(type, listener) {
      (listeners[type] ??= []).push(listener);
    },
  };
  if (devicePixelRatio !== undefined) fakeWindow.devicePixelRatio = devicePixelRatio;
  return fakeWindow;
}

/**
 * 偽の window を globalThis.window に置き、テストの終了時に元の状態へ戻す。
 * t.after は登録した順に動くため、1つのテスト（t）で偽の window を置くのは1回だけにし、ケースを繰り返すときはサブテストに分ける。
 * @param {import('node:test').TestContext} t テストのコンテキスト
 * @param {object} fakeWindow 置く偽の window
 * @returns {void}
 */
function installWindow(t, fakeWindow) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', {
    value: fakeWindow,
    configurable: true,
    writable: true,
  });
  t.after(() => {
    if (original) {
      Object.defineProperty(globalThis, 'window', original);
    } else {
      delete globalThis.window;
    }
  });
}

/**
 * 偽の canvas を作る。getBoundingClientRect の戻り値は rect プロパティを差し替えて変える。
 * width・height への代入は assigns.width・assigns.height に回数として数える。
 * @param {{left: number, top: number, width: number, height: number}} rect 表示矩形の初期値
 * @returns {{width: number, height: number, assigns: {width: number, height: number}, style: object, rect: object, getBoundingClientRect: () => object}} 偽の canvas
 */
function createFakeCanvas(rect) {
  let width = 0;
  let height = 0;
  return {
    assigns: { width: 0, height: 0 },
    get width() {
      return width;
    },
    set width(value) {
      width = value;
      this.assigns.width += 1;
    },
    get height() {
      return height;
    },
    set height(value) {
      height = value;
      this.assigns.height += 1;
    },
    style: {},
    rect,
    getBoundingClientRect() {
      return this.rect;
    },
  };
}

/**
 * 偽の window を置き、論理解像度 320x180 の Screen を作る。
 * @param {import('node:test').TestContext} t テストのコンテキスト
 * @param {number} innerWidth ウィンドウの幅
 * @param {number} innerHeight ウィンドウの高さ
 * @param {{left: number, top: number, width: number, height: number}} [rect] 表示矩形
 * @param {number} [devicePixelRatio] 画素密度。省略時は持たない
 * @param {object} [options] Screen の第4引数。省略時は渡さない
 * @returns {{screen: Screen, canvas: ReturnType<typeof createFakeCanvas>, fakeWindow: ReturnType<typeof createFakeWindow>}} 作ったもの
 */
function createScreen(t, innerWidth, innerHeight, rect = { left: 0, top: 0, width: 320, height: 180 }, devicePixelRatio, options) {
  const fakeWindow = createFakeWindow(innerWidth, innerHeight, devicePixelRatio);
  installWindow(t, fakeWindow);
  const canvas = createFakeCanvas(rect);
  const screen = options === undefined ? new Screen(canvas, 320, 180) : new Screen(canvas, 320, 180, options);
  return { screen, canvas, fakeWindow };
}

/**
 * 画素数と表示サイズ（style）を1つの値にまとめる（比較用）。
 * @param {{width: number, height: number, style: {width: string, height: string}}} canvas 偽の canvas
 * @returns {{width: number, height: number, styleWidth: string, styleHeight: string}} まとめた値
 */
function sizeOf(canvas) {
  return { width: canvas.width, height: canvas.height, styleWidth: canvas.style.width, styleHeight: canvas.style.height };
}

/**
 * ウィンドウの大きさを変えて resize のリスナーを呼ぶ。
 * @param {ReturnType<typeof createFakeWindow>} fakeWindow 偽の window
 * @param {number} innerWidth 新しい幅
 * @param {number} innerHeight 新しい高さ
 * @returns {void}
 */
function resizeTo(fakeWindow, innerWidth, innerHeight) {
  fakeWindow.innerWidth = innerWidth;
  fakeWindow.innerHeight = innerHeight;
  for (const listener of fakeWindow.listeners.resize) listener();
}

test('構築時に canvas の width・height が表示サイズ（倍率 1）になる', async (t) => {
  await t.test('1280x720 のウィンドウ', (st) => {
    const { canvas } = createScreen(st, 1280, 720);
    assert.equal(canvas.width, 1280);
    assert.equal(canvas.height, 720);
  });
  await t.test('1000x700 のウィンドウ', (st) => {
    const { canvas } = createScreen(st, 1000, 700);
    assert.equal(canvas.width, 1000);
    assert.equal(canvas.height, 562);
  });
});

test('ウィンドウと同じ縦横比なら style がウィンドウの大きさになる', (t) => {
  const { canvas } = createScreen(t, 1280, 720);
  assert.equal(canvas.style.width, '1280px');
  assert.equal(canvas.style.height, '720px');
});

test('横で決まるとき、高さは切り捨てられる', (t) => {
  const { canvas } = createScreen(t, 1000, 700);
  assert.equal(canvas.style.width, '1000px');
  assert.equal(canvas.style.height, '562px');
});

test('縦で決まるとき、縦横比を保って収まる', (t) => {
  const { canvas } = createScreen(t, 2000, 360);
  assert.equal(canvas.style.width, '640px');
  assert.equal(canvas.style.height, '360px');
});

test('構築時に window へ resize のリスナーが登録される', (t) => {
  const { fakeWindow } = createScreen(t, 1280, 720);
  assert.equal(fakeWindow.listeners.resize.length, 1);
  assert.equal(typeof fakeWindow.listeners.resize[0], 'function');
});

test('リサイズで style と canvas の画素数が新しいウィンドウに合わせて変わる', (t) => {
  const { canvas, fakeWindow } = createScreen(t, 1280, 720);
  fakeWindow.innerWidth = 2000;
  fakeWindow.innerHeight = 360;
  for (const listener of fakeWindow.listeners.resize) listener();
  assert.equal(canvas.style.width, '640px');
  assert.equal(canvas.style.height, '360px');
  assert.equal(canvas.width, 640);
  assert.equal(canvas.height, 360);
});

test('devicePixelRatio が 2 なら画素数が表示サイズの2倍になる', (t) => {
  const { canvas } = createScreen(t, 1280, 720, undefined, 2);
  assert.equal(canvas.style.width, '1280px');
  assert.equal(canvas.width, 2560);
  assert.equal(canvas.height, 1440);
});

test('devicePixelRatio が 1.5 なら四捨五入した1.5倍になる', (t) => {
  const { canvas } = createScreen(t, 1000, 700, undefined, 1.5);
  assert.equal(canvas.style.width, '1000px');
  assert.equal(canvas.style.height, '562px');
  assert.equal(canvas.width, 1500);
  assert.equal(canvas.height, 843);
});

test('devicePixelRatio が 3 でも上限の 2 として扱われる', (t) => {
  const { canvas } = createScreen(t, 1280, 720, undefined, 3);
  assert.equal(canvas.width, 2560);
  assert.equal(canvas.height, 1440);
});

test('devicePixelRatio が使えない値なら倍率 1 として扱われる', async (t) => {
  for (const value of [0, NaN, -2]) {
    await t.test(`値 ${value}`, (st) => {
      const { canvas } = createScreen(st, 1280, 720, undefined, value);
      assert.equal(canvas.width, 1280);
      assert.equal(canvas.height, 720);
    });
  }
});

test('リサイズで devicePixelRatio が変わると画素数が追従する', (t) => {
  const { canvas, fakeWindow } = createScreen(t, 1280, 720, undefined, 1);
  assert.equal(canvas.width, 1280);
  fakeWindow.devicePixelRatio = 2;
  for (const listener of fakeWindow.listeners.resize) listener();
  assert.equal(canvas.width, 2560);
  assert.equal(canvas.height, 1440);
});

test('リサイズで画素数が変わらないときは width・height に代入しない', (t) => {
  const { canvas, fakeWindow } = createScreen(t, 1280, 720);
  assert.deepEqual(canvas.assigns, { width: 1, height: 1 });
  for (const listener of fakeWindow.listeners.resize) listener();
  assert.deepEqual(canvas.assigns, { width: 1, height: 1 });
});

test('toLogical: 表示矩形が論理解像度と同じなら座標がそのまま返る', (t) => {
  const { screen } = createScreen(t, 1280, 720);
  assert.deepEqual(screen.toLogical(10, 20), { x: 10, y: 20 });
  assert.deepEqual(screen.toLogical(0, 0), { x: 0, y: 0 });
});

test('toLogical: 表示サイズが論理解像度と違うとき、拡大率で換算される', (t) => {
  const { screen } = createScreen(t, 1280, 720, { left: 0, top: 0, width: 640, height: 360 });
  assert.deepEqual(screen.toLogical(320, 180), { x: 160, y: 90 });
});

test('toLogical: canvas の位置がずれていても左上が原点、右下が論理解像度になる', (t) => {
  const { screen } = createScreen(t, 1280, 720, { left: 100, top: 40, width: 320, height: 180 });
  assert.deepEqual(screen.toLogical(100, 40), { x: 0, y: 0 });
  assert.deepEqual(screen.toLogical(420, 220), { x: 320, y: 180 });
});

test('toLogical: 範囲外の座標は丸められない', (t) => {
  const { screen } = createScreen(t, 1280, 720, { left: 100, top: 40, width: 320, height: 180 });
  assert.deepEqual(screen.toLogical(90, 30), { x: -10, y: -10 });
  assert.deepEqual(screen.toLogical(500, 300), { x: 400, y: 260 });
});

test('toLogical: 呼ぶたびに矩形を取り直す', (t) => {
  const { screen, canvas } = createScreen(t, 1280, 720);
  assert.deepEqual(screen.toLogical(320, 180), { x: 320, y: 180 });
  canvas.rect = { left: 0, top: 0, width: 640, height: 360 };
  assert.deepEqual(screen.toLogical(320, 180), { x: 160, y: 90 });
});

test('toLogicalWheelDelta: 画素の単位は表示の高さに対する論理の高さの倍率で換算される', (t) => {
  const { screen } = createScreen(t, 1280, 720, { left: 0, top: 0, width: 160, height: 90 });
  assert.equal(screen.toLogicalWheelDelta(100, 0), 200);
  assert.equal(screen.toLogicalWheelDelta(-100, 0), -200);
  assert.equal(screen.toLogicalWheelDelta(0, 0), 0);
});

test('toLogicalWheelDelta: 行の単位は1行を 40 CSS 画素として換算される', (t) => {
  const { screen } = createScreen(t, 1280, 720, { left: 0, top: 0, width: 160, height: 90 });
  assert.equal(screen.toLogicalWheelDelta(3, 1), 3 * 40 * 2);
});

test('toLogicalWheelDelta: ページの単位は1ページが論理解像度の高さになる', (t) => {
  const { screen } = createScreen(t, 1280, 720, { left: 0, top: 0, width: 160, height: 90 });
  assert.equal(screen.toLogicalWheelDelta(1, 2), 180);
  assert.equal(screen.toLogicalWheelDelta(-1, 2), -180);
});

test('toLogicalWheelDelta: 知らない deltaMode は画素の単位と同じ', (t) => {
  const { screen } = createScreen(t, 1280, 720, { left: 0, top: 0, width: 160, height: 90 });
  assert.equal(screen.toLogicalWheelDelta(100, 5), 200);
});

test('toLogicalWheelDelta: 表示の大きさが変わると次の呼び出しから新しい倍率になる', (t) => {
  const { screen, canvas } = createScreen(t, 1280, 720);
  assert.equal(screen.toLogicalWheelDelta(100, 0), 100);
  canvas.rect = { left: 0, top: 0, width: 640, height: 360 };
  assert.equal(screen.toLogicalWheelDelta(100, 0), 50);
});

test('integerScale: false を明示したときと省略したときが同じ値になる', async (t) => {
  let omitted;
  let explicit;
  await t.test('省略', (st) => {
    omitted = sizeOf(createScreen(st, 1000, 700, undefined, 1.5).canvas);
  });
  await t.test('false を明示', (st) => {
    explicit = sizeOf(createScreen(st, 1000, 700, undefined, 1.5, { integerScale: false }).canvas);
  });
  assert.deepEqual(explicit, omitted);
  assert.deepEqual(omitted, { width: 1500, height: 843, styleWidth: '1000px', styleHeight: '562px' });
});

test('integerScale: 収まる最大の整数倍になる', async (t) => {
  const cases = [
    { name: '1000x700・密度 1 → n=3', w: 1000, h: 700, dpr: 1, expected: { width: 960, height: 540, styleWidth: '960px', styleHeight: '540px' } },
    { name: '1000x700・密度 2 → n=6', w: 1000, h: 700, dpr: 2, expected: { width: 1920, height: 1080, styleWidth: '960px', styleHeight: '540px' } },
    { name: '1000x700・密度 3 → n=9（上限 2 を当てない）', w: 1000, h: 700, dpr: 3, expected: { width: 2880, height: 1620, styleWidth: '960px', styleHeight: '540px' } },
    { name: '1000x700・密度 1.5 → n=4', w: 1000, h: 700, dpr: 1.5, expected: { width: 1280, height: 720, styleWidth: `${1280 / 1.5}px`, styleHeight: `${720 / 1.5}px` } },
    { name: 'ちょうど 960x540・密度 1 → n=3', w: 960, h: 540, dpr: 1, expected: { width: 960, height: 540, styleWidth: '960px', styleHeight: '540px' } },
  ];
  for (const c of cases) {
    await t.test(c.name, (st) => {
      const { canvas } = createScreen(st, c.w, c.h, undefined, c.dpr, { integerScale: true });
      assert.deepEqual(sizeOf(canvas), c.expected);
    });
  }
});

test('integerScale: 画素密度が使えない値なら 1 として扱われる', async (t) => {
  for (const value of [0, NaN, -2]) {
    await t.test(`値 ${value}`, (st) => {
      const { canvas } = createScreen(st, 1000, 700, undefined, value, { integerScale: true });
      assert.deepEqual(sizeOf(canvas), { width: 960, height: 540, styleWidth: '960px', styleHeight: '540px' });
    });
  }
});

test('integerScale: 1倍も収まらないときは省略時と同じ収め方になる', async (t) => {
  const cases = [
    { name: '300x150・密度 1', w: 300, h: 150, dpr: 1 },
    { name: '100x50・密度 3（上限 2）', w: 100, h: 50, dpr: 3 },
  ];
  for (const c of cases) {
    await t.test(c.name, async (st) => {
      let omitted;
      let integer;
      await st.test('省略', (sst) => {
        omitted = sizeOf(createScreen(sst, c.w, c.h, undefined, c.dpr).canvas);
      });
      await st.test('integerScale: true', (sst) => {
        integer = sizeOf(createScreen(sst, c.w, c.h, undefined, c.dpr, { integerScale: true }).canvas);
      });
      assert.deepEqual(integer, omitted);
    });
  }
});

test('integerScale: リサイズで倍率が段階的に変わる', (t) => {
  const { canvas, fakeWindow } = createScreen(t, 1000, 700, undefined, 1, { integerScale: true });
  assert.equal(canvas.width, 960);
  resizeTo(fakeWindow, 700, 400);
  assert.deepEqual(sizeOf(canvas), { width: 640, height: 360, styleWidth: '640px', styleHeight: '360px' });
});

test('backCanvas: 既定の収め方のとき canvas と同じ値になりリサイズに追従する', (t) => {
  const backCanvas = createFakeCanvas({ left: 0, top: 0, width: 320, height: 180 });
  const { canvas, fakeWindow } = createScreen(t, 1000, 700, undefined, 1.5, { backCanvas });
  assert.deepEqual(sizeOf(backCanvas), sizeOf(canvas));
  resizeTo(fakeWindow, 2000, 360);
  assert.deepEqual(sizeOf(backCanvas), sizeOf(canvas));
  assert.deepEqual(sizeOf(backCanvas), { width: 960, height: 540, styleWidth: '640px', styleHeight: '360px' });
});

test('backCanvas: 整数倍のとき canvas と同じ値になりリサイズに追従する', (t) => {
  const backCanvas = createFakeCanvas({ left: 0, top: 0, width: 320, height: 180 });
  const { canvas, fakeWindow } = createScreen(t, 1000, 700, undefined, 2, { integerScale: true, backCanvas });
  assert.deepEqual(sizeOf(backCanvas), sizeOf(canvas));
  resizeTo(fakeWindow, 700, 400);
  assert.deepEqual(sizeOf(backCanvas), sizeOf(canvas));
  assert.equal(backCanvas.width, 1280);
});

test('backCanvas: width・height への代入は値が違うときだけ（両方の canvas）', (t) => {
  const backCanvas = createFakeCanvas({ left: 0, top: 0, width: 320, height: 180 });
  const { canvas, fakeWindow } = createScreen(t, 1280, 720, undefined, undefined, { backCanvas });
  assert.deepEqual(canvas.assigns, { width: 1, height: 1 });
  assert.deepEqual(backCanvas.assigns, { width: 1, height: 1 });
  resizeTo(fakeWindow, 1280, 720);
  assert.deepEqual(canvas.assigns, { width: 1, height: 1 });
  assert.deepEqual(backCanvas.assigns, { width: 1, height: 1 });
  resizeTo(fakeWindow, 640, 360);
  assert.deepEqual(canvas.assigns, { width: 2, height: 2 });
  assert.deepEqual(backCanvas.assigns, { width: 2, height: 2 });
});

test('backCanvas があっても toLogical は canvas の矩形で求める', (t) => {
  const backCanvas = createFakeCanvas({ left: 500, top: 500, width: 10, height: 10 });
  const { screen } = createScreen(t, 1280, 720, { left: 0, top: 0, width: 640, height: 360 }, undefined, { backCanvas });
  assert.deepEqual(screen.toLogical(320, 180), { x: 160, y: 90 });
});
