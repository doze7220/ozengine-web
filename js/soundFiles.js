/**
 * 責務: 試聴ページ（sound.html）で聞ける音のファイルの一覧（表示名とパス）だけを持つ。
 */
/*
 * 【書き足す手順】データファイル（.chip.json）を足したら、下の SOUND_FILES に1行足す。
 * ブラウザはフォルダの中を並べられないので、一覧は手で書く。
 * パスは全体を文字列で書き、つないで組み立てない（新しいゲームの素材の片付けが js/ の中の assets/ の文字を探し、参照の無いファイルを消すため）。
 * 土台の4つの音の行は、同じ理由で、サンプルの目印の外に置く（目印を消しても参照が残るようにする）。
 */

/**
 * 聞けるファイルの一覧。並びは画面の上からの順。name は日本語の名前とファイル名を並べる（直しを頼むときにファイル名が分かるように）。
 * @type {ReadonlyArray<{ name: string, path: string }>}
 */
export const SOUND_FILES = [
  { name: '決定（decide）', path: './assets/sounds/decide.chip.json' },
  { name: '窓を開く（window_open）', path: './assets/sounds/window_open.chip.json' },
  { name: '窓を閉じる（window_close）', path: './assets/sounds/window_close.chip.json' },
  { name: '取り消し（cancel）', path: './assets/sounds/cancel.chip.json' },
  /* ozengine sample: begin */
  { name: '上がる音（sample_check_jump）', path: './assets/sounds/sample_check_jump.chip.json' },
  { name: '下がる音（sample_check_laser）', path: './assets/sounds/sample_check_laser.chip.json' },
  { name: 'ノイズの爆発（sample_check_explosion）', path: './assets/sounds/sample_check_explosion.chip.json' },
  { name: 'ノイズの打撃（sample_check_hit）', path: './assets/sounds/sample_check_hit.chip.json' },
  { name: '矩形波の3つの細さ（sample_check_duty）', path: './assets/sounds/sample_check_duty.chip.json' },
  /* ozengine sample: end */
];
