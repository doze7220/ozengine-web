/**
 * 責務: 土台の開発用パネルの見本のタブ「カテゴリ」の中身（カテゴリの切り替えのボタンと名前の表示、カテゴリごとに重ねたスクロールする領域、
 * 押している最中に隠れることを確かめるスライダー）。値は見本の中の変数で持ち、保存しない。
 */
/* ozengine sample */

/** カテゴリの名前（順がカテゴリの番号） */
const CATEGORY_NAMES = ['動き', '見た目', '敵', 'その他'];
/** 最後のカテゴリの番号の次（回る剰余に使う） */
const CATEGORY_COUNT = CATEGORY_NAMES.length;
/** 見本 (a) が隠れるカテゴリの番号（「敵」） */
const HIDE_INDEX = 2;

/** 一番上の行の高さ（部品の高さ 88） */
const TOP_ROW_HEIGHT = 88;
/** 一番上の行と領域のあいだ・左右の半分のあいだ・矢印のボタンとカテゴリ名の表示のあいだの間隔 */
const GAP = 12;
/** 矢印のボタンの幅 */
const ARROW_WIDTH = 88;
/** 領域の中の部品の左端（領域の中身の左上が原点） */
const INNER_X = 12;
/** 領域の中の1つめの部品の上端 */
const INNER_FIRST_Y = 12;
/** 領域の中の部品の右側に空ける幅（部品の左の 12、右の間 12、右端の幅 12 の帯を合わせた） */
const INNER_MARGIN = 36;
/** 高さ 88 の部品の次の行までの間隔（高さ 88 と間 12） */
const STEP_NORMAL = 100;
/** スライダー（高さ 132）の次の行までの間隔（高さ 132 と間 12） */
const STEP_SLIDER = 144;
/** カテゴリ名を選ぶスライダーの刻みの数（0 〜 カテゴリの数 - 1） */
const SLIDER_MAX = CATEGORY_NAMES.length - 1;

/** 文言 */
const LABEL_PREV = '←';
const LABEL_NEXT = '→';
const LABEL_SLIDER_A = 'カテゴリ（敵で隠れる）';
const LABEL_SLIDER_B = 'カテゴリ（動かすと切り替わる）';
const LABEL_SPEED = '速さ';
const LABEL_WEIGHT = '重さ';
const LABEL_THROUGH = 'すり抜け';
const LABEL_SPEED_WEIGHT = '速さ × 重さ';
const LABEL_RESET_MOVE = '動きを戻す';
const LABEL_SHADOW = '影を出す';
const LABEL_BRIGHTNESS = '明るさ';
const LABEL_BLINK = '点滅';
const LABEL_RESET_LOOK = '見た目を戻す';
const LABEL_ENEMIES = '敵の数';
const LABEL_ADD_ENEMY = '敵を増やす';
const LABEL_REMOVE_ENEMY = '敵を減らす';
const LABEL_STRENGTH = '敵の強さ';
const LABEL_FREEZE = '敵を止める';
const LABEL_SOUND = '音を確かめる';
const LABEL_HITBOX = '当たりを表示';
const LABEL_COUNT = '押した回数';
const LABEL_COUNT_UP = '数える';
const LABEL_SCALE = '目盛り';

/** 大きさの選択肢 */
const SIZE_CHOICES = [
  { label: '小', value: 0 },
  { label: '中', value: 1 },
  { label: '大', value: 2 },
];
/** 敵の出かたの選択肢 */
const APPEAR_CHOICES = [
  { label: '少ない', value: 0 },
  { label: 'ふつう', value: 1 },
  { label: '多い', value: 2 },
];
/** 難しさの選択肢 */
const DIFFICULTY_CHOICES = [
  { label: 'やさしい', value: 0 },
  { label: 'ふつう', value: 1 },
  { label: 'むずかしい', value: 2 },
];

/**
 * 見本の値（保存しない。タブを作るたびに最初の値から始まる）
 * @typedef {Object} CategoryState
 * @property {number} index 今のカテゴリの番号
 * @property {number} speed 速さ
 * @property {number} weight 重さ
 * @property {boolean} through すり抜け
 * @property {boolean} shadow 影を出す
 * @property {number} size 大きさの選択肢の値
 * @property {number} brightness 明るさ
 * @property {boolean} blink 点滅
 * @property {number} enemies 敵の数
 * @property {number} strength 敵の強さ
 * @property {boolean} freeze 敵を止める
 * @property {number} appear 出かたの選択肢の値
 * @property {number} difficulty 難しさの選択肢の値
 * @property {boolean} sound 音を確かめる
 * @property {boolean} hitbox 当たりを表示
 * @property {number} count 押した回数
 * @property {number} scale 目盛り
 */

/**
 * 領域の中の部品を1つ足す関数の置き場所
 * @typedef {Object} RowAt
 * @property {number} x 部品の左端（領域の中身の左上が原点）
 * @property {number} y 部品の上端
 * @property {number} width 部品の幅
 */

/**
 * 領域の中の1行（部品1つ）の定義
 * @typedef {Object} Row
 * @property {number} step 次の行までの間隔
 * @property {(area: object, at: RowAt, state: CategoryState) => void} add 部品を領域に足す関数
 */

/**
 * 最初の値を作る。
 * @returns {CategoryState} 最初の値
 */
function initialState() {
  return {
    index: 0,
    speed: 5,
    weight: 2,
    through: false,
    shadow: true,
    size: 1,
    brightness: 1,
    blink: false,
    enemies: 3,
    strength: 3,
    freeze: false,
    appear: 1,
    difficulty: 1,
    sound: false,
    hitbox: false,
    count: 0,
    scale: 50,
  };
}

/**
 * 0〜1 の値を百分率の文字にする。
 * @param {number} value 値
 * @returns {string} 例: '50%'
 */
function percentText(value) {
  return `${Math.round(value * 100)}%`;
}

/**
 * カテゴリの番号から名前の文字にする。
 * @param {number} index カテゴリの番号
 * @returns {string} カテゴリの名前
 */
function categoryName(index) {
  return CATEGORY_NAMES[index];
}

/**
 * カテゴリを選ぶスライダーの設定（見本 (a)・(b) の共通部分。位置と visible は呼ぶ側が足す）。
 * @param {CategoryState} state 見本の値
 * @param {string} label 項目名
 * @returns {object} addSlider の設定のうち、位置と visible 以外
 */
function categorySliderSpec(state, label) {
  return {
    label,
    min: 0,
    max: SLIDER_MAX,
    step: 1,
    read: () => state.index,
    write: (v) => {
      state.index = v;
    },
    format: categoryName,
  };
}

/**
 * 値を書き換える数値のスライダーの行を作る。
 * @param {string} label 項目名
 * @param {number} min 最小
 * @param {number} max 最大
 * @param {number} step 刻み
 * @param {string} key 見本の値の名前
 * @param {(value: number) => string} [format] 値の文字の整え方
 * @returns {Row} 行の定義
 */
function sliderRow(label, min, max, step, key, format) {
  return {
    step: STEP_SLIDER,
    add: (area, at, state) => area.addSlider({
      ...at,
      label,
      min,
      max,
      step,
      read: () => state[key],
      write: (v) => {
        state[key] = v;
      },
      ...(format ? { format } : {}),
    }),
  };
}

/**
 * チェックボックスの行を作る。
 * @param {string} label 項目名
 * @param {string} key 見本の値の名前
 * @returns {Row} 行の定義
 */
function checkboxRow(label, key) {
  return {
    step: STEP_NORMAL,
    add: (area, at, state) => area.addCheckbox({
      ...at,
      label,
      read: () => state[key],
      write: (on) => {
        state[key] = on;
      },
    }),
  };
}

/**
 * 選択肢の列の行を作る。
 * @param {{ label: string, value: number }[]} choices 選択肢
 * @param {string} key 見本の値の名前
 * @returns {Row} 行の定義
 */
function choicesRow(choices, key) {
  return {
    step: STEP_NORMAL,
    add: (area, at, state) => area.addChoices({
      ...at,
      choices,
      read: () => state[key],
      write: (v) => {
        state[key] = v;
      },
    }),
  };
}

/**
 * 値の表示の行を作る。
 * @param {string} label 項目名
 * @param {(state: CategoryState) => *} read 値を読む関数を作る（見本の値を受け取る）
 * @returns {Row} 行の定義
 */
function valueRow(label, read) {
  return {
    step: STEP_NORMAL,
    add: (area, at, state) => area.addValue({ ...at, label, read: () => read(state) }),
  };
}

/**
 * ボタンの行を作る。
 * @param {string} label 項目名
 * @param {(state: CategoryState) => void} onPress 押されたときの処理（見本の値を受け取る）
 * @param {(state: CategoryState) => boolean} [enabled] 押せるか（省略すると常に押せる）
 * @returns {Row} 行の定義
 */
function buttonRow(label, onPress, enabled) {
  return {
    step: STEP_NORMAL,
    add: (area, at, state) => area.addButton({
      ...at,
      label,
      onPress: () => onPress(state),
      ...(enabled ? { enabled: () => enabled(state) } : {}),
    }),
  };
}

/** カテゴリごとの部品の並び（カテゴリの番号の順。見本 (b) の下に上から並べる） */
const CATEGORY_ROWS = [
  [
    sliderRow(LABEL_SPEED, 0, 10, 1, 'speed'),
    sliderRow(LABEL_WEIGHT, 0, 5, 0.5, 'weight'),
    checkboxRow(LABEL_THROUGH, 'through'),
    valueRow(LABEL_SPEED_WEIGHT, (s) => s.speed * s.weight),
    buttonRow(LABEL_RESET_MOVE, (s) => {
      s.speed = 5;
      s.weight = 2;
      s.through = false;
    }),
  ],
  [
    checkboxRow(LABEL_SHADOW, 'shadow'),
    choicesRow(SIZE_CHOICES, 'size'),
    sliderRow(LABEL_BRIGHTNESS, 0, 1, 0.1, 'brightness', percentText),
    valueRow(LABEL_BRIGHTNESS, (s) => percentText(s.brightness)),
    checkboxRow(LABEL_BLINK, 'blink'),
    buttonRow(LABEL_RESET_LOOK, (s) => {
      s.shadow = true;
      s.size = 1;
      s.brightness = 1;
      s.blink = false;
    }),
  ],
  [
    valueRow(LABEL_ENEMIES, (s) => s.enemies),
    buttonRow(LABEL_ADD_ENEMY, (s) => {
      s.enemies += 1;
    }),
    buttonRow(LABEL_REMOVE_ENEMY, (s) => {
      s.enemies -= 1;
    }, (s) => s.enemies > 0),
    sliderRow(LABEL_STRENGTH, 1, 9, 1, 'strength'),
    checkboxRow(LABEL_FREEZE, 'freeze'),
    choicesRow(APPEAR_CHOICES, 'appear'),
  ],
  [
    choicesRow(DIFFICULTY_CHOICES, 'difficulty'),
    checkboxRow(LABEL_SOUND, 'sound'),
    checkboxRow(LABEL_HITBOX, 'hitbox'),
    valueRow(LABEL_COUNT, (s) => s.count),
    buttonRow(LABEL_COUNT_UP, (s) => {
      s.count += 1;
    }),
    sliderRow(LABEL_SCALE, 0, 100, 10, 'scale'),
  ],
];

/**
 * 一番上の行（「←」ボタン、カテゴリ名の表示、「→」ボタン、見本 (a) のスライダー）をタブに足す。
 * @param {object} tab 「カテゴリ」のタブのオブジェクト
 * @param {{ x: number, y: number, width: number, height: number }} rect 部品を置ける範囲
 * @param {CategoryState} state 見本の値
 * @returns {void}
 */
function addTopRow(tab, rect, state) {
  const half = (rect.width - GAP) / 2;
  tab.addButton({
    x: rect.x,
    y: rect.y,
    width: ARROW_WIDTH,
    label: LABEL_PREV,
    // 先頭なら末尾へ回る。状態を変えるのは onPress の中だけ
    onPress: () => {
      state.index = (state.index + CATEGORY_COUNT - 1) % CATEGORY_COUNT;
    },
  });
  tab.addValue({
    x: rect.x + ARROW_WIDTH + GAP,
    y: rect.y,
    width: half - 2 * (ARROW_WIDTH + GAP),
    label: '',
    read: () => categoryName(state.index),
  });
  tab.addButton({
    x: rect.x + half - ARROW_WIDTH,
    y: rect.y,
    width: ARROW_WIDTH,
    label: LABEL_NEXT,
    onPress: () => {
      state.index = (state.index + 1) % CATEGORY_COUNT;
    },
  });
  // 見本 (a): 「敵」のとき自分が隠れる。ドラッグの途中で隠れると、そこで止まる
  tab.addSlider({
    x: rect.x + half + GAP,
    y: rect.y,
    width: half - GAP,
    height: TOP_ROW_HEIGHT,
    ...categorySliderSpec(state, LABEL_SLIDER_A),
    visible: () => state.index !== HIDE_INDEX,
  });
}

/**
 * カテゴリ i の領域を、同じ位置に重ねて足す。先頭に見本 (b) を置き、続けてそのカテゴリの部品を並べる。
 * @param {object} tab 「カテゴリ」のタブのオブジェクト
 * @param {{ x: number, y: number, width: number, height: number }} rect 部品を置ける範囲
 * @param {CategoryState} state 見本の値
 * @param {number} i カテゴリの番号
 * @returns {void}
 */
function addCategoryArea(tab, rect, state, i) {
  const top = TOP_ROW_HEIGHT + GAP;
  const area = tab.addScroll({
    x: rect.x,
    y: rect.y + top,
    width: rect.width,
    height: rect.height - top,
    // visible は呼ぶだけで、状態を変えない
    visible: () => state.index === i,
  });
  const width = rect.width - INNER_MARGIN;
  // 見本 (b): 動かして値が変わると、自分の入っている領域が隠れ、そこで止まる
  area.addSlider({
    x: INNER_X,
    y: INNER_FIRST_Y,
    width,
    ...categorySliderSpec(state, LABEL_SLIDER_B),
  });
  let y = INNER_FIRST_Y + STEP_SLIDER;
  CATEGORY_ROWS[i].forEach((row) => {
    row.add(area, { x: INNER_X, y, width }, state);
    y += row.step;
  });
}

/**
 * タブ「カテゴリ」の中身を足す（devPanel.js の tabs の build の形）。呼ぶたびに値を最初に戻す（保存しない）。
 * @param {object} tab 「カテゴリ」のタブのオブジェクト
 * @param {{ x: number, y: number, width: number, height: number }} rect 部品を置ける範囲（窓の内側の左上が原点）
 * @returns {void}
 */
export function buildCategoryTab(tab, rect) {
  const state = initialState();
  addTopRow(tab, rect, state);
  CATEGORY_NAMES.forEach((name, i) => addCategoryArea(tab, rect, state, i));
}
