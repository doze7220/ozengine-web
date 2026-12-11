# OZ Engine

HTML+JS 製ゲームの基礎機能（時間管理、レイヤー、入力、シーン、アセットなど）を提供する、一人開発向けのエンジンです。ゲーム側はルートの `oz/` を触らず、`oz/README.md`（エンジンの資料の入口）から読み、`oz/ENGINE_API.md` と分冊（`oz/ENGINE_API_UI.md`・`oz/ENGINE_API_THREE.md`）を見て開発します。ブラウザの Canvas 2D と Vanilla JS（ES Modules）で動き、3D の層を使うときは WebGL 2（`oz/three/vendor/` に同梱の Three.js）も使います。ビルドは不要です。実行には静的サーバを使います。

---

## 開発の進め方
本リポジトリは、Claude Code を用いた DIR/REQ/RES 駆動の AI 開発ワークフロー（OZFrameWorks AI駆動開発メソッド）で開発している。発注者（人間）向けの見取り図と操作手順は `_doc/PROJECT_README.md` を参照。

## 同梱しているもの
`oz/three/vendor/` の Three.js（r187）は three.js authors の著作物で、MIT ライセンスで配布されています。ライセンスの全文は `oz/three/vendor/LICENSE` にあります。
