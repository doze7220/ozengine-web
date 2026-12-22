/**
 * 責務: 素材のロード中の表示と、音の設定の反映、ロード完了後に渡された次の画面への切り替え。
 */
/* ozengine sample */
import { Assets, Engine, Scene } from 'oz';
import { LAYER, IMAGE, SOUND } from '../names.js';
import { loadVirtualPadImages } from '../ui/virtualPadView.js';
import { openSoundSettings } from './soundSettings.js';
import { drawMuteLabel, drawText } from './uiText.js';

/**
 * @typedef {{ width: number, height: number }} Screen 解像度
 */

/** ロードする素材の一覧（パスは index.html からの相対） */
const ASSET_LIST = {
  images: { [IMAGE.sample]: './assets/images/sample.png' },
  sounds: {
    [SOUND.se]: './assets/sounds/sample_se.mp3',
    [SOUND.bgm]: './assets/sounds/sample_bgm.mp3',
    [SOUND.decide]: './assets/sounds/decide.chip.json',
    [SOUND.windowOpen]: './assets/sounds/window_open.chip.json',
    [SOUND.windowClose]: './assets/sounds/window_close.chip.json',
    [SOUND.cancel]: './assets/sounds/cancel.chip.json',
    [SOUND.sampleCheckJump]: './assets/sounds/sample_check_jump.chip.json',
    [SOUND.sampleCheckLaser]: './assets/sounds/sample_check_laser.chip.json',
    [SOUND.sampleCheckExplosion]: './assets/sounds/sample_check_explosion.chip.json',
    [SOUND.sampleCheckHit]: './assets/sounds/sample_check_hit.chip.json',
    [SOUND.sampleCheckDuty]: './assets/sounds/sample_check_duty.chip.json',
    [SOUND.sampleCheckTune1]: './assets/sounds/sample_check_tune1.chip.json',
    [SOUND.sampleCheckTune2]: './assets/sounds/sample_check_tune2.chip.json',
  },
};
/** 「ロード中」の表示文字 */
const LOADING_TEXT = 'ロード中';
/** 「ロード中」のフォント */
const LOADING_FONT = '32px sans-serif';
/** 文字を描くレイヤー名 */
const UI_LAYER = LAYER.ui;

/** 最初のシーン。素材をロードして、渡された次の画面へ切り替える */
export class LoadScene extends Scene {
  /**
   * @param {Screen} screen 解像度
   * @param {() => Scene} next 次の画面のシーンを作る関数（ロード完了後に呼ぶ）
   */
  constructor(screen, next) {
    super();
    /** @type {Screen} 解像度 */
    this.screen = screen;
    /** @type {() => Scene} 次の画面のシーンを作る関数 */
    this.next = next;
  }

  /**
   * 音の設定を反映し、素材をロードして、終わったら次の画面へ切り替える。
   * @returns {void}
   */
  init() {
    openSoundSettings();
    Promise.all([Assets.load(ASSET_LIST), loadVirtualPadImages()]).then(() => Engine.changeScene(this.next()));
  }

  /**
   * ui レイヤーに「ロード中」とミュートの表示を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @param {string} layer レイヤー名
   * @returns {void}
   */
  draw(ctx, layer) {
    if (layer !== UI_LAYER) return;
    drawText(ctx, LOADING_TEXT, this.screen.width / 2, this.screen.height / 2, LOADING_FONT);
    drawMuteLabel(ctx, this.screen);
  }
}
