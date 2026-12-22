/**
 * @fileoverview 責務: oz/src/Sound.js の stopSe（鳴っている効果音をすべて止める）の自動テスト。
 * 偽の window と偽の AudioContext を使い、公開されたものと登録されたリスナーだけを通して確かめる。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

/** 偽の window に登録されたリスナー（種類ごと） */
const listeners = {};
/** @type {FakeAudioContext[]} 作られた偽の AudioContext */
const contexts = [];

/**
 * 偽の GainNode を作る。gain への予定は events に順に記録する。
 * @returns {object} 偽の GainNode
 */
function createFakeGain() {
  const events = [];
  return {
    gain: {
      value: 1,
      events,
      cancelScheduledValues: (time) => events.push(['cancel', time]),
      setValueAtTime: (value, time) => events.push(['set', value, time]),
      linearRampToValueAtTime: (value, time) => events.push(['ramp', value, time]),
    },
    /** @param {object} target 接続先 */
    connect(target) {
      this.target = target;
    },
    /** 接続を外すだけ。 */
    disconnect() {},
  };
}

/**
 * 偽の AudioBufferSourceNode を作る。stop に渡された時刻は stops に記録する。
 * @returns {object} 偽のソース
 */
function createFakeSource() {
  return {
    playbackRate: { value: 1 },
    stops: [],
    started: false,
    /** @param {object} target 接続先 */
    connect(target) {
      this.target = target;
    },
    /** 接続を外すだけ。 */
    disconnect() {},
    /** 鳴らし始めを記録する。 */
    start() {
      this.started = true;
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

  /** @returns {object} 波形を受け取るだけの偽のバッファ */
  createBuffer() {
    return { copyToChannel() {} };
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
const { Sound, buildSound, storeSound } = await import('../oz/src/Sound.js');

/**
 * 効果音を1回鳴らし、作られたソースと専用の gain を返す。
 * @param {{ rate?: number }} [options] playSe の options
 * @returns {{source: object, gainNode: object}} 鳴らした音のノード
 */
function play(options) {
  Sound.playSe('se', options);
  const source = contexts[0].sources.at(-1);
  return { source, gainNode: source.target };
}

test('AudioContext がまだ無いときの stopSe は何もしない', () => {
  assert.doesNotThrow(() => Sound.stopSe());
  assert.equal(contexts.length, 0);
});

test('何も鳴っていないときの stopSe は何もしない', () => {
  storeSound('se', buildSound(() => new Float32Array(4)));
  storeSound('bgm', buildSound(() => new Float32Array(4)));
  listeners.pointerdown({ type: 'pointerdown' });
  assert.doesNotThrow(() => Sound.stopSe());
  assert.equal(contexts[0].sources.length, 0);
});

test('重ねて鳴らした全部が、0 へ下がってから止まる', () => {
  const voices = [play(), play(), play()];
  contexts[0].currentTime = 1;
  Sound.stopSe();
  for (const { source, gainNode } of voices) {
    assert.equal(source.stops.length, 1);
    const end = source.stops[0];
    assert.ok(end > 1 && end < 1.1);
    assert.deepEqual(gainNode.gain.events, [['cancel', 1], ['set', 1, 1], ['ramp', 0, end]]);
  }
});

test('鳴り終わった音と、止めた音には、stop を呼ばない', () => {
  const ended = play();
  ended.source.onended();
  const playing = play();
  Sound.stopSe();
  Sound.stopSe();
  assert.equal(ended.source.stops.length, 0);
  assert.equal(playing.source.stops.length, 1);
});

test('BGM は止まらず、音量も変わらない。止めた後の playSe は新しく鳴り、rate も効く', () => {
  Sound.playBgm('bgm');
  const bgmSource = contexts[0].sources.at(-1);
  Sound.bgmVolume = 0.5;
  play();
  Sound.stopSe();
  assert.equal(bgmSource.stops.length, 0);
  assert.deepEqual(bgmSource.target.gain.events, []);
  assert.equal(Sound.bgmVolume, 0.5);
  assert.equal(Sound.seVolume, 1);
  assert.equal(Sound.masterVolume, 1);

  const next = play({ rate: 2 });
  assert.equal(next.source.started, true);
  assert.equal(next.source.playbackRate.value, 2);
  assert.equal(next.source.stops.length, 0);
});
