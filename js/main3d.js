/**
 * 責務: 3D のサンプルページ（three.html）の Engine.start の呼び出しと、3D の canvas の受け渡しを行う利用側のエントリポイント。
 * URL は読まない（開発モードは扱わない）。
 */
/* ozengine sample */
import { Engine } from 'oz';
import { Layer3D } from 'oz/three';
import { LAYER } from './names.js';
import { Layer3DLoadScene } from './scenes/Layer3DLoadScene.js';
import { Layer3DSampleScene } from './scenes/Layer3DSampleScene.js';

/** 解像度 */
const screen = { width: 480, height: 270 };

Layer3D.attach(document.querySelector('#canvas3d'));
Engine.start({
  canvas: document.querySelector('#canvas2d'),
  width: screen.width,
  height: screen.height,
  layers: [LAYER.ui],
  scene: new Layer3DLoadScene(screen, () => new Layer3DSampleScene(screen)),
  integerScale: true,
});
