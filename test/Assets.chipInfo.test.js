/**
 * @fileoverview 責務: oz/src/Assets.js の chipInfo（ピコピコ音のデータを調べる）の自動テスト。
 * AudioContext の無い偽の window を使い、ファイルの読み込みは data: の URL で確かめる。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

// Sound.js は読み込んだだけで window を使うので、import より前に置く。
globalThis.window = {
  /** 何もしない。 */
  addEventListener() {},
  /** 何もしない。 */
  removeEventListener() {},
};
const { Assets } = await import('../oz/src/Assets.js');

/** 正しいデータの結果。 */
const OK = { kind: 'se', error: null };

/**
 * 正しいピコピコ音のデータを作る。
 * @returns {object} 新しいデータ
 */
function createChip() {
  return {
    format: 'oz-chip',
    formatVersion: 1,
    kind: 'se',
    parts: [{ wave: 'square', length: 80, pitch: 880, volume: 0.8 }],
  };
}

/**
 * 正しい曲のデータを作る。
 * @returns {object} 新しいデータ
 */
function createSong() {
  return {
    format: 'oz-chip',
    formatVersion: 1,
    kind: 'song',
    tempo: 120,
    stepsPerBeat: 4,
    instruments: { lead: { wave: 'square', envelope: { attack: 0, decay: 0, sustain: 1, release: 50 } } },
    parts: { melody: { instrument: 'lead', volume: 0.8 } },
    sections: { a: { length: 4, notes: { melody: 'C5:4' } } },
    order: ['a'],
    start: 0,
    loopStart: 0,
    loopEnd: 1,
  };
}

/**
 * 文字列を中身にした、.chip.json で終わる data: の URL を作る。
 * @param {string} text ファイルの中身
 * @returns {string} URL
 */
function toChipUrl(text) {
  return `data:application/json,${encodeURIComponent(text)}#x.chip.json`;
}

/**
 * 誤りの結果（kind が null で、error が空でない文字列）であることを確かめる。
 * @param {{ kind: *, error: * }} info chipInfo の結果
 * @returns {void}
 */
function assertFailure(info) {
  assert.equal(info.kind, null);
  assert.equal(typeof info.error, 'string');
  assert.notEqual(info.error, '');
}

test('正しいデータは、オブジェクトでも URL でも kind が se で error が null', async () => {
  assert.deepEqual(await Assets.chipInfo(createChip()), OK);
  assert.deepEqual(await Assets.chipInfo(toChipUrl(JSON.stringify(createChip()))), OK);
});

test('正しい曲は kind が song で error が null、誤りのある曲は kind が null', async () => {
  const ok = { kind: 'song', error: null };
  assert.deepEqual(await Assets.chipInfo(createSong()), ok);
  assert.deepEqual(await Assets.chipInfo(toChipUrl(JSON.stringify(createSong()))), ok);

  const song = createSong();
  song.sections.a.notes.melody = 'C5:3';
  for (const source of [song, toChipUrl(JSON.stringify(song))]) {
    const info = await Assets.chipInfo(source);
    assertFailure(info);
    assert.match(info.error, /^sections\.a\.notes\.melody: /);
  }
});

test('中身の誤りは、場所を含む理由を返す', async () => {
  const chip = createChip();
  chip.parts[0].duty = 0.3;
  for (const source of [chip, toChipUrl(JSON.stringify(chip))]) {
    const info = await Assets.chipInfo(source);
    assertFailure(info);
    assert.match(info.error, /^parts\[0\]\.duty: /);
  }
});

test('壊れた JSON と読めない URL は、reject せず理由を返す', async () => {
  const broken = await Assets.chipInfo(toChipUrl('{ "format": '));
  assertFailure(broken);
  assert.match(broken.error, /^JSON として読めません: /);
  assertFailure(await Assets.chipInfo('./x.chip.json'));
});

test('引数の誤りは、reject せず理由を返す', async () => {
  for (const source of ['./jump.mp3', './x.chip.json?v=1', '', undefined, null, 1, [], [createChip()]]) {
    assertFailure(await Assets.chipInfo(source));
  }
  assert.match((await Assets.chipInfo('./jump.mp3')).error, /\.chip\.json で終わるパス/);
  assert.match((await Assets.chipInfo(null)).error, /^データ: /);
});

test('呼んだ直後にオブジェクトを書き換えても、結果は変わらない', async () => {
  const chip = createChip();
  const promise = Assets.chipInfo(chip);
  chip.kind = 'bgm';
  chip.parts.length = 0;
  assert.deepEqual(await promise, OK);
});
