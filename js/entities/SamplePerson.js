/**
 * 責務: 3D のサンプルの人1人の位置・コマの番号・反転の保持と、時間ごとの動き（コマ送り・反転・歩き）の更新。
 * 描画も 3D の層の操作もしない。
 */
/* ozengine sample */

/**
 * @typedef {Object} WalkSpec 歩きの設定。
 * @property {number} minX 往復の左端（地図の x。整数）。
 * @property {number} maxX 往復の右端（地図の x。整数）。
 * @property {number} stepMs 1 単位歩く間隔（ミリ秒）。
 */

/**
 * @typedef {Object} SamplePersonSpec 人の設定。
 * @property {number} x 足元の x（地図の座標。整数）。
 * @property {number} y 足元の y（地図の座標。整数）。
 * @property {number} frameCount コマの数（コマ送りの周期）。
 * @property {number} [frameMs] コマ送りの間隔（ミリ秒）。省略か 0 ならコマ送りしない。
 * @property {number} [flipMs] 左右を反転する間隔（ミリ秒）。省略か 0 なら反転しない。
 * @property {WalkSpec} [walk] 歩きの設定。省略なら歩かない（歩くときの反転は向きに合わせる）。
 */

/** 3D のサンプルの人。位置は常に整数で、更新は時間（ミリ秒）の積算だけで進む。 */
export class SamplePerson {
  /** コマ送りの積算（ミリ秒）。 */
  #frameAcc = 0;

  /** 反転の積算（ミリ秒）。 */
  #flipAcc = 0;

  /** 歩きの積算（ミリ秒）。 */
  #walkAcc = 0;

  /** 歩く向き（1 = 右、-1 = 左）。 */
  #direction = 1;

  /**
   * @param {SamplePersonSpec} spec 人の設定。
   */
  constructor(spec) {
    /** @type {number} 足元の x（地図の座標。整数）。 */
    this.x = spec.x;
    /** @type {number} 足元の y（地図の座標。整数）。 */
    this.y = spec.y;
    /** @type {number} 今のコマの番号（0 から）。 */
    this.frame = 0;
    /** @type {boolean} 左右を反転しているか。 */
    this.flipped = false;
    /** @type {number} コマの数。 */
    this.frameCount = spec.frameCount;
    /** @type {number} コマ送りの間隔（ミリ秒。0 ならしない）。 */
    this.frameMs = spec.frameMs ?? 0;
    /** @type {number} 反転の間隔（ミリ秒。0 ならしない）。 */
    this.flipMs = spec.flipMs ?? 0;
    /** @type {WalkSpec | null} 歩きの設定。 */
    this.walk = spec.walk ?? null;
  }

  /**
   * 時間を進めて、コマ・反転・位置を更新する。描画はしない。
   * @param {number} dt 経過時間（ミリ秒）。
   * @returns {void}
   */
  update(dt) {
    if (this.frameMs > 0) {
      this.#frameAcc += dt;
      while (this.#frameAcc >= this.frameMs) {
        this.#frameAcc -= this.frameMs;
        this.frame = (this.frame + 1) % this.frameCount;
      }
    }
    if (this.flipMs > 0) {
      this.#flipAcc += dt;
      while (this.#flipAcc >= this.flipMs) {
        this.#flipAcc -= this.flipMs;
        this.flipped = !this.flipped;
      }
    }
    if (this.walk) this.#updateWalk(dt, this.walk);
  }

  /**
   * 1 単位ずつ歩き、端で向きを変える。向きに合わせて反転する（右向き = 反転なし）。
   * @param {number} dt 経過時間（ミリ秒）。
   * @param {WalkSpec} walk 歩きの設定。
   * @returns {void}
   */
  #updateWalk(dt, walk) {
    this.#walkAcc += dt;
    while (this.#walkAcc >= walk.stepMs) {
      this.#walkAcc -= walk.stepMs;
      this.x += this.#direction;
      if (this.x >= walk.maxX) this.#direction = -1;
      else if (this.x <= walk.minX) this.#direction = 1;
    }
    this.flipped = this.#direction < 0;
  }
}
