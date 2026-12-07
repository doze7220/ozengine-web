/**
 * 責務: 3D のサンプルページの画像のロード中の表示と、ロード完了後に渡された次の画面への切り替え。
 */
/* ozengine sample */
import { Assets, Engine, Scene } from 'oz';
import { LAYER, IMAGE } from '../names.js';

/**
 * @typedef {{ width: number, height: number }} Screen 解像度
 */

/** ロードする画像の一覧（パスは three.html からの相対）。 */
const ASSET_LIST = {
  images: {
    [IMAGE.sampleMap]: './assets/images/sample_map.png',
    [IMAGE.sampleRoof]: './assets/images/sample_roof.png',
    [IMAGE.samplePerson]: './assets/images/sample_person.png',
    [IMAGE.sampleMarker]: './assets/images/sample_marker.png',
  },
};

/** 「ロード中」の表示文字。 */
const LOADING_TEXT = 'ロード中';

/** 「ロード中」のフォント。 */
const LOADING_FONT = '24px sans-serif';

/** 3D のサンプルページの最初のシーン。画像をロードして、渡された次の画面へ切り替える。 */
export class Layer3DLoadScene extends Scene {
  /**
   * @param {Screen} screen 解像度。
   * @param {() => Scene} next 次の画面のシーンを作る関数（ロード完了後に呼ぶ）。
   */
  constructor(screen, next) {
    super();
    /** @type {Screen} 解像度。 */
    this.screen = screen;
    /** @type {() => Scene} 次の画面のシーンを作る関数。 */
    this.next = next;
  }

  /**
   * 画像をロードして、終わったら次の画面へ切り替える。
   * @returns {void}
   */
  init() {
    Assets.load(ASSET_LIST).then(() => Engine.changeScene(this.next()));
  }

  /**
   * ui レイヤーに「ロード中」を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先。
   * @param {string} layer レイヤー名。
   * @returns {void}
   */
  draw(ctx, layer) {
    if (layer !== LAYER.ui) return;
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.font = LOADING_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(LOADING_TEXT, this.screen.width / 2, this.screen.height / 2);
    ctx.restore();
  }
}
