# 作業指示書 REQ: Interrupt : キャラクターファイルの `anchors` を読んでよいキーに足す
* ルール: `./PROJECT_CONSTITUTION.md`

## 【作業手順（厳守事項）】
本プロンプトは、エンジンの資料にある「組み立て用のJS」の約束に、OZ Vector Editor の書き出しに増えた `anchors`（アンカー）を足す Interrupt である（作業レポート名: `Interrupt_キャラクターファイルのanchorsを読んでよいキーに足す`）。必ず以下の順序で作業を行うこと。

1. ルール（`PROJECT_CONSTITUTION.md`）を熟読・把握すること。
2. 本REQの【関連する責務】を把握すること。作業に必要な責務情報はすべてここに記載されている。開発資料（`PROJECT_ARCHITECTURE.md`）は、記載外の責務を確認する必要が生じた場合にのみ参照すること。
3. 対象の資料を読み、【関連する責務】と【今の状態】に**記述されている内容と実物が矛盾する**場合は、修正に着手せず、相違点を報告して指示を待つこと。記述にない事項の存在は相違とみなさない。
4. 相違がなければ、【実装要件】に従って資料を直すこと。
5. 修正が完了したら、Interrupt作業レポートテンプレート（`./_log/TEMPLATE_RES_Interrupt.md`）を元に、作業レポート（`./_log/res/YYMMDD_HHMM_RES_Interrupt_キャラクターファイルのanchorsを読んでよいキーに足す.md`）を新規作成して出力すること。
   * テンプレートの項目に従い、「原因と修正方針」「対象ファイル」「詳細作業内容」を正確に記述すること。
6. 開発資料（`PROJECT_ARCHITECTURE.md`）の内容に影響がある場合は、資料本体は修正せず、その旨を作業レポートの『開発資料の更新予定』欄に明記すること（今回は影響しない見込み）。
7. すべての作業が完了したら、チャットにて「実装が完了しました」と報告すること。画面での確認は依頼しない（【絶対遵守ルール】を参照）。

## 【背景】
* OZ Vector Editor（ローカル `D:\ozlab\ozvectoreditor`）のキャラクターエディタが書き出すキャラクターファイル（組み立て用のJS。`+〈名前〉.js`）の既定の export に、`anchors` が増えた。アンカーは、キャラクターに付けた名前付きの位置と向きで、弾や噴射を出す所、武器の取り付け位置などに使う。
* データの例（`anchors` の部分だけ）:
  ```
  "anchors": {
    "vulcan_l": { "x": -34, "y": -4, "angle": -90, "parent": 0, "localX": -20, "localY": -10, "localAngle": -90 },
    "burner":   { "x": 0, "y": 24, "angle": 90, "parent": 2, "localX": 0, "localY": 24, "localAngle": 90 }
  }
  ```
* `x`・`y` はキャラ全体の座標（px。原点はキャラの原点 (0, 0)、y 軸は下向き）。`angle` はキャラ全体の向きで、単位は度、画面で時計回りが正、0度は右（+x）向き。どちらも、親のパーツの位置・角度・倍率・反転を当てた後の値である。
* `parent`・`localX`・`localY`・`localAngle` は、エディタが開き直すための値である。
* アンカーが無いキャラクターの `anchors` は `{}`。アンカーの機能より前に書き出したファイルには `anchors` のキー自体が無い。`formatVersion` は 1 のままである。
* `draw(ctx)` はアンカーを描かず、`bounds` はアンカーを含まない。
* 発注者の判断: エンジンのコードは変えない。エンジンの画面での確かめは、今回は行わない。

## 【今の状態】
* `oz/VERSION` は `0.3.5`。
* `oz/ENGINE_API.md` 23章「組み立て用のJS」に、次の行がある。
  * 「利用側が読んでよいキーは、スプライトJSと同じく `draw(ctx)` と `bounds` だけである。ほかのキー（`format`・`formatVersion`・`parts` など）は読まない。」
  * その次に「`bounds` は、キャンバスキャッシュ（25章）の範囲としてそのまま渡せる。描くパーツが1つも無いときは `bounds` が `null` になる。」
* 同じ23章の「使い方」に、スプライトJSの読んでよいキーの行（`bounds` は読んでよく、`format`・`formatVersion`・`elements`・`source` などは読まない）がある。スプライトJSに `anchors` は無いので、この行は今のままで正しい。
* 23章「使い方の例」は、`PlayScene`（`Scene` を継承）の `draw(ctx, layer)` の中で、`ctx.save()`・`ctx.translate(this.x, this.y)`・`ctx.rotate(this.angle)`・`draw(ctx)`・`ctx.restore()` と書く形である（`this.angle` はラジアン）。
* 現場設計の調べでは、組み立て用のJSの読んでよいキーを限る記載は、上の1行のほかに見つかっていない（調べた範囲: `oz/` 直下の `.md`・`PROJECT_CONSTITUTION.md`・`PROJECT_ARCHITECTURE.md`・`_doc/`〔`COWORK_STATUS_CLOSED.md` を除く〕・ソースのコメント）。
* `_doc/PROJECT_MILESTONE.md` に、将来の機能の候補として「スプライトのアンカー、当たり判定の形（エディタにも機能の追加が必要）、発光の表現」の行がある。
* このリポジトリの `assets/sprites/` には `ship.js` だけがある。バトリティア（`D:\ozlab\battlitaire`）と FANQ（`D:\ozlab\fanq`）の `oz/` はどちらも 0.3.3 で、名前が `+` で始まるスプライトのファイルは無い。

## 【実装要件】

### 要件1: `oz/ENGINE_API.md` 23章「組み立て用のJS」の約束
読んでよいキーの行を、次の内容に直す（行の分け方と文の細部は、23章のほかの行にそろえてよい）。

* 利用側が読んでよいキーは、`draw(ctx)`・`bounds` と、`anchors` の中の各アンカーの `x`・`y`・`angle` だけである。アンカーの `parent`・`localX`・`localY`・`localAngle` と、`format`・`formatVersion`・`parts` は読まない。スプライトJS（パーツ単体のJS）には `anchors` が無く、スプライトJSの約束は変わらない。
* `anchors` は、アンカー（名前付きの位置と向き）を名前で引くオブジェクトである。`x`・`y` はキャラの原点からの px（y 軸は下向き）、`angle` は度（画面で時計回りが正、0度は右向き）。パーツの位置・角度・倍率・反転を当てた後の値なので、利用側で親を計算しない。
* アンカーが無いキャラクターの `anchors` は `{}` である。アンカーの機能より前に書き出したファイルには `anchors` のキー自体が無い。無い名前を引くと `undefined` になる。
* `draw(ctx)` はアンカーを描かず、`bounds` はアンカーを含まない。焼き付けた絵（25章）の外にアンカーがあることもある。

`bounds` の行と、時間の引数の行は残す。データの例（JSON）や `parent` などの値の意味は書き写さない（形式の正本はエディタのソースである）。

### 要件2: 使い方の例
同じ節に、短い例を2つ足す。書き方（`import` の書き方、`PlayScene`、`this.x`・`this.y`・`this.angle`、`ctx.save()`・`ctx.restore()`）は「使い方の例」にそろえる。もとにするコードは次のとおり。

* 例1: キャラの `ctx` の変換の中で、アンカーの所に描く。
  ```js
  import { Scene } from 'oz';
  import fighter from 'assets/sprites/+fighter.js';

  class PlayScene extends Scene {
    draw(ctx, layer) {
      if (layer !== 'main') return;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle); // ラジアン
      fighter.draw(ctx);
      const burner = fighter.anchors?.burner;
      if (burner) {
        ctx.save();
        ctx.translate(burner.x, burner.y);
        ctx.rotate(burner.angle * Math.PI / 180); // 度 → ラジアン
        ctx.fillStyle = 'orange';
        ctx.fillRect(0, -3, 16, 6); // +x の向きがアンカーの向き
        ctx.restore();
      }
      ctx.restore();
    }
  }
  ```
* 例2: 弾を発射する位置と向きを、式で求める（`PlayScene` の、更新の側から呼ぶメソッドの中）。
  ```js
  // this.angle は回転（ラジアン）、this.scale は倍率（縦横同じ、正の数）
  const muzzle = fighter.anchors?.vulcan_l;
  if (muzzle) {
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const x = this.x + this.scale * (cos * muzzle.x - sin * muzzle.y);
    const y = this.y + this.scale * (sin * muzzle.x + cos * muzzle.y);
    const direction = this.angle + muzzle.angle * Math.PI / 180; // ラジアン
    this.fire(x, y, direction); // 弾を作る処理（利用側で書く）
  }
  ```

例の近くに、次の2つを書く。
* アンカーの `angle` は度、`ctx.rotate`・`Math.cos`・`Math.sin` の角度はラジアンなので、換算して使う。
* 例2の式は、キャラ全体を左右反転するときや、縦横で違う倍率を掛けるときには使えない。

### 要件3: ほかの資料
* 作業の初めに、リポジトリ全体（`_log/`・`oz/three/vendor/`・`_doc/COWORK_STATUS_CLOSED.md` を除く）を、`組み立て用`・`キャラクターファイル`・`読んでよい`・`formatVersion`・`bounds` などで検索し、組み立て用のJSの読んでよいキーを「`draw(ctx)` と `bounds` だけ」とする記載が、要件1の行のほかに無いかを確かめる。見つかったら作業レポートに挙げ、要件1と食い違わないように直す（エンジンのコードに当たったときは直さず、作業を止めて報告する）。
* `_doc/PROJECT_MILESTONE.md` の「スプライトのアンカー、…」の行に、アンカーは OZ Vector Editor のキャラクターファイルの `anchors` で書き出せるようになり、扱いは `oz/ENGINE_API.md` 23章に書いたことを、短く書き添える。行のほかの内容は残す。

### 要件4: 版と指紋
* `oz/VERSION` を 0.3.6 に上げる。
* `oz/` の変更をすべて終えた後に、指紋一覧 `oz/FINGERPRINTS.txt` を `test/FINGERPRINTS.test.js` の `HINT` のドキュメントコメントのコマンドで作り直す（手で編集しない）。
* `oz/SETUP.md` 6-5「版ごとの注意」には、0.3.6 の注意を書かない。理由: 違いは資料の記載だけで、公開 API・検査の動き・憲法に貼る文面は変わらず、今のゲームには組み立て用のJSが無いため、置き換えるときに行うことが無い（6-5 は、その版での違いとして行うことを書く節である）。作業レポートの懸念事項に、この判断を1行書く。

### 確かめること（作業の最後）
* 検証コマンド: リポジトリのルートで `node --test`（引数なし）が `fail 0` であること（件数は作業の前と同じ）。
* 検査コマンド: `node tools/check.mjs` と `node tools/checkRepo.mjs` がどちらも合格すること。
* 指紋の照合: `oz/SETUP.md` 5章の指紋の照合のコマンドを、このリポジトリのルートで実行し、`OK: oz/ matches FINGERPRINTS.txt` と出ること。

### 作業レポートの懸念事項に書くこと
* アンカーの位置と向きがエンジンの画面で合うかは、まだ確かめていない。最初にゲームで使うときに確かめる。手順は、エディタのリポジトリの `_log/res/`（`closed/` へ移っていることもある）の `261222_1355_RES_Interrupt_Engine_Character_Anchors.md` の「発注者の確かめの手順」にある。

## 【関連する責務】
* `oz/ENGINE_API.md`：エンジンの使い方の資料。利用側（`js/`）の実装で参照してよいエンジンの資料の1つ。23章はスプライトJSの、エンジンを使う側の約束だけを書き、形式は書き写さずエディタのソースへの参照とする。
* エンジンに入れないもの：スプライトの描画処理（絵の中身を描くこと）とアニメーション。エンジンはスプライトJSの中身を解析せず、読み込みもしない（`Assets.load` の対象外）。
* `oz/VERSION`・`oz/FINGERPRINTS.txt`：`oz/` の版と、`oz/` の各ファイルの指紋の一覧。`oz/` のファイルを変えたら一覧を作り直す（作り直さないと `test/FINGERPRINTS.test.js` が失敗する）。
* `oz/SETUP.md` 6-5「版ごとの注意」：前の版より新しい版の注意を古い順に行う節。注意にはその版での違いだけを書く。
* `_doc/`：発注者・設計AI用の資料。

## 【絶対遵守ルール (Constraints)】
* **エンジンのコードを変えない** : `oz/src/`・`oz/three/`・`oz/index.js`・`oz/tools/` は変更しない。
* **対象のファイルの外を変えない** : 変更してよいのは、`oz/ENGINE_API.md`・`oz/VERSION`・`oz/FINGERPRINTS.txt`・`_doc/PROJECT_MILESTONE.md`（要件3の行だけ）・作業レポートと、要件3の検索で見つかった資料の記載だけである。`_doc/COWORK_STATUS.md` は現場設計が後で更新するので、触らない。
* **ほかのリポジトリを触らない** : エディタ（`D:\ozlab\ozvectoreditor`）とゲーム（バトリティア・FANQ）のフォルダは変更しない。
* **画面での確かめを行わない** : テストプレイを発注者に依頼しない。確かめ用のページやコードも作らない（発注者の判断）。上の「確かめること」が通れば完了とする。
* **プッシュしない** : コミットまで行う。プッシュは現場設計が最後に行う。
* **タスクごとの監査のあり／なし** : 23章を直すタスクは「監査: あり」とする（【背景】の約束と食い違っていないか、例の式と単位が正しいか、形式を書き写しすぎていないかを見るため）。版・指紋・`_doc/PROJECT_MILESTONE.md` は「なし」でよい。
