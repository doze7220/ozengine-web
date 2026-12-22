/**
 * 責務: 土台の開発用パネルの見本のタブ「音」の中身（確かめ用の効果音と曲を鳴らし、曲を止めるボタンの並び）。
 */
/* ozengine sample */
import { Sound } from 'oz';
import { SOUND } from '../names.js';

/** 行の間隔（部品の高さ 88 と間 12） */
const ROW_STEP = 100;
/** 領域の中の部品の左端（領域の中身の左上が原点） */
const INNER_X = 12;
/** 領域の中の1つめの部品の上端 */
const INNER_FIRST_Y = 12;
/** 領域の中の部品の右側に空ける幅（右端の 24 と、部品の左の 12 を合わせて、範囲の幅から引く） */
const INNER_MARGIN = 36;

/** 曲をクロスフェードで切り替えるときの長さ（ミリ秒） */
const CROSSFADE_MS = 1000;

/** 効果音のボタンの表（上から順。文言と、鳴らす音の名前） */
const SOUND_BUTTONS = [
  { label: '上がる音（ジャンプ）', sound: SOUND.sampleCheckJump },
  { label: '下がる音（レーザー）', sound: SOUND.sampleCheckLaser },
  { label: 'ノイズの爆発', sound: SOUND.sampleCheckExplosion },
  { label: 'ノイズの打撃', sound: SOUND.sampleCheckHit },
  { label: '矩形波の3つの細さ', sound: SOUND.sampleCheckDuty },
];

/** 曲のボタンの表（効果音のボタンの下に、上から順。文言と、押したときの操作） */
const BGM_BUTTONS = [
  { label: '曲1を流す', onPress: () => Sound.playBgm(SOUND.sampleCheckTune1) },
  { label: '曲2を流す', onPress: () => Sound.playBgm(SOUND.sampleCheckTune2) },
  { label: '曲1へクロスフェード', onPress: () => Sound.playBgm(SOUND.sampleCheckTune1, { fadeMs: CROSSFADE_MS }) },
  { label: '曲2へクロスフェード', onPress: () => Sound.playBgm(SOUND.sampleCheckTune2, { fadeMs: CROSSFADE_MS }) },
  { label: '曲を止める', onPress: () => Sound.stopBgm() },
];

/**
 * タブ「音」の中身を足す。範囲に収まらない数なので、スクロールする領域の中にボタンを縦に並べる。上が効果音、下が曲の操作。
 * @param {{ addScroll: (options: object) => { addButton: (options: object) => void } }} tab 「音」のタブのオブジェクト
 * @param {{ x: number, y: number, width: number, height: number }} rect 部品を置ける範囲
 * @returns {void}
 */
export function buildSoundTab(tab, rect) {
  const area = tab.addScroll({ ...rect });
  const buttons = [
    ...SOUND_BUTTONS.map(({ label, sound }) => ({ label, onPress: () => Sound.playSe(sound) })),
    ...BGM_BUTTONS,
  ];
  buttons.forEach((button, i) => {
    area.addButton({
      x: INNER_X,
      y: INNER_FIRST_Y + ROW_STEP * i,
      width: rect.width - INNER_MARGIN,
      label: button.label,
      onPress: button.onPress,
    });
  });
}
