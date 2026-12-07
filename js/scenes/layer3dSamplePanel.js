/**
 * 責務: 3D のサンプルの上の帯の文字と、下の帯のボタンの矩形・描き方。
 * 状態は持たず、渡された文字・ボタンの一覧を描くだけ。
 */
/* ozengine sample */

/** ボタン1つの大きさ（論理座標）。 */
export const BUTTON_SIZE = { width: 76, height: 16 };

/** ボタンどうしの間（論理座標）。 */
export const BUTTON_GAP = 2;

/** 左右の端と下の端からボタンまでの距離（論理座標）。 */
export const BUTTON_MARGIN = 4;

/** 上の帯の高さ（論理座標）。 */
export const TOP_BAND_HEIGHT = 30;

/** 帯とボタンの後ろに塗る色（文字を読みやすくする半透明の黒）。 */
const BAND_COLOR = 'rgba(0, 0, 0, 0.5)';

/** 文字の指定（10px）。 */
const FONT = '10px sans-serif';

/** 押せるボタンの文字・枠の色。 */
const ENABLED_COLOR = '#fff';

/** 押せないボタンの文字・枠の色（灰色）。 */
const DISABLED_COLOR = '#888';

/** 上の帯の文字の左端（論理座標）。 */
const TEXT_LEFT = 4;

/** 上の帯の1行目・2行目の文字の中心の y（論理座標）。 */
const LINE_Y = [9, 21];

/**
 * i 番目のボタンの矩形を返す（左から数える。左右の端と下の端から `BUTTON_MARGIN`、間は `BUTTON_GAP`）。
 * @param {{width: number, height: number}} screen 論理解像度。
 * @param {number} index ボタンの番号（0 から）。
 * @returns {{x: number, y: number, width: number, height: number}} 矩形（論理座標）。
 */
export function panelButtonRect(screen, index) {
  return {
    x: BUTTON_MARGIN + index * (BUTTON_SIZE.width + BUTTON_GAP),
    y: screen.height - BUTTON_MARGIN - BUTTON_SIZE.height,
    width: BUTTON_SIZE.width,
    height: BUTTON_SIZE.height,
  };
}

/**
 * 上の帯の文字とボタンを描く。`ctx` の状態は呼ぶ前に戻す。
 * @param {CanvasRenderingContext2D} ctx 描画先。
 * @param {{width: number, height: number}} screen 論理解像度。
 * @param {{lines: string[], buttons: {label: string, enabled: boolean}[]}} panel
 *   上の帯の文字（1行ずつ。描けるのは `LINE_Y` の2行まで。3行目以降は描かない）と、ボタンの文字・押せるか（`panelButtonRect` の番号と同じ順）。
 * @returns {void}
 */
export function drawPanel(ctx, screen, { lines, buttons }) {
  ctx.save();
  ctx.font = FONT;
  ctx.lineWidth = 1;
  ctx.fillStyle = BAND_COLOR;
  ctx.fillRect(0, 0, screen.width, TOP_BAND_HEIGHT);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = ENABLED_COLOR;
  lines.forEach((line, i) => ctx.fillText(line, TEXT_LEFT, LINE_Y[i]));
  ctx.textAlign = 'center';
  buttons.forEach((button, i) => {
    const rect = panelButtonRect(screen, i);
    ctx.fillStyle = BAND_COLOR;
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
    const color = button.enabled ? ENABLED_COLOR : DISABLED_COLOR;
    ctx.strokeStyle = color;
    ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.width - 1, rect.height - 1);
    ctx.fillStyle = color;
    ctx.fillText(button.label, rect.x + rect.width / 2, rect.y + rect.height / 2);
  });
  ctx.restore();
}
