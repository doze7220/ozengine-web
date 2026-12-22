/**
 * 責務: 複数の場所で使う名前（レイヤー、画像、音、キー）の値だけを持つ置き場所。ここにある値を、ほかのファイルで直書きしない。
 * 1か所でしか使わない名前、パス、色、大きさ、文言、レイヤーの順は持たない。
 * 見本だけが使う名前は範囲の目印で囲み、ファイル全体の目印は付けない。
 */

/**
 * レイヤーの名前を書く場所（要素の名前: 値）。Engine.start の layers と、シーンの draw が受け取る layer の判定に使う。
 * 奥から手前への順は、main.js の layers が決める。
 */
export const LAYER = {
  /** 最小の起動（boot 画面だけ）で使うレイヤー。 */
  main: 'main',
  /* ozengine sample: begin */
  /** 星と背景。 */
  stars: 'stars',
  /** トレイル。 */
  trail: 'trail',
  /** 機体。 */
  ship: 'ship',
  /** 風。 */
  wind: 'wind',
  /** 文字、画像、ボタン、メニュー、窓。 */
  ui: 'ui',
  /* ozengine sample: end */
};

/**
 * 画像の名前を書く場所（要素の名前: 値）。Assets.load の images のキーと、Assets.image に使う。
 * 画像のパスは、ロードする側が持つ。
 */
export const IMAGE = {
  /* ozengine sample: begin */
  /** タイトルの画像。 */
  sample: 'sample',
  /** 3D のサンプルの地図の画像（400 × 200）。 */
  sampleMap: 'sampleMap',
  /** 3D のサンプルの屋根の画像（96 × 64）。 */
  sampleRoof: 'sampleRoof',
  /** 3D のサンプルの人の画像（15 × 24 のコマが横に4枚、60 × 24）。 */
  samplePerson: 'samplePerson',
  /** 3D のサンプルのポインタの印の画像（7 × 7。先が下の端の中央）。 */
  sampleMarker: 'sampleMarker',
  /* ozengine sample: end */
};

/**
 * 音の名前を書く場所（要素の名前: 値）。Assets.load の sounds のキーと、Sound.playSe・Sound.playBgm に使う。
 * 音のパスは、ロードする側が持つ。
 */
export const SOUND = {
  /** 決定の音。鳴らすには、ロードする側の一覧（Assets.load の sounds）に書く必要がある。 */
  decide: 'decide',
  /** 窓やメニューが開く音。鳴らすには、ロードする側の一覧（Assets.load の sounds）に書く必要がある。 */
  windowOpen: 'window_open',
  /** 窓やメニューが閉じる音。鳴らすには、ロードする側の一覧（Assets.load の sounds）に書く必要がある。 */
  windowClose: 'window_close',
  /** 取り消しの音。鳴らすには、ロードする側の一覧（Assets.load の sounds）に書く必要がある。 */
  cancel: 'cancel',
  /* ozengine sample: begin */
  /** 効果音。 */
  se: 'se',
  /** BGM。 */
  bgm: 'bgm',
  /** 確かめ用の音（上がる音。ジャンプ）。 */
  sampleCheckJump: 'sample_check_jump',
  /** 確かめ用の音（下がる音。レーザー）。 */
  sampleCheckLaser: 'sample_check_laser',
  /** 確かめ用の音（ノイズの爆発）。 */
  sampleCheckExplosion: 'sample_check_explosion',
  /** 確かめ用の音（ノイズの打撃）。 */
  sampleCheckHit: 'sample_check_hit',
  /** 確かめ用の音（矩形波の3つの細さ）。 */
  sampleCheckDuty: 'sample_check_duty',
  /** 確かめ用の曲1（前奏つき）。 */
  sampleCheckTune1: 'sample_check_tune1',
  /** 確かめ用の曲2（前奏なし。切り替えの確かめ用）。 */
  sampleCheckTune2: 'sample_check_tune2',
  /* ozengine sample: end */
};

/**
 * キーの値（KeyboardEvent.code の値）を書く場所（要素の名前: 値）。
 * Engine.isKeyDown、シーンの onKeyDown、バーチャルパッドの割り当てに使う。
 */
export const KEY = {
  /** 左へ動かすキー。 */
  left: 'ArrowLeft',
  /** 右へ動かすキー。 */
  right: 'ArrowRight',
  /** ブーストのキー。 */
  boost: 'Space',
  /* ozengine sample: begin */
  /** メニューを開く・閉じるキー。 */
  menu: 'KeyP',
  /* ozengine sample: end */
};
