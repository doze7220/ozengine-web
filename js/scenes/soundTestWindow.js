/**
 * 責務: 試聴ページの窓の中身（音の一覧、誤りの知らせ、止める、音量の並びと値のつなぎ方）。
 * 試聴ページの音量（Sound.masterVolume）の持ち主で、音量は保存しない。
 */
import { Sound, Ui } from 'oz';

/**
 * 一覧に出す音1つ。
 * @typedef {Object} SoundItem
 * @property {string} name 画面に出す名前
 * @property {string} path データファイルのパス（ロードした音の名前にも使う）
 * @property {string | null} kind 音の種類（誤りがあるときは null）
 * @property {string | null} error 誤りの理由（正しいときは null）
 */

/** 窓のタイトル */
const WINDOW_TITLE = '試聴ページ';
/** 窓の左端と上端 */
const WINDOW_ORIGIN = 0;
/** 窓の幅（画面いっぱい） */
const WINDOW_WIDTH = 720;
/** 窓の高さ（画面いっぱい。タイトルバーを含む） */
const WINDOW_HEIGHT = 1280;

/** 一覧の領域の範囲（窓の内側の左上が原点） */
const LIST_RECT = { x: 24, y: 24, width: 672, height: 852 };
/** 「止める」のボタンの範囲 */
const STOP_RECT = { x: 24, y: 900, width: 672, height: 112 };
/** 音量のスライダーの範囲 */
const VOLUME_RECT = { x: 24, y: 1036, width: 672, height: 132 };

/** 一覧の部品の左端（領域の中身の左上が原点） */
const ITEM_X = 12;
/** 領域の幅から引いて部品の幅にする長さ（左の余白と、右の位置の表示の帯の分） */
const ITEM_WIDTH_MARGIN = 36;
/** 一覧の最初の部品の上端 */
const ITEM_TOP = 12;
/** 一覧の部品の間 */
const ITEM_GAP = 12;
/** 音のボタンの高さ */
const SOUND_BUTTON_HEIGHT = 96;

/** 知らせの上下の余白 */
const NOTICE_PADDING_Y = 16;
/** 知らせの左右の余白 */
const NOTICE_PADDING_X = 16;
/** 知らせの名前の行の高さ */
const NOTICE_NAME_HEIGHT = 44;
/** 知らせの理由の1行の高さ */
const NOTICE_LINE_HEIGHT = 36;
/** 知らせの名前の文字の大きさ */
const NOTICE_NAME_SIZE = 32;
/** 知らせの理由の文字の大きさ */
const NOTICE_REASON_SIZE = 28;
/** 知らせの背景の色 */
const NOTICE_FILL = '#401818';
/** 知らせの文字の色 */
const NOTICE_TEXT_COLOR = '#ffffff';

/** 半角とみなす文字コードの上限（この値未満が半角） */
const HALF_WIDTH_CODE_LIMIT = 0x100;
/** 半角の文字の幅（文字の大きさに対する割合） */
const HALF_WIDTH_RATIO = 0.6;
/** 半角でない文字の幅（文字の大きさに対する割合） */
const FULL_WIDTH_RATIO = 1;

/** スライダーの最小値 */
const VOLUME_MIN = 0;
/** スライダーの最大値 */
const VOLUME_MAX = 1;
/** スライダーの刻み */
const VOLUME_STEP = 0.1;

/** 文言: 止めるボタン */
const LABEL_STOP = '止める';
/** 文言: 音量のスライダー */
const LABEL_VOLUME = '音量';
/** 文言: 一覧が空のときの知らせの名前 */
const EMPTY_NAME = '音の一覧が空です';
/** 文言: 一覧が空のときの知らせの理由 */
const EMPTY_REASON = 'js/soundFiles.js に音を足してください';

/**
 * 文を、見積もりの幅が上限を超えないように行に分ける。文字の途中（サロゲートペア）では切らない。
 * @param {string} text 分ける文
 * @param {number} maxWidth 1行に入る幅（論理座標）
 * @param {number} fontSize 文字の大きさ
 * @returns {string[]} 行の配列（空の文でも1行）
 */
function wrapText(text, maxWidth, fontSize) {
  const lines = [];
  let line = '';
  let width = 0;
  for (const char of text) {
    const ratio = char.codePointAt(0) < HALF_WIDTH_CODE_LIMIT ? HALF_WIDTH_RATIO : FULL_WIDTH_RATIO;
    const charWidth = fontSize * ratio;
    if (line !== '' && width + charWidth > maxWidth) {
      lines.push(line);
      line = '';
      width = 0;
    }
    line += char;
    width += charWidth;
  }
  lines.push(line);
  return lines;
}

/**
 * 「知らせ」を描く（look.value の差し替え）。1行目に名前、2行目から折り返した理由を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先（呼ぶ側が save と restore で囲む）
 * @param {{ x: number, y: number, width: number, height: number, label: string, value: string[] }} info 部品の矩形と、名前（label）と理由の行（value）
 * @returns {void}
 */
function drawNotice(ctx, { x, y, width, height, label, value }) {
  const textX = x + NOTICE_PADDING_X;
  const textWidth = width - NOTICE_PADDING_X * 2;
  const reasonTop = y + NOTICE_PADDING_Y + NOTICE_NAME_HEIGHT;
  ctx.fillStyle = NOTICE_FILL;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = NOTICE_TEXT_COLOR;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `${NOTICE_NAME_SIZE}px sans-serif`;
  ctx.fillText(label, textX, y + NOTICE_PADDING_Y + NOTICE_NAME_HEIGHT / 2, textWidth);
  ctx.font = `${NOTICE_REASON_SIZE}px sans-serif`;
  value.forEach((line, i) => {
    ctx.fillText(line, textX, reasonTop + NOTICE_LINE_HEIGHT * i + NOTICE_LINE_HEIGHT / 2, textWidth);
  });
}

/**
 * 「知らせ」を1つ足す。高さは理由の行数で決まる。
 * @param {{ addValue: (spec: object) => void }} area 足す先のスクロールする領域
 * @param {{ y: number, width: number }} place 上端と幅
 * @param {string} name 名前
 * @param {string} reason 理由
 * @returns {number} 足した部品の高さ
 */
function addNotice(area, { y, width }, name, reason) {
  const lines = wrapText(reason, width - NOTICE_PADDING_X * 2, NOTICE_REASON_SIZE);
  const height = NOTICE_PADDING_Y * 2 + NOTICE_NAME_HEIGHT + NOTICE_LINE_HEIGHT * lines.length;
  area.addValue({ x: ITEM_X, y, width, height, label: name, read: () => lines });
  return height;
}

/**
 * 音の一覧のスクロールする領域を足す。正しい音はボタン、誤りのある音は知らせにして、一覧の順に縦に並べる。
 * 渡された音はすべて出す。正しい音の kind は今は効果音の1種類だけなので、種類では絞らない。
 * 種類が増えたら、足す先に出す種類だけに絞る（誤りのある音は kind が null で種類が分からないので、落とさない）。
 * @param {{ addScroll: (spec: object) => { addButton: (spec: object) => void, addValue: (spec: object) => void } }} target 足す先（窓かタブ）
 * @param {{ x: number, y: number, width: number, height: number }} rect 領域の範囲
 * @param {SoundItem[]} items 音の一覧
 * @returns {void}
 */
function addSoundList(target, rect, items) {
  const area = target.addScroll(rect);
  const width = rect.width - ITEM_WIDTH_MARGIN;
  let y = ITEM_TOP;
  if (items.length === 0) {
    addNotice(area, { y, width }, EMPTY_NAME, EMPTY_REASON);
    return;
  }
  for (const { name, path, error } of items) {
    let height = SOUND_BUTTON_HEIGHT;
    if (error === null) {
      area.addButton({ x: ITEM_X, y, width, height, label: name, onPress: () => Sound.playSe(path) });
    } else {
      height = addNotice(area, { y, width }, name, error);
    }
    y += height + ITEM_GAP;
  }
}

/**
 * 0〜1 の音量を百分率の文字にする。
 * @param {number} value 音量
 * @returns {string} 例: '50%'
 */
function percentText(value) {
  return `${Math.round(value * 100)}%`;
}

/**
 * 試聴ページの窓を作って返す。閉じる先が無いので、閉じるボタンは描かず、押しても何もしない。
 * @param {SoundItem[]} items 音の一覧
 * @returns {{ onPointer: (pointer: object) => void, onWheel: (wheel: object) => void, draw: (ctx: CanvasRenderingContext2D) => void }} 窓の操作のオブジェクト
 */
export function createSoundTestWindow(items) {
  const win = Ui.createWindow({
    title: WINDOW_TITLE,
    x: WINDOW_ORIGIN,
    y: WINDOW_ORIGIN,
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    onClose: () => {},
    closeOnOutside: false,
    look: { closeButton: () => {}, value: drawNotice },
  });

  addSoundList(win, LIST_RECT, items);
  win.addButton({ ...STOP_RECT, label: LABEL_STOP, onPress: () => Sound.stopSe() });
  win.addSlider({
    ...VOLUME_RECT,
    label: LABEL_VOLUME,
    min: VOLUME_MIN,
    max: VOLUME_MAX,
    step: VOLUME_STEP,
    read: () => Sound.masterVolume,
    write: (volume) => {
      Sound.masterVolume = volume;
    },
    format: percentText,
  });

  return win;
}
