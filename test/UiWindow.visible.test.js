/**
 * @fileoverview 責務: oz/src/UiWindow.js の項目 visible（出すかを返す関数）による出し分けの自動テスト。
 * 描くときの扱い（隠した部品は描く情報に入らず関数も呼ばれない）、押したときの扱い（隠れた部品は押せず下の部品へ届く）、状態が保たれることを確かめる。
 * 押している最中に隠れたときは別のテストが受け持つ。Canvas と window は使わない。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UiWindow } from '../oz/src/UiWindow.js';
import { DEFAULT_TITLE_BAR_HEIGHT } from '../oz/src/UiMetrics.js';

/** テストで使う論理解像度。 */
const SCREEN = { width: 1280, height: 720 };

/** 窓の左上の x（窓の内側の原点の x もこれ）。 */
const WX = 100;

/** 窓の内側の原点の y（窓の y 100 + タイトルバーの高さ）。 */
const OY = 100 + DEFAULT_TITLE_BAR_HEIGHT;

/**
 * 窓を作る（(100, 100)・幅 600・高さ 500）。
 * @returns {UiWindow} 窓
 */
function makeWindow() {
  return new UiWindow(
    { title: 'T', x: WX, y: 100, width: 600, height: 500, onClose: () => {}, closeOnOutside: false },
    SCREEN,
  );
}

/**
 * 押して離す（同じ位置で down・up）。
 * @param {UiWindow} win 窓
 * @param {number} x 論理座標の x
 * @param {number} y 論理座標の y
 * @returns {void}
 */
function tap(win, x, y) {
  win.onPointer({ type: 'down', x, y });
  win.onPointer({ type: 'up', x, y });
}

/**
 * 領域の空きを押して上へドラッグし、下へスクロールする（途中で1回止まってドラッグになり、続く move で動く）。
 * @param {UiWindow} win 窓
 * @returns {void}
 */
function dragUp(win) {
  win.onPointer({ type: 'down', x: WX + 250, y: OY + 150 });
  win.onPointer({ type: 'move', x: WX + 250, y: OY + 120 });
  win.onPointer({ type: 'move', x: WX + 250, y: OY + 90 });
  win.onPointer({ type: 'up', x: WX + 250, y: OY + 90 });
}

/**
 * view() の最初のスクロールする領域の要素を返す。
 * @param {UiWindow} win 窓
 * @returns {{kind: string, info: Object, parts: Object[], scrollBar: (Object|null)}} 領域の要素
 */
function scrollView(win) {
  return win.view().parts.find((p) => p.kind === 'scroll');
}

/**
 * 呼ばれた回数を数える関数を作る。
 * @param {*} value 返す値
 * @param {{n: number}} count 回数の記録先
 * @returns {() => *} 呼ぶと count.n を増やして value を返す関数
 */
function counted(value, count) {
  return () => {
    count.n++;
    return value;
  };
}

test('visible: 偽のとき描く情報に入らず label・read・format・enabled が呼ばれない', () => {
  const win = makeWindow();
  const c = { label: 0, read: 0, format: 0, enabled: 0 };
  win.addValue({
    x: 0, y: 0, width: 200,
    label: () => { c.label++; return 'V'; },
    read: () => { c.read++; return 1; },
    format: (v) => { c.format++; return String(v); },
    visible: () => false,
  });
  win.addButton({
    x: 0, y: 100, width: 200, label: 'B', onPress: () => {},
    enabled: () => { c.enabled++; return true; }, visible: () => false,
  });
  assert.equal(win.view().parts.length, 0);
  assert.deepEqual(c, { label: 0, read: 0, format: 0, enabled: 0 });
});

test('visible: 真なら描く情報に入る。戻り値は Boolean で扱う', () => {
  const win = makeWindow();
  win.addValue({ x: 0, y: 0, width: 200, label: 'A', read: () => 1, visible: () => 1 });
  win.addValue({ x: 0, y: 100, width: 200, label: 'B', read: () => 1, visible: () => 0 });
  win.addValue({ x: 0, y: 200, width: 200, label: 'C', read: () => 1, visible: () => '' });
  win.addValue({ x: 0, y: 300, width: 200, label: 'D', read: () => 1, visible: () => 'x' });
  win.addValue({ x: 0, y: 400, width: 200, label: 'E', read: () => 1, visible: () => undefined });
  assert.deepEqual(win.view().parts.map((p) => p.info.label), ['A', 'D']);
});

test('visible: 書かない部品は今までどおり出る。呼ぶたびに読み直す', () => {
  const win = makeWindow();
  const state = { on: false };
  win.addValue({ x: 0, y: 0, width: 200, label: 'P', read: () => 1 });
  win.addValue({ x: 0, y: 100, width: 200, label: 'Q', read: () => 1, visible: () => state.on });
  assert.deepEqual(win.view().parts.map((p) => p.info.label), ['P']);
  state.on = true;
  assert.deepEqual(win.view().parts.map((p) => p.info.label), ['P', 'Q']);
});

test('visible: 選ばれていないタブの部品の visible は呼ばれない', () => {
  const win = makeWindow();
  win.addTabs({ x: 0, y: 0, width: 300, labels: ['A', 'B'] });
  const c = { n: 0 };
  win.addValue({ x: 0, y: 100, width: 200, label: 'T1', read: () => 1, visible: counted(true, c) }, 1);
  win.view();
  assert.equal(c.n, 0);
  win.onPointer({ type: 'down', x: WX + 50, y: OY + 120 });
  win.onPointer({ type: 'up', x: WX + 50, y: OY + 120 });
  assert.equal(c.n, 0);
});

test('visible: 隠した領域の中の部品の visible は呼ばれない。矩形と重ならない中の部品も呼ばれない', () => {
  const win = makeWindow();
  const state = { on: false };
  const inner = { n: 0 };
  const far = { n: 0 };
  const scroll = win.addScroll({ x: 0, y: 0, width: 300, height: 200, visible: () => state.on });
  scroll.addValue({ x: 0, y: 0, width: 200, label: 'In', read: () => 1, visible: counted(true, inner) });
  scroll.addValue({ x: 0, y: 300, width: 200, label: 'Far', read: () => 1, visible: counted(true, far) });
  win.view();
  assert.equal(inner.n, 0);
  assert.equal(far.n, 0);
  state.on = true;
  const parts = scrollView(win).parts;
  assert.deepEqual(parts.map((p) => p.info.label), ['In']);
  assert.equal(inner.n, 1);
  assert.equal(far.n, 0);
});

test('visible: 隠したボタンは押せない', () => {
  const win = makeWindow();
  const state = { on: false, pressed: 0 };
  win.addButton({
    x: 0, y: 0, width: 200, label: 'B', onPress: () => { state.pressed++; }, visible: () => state.on,
  });
  tap(win, WX + 50, OY + 20);
  assert.equal(state.pressed, 0);
  state.on = true;
  tap(win, WX + 50, OY + 20);
  assert.equal(state.pressed, 1);
});

test('visible: 隠れた上の部品の下の部品に押下が届く。出ている上の部品は妨げる', () => {
  const win = makeWindow();
  const state = { top: false, lower: 0, upper: 0 };
  win.addButton({ x: 0, y: 0, width: 200, label: 'L', onPress: () => { state.lower++; } });
  win.addButton({
    x: 0, y: 0, width: 200, label: 'U', onPress: () => { state.upper++; }, visible: () => state.top,
  });
  tap(win, WX + 50, OY + 20);
  assert.deepEqual([state.lower, state.upper], [1, 0]);
  state.top = true;
  tap(win, WX + 50, OY + 20);
  assert.deepEqual([state.lower, state.upper], [1, 1]);
});

test('visible: 隠した表示は下のボタンの押下を妨げない', () => {
  const win = makeWindow();
  const state = { shown: false, pressed: 0 };
  win.addButton({ x: 0, y: 0, width: 200, label: 'B', onPress: () => { state.pressed++; } });
  win.addValue({ x: 0, y: 0, width: 200, label: 'V', read: () => 1, visible: () => state.shown });
  tap(win, WX + 50, OY + 20);
  assert.equal(state.pressed, 1);
  state.shown = true;
  tap(win, WX + 50, OY + 20);
  assert.equal(state.pressed, 1);
});

test('visible: 重ねた領域のうち出ている領域だけが押せてスクロールする', () => {
  const win = makeWindow();
  const state = { index: 0 };
  const log = [];
  for (let i = 0; i < 2; i++) {
    const scroll = win.addScroll({ x: 0, y: 0, width: 300, height: 200, visible: () => state.index === i });
    scroll.addButton({ x: 0, y: 0, width: 200, label: `B${i}`, onPress: () => { log.push(i); } });
    scroll.addValue({ x: 0, y: 300, width: 200, label: `V${i}`, read: () => 1 });
  }
  assert.equal(win.view().parts.length, 1);
  tap(win, WX + 50, OY + 20);
  assert.deepEqual(log, [0]);
  state.index = 1;
  tap(win, WX + 50, OY + 20);
  assert.deepEqual(log, [0, 1]);
  dragUp(win);
  assert.ok(scrollView(win).info.scrollY > 0);
  state.index = 0;
  assert.equal(scrollView(win).info.scrollY, 0);
});

test('visible: 領域の中の重なり。隠れた上の部品の下の部品に押下が届く', () => {
  const win = makeWindow();
  const state = { top: false, lower: 0, upper: 0 };
  const scroll = win.addScroll({ x: 0, y: 0, width: 300, height: 200 });
  scroll.addButton({ x: 0, y: 0, width: 200, label: 'L', onPress: () => { state.lower++; } });
  scroll.addButton({
    x: 0, y: 0, width: 200, label: 'U', onPress: () => { state.upper++; }, visible: () => state.top,
  });
  tap(win, WX + 50, OY + 20);
  assert.deepEqual([state.lower, state.upper], [1, 0]);
  state.top = true;
  tap(win, WX + 50, OY + 20);
  assert.deepEqual([state.lower, state.upper], [1, 1]);
});

test('visible: 領域の中の隠した部品は描く情報に入らず label が呼ばれない', () => {
  const win = makeWindow();
  const c = { n: 0 };
  const scroll = win.addScroll({ x: 0, y: 0, width: 300, height: 200 });
  scroll.addValue({
    x: 0, y: 0, width: 200, label: () => { c.n++; return 'V'; }, read: () => 1, visible: () => false,
  });
  scroll.addValue({ x: 0, y: 100, width: 200, label: 'W', read: () => 1 });
  assert.deepEqual(scrollView(win).parts.map((p) => p.info.label), ['W']);
  assert.equal(c.n, 0);
});

test('visible: 隠した部品も中身の高さに数える。スクロールの位置は隠している間も保たれる', () => {
  const win = makeWindow();
  const state = { on: true };
  const scroll = win.addScroll({ x: 0, y: 0, width: 300, height: 200, visible: () => state.on });
  scroll.addValue({ x: 0, y: 0, width: 200, label: 'A', read: () => 1 });
  scroll.addValue({ x: 0, y: 300, width: 200, label: 'Hidden', read: () => 1, visible: () => false });
  assert.equal(scrollView(win).info.contentHeight, 388);
  dragUp(win);
  const before = scrollView(win).info.scrollY;
  assert.ok(before > 0);
  state.on = false;
  assert.equal(win.view().parts.length, 0);
  state.on = true;
  assert.equal(scrollView(win).info.scrollY, before);
  assert.equal(scrollView(win).info.contentHeight, 388);
});

test('visible: 隠している間にほかの領域を操作しても保たれる', () => {
  const win = makeWindow();
  const state = { index: 0 };
  for (let i = 0; i < 2; i++) {
    const scroll = win.addScroll({ x: 0, y: 0, width: 300, height: 200, visible: () => state.index === i });
    scroll.addValue({ x: 0, y: 300, width: 200, label: `V${i}`, read: () => 1 });
  }
  dragUp(win);
  const y0 = scrollView(win).info.scrollY;
  assert.ok(y0 > 0);
  state.index = 1;
  dragUp(win);
  state.index = 0;
  assert.equal(scrollView(win).info.scrollY, y0);
});
