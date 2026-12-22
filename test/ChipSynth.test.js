/**
 * @fileoverview 責務: oz/src/ChipSynth.js（ピコピコ音の波形の計算）の自動テスト。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseChip } from '../oz/src/ChipFormat.js';
import { renderChip } from '../oz/src/ChipSynth.js';

/** 確かめる1秒の点の数。 */
const SAMPLE_RATES = [44100, 48000];

/**
 * パートの並びから波形を計算する。省略した項目は、1秒・440 Hz・大きさ 1 の矩形波。
 * @param {number} sampleRate 1秒の点の数
 * @param {...Object} parts パートの項目の上書き
 * @returns {Float32Array} 波形
 */
function render(sampleRate, ...parts) {
  const chip = parseChip({
    format: 'oz-chip',
    formatVersion: 1,
    kind: 'se',
    parts: parts.map((over) => ({ wave: 'square', length: 1000, pitch: 440, volume: 1, ...over })),
  });
  return renderChip(chip, sampleRate);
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
  return wave.subarray(Math.round((from * sampleRate) / 1000), Math.round((to * sampleRate) / 1000));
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
 * ハン窓を掛けて、1つの周波数の強さを測る。
 * @param {Float32Array} wave 波形
 * @param {number} sampleRate 1秒の点の数
 * @param {number} frequency 周波数（Hz）
 * @returns {number} 強さ（同じ長さの波形どうしで比べる値）
 */
function strength(wave, sampleRate, frequency) {
  let re = 0;
  let im = 0;
  for (let i = 0; i < wave.length; i++) {
    const v = wave[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / wave.length));
    const angle = (2 * Math.PI * frequency * i) / sampleRate;
    re += v * Math.cos(angle);
    im += v * Math.sin(angle);
  }
  return Math.hypot(re, im);
}

test('長さは始まりの点と点の数の最大で、始まる前は 0', () => {
  for (const sampleRate of SAMPLE_RATES) {
    const wave = render(sampleRate, { start: 100, length: 50 }, { start: 30.5, length: 200.3 });
    const second = Math.round((30.5 * sampleRate) / 1000);
    assert.equal(wave.length, second + Math.round((200.3 * sampleRate) / 1000));
    assert.equal(peak(wave.subarray(0, second)), 0);
    assert.ok(peak(slice(wave, sampleRate, 40, 50)) > 0);
  }
});

test('1本の最大は 1/4、4本で 1 以下、8本は 1 に切られる', () => {
  for (const sampleRate of SAMPLE_RATES) {
    const parts = (n) => Array.from({ length: n }, () => ({ length: 100 }));
    const one = peak(render(sampleRate, ...parts(1)));
    assert.ok(one <= 0.25 + 1e-6 && one > 0.249, `1本の最大: ${one}`);
    const four = peak(render(sampleRate, ...parts(4)));
    assert.ok(four <= 1 && four > 0.996, `4本の最大: ${four}`);
    assert.equal(peak(render(sampleRate, ...parts(8))), 1);
  }
});

test('矩形波の切り替わりの数は高さに、+ の割合は duty にほぼ等しい', () => {
  for (const sampleRate of SAMPLE_RATES) {
    for (const duty of [0.5, 0.25, 0.125]) {
      const wave = render(sampleRate, { duty, pitch: 441.5 });
      assert.ok(Math.abs(risingCount(wave) - 441.5) <= 2, `切り替わり: ${risingCount(wave)}`);
      const steady = slice(wave, sampleRate, 10, 990);
      const ratio = steady.filter((v) => v > 0).length / steady.length;
      assert.ok(Math.abs(ratio - duty) < 0.01, `duty ${duty} の + の割合: ${ratio}`);
    }
  }
});

test('高さは点の間を等しい比で変わる', () => {
  for (const sampleRate of SAMPLE_RATES) {
    const wave = render(sampleRate, { pitch: [[0, 220], [1000, 880]] });
    const hz = risingCount(slice(wave, sampleRate, 450, 550)) * 10;
    assert.ok(Math.abs(hz - 440) <= 10, `真ん中の高さ: ${hz}`);
  }
});

test('同じ時刻の2点で高さと大きさが一気に変わる', () => {
  for (const sampleRate of SAMPLE_RATES) {
    const wave = render(sampleRate, {
      pitch: [[0, 200], [500, 200], [500, 1000], [1000, 1000]],
      volume: [[0, 0.2], [500, 0.2], [500, 0.8], [1000, 0.8]],
    });
    const before = slice(wave, sampleRate, 400, 499);
    const after = slice(wave, sampleRate, 501, 600);
    assert.ok(Math.abs(risingCount(before) - 20) <= 1);
    assert.ok(Math.abs(risingCount(after) - 99) <= 2);
    assert.ok(Math.abs(peak(before) - 0.05) < 0.001, `前の大きさ: ${peak(before)}`);
    assert.ok(Math.abs(peak(after) - 0.2) < 0.001, `後の大きさ: ${peak(after)}`);
  }
});

test('大きさは点の間を直線で変わる', () => {
  for (const sampleRate of SAMPLE_RATES) {
    const wave = render(sampleRate, { volume: [[0, 0], [1000, 1]] });
    for (const time of [250, 500, 750]) {
      const max = peak(slice(wave, sampleRate, time - 5, time + 5));
      assert.ok(Math.abs(max - (0.25 * time) / 1000) < 0.003, `${time} ミリ秒の大きさ: ${max}`);
    }
  }
});

test('折り返し雑音は基本の音より 35 dB 以上小さい', () => {
  const pitch = 3000.7;
  for (const sampleRate of SAMPLE_RATES) {
    const wave = slice(render(sampleRate, { pitch }), sampleRate, 100, 600);
    // 上の倍音が折り返して現れる周波数のうち、12 kHz より下で、本来の倍音から離れた所だけを測る
    const aliases = [];
    for (let k = 3; k <= 99; k += 2) {
      const rest = (k * pitch) % sampleRate;
      const alias = Math.min(rest, sampleRate - rest);
      const harmonic = Math.round(alias / pitch) * pitch;
      if (k * pitch > sampleRate / 2 && alias < 12000 && Math.abs(alias - harmonic) > 20) aliases.push(alias);
    }
    assert.ok(aliases.length > 0);
    const base = strength(wave, sampleRate, pitch);
    const worst = Math.max(...aliases.map((f) => strength(wave, sampleRate, f)));
    const db = 20 * Math.log10(base / worst);
    assert.ok(db >= 35, `${sampleRate}: ${db} dB`);
  }
});

test('始まりと終わりの点は 0 に近く、短いパートでも NaN が出ない', () => {
  for (const sampleRate of SAMPLE_RATES) {
    for (const wave of [render(sampleRate, {}), render(sampleRate, { wave: 'noise', pitch: 4000 })]) {
      assert.ok(Math.abs(wave[0]) < 0.001);
      assert.ok(Math.abs(wave[wave.length - 1]) < 0.001);
    }
    const short = render(sampleRate, { length: 1 });
    assert.ok(short.every((v) => Number.isFinite(v)));
    assert.ok(peak(short) > 0);
    assert.ok(Math.abs(short[0]) < 0.001 && Math.abs(short[short.length - 1]) < 0.001);
  }
});

test('ノイズは毎回同じ波形で、高い値のほうが符号がよく変わる', () => {
  for (const sampleRate of SAMPLE_RATES) {
    const low = render(sampleRate, { wave: 'noise', pitch: 500 });
    assert.deepEqual(render(sampleRate, { wave: 'noise', pitch: 500 }), low);
    const high = render(sampleRate, { wave: 'noise', pitch: 5000 });
    assert.ok(risingCount(high) > risingCount(low) * 5, `${risingCount(high)} と ${risingCount(low)}`);
  }
});
