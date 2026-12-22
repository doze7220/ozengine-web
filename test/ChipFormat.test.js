/**
 * @fileoverview 責務: oz/src/ChipFormat.js（ピコピコ音のデータの検証と変換）の自動テスト。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseChip } from '../oz/src/ChipFormat.js';

/**
 * 正しいパートを作る。
 * @param {Object} [over] 上書きする項目（値が undefined の項目は省略と同じ）
 * @returns {Object} パートのデータ
 */
function makePart(over = {}) {
  return { wave: 'square', length: 100, pitch: 440, volume: 1, ...over };
}

/**
 * 正しいデータを作る。
 * @param {Object} [over] 先頭の項目の上書き
 * @returns {Object} データ
 */
function makeChip(over = {}) {
  return { format: 'oz-chip', formatVersion: 1, kind: 'se', parts: [makePart()], ...over };
}

/**
 * 正しい曲のデータを作る（32 秒のループだけ）。
 * @returns {Object} データ
 */
function makeSong() {
  return {
    format: 'oz-chip',
    formatVersion: 1,
    kind: 'song',
    tempo: 120,
    stepsPerBeat: 1,
    instruments: { lead: { wave: 'square', envelope: { attack: 0, decay: 0, sustain: 1, release: 0 } } },
    parts: { melody: { instrument: 'lead', volume: 1 } },
    sections: { a: { length: 64, notes: { melody: 'C4:64' } } },
    order: ['a'],
    start: 0,
    loopStart: 0,
    loopEnd: 1,
  };
}

/**
 * パートの項目を上書きしたデータが、指定の場所の誤りになることを確かめる。
 * @param {Object} over パートの項目の上書き
 * @param {string} where 期待する場所
 * @returns {void}
 */
function assertPartError(over, where) {
  assertError(makeChip({ parts: [makePart(over)] }), where);
}

/**
 * データが指定の場所の誤りになることを確かめる。
 * @param {*} data データ
 * @param {string} where 期待する場所（文は `場所: 理由`）
 * @returns {void}
 */
function assertError(data, where) {
  assert.throws(
    () => parseChip(data),
    (error) => error instanceof Error && error.message.startsWith(`${where}: `),
    `場所 ${where} の誤りになるはず`,
  );
}

test('parseChip: 省略値を補い、数値1つを点の並びにそろえ、memo を捨てる', () => {
  const data = makeChip({ memo: '全体', parts: [makePart({ memo: 'パート' })] });
  assert.deepEqual(parseChip(data), {
    kind: 'se',
    parts: [{ wave: 'square', duty: 0.5, start: 0, length: 100, pitch: [[0, 440]], volume: [[0, 1]] }],
  });
});

test('parseChip: ノイズの duty は null、書いた duty と start はそのまま', () => {
  const data = makeChip({ parts: [makePart({ wave: 'noise' }), makePart({ duty: 0.125, start: 50 }), makePart({ duty: 0.25 })] });
  const [noise, thin, quarter] = parseChip(data).parts;
  assert.equal(noise.duty, null);
  assert.equal(thin.duty, 0.125);
  assert.equal(thin.start, 50);
  assert.equal(quarter.duty, 0.25);
});

test('parseChip: 点の並びは同じ時刻の2点を置ける', () => {
  const pitch = [[0, 220], [50, 220], [50, 880], [100, 880]];
  assert.deepEqual(parseChip(makeChip({ parts: [makePart({ pitch })] })).parts[0].pitch, pitch);
});

test('parseChip: 限度ちょうどの値を通す', () => {
  const data = makeChip({
    parts: [
      makePart({ start: 0, length: 1, pitch: 20, volume: 0 }),
      makePart({ start: 9999, length: 1, pitch: 20000, volume: 1 }),
      makePart({ length: 10000, pitch: [[0, 20], [10000, 20000]], volume: [[0, 0], [10000, 1]] }),
    ],
  });
  assert.equal(parseChip(data).parts.length, 3);
});

test('parseChip: パートが100個でも通す', () => {
  const data = makeChip({ parts: Array.from({ length: 100 }, () => makePart()) });
  assert.equal(parseChip(data).parts.length, 100);
});

test('parseChip: 渡されたオブジェクトを変えず、結果は元と何も共有しない', () => {
  const data = makeChip({ parts: [makePart({ pitch: [[0, 220], [100, 880]] })] });
  const before = structuredClone(data);
  const result = parseChip(data);
  assert.deepEqual(data, before);
  data.parts[0].pitch[0][1] = 999;
  data.parts[0].length = 5;
  data.parts.push(makePart());
  assert.equal(result.parts.length, 1);
  assert.equal(result.parts[0].length, 100);
  assert.deepEqual(result.parts[0].pitch, [[0, 220], [100, 880]]);
});

test('parseChip: 全体と先頭の項目の誤り', () => {
  for (const data of [undefined, null, 1, 'oz-chip', []]) assertError(data, 'データ');
  assertError(makeChip({ format: undefined }), 'format');
  assertError(makeChip({ format: 'oz' }), 'format');
  assertError(makeChip({ formatVersion: undefined }), 'formatVersion');
  assertError(makeChip({ formatVersion: '1' }), 'formatVersion');
  assertError(makeChip({ formatVersion: 2 }), 'formatVersion');
  assertError(makeChip({ kind: undefined }), 'kind');
  assertError(makeChip({ kind: 'bgm' }), 'kind');
  assertError(makeChip({ loop: true }), 'loop');
  assertError(makeChip({ memo: 1 }), 'memo');
  assertError(makeChip({ parts: undefined }), 'parts');
  assertError(makeChip({ parts: {} }), 'parts');
  assertError(makeChip({ parts: [] }), 'parts');
});

test('parseChip: パートの項目の誤り', () => {
  assertError(makeChip({ parts: [null] }), 'parts[0]');
  assertError(makeChip({ parts: [makePart(), []] }), 'parts[1]');
  assertError(makeChip({ parts: new Array(1) }), 'parts[0]');
  assertPartError({ wave: undefined }, 'parts[0].wave');
  assertPartError({ wave: 'sine' }, 'parts[0].wave');
  assertPartError({ loop: 1 }, 'parts[0].loop');
  assertPartError({ memo: 1 }, 'parts[0].memo');
  assertPartError({ duty: 0.3 }, 'parts[0].duty');
  assertPartError({ duty: null }, 'parts[0].duty');
  assertPartError({ wave: 'noise', duty: 0.5 }, 'parts[0].duty');
  for (const start of [-1, NaN, Infinity, '0', null]) assertPartError({ start }, 'parts[0].start');
  for (const length of [undefined, 0.5, 0, Infinity, '100']) assertPartError({ length }, 'parts[0].length');
  assertPartError({ length: 10001 }, 'parts[0].length');
  assertPartError({ start: 9901 }, 'parts[0].length');
  for (const pitch of [undefined, 19, 20001, NaN, '440', []]) assertPartError({ pitch }, 'parts[0].pitch');
  for (const volume of [undefined, -0.1, 1.1, NaN, '1', []]) assertPartError({ volume }, 'parts[0].volume');
});

test('parseChip: 点の並びの誤り', () => {
  for (const field of ['pitch', 'volume']) {
    const v = field === 'pitch' ? 440 : 0.5;
    assertPartError({ [field]: [v] }, `parts[0].${field}[0]`);
    assertPartError({ [field]: [[0]] }, `parts[0].${field}[0]`);
    assertPartError({ [field]: [[0, v, 1]] }, `parts[0].${field}[0]`);
    assertPartError({ [field]: [[0, v], null] }, `parts[0].${field}[1]`);
    assertPartError({ [field]: [['0', v]] }, `parts[0].${field}[0]`);
    assertPartError({ [field]: [[0, v], [NaN, v]] }, `parts[0].${field}[1]`);
    assertPartError({ [field]: [[1, v]] }, `parts[0].${field}[0]`);
    assertPartError({ [field]: [[0, v], [50, v], [40, v]] }, `parts[0].${field}[2]`);
    assertPartError({ [field]: [[0, v], [101, v]] }, `parts[0].${field}[1]`);
    assertPartError({ [field]: [[0, v], [50, v], [50, v], [50, v]] }, `parts[0].${field}[3]`);
    assertPartError({ [field]: [[0, v], [0, v], [0, v]] }, `parts[0].${field}[2]`);
    assertPartError({ [field]: [[0, v], [10, -1]] }, `parts[0].${field}[1]`);
  }
  assertError(makeChip({ parts: [makePart(), makePart({ pitch: [[0, 440], [1, 440], [2, 1]] })] }), 'parts[1].pitch[2]');
});

test('parseChip: 値の誤りの文は、書ける値と渡された値を添える', () => {
  assert.throws(() => parseChip(makeChip({ parts: [makePart({ duty: 0.3 })] })), /0\.5、0\.25、0\.125.*0\.3/);
  assert.throws(() => parseChip(makeChip({ parts: [makePart({ pitch: 5 })] })), /20〜20000.*5/);
});

test('parseChip: kind が song のデータは、曲として検証して返す', () => {
  const song = parseChip(makeSong());
  assert.equal(song.kind, 'song');
  assert.equal(song.parts.length, 1);
  assert.equal(song.loop.length, 1);
  assertError({ ...makeSong(), loop: true }, 'loop');
  assertError({ ...makeSong(), tempo: 0 }, 'tempo');
});

test('parseChip: 曲は 10 秒を超えられるが、効果音の 10 秒の限度は変わらない', () => {
  // 1刻み 500 ミリ秒を 64 個で 32 秒
  assert.equal(parseChip(makeSong()).loop[0].length * parseChip(makeSong()).stepMs, 32000);
  assert.doesNotThrow(() => parseChip(makeChip({ parts: [makePart({ start: 9900 })] })));
  assertPartError({ length: 10001 }, 'parts[0].length');
  assertPartError({ start: 9901 }, 'parts[0].length');
});

test('parseChip: kind の誤りの文は、書ける2つの値を添える', () => {
  assert.throws(() => parseChip(makeChip({ kind: 'bgm' })), /"se" か "song".*"bgm"/);
});

test('parseChip: 版や種類が違うときは、知らない項目より先にその誤りを出す', () => {
  assertError(makeChip({ formatVersion: 2, loop: true }), 'formatVersion');
  assertError(makeChip({ kind: 'bgm', loop: true }), 'kind');
  assertError(makeChip({ format: 'x', formatVersion: 2 }), 'format');
  assertError(makeChip({ loop: true, memo: 1, parts: [] }), 'loop');
  assertPartError({ wave: 'triangle', step: 1 }, 'parts[0].wave');
});
