/**
 * 責務: 試聴ページの窓の中身（効果音と曲の一覧、誤りの知らせ、つなぎ目を聞く、止める、音量の並びと値のつなぎ方）。
 * 流れている曲の表示と、試聴ページの音量（Sound.masterVolume）の持ち主で、音量は保存しない。
 */
import { Sound, Ui } from 'oz';

/**
 * 一覧に出す音1つ。
 * @typedef {Object} SoundItem
 * @property {string} name 画面に出す名前
 * @property {string} path データファイルのパス（ロードした音の名前にも使う）
 * @property {string | null} error データの誤りか種類の違いの理由（鳴らせるときは null）
 */

/** 窓のタイトル */
const WINDOW_TITLE = '試聴ページ';
/** 窓の左端と上端 */
const WINDOW_ORIGIN = 0;
/** 窓の幅（画面いっぱい） */
const WINDOW_WIDTH = 720;
/** 窓の高さ（画面いっぱい。タイトルバーを含む） */
const WINDOW_HEIGHT = 1280;

/** 見出し「効果音」の範囲（窓の内側の左上が原点。以下の範囲も同じ） */
const SE_HEADING_RECT = { x: 24, y: 12, width: 672, height: 44 };
/** 効果音の一覧の領域の範囲 */
const SE_LIST_RECT = { x: 24, y: 60, width: 672, height: 376 };
/** 見出し「曲」の範囲 */
const SONG_HEADING_RECT = { x: 24, y: 448, width: 672, height: 44 };
/** 曲の一覧の領域の範囲 */
const SONG_LIST_RECT = { x: 24, y: 496, width: 672, height: 268 };
/** 「つなぎ目を聞く」のボタンの範囲 */
const SEAM_RECT = { x: 24, y: 780, width: 672, height: 104 };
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

/** 見出しの文字の大きさ */
const HEADING_SIZE = 32;
/** 見出しの文字の色 */
const HEADING_TEXT_COLOR = '#ffffff';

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

/** 曲を止めるときと、つなぎ目を聞くときのフェードの長さ（ミリ秒。波形の途中で切り替わる雑音を防ぐ） */
const BGM_FADE_MS = 50;
/** 「つなぎ目を聞く」で、ループの終わりの何ミリ秒手前から流すか */
const SEAM_LEAD_MS = 3000;

/** 文言: 効果音の見出し */
const LABEL_SE_HEADING = '効果音';
/** 文言: 曲の見出し */
const LABEL_SONG_HEADING = '曲';
/** 文言: 流れている曲の名前の前に付ける印 */
const PLAYING_MARK = '♪ ';
/** 文言: つなぎ目を聞くボタン */
const LABEL_SEAM = 'つなぎ目を聞く';
/** 文言: 止めるボタン */
const LABEL_STOP = '止める';
/** 文言: 音量のスライダー */
const LABEL_VOLUME = '音量';
/** 文言: 効果音の一覧が空のときの知らせ */
const SE_EMPTY_NOTICE = { name: '効果音の一覧が空です', reason: 'js/soundFiles.js の SE_FILES に効果音を足してください' };
/** 文言: 曲の一覧が空のときの知らせ */
const SONG_EMPTY_NOTICE = { name: '曲の一覧が空です', reason: 'js/soundFiles.js の SONG_FILES に曲を足してください' };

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
 * 見出しを描く。項目名だけを左に寄せて描く。
 * @param {CanvasRenderingContext2D} ctx 描画先（呼ぶ側が save と restore で囲む）
 * @param {{ x: number, y: number, width: number, height: number, label: string }} info 部品の矩形と項目名
 * @returns {void}
 */
function drawHeading(ctx, { x, y, width, height, label }) {
  ctx.fillStyle = HEADING_TEXT_COLOR;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `${HEADING_SIZE}px sans-serif`;
  ctx.fillText(label, x, y + height / 2, width);
}

/**
 * 数値・文字の表示（look.value の差し替え）を描く。値が null なら見出し、配列なら知らせ。
 * @param {CanvasRenderingContext2D} ctx 描画先（呼ぶ側が save と restore で囲む）
 * @param {{ x: number, y: number, width: number, height: number, label: string, value: string[] | null }} info 部品の矩形と、項目名と値
 * @returns {void}
 */
function drawValue(ctx, info) {
  if (info.value === null) {
    drawHeading(ctx, info);
    return;
  }
  drawNotice(ctx, info);
}

/**
 * 「知らせ」を描く。1行目に名前、2行目から折り返した理由を描く。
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
 * 音の一覧のスクロールする領域を足す。鳴らせる音はボタン、誤りのある音は知らせにして、一覧の順に縦に並べる。
 * 渡された一覧は種類が合っているか、`error` に理由が入っている。
 * @param {{ addScroll: (spec: object) => { addButton: (spec: object) => void, addValue: (spec: object) => void } }} target 足す先（窓かタブ）
 * @param {{ x: number, y: number, width: number, height: number }} rect 領域の範囲
 * @param {SoundItem[]} items 音の一覧
 * @param {Object} options オプション
 * @param {(item: SoundItem) => { label: string | (() => string), onPress: () => void }} options.button 鳴らせる音のボタンの文字と、押したときの処理を作る
 * @param {{ name: string, reason: string }} options.empty 一覧が空のときの知らせ
 * @returns {void}
 */
function addSoundList(target, rect, items, { button, empty }) {
  const area = target.addScroll(rect);
  const width = rect.width - ITEM_WIDTH_MARGIN;
  let y = ITEM_TOP;
  if (items.length === 0) {
    addNotice(area, { y, width }, empty.name, empty.reason);
    return;
  }
  for (const item of items) {
    let height = SOUND_BUTTON_HEIGHT;
    if (item.error === null) {
      area.addButton({ x: ITEM_X, y, width, height, ...button(item) });
    } else {
      height = addNotice(area, { y, width }, item.name, item.error);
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
 * @param {Object} lists 一覧
 * @param {SoundItem[]} lists.effects 効果音の一覧
 * @param {SoundItem[]} lists.songs 曲の一覧
 * @returns {{ onPointer: (pointer: object) => void, onWheel: (wheel: object) => void, draw: (ctx: CanvasRenderingContext2D) => void }} 窓の操作のオブジェクト
 */
export function createSoundTestWindow({ effects, songs }) {
  /** @type {string | null} 流れている曲のパス（流していないときは null） */
  let playing = null;

  const win = Ui.createWindow({
    title: WINDOW_TITLE,
    x: WINDOW_ORIGIN,
    y: WINDOW_ORIGIN,
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    onClose: () => {},
    closeOnOutside: false,
    look: { closeButton: () => {}, value: drawValue },
  });

  win.addValue({ ...SE_HEADING_RECT, label: LABEL_SE_HEADING, read: () => null });
  addSoundList(win, SE_LIST_RECT, effects, {
    button: ({ name, path }) => ({ label: name, onPress: () => Sound.playSe(path) }),
    empty: SE_EMPTY_NOTICE,
  });
  win.addValue({ ...SONG_HEADING_RECT, label: LABEL_SONG_HEADING, read: () => null });
  addSoundList(win, SONG_LIST_RECT, songs, {
    button: ({ name, path }) => ({
      label: () => (playing === path ? `${PLAYING_MARK}${name}` : name),
      onPress: () => {
        Sound.playBgm(path);
        playing = path;
      },
    }),
    empty: SONG_EMPTY_NOTICE,
  });
  win.addButton({
    ...SEAM_RECT,
    label: LABEL_SEAM,
    enabled: () => playing !== null,
    onPress: () => {
      // 流れている曲と同じ名前の playBgm は何もしないので、止めてから流し直す
      Sound.stopBgm({ fadeMs: BGM_FADE_MS });
      Sound.playBgm(playing, { fadeMs: BGM_FADE_MS, beforeLoopEndMs: SEAM_LEAD_MS });
    },
  });
  win.addButton({
    ...STOP_RECT,
    label: LABEL_STOP,
    onPress: () => {
      Sound.stopSe();
      Sound.stopBgm({ fadeMs: BGM_FADE_MS });
      playing = null;
    },
  });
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
