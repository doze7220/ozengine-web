/**
 * 責務: 開発用パネルの雛形の、標準の見た目の窓の中身（窓の設定、呼ぶ側が渡した窓の大きさから求める配置、「基本」の部品の並びと位置、値のつなぎ方、
 * 呼ぶ側の部品とタブの受け入れ）と開き方、FPS の位置の選択肢と、FPS・速度の文字（土台も読む）。Storage は直接扱わず、保存はしない。
 */
import { Engine, Ui } from 'oz';
import { openWindow } from './WindowScene.js';

/*
 * 開き方:
 *   開発用のキーやメニューの項目から openDevPanel({ layer: '（窓を描くレイヤー名）' }) を呼ぶ。
 *   開発モード（Engine.debug）でなければ何も起きない。入口（キーや項目）を開発モードのときだけ出すのは呼ぶ側で行う。
 *
 * 窓の大きさ:
 *   width・height で窓の大きさ（タイトルバーを含む全体）を渡せる。どちらも省略でき、省略した方は 600 になる。
 *   窓は画面の中央に開く。例: openDevPanel({ layer: 'ui', width: 680, height: 1000 })
 *   呼ぶ側の addParts の start と build の rect は、窓の大きさに合わせて求まる。それを基に部品を置けば窓の大きさに付いてくる。
 *   次の場合は、窓を開く前にエラー（先頭 [devPanel.js] openDevPanel:）になる（求め方とエラーの順は panelLayout を参照）。
 *     - width・height が正の有限数でない（null を含む。省略は undefined）
 *     - height が小さすぎる（下限は panelLayout のエラーの文に出る。312）
 *     - width が小さすぎる（下限は同じくエラーの文に出る。88）
 *   目安: 幅 600 以上なら、今の文字の大きさで速度の選択肢（5つ）が収まる。狭いと窮屈になる。
 *   高さは低くしても「基本」がスクロールするので、部品は全部見られる。
 *   窓が画面より大きくてもエラーにしない（画面に収まる大きさを渡すのは呼ぶ側の責任）。
 *
 * 足し方:
 *   このファイルを書き換えずに、addParts と tabs で足す。どちらも省略できる。
 *   次の例の clearEnemies・enemies は例の名前である。
 *
 *   openDevPanel({
 *     layer: 'ui',
 *     addParts: (area, { x, y, width }) => {
 *       area.addButton({ x, y, width, label: '敵を消す', onPress: clearEnemies });
 *       area.addValue({ x, y: y + 100, width, label: '敵の数', read: () => enemies.length });
 *     },
 *     tabs: [
 *       {
 *         label: '音',
 *         build: (tab, rect) => {
 *           tab.addValue({ x: rect.x, y: rect.y, width: rect.width, label: 'BGM の音量', read: () => Sound.bgmVolume });
 *         },
 *       },
 *     ],
 *   });
 *
 *   部品の高さは既定で 88 なので、次の行は 100 ほど下に置く。rect に収まらない数なら tab.addScroll({ ...rect }) の中に置く
 *   （領域の中の位置は、領域の中身の左上が原点）。addParts・build は窓を作るときに呼ばれるので、部品を足すだけにし、
 *   シーンの操作をしない。
 *
 * 注意（速度の上書き）:
 *   ヒットストップなどで Engine.timeScale を自分で変えるゲームでは、パネルで選んだ速度がゲームの書き込みで上書きされる。
 *   この雛形はこれを解決しない。
 *
 * 注意（速度の効き方）:
 *   窓を開いている間は後ろの画面の更新が止まるので、速度の変更が動きに表れるのは窓を閉じた後である。
 *   停止を選んで閉じても入力は届くので、パネルを開き直して戻せる。選んだ状態は保存しない。
 *
 * 注意（パッド）:
 *   後ろの画面のパッドの配置が違うときの扱いは、WindowScene.js の説明（init の JSDoc）に従う。
 */

/**
 * @typedef {Object} PartsStart 「基本」の部品のすぐ下の、呼ぶ側の部品の始まり（領域の中身の左上が原点）
 * @property {number} x 部品の左端
 * @property {number} y 次の行の上端
 * @property {number} width 部品の幅
 */

/**
 * @typedef {Object} PartsRect 部品を置ける範囲（窓の内側の左上が原点）
 * @property {number} x 左端
 * @property {number} y 上端
 * @property {number} width 幅
 * @property {number} height 高さ
 */

/**
 * @typedef {Object} DevPanelTab 呼ぶ側が足すタブ
 * @property {string | (() => string)} label タブの名前（文字列か、文字列を返す関数。addTabs の labels の要素と同じ形）
 * @property {(tab: object, rect: PartsRect) => void} build タブの中身を作る関数。tab はそのタブのオブジェクト、rect は部品を置ける範囲
 */

/**
 * @typedef {Object} DevPanelOptions openDevPanel に渡すオプション
 * @property {string} layer 窓を描くレイヤー名（呼ぶ側から受け取る。LAYER は参照しない）
 * @property {(area: object, start: PartsStart) => void} [addParts] 「基本」に続けて部品を足す関数。area は「基本」のスクロールする領域のオブジェクト
 * @property {DevPanelTab[]} [tabs] 「基本」の右に足すタブ（配列の順に並ぶ）
 * @property {number} [width] 窓の全体の幅（タイトルバーを含む。Ui.createWindow の width と同じ意味）。既定 600。正の有限数でなければエラー、
 *   小さすぎてもエラー、画面より大きくてもエラーにしない（先頭の「窓の大きさ」を参照）
 * @property {number} [height] 窓の全体の高さ（タイトルバーを含む。Ui.createWindow の height と同じ意味）。既定 600。エラーと目安は width と同じ
 */

/** 窓のタイトル */
const PANEL_TITLE = '開発用パネル';
/** 窓の幅の既定（width を省略したとき） */
const DEFAULT_PANEL_WIDTH = 600;
/** 窓の高さの既定（height を省略したとき。タイトルバーを含む） */
const DEFAULT_PANEL_HEIGHT = 600;
/** タイトルバーの高さ（Ui.createWindow の既定と同じ値。配置の計算と窓の値を1か所にそろえるため明示して渡す） */
const TITLE_BAR_HEIGHT = 88;
/** 窓の内側の左右の余白（タブの列と矩形の左端 x） */
const SIDE_MARGIN = 24;
/** タブの列の下の矩形の上端（窓の内側の左上が原点） */
const BODY_Y = 112;
/** タブの列の下の矩形の下の余白 */
const BOTTOM_MARGIN = 12;

/** タブの列の上端（x は SIDE_MARGIN、幅は求めた tabs.width） */
const TAB_Y = 12;

/** 領域の中の部品の左端（領域の中身の左上が原点） */
const PART_X = 12;
/** 部品の右に空ける幅（内訳は手前 12 と位置の表示の帯 12） */
const PART_RIGHT_SPACE = 24;
/** 部品の高さ（部品に渡さない Ui の既定の値。panelLayout の高さの判定だけに使う） */
const PART_HEIGHT = 88;
/** 領域の中の1行目の上端 */
const FIRST_Y = 12;
/** 部品の行の間隔（部品の高さ 88 と間 12） */
const ROW_STEP = 100;
/** 「基本」の部品の行数 */
const BASIC_ROWS = 6;

/** 文言 */
const LABEL_BASIC = '基本';
const LABEL_SHOW_FPS = 'FPS を表示する';
const LABEL_POSITION = '表示の位置';
const LABEL_FPS = 'FPS';
const LABEL_SPEED = '速度';
const LABEL_STOP = '停止';

/** FPS がまだ計れていないときの表示 */
const FPS_NONE_TEXT = '--';

/** FPS の表示位置の選択肢（順は左上・右上・右下・左下） */
export const FPS_POSITION_CHOICES = Object.freeze([
  Object.freeze({ label: '左上', value: 'top-left' }),
  Object.freeze({ label: '右上', value: 'top-right' }),
  Object.freeze({ label: '右下', value: 'bottom-right' }),
  Object.freeze({ label: '左下', value: 'bottom-left' }),
]);

/**
 * timeScale の値を表示の文字にする。
 * @param {number} value timeScale の値
 * @returns {string} 例: '×0.25'
 */
export function timeScaleText(value) {
  return `×${value}`;
}

/** 速度の選択肢（停止と、等速を含む4つの倍率） */
const SPEED_CHOICES = [
  { label: LABEL_STOP, value: 0 },
  ...[0.25, 0.5, 1, 2].map((value) => ({ label: timeScaleText(value), value })),
];

/**
 * 今の FPS の表示位置を文字にする。
 * @returns {string} 位置の選択肢の label（例: '左上'）
 */
export function fpsPositionText() {
  return FPS_POSITION_CHOICES.find((choice) => choice.value === Engine.fpsPosition).label;
}

/**
 * FPS の値を表示の文字にする。
 * @param {number | null} value Engine.fps の値
 * @returns {string} null なら '--'、それ以外は数値の文字
 */
export function fpsText(value) {
  return value === null ? FPS_NONE_TEXT : String(value);
}

/**
 * 「基本」の領域に、FPS と速度の部品（6行）を足す。
 * @param {{ addCheckbox: Function, addValue: Function, addChoices: Function }} area 「基本」のスクロールする領域のオブジェクト
 * @param {number} partWidth 部品の幅（panelLayout が求めた partWidth）
 * @returns {PartsStart} 呼ぶ側の部品の始まり（6行の下。幅は partWidth）
 */
function addBasicParts(area, partWidth) {
  /**
   * 部品の行番号から、その部品の置き場所（x・y・幅）を決める。
   * @param {number} row 行番号（0 が最初の行）
   * @returns {PartsStart} その行の部品の置き場所
   */
  const at = (row) => ({ x: PART_X, y: FIRST_Y + ROW_STEP * row, width: partWidth });

  area.addCheckbox({
    ...at(0),
    label: LABEL_SHOW_FPS,
    read: () => Engine.fpsVisible,
    write: (on) => {
      Engine.fpsVisible = on;
    },
  });
  area.addValue({
    ...at(1),
    label: LABEL_POSITION,
    read: fpsPositionText,
  });
  area.addChoices({
    ...at(2),
    choices: FPS_POSITION_CHOICES,
    read: () => Engine.fpsPosition,
    write: (value) => {
      Engine.fpsPosition = value;
    },
  });
  area.addValue({
    ...at(3),
    label: LABEL_FPS,
    read: () => Engine.fps,
    format: fpsText,
  });
  area.addValue({
    ...at(4),
    label: LABEL_SPEED,
    read: () => Engine.timeScale,
    format: timeScaleText,
  });
  area.addChoices({
    ...at(5),
    choices: SPEED_CHOICES,
    read: () => Engine.timeScale,
    write: (value) => {
      Engine.timeScale = value;
    },
  });

  return at(BASIC_ROWS);
}

/**
 * 開発用パネルの窓の配置（窓の内側の左上が原点）
 * @typedef {Object} PanelLayout
 * @property {number} width 窓の幅
 * @property {number} height 窓の高さ（タイトルバーを含む）
 * @property {{ x: number, y: number, width: number }} tabs タブの列
 * @property {PartsRect} body タブの列の下の矩形（「基本」の領域と、足すタブの部品の範囲。凍結）
 * @property {number} partWidth 「基本」の部品の幅
 */

/**
 * 値が正の有限数かを返す。
 * @param {unknown} value 調べる値
 * @returns {boolean} number 型で、有限で、0 より大きければ true
 */
function isPositiveFinite(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

/**
 * 窓の大きさから、窓の配置を求める。窓の大きさから求める式と数は、ここだけで求める（ほかで数え直さない）。
 * 次の順に調べ、最初に当たったものを Error で投げる（先頭 [devPanel.js] openDevPanel:）。
 * 1. width が undefined 以外で正の有限数でない。2. height が同じ。
 * 3. 矩形の高さ（height − TITLE_BAR_HEIGHT − BODY_Y − BOTTOM_MARGIN）が FIRST_Y + PART_HEIGHT に満たない（高さの下限を文に出す）。
 * 4. 部品の幅が正にならない、または width が TITLE_BAR_HEIGHT 以下（Ui.createWindow の条件も満たすため。幅の下限を文に出す）。
 * 窓が画面より大きくてもエラーにしない（渡す側の責任）。
 * @param {number} [width] 窓の幅（undefined なら既定）
 * @param {number} [height] 窓の高さ（undefined なら既定）
 * @returns {Readonly<PanelLayout>} 窓の配置（凍結）
 */
function panelLayout(width = DEFAULT_PANEL_WIDTH, height = DEFAULT_PANEL_HEIGHT) {
  const head = '[devPanel.js] openDevPanel:';
  if (!isPositiveFinite(width)) throw new Error(`${head} width は正の有限数で指定してください`);
  if (!isPositiveFinite(height)) throw new Error(`${head} height は正の有限数で指定してください`);

  const bodyHeight = height - TITLE_BAR_HEIGHT - BODY_Y - BOTTOM_MARGIN;
  if (bodyHeight < FIRST_Y + PART_HEIGHT) {
    const minHeight = TITLE_BAR_HEIGHT + BODY_Y + BOTTOM_MARGIN + FIRST_Y + PART_HEIGHT;
    throw new Error(`${head} height は ${minHeight} 以上にしてください`);
  }

  const bodyWidth = width - 2 * SIDE_MARGIN;
  const partWidth = bodyWidth - PART_X - PART_RIGHT_SPACE;
  if (partWidth <= 0 || width <= TITLE_BAR_HEIGHT) {
    const minWidth = Math.max(2 * SIDE_MARGIN + PART_X + PART_RIGHT_SPACE, TITLE_BAR_HEIGHT);
    throw new Error(`${head} width は ${minWidth} より大きくしてください`);
  }

  return Object.freeze({
    width,
    height,
    tabs: Object.freeze({ x: SIDE_MARGIN, y: TAB_Y, width: bodyWidth }),
    body: Object.freeze({ x: SIDE_MARGIN, y: BODY_Y, width: bodyWidth, height: bodyHeight }),
    partWidth,
  });
}

/**
 * 開発用パネルの窓を作って返す。
 * @param {{ layout: Readonly<PanelLayout>, addParts?: (area: object, start: PartsStart) => void, tabs?: DevPanelTab[] }} options
 *   layout は panelLayout が求めた配置。addParts・tabs は呼ぶ側の部品とタブ
 * @returns {{ onPointer: (pointer: object) => void, draw: (ctx: CanvasRenderingContext2D) => void }} 窓の操作のオブジェクト
 */
function createDevPanelWindow({ layout, addParts, tabs = [] }) {
  const win = Ui.createWindow({
    title: PANEL_TITLE,
    width: layout.width,
    height: layout.height,
    titleBarHeight: TITLE_BAR_HEIGHT,
    onClose: () => Engine.popScene(),
  });
  const [basicTab, ...addedTabs] = win.addTabs({
    x: layout.tabs.x,
    y: layout.tabs.y,
    width: layout.tabs.width,
    labels: [LABEL_BASIC, ...tabs.map((tab) => tab.label)],
  });
  const area = basicTab.addScroll({ ...layout.body });
  const start = addBasicParts(area, layout.partWidth);
  if (addParts) addParts(area, start);
  tabs.forEach((tab, i) => tab.build(addedTabs[i], { ...layout.body }));
  return win;
}

/**
 * 開発用パネルを開く（今の画面の上に積む。窓を閉じると元の画面に戻る）。開発モードでなければ何もしない。
 * 窓の大きさが不正ならエラーを投げ、窓のシーンは積まれない（panelLayout を参照）。
 * @param {DevPanelOptions} options 窓を描くレイヤー名と、足す部品・タブ、窓の大きさ（省略できる）
 * @returns {void}
 */
export function openDevPanel({ layer, addParts, tabs, width, height }) {
  if (!Engine.debug) return;
  const layout = panelLayout(width, height);
  openWindow({ layer, createWindow: () => createDevPanelWindow({ layout, addParts, tabs }) });
}
