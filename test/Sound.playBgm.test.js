/**
 * @fileoverview 責務: oz/src/Sound.js の playBgm（曲のループの位置、鳴らし始める位置、曲の切り替え）の自動テスト。
 * 偽の window と偽の AudioContext を使い、公開されたものと登録されたリスナーだけを通して確かめる。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

/** 偽の window に登録されたリスナー（種類ごと） */
const listeners = {};
/** @type {FakeAudioContext[]} 作られた偽の AudioContext */
const contexts = [];

/**
 * 偽の GainNode を作る。予定は受け取るだけ。
 * @returns {object} 偽の GainNode
 */
function createFakeGain() {
  return {
    gain: {
      value: 1,
      cancelScheduledValues() {},
      setValueAtTime() {},
      linearRampToValueAtTime() {},
    },
    /** 接続は受け取るだけ。 */
    connect() {},
    /** 接続を外すだけ。 */
    disconnect() {},
  };
}

/**
 * 偽の AudioBufferSourceNode を作る。start の引数は starts に、stop の時刻は stops に記録する。
 * `loopStart`・`loopEnd` は持たせない（触れたかどうかを、項目があるかで見るため）。
 * @returns {object} 偽のソース
 */
function createFakeSource() {
  return {
    loop: false,
    starts: [],
    stops: [],
    /** 接続は受け取るだけ。 */
    connect() {},
    /** 接続を外すだけ。 */
    disconnect() {},
    /** @param {...number} args start の引数 */
    start(...args) {
      this.starts.push(args);
    },
    /** @param {number} time 止める時刻 */
    stop(time) {
      this.stops.push(time);
    },
  };
}

/** 常に running の偽の AudioContext。作ったソースは sources に記録する。 */
class FakeAudioContext {
  /** running の状態で作り、contexts に記録する。 */
  constructor() {
    this.state = 'running';
    this.currentTime = 0;
    this.sampleRate = 8000;
    this.destination = {};
    this.sources = [];
    contexts.push(this);
  }

  /** @returns {object} 偽の GainNode */
  createGain() {
    return createFakeGain();
  }

  /** @returns {object} sources に記録した偽のソース */
  createBufferSource() {
    const source = createFakeSource();
    this.sources.push(source);
    return source;
  }

  /**
   * @param {number} channels チャンネルの数
   * @param {number} length 点の数
   * @param {number} sampleRate 1秒の点の数
   * @returns {object} 長さを持ち、波形を受け取るだけの偽のバッファ
   */
  createBuffer(channels, length, sampleRate) {
    return { length, sampleRate, duration: length / sampleRate, copyToChannel() {} };
  }

  /** @returns {Promise<void>} 解決済みの Promise */
  resume() {
    return Promise.resolve();
  }

  /** statechange の登録は受け取るだけ。 */
  addEventListener() {}
}

globalThis.window = {
  AudioContext: FakeAudioContext,
  /**
   * @param {string} type イベントの種類
   * @param {Function} listener リスナー
   */
  addEventListener(type, listener) {
    listeners[type] = listener;
  },
  /** 解除は受け取るだけ。 */
  removeEventListener() {},
};

// Sound.js は読み込んだだけで window を使うので、偽の window を置いてから読み込む
const { Sound, buildSong, buildSound, storeSound } = await import('../oz/src/Sound.js');

/**
 * 曲の代わりのバッファを作る（32000 点、8000 点から繰り返す）。
 * @returns {object} バッファ
 */
function createSongBuffer() {
  return buildSong(() => ({ samples: new Float32Array(32000), loopStartFrame: 8000, seamFrame: 24000 }));
}

storeSound('song1', createSongBuffer());
storeSound('song2', createSongBuffer());
storeSound('file', buildSound(() => new Float32Array(16000)));
// 余韻の無い曲（ループの終わりがバッファの終わり）
storeSound('noTail', buildSong(() => ({ samples: new Float32Array(32000), loopStartFrame: 8000, seamFrame: 32000 })));
storeSound('failed', null);
// 最初の入力の前の playBgm が投げたもの。テストが走るのは入力の後なので、ここで受け取っておく
let errorBeforeInput;
try {
  Sound.playBgm('song1', { beforeLoopEndMs: -1 });
} catch (error) {
  errorBeforeInput = error;
}
listeners.pointerdown({ type: 'pointerdown' });

/**
 * playBgm を呼び、最後に作られたソースを返す。
 * @param {string} name 曲の名前
 * @param {{ fadeMs?: number, beforeLoopEndMs?: number }} [options] playBgm の options
 * @returns {object} 偽のソース
 */
function play(name, options) {
  Sound.playBgm(name, options);
  return contexts[0].sources.at(-1);
}

test('曲は、ループの始まりを秒で、ループの終わりをバッファの終わりにして、先頭から鳴らす', () => {
  const source = play('song1');
  assert.equal(source.loop, true);
  assert.equal(source.loopStart, 1);
  assert.equal(source.loopEnd, 4);
  assert.deepEqual(source.starts, [[]]);
});

test('同じ名前の playBgm は何もしない', () => {
  const source = play('song1');
  const count = contexts[0].sources.length;
  Sound.playBgm('song1');
  Sound.playBgm('song1', { fadeMs: 500 });
  assert.equal(contexts[0].sources.length, count);
  assert.equal(source.stops.length, 0);
});

test('別の曲に切り替えると、前の曲は止まる', () => {
  const previous = play('song1');
  const next = play('song2', { fadeMs: 500 });
  assert.notEqual(next, previous);
  assert.deepEqual(previous.stops, [0.5]);
  assert.equal(next.stops.length, 0);
  assert.equal(next.loopStart, 1);
});

/**
 * 流れている曲を止めてから、beforeLoopEndMs を指定して鳴らし、始めた位置（秒）を返す。
 * @param {string} name 曲の名前
 * @param {number} beforeLoopEndMs ループの終わりの何ミリ秒手前か
 * @returns {number} start の第2引数
 */
function startOffset(name, beforeLoopEndMs) {
  Sound.stopBgm();
  const source = play(name, { beforeLoopEndMs });
  assert.equal(source.starts.length, 1);
  const [when, offset] = source.starts[0];
  assert.equal(when, 0);
  return offset;
}

test('beforeLoopEndMs は、曲ではループの終わり（seamFrame）の手前から鳴らす', () => {
  assert.equal(startOffset('song1', 1000), 2);
  assert.equal(startOffset('song1', 0), 3);
  assert.equal(startOffset('noTail', 1000), 3);
});

test('beforeLoopEndMs の位置は、点の単位に丸める', () => {
  assert.equal(startOffset('song1', 0.1), 23999 / 8000);
  assert.equal(startOffset('song1', 0.05), 3);
});

test('求めた位置がバッファの終わりなら、繰り返す範囲の始まりから鳴らす', () => {
  assert.equal(startOffset('noTail', 0), 1);
  assert.equal(startOffset('file', 0), 0);
});

test('beforeLoopEndMs がループ1回分より長ければ、曲の頭から鳴らす', () => {
  assert.equal(startOffset('song1', 3001), 0);
  assert.equal(startOffset('noTail', 3001), 0);
});

test('beforeLoopEndMs がループ1回分と同じ長さなら、ループの頭から鳴らす', () => {
  assert.equal(startOffset('noTail', 3000), 1);
});

test('beforeLoopEndMs は、ループの位置の無い音ではバッファの終わりが基準になる', () => {
  assert.equal(startOffset('file', 500), 1.5);
  assert.equal(startOffset('file', 5000), 0);
});

test('beforeLoopEndMs を書いても、同じ名前の playBgm は何もしない', () => {
  Sound.stopBgm();
  const source = play('song1');
  const count = contexts[0].sources.length;
  Sound.playBgm('song1', { beforeLoopEndMs: 1000 });
  assert.equal(contexts[0].sources.length, count);
  assert.equal(source.stops.length, 0);
});

test('beforeLoopEndMs が0以上の有限数でなければ RangeError（fadeMs の次、名前の前に調べる）', () => {
  Sound.stopBgm();
  const source = play('song1');
  const count = contexts[0].sources.length;
  for (const value of [-1, NaN, Infinity, '100', null]) {
    for (const name of ['song1', 'failed', 'unknown']) {
      assert.throws(() => Sound.playBgm(name, { beforeLoopEndMs: value }), {
        name: 'RangeError',
        message: /beforeLoopEndMs/,
      });
    }
  }
  assert.throws(() => Sound.playBgm('song1', { fadeMs: -1, beforeLoopEndMs: -1 }), { message: /fadeMs/ });
  assert.equal(contexts[0].sources.length, count);
  assert.equal(source.stops.length, 0);
});

test('beforeLoopEndMs の RangeError は、最初の入力の前でも投げる', () => {
  assert.equal(errorBeforeInput?.name, 'RangeError');
  assert.match(errorBeforeInput.message, /beforeLoopEndMs/);
});

test('buildSound の音は、loopStart・loopEnd に触れず、引数なしで start する', () => {
  Sound.stopBgm();
  const source = play('file');
  assert.equal(source.loop, true);
  assert.equal('loopStart' in source, false);
  assert.equal('loopEnd' in source, false);
  assert.deepEqual(source.starts, [[]]);
});
