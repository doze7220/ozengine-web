/**
 * 責務: 3D のサンプルで、3D の層と同じ絵（背景色・地面・立て看板）を 2D の層に描く。
 * 不透明度と隠すを反映し、決まった順で描く。3D の層の操作はしない。
 */
/* ozengine sample */

/**
 * @typedef {Object} Sample2dGround 2D で描く地面1枚。
 * @property {CanvasImageSource} image 画像（左上を (x, y) に置く）。
 * @property {number} x 左上の x（地図の座標）。
 * @property {number} y 左上の y（地図の座標）。
 * @property {number} opacity 不透明度（0〜1。地面の操作の物から読んだ値）。
 * @property {boolean} visible 見せているか（`false` なら描かない）。
 */

/**
 * @typedef {Object} Sample2dBillboard 2D で描く立て看板1体。
 * @property {CanvasImageSource} image 画像。
 * @property {{x: number, y: number, width: number, height: number}} frame 画像の中のコマ。
 * @property {number} x 足元の x（地図の座標）。
 * @property {number} y 足元の y（地図の座標）。
 * @property {boolean} flipped 左右を反転するか。
 * @property {number} opacity 不透明度（0〜1。立て看板の操作の物から読んだ値）。
 * @property {boolean} visible 見せているか（`false` なら描かない）。
 */

/**
 * 3D の層と同じ絵を 2D で描く。見下ろしの正投影のときだけ 3D と一致する（呼ぶ側が条件を確かめる）。
 * 地面は渡された順、立て看板は y の小さい順（同じ y は渡された順。写した配列で並べ、元の順は変えない）。
 * 隠した物は描かず、不透明度は `globalAlpha` で掛ける。`ctx` の状態は呼ぶ前に戻す。
 * @param {CanvasRenderingContext2D} ctx 描画先。
 * @param {{width: number, height: number, background: string, grounds: Sample2dGround[], billboards: Sample2dBillboard[]}} scene
 *   論理解像度（`width`・`height`）、背景色、地面（置いた順）、立て看板（置いた順）。
 * @returns {void}
 */
export function drawSample2d(ctx, { width, height, background, grounds, billboards }) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  for (const ground of grounds) {
    if (!ground.visible) continue;
    ctx.globalAlpha = ground.opacity;
    ctx.drawImage(ground.image, ground.x, ground.y);
  }
  const ordered = billboards
    .map((billboard, seq) => ({ billboard, seq }))
    .sort((a, b) => (a.billboard.y - b.billboard.y) || (a.seq - b.seq));
  for (const { billboard } of ordered) {
    if (!billboard.visible) continue;
    ctx.globalAlpha = billboard.opacity;
    drawBillboard(ctx, billboard);
  }
  ctx.restore();
}

/**
 * 立て看板1体を、足元の換算（左 = x − floor(幅 / 2)、上 = y − 高さ）で描く。反転は左右を入れ替える。
 * @param {CanvasRenderingContext2D} ctx 描画先（呼び出し側が save・restore する）。
 * @param {Sample2dBillboard} billboard 立て看板。
 * @returns {void}
 */
function drawBillboard(ctx, billboard) {
  const { image, frame, x, y, flipped } = billboard;
  const { x: fx, y: fy, width: w, height: h } = frame;
  const left = x - Math.floor(w / 2);
  const top = y - h;
  if (!flipped) {
    ctx.drawImage(image, fx, fy, w, h, left, top, w, h);
    return;
  }
  ctx.save();
  ctx.translate(left + w, top);
  ctx.scale(-1, 1);
  ctx.drawImage(image, fx, fy, w, h, 0, 0, w, h);
  ctx.restore();
}
