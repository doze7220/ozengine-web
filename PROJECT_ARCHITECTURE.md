# PROJECT_ARCHITECTURE.md
## OZ Engine 入口の地図

本資料は、AIが本プロジェクトのソースを読み始めるための入口の地図である。どのファイルが何を担うか・関数の中身・ファイルをまたぐ決まり・複数のファイルに書き足す手順は、すべてソースに書いてあり、ソースを直接読む。
* **書くのは次の3つだけ**：1章「層の地図」（フォルダごとの責務を1行ずつと、import・呼び出ししてよい向き）、2章「責務の持ち主」（1か所に置かないと壊れる概念と、その持ち主のファイル）、3章「ソースの引き方」（ソースのどこに何が書いてあるかの約束と、ソースに置き場のないプロジェクト全体の約束）。
* **大きさの目安は 5,000 字まで**（分冊はそれぞれ。この冒頭の記載方針と注記を除き、1章からの本文で数える）。これを超えるのは、ソースに書くべきものが混ざっている印である。超えたら、まずソースへ移す。
* **分冊**：ソースへ移しても 5,000 字を超えるなら、領域（表示・音・保存など、一緒に読むことの多い範囲）を大見出しにして、大見出しごとに分冊（本資料と同じ場所の `PROJECT_ARCHITECTURE_<領域>.md`）に分ける。本資料には、大見出しの一覧（領域名・分冊のパス・1行の説明）と、領域をまたぐ層の地図・責務の持ち主だけを残す。分冊も本資料と同じ3章立て・同じ方針で書く。読む側は、作業に関係する領域の分冊だけを読む。
* **ソースに書くもの**（本資料には書かない）：ファイルの責務（各ファイルの先頭の責務定義）、関数・型の中身と使い方（ドキュメントコメント）、「ここだけで求める」「ほかで数え直さない」「この順に呼ぶ」のようなファイルをまたぐ決まりの中身と理由（その決まりを守る側の関数・型のドキュメントコメント）、複数のファイルに書き足す手順（その種類の一覧・表を持つファイルの先頭のコメント）。
* **経緯は書かない**：どのPhaseで足した・変えたか、まだ変えていないこと、旧称、予定（〜で作る・〜で直す）、DIR・REQ・RES への参照は書かない。今の形だけを書く。いつ・なぜ変えたかは DIR・REQ・RES と git の履歴で辿れる。
* **重複させない**：同じ事実は1か所にだけ書く。ソースに書いてあることは、本資料に書かない。

※ `_log/dir/` は本資料に記載しない（DIRは実装AIに直接読ませない設計のため。`_doc/PROJECT_PHASE_TRANSITION_CLEANUP.md` 4章参照）。

---

### 1. 層の地図
AIは新規にファイルを作成、あるいはログを記録する際、必ずこの構造に準拠すること。ファイル単位の責務は各ファイルの先頭の責務定義を正とし、ここには書かない。

```
ozengine-web/
├── index.html              # 起動ページ
├── three.html              # 3D の層のサンプルページ
├── sound.html              # 音の試聴ページ
├── oz/                     # エンジン本体（ゲームへ丸ごとコピーされる単位）
│   ├── index.js
│   ├── sound.js            # 音だけを使うプロジェクトの入口
│   ├── README.md           # oz/ の入口の資料
│   ├── SETUP.md            # 導入と更新の手順（導入・更新・3D や試聴ページの使い始めのときだけ読む）
│   ├── CHECK.md            # 決まりの検査の表の書き方（表を作る・直すときだけ読む）
│   ├── ENGINE_API.md
│   ├── ENGINE_API_UI.md
│   ├── ENGINE_API_THREE.md
│   ├── VERSION
│   ├── FINGERPRINTS.txt    # oz/ の各ファイルの指紋の一覧
│   ├── src/
│   ├── tools/              # 決まりの検査の共通の部分とエンジンの標準の決まり（Node.js で実行し、ブラウザでは読まない）
│   └── three/              # 3D の層（使うゲームだけが oz/three で import する）
│       ├── index.js
│       ├── src/
│       └── vendor/         # 同梱した Three.js（手で編集しない）
├── js/                     # アプリのコード（ゲームの土台）
│   ├── main.js
│   ├── main3d.js           # 3D のサンプルページの入口
│   ├── mainSound.js        # 試聴ページの入口
│   ├── names.js
│   ├── scenes/             # シーンごとの進行と effect/・entities/ の呼び出し、ui レイヤーの画面構成（文字、画像、ボタン、暗幕）、スプライトの配置（位置と回転の設定と draw の呼び出し）、3D の層の背景・地面・立て看板の配置とカメラ・見え方の操作。細かい動きや描画の実装（機体の動き、星・トレイル・風の描画）は書かない
│   ├── ui/                 # バーチャルパッドの定義と、画像の読み込み・描画
│   ├── effect/             # 星、トレイルなどの演出の更新と描画
│   └── entities/           # 位置や状態の保持、動きの更新、自動操縦（描画しない）
├── assets/                 # 素材
│   ├── icon/               # WEBアイコン
│   ├── sprites/            # スプライトJS
│   ├── images/             # vpad/ はバーチャルパッドの既定の画像
│   └── sounds/
├── test/                   # 自動テスト（oz/ の外に置く）
├── tools/                  # check.mjs は土台の検査（ゲームに写す）。ほかはこのリポジトリだけで使う
├── _doc/                   # 発注者・設計AI用の資料
│   └── newgame/            # 土台を写して新しいゲームを作るときの手順書
├── _log/                   # 作業の指示書と記録（憲法4章）
├── CLAUDE.md
├── PROJECT_ARCHITECTURE.md
├── PROJECT_CONSTITUTION.md
└── README.md
```

* 依存の向きは次のとおりで、逆向きの import を禁止する。
  * 利用側の `js/` → `oz/index.js` と `oz/three/index.js`。
  * `oz/three/index.js` → `oz/three/src/`。`oz/three/src/` → Three.js（import map の名前 `three`）と `oz/src/Layer3DSlot.js` だけ。エンジン本体（`oz/index.js`・`oz/sound.js`・`oz/src/`）は `oz/three/` を import しない。
  * `oz/sound.js` → `oz/src/Assets.js`・`oz/src/Sound.js` だけ。
  * `oz/src/` のうち `Engine`・UI 部品（`Ui*.js`）・音源（`Chip*.js`）・`Assets` のほかは、他のエンジンモジュールを import しない。UI 部品と音源は、それぞれのファイルどうしだけを import する。例外: `Assets` → `Sound`・`Chip*.js`。
  * `test/` → `oz/src/`・`oz/three/src/`（相対パスで直接 import し、入口は import しない）と `oz/tools/`・`tools/`。`oz/`・`js/`・`assets/`・ルートの HTML は `test/`・`tools/` を参照しない。
  * `tools/` → `tools/`・`oz/tools/`・`node:*`。`oz/src/`・`js/` は import しない（文字として読むだけ）。
  * `oz/tools/` → `oz/tools/` と `node:*` だけ。`oz/index.js`・`oz/sound.js`・`oz/src/`・`oz/three/`・`js/`・ルートの HTML は `oz/tools/` を参照しない。
* **エンジンに入れないもの**：スプライトの描画処理、アニメーション、2D のカメラ、ゲームの物どうしの当たり判定（衝突）、物理、パーティクル、Entity基底クラス、遷移演出。どこまでを含むかと例外は `oz/index.js` のコメントにある。

---

### 2. 責務の持ち主
どのファイルにも書けてしまいそうで、かつ1か所に置かないと壊れる概念だけを、1行ずつ挙げる（例：乱数・入力・当たり判定・ダメージの計算・時刻・保存・音を鳴らすきっかけ・画面の配置の値）。置き場が1つしか考えられないもの（特定の敵の行動、特定の画面の描き方など）は挙げない。迷ったら挙げず、散らばりが実際に起きたら挙げる。
ここに挙げた概念を、持ち主の外で書いてはならない（監査で責務違反として扱う）。理由と細かい決まりは、持ち主のファイルの先頭とドキュメントコメントに書く。`test/` はこの章の対象外（理由は `tools/checkRepo.mjs` の先頭のコメント）。

* `localStorage` の読み書き → `oz/src/Storage.js` だけ（ほかで `localStorage` を使わない）
* `AudioContext` の作成と再開 → `oz/src/Sound.js` だけ（ほかで `AudioContext` を作らず、`resume()` を呼ばない）
* 名前（レイヤー・画像・音・キー）の値 → `js/names.js` だけ（そこにある値を、ほかで直書きしない）
* 開発モードの判定（URL の `?debug`） → `js/main.js` だけ（ほかで URL を読まない。ほかは `Engine.debug` を読む）
* 保存（`Storage` の呼び出し）と、音量・ミュートの `Sound` への書き込み → `js/scenes/soundSettings.js` だけ（ほかで `Storage` を呼ばず、`Sound` の音量に代入しない。例外: 試聴ページの音量は `js/scenes/soundTestWindow.js`）

---

### 3. ソースの引き方
* **ファイルの一覧と責務**：各ソースファイルの先頭の責務定義（3行以内）を並べて読む。例（リポジトリのルートで Git Bash）：`for f in $(git ls-files 'oz/*.js' 'js/*.js' 'test/*.js' 'tools/*.mjs' 'oz/tools/*.mjs' ':(glob)*.html' | grep -v '^oz/three/vendor/'); do echo "== $f"; awk '{print} /\*\/|-->/||NR==5{exit}' "$f"; done`
* **複数のファイルに書き足す手順**：その種類の一覧・表を持つファイルの先頭のコメントにある。
* `assets/sprites/ship.js` は OZ Vector Editor の書き出しファイル（生成物）で、先頭の責務定義を持たない。
* `oz/three/vendor/` は同梱した Three.js で、先頭の責務定義を持たない。
* エンジンの使い方は、入口の `oz/README.md` から `oz/ENGINE_API.md` と分冊（`oz/ENGINE_API_UI.md`。UI 部品の26章。`oz/ENGINE_API_THREE.md`。3D の層の27章）へ辿る。利用側（`js/`）の実装で参照してよいエンジンの資料は `oz/README.md` とこの3つだけである（憲法3章）。
* **自動テスト（`test/`）と `tools/` の実行環境**：`package.json` は作らず、Node.js の標準モジュールだけを使う（npm パッケージは使わない）。
* **決まりの検査**：検査する決まりの表は `tools/check.mjs` と `tools/checkRepo.mjs` にある（役割は各ファイルの先頭）。層の地図・責務の持ち主・憲法3章を変えたときに直す所は、各表のファイルの先頭のコメントにある。
* **自動テスト（`test/`）の名前・置き場・確かめ方**：`tools/checkRepo.mjs` の表の `TEST_PLACEMENT` のコメントにある。
