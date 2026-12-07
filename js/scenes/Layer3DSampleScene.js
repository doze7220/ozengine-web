/**
 * 責務: 3D の層のサンプルの画面。3D の背景と地面を置き、2D の層に文字・地面の枠線・ボタンを描く。
 * 地面の矩形は 3D の地面と 2D の枠線で同じ定数を共有する。
 */
/* ozengine sample */
import { Engine, Scene } from 'oz';
import { Layer3D } from 'oz/three';
import { LAYER } from '../names.js';

/** 3D の背景色（ページの黒と見分けられる暗い色）。 */
const BACKGROUND_COLOR = '#1c2838';

/** 地面の矩形（地図の座標）。3D の地面と 2D の枠線で共有する。 */
const GROUND_RECT = { x: 120, y: 65, width: 240, height: 140 };

/** 地面の色。 */
const GROUND_COLOR = '#3f7d4a';

/** ボタンの矩形（論理座標）。 */
const BUTTON_RECT = { x: 190, y: 215, width: 100, height: 36 };

/** 上部の説明の文字。 */
const TITLE_TEXT = '3D の層のサンプル：地面は Three.js、文字・枠・ボタンは 2D';

/** 3D の層のサンプルのシーン。 */
export class Layer3DSampleScene extends Scene {
  /** ボタンを押した回数。 */
  #count = 0;

  /**
   * @param {{width: number, height: number}} screen 論理解像度（文字の中央寄せに使う）。
   */
  constructor(screen) {
    super();
    /** @type {{width: number, height: number}} */
    this.screen = screen;
  }

  /** 3D の背景と地面を置き、ボタンを登録する。 */
  init() {
    Layer3D.setBackground(BACKGROUND_COLOR);
    Layer3D.addGround({ ...GROUND_RECT, color: GROUND_COLOR });
    Engine.addButton(this, { ...BUTTON_RECT, onPress: () => { this.#count += 1; } });
  }

  /**
   * ui レイヤーに文字、地面の枠線、ボタンを描く。2D の背景は塗らない（3D の層を見せる）。
   * @param {CanvasRenderingContext2D} ctx 描画先。
   * @param {string} layer 今描くレイヤーの名前。
   */
  draw(ctx, layer) {
    if (layer !== LAYER.ui) return;
    const { x, y, width, height } = GROUND_RECT;
    const button = BUTTON_RECT;
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(TITLE_TEXT, this.screen.width / 2, 24);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, width, height);
    ctx.strokeRect(button.x, button.y, button.width, button.height);
    ctx.fillText(`押した回数: ${this.#count}`, button.x + button.width / 2, button.y + button.height / 2);
    ctx.restore();
  }
}
