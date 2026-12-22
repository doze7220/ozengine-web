/**
 * 責務: 土台の開発用パネルの見本のタブ「音」の中身（確かめ用の効果音を鳴らすボタンの並び）。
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

/** ボタンの表（上から順。文言と、鳴らす音の名前） */
const SOUND_BUTTONS = [
  { label: '上がる音（ジャンプ）', sound: SOUND.sampleCheckJump },
  { label: '下がる音（レーザー）', sound: SOUND.sampleCheckLaser },
  { label: 'ノイズの爆発', sound: SOUND.sampleCheckExplosion },
  { label: 'ノイズの打撃', sound: SOUND.sampleCheckHit },
  { label: '矩形波の3つの細さ', sound: SOUND.sampleCheckDuty },
];

/**
 * タブ「音」の中身を足す。範囲に収まらない数なので、スクロールする領域の中にボタンを縦に並べる。押すとその効果音が鳴る。
 * @param {{ addScroll: (options: object) => { addButton: (options: object) => void } }} tab 「音」のタブのオブジェクト
 * @param {{ x: number, y: number, width: number, height: number }} rect 部品を置ける範囲
 * @returns {void}
 */
export function buildSoundTab(tab, rect) {
  const area = tab.addScroll({ ...rect });
  SOUND_BUTTONS.forEach((button, i) => {
    area.addButton({
      x: INNER_X,
      y: INNER_FIRST_Y + ROW_STEP * i,
      width: rect.width - INNER_MARGIN,
      label: button.label,
      onPress: () => Sound.playSe(button.sound),
    });
  });
}
