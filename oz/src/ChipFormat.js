/**
 * @fileoverview 責務: ピコピコ音のデータの検証と、省略値を補った形への変換だけ。
 * 波形の計算・読み込み・再生・保持はしない。
 */
/*
 * 【書き足す手順】データの項目や波形の種類を足すときは、次の3か所を直す。
 *  - このファイルの表（WAVES などの定数と、知らない項目を調べる CHIP_KEYS・PART_KEYS）と検証。
 *  - oz/src/ChipSynth.js の波形の計算。
 *  - oz/ENGINE_API.md の 28章（データファイルの形式の正本）。
 *
 * 【エラーの文】`場所: 理由` の形で投げる。場所は `format`・`parts[0].duty`・`parts[1].pitch[2]` など
 * （データ全体の誤りは `データ`）。先頭に `[oz]` は付けない（付けるのは読み込みの警告の側）。
 */

/** `format` に書く値。 */
const FORMAT = 'oz-chip';

/** `formatVersion` に書く値。 */
const FORMAT_VERSION = 1;

/** `kind` に書く値（効果音）。 */
const KIND = 'se';

/** 波形の種類。 */
const WAVES = Object.freeze(['square', 'noise']);

/** 矩形波の `duty` に書ける値。 */
const DUTIES = Object.freeze([0.5, 0.25, 0.125]);

/** 矩形波の `duty` を省略したときの値。 */
const DEFAULT_DUTY = 0.5;

/** データの先頭に書ける項目。 */
const CHIP_KEYS = Object.freeze(['format', 'formatVersion', 'kind', 'memo', 'parts']);

/** パートに書ける項目。 */
const PART_KEYS = Object.freeze(['wave', 'duty', 'start', 'length', 'pitch', 'volume', 'memo']);

/** パートの長さの下限（ミリ秒）。 */
const MIN_LENGTH_MS = 1;

/** パートの終わり（`start + length`）の上限（ミリ秒）。秒とミリ秒の取り違えなどで大きなメモリを使わないための限度。 */
const MAX_END_MS = 10000;

/** 高さ（`pitch`）の範囲（Hz）。 */
const PITCH_RANGE = Object.freeze({ min: 20, max: 20000 });

/** 大きさ（`volume`）の範囲。 */
const VOLUME_RANGE = Object.freeze({ min: 0, max: 1 });

/** 点の並びで、同じ時刻に置ける点の数の上限（値を一気に変えるための2点）。 */
const MAX_SAME_TIME = 2;

/**
 * 点。`[時刻（パートの始まりからのミリ秒）, 値]`。
 * @typedef {[number, number]} ChipPoint
 */

/**
 * 検証して省略値を補ったパート。
 * @typedef {Object} ChipPart
 * @property {'square' | 'noise'} wave 波形
 * @property {number | null} duty 矩形波の `+1` の割合。ノイズは null
 * @property {number} start 鳴り始め（ミリ秒）
 * @property {number} length 長さ（ミリ秒）
 * @property {ChipPoint[]} pitch 高さ（Hz）の点の並び。最初の時刻は 0
 * @property {ChipPoint[]} volume 大きさ（0〜1）の点の並び。最初の時刻は 0
 */

/**
 * 検証して省略値を補ったデータ。
 * @typedef {Object} ChipData
 * @property {'se'} kind 種類
 * @property {ChipPart[]} parts パート（1つ以上）
 */

/**
 * エラーの文に添える、渡された値の書き方を作る。
 * @param {*} value 渡された値
 * @returns {string} 値の表し方
 */
function describe(value) {
  if (value === undefined) return 'なし';
  if (value === null) return 'null';
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) return '配列';
  if (typeof value === 'object') return 'オブジェクト';
  return String(value);
}

/**
 * 誤りの Error を投げる。
 * @param {string} where 誤りの場所
 * @param {string} reason 理由
 * @returns {never}
 * @throws {Error} 必ず投げる
 */
function fail(where, reason) {
  throw new Error(`${where}: ${reason}`);
}

/**
 * 値が配列でも null でもないオブジェクトか確かめる。
 * @param {*} value 調べる値
 * @param {string} where 誤りの場所
 * @returns {void}
 * @throws {Error} オブジェクトでない場合
 */
function requireObject(value, where) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    fail(where, `オブジェクトで指定してください（渡された値: ${describe(value)}）`);
  }
}

/**
 * 知らない項目がないか確かめる。
 * @param {Object} object 調べるオブジェクト
 * @param {ReadonlyArray<string>} keys 書ける項目
 * @param {string} prefix 場所の前置き（先頭は空文字列、パートは `parts[0].`）
 * @returns {void}
 * @throws {Error} 知らない項目がある場合
 */
function rejectUnknownKeys(object, keys, prefix) {
  for (const key of Object.keys(object)) {
    if (!keys.includes(key)) {
      fail(`${prefix}${key}`, `知らない項目です（書ける項目: ${keys.join('、')}）`);
    }
  }
}

/**
 * `memo` が省略されているか、文字列か確かめる。
 * @param {*} memo 調べる値
 * @param {string} where 誤りの場所
 * @returns {void}
 * @throws {Error} 文字列でない場合
 */
function checkMemo(memo, where) {
  if (memo !== undefined && typeof memo !== 'string') {
    fail(where, `文字列で指定してください（渡された値: ${describe(memo)}）`);
  }
}

/**
 * 値が範囲の中の有限数か確かめる。
 * @param {*} value 調べる値
 * @param {{ min: number, max: number }} range 範囲（両端を含む）
 * @param {string} where 誤りの場所
 * @returns {number} 確かめた値
 * @throws {Error} 有限数でないか、範囲の外の場合
 */
function requireInRange(value, range, where) {
  if (!Number.isFinite(value) || value < range.min || value > range.max) {
    fail(where, `${range.min}〜${range.max} の数値で指定してください（渡された値: ${describe(value)}）`);
  }
  return value;
}

/**
 * 高さ・大きさを、点の並びにそろえる。
 * @param {*} value 数値1つか点の並び
 * @param {{ min: number, max: number }} range 値の範囲
 * @param {number} length パートの長さ（ミリ秒）
 * @param {string} where 誤りの場所
 * @returns {ChipPoint[]} 新しい点の並び（数値1つは `[[0, 値]]`）
 * @throws {Error} 数値でも正しい点の並びでもない場合
 */
function parsePoints(value, range, length, where) {
  if (typeof value === 'number') {
    return [[0, requireInRange(value, range, where)]];
  }
  if (!Array.isArray(value) || value.length === 0) {
    const given = Array.isArray(value) ? '空の配列' : describe(value);
    fail(where, `${range.min}〜${range.max} の数値か、[時刻, 値] を1つ以上並べた配列で指定してください（渡された値: ${given}）`);
  }
  const points = [];
  for (let i = 0; i < value.length; i++) {
    const at = `${where}[${i}]`;
    const point = value[i];
    if (!Array.isArray(point) || point.length !== 2) {
      const given = Array.isArray(point) ? `長さ ${point.length} の配列` : describe(point);
      fail(at, `[時刻, 値] の2つの数値の配列で指定してください（渡された値: ${given}）`);
    }
    const [time, level] = point;
    if (!Number.isFinite(time)) {
      fail(at, `時刻は数値で指定してください（渡された値: ${describe(time)}）`);
    }
    if (i === 0 && time !== 0) {
      fail(at, `最初の点の時刻は 0 にしてください（渡された値: ${time}）`);
    }
    if (i > 0 && time < points[i - 1][0]) {
      fail(at, `時刻は前の点（${points[i - 1][0]}）以上にしてください（渡された値: ${time}）`);
    }
    if (time > length) {
      fail(at, `時刻は length（${length}）以下にしてください（渡された値: ${time}）`);
    }
    if (i >= MAX_SAME_TIME && points[i - MAX_SAME_TIME][0] === time) {
      fail(at, `同じ時刻の点は ${MAX_SAME_TIME} 点までです（渡された時刻: ${time}）`);
    }
    points.push([time, requireInRange(level, range, at)]);
  }
  return points;
}

/**
 * パート1つを検証して、省略値を補った形にする。
 * @param {*} part パートのデータ
 * @param {string} where パートの場所（`parts[0]` など）
 * @returns {ChipPart} 新しいパート
 * @throws {Error} 誤りがある場合
 */
function parsePart(part, where) {
  requireObject(part, where);
  const { wave, memo, start = 0, length } = part;
  if (!WAVES.includes(wave)) {
    fail(`${where}.wave`, `知らない波形です（書ける値: ${WAVES.map((w) => `"${w}"`).join('、')}。渡された値: ${describe(wave)}）`);
  }
  rejectUnknownKeys(part, PART_KEYS, `${where}.`);
  checkMemo(memo, `${where}.memo`);

  let duty = null;
  if (wave === 'square') {
    duty = part.duty === undefined ? DEFAULT_DUTY : part.duty;
    if (!DUTIES.includes(duty)) {
      fail(`${where}.duty`, `書ける値は ${DUTIES.join('、')} です（渡された値: ${describe(duty)}）`);
    }
  } else if (part.duty !== undefined) {
    fail(`${where}.duty`, `noise には duty を書けません（渡された値: ${describe(part.duty)}）`);
  }

  if (!Number.isFinite(start) || start < 0) {
    fail(`${where}.start`, `0 以上の数値（ミリ秒）で指定してください（渡された値: ${describe(start)}）`);
  }
  if (!Number.isFinite(length) || length < MIN_LENGTH_MS) {
    fail(`${where}.length`, `${MIN_LENGTH_MS} 以上の数値（ミリ秒）で指定してください（渡された値: ${describe(length)}）`);
  }
  if (start + length > MAX_END_MS) {
    fail(`${where}.length`, `start + length は ${MAX_END_MS}（ミリ秒）以下にしてください（渡された値: ${start} + ${length}）`);
  }

  return {
    wave,
    duty,
    start,
    length,
    pitch: parsePoints(part.pitch, PITCH_RANGE, length, `${where}.pitch`),
    volume: parsePoints(part.volume, VOLUME_RANGE, length, `${where}.volume`),
  };
}

/**
 * ピコピコ音のデータを検証し、省略値を補った形にして返す。渡されたオブジェクトは変えず、
 * 返す値は渡されたものと何も共有しない（呼んだ後に元を書き換えても変わらない）。
 * 調べる順は、全体 → `format` → `formatVersion` → `kind` → 知らない項目 → `memo` → `parts`
 * （版や種類の違うデータに「知らない項目」と出さないため）。最初に当たった誤り1つを投げる。
 * @param {*} data 検証するデータ（JSON を読んだ値か、同じ形のオブジェクト）
 * @returns {ChipData} 省略値を補った新しいオブジェクト（`memo` は含まない）
 * @throws {Error} 誤りがある場合（文は `場所: 理由`）
 */
export function parseChip(data) {
  requireObject(data, 'データ');
  const { format, formatVersion, kind, memo, parts } = data;
  if (format !== FORMAT) {
    fail('format', `"${FORMAT}" を指定してください（渡された値: ${describe(format)}）`);
  }
  if (formatVersion !== FORMAT_VERSION) {
    fail('formatVersion', `数値の ${FORMAT_VERSION} を指定してください（渡された値: ${describe(formatVersion)}）`);
  }
  if (kind !== KIND) {
    fail('kind', `"${KIND}" を指定してください（渡された値: ${describe(kind)}）`);
  }
  rejectUnknownKeys(data, CHIP_KEYS, '');
  checkMemo(memo, 'memo');
  if (!Array.isArray(parts) || parts.length === 0) {
    const given = Array.isArray(parts) ? '空の配列' : describe(parts);
    fail('parts', `1つ以上のパートの配列で指定してください（渡された値: ${given}）`);
  }
  // map は穴のある配列の穴を飛ばすので、Array.from で穴も undefined として調べる。
  return { kind, parts: Array.from(parts, (part, i) => parsePart(part, `parts[${i}]`)) };
}
