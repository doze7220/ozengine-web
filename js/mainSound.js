/**
 * 責務: 試聴ページ（sound.html）の Engine.start の呼び出しと解像度の定義を行う利用側のエントリポイント。
 * URL は読まない（開発モードは扱わない）。
 */
import { Engine } from 'oz';
import { LAYER } from './names.js';
import { SE_FILES, SONG_FILES } from './soundFiles.js';
import { SoundTestScene } from './scenes/SoundTestScene.js';

/** 解像度 */
const screen = { width: 720, height: 1280 };

Engine.start({
  canvas: document.querySelector('canvas'),
  width: screen.width,
  height: screen.height,
  layers: [LAYER.main],
  scene: new SoundTestScene({ screen, layer: LAYER.main, effects: SE_FILES, songs: SONG_FILES }),
});
