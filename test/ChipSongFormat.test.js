/**
 * @fileoverview 責務: oz/src/ChipSongFormat.js（曲のデータの検証と変換）の自動テスト。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSong } from '../oz/src/ChipSongFormat.js';

/**
 * REQ の例を元にした正しい曲を作る（呼ぶたびに新しいオブジェクト）。
 * @returns {Object} 曲のデータ
 */
function makeSong() {
  return {
    format: 'oz-chip',
    formatVersion: 1,
    kind: 'song',
    tempo: 150,
    stepsPerBeat: 4,
    instruments: {
      lead: {
        wave: 'square',
        duty: 0.25,
        envelope: { attack: 5, decay: 80, sustain: 0.6, release: 60 },
        vibrato: { delay: 200, rate: 6, depth: 0.3 },
      },
      snare: { wave: 'noise', pitch: [[0, 6000], [80, 2000]], volume: [[0, 1], [90, 0]] },
    },
    parts: {
      melody: { instrument: 'lead', volume: 0.7 },
      drum: { instrument: 'snare', volume: 0.5 },
    },
    sections: {
      intro: { length: 16, notes: { melody: 'C5:4 -:4 E5:8' } },
      a: { length: 16, notes: { melody: 'G4:8 | A4:4 C5:4:0.5', drum: '-:4 x:4 -:4 x:4' } },
    },
    order: ['intro', 'a', 'a'],
    start: 0,
    loopStart: 1,
    loopEnd: 3,
  };
}

/**
 * 正しい曲の一部を書き換えたものを作る。
 * @param {(song: Object) => void} change 書き換え
 * @returns {Object} 曲のデータ
 */
function changed(change) {
  const song = makeSong();
  change(song);
  return song;
}

/**
 * 書き換えた曲が、指定の場所の誤りになり、文に指定の言葉が入ることを確かめる。
 * @param {(song: Object) => void} change 書き換え
 * @param {string} where 期待する場所
 * @param {...string} includes 文に入る言葉
 * @returns {void}
 */
function assertError(change, where, ...includes) {
  assert.throws(
    () => parseSong(changed(change)),
    (error) => {
      assert.ok(error.message.startsWith(`${where}: `), `場所 ${where} の誤りになるはず: ${error.message}`);
      for (const text of includes) assert.ok(error.message.includes(text), `${text} が無い: ${error.message}`);
      return true;
    },
  );
}

/**
 * 旋律だけの、部品1つの曲を作る。
 * @param {string} notes 旋律の音符
 * @param {number} length 部品の長さ
 * @returns {Object} 曲のデータ
 */
function makeMelody(notes, length) {
  return changed((song) => {
    song.sections = { a: { length, notes: { melody: notes } } };
    song.order = ['a'];
    song.loopStart = 0;
    song.loopEnd = 1;
  });
}

test('parseSong: 刻み・前奏とループの分け方・休み・| ・強さ', () => {
  const song = parseSong(makeSong());
  assert.equal(song.kind, 'song');
  assert.equal(song.stepMs, 100);
  assert.deepEqual(song.parts, [
    {
      instrument: {
        wave: 'square',
        duty: 0.25,
        envelope: { attack: 5, decay: 80, sustain: 0.6, release: 60 },
        vibrato: { delay: 200, rate: 6, depth: 0.3 },
      },
      volume: 0.7,
    },
    {
      instrument: { wave: 'noise', duty: null, length: 90, pitch: [[0, 6000], [80, 2000]], volume: [[0, 1], [90, 0]] },
      volume: 0.5,
    },
  ]);
  assert.equal(song.intro.length, 1);
  assert.equal(song.loop.length, 2);
  const [intro] = song.intro;
  assert.equal(intro.length, 16);
  assert.deepEqual(intro.notes[0].map((n) => [n.step, n.length]), [[0, 4], [8, 8]]);
  assert.deepEqual(intro.notes[1], []);
  const [a] = song.loop;
  assert.deepEqual(a.notes[0].map((n) => [n.step, n.length, n.strength]), [[0, 8, 1], [8, 4, 1], [12, 4, 0.5]]);
  assert.deepEqual(a.notes[1], [
    { step: 4, length: 4, pitch: null, strength: 1 },
    { step: 12, length: 4, pitch: null, strength: 1 },
  ]);
});

test('parseSong: 音の高さ', () => {
  const [section] = parseSong(makeMelody('A4:1 Bb3:1 F#4:1 Cb4:1 B3:1 B#4:1 C5:1 E0:1 D#10:1', 9)).loop;
  const pitches = section.notes[0].map((n) => n.pitch);
  const hz = (number) => 440 * 2 ** ((number - 69) / 12);
  assert.equal(pitches[0], 440);
  assert.equal(pitches[1], hz(58));
  assert.equal(pitches[2], hz(66));
  assert.equal(pitches[3], pitches[4]);
  assert.equal(pitches[5], pitches[6]);
  assert.equal(pitches[7], hz(16));
  assert.equal(pitches[8], hz(135));
});

test('parseSong: 範囲の外の高さと、知らない音・書き方', () => {
  const at = 'sections.a.notes.melody';
  for (const [notes, part] of [
    ['D#0:4', '1番目の "D#0:4"'],
    ['E10:4', '1番目の "E10:4"'],
    ['C4:1 | -:1 H4:2', '3番目の "H4:2"'],
    ['c4:4', '"c4:4"'],
    ['C4', '長さ'],
    ['C4:0 C4:4', '長さ'],
    ['C4:1.5', '長さ'],
    ['C4:4:1.1', '強さ'],
    ['C4:4:', '強さ'],
    ['C4:4:1:1', '形'],
    ['-:4:0.5', '休みには強さを書けません'],
    ['x:4', '打楽器のパートだけ'],
  ]) {
    assertError((song) => { song.sections.a.notes.melody = notes; }, at, part);
  }
  assertError((song) => { song.sections.a.notes.drum = 'C4:16'; }, 'sections.a.notes.drum', '"C4:16"', '音の名前は書けません');
  assertError((song) => { song.sections.a.notes.melody = 3; }, at, '文字列');
});

test('parseSong: 長さの合計の過不足', () => {
  for (const [notes, total] of [['C4:14', '14'], ['C4:18', '18'], ['', '0']]) {
    assertError((song) => { song.sections.a.notes.melody = notes; }, 'sections.a.notes.melody', `合計が ${total} `, 'length（16）');
  }
});

test('parseSong: 知らない楽器・パート・部品の名前と、toString という名前の参照', () => {
  for (const name of ['nothing', 'toString']) {
    assertError((song) => { song.parts.drum.instrument = name; }, 'parts.drum.instrument', name);
    assertError((song) => { song.sections.a.notes[name] = '-:16'; }, `sections.a.notes.${name}`, 'パート');
    assertError((song) => { song.order[1] = name; }, 'order[1]', name);
  }
});

test('parseSong: ループの範囲', () => {
  assertError((s) => { s.loopStart = 2; s.loopEnd = 1; }, 'loopEnd', 'loopStart（2）');
  assertError((s) => { s.loopStart = 2; s.loopEnd = 2; }, 'loopEnd', 'loopStart（2）');
  assertError((s) => { s.loopEnd = 4; }, 'loopEnd', '（3）');
  assertError((s) => { s.start = 2; }, 'loopStart', 'start（2）');
  assertError((s) => { s.start = -1; }, 'start');
  assertError((s) => { s.start = 0.5; }, 'start');
});

test('parseSong: 楽器の2つの書き方', () => {
  assertError((s) => { s.instruments.lead.volume = [[0, 1], [10, 0]]; }, 'instruments.lead', '両方');
  assertError((s) => { delete s.instruments.lead.envelope; }, 'instruments.lead', 'どちらもありません');
  assertError((s) => { s.instruments.snare.volume = 1; }, 'instruments.snare.volume', '配列');
  assertError((s) => { delete s.instruments.snare.volume; }, 'instruments.snare.volume', 'なし');
  assertError((s) => { s.instruments.snare.volume = [[0, 1]]; }, 'instruments.snare.volume[0]', '1音の長さ');
  assertError((s) => { s.instruments.snare.volume = [[0, 1], [10001, 0]]; }, 'instruments.snare.volume[1]', '1音の長さの上限（10000）');
  assertError((s) => { s.instruments.snare.pitch = [[0, 100], [91, 100]]; }, 'instruments.snare.pitch[1]', '1音の長さ（90）');
  assertError((s) => { s.instruments.snare.length = 90; }, 'instruments.snare.length', '知らない項目');
  assertError((s) => { s.instruments.snare.vibrato = { delay: 0, rate: 1, depth: 1 }; }, 'instruments.snare.vibrato', '打楽器');
  assertError((s) => { s.instruments.lead.wave = 'sine'; s.instruments.lead.foo = 1; }, 'instruments.lead.wave', 'sine');
});

test('parseSong: 打楽器の pitch は数値1つでも書け、矩形波も使える。vibrato の省略は null', () => {
  const song = parseSong(changed((s) => {
    s.instruments.snare = { wave: 'square', pitch: 100, volume: [[0, 1], [50, 0]] };
    delete s.instruments.lead.vibrato;
  }));
  assert.equal(song.parts[0].instrument.vibrato, null);
  assert.equal(song.parts[1].instrument.duty, 0.5);
  assert.deepEqual(song.parts[1].instrument.pitch, [[0, 100]]);
});

test('parseSong: 必須の項目の抜け', () => {
  for (const key of ['tempo', 'stepsPerBeat', 'instruments', 'parts', 'sections', 'order', 'start', 'loopStart', 'loopEnd']) {
    assertError((s) => { delete s[key]; }, key, 'なし');
  }
  for (const key of ['attack', 'decay', 'sustain', 'release']) {
    assertError((s) => { delete s.instruments.lead.envelope[key]; }, `instruments.lead.envelope.${key}`, 'なし');
  }
  for (const key of ['delay', 'rate', 'depth']) {
    assertError((s) => { delete s.instruments.lead.vibrato[key]; }, `instruments.lead.vibrato.${key}`, 'なし');
  }
  assertError((s) => { delete s.instruments.lead.wave; }, 'instruments.lead.wave', 'なし');
  assertError((s) => { delete s.parts.melody.instrument; }, 'parts.melody.instrument', 'なし');
  assertError((s) => { delete s.parts.melody.volume; }, 'parts.melody.volume', 'なし');
  assertError((s) => { delete s.sections.a.length; }, 'sections.a.length', 'なし');
  assertError((s) => { delete s.sections.a.notes; }, 'sections.a.notes', 'なし');
});

test('parseSong: 知らない項目・名前をキーにしたオブジェクトの決まり・memo', () => {
  assertError((s) => { s.loop = true; }, 'loop', '知らない項目');
  assertError((s) => { s.parts = {}; }, 'parts', '1つ以上');
  assertError((s) => { s.sections[''] = s.sections.a; }, 'sections', '空文字列');
  assertError((s) => { s.order = []; }, 'order', '空の配列');
  assertError((s) => { s.sections.a.memo = 1; }, 'sections.a.memo', '文字列');
  assert.doesNotThrow(() => parseSong(changed((s) => {
    s.memo = '曲';
    s.instruments.lead.memo = '楽器';
    s.parts.melody.memo = 'パート';
    s.sections.a.memo = '部品';
    s.sections.intro.notes = {};
  })));
});

test('parseSong: 曲の長さは 3 分ちょうどまで。ループの外の部品は数えない', () => {
  // tempo 150・1拍 4 刻みでは、3 分は 1800 刻み。
  const make = (length, over = {}) => changed((s) => {
    s.sections = {
      a: { length, notes: {} },
      big: { length: 100000, notes: {} },
    };
    s.order = ['big', 'a', 'big'];
    Object.assign(s, { start: 1, loopStart: 1, loopEnd: 2 }, over);
  });
  assert.doesNotThrow(() => parseSong(make(1800)));
  assert.throws(() => parseSong(make(1801)), /^Error: order: .*180 秒.*1801/);
  assert.throws(() => parseSong(make(1800, { start: 0 })), /^Error: order: /);
});

test('parseSong: 渡したオブジェクトを変えず、何も共有しない', () => {
  const data = makeSong();
  const song = parseSong(data);
  assert.deepEqual(data, makeSong());
  data.instruments.snare.pitch[0][1] = 1;
  data.instruments.lead.envelope.attack = 1;
  data.order.length = 0;
  assert.equal(song.parts[1].instrument.pitch[0][1], 6000);
  assert.equal(song.parts[0].instrument.envelope.attack, 5);
  assert.equal(song.loop.length, 2);
});
