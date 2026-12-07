# ゲームの憲法に貼り付けるルールの文面（GAME_RULES）

## この文面の使い方（この章は貼り付けない）
*   下の囲みの中身の貼り方は `NEW_GAME_GUIDE.md` 8章を参照。
*   3D の層（`oz/three`）を使わないゲームでも、下の囲みの中を全部貼ってよい（3D の層だけに関わる部分は「3D の層を使うゲームだけ」と書いてあり、使わないゲームには新しい作業は生じない）。
*   OZ Engine を更新して、この `GAME_RULES.md` が変わったときは、貼った部分を新しい文面に差し替える。
*   フレームワーク・ビルドツールの禁止、責務定義、JSDoc などの一般的な規則は、この文面に入れていない。Step 2 の憲法の最適化で決める（`oz/ENGINE_API.md` 1章・2章を参照）。

## 貼り付ける文面

ここから貼り付け（囲みの中だけ）

````markdown
*   **前置き（エンジンとゲーム側）:** `oz/` は OZ Engine（GitHub `doze7220/ozengine-web`、ローカル `D:\ozlab\ozengine-web`）から丸ごとコピーしたエンジン本体である。以下では `oz/` を「エンジン」、`index.html`・`js/`・`assets/` を「ゲーム側」と呼ぶ。エンジンの使い方の唯一の資料は `oz/ENGINE_API.md` と分冊（`oz/ENGINE_API_UI.md`・`oz/ENGINE_API_THREE.md`）である（3D の層を使わないゲームは `oz/ENGINE_API_THREE.md` を読まなくてよい）。
*   **エンジンの編集禁止:** `oz/` の中のファイルを編集・追加・削除・移動してはならない（`oz/ENGINE_API.md`・`oz/ENGINE_API_UI.md`・`oz/ENGINE_API_THREE.md`・`oz/FINGERPRINTS.txt`・`oz/VERSION`・同梱の Three.js（`oz/three/vendor/`）も含む）。シェルのコマンドやスクリプトで書き換えることも禁止する。エンジンの更新は、発注者が `oz/` を OZ Engine のリポジトリの `oz/` で丸ごと置き換えることでだけ行う。
*   **エンジンの内部を読むことの禁止:** `oz/src/`（エンジンの内部）・`oz/three/src/`（3D の部分の内部）・`oz/three/vendor/`（同梱の Three.js）のファイルを読んではならない。ファイルを読むツールに限らず、シェルのコマンド（`cat`・`grep` など）やスクリプトで中身を表示・検索することも禁止する。エンジンについて知るには `oz/ENGINE_API.md` と分冊（`oz/ENGINE_API_UI.md`・`oz/ENGINE_API_THREE.md`）だけを読む。`oz/VERSION` と `oz/FINGERPRINTS.txt` は読んでよい。`oz/` の指紋の照合は発注者が行い、AI は実行しない。
*   **エンジンの不足への対応:** 必要な機能が `oz/ENGINE_API.md` と分冊（`oz/ENGINE_API_UI.md`・`oz/ENGINE_API_THREE.md`）に無い、または書かれたとおりに動かないときは、ゲーム側に回避策（代わりの実装、`oz/src/`・`oz/three/src/` の内部への依存、Three.js（`three`）を直接使うことなど）を書いてはならない。作業を止め、不足を RES に記録し、発注者の承認を得て OZ Engine のリポジトリの連絡票 `D:\ozlab\ozengine-web\_doc\BRIDGE_FROM_<GAMENAME>.md` に書いて伝える（書き方は OZ Engine のリポジトリの `_doc/newgame/NEW_GAME_GUIDE.md` 10章）。エンジン側で直った `oz/` に置き換わってから作業を再開する。
*   **入口の一本化:** エンジンは `import { … } from 'oz'` でだけ使う。3D の層を使うゲームだけは、3D の層を `import { Layer3D } from 'oz/three'` で使う（`oz/ENGINE_API_THREE.md` 27章）。3D の層を使わないゲームは `oz/three` を import しない。`./oz/index.js` などのパスや `oz/src/`・`oz/three/src/` を import してはならない。Three.js（import map の名前 `three`）を直接 import してはならない。
*   **基礎処理の直書き禁止:** `js/` に `requestAnimationFrame`・`addEventListener`・`getContext` を書いてはならない（ループ・入力・描画先の用意はエンジンが行う）。必要な機能がエンジンにないときは「エンジンの不足への対応」に従う。
*   **スプライトJSの手編集禁止:** `assets/sprites/` のスプライトJSのうち、OZ Vector Editor が書き出したものは手で編集してはならない（直すときはエディタで描き直して書き出し、ファイルを差し替える）。エディタで描けない絵が必要な場合に限り、REQ で明示されたときだけ、つなぎのスプライト（既定の export で `draw(ctx)` を持つ形。`oz/ENGINE_API.md` 23章）を手で書いてよい。エディタで描けるようになったら書き出しファイルに差し替える。
*   **ロジックと描画の分離:** `update` などの更新処理の中で描画してはならない。`draw` の中で状態を変更してはならない。
*   **時間の受け渡し:** 経過時間は、エンジンが渡す `update(dt)` の `dt` と `draw` の `time` だけを使う。ゲーム側で `performance.now()`・`Date.now()` などで時間を取って動きに使ってはならない。
*   **Canvas 状態の保護:** `ctx` の状態を変更する描画処理は、`ctx.save()` と `ctx.restore()` を対で使い、変更を外に漏らしてはならない。
*   **グローバル汚染の禁止:** `window` にプロパティを追加してはならない。すべてのオブジェクトはモジュールの中に閉じ込める。ただし、同梱の Three.js が自ら置く `window.__THREE__` は対象外とする（3D の層を使うゲームで `oz/three` を読み込むと置かれる。ゲーム側からは使わない・書き換えない）。
````

ここまで
