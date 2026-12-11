/**
 * @fileoverview 責務: oz/src/UiWindow.js の、押している最中に部品・領域が隠れたときの押下の終わりの自動テスト。
 * 窓に直接置いた部品、スクロールする領域（ドラッグ中・決まる前・中のスライダーの操作中）、領域の中の部品（表示を含む）が隠れたときと、その後の指の扱いを確かめる。
 * 隠れる前の出し分けの基本は UiWindow.visible.test.js が受け持つ。Canvas と window は使わない。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UiWindow } from '../oz/src/UiWindow.js';
import {
  DEFAULT_TITLE_BAR_HEIGHT,
  SCROLL_DRAG_DISTANCE,
  SLIDER_KNOB_SIZE,
} from '../oz/src/UiMetrics.js';

/** テストで使う論理解像度。 */
const SCREEN = { width: 1280, height: 720 };

/** 窓の左上の x（窓の内側の原点の x もこれ）。 */
const WX = 100;

/** 窓の内側の原点の y（窓の y 100 + タイトルバーの高さ）。 */
const OY = 100 + DEFAULT_TITLE_BAR_HEIGHT;

/** 窓の外の x（窓の右端 700 より右）。 */
const OUT_X = 900;

/** スライダーの幅・刻みの数・溝の左端の x・溝の幅・押す y。 */
const SLIDER_WIDTH = 552;
const SLIDER_STEPS = 10;
const TRACK_X = WX + SLIDER_KNOB_SIZE / 2;
const TRACK_W = SLIDER_WIDTH - SLIDER_KNOB_SIZE;
const SLIDER_Y = OY + 60;

/**
 * 刻みの番号の位置（つまみの中心の x）を返す。
 * @param {number} i 刻みの番号（0〜10）
 * @returns {number} 論理座標の x
 */
function posAt(i) {
  return TRACK_X + (TRACK_W * i) / SLIDER_STEPS;
}

/**
 * 窓を作る（(100, 100)・幅 600・高さ 500。外で離すと closed.n が増える）。
 * @param {{n: number}} closed 閉じる操作の呼ばれた回数の記録先
 * @returns {UiWindow} 窓
 */
function makeWindow(closed) {
  return new UiWindow(
    { title: 'T', x: WX, y: 100, width: 600, height: 500, onClose: () => { closed.n++; } },
    SCREEN,
  );
}

/**
 * ポインタを1回渡す。
 * @param {UiWindow} win 窓
 * @param {string} type 'down'・'move'・'up'
 * @param {number} x 論理座標の x
 * @param {number} y 論理座標の y
 * @returns {void}
 */
function point(win, type, x, y) {
  win.onPointer({ type, x, y });
}

/**
 * view() の最初のスクロールする領域の要素を返す。
 * @param {UiWindow} win 窓
 * @returns {{kind: string, info: Object, parts: Object[]}} 領域の要素
 */
function scrollView(win) {
  return win.view().parts.find((p) => p.kind === 'scroll');
}

/**
 * 出ている部品（窓に直接置いたもの）の info を返す。
 * @param {UiWindow} win 窓
 * @param {string} kind 部品の種類
 * @returns {Object | undefined} info。出ていなければ undefined
 */
function topInfo(win, kind) {
  return win.view().parts.find((p) => p.kind === kind)?.info;
}

/**
 * 押されている見た目か（選択肢の列は、どれかの選択肢が押されているか）。
 * @param {{kind: string, info: Object}} part 描く情報の1部品分
 * @returns {boolean} 押されていれば true
 */
function isPressed(part) {
  return part.kind === 'choices' ? part.info.choices.some((c) => c.pressed) : part.info.pressed;
}

/**
 * 窓にボタンを足す（押すと log に 'press'）。
 * @param {UiWindow} win 窓
 * @param {string[]} log 反応の記録先
 * @param {function(): boolean} visible 出すかを返す関数
 * @returns {void}
 */
function addButtonTo(win, log, visible) {
  win.addButton({ x: 0, y: 0, width: 200, label: 'B', onPress: () => log.push('press'), visible });
}

/**
 * 窓にチェックボックスを足す（書くと log に 'write:値'）。
 * @param {UiWindow} win 窓
 * @param {string[]} log 反応の記録先
 * @param {function(): boolean} visible 出すかを返す関数
 * @returns {void}
 */
function addCheckboxTo(win, log, visible) {
  win.addCheckbox({
    x: 0, y: 0, width: 200, label: 'C', read: () => false, write: (v) => log.push(`write:${v}`), visible,
  });
}

/**
 * 窓に選択肢の列を足す（'b' が選ばれていて、'a' を押して離すと log に 'write:a'）。
 * @param {UiWindow} win 窓
 * @param {string[]} log 反応の記録先
 * @param {function(): boolean} visible 出すかを返す関数
 * @returns {void}
 */
function addChoicesTo(win, log, visible) {
  win.addChoices({
    x: 0, y: 0, width: 200,
    choices: [{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }],
    read: () => 'b', write: (v) => log.push(`write:${v}`), visible,
  });
}

/**
 * 窓にスライダーを足す（min 0・max 10・step 1。値 5 から始まり、書くと log に 'write:値'）。
 * @param {UiWindow} win 窓
 * @param {string[]} log 反応の記録先
 * @param {function(): boolean} visible 出すかを返す関数
 * @returns {void}
 */
function addSliderTo(win, log, visible) {
  win.addSlider({
    x: 0, y: 0, width: SLIDER_WIDTH, label: 'S', min: 0, max: SLIDER_STEPS, step: 1,
    read: () => 5, write: (v) => log.push(`write:${v}`), visible,
  });
}

/** 窓に直接置く部品の種類ごとの足し方。押す位置は WX+5, OY+5 付近（スライダーは SLIDER_Y）。 */
const ADD = { button: addButtonTo, checkbox: addCheckboxTo, choices: addChoicesTo, slider: addSliderTo };

/** 窓に直接置く部品の種類と、押す位置。 */
const DIRECT = [
  ['button', WX + 5, OY + 5],
  ['checkbox', WX + 5, OY + 5],
  ['choices', WX + 5, OY + 5],
  ['slider', posAt(2), SLIDER_Y],
];

for (const [kind, px, py] of DIRECT) {
  test(`窓に直接置いた${kind}: 押している最中に隠れると押下が終わり、離しても反応せず、窓も閉じない`, () => {
    const closed = { n: 0 };
    const win = makeWindow(closed);
    const log = [];
    const flag = { on: true };
    ADD[kind](win, log, () => flag.on);
    point(win, 'down', px, py);
    flag.on = false;
    point(win, 'move', px + 1, py);
    // 出し直しても押下は戻らない（押されている見た目でも出ない）
    flag.on = true;
    assert.equal(isPressed(win.view().parts[0]), false);
    point(win, 'move', px + 2, py);
    point(win, 'up', px + 2, py);
    assert.deepEqual(log, kind === 'slider' ? ['write:2'] : []);
    assert.equal(closed.n, 0);
    // 離した後の次の押下は普通に動く
    point(win, 'down', px, py);
    point(win, 'up', px, py);
    assert.equal(log.length, kind === 'slider' ? 2 : 1);
    assert.equal(isPressed(win.view().parts[0]), false);
  });
}

test('窓に直接置いたボタン: 隠れたまま離しても onPress は呼ばれず、窓の外で離したときのように閉じない', () => {
  const closed = { n: 0 };
  const win = makeWindow(closed);
  const log = [];
  const flag = { on: true };
  ADD.button(win, log, () => flag.on);
  point(win, 'down', WX + 5, OY + 5);
  assert.equal(topInfo(win, 'button').pressed, true);
  flag.on = false;
  point(win, 'up', WX + 5, OY + 5);
  assert.deepEqual(log, []);
  assert.equal(closed.n, 0);
  flag.on = true;
  assert.equal(topInfo(win, 'button').pressed, false);
});

test('スライダー: ドラッグ中に隠れると、以後は書かない（それまでの値はそのまま）', () => {
  const win = makeWindow({ n: 0 });
  const log = [];
  const flag = { on: true };
  ADD.slider(win, log, () => flag.on);
  point(win, 'down', posAt(2), SLIDER_Y);
  assert.deepEqual(log, ['write:2']);
  flag.on = false;
  point(win, 'move', posAt(8), SLIDER_Y);
  flag.on = true;
  point(win, 'move', posAt(9), SLIDER_Y);
  point(win, 'up', posAt(9), SLIDER_Y);
  assert.deepEqual(log, ['write:2']);
  assert.equal(topInfo(win, 'slider').pressed, false);
});

test('タブに入れた部品: 押している最中に隠れると押下が終わる', () => {
  const win = makeWindow({ n: 0 });
  const log = [];
  const flag = { on: true };
  const tab = win.addTabs({ x: 0, y: 0, width: 300, labels: ['a', 'b'] });
  assert.equal(tab, 2);
  // タブの列だけが窓に足される。部品を入れる操作は Ui.js が tab を渡すので、tab 番号 0 を直接渡す
  win.addButton({ x: 0, y: 60, width: 200, label: 'B', onPress: () => log.push('press'), visible: () => flag.on }, 0);
  point(win, 'down', WX + 5, OY + 65);
  flag.on = false;
  point(win, 'move', WX + 6, OY + 65);
  flag.on = true;
  point(win, 'up', WX + 6, OY + 65);
  assert.deepEqual(log, []);
});

/**
 * 領域を作り、先頭にボタンなどを足す。領域 {x 0・y 0・width 560・height 200}、下の y 300 に表示を足して縦にスクロールできるようにする。
 * @param {{n: number}} closed 閉じる操作の記録先
 * @param {{on: boolean}} scrollFlag 領域の visible の旗
 * @returns {{win: UiWindow, scroll: Object}} 窓と領域
 */
function makeScrollRig(closed, scrollFlag) {
  const win = makeWindow(closed);
  const scroll = win.addScroll({ x: 0, y: 0, width: 560, height: 200, visible: () => scrollFlag.on });
  scroll.addValue({ x: 0, y: 300, width: 200, label: 'V', read: () => 1 });
  return { win, scroll };
}

test('領域のドラッグ中に領域が隠れる: ドラッグが止まり、出し直しても続かず、離しても閉じない', () => {
  const closed = { n: 0 };
  const flag = { on: true };
  const { win } = makeScrollRig(closed, flag);
  point(win, 'down', WX + 100, OY + 100);
  point(win, 'move', WX + 100, OY + 100 - SCROLL_DRAG_DISTANCE - 20);
  point(win, 'move', WX + 100, OY + 100 - SCROLL_DRAG_DISTANCE - 60);
  assert.equal(scrollView(win).info.dragging, true);
  const y = scrollView(win).info.scrollY;
  assert.ok(y > 0);
  flag.on = false;
  point(win, 'move', WX + 100, OY + 20);
  flag.on = true;
  assert.equal(scrollView(win).info.dragging, false);
  point(win, 'move', WX + 100, OY + 5);
  assert.equal(scrollView(win).info.scrollY, y);
  point(win, 'up', WX + 100, OY + 5);
  assert.equal(closed.n, 0);
  assert.equal(scrollView(win).info.scrollY, y);
});

test('領域の中のボタン: 決まる前に領域が隠れると押下が終わり、押されている見た目も残らない', () => {
  const closed = { n: 0 };
  const flag = { on: true };
  const win = makeWindow(closed);
  const log = [];
  const scroll = win.addScroll({ x: 0, y: 0, width: 560, height: 200, visible: () => flag.on });
  scroll.addButton({ x: 0, y: 0, width: 200, label: 'B', onPress: () => log.push('press') });
  scroll.addValue({ x: 0, y: 300, width: 200, label: 'V', read: () => 1 });
  point(win, 'down', WX + 5, OY + 5);
  assert.equal(isPressed(scrollView(win).parts[0]), true);
  flag.on = false;
  point(win, 'move', WX + 6, OY + 5);
  flag.on = true;
  assert.equal(isPressed(scrollView(win).parts[0]), false);
  point(win, 'up', WX + 6, OY + 5);
  assert.deepEqual(log, []);
  assert.equal(closed.n, 0);
});

test('領域の中のスライダーの操作中に領域が隠れる: 以後は書かない', () => {
  const closed = { n: 0 };
  const flag = { on: true };
  const win = makeWindow(closed);
  const log = [];
  const scroll = win.addScroll({ x: 0, y: 0, width: 560, height: 200, visible: () => flag.on });
  scroll.addSlider({
    x: 0, y: 0, width: SLIDER_WIDTH, label: 'S', min: 0, max: SLIDER_STEPS, step: 1,
    read: () => 2, write: (v) => log.push(v),
  });
  scroll.addValue({ x: 0, y: 300, width: 200, label: 'V', read: () => 1 });
  point(win, 'down', posAt(5), SLIDER_Y);
  point(win, 'move', posAt(5) + SCROLL_DRAG_DISTANCE + 1, SLIDER_Y);
  assert.deepEqual(log, [5]);
  flag.on = false;
  point(win, 'move', posAt(9), SLIDER_Y);
  flag.on = true;
  point(win, 'move', posAt(9), SLIDER_Y);
  point(win, 'up', posAt(9), SLIDER_Y);
  assert.deepEqual(log, [5]);
  assert.equal(closed.n, 0);
});

/** 領域の中の部品の種類ごとの足し方と、押す位置。 */
const INNER = [
  ['button', (s, log, v) => s.addButton({ x: 0, y: 0, width: 200, label: 'B', onPress: () => log.push('press'), visible: v })],
  ['checkbox', (s, log, v) => s.addCheckbox({ x: 0, y: 0, width: 200, label: 'C', read: () => false, write: (x) => log.push(`write:${x}`), visible: v })],
  ['choices', (s, log, v) => s.addChoices({ x: 0, y: 0, width: 200, choices: [{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }], read: () => 'b', write: (x) => log.push(`write:${x}`), visible: v })],
];

for (const [kind, add] of INNER) {
  test(`領域の中の${kind}: 決まる前に隠れると押下が終わり、離しても反応せず、押された見た目も残らない`, () => {
    const closed = { n: 0 };
    const win = makeWindow(closed);
    const log = [];
    const flag = { on: true };
    const scroll = win.addScroll({ x: 0, y: 0, width: 560, height: 200 });
    add(scroll, log, () => flag.on);
    scroll.addValue({ x: 0, y: 300, width: 200, label: 'V', read: () => 1 });
    point(win, 'down', WX + 5, OY + 5);
    flag.on = false;
    point(win, 'move', WX + 6, OY + 5);
    flag.on = true;
    assert.equal(isPressed(scrollView(win).parts[0]), false);
    point(win, 'move', WX + 7, OY + 5);
    point(win, 'up', WX + 7, OY + 5);
    assert.deepEqual(log, []);
    assert.equal(closed.n, 0);
  });
}

test('領域の中のスライダー: 決まる前に隠れると押下が終わり、離しても書かず、出し直して横へ動かしても操作にならない', () => {
  const closed = { n: 0 };
  const win = makeWindow(closed);
  const log = [];
  const flag = { on: true };
  const scroll = win.addScroll({ x: 0, y: 0, width: 560, height: 200 });
  scroll.addSlider({
    x: 0, y: 0, width: SLIDER_WIDTH, label: 'S', min: 0, max: SLIDER_STEPS, step: 1,
    read: () => 2, write: (v) => log.push(v), visible: () => flag.on,
  });
  scroll.addValue({ x: 0, y: 300, width: 200, label: 'V', read: () => 1 });
  point(win, 'down', posAt(5), SLIDER_Y);
  point(win, 'move', posAt(5) + SCROLL_DRAG_DISTANCE - 1, SLIDER_Y);
  flag.on = false;
  point(win, 'move', posAt(5) + SCROLL_DRAG_DISTANCE - 2, SLIDER_Y);
  point(win, 'up', posAt(5) + SCROLL_DRAG_DISTANCE - 2, SLIDER_Y);
  assert.deepEqual(log, []);

  // 出し直して横へ動かしても、離すまで何にも反応しない
  const win2 = makeWindow(closed);
  const log2 = [];
  const flag2 = { on: true };
  const s2 = win2.addScroll({ x: 0, y: 0, width: 560, height: 200 });
  s2.addSlider({
    x: 0, y: 0, width: SLIDER_WIDTH, label: 'S', min: 0, max: SLIDER_STEPS, step: 1,
    read: () => 2, write: (v) => log2.push(v), visible: () => flag2.on,
  });
  s2.addValue({ x: 0, y: 300, width: 200, label: 'V', read: () => 1 });
  point(win2, 'down', posAt(5), SLIDER_Y);
  point(win2, 'move', posAt(5) + 5, SLIDER_Y);
  flag2.on = false;
  point(win2, 'move', posAt(5) + 6, SLIDER_Y);
  flag2.on = true;
  point(win2, 'move', posAt(9), SLIDER_Y);
  assert.deepEqual(log2, []);
  assert.equal(scrollView(win2).info.dragging, false);
  point(win2, 'up', posAt(9), SLIDER_Y);
  assert.deepEqual(log2, []);
  assert.equal(closed.n, 0);
});

test('領域の中のスライダー: 操作中に隠れると以後は書かない。ドラッグになった後は中の部品が隠れても続く', () => {
  const win = makeWindow({ n: 0 });
  const log = [];
  const flag = { on: true };
  const scroll = win.addScroll({ x: 0, y: 0, width: 560, height: 200 });
  scroll.addSlider({
    x: 0, y: 0, width: SLIDER_WIDTH, label: 'S', min: 0, max: SLIDER_STEPS, step: 1,
    read: () => 2, write: (v) => log.push(v), visible: () => flag.on,
  });
  scroll.addValue({ x: 0, y: 300, width: 200, label: 'V', read: () => 1 });
  point(win, 'down', posAt(5), SLIDER_Y);
  point(win, 'move', posAt(5) + SCROLL_DRAG_DISTANCE + 1, SLIDER_Y);
  assert.deepEqual(log, [5]);
  flag.on = false;
  point(win, 'move', posAt(9), SLIDER_Y);
  point(win, 'up', posAt(9), SLIDER_Y);
  assert.deepEqual(log, [5]);

  // ドラッグになった後は、中の部品が隠れても続く
  flag.on = true;
  const win2 = makeWindow({ n: 0 });
  const flag2 = { on: true };
  const s2 = win2.addScroll({ x: 0, y: 0, width: 560, height: 200 });
  s2.addButton({ x: 0, y: 0, width: 200, label: 'B', onPress: () => {}, visible: () => flag2.on });
  s2.addValue({ x: 0, y: 300, width: 200, label: 'V', read: () => 1 });
  point(win2, 'down', WX + 5, OY + 5);
  point(win2, 'move', WX + 5, OY + 5 + SCROLL_DRAG_DISTANCE + 20);
  flag2.on = false;
  point(win2, 'move', WX + 5, OY + 5);
  assert.equal(scrollView(win2).info.dragging, true);
  point(win2, 'up', WX + 5, OY + 5);
  assert.equal(scrollView(win2).info.dragging, false);
});

test('領域の中の表示・押せないボタンの上で押した場合も、その部品が隠れたら押下が終わり、ドラッグにならない', () => {
  for (const kind of ['value', 'disabled']) {
    const closed = { n: 0 };
    const win = makeWindow(closed);
    const flag = { on: true };
    const scroll = win.addScroll({ x: 0, y: 0, width: 560, height: 200 });
    if (kind === 'value') {
      scroll.addValue({ x: 0, y: 0, width: 200, label: 'V', read: () => 1, visible: () => flag.on });
    } else {
      scroll.addButton({ x: 0, y: 0, width: 200, label: 'B', onPress: () => {}, enabled: () => false, visible: () => flag.on });
    }
    scroll.addValue({ x: 0, y: 300, width: 200, label: 'V2', read: () => 1 });
    point(win, 'down', WX + 5, OY + 5);
    flag.on = false;
    point(win, 'move', WX + 5, OY + 5 + SCROLL_DRAG_DISTANCE + 20);
    assert.equal(scrollView(win).info.dragging, false);
    assert.equal(scrollView(win).info.scrollY, 0);
    flag.on = true;
    point(win, 'move', WX + 5, OY + 5 + SCROLL_DRAG_DISTANCE + 40);
    assert.equal(scrollView(win).info.dragging, false);
    point(win, 'up', WX + 5, OY + 5 + SCROLL_DRAG_DISTANCE + 40);
    assert.equal(closed.n, 0);
    // 次の押下は普通にドラッグできる
    point(win, 'down', WX + 5, OY + 100);
    point(win, 'move', WX + 5, OY + 100 - SCROLL_DRAG_DISTANCE - 20);
    assert.equal(scrollView(win).info.dragging, true);
    point(win, 'up', WX + 5, OY + 100 - SCROLL_DRAG_DISTANCE - 20);
  }
});

test('動かさずに隠れて出て離したら、押したままとして扱われる（up のときに出ていれば反応する）', () => {
  const win = makeWindow({ n: 0 });
  const log = [];
  const flag = { on: true };
  ADD.button(win, log, () => flag.on);
  point(win, 'down', WX + 5, OY + 5);
  flag.on = false;
  flag.on = true;
  point(win, 'up', WX + 5, OY + 5);
  assert.deepEqual(log, ['press']);
});

test('visible を書かない部品は今までどおり（押して動かして離すと反応する）', () => {
  const win = makeWindow({ n: 0 });
  const log = [];
  win.addButton({ x: 0, y: 0, width: 200, label: 'B', onPress: () => log.push('press') });
  point(win, 'down', WX + 5, OY + 5);
  point(win, 'move', WX + 6, OY + 6);
  point(win, 'up', WX + 6, OY + 6);
  assert.deepEqual(log, ['press']);
  // 窓の外で押して離すと閉じる
  const closed = { n: 0 };
  const w2 = makeWindow(closed);
  point(w2, 'down', OUT_X, OY);
  point(w2, 'up', OUT_X, OY);
  assert.equal(closed.n, 1);
});
