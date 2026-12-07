# OZ Engine API（3D の層）

`oz/ENGINE_API.md` の分冊で、27章（3D の層）だけを持つ。1〜25章は `oz/ENGINE_API.md`、26章は `oz/ENGINE_API_UI.md` にある。2D だけのゲーム（`oz/three` を import しないゲーム）は、この分冊を読まなくてよい。

## 27. 3D の層

Three.js（r187。`oz/three/vendor/` に同梱）が描く canvas を1枚、2D の canvas の下に重ねられる。3D の層は1枚だけで、2D の API（シーンの `draw`・`layers` など）とは別である。UI と2D の絵は、今までどおり 2D の層に描く。3D の層は 2D のすべてのレイヤー（10章）の奥に描かれ、2D が描かない部分から見える。

```js
import { Layer3D } from 'oz/three';
```

| 操作 | 使える時期 | 内容 |
| --- | --- | --- |
| `Layer3D.attach(canvas)` | `Engine.start` の前に1回 | 3D の canvas（canvas 要素）を渡す |
| `Layer3D.setBackground(color)` | `Engine.start` の後（最初のシーンの `init` の中でもよい） | 背景色（地面の外に見える色）。呼ばないときは `'#000000'` |
| `Layer3D.addGround({ x, y, width, height, color })` | 同上 | 単色の地面を1枚足す。戻り値はない |
| `Layer3D.addImageGround({ x, y, image })` | 同上 | 画像の地面を1枚足す。戻り値はない |
| `Layer3D.addBillboard({ image, frame, x, y, flipped })` | 同上 | 立て看板を1枚足す。戻り値は立て看板の操作のための物（`billboard`） |
| `billboard.setFrame({ x, y, width, height })` | `addBillboard` の後 | コマを切り替える。戻り値はない |
| `billboard.setFlipped(flipped)` | 同上 | 左右を反転する（`true`）・元に戻す（`false`）。戻り値はない |
| `billboard.setPosition(x, y)` | 同上 | 足元の位置を変える（地図の座標）。戻り値はない |

`billboard` は `addBillboard` の戻り値で、「立て看板」の節に使い方を書く。

色は `'#rgb'` か `'#rrggbb'` の文字列で指定する。

### import で 3D の層が登録される

`oz/three` を import した時点で、3D の層がエンジンに登録され、`Engine.start` が 3D の canvas を求めるようになる。import しないゲームでは、Three.js も 3D の部分のファイルも読み込まれず、今までと同じに動く。`oz/three` は、静的な import（ファイルの先頭の `import ... from 'oz/three'`）で、`Engine.start` より前に読み込む。`Engine.start` の後に読み込む（動的 import など）とエラーになる。

### import map

3D の部分は Three.js を名前 `three` で import するので、ページの import map に `oz/three` と `three` の2行が要る。

```html
<script type="importmap">
  { "imports": { "oz": "./oz/index.js", "oz/three": "./oz/three/index.js", "three": "./oz/three/vendor/three.module.js", "assets/": "./assets/" } }
</script>
```

`three` の行が無いと、ブラウザが `three` を解決できないエラーを出す（黙って 2D だけにはならない）。利用側から `three` を直接 import してはならない（使うのは `oz/three` だけ）。

### ページの書き方

canvas を2枚置く。2枚を包む要素に `display: grid` を当て、2枚とも `grid-area: 1 / 1` にして重ねる。3D の canvas を先に書く（後に書いた 2D の canvas が上に重なる）。2章の例との差分は、`.stage` の CSS と、canvas が2枚になる点である。

```html
<style>
  html, body {
    margin: 0; height: 100%; background: #000; overflow: hidden;
    touch-action: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none;
  }
  body { display: flex; align-items: center; justify-content: center; }
  canvas { display: block; }
  .stage { display: grid; }
  .stage > canvas { grid-area: 1 / 1; }
</style>
...
<body>
  <div class="stage">
    <canvas id="canvas3d"></canvas>
    <canvas id="canvas2d"></canvas>
  </div>
  <script type="module" src="./js/main.js"></script>
</body>
```

* 2枚の canvas の表示の大きさ・画素数は、エンジンが同じ値を当てる。CSS で大きさを指定しない。
* 入力（ポインタ）は 2D の canvas だけで受ける（16章）。2D の canvas が 3D の canvas をちょうど覆うので、3D の canvas にポインタは届かない。

### 3D の canvas の渡し方と最小の起動例

`Layer3D.attach(canvas)` を `Engine.start` の前に1回呼ぶ。`Engine.start` に 3D の引数はない。最初のシーンの `init` の中でも `setBackground`・`addGround` を使える。

```js
import { Engine, Scene } from 'oz';
import { Layer3D } from 'oz/three';

class GameScene extends Scene {
  init() {
    Layer3D.setBackground('#1c2838');
    Layer3D.addGround({ x: 120, y: 65, width: 240, height: 140, color: '#3f7d4a' });
  }
}

Layer3D.attach(document.querySelector('#canvas3d'));
Engine.start({
  canvas: document.querySelector('#canvas2d'),
  width: 480,
  height: 270,
  layers: ['ui'],
  scene: new GameScene(),
});
```

### 背景色

`Layer3D.setBackground(color)` は、地面に覆われない部分に見える色を決める。呼ばないときは `'#000000'`。何度呼んでもよく、最後に呼んだ色になる。

### 描画先と拡大（にじみ止め）

3D の層は、論理解像度ちょうどの大きさの描画先に描かれ、その結果が canvas の画素数いっぱいに、最も近い画素で拡大されて写る（なめらかに補間しないので、にじまない）。

* 描画先の 1 画素は、論理解像度の 1 単位（地図の 1 単位）に当たる。論理解像度が整数でないときは、描画先の大きさを四捨五入する（1 単位 = 描画先の 1 画素になるのは整数のとき）ので、論理解像度は整数にすることを勧める。
* ドット絵には `integerScale: true`（3章・4章）を勧める。1倍が収まる限り、canvas の画素数が論理解像度の整数倍になり、描画先の 1 画素が canvas の n × n 画素になる（1倍も収まらないときは、4章のとおり既定の収め方に戻る）。`integerScale` を指定しないときも同じ仕組みで描くが、倍率が整数でないと画素の大きさが不揃いになる。
* 描画先の大きさは論理解像度だけで決まり、ウィンドウの大きさには左右されない。

### 色

3D の層の色は、Canvas 2D と同じ値で描かれる。

* 色は `'#rgb'`・`'#rrggbb'` の形で指定し、その値のまま描かれる（2D の `fillStyle` に同じ文字列を指定したときと同じ値になる）。背景色（`setBackground`）と単色の地面（`addGround`）が対象である。
* 色の値は線形に直さず、そのまま混ぜる（Canvas 2D と同じ）。半透明の重なりは、Canvas 2D の通常の重ね方（source-over）と同じ式で混ぜる。
* 半透明の画素の重なりの結果は、ブラウザの丸めの違いで値が 1 ほどずれることがある。不透明の色の値は一致する。

### 単色の地面と地図の座標

`Layer3D.addGround({ x, y, width, height, color })` は、単色の長方形の地面を1枚足す。

* `x`・`y`：地面の左上（地図の座標。有限の数値）。`width`・`height`：大きさ（正の有限数）。
* 地図の座標は 2D の論理座標と同じ（x は右、y は下）。
* 光の当たらない単色である（陰影はつかない）。
* 地面は置いた順で重なり、後から置いた地面が上になる。重なった部分はちらつかない。
* 地面を取り除く・動かす操作はない。

### 画像の地面

`Layer3D.addImageGround({ x, y, image })` は、画像を貼った地面を1枚足す。

* `x`・`y`：画像の左上（地図の座標。有限の数値）。`image`：`Assets.image(名前)`（20章）が返す画像（`width`・`height` が 1 以上の整数のもの）。
* 画像の 1 画素 = 地図の 1 単位。地面は (x, y) から幅 `image.width`・高さ `image.height` の範囲を覆う。画像の一部の範囲や拡大縮小の指定はない。
* 画像は最も近い画素で貼られ（補間しない）、色の値は画像のまま使われる。色の情報（ICC プロファイル・gAMA など）を埋め込まない PNG を勧める（3D の層は画像の色の情報で変換しないが、Canvas 2D は変換するため、埋め込むと 2D と色がずれる）。
* 読み込みに失敗した画像（透明な 1 × 1）は、そのまま透明な 1 × 1 の地面になる（エラーにならない）。
* 同じ画像（`Assets.image` が返す同じもの）を何度置いても、画像は GPU に1回だけ送られる。
* 単色の地面と同じく、置いた順で重なる（後から置いた方が上。単色と画像が混ざっても同じ）。半透明・透明の部分では、後ろの地面が見える。
* 取り除く・動かす操作はない。

### テクスチャの大きさの上限

画像の幅か高さが、端末の扱えるテクスチャの上限（端末で違う。多くは 4096 以上）を超えると、`addImageGround` と `addBillboard` はエラーを投げる（黙って縮めない）。大きな地図は、複数の画像に分けて並べて置く。

### 立て看板

`Layer3D.addBillboard({ image, frame, x, y, flipped })` は、画像のコマ1枚を立て看板として足し、操作のための物 `billboard` を返す。

* `image`：`Assets.image(名前)`（20章）が返す画像（`width`・`height` が 1 以上の整数のもの）。
* `frame`：画像の中のコマ `{ x, y, width, height }`（左上と大きさ。`x`・`y` は 0 以上の整数、`width`・`height` は 1 以上の整数）。渡したオブジェクトは写されるので、後から書き換えても影響しない。
* `x`・`y`：足元（地図の座標。有限の数値）。`flipped`：左右の反転（省略可。`true` か `false`。既定は `false`）。
* 画像の 1 画素 = 地図の 1 単位の大きさで立つ。足元の換算は次の式で、コマの左上は地図の (left, top)、大きさは `width` × `height` になる（足元はコマの下端の中央。幅が奇数のときは中央の画素の左下の角）。

```js
const left = x - Math.floor(width / 2);
const top = y - height;
```

* 立て看板は常にカメラのほうを向く（カメラの面に平行に立つ）。既定のカメラ（真上から）では、コマは 2D で同じ位置に描いたときと同じ向きで見える。
* 反転すると、コマが占める範囲は変わらず、中の絵だけが左右入れ替わる。
* コマのうち画像の外にはみ出した部分は描かれず、エラーにもならない（Canvas 2D の `drawImage` が元の範囲を画像に切り詰めるのと同じ）。描く部分がまったく無いコマは何も見えない。読み込みに失敗した画像（透明な 1 × 1）でもエラーにならない。コマの指定の書き間違い（画像より大きい範囲）はエラーで気づけないので、見えないときは `frame` を確かめる。
* 同じ画像（`Assets.image` が返す同じもの）の立て看板は、同じテクスチャを共有する（立て看板ごとに画像を送らない）。画像の色・補間・上限は「画像の地面」「テクスチャの大きさの上限」と同じ（`addBillboard` を呼んだその場で上限を確かめる）。
* `billboard` の操作は、どれも結果が次の描画から反映され、戻り値はない。引数が正しくなければ `Error` を投げる。
  * `billboard.setFrame({ x, y, width, height })`：コマを切り替える（同じ画像の別の範囲。`frame` と同じ条件）。
  * `billboard.setFlipped(flipped)`：`true` で反転、`false` で元に戻す。
  * `billboard.setPosition(x, y)`：足元の位置を変える（地図の座標。有限の数値）。
* 立て看板を取り除く・隠す・薄くする操作はない。コマ送りの時間（いつ `setFrame` を呼ぶか）はゲームが決める。

```js
const person = Layer3D.addBillboard({
  image: Assets.image(IMAGE.person), frame: { x: 0, y: 0, width: 15, height: 24 }, x: 120, y: 120,
});
// 毎フレームの update の中で
person.setFrame({ x: 15 * frameIndex, y: 0, width: 15, height: 24 });
person.setFlipped(facingLeft);
person.setPosition(px, py);
```

### 描く順

3D の層の物は、深さではなく、次の決まった順だけで重なる（前の物の上に、後の物を描く）。

1. 地面（単色・画像）：置いた順（後から置いた方が上）。
2. 立て看板：地面のすべての後に、次の順で描く。
   * カメラから遠い方が先（近い方が手前）。
   * 近さが同じなら、足元の地図の y が小さい方が先（y が大きい方が手前）。真上からの見下ろしでは、どの立て看板も近さが同じなので、y の小さい順になる。
   * y も同じなら、置いた順で後の方が手前。

* 立て看板は地面の後に描くので、地面と同じ高さでも地面に隠れず、ちらつかない。
* 透明・半透明の部分の後ろにある物（地面・奥の立て看板）は見え、半透明どうしも描く順のとおりに重なる。
* カメラからの近さは 1/1000 単位に丸めて比べる。

### 2D の層で同じ絵を描く

3D の層と同じ絵を 2D の層に描くには、`ctx.imageSmoothingEnabled = false` にして、3D の層に置いたのと同じ位置・同じ順で描く。

```js
ctx.save();
ctx.imageSmoothingEnabled = false;
// 画像の地面（addImageGround({ x, y, image }) と同じ位置）
ctx.drawImage(Assets.image(IMAGE.map), x, y);
// 立て看板（addBillboard({ image, frame, x: footX, y: footY, flipped }) と同じ位置。frame の (fx, fy, w, h)）
const left = footX - Math.floor(w / 2);
const top = footY - h;
const image = Assets.image(IMAGE.person);
if (!flipped) {
  ctx.drawImage(image, fx, fy, w, h, left, top, w, h);
} else {
  ctx.save();
  ctx.translate(left + w, top);
  ctx.scale(-1, 1);
  ctx.drawImage(image, fx, fy, w, h, 0, 0, w, h);
  ctx.restore();
}
ctx.restore();
```

* 描く順は「描く順」の節と同じにする。地面は置いた順に、その後に立て看板を y の小さい順（同じ y は置いた順）に描く（真上からの場合）。
* 次の条件がすべて揃うとき、3D の層の絵は 2D に同じに描いたものと位置・色が画素単位で一致する（不透明の画素。半透明の画素は値が 1 ほどずれることがある）。
  * 既定のカメラ（真上から。カメラを変える操作はない）、論理解像度が整数。
  * `integerScale: true` で、1倍が収まる画面であること（1倍も収まらないときは既定の収め方に戻り、一致しない。「描画先と拡大」の節と 4章）。
  * 地面・立て看板の座標が整数（コマは整数で指定する）。
* 座標が整数でないとき、`integerScale` を指定しないとき、1倍も収まらない画面では、表示はされるが一致は約束しない。

### 座標の対応と既定のカメラ

地図の座標 (x, y) は、3D の座標 (X, Y, Z) = (x, 0, y) に対応する。地面は高さ Y = 0 の平面にあり、3D の上向きは +Y である。

既定のカメラは、正投影で、地図を真上から見て、論理解像度の全体をちょうど写す。画面の右が地図の x の増える向き、画面の下が地図の y の増える向きである。このため、2D の (x, y) と地面の (x, y) は同じ位置に見える（2D の枠を地面にそろえて描ける）。カメラを変える操作はない。

### 表示の大きさ

2枚の canvas に同じ表示の大きさと画素数をエンジンが当て、ウィンドウの大きさに追従する（4章）。`integerScale`（3章・4章）は 2D と 3D の両方に効く。3D の描画のアンチエイリアスは使わない。

### 1フレームの中で描かれる順

入力の配信 → 更新 → 3D の層 → 2D の各レイヤー（10章）→ FPS の表示。3D の層の描画で起きた例外は、シーンのメソッドの例外と同じくループを止める（15章）。

### エラー

| 起きる場所 | 文 |
| --- | --- |
| `Layer3D.attach` | `[oz] Layer3D.attach: canvas (canvas 要素) が渡されていません` |
| 同上 | `[oz] Layer3D.attach: すでに canvas を渡しています` |
| 同上 | `[oz] Layer3D.attach: Engine.start の後には使えません` |
| `setBackground`・`addGround`・`addImageGround`・`addBillboard` を `Engine.start` の前に呼ぶ | `[oz] Layer3D.<操作名>: Engine.start の前には使えません` |
| 色が `'#rgb'`・`'#rrggbb'` の形でない | `[oz] Layer3D.<操作名>: color は '#rgb' か '#rrggbb' の形の文字列で指定してください` |
| `addGround` の引数 | `ground (地面の設定オブジェクト) が渡されていません`、`x / y は有限の数値で指定してください`、`width / height は正の有限数で指定してください`（文の頭は `[oz] Layer3D.addGround: `） |
| `addImageGround` の引数 | `ground (地面の設定オブジェクト) が渡されていません`、`x / y は有限の数値で指定してください`、`image は Assets.image(名前) が返す画像で指定してください`（文の頭は `[oz] Layer3D.addImageGround: `） |
| `addBillboard` の引数 | `billboard (立て看板の設定オブジェクト) が渡されていません`、`x / y は有限の数値で指定してください`、`image は Assets.image(名前) が返す画像で指定してください`、`frame は { x, y, width, height }（x・y は 0 以上の整数、width・height は 1 以上の整数）で指定してください`、`flipped は true か false で指定してください`（文の頭は `[oz] Layer3D.addBillboard: `。この順に確かめる。`flipped` は省略できる） |
| `billboard.setFrame` の引数 | `frame は { x, y, width, height }（x・y は 0 以上の整数、width・height は 1 以上の整数）で指定してください`（文の頭は `[oz] Layer3D.billboard.setFrame: `） |
| `billboard.setFlipped` の引数 | `flipped は true か false で指定してください`（文の頭は `[oz] Layer3D.billboard.setFlipped: `） |
| `billboard.setPosition` の引数 | `x / y は有限の数値で指定してください`（文の頭は `[oz] Layer3D.billboard.setPosition: `） |
| 画像の幅か高さがテクスチャの上限を超える | `[oz] Layer3D.<addImageGround か addBillboard>: 画像の大きさ（<幅> × <高さ>）が、この端末で使えるテクスチャの上限（<上限>）を超えています（大きな画像は複数に分けて置いてください）` |
| `Engine.start`（`oz/three` を import したのに `attach` していない） | `[oz] Engine.start: 3D の層の canvas が渡されていません（…Layer3D.attach(canvas) を呼んでください）` |
| `Engine.start`（3D の canvas が 2D の canvas と同じ要素） | `[oz] Engine.start: 3D の層の canvas に 2D の canvas（canvas）と同じ要素は使えません` |
| `Engine.start`（WebGL 2 が使えない） | `[oz] Engine.start: WebGL が使えないため 3D の層を作れません（…）`。原因は `cause`。ループは始まらない |
| `oz/three` を `Engine.start` の後に読み込んだ | `[oz] registerLayer3D: Engine.start の後には登録できません（…）` |
| `oz/three` が別の URL で2回読み込まれた | `[oz] registerLayer3D: 3D の層はすでに登録されています（…）` |
