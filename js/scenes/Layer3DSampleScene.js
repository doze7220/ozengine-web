/**
 * 責務: 3D の層のサンプルの画面。3D の背景・画像の地面・立て看板を置き、人の動きを立て看板へ渡し、
 * 2D の層に文字・ボタンと、2D で描くときの同じ地図・屋根・立て看板を描く。
 */
/* ozengine sample */
import { Assets, Engine, Scene } from 'oz';
import { Layer3D } from 'oz/three';
import { IMAGE, LAYER } from '../names.js';
import { SamplePerson } from '../entities/SamplePerson.js';

/** 3D の背景色（ページの黒と見分けられる暗い色）。2D で描くときの全体の塗りにも使う。 */
const BACKGROUND_COLOR = '#1c2838';

/** 地図の画像の左上（地図の座標）。 */
const MAP_POS = { x: 40, y: 36 };

/** 屋根の画像の左上（地図の座標）。地図の後に置くので地図の上に重なる。 */
const ROOF_POS = { x: 300, y: 60 };

/** 人の1コマの大きさ（画像の画素）。 */
const FRAME_SIZE = { width: 15, height: 24 };

/** 人の画像のコマの数（横に並ぶ）。 */
const FRAME_COUNT = 4;

/** ボタンの矩形（論理座標）。 */
const BUTTON_RECT = { x: 180, y: 242, width: 120, height: 24 };

/** 上部の説明の文字。 */
const TITLE_TEXT = 'ボタンで 3D / 2D の描き方を切り替え（絵は動かない）';

/** 今の描き方の文字（3D で描くとき）。 */
const MODE_TEXT_3D = '今：3D で描く（Three.js）';

/** 今の描き方の文字（2D で描くとき）。 */
const MODE_TEXT_2D = '今：2D で描く（Canvas 2D）';

/** コマ送りの間隔（ミリ秒）。 */
const FRAME_MS = 150;

/** 反転する間隔（ミリ秒）。 */
const FLIP_MS = 1000;

/** 歩く人の設定：歩く間隔（ミリ秒）と往復の範囲（地図の x）。 */
const WALK = { minX: 150, maxX: 330, stepMs: 40 };

/**
 * 人の置き方（置いた順。動きの間隔はミリ秒）。
 * 1 立っているだけ、2 コマ送り、3 反転、4 奥の人（歩く人より y が小さい）、
 * 5 手前の人（歩く人より y が大きい）、6 歩く人（4 の前・5 の後ろを通る）、7 屋根にかかる人。
 * @type {import('../entities/SamplePerson.js').SamplePersonSpec[]}
 */
const PEOPLE = [
  { x: 120, y: 120, frameCount: FRAME_COUNT },
  { x: 180, y: 200, frameCount: FRAME_COUNT, frameMs: FRAME_MS },
  { x: 240, y: 100, frameCount: FRAME_COUNT, flipMs: FLIP_MS },
  { x: 200, y: 150, frameCount: FRAME_COUNT },
  { x: 260, y: 170, frameCount: FRAME_COUNT },
  { x: WALK.minX, y: 160, frameCount: FRAME_COUNT, frameMs: FRAME_MS, walk: WALK },
  { x: 348, y: 110, frameCount: FRAME_COUNT },
];

/** 3D の層のサンプルのシーン。 */
export class Layer3DSampleScene extends Scene {
  /** 2D で描いているか（false なら 3D で描く）。 */
  #draw2d = false;

  /** 人（置いた順）。 */
  #people = PEOPLE.map((spec) => new SamplePerson(spec));

  /** 人ごとの立て看板の操作の物（#people と同じ順）。 */
  #billboards = [];

  /**
   * @param {{width: number, height: number}} screen 論理解像度（塗りと文字の中央寄せに使う）。
   */
  constructor(screen) {
    super();
    /** @type {{width: number, height: number}} */
    this.screen = screen;
  }

  /** 3D の背景・地図・屋根・立て看板を置き、ボタンを登録する。 */
  init() {
    Layer3D.setBackground(BACKGROUND_COLOR);
    Layer3D.addImageGround({ ...MAP_POS, image: Assets.image(IMAGE.sampleMap) });
    Layer3D.addImageGround({ ...ROOF_POS, image: Assets.image(IMAGE.sampleRoof) });
    const image = Assets.image(IMAGE.samplePerson);
    this.#billboards = this.#people.map((person) => Layer3D.addBillboard({
      image,
      frame: this.#frameRect(person),
      x: person.x,
      y: person.y,
      flipped: person.flipped,
    }));
    Engine.addButton(this, { ...BUTTON_RECT, onPress: () => { this.#draw2d = !this.#draw2d; } });
  }

  /**
   * 人を進め、結果を立て看板へ渡す（描画はしない）。
   * @param {number} dt 1ティックの長さ（ミリ秒）。
   */
  update(dt) {
    this.#people.forEach((person, i) => {
      person.update(dt);
      const billboard = this.#billboards[i];
      billboard.setFrame(this.#frameRect(person));
      billboard.setFlipped(person.flipped);
      billboard.setPosition(person.x, person.y);
    });
  }

  /**
   * ui レイヤーに描く。2D で描くときは、3D の層を覆って同じ地図・屋根・立て看板を描く。
   * どちらのときも、その後に文字とボタンを描く。
   * @param {CanvasRenderingContext2D} ctx 描画先。
   * @param {string} layer 今描くレイヤーの名前。
   */
  draw(ctx, layer) {
    if (layer !== LAYER.ui) return;
    ctx.save();
    if (this.#draw2d) this.#drawScene2d(ctx);
    this.#drawTexts(ctx);
    ctx.restore();
  }

  /**
   * 人の今のコマの範囲（画像の中の左上と大きさ）を求める。
   * @param {SamplePerson} person 人。
   * @returns {{x: number, y: number, width: number, height: number}} コマ。
   */
  #frameRect(person) {
    return { x: FRAME_SIZE.width * person.frame, y: 0, ...FRAME_SIZE };
  }

  /**
   * 2D で、3D の層と同じ絵（背景色・地図・屋根・人）を描く。
   * 人は y の小さい順、同じ y は置いた順（写した配列で並べ、元の順は変えない）。
   * @param {CanvasRenderingContext2D} ctx 描画先（呼び出し側が save・restore する）。
   */
  #drawScene2d(ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = BACKGROUND_COLOR;
    ctx.fillRect(0, 0, this.screen.width, this.screen.height);
    ctx.drawImage(Assets.image(IMAGE.sampleMap), MAP_POS.x, MAP_POS.y);
    ctx.drawImage(Assets.image(IMAGE.sampleRoof), ROOF_POS.x, ROOF_POS.y);
    const image = Assets.image(IMAGE.samplePerson);
    const { width: w, height: h } = FRAME_SIZE;
    const ordered = this.#people
      .map((person, seq) => ({ person, seq }))
      .sort((a, b) => (a.person.y - b.person.y) || (a.seq - b.seq));
    for (const { person } of ordered) {
      const fx = w * person.frame;
      const left = person.x - Math.floor(w / 2);
      const top = person.y - h;
      if (!person.flipped) {
        ctx.drawImage(image, fx, 0, w, h, left, top, w, h);
      } else {
        ctx.save();
        ctx.translate(left + w, top);
        ctx.scale(-1, 1);
        ctx.drawImage(image, fx, 0, w, h, 0, 0, w, h);
        ctx.restore();
      }
    }
  }

  /**
   * 説明の文字・今の描き方の文字・ボタンを描く。
   * @param {CanvasRenderingContext2D} ctx 描画先（呼び出し側が save・restore する）。
   */
  #drawTexts(ctx) {
    const button = BUTTON_RECT;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(TITLE_TEXT, this.screen.width / 2, 12);
    ctx.fillText(this.#draw2d ? MODE_TEXT_2D : MODE_TEXT_3D, this.screen.width / 2, 26);
    ctx.strokeRect(button.x + 0.5, button.y + 0.5, button.width - 1, button.height - 1);
    ctx.fillText('描き方を切り替える', button.x + button.width / 2, button.y + button.height / 2);
  }
}
