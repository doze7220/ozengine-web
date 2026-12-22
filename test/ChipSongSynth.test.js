/**
 * @fileoverview 責務: oz/src/ChipSongSynth.js（曲の波形とループの位置の計算）の自動テスト。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSong } from '../oz/src/ChipSongFormat.js';
import { renderSong } from '../oz/src/ChipSongSynth.js';

/** 確かめる1秒の点の数。 */
const SAMPLE_RATES = [44100, 48000];

/** 既定の速さ（tempo 150・1拍4刻み）の1刻みのミリ秒。 */
const STEP_MS = 100;

/**
 * 高さを音符で決める矩形波の楽器を作る。
 * @param {Object} [envelope] `envelope` の上書き（省略は、すぐ鳴ってすぐ止む大きさ 1）
 * @param {Object} [over] 楽器の項目の上書き
 * @returns {Object} 楽器のデータ
 */
function tone(envelope = {}, over = {}) {
  return { wave: 'square', envelope: { attack: 0, decay: 0, sustain: 1, release: 0, ...envelope }, ...over };
}

/**
 * ノイズの打楽器を作る。
 * @param {number} length 1音の長さ（ミリ秒）
 * @returns {Object} 楽器のデータ
 */
function drum(length) {
  return { wave: 'noise', pitch: 8000, volume: [[0, 1], [length, 0.5]] };
}

/**
 * 曲を組み立てる。パートは `p0`・`p1`…で、部品の音符はこの順の文字列の配列で書く。
 * @param {Object} spec 曲の内容
 * @param {Array<Object>} spec.instruments パートごとの楽器
 * @param {Object<string, [number, string[]]>} spec.sections 部品の名前から [刻みの数, パートごとの音符]
 * @param {string[]} spec.order 鳴らす順
 * @param {number} [spec.loopStart] ループの始まり
 * @param {number} [spec.volume] 全パートの音量
 * @param {number} sampleRate 1秒の点の数
 * @returns {ReturnType<typeof renderSong>} 計算の結果
 */
function render({ instruments, sections, order, loopStart = 0, volume = 1 }, sampleRate) {
  const names = instruments.map((_, i) => `p${i}`);
  const song = parseSong({
    format: 'oz-chip',
    formatVersion: 1,
    kind: 'song',
    tempo: 150,
    stepsPerBeat: 4,
    instruments: Object.fromEntries(names.map((name, i) => [name, instruments[i]])),
    parts: Object.fromEntries(names.map((name) => [name, { instrument: name, volume }])),
    sections: Object.fromEntries(Object.entries(sections).map(([key, [length, lines]]) => [
      key,
      { length, notes: Object.fromEntries(lines.map((line, i) => [names[i], line])) },
    ])),
    order,
    start: 0,
    loopStart,
    loopEnd: order.length,
  });
  return renderSong(song, sampleRate);
}

/**
 * ミリ秒を点の数にする。
 * @param {number} ms ミリ秒
 * @param {number} sampleRate 1秒の点の数
 * @returns {number} 点の数
 */
function frames(ms, sampleRate) {
  return Math.round((ms * sampleRate) / 1000);
}

/**
 * 時刻の範囲の点を取り出す。
 * @param {Float32Array} wave 波形
 * @param {number} sampleRate 1秒の点の数
 * @param {number} from 始め（ミリ秒）
 * @param {number} to 終わり（ミリ秒）
 * @returns {Float32Array} 範囲の点
 */
function slice(wave, sampleRate, from, to) {
  return wave.subarray(frames(from, sampleRate), frames(to, sampleRate));
}

/**
 * 絶対値の最大。
 * @param {Float32Array} wave 波形
 * @returns {number} 最大
 */
function peak(wave) {
  return wave.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
}

/**
 * 負から 0 以上へ変わる回数。
 * @param {Float32Array} wave 波形
 * @returns {number} 回数
 */
function risingCount(wave) {
  let count = 0;
  for (let i = 1; i < wave.length; i++) {
    if (wave[i - 1] < 0 && wave[i] >= 0) count++;
  }
  return count;
}

/**
 * ループの位置で巻き戻しながら、指定の長さまで延ばす。
 * @param {ReturnType<typeof renderSong>} result 計算の結果
 * @param {number} length 延ばした後の点の数
 * @returns {Float32Array} 延ばした波形
 */
function unroll({ samples, loopStartFrame }, length) {
  const loop = samples.length - loopStartFrame;
  return Float32Array.from({ length }, (_, n) => (
    n < samples.length ? samples[n] : samples[loopStartFrame + ((n - loopStartFrame) % loop)]
  ));
}

/**
 * 2つの波形が全部の点で同じことを確かめる。
 * @param {Float32Array} actual 調べる波形
 * @param {Float32Array} expected 正しい波形
 * @returns {void}
 */
function assertSameWave(actual, expected) {
  assert.equal(actual.length, expected.length);
  const at = actual.findIndex((v, i) => v !== expected[i]);
  assert.equal(at, -1, `${at} 番目の点が違う（${actual[at]} と ${expected[at]}）`);
}

/** つなぎ目を確かめる曲。前奏、ループの頭が休みのパート、ビブラート、打楽器を持つ。 */
const SEAM_SONG = {
  instruments: [
    tone({ attack: 10, decay: 50, sustain: 0.5, release: 250 }),
    tone({ release: 120 }, { duty: 0.25, vibrato: { delay: 30, rate: 7, depth: 1 } }),
    drum(180),
  ],
  sections: {
    i: [3, ['C5:3', 'E4:3', '-:1 x:2']],
    a: [8, ['C4:2 E4:2 G4:4', '-:1 A4:6 -:1', 'x:2 -:1 x:2 -:1 x:2']],
  },
};

test('ループの位置と全体の長さは、刻みと余韻から決まる', () => {
  for (const rate of SAMPLE_RATES) {
    const result = render({ ...SEAM_SONG, order: ['i', 'a'], loopStart: 1 }, rate);
    const intro = frames(3 * STEP_MS, rate);
    const loop = frames(8 * STEP_MS, rate);
    const tail = Math.ceil((250 * rate) / 1000);
    assert.equal(result.loopStartFrame, intro + tail);
    assert.equal(result.seamFrame, intro + loop);
    assert.equal(result.samples.length, intro + loop + tail);
  }
});

test('余韻は、音符のあるパートの release と打楽器の1音の長さの大きい方', () => {
  const rate = 48000;
  const base = {
    instruments: [tone({ release: 50 }), drum(400), tone({ release: 900 })],
    order: ['a'],
  };
  const both = render({ ...base, sections: { a: [4, ['C4:4', 'x:4']] } }, rate);
  assert.equal(both.loopStartFrame, frames(400, rate));
  const none = render({ ...base, sections: { a: [4, []] } }, rate);
  assert.equal(none.loopStartFrame, 0);
  assert.equal(none.seamFrame, frames(400, rate));
  assert.equal(none.samples.length, frames(400, rate));
  assert.equal(peak(none.samples), 0);
});

test('つなぎ目: 3回並べた曲は、1回の曲をループの位置で巻き戻したものと全部の点で同じ', () => {
  for (const rate of SAMPLE_RATES) {
    const once = render({ ...SEAM_SONG, order: ['i', 'a'], loopStart: 1 }, rate);
    const thrice = render({ ...SEAM_SONG, order: ['i', 'a', 'a', 'a'], loopStart: 1 }, rate);
    assertSameWave(thrice.samples, unroll(once, thrice.samples.length));
  }
});

test('つなぎ目: 余韻がループより長くても同じ', () => {
  const song = {
    instruments: [tone({ release: 1000 }), drum(700)],
    sections: { i: [2, ['G4:2', 'x:2']], a: [2, ['-:1 C4:1', 'x:1 -:1']] },
  };
  for (const rate of SAMPLE_RATES) {
    const once = render({ ...song, order: ['i', 'a'], loopStart: 1 }, rate);
    assert.ok(once.loopStartFrame > once.seamFrame);
    const many = render({ ...song, order: ['i', ...Array(10).fill('a')], loopStart: 1 }, rate);
    assertSameWave(many.samples, unroll(once, many.samples.length));
  }
});

test('2回目の頭には1回目の最後の音の余韻が入り、1回目の頭には入らない', () => {
  const rate = 48000;
  const { samples, seamFrame } = render({
    instruments: [tone({ release: 200 })],
    sections: { a: [4, ['-:1 C4:3']] },
    order: ['a'],
  }, rate);
  assert.equal(peak(slice(samples, rate, 0, 100)), 0);
  assert.ok(peak(samples.subarray(seamFrame, seamFrame + frames(100, rate))) > 0.1);
});

test('前奏の音は、繰り返す範囲に残らない', () => {
  const rate = 44100;
  const { samples, loopStartFrame } = render({
    instruments: [tone({ release: 300 }), drum(300)],
    sections: { i: [2, ['C4:2', 'x:2']], a: [8, []] },
    order: ['i', 'a'],
    loopStart: 1,
  }, rate);
  assert.ok(peak(slice(samples, rate, 250, 300)) > 0);
  assert.equal(peak(samples.subarray(loopStartFrame)), 0);
});

test('A4 は約 440 Hz で鳴る', () => {
  for (const rate of SAMPLE_RATES) {
    const { samples } = render({ instruments: [tone()], sections: { a: [10, ['A4:10']] }, order: ['a'] }, rate);
    assert.ok(Math.abs(risingCount(slice(samples, rate, 0, 1000)) - 440) <= 1);
  }
});

test('ビブラートは delay の後、depth の半音の幅で上下する', () => {
  const rate = 48000;
  const { samples } = render({
    instruments: [tone({}, { vibrato: { delay: 500, rate: 1, depth: 12 } })],
    sections: { a: [15, ['A4:15']] },
    order: ['a'],
  }, rate);
  // 100 ミリ秒の切り替わりの数から高さを求める
  const hz = (from) => risingCount(slice(samples, rate, from, from + 100)) * 10;
  assert.ok(Math.abs(hz(300) - 440) <= 10);
  assert.ok(Math.abs(hz(700) - 880) <= 30, `上の高さ: ${hz(700)}`);
  assert.ok(Math.abs(hz(1200) - 220) <= 20, `下の高さ: ${hz(1200)}`);
});

test('大きさは attack・decay・sustain・release の直線で変わる', () => {
  const rate = 48000;
  const { samples } = render({
    instruments: [tone({ attack: 100, decay: 100, sustain: 0.5, release: 200 })],
    sections: { a: [10, ['A5:5 -:5']] },
    order: ['a'],
  }, rate);
  const at = (ms) => peak(slice(samples, rate, ms - 3, ms + 3)) * 4;
  for (const [ms, expected] of [[50, 0.5], [100, 1], [150, 0.75], [350, 0.5], [600, 0.25]]) {
    assert.ok(Math.abs(at(ms) - expected) < 0.05, `${ms}ms: ${at(ms)}`);
  }
  assert.equal(peak(slice(samples, rate, 700, 1000)), 0);
});

test('音符が attack の途中で終わるときは、その大きさから release に入る', () => {
  const rate = 48000;
  const { samples } = render({
    instruments: [tone({ attack: 200, release: 100 })],
    sections: { a: [4, ['A5:1 -:3']] },
    order: ['a'],
  }, rate);
  const at = (ms) => peak(slice(samples, rate, ms - 3, ms + 3)) * 4;
  assert.ok(Math.abs(at(96) - 0.48) < 0.05, `${at(96)}`);
  assert.ok(Math.abs(at(150) - 0.25) < 0.05, `${at(150)}`);
  assert.equal(peak(slice(samples, rate, 200, 400)), 0);
});

test('余韻は、同じパートの次の音で終わる', () => {
  const rate = 48000;
  const cut = render({
    instruments: [tone({ release: 1000 })],
    sections: { a: [4, ['C4:1 -:1 A4:1:0 -:1']] },
    order: ['a'],
  }, rate);
  assert.ok(peak(slice(cut.samples, rate, 150, 190)) > 0.1);
  assert.equal(peak(slice(cut.samples, rate, 200, 400)), 0);
});

test('打楽器は、後ろの休みの間も1音の長さの最後まで鳴る', () => {
  const rate = 48000;
  const { samples } = render({ instruments: [drum(350)], sections: { a: [6, ['x:1 -:5']] }, order: ['a'] }, rate);
  assert.ok(peak(slice(samples, rate, 300, 340)) > 0.1);
  assert.equal(peak(slice(samples, rate, 350, 600)), 0);
});

test('大きさは、パートの volume と音符の強さを掛ける', () => {
  const rate = 48000;
  const { samples } = render({
    instruments: [tone()],
    sections: { a: [2, ['A4:1 A4:1:0.5']] },
    order: ['a'],
    volume: 0.8,
  }, rate);
  assert.ok(Math.abs(peak(slice(samples, rate, 10, 90)) - 0.2) < 0.001);
  assert.ok(Math.abs(peak(slice(samples, rate, 110, 190)) - 0.1) < 0.001);
});

test('4パートを最大で重ねても 1 以下で、5パート以上で超えた分は切られる', () => {
  const rate = 48000;
  const song = (count) => render({
    instruments: Array.from({ length: count }, () => tone()),
    sections: { a: [2, Array(count).fill('A4:2')] },
    order: ['a'],
  }, rate).samples;
  assert.ok(peak(song(4)) <= 1);
  assert.ok(peak(song(4)) > 0.99);
  assert.equal(peak(song(6)), 1);
});

test('ループに音符の無いパートは、前奏の後で終わる', () => {
  const rate = 48000;
  const { samples } = render({
    instruments: [tone(), tone()],
    sections: { i: [1, ['-:1', 'A4:1']], a: [2, ['C4:2']] },
    order: ['i', 'a'],
    loopStart: 1,
  }, rate);
  assert.ok(peak(samples) <= 0.26);
});
