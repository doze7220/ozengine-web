/**
 * @fileoverview 責務: oz/three/src/Layer3DArgs.js の自動テスト（3D の層の公開APIの引数の検証と、投げる Error の文）。
 * Three.js を import するモジュールは Node.js で読み込めないのでテストしない。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  assertColor,
  assertGroundSpec,
  assertPosition,
  assertImage,
  assertFrame,
  assertFlipped,
  assertImageGroundSpec,
  assertBillboardSpec,
  assertTextureSize,
  assertOpacity,
  assertDuration,
  assertVisible,
  assertCameraOptions,
  assertCameraMove,
} from '../oz/three/src/Layer3DArgs.js';

/**
 * fn が、全文が expected の Error を投げることを確かめる。
 * @param {Function} fn 呼ぶ関数
 * @param {string} expected 期待する文の全文
 * @returns {void}
 */
function throwsMessage(fn, expected) {
  assert.throws(fn, (e) => e instanceof Error && e.message === expected);
}

const IMAGE = { width: 60, height: 24 };
const FRAME = { x: 0, y: 0, width: 15, height: 24 };
const IMAGE_MSG = 'image は Assets.image(名前) が返す画像で指定してください';
const FRAME_MSG = 'frame は { x, y, width, height }（x・y は 0 以上の整数、width・height は 1 以上の整数）で指定してください';

test('assertColor: 正しい色は投げない・誤りは 09-01 と同じ文', () => {
  assertColor('setBackground', '#fff');
  assertColor('setBackground', '#1c2838');
  assertColor('setBackground', '#ABCDEF');
  const msg = "[oz] Layer3D.setBackground: color は '#rgb' か '#rrggbb' の形の文字列で指定してください";
  for (const bad of ['red', '#ffff', '#gggggg', '', null, undefined, 123]) {
    throwsMessage(() => assertColor('setBackground', bad), msg);
  }
  throwsMessage(
    () => assertColor('addGround', 'x'),
    "[oz] Layer3D.addGround: color は '#rgb' か '#rrggbb' の形の文字列で指定してください",
  );
});

test('assertGroundSpec: 正しい値は投げない', () => {
  assertGroundSpec({ x: 0, y: -1.5, width: 10, height: 0.5, color: '#fff' });
});

test('assertGroundSpec: 09-01 の addGround と同じ順・同じ文', () => {
  const head = '[oz] Layer3D.addGround: ';
  throwsMessage(() => assertGroundSpec(null), `${head}ground (地面の設定オブジェクト) が渡されていません`);
  throwsMessage(() => assertGroundSpec(undefined), `${head}ground (地面の設定オブジェクト) が渡されていません`);
  throwsMessage(() => assertGroundSpec(5), `${head}ground (地面の設定オブジェクト) が渡されていません`);
  const ok = { x: 0, y: 0, width: 10, height: 10, color: '#fff' };
  throwsMessage(() => assertGroundSpec({ ...ok, x: NaN }), `${head}x / y は有限の数値で指定してください`);
  throwsMessage(() => assertGroundSpec({ ...ok, y: Infinity }), `${head}x / y は有限の数値で指定してください`);
  throwsMessage(() => assertGroundSpec({ ...ok, x: '1' }), `${head}x / y は有限の数値で指定してください`);
  throwsMessage(() => assertGroundSpec({ ...ok, width: 0 }), `${head}width / height は正の有限数で指定してください`);
  throwsMessage(() => assertGroundSpec({ ...ok, height: -1 }), `${head}width / height は正の有限数で指定してください`);
  throwsMessage(() => assertGroundSpec({ ...ok, width: Infinity }), `${head}width / height は正の有限数で指定してください`);
  throwsMessage(
    () => assertGroundSpec({ ...ok, color: 'red' }),
    `${head}color は '#rgb' か '#rrggbb' の形の文字列で指定してください`,
  );
  // 順: 位置が先、大きさ、色の順
  throwsMessage(
    () => assertGroundSpec({ x: NaN, y: 0, width: 0, height: 0, color: 'red' }),
    `${head}x / y は有限の数値で指定してください`,
  );
  throwsMessage(
    () => assertGroundSpec({ x: 0, y: 0, width: 0, height: 0, color: 'red' }),
    `${head}width / height は正の有限数で指定してください`,
  );
});

test('assertPosition', () => {
  assertPosition('addBillboard', 1, -2.5);
  throwsMessage(() => assertPosition('billboard.setPosition', NaN, 0), '[oz] Layer3D.billboard.setPosition: x / y は有限の数値で指定してください');
  throwsMessage(() => assertPosition('billboard.setPosition', 0, undefined), '[oz] Layer3D.billboard.setPosition: x / y は有限の数値で指定してください');
});

test('assertImage: 正しい形と、読み込みに失敗した画像の形（1 × 1）は通る', () => {
  assertImage('addImageGround', IMAGE);
  assertImage('addImageGround', { width: 1, height: 1 });
});

test('assertImage: 誤りの文', () => {
  const msg = `[oz] Layer3D.addImageGround: ${IMAGE_MSG}`;
  for (const bad of [null, undefined, 'a', { width: 0, height: 1 }, { width: 1, height: 0 }, { width: 1.5, height: 1 }, { width: 1 }, { width: '1', height: 1 }]) {
    throwsMessage(() => assertImage('addImageGround', bad), msg);
  }
});

test('assertFrame: 正しい値は通り、誤りは全文の文', () => {
  assertFrame('billboard.setFrame', FRAME);
  assertFrame('billboard.setFrame', { x: 15, y: 3, width: 1, height: 1 });
  const msg = `[oz] Layer3D.billboard.setFrame: ${FRAME_MSG}`;
  for (const bad of [
    null,
    undefined,
    7,
    { ...FRAME, x: -1 },
    { ...FRAME, y: 0.5 },
    { ...FRAME, width: 0 },
    { ...FRAME, height: 1.5 },
    { x: 0, y: 0, width: 1 },
  ]) {
    throwsMessage(() => assertFrame('billboard.setFrame', bad), msg);
  }
});

test('assertFlipped', () => {
  assertFlipped('billboard.setFlipped', true);
  assertFlipped('billboard.setFlipped', false);
  for (const bad of [undefined, null, 0, 1, 'true']) {
    throwsMessage(
      () => assertFlipped('billboard.setFlipped', bad),
      '[oz] Layer3D.billboard.setFlipped: flipped は true か false で指定してください',
    );
  }
});

test('assertImageGroundSpec: 正しい値は通り、順と文が決まりどおり', () => {
  const head = '[oz] Layer3D.addImageGround: ';
  assertImageGroundSpec({ x: 1, y: 2, image: IMAGE });
  throwsMessage(() => assertImageGroundSpec(null), `${head}ground (地面の設定オブジェクト) が渡されていません`);
  throwsMessage(() => assertImageGroundSpec('a'), `${head}ground (地面の設定オブジェクト) が渡されていません`);
  throwsMessage(() => assertImageGroundSpec({ x: NaN, y: 0, image: null }), `${head}x / y は有限の数値で指定してください`);
  throwsMessage(() => assertImageGroundSpec({ x: 0, y: 0, image: null }), `${head}${IMAGE_MSG}`);
});

test('assertBillboardSpec: 正しい値は通り、順と文が決まりどおり', () => {
  const head = '[oz] Layer3D.addBillboard: ';
  const ok = { image: IMAGE, frame: FRAME, x: 10, y: 20 };
  assertBillboardSpec(ok);
  assertBillboardSpec({ ...ok, flipped: true });
  assertBillboardSpec({ ...ok, flipped: false });
  assertBillboardSpec({ ...ok, flipped: undefined });
  throwsMessage(() => assertBillboardSpec(null), `${head}billboard (立て看板の設定オブジェクト) が渡されていません`);
  throwsMessage(() => assertBillboardSpec(undefined), `${head}billboard (立て看板の設定オブジェクト) が渡されていません`);
  throwsMessage(() => assertBillboardSpec({ ...ok, x: NaN, image: null }), `${head}x / y は有限の数値で指定してください`);
  throwsMessage(() => assertBillboardSpec({ ...ok, image: null, frame: null }), `${head}${IMAGE_MSG}`);
  throwsMessage(() => assertBillboardSpec({ ...ok, frame: null, flipped: 1 }), `${head}${FRAME_MSG}`);
  throwsMessage(() => assertBillboardSpec({ ...ok, flipped: null }), `${head}flipped は true か false で指定してください`);
  throwsMessage(() => assertBillboardSpec({ ...ok, flipped: 'yes' }), `${head}flipped は true か false で指定してください`);
});

test('assertTextureSize: 上限ちょうどは投げず、1 超えると投げる', () => {
  assertTextureSize('addImageGround', { width: 4096, height: 4096 }, 4096);
  assertTextureSize('addImageGround', { width: 1, height: 1 }, 4096);
  throwsMessage(
    () => assertTextureSize('addImageGround', { width: 4097, height: 10 }, 4096),
    '[oz] Layer3D.addImageGround: 画像の大きさ（4097 × 10）が、この端末で使えるテクスチャの上限（4096）を超えています（大きな画像は複数に分けて置いてください）',
  );
  throwsMessage(
    () => assertTextureSize('addBillboard', { width: 10, height: 4097 }, 4096),
    '[oz] Layer3D.addBillboard: 画像の大きさ（10 × 4097）が、この端末で使えるテクスチャの上限（4096）を超えています（大きな画像は複数に分けて置いてください）',
  );
});

test('assertOpacity: 0 以上 1 以下の数値は通り、誤りは全文の文', () => {
  assertOpacity('ground.setOpacity', 0);
  assertOpacity('ground.setOpacity', 0.5);
  assertOpacity('billboard.fadeTo', 1);
  const msg = 'opacity は 0 以上 1 以下の数値で指定してください';
  for (const bad of [-0.01, 1.01, NaN, Infinity, '0.5', null, undefined, true]) {
    throwsMessage(() => assertOpacity('ground.setOpacity', bad), `[oz] Layer3D.ground.setOpacity: ${msg}`);
  }
  throwsMessage(() => assertOpacity('billboard.fadeTo', 2), `[oz] Layer3D.billboard.fadeTo: ${msg}`);
});

test('assertDuration: 0 以上の有限の数値は通り、誤りは全文の文', () => {
  assertDuration('ground.fadeTo', 0);
  assertDuration('ground.fadeTo', 800);
  assertDuration('moveCamera', 0.5);
  const msg = 'duration は 0 以上の有限の数値（ミリ秒）で指定してください';
  for (const bad of [-1, NaN, Infinity, '100', null, undefined]) {
    throwsMessage(() => assertDuration('ground.fadeTo', bad), `[oz] Layer3D.ground.fadeTo: ${msg}`);
  }
  throwsMessage(() => assertDuration('moveCamera', -1), `[oz] Layer3D.moveCamera: ${msg}`);
});

test('assertVisible: true・false は通り、誤りは全文の文', () => {
  assertVisible('ground.setVisible', true);
  assertVisible('billboard.setVisible', false);
  for (const bad of [undefined, null, 0, 1, 'true']) {
    throwsMessage(
      () => assertVisible('billboard.setVisible', bad),
      '[oz] Layer3D.billboard.setVisible: visible は true か false で指定してください',
    );
  }
});

test('assertCameraOptions: 正しい値は通る', () => {
  assertCameraOptions(undefined);
  assertCameraOptions({});
  assertCameraOptions({ projection: 'orthographic' });
  assertCameraOptions({ projection: undefined, fov: undefined });
  assertCameraOptions({ projection: 'perspective' });
  assertCameraOptions({ projection: 'perspective', fov: 45 });
  assertCameraOptions({ projection: 'perspective', fov: 0.001 });
  assertCameraOptions({ projection: 'perspective', fov: 179.9 });
});

test('assertCameraOptions: 誤りの文と確かめる順', () => {
  const head = '[oz] Layer3D.resetCamera: ';
  const objMsg = `${head}options (カメラの設定オブジェクト) はオブジェクトで指定してください`;
  for (const bad of [null, 5, 'perspective', true]) {
    throwsMessage(() => assertCameraOptions(bad), objMsg);
  }
  const projMsg = `${head}projection は 'orthographic' か 'perspective' で指定してください`;
  for (const bad of ['ortho', null, 1, '']) {
    throwsMessage(() => assertCameraOptions({ projection: bad }), projMsg);
  }
  const onlyMsg = `${head}fov は projection が 'perspective' のときだけ指定できます`;
  throwsMessage(() => assertCameraOptions({ fov: 45 }), onlyMsg);
  throwsMessage(() => assertCameraOptions({ projection: 'orthographic', fov: 45 }), onlyMsg);
  throwsMessage(() => assertCameraOptions({ projection: 'orthographic', fov: null }), onlyMsg);
  const rangeMsg = `${head}fov は 0 より大きく 180 より小さい数値（度）で指定してください`;
  for (const bad of [0, -10, 180, 200, NaN, Infinity, '45', null]) {
    throwsMessage(() => assertCameraOptions({ projection: 'perspective', fov: bad }), rangeMsg);
  }
  // 順: projection が fov より先、fov の投影の確かめが範囲の確かめより先
  throwsMessage(() => assertCameraOptions({ projection: 'x', fov: 0 }), projMsg);
  throwsMessage(() => assertCameraOptions({ projection: 'orthographic', fov: 0 }), onlyMsg);
});

test('assertCameraMove: 正しい値は通る', () => {
  const ok = { x: 348, y: 92, angle: 12, zoom: 2, duration: 1000 };
  assertCameraMove(ok);
  assertCameraMove({ ...ok, angle: 0 });
  assertCameraMove({ ...ok, angle: 90 });
  assertCameraMove({ ...ok, duration: 0 });
  assertCameraMove({ x: -1.5, y: 0, angle: 45.5, zoom: 0.25, duration: 0.5 });
});

test('assertCameraMove: 誤りの文と確かめる順', () => {
  const head = '[oz] Layer3D.moveCamera: ';
  const ok = { x: 348, y: 92, angle: 12, zoom: 2, duration: 1000 };
  for (const bad of [null, undefined, 5, 'a']) {
    throwsMessage(() => assertCameraMove(bad), `${head}move (カメラの動きの設定オブジェクト) が渡されていません`);
  }
  const posMsg = `${head}x / y は有限の数値で指定してください`;
  throwsMessage(() => assertCameraMove({ ...ok, x: NaN }), posMsg);
  throwsMessage(() => assertCameraMove({ ...ok, y: '1' }), posMsg);
  throwsMessage(() => assertCameraMove({ ...ok, x: undefined }), posMsg);
  const angleMsg = `${head}angle は 0 以上 90 以下の数値（度）で指定してください`;
  for (const bad of [-1, 90.1, NaN, Infinity, '12', undefined, null]) {
    throwsMessage(() => assertCameraMove({ ...ok, angle: bad }), angleMsg);
  }
  const zoomMsg = `${head}zoom は正の有限数で指定してください`;
  for (const bad of [0, -1, NaN, Infinity, '2', undefined, null]) {
    throwsMessage(() => assertCameraMove({ ...ok, zoom: bad }), zoomMsg);
  }
  const durMsg = `${head}duration は 0 以上の有限の数値（ミリ秒）で指定してください`;
  for (const bad of [-1, NaN, Infinity, '1000', undefined, null]) {
    throwsMessage(() => assertCameraMove({ ...ok, duration: bad }), durMsg);
  }
  // 順: 位置 → angle → zoom → duration
  const allBad = { x: NaN, y: 0, angle: -1, zoom: 0, duration: -1 };
  throwsMessage(() => assertCameraMove(allBad), posMsg);
  throwsMessage(() => assertCameraMove({ ...allBad, x: 0 }), angleMsg);
  throwsMessage(() => assertCameraMove({ ...allBad, x: 0, angle: 0 }), zoomMsg);
  throwsMessage(() => assertCameraMove({ ...allBad, x: 0, angle: 0, zoom: 1 }), durMsg);
});
