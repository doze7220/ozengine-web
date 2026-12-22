/**
 * @fileoverview 責務: assets/sounds/ のピコピコ音のデータ（*.chip.json）が使えることの自動テスト。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { parseChip } from '../oz/src/ChipFormat.js';
import { renderSong } from '../oz/src/ChipSongSynth.js';
import { renderChip } from '../oz/src/ChipSynth.js';

/** データファイルの置き場。 */
const SOUNDS_DIR = new URL('../assets/sounds/', import.meta.url);

/** 波形を計算して確かめる、1秒あたりの点の数。 */
const SAMPLE_RATES = [44100, 48000];

test('assets/sounds/ の *.chip.json は、すべて検証を通り、無音でなく、最大で切られない', () => {
  const names = readdirSync(SOUNDS_DIR).filter((name) => name.endsWith('.chip.json'));
  assert.ok(names.length > 0, 'データファイルが1つもありません');

  for (const name of names) {
    const data = JSON.parse(readFileSync(new URL(name, SOUNDS_DIR), 'utf8'));
    let chip;
    assert.doesNotThrow(() => { chip = parseChip(data); }, name);
    for (const sampleRate of SAMPLE_RATES) {
      const samples = chip.kind === 'song' ? renderSong(chip, sampleRate).samples : renderChip(chip, sampleRate);
      const peak = samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
      assert.ok(peak > 0, `${name} (${sampleRate}): 無音です`);
      assert.ok(peak < 1, `${name} (${sampleRate}): 最大で切られています`);
    }
  }
});
