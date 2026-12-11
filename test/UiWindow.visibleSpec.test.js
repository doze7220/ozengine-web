/**
 * @fileoverview 責務: oz/src/UiWindow.js の部品・スクロールする領域の設定の項目 visible（出すかを返す関数）の検証の自動テスト。
 * 5種類の部品と addScroll の、窓・タブ・領域の先頭、関数でない値のエラー、調べる順（最後）、undefined と書かないことの同じ扱い、足されることを確かめる。出し分けの動きは別のテストが受け持つ。Canvas と window は使わない。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UiWindow } from '../oz/src/UiWindow.js';

/** テストで使う論理解像度。 */
const SCREEN = { width: 1280, height: 720 };

/** 5種類の部品の、visible 以外の正しい設定を返す関数の表（操作名ごと）。 */
const GOOD = {
  addButton: () => ({ x: 0, y: 0, width: 200, label: 'B', onPress: () => {} }),
  addValue: () => ({ x: 0, y: 0, width: 200, label: 'V', read: () => 1 }),
  addCheckbox: () => ({ x: 0, y: 0, width: 200, label: 'C', read: () => true, write: () => {} }),
  addSlider: () => ({ x: 0, y: 0, width: 300, label: 'S', min: 0, max: 10, step: 1, read: () => 0, write: () => {} }),
  addChoices: () => ({ x: 0, y: 0, width: 300, choices: [{ label: 'a', value: 1 }], read: () => 1, write: () => {} }),
};

/** 5種類の操作名の一覧。 */
const OPS = Object.keys(GOOD);

/** visible に渡すと関数でないためエラーになる値。 */
const BAD_VALUES = [null, true, false, 0, 1, 'yes', {}, []];

/**
 * 窓を作る。
 * @returns {UiWindow} 窓
 */
function makeWindow() {
  return new UiWindow(
    { title: 'T', x: 100, y: 100, width: 600, height: 500, onClose: () => {}, closeOnOutside: false },
    SCREEN,
  );
}

/**
 * 窓・タブ・領域の入れ物を作り、先頭の文字列と一緒に返す。
 * @returns {Array<{name: string, target: Object, prefix: string}>} 入れ物の一覧
 */
function makeTargets() {
  const win = makeWindow();
  win.addTabs({ x: 0, y: 0, width: 300, labels: ['A', 'B'] });
  const scroll = win.addScroll({ x: 0, y: 100, width: 300, height: 200 });
  const tab = {};
  for (const op of [...OPS, 'addScroll']) tab[op] = (spec) => win[op](spec, 0);
  return [
    { name: '窓', target: win, prefix: '[oz] 窓の' },
    { name: 'タブ', target: tab, prefix: '[oz] タブの' },
    { name: '領域', target: scroll, prefix: '[oz] スクロールする領域の' },
  ];
}

/**
 * 呼ぶと指定のメッセージの Error（素の Error）を投げることを確かめる。
 * @param {() => void} fn 呼ぶ関数
 * @param {string} message 期待するメッセージ
 * @returns {void}
 */
function throwsMessage(fn, message) {
  assert.throws(fn, (e) => e instanceof Error && e.constructor === Error && e.message === message);
}

test('5種類の部品: visible に関数でない値を渡すとエラーになる（窓・タブ・領域の先頭）', () => {
  for (const op of OPS) {
    for (const { target, prefix } of makeTargets()) {
      for (const bad of BAD_VALUES) {
        throwsMessage(
          () => target[op]({ ...GOOD[op](), visible: bad }),
          `${prefix} ${op}: visible は関数で指定してください`,
        );
      }
    }
  }
});

test('5種類の部品: visible に関数を渡せば足される。undefined は書かないのと同じ', () => {
  for (const op of OPS) {
    for (const { target } of makeTargets()) {
      assert.doesNotThrow(() => target[op]({ ...GOOD[op](), visible: () => true }));
      assert.doesNotThrow(() => target[op]({ ...GOOD[op](), visible: undefined }));
      assert.doesNotThrow(() => target[op](GOOD[op]()));
    }
  }
});

test('addScroll: visible に関数でない値を渡すとエラーになる（窓・タブ）。関数・undefined は足される', () => {
  const win = makeWindow();
  win.addTabs({ x: 0, y: 0, width: 300, labels: ['A'] });
  for (const bad of BAD_VALUES) {
    throwsMessage(
      () => win.addScroll({ x: 0, y: 0, width: 200, height: 100, visible: bad }),
      '[oz] 窓の addScroll: visible は関数で指定してください',
    );
    throwsMessage(
      () => win.addScroll({ x: 0, y: 0, width: 200, height: 100, visible: bad }, 0),
      '[oz] タブの addScroll: visible は関数で指定してください',
    );
  }
  assert.doesNotThrow(() => win.addScroll({ x: 0, y: 0, width: 200, height: 100, visible: () => false }));
  assert.doesNotThrow(() => win.addScroll({ x: 0, y: 0, width: 200, height: 100, visible: undefined }, 0));
  assert.doesNotThrow(() => win.addScroll({ x: 0, y: 0, width: 200, height: 100 }));
});

test('エラーのとき部品・領域は足されない（view の部品の数が変わらない）', () => {
  const win = makeWindow();
  const before = win.view().parts.length;
  assert.throws(() => win.addButton({ ...GOOD.addButton(), visible: 1 }));
  assert.throws(() => win.addScroll({ x: 0, y: 0, width: 200, height: 100, visible: 1 }));
  assert.equal(win.view().parts.length, before);
});

test('visible は最後に調べる（ほかの項目のエラーが先）', () => {
  for (const op of OPS) {
    const bad = { ...GOOD[op](), x: 'x', visible: 1 };
    throwsMessage(() => makeWindow()[op](bad), `[oz] 窓の ${op}: x は有限の数値で指定してください`);
  }
  throwsMessage(
    () => makeWindow().addButton({ ...GOOD.addButton(), onPress: 1, visible: 1 }),
    '[oz] 窓の addButton: onPress は関数で指定してください',
  );
  throwsMessage(
    () => makeWindow().addScroll({ x: 0, y: 0, width: 200, height: 0, visible: 1 }),
    '[oz] 窓の addScroll: height は正の有限数で指定してください',
  );
});

test('addTabs には visible を書けない（使えない項目のエラー）', () => {
  const win = makeWindow();
  assert.throws(
    () => win.addTabs({ x: 0, y: 0, width: 300, labels: ['A'], visible: () => true }),
    (e) => e instanceof Error && e.message.includes('visible'),
  );
});
