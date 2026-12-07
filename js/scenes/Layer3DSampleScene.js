/**
 * 責務: 3D の層のサンプルの進行（状態の値、ボタンの登録と操作、3D の配置、人の更新と立て看板への受け渡し、印の置き直し）。
 * 描画の中身は持たず、draw から layer3dSample2d.js・layer3dSamplePanel.js を呼ぶ。
 */
/* ozengine sample */
import { Assets, Engine, Scene } from 'oz';
import { Layer3D } from 'oz/three';
import { IMAGE, LAYER } from '../names.js';
import { SamplePerson } from '../entities/SamplePerson.js';
import { drawSample2d } from './layer3dSample2d.js';
import { drawPanel, panelButtonRect } from './layer3dSamplePanel.js';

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

/** 印の1コマの大きさ（画像の画素。7 × 7。先が下の端の中央）。 */
const MARKER_SIZE = { width: 7, height: 7 };

/** 倒すときの寄る先の点（地図の座標。屋根の中心）。 */
const TILT_TARGET = { x: 348, y: 92 };

/** 倒すときの見下ろす角度（度。横寄りの視点）。 */
const TILT_ANGLE = 12;

/** 倒すときの倍率。 */
const TILT_ZOOM = 2;

/** 倒す・戻すのかかる時間（ミリ秒）。 */
const CAMERA_MS = 1000;

/** 見下ろしの角度（度）。 */
const HOME_ANGLE = 90;

/** 見下ろしの倍率。 */
const HOME_ZOOM = 1;

/** 屋根を薄くする・戻すのかかる時間（ミリ秒）。 */
const ROOF_FADE_MS = 800;

/** 「手前の人」とする最初の足元の y の境（この値以上の人。倒したときにカメラの手前に来る）。 */
const FRONT_PERSON_Y = 170;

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
  /** 2D で描きたいか（false なら 3D で描く。実際に 2D で描くかは `#canDraw2d` も満たすとき）。 */
  #draw2d = false;

  /** 透視投影か（false なら正投影）。 */
  #perspective = false;

  /** カメラを倒しているか（倒すを押してから、戻すを押すまで）。 */
  #tilted = false;

  /** 屋根を薄くしたか。 */
  #roofFaded = false;

  /** 手前の人を隠したか。 */
  #frontHidden = false;

  /** 最後のポインタの論理座標（まだ来ていなければ null）。 */
  #pointer = null;

  /** 最後の地面の座標（映っていない、またはポインタが来ていなければ null）。 */
  #ground = null;

  /** 印の足元の位置（地図の座標。2D で描くときに使う）。 */
  #markerPos = { x: 0, y: 0 };

  /** 人（置いた順）。 */
  #people = PEOPLE.map((spec) => new SamplePerson(spec));

  /** 人ごとの立て看板の操作の物（#people と同じ順）。 */
  #billboards = [];

  /** 地図の地面の操作の物。 */
  #mapGround = null;

  /** 屋根の地面の操作の物。 */
  #roofGround = null;

  /** 印の立て看板の操作の物。 */
  #marker = null;

  /**
   * ボタン（左から）。`label` は今の状態から決める文字、`enabled` は押せるか、`press` は押したときの操作。
   * @type {{label: function(): string, enabled: function(): boolean, press: function(): void}[]}
   */
  #buttons = [
    {
      label: () => (this.#draw2d ? '3D で描く' : '2D で描く'),
      enabled: () => this.#draw2d || this.#canDraw2d(),
      press: () => { this.#toggleDrawMode(); },
    },
    { label: () => '倒す', enabled: () => true, press: () => { this.#tilt(); } },
    { label: () => '戻す', enabled: () => this.#tilted, press: () => { this.#untilt(); } },
    {
      label: () => (this.#roofFaded ? '屋根を戻す' : '屋根を薄く'),
      enabled: () => true,
      press: () => { this.#toggleRoof(); },
    },
    {
      label: () => (this.#frontHidden ? '人を見せる' : '人を隠す'),
      enabled: () => true,
      press: () => { this.#toggleFrontPeople(); },
    },
    {
      label: () => (this.#perspective ? '正投影へ' : '透視投影へ'),
      enabled: () => true,
      press: () => { this.#toggleProjection(); },
    },
  ];

  /**
   * @param {{width: number, height: number}} screen 論理解像度（ボタンの位置と見下ろしの寄る先の点に使う）。
   */
  constructor(screen) {
    super();
    /** @type {{width: number, height: number}} */
    this.screen = screen;
  }

  /** 3D の背景・地図・屋根・立て看板・印（初めは隠す）を置き、ボタンを登録する。 */
  init() {
    Layer3D.setBackground(BACKGROUND_COLOR);
    this.#mapGround = Layer3D.addImageGround({ ...MAP_POS, image: Assets.image(IMAGE.sampleMap) });
    this.#roofGround = Layer3D.addImageGround({ ...ROOF_POS, image: Assets.image(IMAGE.sampleRoof) });
    const image = Assets.image(IMAGE.samplePerson);
    this.#billboards = this.#people.map((person) => Layer3D.addBillboard({
      image,
      frame: this.#frameRect(person),
      x: person.x,
      y: person.y,
      flipped: person.flipped,
    }));
    this.#marker = Layer3D.addBillboard({
      image: Assets.image(IMAGE.sampleMarker),
      frame: { x: 0, y: 0, ...MARKER_SIZE },
      x: this.#markerPos.x,
      y: this.#markerPos.y,
    });
    this.#marker.setVisible(false);
    this.#buttons.forEach((button, i) => {
      Engine.addButton(this, { ...panelButtonRect(this.screen, i), onPress: button.press });
    });
  }

  /**
   * 人を進めて結果を立て看板へ渡し、印を置き直す（描画はしない）。
   * カメラ・不透明度の動きはエンジンが `update` の前に進める。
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
    this.#placeMarker();
  }

  /**
   * ポインタの論理座標を持ち、印を置き直す。
   * @param {{type: string, x: number, y: number}} pointer ポインタ入力。
   */
  onPointer(pointer) {
    this.#pointer = { x: pointer.x, y: pointer.y };
    this.#placeMarker();
  }

  /**
   * ui レイヤーに描く。2D で描く条件を満たすときは、3D の層を覆って同じ絵を描き、その後に文字とボタンを描く。
   * 状態は変えない。
   * @param {CanvasRenderingContext2D} ctx 描画先。
   * @param {string} layer 今描くレイヤーの名前。
   */
  draw(ctx, layer) {
    if (layer !== LAYER.ui) return;
    if (this.#draw2d && this.#canDraw2d()) drawSample2d(ctx, this.#scene2d());
    drawPanel(ctx, this.screen, {
      lines: this.#panelLines(),
      buttons: this.#buttons.map((button) => ({ label: button.label(), enabled: button.enabled() })),
    });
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
   * 2D で描けるか（正投影で、倒しておらず、カメラが止まっているとき）。
   * @returns {boolean} 描けるなら true。
   */
  #canDraw2d() {
    return !this.#perspective && !this.#tilted && !Layer3D.isCameraMoving();
  }

  /**
   * 見下ろしの寄る先の点（論理解像度の中心）へ、時間をかけてカメラを動かす。
   * @returns {void}
   */
  #moveCameraHome() {
    Layer3D.moveCamera({
      x: this.screen.width / 2,
      y: this.screen.height / 2,
      angle: HOME_ANGLE,
      zoom: HOME_ZOOM,
      duration: CAMERA_MS,
    });
  }

  /** 描き方を切り替える（2D → 3D はいつでも、3D → 2D は押せるときだけ）。 */
  #toggleDrawMode() {
    if (this.#draw2d) this.#draw2d = false;
    else if (this.#canDraw2d()) this.#draw2d = true;
  }

  /** 3D に戻して、屋根のあたりへ倒して寄る。動いている途中でもエンジンが跳ばずに向きを変える。 */
  #tilt() {
    this.#draw2d = false;
    this.#tilted = true;
    Layer3D.moveCamera({ ...TILT_TARGET, angle: TILT_ANGLE, zoom: TILT_ZOOM, duration: CAMERA_MS });
  }

  /** 見下ろしへ戻す（倒しているときだけ押せる）。 */
  #untilt() {
    if (!this.#tilted) return;
    this.#tilted = false;
    this.#moveCameraHome();
  }

  /** 屋根を薄くする・戻す。 */
  #toggleRoof() {
    this.#roofFaded = !this.#roofFaded;
    this.#roofGround.fadeTo(this.#roofFaded ? 0 : 1, ROOF_FADE_MS);
  }

  /** 手前の人（最初の足元の y が境以上の人）を隠す・見せる。 */
  #toggleFrontPeople() {
    this.#frontHidden = !this.#frontHidden;
    PEOPLE.forEach((spec, i) => {
      if (spec.y >= FRONT_PERSON_Y) this.#billboards[i].setVisible(!this.#frontHidden);
    });
  }

  /** 投影を切り替え、3D に戻してカメラを作り直す（見下ろしから始まる）。 */
  #toggleProjection() {
    this.#draw2d = false;
    this.#perspective = !this.#perspective;
    this.#tilted = false;
    if (this.#perspective) Layer3D.resetCamera({ projection: 'perspective' });
    else Layer3D.resetCamera();
  }

  /**
   * 最後のポインタの下の地面の座標を求め、印をそこへ置き直す。
   * ポインタが来ていないか、地面が映っていなければ、印を隠す。
   */
  #placeMarker() {
    this.#ground = this.#pointer === null ? null : Layer3D.groundAt(this.#pointer.x, this.#pointer.y);
    if (this.#ground === null) {
      this.#marker.setVisible(false);
      return;
    }
    this.#markerPos = { x: Math.round(this.#ground.x), y: Math.round(this.#ground.y) };
    this.#marker.setPosition(this.#markerPos.x, this.#markerPos.y);
    this.#marker.setVisible(true);
  }

  /**
   * 上の帯の文字（1行目：今の状態、2行目：ポインタの下の地面）を作る。
   * @returns {string[]} 2行の文字。
   */
  #panelLines() {
    const mode = this.#draw2d && this.#canDraw2d() ? '2D' : '3D';
    const projection = this.#perspective ? '透視投影' : '正投影';
    const line1 = `${mode} で描く｜${projection}｜${this.#cameraText()}`;
    let line2;
    if (this.#pointer === null) line2 = 'ポインタを動かすと地面の座標を出す';
    else if (this.#ground === null) line2 = '地面：映っていない';
    else line2 = `地面 (x, y) = (${this.#ground.x.toFixed(1)}, ${this.#ground.y.toFixed(1)})`;
    return [line1, line2];
  }

  /**
   * カメラの状態の文字（見下ろし／倒している途中／倒した／戻している途中）。
   * @returns {string} 文字。
   */
  #cameraText() {
    if (Layer3D.isCameraMoving()) return this.#tilted ? '倒している途中' : '戻している途中';
    return this.#tilted ? '倒した' : '見下ろし';
  }

  /**
   * 2D で描くための値を、操作の物から読んで集める（`opacity`・`visible` は読むだけ）。
   * @returns {Parameters<typeof drawSample2d>[1]} `drawSample2d` に渡す値。
   */
  #scene2d() {
    const personImage = Assets.image(IMAGE.samplePerson);
    const billboards = this.#people.map((person, i) => ({
      image: personImage,
      frame: this.#frameRect(person),
      x: person.x,
      y: person.y,
      flipped: person.flipped,
      opacity: this.#billboards[i].opacity,
      visible: this.#billboards[i].visible,
    }));
    billboards.push({
      image: Assets.image(IMAGE.sampleMarker),
      frame: { x: 0, y: 0, ...MARKER_SIZE },
      x: this.#markerPos.x,
      y: this.#markerPos.y,
      flipped: false,
      opacity: this.#marker.opacity,
      visible: this.#marker.visible,
    });
    return {
      width: this.screen.width,
      height: this.screen.height,
      background: BACKGROUND_COLOR,
      grounds: [
        { image: Assets.image(IMAGE.sampleMap), ...MAP_POS, opacity: this.#mapGround.opacity, visible: this.#mapGround.visible },
        { image: Assets.image(IMAGE.sampleRoof), ...ROOF_POS, opacity: this.#roofGround.opacity, visible: this.#roofGround.visible },
      ],
      billboards,
    };
  }
}
