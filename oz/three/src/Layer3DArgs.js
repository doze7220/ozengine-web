/**
 * @fileoverview 責務: 3D の層の公開API（Layer3D と立て看板の操作）の引数の検証だけを持ち、正しくなければ [oz] で始まる Error を投げる。
 * 何も import しない（Node.js のテストで読み込めるように）。
 */

/*
 * エラーの文の頭は `[oz] Layer3D.<operation>: `。operation の値の一覧:
 *   'addGround'・'addImageGround'・'addBillboard'・'billboard.setFrame'・'billboard.setFlipped'・'billboard.setPosition'・'setBackground'
 * 呼び出し側（Layer3D.js）は、使える時期の確認（Engine.start の前のエラー）→ 引数の形（このファイル）→
 * テクスチャの大きさ（assertTextureSize）の順に確かめる。
 */

/**
 * 色の形（'#rgb' か '#rrggbb'）。
 * @type {RegExp}
 */
const COLOR_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/**
 * エラーを作って投げる。
 * @param {string} operation 操作名（頭の `Layer3D.` は付けない）
 * @param {string} message 文の本体
 * @returns {never}
 * @throws {Error} 常に
 */
function fail(operation, message) {
  throw new Error(`[oz] Layer3D.${operation}: ${message}`);
}

/**
 * 値が null でないオブジェクトか。
 * @param {*} value 確かめる値
 * @returns {boolean} オブジェクトなら true
 */
function isObject(value) {
  return value !== null && typeof value === 'object';
}

/**
 * 値が min 以上の整数か。
 * @param {*} value 確かめる値
 * @param {number} min 下限
 * @returns {boolean} 条件を満たせば true
 */
function isIntAtLeast(value, min) {
  return Number.isInteger(value) && value >= min;
}

/**
 * 色の形を確かめる。
 * @param {string} operation エラーの文に入れる操作名（'setBackground' など）
 * @param {*} color 確かめる値
 * @returns {void}
 * @throws {Error} '#rgb' か '#rrggbb' の形の文字列でないとき
 */
export function assertColor(operation, color) {
  if (typeof color !== 'string' || !COLOR_PATTERN.test(color)) {
    fail(operation, "color は '#rgb' か '#rrggbb' の形の文字列で指定してください");
  }
}

/**
 * 位置（x, y）が有限の数値であることを確かめる。
 * @param {string} operation エラーの文に入れる操作名
 * @param {*} x 確かめる値
 * @param {*} y 確かめる値
 * @returns {void}
 * @throws {Error} 有限の数値でないとき
 */
export function assertPosition(operation, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    fail(operation, 'x / y は有限の数値で指定してください');
  }
}

/**
 * 画像（Assets.image が返す物）の形を確かめる。
 * @param {string} operation エラーの文に入れる操作名
 * @param {*} image 確かめる値
 * @returns {void}
 * @throws {Error} オブジェクトでない、または width・height が 1 以上の整数でないとき
 */
export function assertImage(operation, image) {
  if (!isObject(image) || !isIntAtLeast(image.width, 1) || !isIntAtLeast(image.height, 1)) {
    fail(operation, 'image は Assets.image(名前) が返す画像で指定してください');
  }
}

/**
 * コマ { x, y, width, height } の形を確かめる。
 * @param {string} operation エラーの文に入れる操作名
 * @param {*} frame 確かめる値
 * @returns {void}
 * @throws {Error} オブジェクトでない、x・y が 0 以上の整数でない、width・height が 1 以上の整数でないとき
 */
export function assertFrame(operation, frame) {
  if (
    !isObject(frame) ||
    !isIntAtLeast(frame.x, 0) ||
    !isIntAtLeast(frame.y, 0) ||
    !isIntAtLeast(frame.width, 1) ||
    !isIntAtLeast(frame.height, 1)
  ) {
    fail(operation, 'frame は { x, y, width, height }（x・y は 0 以上の整数、width・height は 1 以上の整数）で指定してください');
  }
}

/**
 * 左右の反転の指定が true か false であることを確かめる。
 * @param {string} operation エラーの文に入れる操作名
 * @param {*} flipped 確かめる値
 * @returns {void}
 * @throws {Error} true・false でないとき
 */
export function assertFlipped(operation, flipped) {
  if (flipped !== true && flipped !== false) {
    fail(operation, 'flipped は true か false で指定してください');
  }
}

/**
 * addGround の引数（単色の地面の設定）を確かめる。
 * @param {*} ground 確かめる値（{ x, y, width, height, color }）
 * @returns {void}
 * @throws {Error} 正しくないとき（operation は 'addGround'）
 */
export function assertGroundSpec(ground) {
  if (!isObject(ground)) {
    fail('addGround', 'ground (地面の設定オブジェクト) が渡されていません');
  }
  assertPosition('addGround', ground.x, ground.y);
  if (!(Number.isFinite(ground.width) && ground.width > 0) || !(Number.isFinite(ground.height) && ground.height > 0)) {
    fail('addGround', 'width / height は正の有限数で指定してください');
  }
  assertColor('addGround', ground.color);
}

/**
 * addImageGround の引数（画像の地面の設定）を確かめる。
 * @param {*} ground 確かめる値（{ x, y, image }）
 * @returns {void}
 * @throws {Error} 正しくないとき（operation は 'addImageGround'）
 */
export function assertImageGroundSpec(ground) {
  if (!isObject(ground)) {
    fail('addImageGround', 'ground (地面の設定オブジェクト) が渡されていません');
  }
  assertPosition('addImageGround', ground.x, ground.y);
  assertImage('addImageGround', ground.image);
}

/**
 * addBillboard の引数（立て看板の設定）を確かめる。
 * @param {*} billboard 確かめる値（{ image, frame, x, y, flipped }。flipped は省略可）
 * @returns {void}
 * @throws {Error} 正しくないとき（operation は 'addBillboard'）
 */
export function assertBillboardSpec(billboard) {
  if (!isObject(billboard)) {
    fail('addBillboard', 'billboard (立て看板の設定オブジェクト) が渡されていません');
  }
  assertPosition('addBillboard', billboard.x, billboard.y);
  assertImage('addBillboard', billboard.image);
  assertFrame('addBillboard', billboard.frame);
  if (billboard.flipped !== undefined) {
    assertFlipped('addBillboard', billboard.flipped);
  }
}

/**
 * 画像の大きさが、端末で使えるテクスチャの上限以内であることを確かめる（上限ちょうどは通る）。
 * @param {string} operation エラーの文に入れる操作名
 * @param {{width: number, height: number}} image 画像（assertImage を通ったもの）
 * @param {number} maxSize 端末のテクスチャの上限
 * @returns {void}
 * @throws {Error} width か height が上限を超えるとき
 */
export function assertTextureSize(operation, image, maxSize) {
  if (image.width > maxSize || image.height > maxSize) {
    fail(
      operation,
      `画像の大きさ（${image.width} × ${image.height}）が、この端末で使えるテクスチャの上限（${maxSize}）を超えています（大きな画像は複数に分けて置いてください）`,
    );
  }
}
