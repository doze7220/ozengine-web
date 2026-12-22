/**
 * 責務: 土台のプレイ中メニューの項目（閉じる、開発用パネル（開発モードのときだけ）、設定、タイトルに戻る）の定義と表示。
 * メニューの開閉と「タイトルに戻る」の効果音も鳴らす。
 */
/* ozengine sample */
import { Engine, Sound } from 'oz';
import { LAYER, SOUND, KEY } from '../names.js';
import { openMenu, closeMenu } from './MenuScene.js';
import { resetSlow } from './slow.js';
import { openPlayDevPanel } from './playDevPanel.js';
import { openSettings } from './settingsWindow.js';

/** メニューを描くレイヤー名 */
const MENU_LAYER = LAYER.ui;
/** 「閉じる」の項目を選ぶキー */
const CLOSE_KEY = KEY.menu;

/**
 * プレイ中のメニューを開く。項目は「閉じる」「開発用パネル」「設定」「タイトルに戻る」の4つ（開発モードでないときは「開発用パネル」を除く3つ）。
 * 「開発用パネル」「設定」はメニューを閉じてから窓を開く（窓を閉じるとプレイ画面に戻る）。
 * 開くときに SOUND.windowOpen、「閉じる」で SOUND.windowClose、「タイトルに戻る」で SOUND.decide を鳴らす。
 * 「開発用パネル」「設定」の項目はここでは鳴らさず、開く窓の音（SOUND.windowOpen）だけにする（音が重ならないように）。
 * @param {{ width: number, height: number }} screen 解像度（開発用パネルの「画面の大きさ」の表示にも渡す）
 * @param {() => void} backToTitle タイトルへ切り替える処理（引数なし）。「タイトルに戻る」で等速に戻した後に呼ぶ
 * @returns {void}
 */
export function openPlayMenu(screen, backToTitle) {
  Sound.playSe(SOUND.windowOpen);
  openMenu({
    screen,
    layer: MENU_LAYER,
    items: [
      {
        label: '閉じる',
        key: CLOSE_KEY,
        onSelect: () => {
          Sound.playSe(SOUND.windowClose);
          closeMenu();
        },
      },
      ...(Engine.debug
        ? [
            {
              label: '開発用パネル',
              onSelect: () => {
                closeMenu();
                openPlayDevPanel(screen);
              },
            },
          ]
        : []),
      {
        label: '設定',
        onSelect: () => {
          closeMenu();
          openSettings();
        },
      },
      {
        label: 'タイトルに戻る',
        onSelect: () => {
          Sound.playSe(SOUND.decide);
          resetSlow();
          backToTitle();
        },
      },
    ],
  });
}
