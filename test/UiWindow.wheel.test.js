/**
 * @fileoverview 責務: oz/src/UiWindow.js のホイール（onWheel）の自動テスト。
 * カーソルの下の出ているいちばん上のスクロールする領域だけが動くこと、押している最中・窓の内側の外・不正な量では何も起きないこと、
 * visible の呼ばれ方、中の部品が呼ばれないことを確かめる。Canvas と window は使わない。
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

/** 領域の中の、ボタンの無い場所の x（幅 200 のボタンの右）。 */
const BLANK_X = WX + 250;

/**
 * 窓を作る（(100, 100)・幅 600・高さ 500。外を押すと閉じる）。
 * @param {Function} [onClose] 閉じるときに呼ぶ関数
 * @returns {UiWindow} 窓
 */
function makeWindow(onClose = () => {}) {
  return new UiWindow(
    { title: 'T', x: WX, y: 100, width: 600, height: 500, onClose },
    SCREEN,
  );
}

/**
 * 窓の内側の座標で領域 {x 0・y・width 300・height 200} を足し、中に幅 200・高さ 88 のボタンを
 * y が 0・100・200・300 の位置に4つ足す（中身の高さは 388、スクロールできる量は 188）。
 * @param {UiWindow} win 窓
 * @param {Object} [extra] 領域の設定への追加（y・visible など）
 * @param {number|null} [tab] 入れるタブの番号
 * @param {{n: number}} [count] 中のボタンが押された数の記録先
 * @returns {Object} 領域のモデル
 */
function addScroll(win, extra = {}, tab = null, count = { n: 0 }) {
  const scroll = win.addScroll({ x: 0, y: 0, width: 300, height: 200, ...extra }, tab);
  for (const y of [0, 100, 200, 300]) {
    scroll.addButton({ x: 0, y, width: 200, height: 88, label: `B${y}`, onPress: () => { count.n++; } });
  }
  return scroll;
}

/**
 * view() の、出ているスクロールする領域のスクロールの位置の並び（足した順）。
 * @param {UiWindow} win 窓
 * @returns {number[]} スクロールの位置の並び
 */
function scrollYs(win) {
  return win.view().parts.filter((p) => p.kind === 'scroll').map((p) => p.info.scrollY);
}

/**
 * ホイールを渡す。
 * @param {UiWindow} win 窓
 * @param {number} x 論理座標の x
 * @param {number} y 論理座標の y
 * @param {number} deltaY 回した量
 * @returns {void}
 */
function wheel(win, x, y, deltaY) {
  win.onWheel({ x, y, deltaY });
}

/**
 * 押して離す。
 * @param {UiWindow} win 窓
 * @param {number} x 論理座標の x
 * @param {number} y 論理座標の y
 * @returns {void}
 */
function tap(win, x, y) {
  win.onPointer({ type: 'down', x, y });
  win.onPointer({ type: 'up', x, y });
}

/** 領域の中の、カーソルの位置の y（領域は y 0 から高さ 200）。 */
const IN_Y = OY + 100;

test('カーソルの下の領域が deltaY だけ動き、負で戻り、上端と下端で止まる', () => {
  const win = makeWindow();
  addScroll(win);
  wheel(win, BLANK_X, IN_Y, 50);
  assert.deepEqual(scrollYs(win), [50]);
  wheel(win, BLANK_X, IN_Y, -20);
  assert.deepEqual(scrollYs(win), [30]);
  wheel(win, BLANK_X, IN_Y, -100);
  assert.deepEqual(scrollYs(win), [0]);
  wheel(win, BLANK_X, IN_Y, 1000);
  assert.deepEqual(scrollYs(win), [188]);
});

test('スクロールできない領域は動かない', () => {
  const win = makeWindow();
  const scroll = win.addScroll({ x: 0, y: 0, width: 300, height: 200 });
  scroll.addButton({ x: 0, y: 0, width: 200, height: 88, label: 'B', onPress: () => {} });
  wheel(win, BLANK_X, IN_Y, 50);
  assert.deepEqual(scrollYs(win), [0]);
});

test('窓の外・タイトルバー・領域の無い所では何も起きず、onClose も呼ばれない', () => {
  let closed = 0;
  const win = makeWindow(() => { closed++; });
  addScroll(win);
  wheel(win, 50, 50, 50);
  wheel(win, WX + 150, 110, 50);
  wheel(win, WX + 500, OY + 300, 50);
  assert.equal(closed, 0);
  assert.deepEqual(scrollYs(win), [0]);
});

test('領域の矩形の中でも、窓の内側の外（はみ出した部分）では動かない', () => {
  const win = makeWindow();
  // 窓の内側は y 188〜600。領域を y 350・高さ 300（画面の y 538〜838）に置くと、600 より下ははみ出す。
  const scroll = win.addScroll({ x: 0, y: 350, width: 300, height: 300 });
  for (const y of [0, 100, 200, 300, 400]) {
    scroll.addButton({ x: 0, y, width: 200, height: 88, label: `B${y}`, onPress: () => {} });
  }
  wheel(win, BLANK_X, 700, 50);
  assert.deepEqual(scrollYs(win), [0]);
  wheel(win, BLANK_X, 560, 50);
  assert.deepEqual(scrollYs(win), [50]);
});

test('重ねた2つの領域は後に足した方が動く。後の方が隠れていれば下の方が動く', () => {
  const win = makeWindow();
  let shown = true;
  addScroll(win);
  addScroll(win, { visible: () => shown });
  wheel(win, BLANK_X, IN_Y, 50);
  assert.deepEqual(scrollYs(win), [0, 50]);
  shown = false;
  wheel(win, BLANK_X, IN_Y, 30);
  assert.deepEqual(scrollYs(win), [30]);
});

test('いちばん上の出ている領域がスクロールできないとき、下の領域は動かない', () => {
  const win = makeWindow();
  addScroll(win);
  win.addScroll({ x: 0, y: 0, width: 300, height: 200 });
  wheel(win, BLANK_X, IN_Y, 50);
  assert.deepEqual(scrollYs(win), [0, 0]);
});

test('領域の後に足したボタンが重なっていても、領域が動き、ボタンの onPress は呼ばれない', () => {
  const win = makeWindow();
  let pressed = 0;
  addScroll(win);
  win.addButton({ x: 0, y: 0, width: 300, height: 200, label: 'Over', onPress: () => { pressed++; } });
  wheel(win, BLANK_X, IN_Y, 50);
  assert.equal(pressed, 0);
  assert.deepEqual(scrollYs(win), [50]);
});

test('タブ: 選ばれていないタブの領域は動かず visible も呼ばれない。選ばれたタブの領域は動く', () => {
  const win = makeWindow();
  win.addTabs({ x: 0, y: 0, width: 300, labels: ['A', 'B'] });
  const calls = [0, 0];
  addScroll(win, { y: 100, visible: () => { calls[0]++; return true; } }, 0);
  addScroll(win, { y: 100, visible: () => { calls[1]++; return true; } }, 1);
  wheel(win, BLANK_X, OY + 150, 50);
  assert.deepEqual(calls, [1, 0]);
  assert.deepEqual(scrollYs(win), [50]);
  // タブ B を選ぶ（幅 300 を 2 等分。B の中央は x 250）。
  tap(win, WX + 225, OY + 5);
  calls[0] = 0;
  calls[1] = 0;
  wheel(win, BLANK_X, OY + 150, 30);
  assert.deepEqual(calls, [0, 1]);
  assert.deepEqual(scrollYs(win), [30]);
});

test('visible の呼ばれ方: カーソルの外の領域は呼ばれず、上から順に出ている領域が見つかるまで呼ばれ、中の部品は呼ばれない', () => {
  const win = makeWindow();
  const calls = { a: 0, b: 0, child: 0 };
  const a = win.addScroll({ x: 0, y: 0, width: 300, height: 200, visible: () => { calls.a++; return true; } });
  a.addButton({ x: 0, y: 0, width: 200, height: 88, label: 'B', onPress: () => {}, visible: () => { calls.child++; return true; } });
  win.addScroll({ x: 0, y: 0, width: 300, height: 200, visible: () => { calls.b++; return false; } });
  wheel(win, 650, IN_Y, 50);
  assert.deepEqual(calls, { a: 0, b: 0, child: 0 });
  wheel(win, BLANK_X, IN_Y, 50);
  assert.deepEqual(calls, { a: 1, b: 1, child: 0 });
});

test('押している最中は無視し、離した後は動く', () => {
  const win = makeWindow();
  addScroll(win);
  // 領域の中を押したまま
  win.onPointer({ type: 'down', x: BLANK_X, y: IN_Y });
  wheel(win, BLANK_X, IN_Y, 50);
  assert.deepEqual(scrollYs(win), [0]);
  win.onPointer({ type: 'up', x: BLANK_X, y: IN_Y });
  wheel(win, BLANK_X, IN_Y, 50);
  assert.deepEqual(scrollYs(win), [50]);
  // 窓の外を押したまま
  win.onPointer({ type: 'down', x: 10, y: 10 });
  wheel(win, BLANK_X, IN_Y, 10);
  assert.deepEqual(scrollYs(win), [50]);
  win.onPointer({ type: 'up', x: 10, y: 10 });
  // 部品の無い所を押したまま
  win.onPointer({ type: 'down', x: WX + 500, y: OY + 300 });
  wheel(win, BLANK_X, IN_Y, 10);
  assert.deepEqual(scrollYs(win), [50]);
  win.onPointer({ type: 'up', x: WX + 500, y: OY + 300 });
  wheel(win, BLANK_X, IN_Y, 10);
  assert.deepEqual(scrollYs(win), [60]);
});

test('押している最中に領域が隠れて押下が終わった後も、離すまで動かない', () => {
  const win = makeWindow();
  let shown = true;
  addScroll(win, { visible: () => shown });
  win.onPointer({ type: 'down', x: BLANK_X, y: IN_Y });
  shown = false;
  win.onPointer({ type: 'move', x: BLANK_X, y: IN_Y });
  shown = true;
  wheel(win, BLANK_X, IN_Y, 50);
  assert.deepEqual(scrollYs(win), [0]);
  win.onPointer({ type: 'up', x: BLANK_X, y: IN_Y });
  wheel(win, BLANK_X, IN_Y, 50);
  assert.deepEqual(scrollYs(win), [50]);
});

test('中のスライダー・チェックボックスの上で回しても read・write・onPress は呼ばれない', () => {
  const win = makeWindow();
  const calls = { read: 0, write: 0, press: 0 };
  const scroll = win.addScroll({ x: 0, y: 0, width: 300, height: 200 });
  scroll.addSlider({
    x: 0, y: 0, width: 200, height: 60, label: 'S', min: 0, max: 1, step: 0.5,
    read: () => { calls.read++; return 0; }, write: () => { calls.write++; },
  });
  scroll.addCheckbox({
    x: 0, y: 100, width: 200, height: 50, label: 'C',
    read: () => { calls.read++; return false; }, write: () => { calls.write++; },
  });
  scroll.addButton({ x: 0, y: 300, width: 200, height: 88, label: 'B', onPress: () => { calls.press++; } });
  wheel(win, WX + 10, OY + 10, 50);
  wheel(win, WX + 10, OY + 110, 20);
  assert.deepEqual(calls, { read: 0, write: 0, press: 0 });
  assert.deepEqual(scrollYs(win), [70]);
});

test('deltaY が NaN・Infinity・0 のときは何も起きず、visible も呼ばれない', () => {
  const win = makeWindow();
  let calls = 0;
  addScroll(win, { visible: () => { calls++; return true; } });
  for (const d of [NaN, Infinity, -Infinity, 0]) wheel(win, BLANK_X, IN_Y, d);
  assert.equal(calls, 0);
  assert.deepEqual(scrollYs(win), [0]);
});

test('ホイールの後の押下が、動いた位置の中の部品に届く', () => {
  const win = makeWindow();
  const count = { n: 0 };
  addScroll(win, {}, null, count);
  wheel(win, BLANK_X, IN_Y, 100);
  // 100 動くと、中の y 100 のボタンが領域の先頭（画面の y 188〜276）に来る。
  tap(win, WX + 10, OY + 10);
  assert.equal(count.n, 1);
});
