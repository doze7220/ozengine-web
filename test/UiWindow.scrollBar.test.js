/**
 * @fileoverview 責務: oz/src/UiWindow.js を通した、スクロールする領域の位置の表示の帯を押したときのつまみのドラッグの自動テスト。
 * つかんだ位置の保たれ方、帯の範囲での止まり方、帯のつまみ以外を押したときの移り方、帯が優先になること、隠れたときの取り消し、動かせない高さ、帯の外の動きが今までどおりであることを確かめる。Canvas と window は使わない。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UiWindow } from '../oz/src/UiWindow.js';
import {
  DEFAULT_TITLE_BAR_HEIGHT,
  SCROLL_BAR_WIDTH,
  SCROLL_DRAG_DISTANCE,
} from '../oz/src/UiMetrics.js';

/** テストで使う論理解像度。 */
const SCREEN = { width: 1280, height: 720 };

/** 窓の左上の x（窓の内側の原点の x もこれ）。 */
const WX = 100;

/** 窓の内側の原点の y（窓の y 100 + タイトルバーの高さ）。 */
const OY = 100 + DEFAULT_TITLE_BAR_HEIGHT;

/** 帯の中の x。 */
const BAR_X = WX + 300 - SCROLL_BAR_WIDTH / 2;

/** 領域の中の、ボタンのない場所の x。 */
const BLANK_X = WX + 250;

/** スクロールの位置の最大（中身の高さ 388 - 領域の高さ 200）。 */
const MAX = 188;

/** つまみの長さ（200 × 200 / 388）。 */
const THUMB_H = (200 * 200) / 388;

/** つまみの動ける幅。 */
const TRAVEL = 200 - THUMB_H;

/**
 * 窓を作る（(100, 100)・幅 600・高さ 500。外を押すと閉じる既定）。
 * @param {{n: number}} closed 閉じた回数の記録先
 * @returns {UiWindow} 窓
 */
function makeWindow(closed = { n: 0 }) {
  return new UiWindow(
    { title: 'T', x: WX, y: 100, width: 600, height: 500, onClose: () => { closed.n++; } },
    SCREEN,
  );
}

/**
 * 領域 {0, 0, 300, height} を足し、中に幅 200・高さ 88 のボタンを y 0・100・200・300 に4つ足す（中身の高さ 388）。
 * @param {UiWindow} win 窓
 * @param {Object} [extra] 領域の設定に足す項目（visible など）
 * @param {number} [height] 領域の高さ
 * @returns {Object} 領域のモデル
 */
function addScroll(win, extra = {}, height = 200) {
  const scroll = win.addScroll({ x: 0, y: 0, width: 300, height, ...extra });
  for (const y of [0, 100, 200, 300]) {
    scroll.addButton({ x: 0, y, width: 200, height: 88, label: `B${y}`, onPress: () => {} });
  }
  return scroll;
}

/**
 * ポインタのイベントを送る。
 * @param {UiWindow} win 窓
 * @param {'down'|'move'|'up'} type 種類
 * @param {number} x 論理座標の x
 * @param {number} y 論理座標の y
 * @returns {void}
 */
function ptr(win, type, x, y) {
  win.onPointer({ type, x, y });
}

/**
 * view() の最初のスクロールする領域の要素を返す。
 * @param {UiWindow} win 窓
 * @returns {Object} 領域の要素
 */
function sv(win) {
  return win.view().parts.find((p) => p.kind === 'scroll');
}

/**
 * 今のスクロールの位置。
 * @param {UiWindow} win 窓
 * @returns {number} スクロールの位置
 */
function sy(win) {
  return sv(win).info.scrollY;
}

/**
 * 2つの数が小数の誤差の範囲で等しいことを確かめる。
 * @param {number} actual 実際の値
 * @param {number} expected 期待する値
 * @returns {void}
 */
function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} は ${expected} に近いはず`);
}

test('つまみのドラッグ: 押した瞬間は動かず、つかんだ位置が保たれ、距離 20 以内でも動き、横は使わない', () => {
  const closed = { n: 0 };
  const win = makeWindow(closed);
  addScroll(win);
  ptr(win, 'down', BAR_X, OY + 50);
  assert.equal(sy(win), 0);
  assert.equal(sv(win).info.dragging, true);
  assert.equal(sv(win).scrollBar.dragging, true);
  ptr(win, 'move', BAR_X, OY + 60); // 10 だけ（距離 20 以内）
  near(sy(win), (10 / TRAVEL) * MAX);
  near(sv(win).scrollBar.thumb.y, OY + 10);
  ptr(win, 'move', 900, OY + 80); // 領域の外・窓の外の x
  near(sy(win), (30 / TRAVEL) * MAX);
  ptr(win, 'up', 900, OY + 80);
  assert.equal(sv(win).info.dragging, false);
  assert.equal(sv(win).scrollBar.dragging, false);
  near(sy(win), (30 / TRAVEL) * MAX);
  ptr(win, 'move', BAR_X, OY + 150);
  near(sy(win), (30 / TRAVEL) * MAX);
  assert.equal(closed.n, 0);
});

test('帯の範囲で止まる: 下端は 188 ちょうどで、指を戻してもつかんだ位置に戻るまで動かない', () => {
  const win = makeWindow();
  addScroll(win);
  ptr(win, 'down', BAR_X, OY + 50);
  ptr(win, 'move', BAR_X, OY + 190);
  assert.equal(sy(win), MAX);
  ptr(win, 'move', BAR_X, OY + 500);
  assert.equal(sy(win), MAX);
  // つまみの上端 = y - 50。動ける幅の下端は TRAVEL なので、y = OY + 50 + TRAVEL が境
  ptr(win, 'move', BAR_X, OY + 50 + TRAVEL + 20);
  assert.equal(sy(win), MAX);
  ptr(win, 'move', BAR_X, OY + 50 + TRAVEL - 10);
  near(sy(win), ((TRAVEL - 10) / TRAVEL) * MAX);
  ptr(win, 'up', BAR_X, OY + 50 + TRAVEL - 10);
});

test('帯の範囲で止まる: 上端は 0 ちょうどで、指を戻してもつかんだ位置に戻るまで動かない', () => {
  const win = makeWindow();
  addScroll(win);
  ptr(win, 'down', BAR_X, OY + 50);
  ptr(win, 'move', BAR_X, OY + 90);
  assert.ok(sy(win) > 0);
  ptr(win, 'move', BAR_X, OY - 30);
  assert.equal(sy(win), 0);
  ptr(win, 'move', BAR_X, OY + 20);
  assert.equal(sy(win), 0);
  ptr(win, 'move', BAR_X, OY + 50 + 10);
  near(sy(win), (10 / TRAVEL) * MAX);
  ptr(win, 'up', BAR_X, OY + 60);
});

test('帯のつまみ以外を押すと、押した瞬間につまみの中心がそこへ来て、そのまま付いて動く', () => {
  const win = makeWindow();
  addScroll(win);
  const y = OY + 120;
  ptr(win, 'down', BAR_X, y);
  near(sy(win), ((y - THUMB_H / 2 - OY) / TRAVEL) * MAX);
  near(sv(win).scrollBar.thumb.y + THUMB_H / 2, y);
  ptr(win, 'move', BAR_X, y - 30);
  near(sv(win).scrollBar.thumb.y + THUMB_H / 2, y - 30);
  ptr(win, 'up', BAR_X, y - 30);
  // 下端の近くは 188 ちょうど
  ptr(win, 'down', BAR_X, OY + 199);
  assert.equal(sy(win), MAX);
  ptr(win, 'up', BAR_X, OY + 199);
  // スクロールした後に、つまみより上を押すと上へ移る
  ptr(win, 'down', BAR_X, OY + 20);
  assert.equal(sy(win), 0);
  ptr(win, 'up', BAR_X, OY + 20);
});

test('指が領域の外・窓の外へ出ても続き、窓の外で離しても閉じない。離した後の move は動かさない', () => {
  const closed = { n: 0 };
  const win = makeWindow(closed);
  addScroll(win);
  ptr(win, 'down', BAR_X, OY + 50);
  ptr(win, 'move', 1200, 650);
  assert.equal(sy(win), MAX);
  ptr(win, 'move', 1200, 20);
  assert.equal(sy(win), 0);
  ptr(win, 'move', 1200, OY + 80);
  const v = sy(win);
  ptr(win, 'up', 1200, 700);
  assert.equal(closed.n, 0);
  ptr(win, 'move', 1200, OY + 150);
  assert.equal(sy(win), v);
});

test('帯が優先: 帯に重なる中のボタンには届かず、visible も呼ばれず、つまみのドラッグになる', () => {
  const win = makeWindow();
  const scroll = addScroll(win);
  let presses = 0;
  let visibleCalls = 0;
  let visible = true;
  scroll.addButton({
    x: 0,
    y: 0,
    width: 300,
    height: 88,
    label: 'W',
    visible: () => { visibleCalls++; return visible; },
    onPress: () => { presses++; },
  });
  ptr(win, 'down', BAR_X, OY + 40);
  assert.equal(visibleCalls, 0);
  const wide = sv(win).parts[sv(win).parts.length - 1];
  assert.equal(wide.info.pressed, false);
  assert.equal(sv(win).info.dragging, true);
  const before = visibleCalls; // view() を呼ぶ補助（sy/sv）を挟まずに move を送り、回数が増えないことを確かめる
  ptr(win, 'move', BAR_X, OY + 70);
  visible = false; // ドラッグ中に隠しても続く
  ptr(win, 'move', BAR_X, OY + 90);
  ptr(win, 'move', BAR_X, OY + 110);
  assert.equal(visibleCalls, before);
  // OY + 40 でつまみ（上端 OY）をつかんだので、最後の指 OY + 110 ではつまみの上端は OY + 70。
  // 隠す前の move（OY + 70）なら 30 の位置なので、隠した後の move でも動いたことになる
  near(sv(win).scrollBar.thumb.y, OY + 70);
  near(sy(win), (70 / TRAVEL) * MAX);
  assert.ok(Math.abs(sy(win) - (30 / TRAVEL) * MAX) > 1);
  ptr(win, 'up', BAR_X, OY + 110);
  assert.equal(presses, 0);
  // 動かさずに離しても押されない
  visible = true;
  ptr(win, 'down', BAR_X, OY + 5);
  ptr(win, 'up', BAR_X, OY + 5);
  assert.equal(presses, 0);
});

test('スクロールできないときの右端は今までどおり（ボタンが押せ、距離を越えると取り消される）', () => {
  const win = makeWindow();
  const scroll = win.addScroll({ x: 0, y: 0, width: 300, height: 200 });
  let presses = 0;
  scroll.addButton({ x: 0, y: 0, width: 300, height: 88, label: 'W', onPress: () => { presses++; } });
  assert.equal(sv(win).scrollBar, null);
  ptr(win, 'down', BAR_X, OY + 40);
  ptr(win, 'up', BAR_X, OY + 40);
  assert.equal(presses, 1);
  ptr(win, 'down', BAR_X, OY + 40);
  ptr(win, 'move', BAR_X, OY + 40 + SCROLL_DRAG_DISTANCE + 5);
  ptr(win, 'up', BAR_X, OY + 40 + SCROLL_DRAG_DISTANCE + 5);
  assert.equal(presses, 1);
  assert.equal(sv(win).scrollBar, null);
});

test('帯の外の動きは今までどおり（距離を越えて中身が指に付く。軽い押下は onPress）', () => {
  const win = makeWindow();
  const scroll = win.addScroll({ x: 0, y: 0, width: 300, height: 200 });
  let presses = 0;
  for (const y of [0, 100, 200, 300]) {
    scroll.addButton({ x: 0, y, width: 200, height: 88, label: 'B', onPress: () => { presses++; } });
  }
  const y = OY + 100;
  ptr(win, 'down', BLANK_X, y);
  ptr(win, 'move', BLANK_X, y - (SCROLL_DRAG_DISTANCE + 1));
  assert.equal(sy(win), 0);
  ptr(win, 'move', BLANK_X, y - (SCROLL_DRAG_DISTANCE + 1) - 40);
  assert.equal(sy(win), 40);
  assert.equal(sv(win).info.dragging, true);
  ptr(win, 'up', BLANK_X, y - 60);
  assert.equal(sv(win).info.dragging, false);
  ptr(win, 'down', WX + 50, OY + 20);
  ptr(win, 'up', WX + 50, OY + 20);
  assert.equal(presses, 1);
});

test('つまみが動かせない高さ（40・44）: 例外も NaN も無く、位置は 0 のまま。押している間だけ dragging', () => {
  for (const h of [40, 44]) {
    const win = makeWindow();
    addScroll(win, {}, h);
    ptr(win, 'down', BAR_X, OY + 10);
    assert.equal(sv(win).info.dragging, true);
    ptr(win, 'move', BAR_X, OY + 300);
    ptr(win, 'move', BAR_X, OY - 300);
    assert.equal(sy(win), 0);
    ptr(win, 'up', BAR_X, OY - 300);
    assert.equal(sy(win), 0);
    assert.equal(sv(win).info.dragging, false);
  }
});

test('押している最中に領域が隠れたら止まり、出し直しても動かない。次の押し始めからはまた動かせる', () => {
  const closed = { n: 0 };
  const win = makeWindow(closed);
  let shown = true;
  addScroll(win, { visible: () => shown });
  ptr(win, 'down', BAR_X, OY + 50);
  ptr(win, 'move', BAR_X, OY + 70);
  const v = sy(win);
  assert.ok(v > 0);
  shown = false;
  ptr(win, 'move', BAR_X, OY + 100);
  shown = true;
  ptr(win, 'move', BAR_X, OY + 130);
  assert.equal(sy(win), v);
  assert.equal(sv(win).info.dragging, false);
  ptr(win, 'up', BAR_X, OY + 130);
  assert.equal(closed.n, 0);
  ptr(win, 'down', BAR_X, OY + 190);
  assert.equal(sy(win), MAX);
  ptr(win, 'up', BAR_X, OY + 190);
  // 隠れたまま 'up' が届いたとき
  ptr(win, 'down', BAR_X, OY + 100);
  const w = sy(win);
  shown = false;
  ptr(win, 'up', BAR_X, OY + 10);
  shown = true;
  assert.equal(sy(win), w);
  assert.equal(closed.n, 0);
});

test('領域の後に足した窓のボタンが帯に重なるとき、その位置の押下はボタンに届く', () => {
  const win = makeWindow();
  addScroll(win);
  let presses = 0;
  win.addButton({ x: 280, y: 20, width: 20, height: 40, label: 'X', onPress: () => { presses++; } });
  ptr(win, 'down', BAR_X, OY + 40);
  assert.equal(sv(win).info.dragging, false);
  ptr(win, 'up', BAR_X, OY + 40);
  assert.equal(presses, 1);
  assert.equal(sy(win), 0);
});
